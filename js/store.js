// Opslag. In Claude: de database van de pagina (één document per reis of droom).
// Als losse app op het beginscherm: de opslag van de telefoon zelf, met foto's in IndexedDB.
const KEY = 'onze-wereldbol.v1';
const clean = o => JSON.parse(JSON.stringify(o));
const empty = () => ({ trips: [], wishes: [], settings: {} });

// Foto's staan als bestanden in de browseropslag van het toestel.
function photoStore() {
  if (!self.indexedDB) return null;
  let dbp = null;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open('wereldbol-fotos', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('fotos');
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  const tx = async (mode, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction('fotos', mode), q = fn(t.objectStore('fotos')); t.oncomplete = () => res(q && q.result); t.onerror = t.onabort = () => rej(t.error); }); };
  return {
    put: (id, blob) => tx('readwrite', s => s.put(blob, id)),
    get: id => tx('readonly', s => s.get(id)),
    del: id => tx('readwrite', s => s.delete(id)),
    keys: () => tx('readonly', s => s.getAllKeys()),
    clear: () => tx('readwrite', s => s.clear()),
  };
}

function localStore(onChange, note) {
  let state = empty();
  try { const raw = localStorage.getItem(KEY); if (raw) state = { ...empty(), ...JSON.parse(raw) }; } catch {}
  const flush = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} onChange(clean(state), { ready: true, note }); };
  const put = (list, item) => { const i = state[list].findIndex(x => x.id === item.id); if (i < 0) state[list].push(clean(item)); else state[list][i] = clean(item); flush(); };
  const del = (list, id) => { state[list] = state[list].filter(x => x.id !== id); flush(); };
  queueMicrotask(() => onChange(clean(state), { ready: true, note }));
  return {
    mode: 'local', photos: photoStore(),
    saveTrip: async t => put('trips', t), deleteTrip: async id => del('trips', id),
    saveWish: async w => put('wishes', w), deleteWish: async id => del('wishes', id),
    saveSettings: async s => { state.settings = clean(s); flush(); },
    async replaceAll(s) { state = { trips: clean(s.trips || []), wishes: clean(s.wishes || []), settings: clean(s.settings || {}) }; flush(); },
  };
}

function dbStore(db, onChange) {
  const state = empty(), names = ['trips', 'wishes', 'settings'];
  const seen = {}, fresh = {};
  let dead = false, slow = false;
  const all = o => names.every(n => o[n]);
  const emit = () => {
    if (!all(seen)) return;
    onChange(clean(state), { ready: !dead, note: dead ? 'De opslag is niet meer bereikbaar. Wijzigingen worden nu niet bewaard.' : !all(fresh) && slow ? 'Dit kan een oudere versie zijn; de opslag reageert nog niet.' : '' });
  };
  const timer = setTimeout(() => {
    slow = true;
    if (!all(seen)) onChange(clean(state), { ready: false, note: 'Je reizen zijn nog niet opgehaald. De opslag reageert traag.' });
    else emit();
  }, 10000);
  const got = (name, snap) => { seen[name] = true; if (!snap.metadata.fromCache) fresh[name] = true; if (all(fresh)) clearTimeout(timer); emit(); };
  const fail = () => { clearTimeout(timer); dead = true; for (const n of names) seen[n] = true; emit(); };
  for (const name of ['trips', 'wishes'])
    db.collection(name).onSnapshot(snap => { state[name] = snap.docs.map(d => ({ ...d.data(), id: d.id })); got(name, snap); }, fail);
  db.doc('meta/settings').onSnapshot(snap => { state.settings = snap.exists ? { ...snap.data() } : {}; got('settings', snap); }, fail);
  // één schrijfactie tegelijk per document
  const chains = new Map();
  const queue = (key, fn) => { const p = (chains.get(key) || Promise.resolve()).then(fn, fn); chains.set(key, p.catch(() => {})); return p; };
  const set = (col, item) => { const { id, ...body } = clean(item); return queue(col + id, () => db.doc(col + '/' + id).set(body)); };
  const del = (col, id) => queue(col + id, () => db.doc(col + '/' + id).delete());
  const saveSettings = s => queue('settings', () => db.doc('meta/settings').set(clean(s)));
  return {
    mode: 'db', photos: null,
    saveTrip: t => set('trips', t), deleteTrip: id => del('trips', id),
    saveWish: w => set('wishes', w), deleteWish: id => del('wishes', id),
    saveSettings,
    async replaceAll(s) {
      for (const t of state.trips) await del('trips', t.id);
      for (const w of state.wishes) await del('wishes', w.id);
      for (const t of s.trips || []) await set('trips', t);
      for (const w of s.wishes || []) await set('wishes', w);
      await saveSettings(s.settings || {});
    },
  };
}

export const CODE_KEY = 'onze-wereldbol.bolcode';
// Wat er lokaal op dit toestel staat, los van de gedeelde bol.
export function localData() {
  let state = empty();
  try { const raw = localStorage.getItem(KEY); if (raw) state = { ...empty(), ...JSON.parse(raw) }; } catch {}
  return { state, photos: photoStore(), write(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} } };
}

export async function openStore(onChange) {
  const use = self.claude && self.claude.use;
  if (!use) {
    // Met een bolcode en een Firebase-project: de gedeelde bol. Anders alles op het toestel zelf.
    let code = '';
    try { code = localStorage.getItem(CODE_KEY) || ''; } catch {}
    const { FIREBASE } = await import('./config.js');
    if (code && FIREBASE) {
      try { return (await import('./sync.js')).syncStore(FIREBASE, code, onChange); }
      catch (err) { console.error(err); onChange(empty(), { ready: false, note: 'De gedeelde bol kon niet worden geopend. Herlaad de app of ontkoppel deze telefoon bij Instellingen.' }); return { ...localStore(() => {}, ''), mode: 'sync-fout', code }; }
    }
    const st = localStore(onChange, '');
    st.canShare = !!FIREBASE;
    return st;
  }
  let db = null;
  try { db = await self.claude.use('db'); } catch {}
  if (!db) return localStore(onChange, 'De opslag van deze pagina is nu niet bereikbaar, dus je ziet je bewaarde reizen niet. Sluit de pagina en open hem opnieuw. Wat je nu toevoegt, staat alleen in deze browser.');
  return dbStore(db, onChange);
}
