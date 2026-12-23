// Gedeelde opslag via Firestore: twee telefoons met dezelfde bolcode zien dezelfde bol.
// Werkt ook zonder internet; wijzigingen gaan mee zodra er weer verbinding is.
import { initializeApp } from '../vendor/firebase-app.js';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, connectFirestoreEmulator,
  collection, doc, onSnapshot, setDoc, updateDoc, deleteField, deleteDoc, getDoc, getDocs } from '../vendor/firebase-firestore.js';

const clean = o => JSON.parse(JSON.stringify(o));
const toB64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result.split(',')[1]); r.onerror = rej; r.readAsDataURL(blob); });
function fromB64(b64) { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type: 'image/jpeg' }); }

export function syncStore(config, code, onChange) {
  const { emulator, ...options } = config;
  const app = initializeApp(options);
  let db;
  try { db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }); }
  catch { db = initializeFirestore(app, {}); } // zonder schijfopslag werkt het alleen met verbinding
  if (emulator) connectFirestoreEmulator(db, emulator[0], emulator[1]);
  const col = name => collection(db, 'bollen', code, name), ref = (name, id) => doc(db, 'bollen', code, name, id);

  const state = { trips: [], wishes: [], settings: {} }, names = ['trips', 'wishes', 'settings'], seen = {};
  let dead = false, slow = false;
  const all = () => names.every(n => seen[n]);
  const emit = () => { if (all()) onChange(clean(state), { ready: !dead, note: dead ? 'De gedeelde bol is niet bereikbaar. Controleer de bolcode bij Instellingen.' : '' }); };
  const timer = setTimeout(() => { slow = true; if (!all()) onChange(clean(state), { ready: false, note: 'De gedeelde bol is nog niet opgehaald. Is er verbinding met internet?' }); }, 10000);
  const got = name => { seen[name] = true; if (all()) clearTimeout(timer); emit(); };
  const fail = () => { clearTimeout(timer); dead = true; for (const n of names) seen[n] = true; emit(); };
  // Stand van de verbinding: komt wat je ziet van de server, en staat er nog iets klaar om te versturen?
  const api = { sync: { offline: true, pending: false, at: 0, live: false }, onSync: null, onError: null };
  const meta = {};
  const track = (name, m) => {
    meta[name] = { cache: m.fromCache, pending: m.hasPendingWrites };
    const v = Object.values(meta), offline = v.some(x => x.cache), pending = v.some(x => x.pending);
    const at = !offline && !pending && all() ? Date.now() : api.sync.at;
    api.sync = { offline, pending, at, live: api.sync.live || !offline };
    if (api.onSync) api.onSync();
  };
  const watch = { includeMetadataChanges: true };
  for (const name of ['trips', 'wishes'])
    onSnapshot(col(name), watch, snap => {
      // alleen opnieuw tekenen als er echt iets veranderde, niet bij elke bevestiging van de server
      const changed = !seen[name] || snap.docChanges().length > 0;
      if (changed) { state[name] = snap.docs.map(d => ({ ...d.data(), id: d.id })); got(name); }
      track(name, snap.metadata);
    }, fail);
  let lastSet = null;
  onSnapshot(ref('meta', 'settings'), watch, snap => {
    const data = snap.exists() ? snap.data() : {}, json = JSON.stringify(data);
    if (!seen.settings || json !== lastSet) { lastSet = json; state.settings = data; got('settings'); }
    track('settings', snap.metadata);
  }, fail);

  // Schrijven wacht niet op het netwerk: zonder verbinding staat de wijziging lokaal klaar.
  // Weigert de server een wijziging (te groot, geen toegang), dan hoort de gebruiker dat.
  const fire = p => { p.catch(err => { console.error(err); if (api.onError) api.onError(err); }); return Promise.resolve(); };
  const set = (name, item) => { const { id, ...body } = clean(item); return fire(setDoc(ref(name, id), body)); };
  // Bij een bestaand item gaan alleen de velden mee die echt veranderd zijn. Zo overschrijft de ene telefoon
  // niet wat de andere intussen in een ander veld heeft gewijzigd, ook niet na een tijd zonder verbinding.
  const canon = v => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(n => [n, x[n]])) : x));
  const patch = (name, item, base) => {
    const { id, ...body } = clean(item), { id: _, ...old } = clean(base), data = {};
    for (const k of new Set([...Object.keys(body), ...Object.keys(old)])) {
      if (canon(body[k]) === canon(old[k])) continue;
      data[k] = k in body ? body[k] : deleteField();
    }
    return Object.keys(data).length ? fire(updateDoc(ref(name, id), data)) : Promise.resolve();
  };
  const del = (name, id) => fire(deleteDoc(ref(name, id)));
  const photos = {
    max: 1280, // kleiner dan lokaal: een foto moet in één document van 1 MB passen
    async put(id, blob) { if (blob.size > 700000) throw new Error('te groot'); return fire(setDoc(ref('photos', id), { data: await toB64(blob) })); },
    async get(id) { const s = await getDoc(ref('photos', id)); return s.exists() ? fromB64(s.data().data) : null; },
    del: id => del('photos', id),
    async clear() { const s = await getDocs(col('photos')); for (const d of s.docs) fire(deleteDoc(d.ref)); },
  };
  return Object.assign(api, {
    mode: 'sync', code, photos,
    saveTrip: (t, base) => (base ? patch('trips', t, base) : set('trips', t)), deleteTrip: id => del('trips', id),
    saveWish: (w, base) => (base ? patch('wishes', w, base) : set('wishes', w)), deleteWish: id => del('wishes', id),
    saveSettings: s => fire(setDoc(ref('meta', 'settings'), clean(s))),
    async replaceAll(s) {
      for (const t of state.trips) del('trips', t.id);
      for (const w of state.wishes) del('wishes', w.id);
      for (const t of s.trips || []) set('trips', t);
      for (const w of s.wishes || []) set('wishes', w);
      fire(setDoc(ref('meta', 'settings'), clean(s.settings || {})));
    },
    // Zet wat op deze telefoon stond erbij, zonder iets van de gedeelde bol te overschrijven.
    async addAll(s, localPhotos) {
      for (const t of s.trips || []) set('trips', t);
      for (const w of s.wishes || []) set('wishes', w);
      if (s.settings && Object.keys(s.settings).length) {
        const cur = await getDoc(ref('meta', 'settings')).catch(() => null);
        if (cur && !cur.exists()) fire(setDoc(ref('meta', 'settings'), clean(s.settings)));
      }
      if (localPhotos) for (const t of s.trips || []) for (const st of t.stops || []) for (const id of st.photos || []) {
        try { const b = await localPhotos.get(id); if (b) await photos.put(id, b); } catch {}
      }
    },
  });
}
