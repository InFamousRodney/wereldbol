import { createGlobe, VIA_ICONS } from './globe.js';
import { km, arcPoints, angle, toVec, fromVec } from './geo.js';
import { openStore, localData, CODE_KEY } from './store.js';

const $ = id => document.getElementById(id);
const nf = new Intl.NumberFormat('nl-NL');
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// Elementen maken zonder HTML-strings: tekst gaat altijd als tekst het document in.
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid);
  return el;
}
const ICONS = {
  play: '<path d="M7 5l12 7-12 7z" fill="currentColor"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>',
  box: '<path d="M4 8h16v11H4zM3 5h18v3H3zM10 12h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  back: '<path d="M14 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  up: '<path d="M6 14l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  down: '<path d="M6 10l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  x: '<path d="M7 7l10 10M17 7L7 17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  gear: '<circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
  cal: '<rect x="4" y="5.5" width="16" height="14.5" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z" fill="currentColor"/>',
  home: '<path d="M4 11l8-7 8 7M6.5 9.5V20h11V9.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
  plus: '<path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
};
function icon(name) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
  s.innerHTML = ICONS[name];
  return s;
}

const VIA = [['vlucht', 'Vliegtuig'], ['auto', 'Auto'], ['trein', 'Trein'], ['bus', 'Bus'], ['boot', 'Boot'], ['fiets', 'Fiets'], ['voet', 'Te voet']];
function viaIcon(via) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'via');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', VIA_ICONS[via] || VIA_ICONS.auto); p.setAttribute('fill', 'currentColor'); p.setAttribute('fill-rule', 'evenodd');
  s.append(p); return s;
}
const SEASONS = [['', 'Maakt niet uit'], ['lente', 'Lente'], ['zomer', 'Zomer'], ['herfst', 'Herfst'], ['winter', 'Winter']];
const CONT = { EU: 'Europa', AS: 'Azië', AF: 'Afrika', NA: 'Noord-Amerika', SA: 'Zuid-Amerika', OC: 'Oceanië', AN: 'Antarctica' };
// Nederlandse namen voor steden die in de lijst anders heten.
const NL_NAMES = { Lissabon: ['Lisbon', 'PT'], Parijs: ['Paris', 'FR'], Londen: ['London', 'GB'], Wenen: ['Vienna', 'AT'], Praag: ['Prague', 'CZ'], Berlijn: ['Berlin', 'DE'], Keulen: ['Köln', 'DE'], Kopenhagen: ['Copenhagen', 'DK'], Athene: ['Athens', 'GR'], 'Venetië': ['Venice', 'IT'], Milaan: ['Milan', 'IT'], Napels: ['Naples', 'IT'], Turijn: ['Turin', 'IT'], Genua: ['Genoa', 'IT'], 'München': ['Munich', 'DE'], Neurenberg: ['Nürnberg', 'DE'], Brussel: ['Brussels', 'BE'], Luik: ['Liège', 'BE'], Boedapest: ['Budapest', 'HU'], Boekarest: ['Bucharest', 'RO'], Warschau: ['Warsaw', 'PL'], Krakau: ['Kraków', 'PL'], Moskou: ['Moscow', 'RU'], 'Sint-Petersburg': ['Saint Petersburg', 'RU'], Istanboel: ['Istanbul', 'TR'], 'Caïro': ['Cairo', 'EG'], Kaapstad: ['Cape Town', 'ZA'], Peking: ['Beijing', 'CN'], Tokio: ['Tokyo', 'JP'], 'Mexico-Stad': ['Mexico City', 'MX'], Rijsel: ['Lille', 'FR'], Straatsburg: ['Strasbourg', 'FR'], Belgrado: ['Belgrade', 'RS'], Kiev: ['Kyiv', 'UA'], Jeruzalem: ['Jerusalem', 'IL'], 'Nieuw-Delhi': ['New Delhi', 'IN'], 'Den Haag': ['The Hague', 'NL'], Aken: ['Aachen', 'DE'], Frankfurt: ['Frankfurt am Main', 'DE'], Bazel: ['Basel', 'CH'], Seoel: ['Seoul', 'KR'], Sjanghai: ['Shanghai', 'CN'], Hongkong: ['Hong Kong', 'HK'], Marrakech: ['Marrakesh', 'MA'], Bagdad: ['Baghdad', 'IQ'], Teheran: ['Tehran', 'IR'] };
const NL_BY_KEY = new Map(Object.entries(NL_NAMES).map(([nl, [n, cc]]) => [n + '|' + cc, nl]));

let world, globe, store, cities = null, cityNorm = null, regions = null, regionLands = new Set();
let state = { trips: [], wishes: [], settings: {} };
let status = { ready: false, note: '' };
const ui = { tab: 'trips', layers: { done: true, plan: true, wish: true }, size: 'half', editing: null, play: null, tap: null };

const isEmpty = () => !state.trips.length && !state.wishes.length;
const home = () => (state.settings && state.settings.home) || null;
const regionsOn = () => !state.settings || state.settings.regions !== false;
const eur = new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const eurCents = new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2 });
// hele bedragen zonder centen, de rest met
const money = v => (Math.abs(v - Math.round(v)) < 0.005 ? eur.format(Math.round(v)) : eurCents.format(v));
const countryName = cc => (cc && world.names[cc]) || '';
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// ---------- rekenen
const guess = (a, b) => (km(a, b) > 600 ? 'vlucht' : 'auto');
// Snelheid in km/u, omwegfactor ten opzichte van de rechte lijn, vaste uren (inchecken, overstappen).
const SPEED = { vlucht: [800, 1, 3], auto: [85, 1.25, 0], trein: [110, 1.2, 0.3], bus: [65, 1.25, 0.2], boot: [35, 1.1, 0.5], fiets: [16, 1.3, 0], voet: [4.5, 1.3, 0] };
// Kilo CO2 per persoon per kilometer; de auto gaat uit van twee inzittenden. Grove schatting.
const CO2 = { vlucht: d => (d < 1500 ? 0.2 : 0.15), auto: () => 0.085, trein: () => 0.03, bus: () => 0.03, boot: () => 0.11, fiets: () => 0, voet: () => 0 };
// Alle punten en stukken van een reis, met thuis ervoor en erna als dat aan staat.
function way(t) {
  const pts = [], legs = [];
  if (!t.stops.length) return { pts, legs };
  const h = t.home !== false ? home() : null;
  if (h) pts.push({ ...h, home: true });
  pts.push(...t.stops);
  if (h) pts.push({ ...h, home: true });
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], d = km(a, b);
    const via = b.home ? t.backVia || (legs.length && pts[0].home ? legs[0].via : guess(a, b)) : b.via || (a.home ? guess(a, b) : 'auto');
    const sp = SPEED[via] || SPEED.auto;
    legs.push({ a, b, via, d, hours: (d * sp[1]) / sp[0] + sp[2], co2: d * sp[1] * (CO2[via] || CO2.auto)(d) });
  }
  return { pts, legs };
}
function duration(l) {
  if ((l.via === 'fiets' || l.via === 'voet') && l.hours > 8) return `ca. ${Math.ceil(l.hours / 6)} dagen`;
  if (l.hours >= 48) return `ca. ${Math.round(l.hours / 24)} dagen`;
  if (l.hours < 1) return `ca. ${Math.max(5, Math.round((l.hours * 60) / 5) * 5)} min`;
  return `ca. ${String(Math.round(l.hours * 2) / 2).replace('.', ',')} u`;
}
const legText = l => `${nf.format(Math.round(l.d))} km · ${duration(l)}${l.co2 >= 0.5 ? ` · ${nf.format(Math.round(l.co2))} kg CO₂` : ''}`;
function tripFacts(t) {
  const cc = new Set(), w = way(t);
  let dist = 0, nights = 0, co2 = 0, cost = 0;
  for (const s of t.stops) { if (s.cc) cc.add(s.cc); nights += +s.nights || 0; }
  for (const l of w.legs) { dist += l.d; co2 += l.co2; }
  for (const c of t.costs || []) cost += +c.amount || 0;
  return { cc, dist, nights, co2, cost, w };
}
function daysUntil(date) {
  const [y, m, d] = date.split('-').map(Number), now = new Date();
  return Math.round((new Date(y, m - 1, d) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
}
// Een geplande reis is voorbij als de einddatum (of begin plus nachten) achter ons ligt.
function tripOver(t) {
  if (t.status === 'done' || !t.start || !DATE.test(t.start)) return false;
  if (t.end && DATE.test(t.end) && t.end >= t.start) return daysUntil(t.end) < 0;
  const [y, m, d] = t.start.split('-').map(Number), nights = (t.stops || []).reduce((a, x) => a + (+x.nights || 0), 0);
  const e = new Date(y, m - 1, d + nights);
  return daysUntil(`${e.getFullYear()}-${String(e.getMonth() + 1).padStart(2, '0')}-${String(e.getDate()).padStart(2, '0')}`) < 0;
}
function todoLine(t) {
  if (t.status === 'done') return null;
  const rows = (t.todos || []).filter(x => x.list === 'todo' && !x.done), late = rows.filter(x => x.due && DATE.test(x.due) && daysUntil(x.due) < 0).length;
  return rows.length ? { text: `${rows.length} te regelen${late ? ` · ${late} te laat` : ''}`, late: !!late } : null;
}
function nextTrip() {
  let best = null;
  for (const t of state.trips) {
    if (t.status === 'done' || !t.start) continue;
    const d = daysUntil(t.start);
    if (d >= 0 && (!best || d < best.d)) best = { d, t };
  }
  return best;
}
const MONTHS = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
function when(t) {
  const a = t.start && t.start.split('-').map(Number), b = t.end && t.end.split('-').map(Number);
  if (!a) return b ? `${MONTHS[b[1] - 1]} ${b[0]}` : '';
  if (!b || t.end === t.start) return `${a[2]} ${MONTHS[a[1] - 1]} ${a[0]}`;
  if (a[0] === b[0] && a[1] === b[1]) return `${a[2]}–${b[2]} ${MONTHS[a[1] - 1]} ${a[0]}`;
  if (a[0] === b[0]) return `${a[2]} ${MONTHS[a[1] - 1]} – ${b[2]} ${MONTHS[b[1] - 1]} ${a[0]}`;
  return `${MONTHS[a[1] - 1]} ${a[0]} – ${MONTHS[b[1] - 1]} ${b[0]}`;
}
const countries = set => [...set].map(countryName).filter(Boolean).sort((a, b) => a.localeCompare(b, 'nl'));
function factLine(t) {
  const f = tripFacts(t), parts = [];
  parts.push(t.stops.length === 1 ? '1 plek' : `${t.stops.length} plekken`);
  const names = countries(f.cc);
  if (names.length) parts.push(names.length <= 2 ? names.join(' en ') : `${names.length} landen`);
  const days = DATE.test(t.start || '') && DATE.test(t.end || '') && t.end >= t.start ? Math.round((dayOf(t.end) - dayOf(t.start)) / DAY) + 1 : 0;
  if (days) parts.push(days === 1 ? '1 dag' : `${days} dagen`);
  else if (f.nights) parts.push(f.nights === 1 ? '1 nacht' : `${f.nights} nachten`);
  else if (f.dist >= 1) parts.push(`${nf.format(Math.round(f.dist))} km`);
  return parts.join(' · ');
}
// De 195 landen waar het percentage over gaat: de 193 VN-lidstaten plus Vaticaanstad en Palestina.
// Alles wat de kaart verder kent (Groenland, Hongkong, Aruba) telt als gebied, niet als land.
const LANDS = new Set('AF AL DZ AD AO AG AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI CV KH CM CA CF TD CL CN CO KM CG CD CR CI HR CU CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GD GT GN GW GY HT HN HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KI KP KR KW KG LA LV LB LS LR LY LI LT LU MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME MA MZ MM NA NR NP NL NZ NI NE NG MK NO OM PK PW PA PG PY PE PH PL PT QA RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA SS ES LK SD SR SE CH SY TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB US UY UZ VU VE VN YE ZM ZW VA PS'.split(' '));
function totals() {
  const cc = new Set(), byCont = {}, regs = new Set(), favNames = [];
  let dist = 0, nights = 0, co2 = 0, cost = 0, costPP = 0, favs = 0, planDist = 0, planN = 0, doneN = 0, far = null;
  const land = c => { if (!c) return; cc.add(c); const k = world.cont[c]; if (k) (byCont[k] ||= new Set()).add(c); };
  const running = (status.ready ? onTrips() : []).filter(o => o.t.status !== 'done').map(o => o.t), nowTrip = running[0] || null;
  for (const t of state.trips) {
    const f = tripFacts(t);
    if (t.status !== 'done') { if (running.some(x => x.id === t.id)) continue; planN++; planDist += f.dist; continue; }
    doneN++;
    dist += f.dist; nights += f.nights; co2 += f.co2; cost += f.cost; costPP += f.cost / Math.max(1, +t.people || 2);
    for (const c of f.cc) land(c);
    for (const s of t.stops) { if (s.fav) { favs++; if (!favNames.includes(s.name)) favNames.push(s.name); } const r = regionOf(s); if (r) regs.add(r.c + '|' + r.n); }
    for (const l of f.w.legs) if (!far || l.d > far.d) far = { d: l.d, a: l.a.home ? 'huis' : l.a.name, b: l.b.home ? 'huis' : l.b.name };
  }
  const lands = [...cc].filter(c => LANDS.has(c)), areas = [...cc].filter(c => !LANDS.has(c));
  return { cc, lands, areas, byCont, regs, dist, nights, co2, cost, costPP, favs, favNames, planDist, planN, doneN, nowTrip, nowNames: running.map(x => x.name || 'Naamloze reis'), far };
}

// ---------- regio's (provincies, staten)
const regionCache = new Map();
async function loadRegions() {
  if (regions) return regions;
  const t = await (await fetch('data/regions.json')).json();
  regions = self.topojson.feature(t, t.objects.r).features.filter(f => f.geometry).map(f => {
    const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
    let x0 = 180, x1 = -180, y0 = 90, y1 = -90;
    for (const poly of polys) for (const [x, y] of poly[0]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    regionLands.add(f.properties.c);
    return { c: f.properties.c, n: f.properties.n, polys, bbox: [x0, y0, x1, y1] };
  });
  return regions;
}
function regionOf(p) {
  if (!regions || !regionsOn()) return null;
  const key = p.lat + ',' + p.lng;
  if (regionCache.has(key)) return regionCache.get(key);
  let found = null;
  for (const r of regions) {
    const b = r.bbox;
    if (p.lng < b[0] || p.lng > b[2] || p.lat < b[1] || p.lat > b[3]) continue;
    for (const poly of r.polys) {
      let inside = false;
      for (const ring of poly) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1];
        if ((yi > p.lat) !== (yj > p.lat) && p.lng < ((xj - xi) * (p.lat - yi)) / (yj - yi) + xi) inside = !inside;
      }
      if (inside) { found = r; break; }
    }
    if (found) break;
  }
  // Kustplaatsen vallen soms net buiten de vereenvoudigde grens: neem dan de dichtstbijzijnde regio van hetzelfde land.
  if (!found && p.cc) {
    let best = 0.35, k = Math.cos((p.lat * Math.PI) / 180);
    for (const r of regions) {
      const b = r.bbox;
      if (r.c !== p.cc || p.lng < b[0] - 0.4 || p.lng > b[2] + 0.4 || p.lat < b[1] - 0.4 || p.lat > b[3] + 0.4) continue;
      for (const poly of r.polys) for (const [x, y] of poly[0]) { const d = Math.hypot((x - p.lng) * k, y - p.lat); if (d < best) { best = d; found = r; } }
    }
  }
  regionCache.set(key, found);
  return found;
}

// ---------- bol bijwerken
const arcCache = new Map();
function arc(a, b, via) {
  const k = [a.lat, a.lng, b.lat, b.lng, via].join();
  let p = arcCache.get(k);
  if (!p) {
    const w = angle(a, b);
    p = arcPoints(a, b, via === 'vlucht' ? Math.min(0.22, 0.015 + w * 0.16) : 0, Math.max(8, Math.min(64, Math.round(w * 60))));
    arcCache.set(k, p);
    if (arcCache.size > 600) arcCache.delete(arcCache.keys().next().value);
  }
  return p;
}
function syncGlobe() {
  if (!globe) return;
  const src = state, ed = ui.editing, p = ui.play;
  const pins = [], arcs = [], fills = new Map();
  let trips = src.trips;
  if (ed && ed.type === 'trip') { trips = trips.filter(t => t.id !== ed.item.id); trips.push(ed.item); }
  if (p) trips = p.trips.slice(0, p.ti + 1);
  const regs = new Map(), useReg = regionsOn() && regions;
  const land = (place, kind) => {
    if (place.cc && fills.get(place.cc) !== 'done') fills.set(place.cc, kind);
    const r = useReg && regionOf(place);
    if (r && regs.get(r) !== 'done') regs.set(r, kind);
  };
  const nowAll = status.ready ? onTrips() : [];
  for (const t of trips) {
    const kind = t.status === 'done' ? 'done' : 'plan';
    if (!p && !ui.layers[kind]) continue;
    const focus = (ed && ed.type === 'trip' && ed.item.id === t.id) || (!ed && ui.reading === t.id);
    // een geplande reis die al voorbij is staat gedempt op de bol tot hij op Geweest gezet is
    const past = !p && !focus && tripOver(t);
    const dim = ((!!ed || !!ui.reading) && !focus) || past;
    const nowAt = !p && nowAll.find(o => o.t.id === t.id), here = nowAt ? nowAt.stop.id : null;
    const w = p ? t._w : way(t);
    let nPts = w.pts.length, partial = -1;
    if (p && t === p.trips[p.ti]) { nPts = p.t >= 1 ? p.si + 1 : p.si; if (p.t < 1 && p.si > 0) partial = p.si - 1; }
    for (let i = 0; i < nPts; i++) {
      const s = w.pts[i];
      if (s.home) continue;
      pins.push({ kind, fav: !!s.fav, lat: s.lat, lng: s.lng, label: s.name, dim, now: s.id === here, sel: !!ed && focus && ed.stopId === s.id, ref: { type: 'trip', id: t.id, stopId: s.id } });
      if (!past) land(s, kind);
    }
    for (let i = 0; i < nPts - 1; i++) { const l = w.legs[i]; if (!p && i > 0 && l.b.home && w.pts.length === 3 && w.legs[0].via === l.via) continue; arcs.push({ kind, dim, focus: focus || !!p, via: l.via, pts: arc(l.a, l.b, l.via) }); }
    if (partial >= 0) { const l = w.legs[partial]; arcs.push({ kind, focus: true, via: l.via, pts: arc(l.a, l.b, l.via), progress: p.t }); }
  }
  const h0 = home();
  if (h0) { pins.push({ kind: 'home', lat: h0.lat, lng: h0.lng, label: ed || p ? '' : 'Thuis', dim: false, ref: { type: 'home' } }); land(h0, 'done'); }
  if (!p && ui.layers.wish) {
    let wishes = src.wishes;
    if (ed && ed.type === 'wish') { wishes = wishes.filter(w => w.id !== ed.item.id); wishes.push(ed.item); }
    for (const w of wishes) {
      const focus = ed && ed.type === 'wish' && ed.item.id === w.id;
      const twin = src.trips.some(t => t.stops.some(x => (x.cc || '') === (w.cc || '') && norm(x.name || '') === norm(w.name || '')));
      pins.push({ kind: 'wish', lat: w.lat, lng: w.lng, label: twin && !focus ? '' : w.name, dim: !!ed && !focus, sel: focus, ref: { type: 'wish', id: w.id } });
    }
  }
  if (ui.tap) pins.push({ kind: 'wish', lat: ui.tap.lat, lng: ui.tap.lng, label: '', sel: true, ref: null });
  // met regio's aan krijgt het land een zachte tint en de regio de volle kleur
  if (useReg) for (const [c, k] of fills) if (regionLands.has(c)) fills.set(c, k + 'Soft');
  globe.setRegions([...regs].map(([r, kind]) => ({ polys: r.polys, kind })), useReg ? [...regs].map(([r, k]) => r.c + r.n + k).join() : '');
  globe.setNames(state.settings.names !== false);
  globe.setData({ pins, arcs, fills });
}
function fitPlaces(list, ms = 1100) {
  if (!list.length) return;
  const sum = [0, 0, 0];
  for (const s of list) { const v = toVec(s.lat, s.lng); sum[0] += v[0]; sum[1] += v[1]; sum[2] += v[2]; }
  const c = fromVec(sum);
  let max = 0;
  for (const s of list) max = Math.max(max, angle(c, s));
  globe.flyTo(c.lat, c.lng, list.length === 1 ? 4 : Math.max(1, Math.min(9, 0.5 / Math.max(max, 0.02))), ms);
}

// ---------- indeling
const wide = () => innerWidth >= 860;
function sheetPx(size = ui.size) {
  const H = innerHeight;
  return size === 'peek' ? 88 : size === 'full' ? H - 64 : Math.round(H * 0.46);
}
function layout() {
  const sheet = $('sheet'), W = innerWidth, H = innerHeight;
  if (wide()) {
    sheet.style.removeProperty('height');
    document.documentElement.style.setProperty('--sheet-h', '0px');
    globe && globe.setViewport({ cx: 432 + (W - 432) / 2, cy: H / 2, r: Math.max(80, Math.min((W - 432) * 0.42, H * 0.4)) });
    return;
  }
  const px = sheetPx();
  document.documentElement.style.setProperty('--sheet-h', px + 'px');
  // bij een volledig paneel blijft de bol waar hij bij half stond
  const cover = Math.min(px, sheetPx('half')), top = 104;
  const free = H - cover - top;
  globe && globe.setViewport({ cx: W / 2, cy: top + free / 2, r: Math.max(70, Math.min(W * 0.46, free * 0.47)) });
}
function setSize(size) { ui.size = size; layout(); }
// ---------- schermtoetsenbord: het paneel gaat naar volle hoogte en het veld waarin je typt blijft in beeld
const typing = el => !!el && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !['checkbox', 'radio', 'date', 'file', 'button'].includes(el.type)));
function keyboardRoom() {
  const vv = self.visualViewport, kb = vv ? Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop)) : 0;
  document.documentElement.style.setProperty('--kb', (kb > 80 ? kb : 0) + 'px');
}
function reveal(el) {
  if (!typing(el) || !el.isConnected) return;
  const box = el.closest('#editor, .panel-b');
  if (!box) return;
  const vv = self.visualViewport, r = el.getBoundingClientRect(), b = box.getBoundingClientRect();
  const bottom = Math.min(b.bottom, vv ? vv.offsetTop + vv.height : innerHeight), room = bottom - b.top;
  if (r.top < b.top + 8 || r.bottom > bottom - 12) box.scrollTop += r.top - (b.top + Math.min(90, room / 3));
}
function initKeyboard() {
  // Enter gaat naar het volgende veld als dat er is, en sluit anders het toetsenbord
  document.addEventListener('keydown', e => {
    const el = e.target;
    if (e.key !== 'Enter' || e.isComposing || e.defaultPrevented || !el || el.tagName !== 'INPUT' || !typing(el)) return;
    const next = el.dataset.next && $(el.dataset.next);
    e.preventDefault();
    if (next) next.focus(); else el.blur();
  });
  document.addEventListener('focusin', e => {
    const el = e.target;
    if (!typing(el)) return;
    if (el.tagName === 'INPUT' && !el.getAttribute('enterkeyhint')) el.setAttribute('enterkeyhint', el.dataset.next ? 'next' : el.type === 'search' ? 'search' : 'done');
    if (el.closest('#editor') && !wide() && ui.size !== 'full') { ui.sizeBefore = ui.sizeBefore || ui.size; setSize('full'); }
    setTimeout(() => { keyboardRoom(); reveal(el); }, 320);
  });
  // klaar met typen: het paneel zakt terug, zodat de bol weer in beeld is
  document.addEventListener('focusout', e => {
    if (!typing(e.target)) return;
    setTimeout(() => {
      if (typing(document.activeElement) || !ui.sizeBefore) return;
      const back = ui.sizeBefore; ui.sizeBefore = null; setSize(back);
    }, 250);
  });
  if (self.visualViewport) visualViewport.addEventListener('resize', () => { keyboardRoom(); reveal(document.activeElement); });
}
function initGrip() {
  const grip = $('grip'), sheet = $('sheet');
  let drag = null;
  grip.addEventListener('pointerdown', e => { grip.setPointerCapture(e.pointerId); drag = { y: e.clientY, h: sheetPx(), moved: false }; });
  grip.addEventListener('pointermove', e => {
    if (!drag) return;
    const dy = e.clientY - drag.y;
    if (Math.abs(dy) > 5) drag.moved = true;
    if (!drag.moved) return;
    sheet.classList.add('dragging');
    drag.now = Math.max(88, Math.min(innerHeight - 64, drag.h - dy));
    document.documentElement.style.setProperty('--sheet-h', drag.now + 'px');
  });
  const end = () => {
    if (!drag) return;
    sheet.classList.remove('dragging');
    if (!drag.moved) setSize(ui.size === 'peek' ? 'half' : ui.size === 'half' ? 'full' : 'peek');
    else {
      const opts = ['peek', 'half', 'full'];
      setSize(opts.reduce((best, s) => (Math.abs(sheetPx(s) - drag.now) < Math.abs(sheetPx(best) - drag.now) ? s : best)));
    }
    drag = null;
  };
  grip.addEventListener('pointerup', end); grip.addEventListener('pointercancel', end);
}

let toastT = 0;
function toast(msg, ms = 3200) {
  const t = $('toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), ms);
}

// ---------- lijsten
function renderTop() {
  const s = $('summary');
  if (!status.ready) s.textContent = 'Je reizen worden opgehaald';
  else {
    const t = totals(), n = t.lands.length || t.areas.length, word = t.lands.length ? (n === 1 ? 'land' : 'landen') : (n === 1 ? 'gebied' : 'gebieden');
    s.textContent = n ? `${n} ${word} · ${nf.format(Math.round(t.dist))} km samen` : 'Nog geen afgeronde reis';
  }
  const play = $('play');
  play.replaceChildren(icon(ui.play ? 'stop' : 'play'), ui.play ? 'Stop' : 'Speel af');
  // op een lege bol valt er niets af te spelen of te filteren
  const bare = status.ready && isEmpty();
  play.hidden = bare;
  if (!ui.play) $('layers').hidden = bare;
  const note = $('note');
  note.hidden = !status.note; note.textContent = status.note;
  renderSync();
}
// Eén regel onder de titel: is de bol gedeeld, en is alles aangekomen?
const bootAt = Date.now();
function syncLabel() {
  if (!store || store.mode !== 'sync' || !status.ready) return null;
  const y = store.sync;
  if (y.offline) {
    if (!y.live && navigator.onLine !== false && Date.now() - bootAt < 6000) return ['Verbinden', 'Er wordt verbinding gemaakt met de gedeelde bol.', false];
    return y.pending ? ['Wacht op verbinding', 'Geen verbinding. Je wijzigingen staan klaar en gaan mee zodra er weer internet is.', true]
      : ['Geen verbinding', 'Geen verbinding. Je ziet de laatst opgehaalde versie van de gedeelde bol.', true];
  }
  if (y.pending) return ['Bezig met bewaren', 'Je wijzigingen worden naar de gedeelde bol gestuurd.', false];
  const at = new Date(y.at || Date.now()).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
  return [`Gedeeld · bijgewerkt ${at}`, `De gedeelde bol is bijgewerkt om ${at}. Alles van deze telefoon is aangekomen.`, false];
}
function renderSync() {
  const el = $('sync-line'), l = syncLabel();
  el.hidden = !l; document.documentElement.classList.toggle('has-sync', !!l);
  if (!l) return;
  el.textContent = l[0]; el.title = l[1]; el.setAttribute('aria-label', l[1]); el.classList.toggle('off', l[2]);
}
function mark(kind) { return h('i', { class: 'mk mk-' + kind }); }
function tripRow(t) {
  const todo = todoLine(t), over = tripOver(t), under = onTrips().some(o => o.t.id === t.id);
  return h('li', {}, h('button', { class: 'row', type: 'button', onclick: () => showTrip(t) },
    mark(t.status === 'done' ? 'done' : 'plan'),
    h('span', {}, h('b', {}, t.name || 'Naamloze reis', under && h('span', { class: 'pill now' }, 'Nu onderweg')), h('span', { class: 'sub' }, factLine(t)), todo && h('span', { class: 'sub todo' + (todo.late ? ' late' : '') }, todo.text)),
    h('span', { class: 'when' }, when(t))),
    over && h('div', { class: 'over' }, 'Deze reis is voorbij.', h('button', { class: 'btn', type: 'button', id: 'over-' + t.id, onclick: () => {
      store.saveTrip({ ...structuredClone(t), status: 'done' }, t).catch(saveFailed);
      toast(`${t.name || 'De reis'} staat nu bij Geweest.`);
      openReader(t.id); // daar staat de uitnodiging om het verhaal en de foto's toe te voegen
    } }, 'Zet op Geweest')));
}
const INSTALL_KEY = 'onze-wereldbol.safari';
const inSafari = () => !(self.claude && self.claude.use) && 'standalone' in navigator && !navigator.standalone;
function renderTrips(view) {
  const src = state;
  const byDate = (a, b) => (a.start || '9999').localeCompare(b.start || '9999');
  const plan = src.trips.filter(t => t.status !== 'done').sort(byDate);
  const done = src.trips.filter(t => t.status === 'done').sort((a, b) => (b.start || b.end || '').localeCompare(a.start || a.end || ''));
  // Op een iPhone heeft de app op het beginscherm eigen opslag: wat je in Safari invoert, staat daar straks niet.
  if (inSafari() && !lsNum(INSTALL_KEY)) view.append(h('div', { class: 'banner clash', id: 'install' },
    h('b', {}, 'Zet deze app eerst op je beginscherm'),
    'Tik onderin op Deel (het vierkantje met de pijl omhoog) en kies "Zet op beginscherm". Open de app daarna vanaf je beginscherm. Wat je hier in Safari invoert, staat straks niet in die app.',
    h('div', { class: 'add-row' }, h('button', { class: 'btn quiet', type: 'button', id: 'install-skip', onclick: () => { lsSet(INSTALL_KEY, 1); renderView(); } }, 'Ik gebruik hem hier in Safari'))));
  if (isEmpty()) view.append(h('div', { class: 'banner' }, h('b', {}, 'Jullie bol is nog leeg'), 'Leg een reis vast die jullie al maakten, plan een nieuwe, of tik op de bol om een plek te prikken.',
    store && store.canShare ? h('div', { class: 'add-row' }, h('button', { class: 'btn quiet', type: 'button', id: 'join-hint', onclick: () => goSettings('join-code') }, 'Meedoen met de bol van een ander')) : null));
  const ons = status.ready ? onTrips() : [];
  for (const on of ons) view.append(nowBlock(on));
  const nx0 = nextTrip(), nx = nx0 && ons.some(o => o.t.id === nx0.t.id) ? null : nx0;
  if (nx) view.append(h('button', { class: 'count', type: 'button', onclick: () => showTrip(nx.t) },
    h('span', { class: 'v' }, nx.d === 0 ? 'Vandaag' : String(nx.d)),
    h('span', { class: 'what' }, nx.d === 0 ? 'vertrekken jullie: ' : nx.d === 1 ? 'dag tot ' : 'dagen tot ', h('b', {}, nx.t.name || 'de volgende reis'),
      todoLine(nx.t) && h('span', { class: 'todo' + (todoLine(nx.t).late ? ' late' : '') }, todoLine(nx.t).text))));
  view.append(h('div', { class: 'add-row' },
    h('button', { class: 'btn primary', type: 'button', id: 'new-done', disabled: !status.ready, onclick: () => openTrip(null, 'done') }, icon('plus'), 'Gemaakte reis'),
    h('button', { class: 'btn', type: 'button', id: 'new-plan', disabled: !status.ready, onclick: () => openTrip(null, 'plan') }, icon('plus'), 'Reis plannen')));
  view.append(h('div', { class: 'group-h' }, h('h2', {}, 'Gepland'), h('span', {}, plan.length ? String(plan.length) : '')));
  const pd = plan.filter(t => t.start), pu = plan.filter(t => !t.start);
  view.append(plan.length ? h('ul', { class: 'rows' }, [...pd.map(t => tripRow(t)), ...(pd.length && pu.length ? [h('li', { class: 'year' }, 'Zonder datum')] : []), ...pu.map(t => tripRow(t))]) : h('p', { class: 'empty' }, 'Nog niets gepland. Begin een reis of maak er een van een droom.'));
  view.append(h('div', { class: 'group-h' }, h('h2', {}, 'Geweest'), h('span', {}, done.length ? String(done.length) : '')));
  // per jaar, nieuwste eerst; reizen zonder datum onderaan
  const yearOf = t => (t.start || t.end || '').slice(0, 4), dated = done.filter(yearOf), undated = done.filter(t => !yearOf(t)), items = [];
  let yr = '';
  for (const t of dated) { if (yearOf(t) !== yr) { yr = yearOf(t); items.push(h('li', { class: 'year' }, yr)); } items.push(tripRow(t)); }
  if (undated.length) { if (dated.length) items.push(h('li', { class: 'year' }, 'Zonder datum')); items.push(...undated.map(t => tripRow(t))); }
  view.append(done.length ? h('ul', { class: 'rows' }, items) : h('p', { class: 'empty' }, 'Hier komen de reizen die jullie hebben gemaakt.'));
  // hints staan onder de reizen, zodat het scherm met de reizen zelf begint
  // nog niet gedeeld: laat zien dat samen bijhouden kan, zonder dat je Instellingen hoeft te zoeken
  if (store && store.canShare && status.ready) view.append(h('button', { class: 'btn quiet wide', type: 'button', id: 'share-hint', onclick: () => goSettings('share-start') }, 'Samen bijhouden? Deel deze bol'));
  if (backupDue()) {
    const last = backupAt();
    view.append(h('div', { class: 'banner', id: 'backup-due' }, h('b', {}, 'Tijd voor een back-up'),
      last ? `De laatste back-up op deze telefoon is van ${dayText(last)}.` : 'Op deze telefoon is nog geen back-up gemaakt.',
      h('div', { class: 'add-row' },
        h('button', { class: 'btn', type: 'button', id: 'backup-go', onclick: () => goSettings('backup-save') }, 'Maak een back-up'),
        h('button', { class: 'btn quiet', type: 'button', id: 'backup-later', onclick: () => { lsSet(BACKUP_KEY + '.later', Date.now()); renderView(); } }, 'Later'))));
  }
}
function renderWishes(view) {
  const src = state;
  view.append(h('div', { class: 'add-row' }, h('button', { class: 'btn primary', type: 'button', id: 'new-wish', disabled: !status.ready,
    onclick: () => pickPlace('Waar wil je heen?', place => openWish({ id: uid('w'), ...place, season: '', note: '' }, true)) }, icon('plus'), 'Droomplek toevoegen')));
  view.append(h('p', { class: 'hint' }, 'Je kunt ook op de bol tikken om een plek te prikken.'));
  view.append(h('div', { class: 'group-h' }, h('h2', {}, 'Hier willen we nog heen'), h('span', {}, src.wishes.length ? String(src.wishes.length) : '')));
  if (!src.wishes.length) return view.append(h('p', { class: 'empty' }, 'Nog geen dromen. Voeg de eerste plek toe.'));
  // per seizoen, te beginnen bij het seizoen van nu: zo zie je waar je binnenkort heen zou kunnen
  const cycle = ['lente', 'zomer', 'herfst', 'winter'], nowS = ['winter', 'winter', 'lente', 'lente', 'lente', 'zomer', 'zomer', 'zomer', 'herfst', 'herfst', 'herfst', 'winter'][new Date().getMonth()];
  const order = [...cycle.slice(cycle.indexOf(nowS)), ...cycle.slice(0, cycle.indexOf(nowS)), ''], items = [];
  for (const k of order) {
    const group = src.wishes.filter(w => (cycle.includes(w.season) ? w.season : '') === k).sort((a, b) => a.name.localeCompare(b.name, 'nl'));
    if (!group.length) continue;
    items.push(h('li', { class: 'year' }, k ? SEASONS.find(x => x[0] === k)[1] + (k === nowS ? ' · nu' : '') : 'Het hele jaar'));
    for (const w of group) {
      const been = beenAt(w);
      items.push(h('li', {}, h('button', { class: 'row', type: 'button', onclick: () => openWish(w) },
        mark('wish'),
        h('span', {}, h('b', {}, w.name), h('span', { class: 'sub' }, [countryName(w.cc), w.note].filter(Boolean).join(' · '))),
        w.who === 0 || w.who === 1 ? h('span', { class: 'who p' + w.who + ' mini' }, duo().ini[w.who]) : '',
        h('span', { class: 'when' }, been ? 'al geweest' : fromHome(w) ? `${nf.format(Math.round(fromHome(w).d))} km` : ''))));
    }
  }
  view.append(h('ul', { class: 'rows' }, items));
}
// Hoe ver is een droom van huis, en hoe lang ben je onderweg?
function fromHome(place) {
  const h0 = home();
  if (!h0) return null;
  const d = km(h0, place), via = guess(h0, place), sp = SPEED[via] || SPEED.auto;
  return { d, text: `${nf.format(Math.round(d))} km van huis · ${duration({ via, hours: (d * sp[1]) / sp[0] + sp[2] })} ${via === 'vlucht' ? 'vliegen' : 'rijden'}` };
}
// Zijn jullie op deze plek al geweest? Dezelfde naam in hetzelfde land, of vlakbij.
function beenAt(place) {
  let best = null;
  for (const t of state.trips) {
    if (t.status !== 'done') continue;
    if (t.stops.some(x => (x.cc || '') === (place.cc || '') && (norm(x.name || '') === norm(place.name || '') || km(x, place) < 20)) && (!best || (t.start || '') > (best.start || ''))) best = t;
  }
  return best;
}
function renderStats(view) {
  if (isEmpty() && !home()) return view.append(h('p', { class: 'empty' }, 'Hier komen jullie cijfers zodra je een reis hebt toegevoegd: landen, kilometers, nachten en hoeveel van de wereld jullie hebben gezien.'));
  const t = totals(), fig = (v, k) => h('div', { class: 'fig' }, h('div', { class: 'v' }, v), h('div', { class: 'k' }, k));
  const nL = t.lands.length, pct = (nL / 195) * 100, plural = (n, one, many) => `${nf.format(n)} ${n === 1 ? one : many}`;
  view.append(h('div', { class: 'figures' },
    fig(String(t.doneN), t.doneN === 1 ? 'reis gemaakt' : 'reizen gemaakt'),
    fig(String(nL), nL === 1 ? 'land bezocht' : 'landen bezocht'),
    fig(nf.format(Math.round(t.dist)), 'kilometer gereisd'),
    fig(nf.format(t.nights), t.nights === 1 ? 'nacht van huis' : 'nachten van huis')));
  view.append(h('p', { class: 'totals', id: 'stat-pct' }, `${pct < 10 ? pct.toFixed(1).replace('.', ',') : Math.round(pct)}% van de 195 landen van de wereld` + (t.areas.length ? ` · daarnaast ${plural(t.areas.length, 'gebied', 'gebieden')}: ${countries(new Set(t.areas)).join(', ')}` : '')));
  const conts = Object.keys(t.byCont).sort((a, b) => t.byCont[b].size - t.byCont[a].size);
  view.append(h('div', { class: 'group-h' }, h('h2', {}, 'Per werelddeel'), h('span', {}, conts.length ? `${conts.length} van 7` : '')));
  view.append(conts.length ? h('ul', { class: 'facts' }, conts.map(c => { const L = [...t.byCont[c]].filter(x => LANDS.has(x)).length, A = t.byCont[c].size - L; return h('li', {}, `${CONT[c]} · ${[L && plural(L, 'land', 'landen'), A && plural(A, 'gebied', 'gebieden')].filter(Boolean).join(' en ')}`, h('span', { class: 'sub' }, countries(t.byCont[c]).join(', '))); }))
    : h('p', { class: 'empty' }, 'Markeer een reis als geweest om hier landen te zien.'));
  // wat jullie gedaan hebben
  const made = [];
  if (t.regs.size) made.push(h('li', {}, `${t.regs.size} ${t.regs.size === 1 ? 'regio' : "regio's"} bezocht`, h('span', { class: 'sub' }, [...t.regs].map(r => r.split('|')[1]).sort((a, b) => a.localeCompare(b, 'nl')).join(', '))));
  if (t.favs) made.push(h('li', {}, `${t.favs} ${t.favs === 1 ? 'favoriete plek' : 'favoriete plekken'}`, h('span', { class: 'sub' }, t.favNames.join(', '))));
  if (t.far) made.push(h('li', {}, `Langste traject: ${nf.format(Math.round(t.far.d))} km`, h('span', { class: 'sub' }, `Van ${t.far.a} naar ${t.far.b}`)));
  if (t.dist > 0) made.push(h('li', {}, `${(t.dist / 40075).toFixed(2).replace('.', ',')} keer de aarde rond`, h('span', { class: 'sub' }, 'De evenaar is 40.075 km lang')));
  if (t.co2 >= 1) made.push(h('li', {}, `Ongeveer ${nf.format(Math.round(t.co2))} kg CO₂ per persoon`, h('span', { class: 'sub' }, 'Grove schatting op basis van afstand en vervoer')));
  if (t.cost > 0) made.push(h('li', {}, `${eur.format(t.costPP)} per persoon uitgegeven`, h('span', { class: 'sub' }, `${eur.format(t.cost)} samen, verdeeld over het aantal personen per reis`)));
  if (made.length) { view.append(h('div', { class: 'group-h' }, h('h2', {}, 'Gemaakt'))); view.append(h('ul', { class: 'facts' }, made)); }
  // per jaar, nieuwste eerst
  const years = {};
  for (const tr of state.trips) {
    if (tr.status !== 'done') continue;
    const y = (tr.start || tr.end || '').slice(0, 4) || 'Zonder datum', f2 = tripFacts(tr), o = (years[y] ||= { n: 0, nights: 0, dist: 0 });
    o.n++; o.nights += f2.nights; o.dist += f2.dist;
  }
  const yKeys = Object.keys(years).sort((a, b) => (a === 'Zonder datum') - (b === 'Zonder datum') || b.localeCompare(a));
  if (yKeys.length > 1 || (yKeys.length === 1 && yKeys[0] !== 'Zonder datum')) {
    view.append(h('div', { class: 'group-h' }, h('h2', {}, 'Per jaar')));
    view.append(h('ul', { class: 'facts' }, yKeys.map(y => h('li', {}, `${y} · ${plural(years[y].n, 'reis', 'reizen')}`, h('span', { class: 'sub' }, `${plural(years[y].nights, 'nacht', 'nachten')} · ${nf.format(Math.round(years[y].dist))} km`)))));
  }
  // wat er nog komt
  const ahead = [];
  if (t.nowTrip) ahead.push(h('li', {}, 'Nu onderweg', h('span', { class: 'sub' }, `${t.nowNames.join(' en ')}; telt mee zodra ${t.nowNames.length > 1 ? 'ze' : 'hij'} op Geweest ${t.nowNames.length > 1 ? 'staan' : 'staat'}`)));
  ahead.push(h('li', {}, t.planN ? plural(t.planN, 'reis gepland', 'reizen gepland') : 'Geen reis gepland', t.planN ? h('span', { class: 'sub' }, `Samen ${nf.format(Math.round(t.planDist))} km`) : null));
  ahead.push(h('li', {}, plural(state.wishes.length, 'droomplek', 'droomplekken')));
  view.append(h('div', { class: 'group-h' }, h('h2', {}, 'Nog te gaan')));
  view.append(h('ul', { class: 'facts' }, ahead));
}
function renderView() {
  renderTop();
  for (const b of $('tabs').children) b.setAttribute('aria-selected', String(b.dataset.tab === ui.tab));
  if (ui.editing) return;
  if (ui.reading) return renderReader();
  const view = $('view');
  view.replaceChildren();
  if (!status.ready) return view.append(h('p', { class: 'empty' }, status.note ? 'Even geduld.' : 'Je reizen worden opgehaald.'));
  ({ trips: renderTrips, wishes: renderWishes, stats: renderStats })[ui.tab](view);
}

// ---------- bewerken
let saveT = 0;
// Een nieuwe reis of droomplek (ed.draft) wordt pas bewaard na Bewaar, of als je het scherm verlaat (force).
function persist(force) {
  const ed = ui.editing;
  if (!ed || !ed.dirty) return;
  if (ed.draft && force !== true) return;
  const it = ed.item;
  if (ed.type === 'trip' && !it.name.trim() && !it.stops.length) { ed.dirty = false; return; }
  ed.dirty = false;
  // geen naam ingevuld: noem de reis naar de route, zodat hij in de lijst herkenbaar is
  if (ed.type === 'trip' && !it.name.trim()) { it.name = autoName(it); const el = $('trip-name'); if (el && document.activeElement !== el) el.value = it.name; }
  // velden waar de ander tegelijk aan zat, blijven zoals de ander ze bewaarde tot je zelf kiest
  const out = structuredClone(it);
  if (ed.clash) for (const [k, v] of Object.entries(ed.clash)) { if (v === undefined) delete out[k]; else out[k] = structuredClone(v); }
  ed.sent = structuredClone(out);
  (ed.type === 'trip' ? store.saveTrip(out, ed.base) : store.saveWish(out, ed.base)).catch(saveFailed);
  if (!ed.saved && ed.fromWish) { store.deleteWish(ed.fromWish).catch(saveFailed); ed.fromWish = null; }
  ed.saved = true;
}
function saveFailed() { toast('Bewaren lukte niet. Controleer je verbinding en probeer het opnieuw.'); }
// De gedeelde bol weigerde een wijziging; die staat dus niet bij de ander en is hier teruggedraaid.
function syncFailed() { toast('Bewaren op de gedeelde bol lukte niet. Je laatste wijziging is niet bewaard.', 6000); }
function touch(structural) {
  const ed = ui.editing;
  ed.dirty = true; ed.touched = true;
  clearTimeout(saveT); saveT = setTimeout(persist, 600);
  if (structural && ed.type === 'trip' && $('stops')) renderStops();
  else if (ed.type === 'trip') updateTotals();
  syncGlobe();
}
function showEditor(on) {
  $('editor').hidden = !on; $('view').hidden = on; $('tabs').hidden = on;
  if (on && ui.size === 'peek') setSize('half');
}
function closeEditor() {
  const ed0 = ui.editing;
  clearTimeout(saveT); persist(true);
  if (ed0 && ed0.clash && !ed0.gone) toast(`Je wijziging aan ${clashNames(ed0.clash)} is niet bewaard: de ander wijzigde dat tegelijk.`, 6000);
  ui.editing = null; ui.tap = null; $('tapcard').hidden = true;
  if (ui.sizeBefore) { const back = ui.sizeBefore; ui.sizeBefore = null; setSize(back); }
  showEditor(false); renderView(); syncGlobe();
  if (ed0 && ed0.fromReader && !ed0.gone && !ed0.deleting) openReader(ed0.item.id);
}
function field(label, control, full) {
  control.id ||= uid('f');
  return h('div', { class: 'field' + (full ? ' full' : '') }, h('label', { for: control.id }, label), control);
}
// Naam voorstellen uit de route, voor wie het naamveld leeg laat.
function autoName(item) {
  const stops = item.stops || [], lands = countries(new Set(stops.map(x => x.cc).filter(Boolean)));
  if (!stops.length) return '';
  if (stops.length === 1) return stops[0].name || lands[0] || '';
  if (lands.length === 1) return lands[0];
  if (lands.length === 2) return `${lands[0]} en ${lands[1]}`;
  return lands.length ? `${lands[0]} en verder` : stops[0].name || '';
}
const namePlaceholder = item => (autoName(item) ? `Bijvoorbeeld: ${autoName(item)}` : 'Bijvoorbeeld: Rondreis Portugal');

// ---------- nieuw: pas toevoegen na Bewaar
const hasContent = ed => (ed.type === 'trip' ? !!(ed.item.name.trim() || ed.item.stops.length) : true);
function draftTop() {
  return h('div', { class: 'ed-top' },
    h('button', { class: 'btn quiet', type: 'button', id: 'ed-cancel', onclick: cancelDraft }, 'Annuleer'),
    h('button', { class: 'btn primary', type: 'button', id: 'ed-save', onclick: saveDraft }, 'Bewaar'));
}
function saveDraft() {
  const ed = ui.editing;
  if (!hasContent(ed)) return toast('Geef de reis een naam of voeg een plek toe.');
  ed.dirty = true;
  closeEditor();
  toast(ed.type === 'trip' ? 'De reis is toegevoegd.' : 'De droomplek is toegevoegd.');
  if (ed.type === 'trip' && !home() && !lsNum('onze-wereldbol.thuisgevraagd')) {
    lsSet('onze-wereldbol.thuisgevraagd', 1);
    panel('Waar wonen jullie?',
      h('p', {}, 'Met een thuisbasis tekent de app elke reis vanaf huis en telt hij de heen- en terugreis mee in de kilometers. Je kiest hem één keer.'),
      h('div', { class: 'stack' },
        h('button', { class: 'btn primary', type: 'button', id: 'ask-home', onclick: () => pickPlace('Waar wonen jullie?', place => { setSettings({ home: place }); toast('Thuisbasis bewaard.'); }) }, icon('home'), 'Kies thuisbasis'),
        h('button', { class: 'btn quiet', type: 'button', onclick: closeModal }, 'Niet nu')));
  }
}
function cancelDraft() {
  const ed = ui.editing;
  const drop = () => {
    ed.dirty = false; ed.clash = null; clearTimeout(saveT);
    if (ed.type === 'trip') for (const s of ed.item.stops) dropPhotos(s.photos);
    // was hij al bewaard omdat de app naar de achtergrond ging, dan gaat hij nu weer weg
    ed.deleting = true;
    if (ed.saved) (ed.type === 'trip' ? store.deleteTrip(ed.item.id) : store.deleteWish(ed.item.id)).catch(saveFailed);
    if (ed.backTab) ui.tab = ed.backTab;
    closeEditor();
  };
  if (!ed.touched) return drop();
  confirmBox(ed.type === 'trip' ? 'Reis niet bewaren?' : 'Droomplek niet bewaren?', 'Wat je hebt ingevuld gaat verloren.', 'Gooi weg', drop);
}

// ---------- samen bewerken: wat de ander intussen wijzigde komt erbij, zonder jouw werk te overschrijven
const canon = v => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(n => [n, x[n]])) : x));
const same = (a, b) => canon(a) === canon(b);
const normItem = (type, it) => { if (type === 'trip') { it.todos ||= []; it.costs ||= []; } return it; };
const FIELD_NAMES = { name: 'de naam', start: 'de datums', end: 'de datums', note: 'de notitie', status: 'de status', stops: 'de route', todos: 'de lijstjes', costs: 'het budget', people: 'het budget', home: 'de heen- en terugreis', backVia: 'de heen- en terugreis', season: 'de beste tijd', lat: 'de plek', lng: 'de plek', cc: 'de plek' };
const clashNames = clash => [...new Set(Object.keys(clash).map(k => FIELD_NAMES[k] || 'een veld'))].join(' en ');
function mergeRemote() {
  const ed = ui.editing;
  if (!ed || !ed.saved || !status.ready || ed.deleting) return;
  const raw = (ed.type === 'trip' ? state.trips : state.wishes).find(x => x.id === ed.item.id);
  if (!raw) {
    if (!ed.seen) return; // net zelf bewaard en nog niet terug van de opslag
    ed.dirty = false; ed.gone = true; clearTimeout(saveT); closeEditor();
    return toast(ed.type === 'trip' ? 'Deze reis is op de andere telefoon verwijderd.' : 'Deze droomplek is op de andere telefoon verwijderd.', 6000);
  }
  ed.seen = true;
  const theirs = normItem(ed.type, structuredClone(raw)), base = ed.base || {}, sent = ed.sent || base, mine = ed.item;
  const taken = [], clash = { ...(ed.clash || {}) };
  for (const k of new Set([...Object.keys(theirs), ...Object.keys(base), ...Object.keys(mine)])) {
    if (k === 'id') continue;
    const t = theirs[k];
    if (same(mine[k], t)) { delete clash[k]; continue; }
    if (same(t, base[k]) || same(t, sent[k])) continue; // de ander veranderde dit veld niet
    if (same(mine[k], base[k]) || same(mine[k], sent[k])) { if (t === undefined) delete mine[k]; else mine[k] = structuredClone(t); taken.push(k); }
    else clash[k] = t; // allebei tegelijk hetzelfde veld: laat kiezen
  }
  ed.base = theirs;
  ed.clash = Object.keys(clash).length ? clash : null;
  if (taken.length) { refreshEditor(taken); toast(`Bijgewerkt: de ander wijzigde ${clashNames(Object.fromEntries(taken.map(k => [k, 1])))}.`, 4500); }
  renderClash();
}
// Zet gewijzigde velden in het open scherm, zonder dat je je plek of je cursor kwijtraakt.
function refreshEditor(keys) {
  const ed = ui.editing, it = ed.item, a = document.activeElement, aid = a && a.id, pos = a && 'selectionStart' in a ? a.selectionStart : null, top = $('editor').scrollTop;
  const put = (id, v) => { const el = $(id); if (el) el.value = v || ''; };
  if (ed.type === 'trip') {
    put('trip-name', it.name); put('trip-start', it.start); put('trip-end', it.end); put('trip-note', it.note);
    for (const v of ['plan', 'done']) { const b = $('st-' + v); if (b) b.setAttribute('aria-pressed', String(it.status === v)); }
    if (keys.some(k => ['stops', 'home', 'backVia'].includes(k))) renderStops();
    if (keys.includes('todos')) { renderChecks('todo'); renderChecks('pack'); }
    if (keys.some(k => ['costs', 'people'].includes(k))) renderCosts();
    updateTotals();
  } else { put('wish-name', it.name); put('wish-season', it.season); put('wish-note', it.note); }
  renderTop(); syncGlobe();
  $('editor').scrollTop = top;
  const el = aid && $(aid);
  if (el && el !== document.activeElement) { el.focus({ preventScroll: true }); if (pos != null) try { el.setSelectionRange(pos, pos); } catch {} }
}
function renderClash() {
  const ed = ui.editing, old = $('clash');
  if (old) old.remove();
  if (!ed || !ed.clash) return;
  const solve = mineWins => {
    const keys = Object.keys(ed.clash);
    if (!mineWins) for (const k of keys) { const t = ed.clash[k]; if (t === undefined) delete ed.item[k]; else ed.item[k] = structuredClone(t); }
    ed.clash = null; renderClash();
    if (mineWins) { ed.dirty = true; clearTimeout(saveT); persist(ed.draft ? undefined : true); } else refreshEditor(keys);
  };
  $('editor').querySelector('.ed-top').after(h('div', { class: 'banner clash', id: 'clash', role: 'alert' },
    h('b', {}, 'Jullie wijzigden tegelijk hetzelfde'), `De ander heeft zojuist ook ${clashNames(ed.clash)} gewijzigd. Welke versie wil je houden?`,
    h('div', { class: 'add-row' },
      h('button', { class: 'btn', type: 'button', id: 'clash-mine', onclick: () => solve(true) }, 'Houd de mijne'),
      h('button', { class: 'btn', type: 'button', id: 'clash-theirs', onclick: () => solve(false) }, 'Neem die van de ander'))));
}

function editorTop(...right) {
  return h('div', { class: 'ed-top' }, h('button', { class: 'btn danger', type: 'button', id: 'ed-back', style: 'color:var(--ink)', onclick: closeEditor }, icon('back'), 'Klaar'), ...right);
}

// ---------- lezen: een afgeronde reis als verhaal, bewerken is één tik verder
const showTrip = t => openReader(t.id);
function openReader(id) {
  stopPlay();
  ui.reading = id; ui.tab = 'trips';
  showEditor(true); renderReader(true); syncGlobe();
  const t = state.trips.find(x => x.id === id);
  if (t && t.stops.length) fitPlaces(way(t).pts);
}
function closeReader() { ui.reading = null; showEditor(false); renderView(); syncGlobe(); }
const shortDay = d => d.toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' }).replace('.', '');
function renderReader(fresh) {
  const t = state.trips.find(x => x.id === ui.reading), ed = $('editor'), top = fresh ? 0 : ed.scrollTop;
  if (!t) { closeReader(); return; }
  const f = tripFacts(t), w = f.w;
  // datum per plek: begindatum plus de nachten ervoor
  let day = null;
  if (t.start) { const [y, m, d] = t.start.split('-').map(Number); day = new Date(y, m - 1, d); }
  const totalsLine = [f.dist >= 1 && `${nf.format(Math.round(f.dist))} km`, f.nights && `${f.nights} ${f.nights === 1 ? 'nacht' : 'nachten'}`, f.co2 >= 1 && `ca. ${nf.format(Math.round(f.co2))} kg CO₂ per persoon`, f.cost > 0 && `${eur.format(f.cost)} ${t.status === 'done' ? 'uitgegeven' : 'begroot'}`].filter(Boolean).join(' · ');
  const body = [], running = onTrips().find(o => o.t.id === t.id), hereId = running ? running.stop.id : null;
  let n = 0, any = false;
  w.pts.forEach((s, i) => {
    if (i > 0) { const l = w.legs[i - 1]; const vn = ((l.b.home ? t.backNote : l.b.viaNote) || '').trim(); body.push(h('div', { class: 'leg rd-leg' }, `${(VIA.find(v => v[0] === l.via) || VIA[1])[1]} · ${legText(l)}${vn ? ' · ' + vn : ''}`)); }
    if (s.home) return body.push(h('div', { class: 'rd-home' }, icon('home'), i ? 'Weer thuis' : `Vertrek uit ${s.name}`));
    n++;
    const nights = +s.nights || 0;
    let dates = '';
    if (day) { const a = new Date(day); day.setDate(day.getDate() + nights); dates = nights ? `${shortDay(a)} – ${shortDay(day)}` : shortDay(a); }
    const sub = [countryName(s.cc), (regionOf(s) || {}).n, dates, nights ? `${nights} ${nights === 1 ? 'nacht' : 'nachten'}` : ''].filter(Boolean).join(' · ');
    const story = (s.story || '').trim(), photos = store.photos ? s.photos || [] : [];
    if (story || photos.length) any = true;
    const grid = h('div', { class: 'rd-photos' + (photos.length === 1 ? ' one' : photos.length % 2 ? ' odd' : '') });
    for (const id of photos) {
      const img = h('img', { alt: `Foto bij ${s.name}`, loading: 'lazy' });
      photoURL(id).then(u => { if (u) img.src = u; });
      grid.append(h('button', { class: 'ph', type: 'button', 'aria-label': 'Foto groot bekijken', onclick: () => viewPhoto(s, id, true) }, img));
    }
    const isHere = s.id === hereId;
    body.push(h('section', { class: 'rd-stop' + (isHere ? ' here' : ''), id: 'rd-' + s.id },
      h('button', { class: 'rd-name', type: 'button', 'aria-label': `${s.name} op de bol tonen`, onclick: () => globe && globe.flyTo(s.lat, s.lng, Math.max(globe.zoom, 3.5)) },
        h('span', { class: 'num' }, String(n)), h('b', {}, s.name), s.fav && icon('star'), isHere && h('span', { class: 'pill now' }, 'Vandaag hier')),
      sub && h('p', { class: 'rd-sub' }, sub),
      stayBlock(s),
      story && h('p', { class: 'rd-story' }, story),
      photos.length ? grid : null));
  });
  // bij een reis die nog komt of nu loopt: wat er nog te doen is, af te vinken zonder het formulier te openen
  const plan = t.status !== 'done', todos = t.todos || [], lists = [];
  const tick = (id, on) => { const cur = state.trips.find(x => x.id === t.id); if (!cur) return; const next = structuredClone(cur), row = (next.todos || []).find(x => x.id === id); if (!row) return; row.done = on; store.saveTrip(next, cur).catch(saveFailed); };
  if (plan) for (const [kind, title] of [['todo', 'Nog regelen'], ['pack', 'Inpakken']]) {
    const rows = todos.filter(x => x.list === kind), open = rows.filter(x => !x.done).length, late = kind === 'todo' ? rows.filter(x => !x.done && isLate(x.due)).length : 0;
    if (!rows.length) continue;
    const p2 = duo();
    const box = h('details', { class: 'sec', id: 'rd-' + kind }, h('summary', {}, title, h('span', { class: 'cnt' }, open ? `${open} open${late ? ` · ${late} te laat` : ''}` : 'alles klaar')),
      h('div', {}, ...rows.map(r => h('label', { class: 'check rd-check' + (r.done ? ' done' : ''), for: `rdc-${r.id}` },
        h('input', { type: 'checkbox', id: `rdc-${r.id}`, checked: r.done, onchange: e => tick(r.id, e.target.checked) }),
        h('span', { class: 'tx' }, r.text),
        kind === 'todo' && (r.who === 0 || r.who === 1) ? h('span', { class: 'who p' + r.who }, p2.ini[r.who]) : '',
        kind === 'todo' && r.due ? h('span', { class: 'due set' + (!r.done && isLate(r.due) ? ' late' : '') }, dueText(r.due)) : ''))));
    if (kind === 'todo' && open) box.open = true;
    lists.push(box);
  }
  if ((t.costs || []).some(c => +c.amount || (c.label || '').trim())) {
    const p3 = duo();
    lists.push(h('details', { class: 'sec', id: 'rd-cost' }, h('summary', {}, plan ? 'Budget' : 'Kosten', h('span', { class: 'cnt' }, money(f.cost))),
      h('div', {}, ...t.costs.map(c => h('div', { class: 'rd-check' }, h('span', { class: 'tx' }, c.label || 'Zonder omschrijving'),
        c.by === 0 || c.by === 1 ? h('span', { class: 'who p' + c.by }, p3.ini[c.by]) : '', h('span', { class: 'amt' }, money(+c.amount || 0)))))));
  }
  const d2 = plan && t.start && DATE.test(t.start) ? daysUntil(t.start) : null;
  const soon = d2 == null || d2 < 0 ? '' : d2 === 0 ? ' · vandaag vertrekken jullie' : ` · over ${d2} ${d2 === 1 ? 'dag' : 'dagen'}`;
  ed.replaceChildren(
    h('div', { class: 'ed-top' },
      h('button', { class: 'btn danger', type: 'button', id: 'rd-back', style: 'color:var(--ink)', onclick: closeReader }, icon('back'), 'Terug'),
      h('div', { class: 'ed-acts' },
        t.stops.length ? h('button', { class: 'btn', type: 'button', id: 'rd-share', onclick: () => shareTrip(t.id) }, 'Deel') : '',
        h('button', { class: 'btn', type: 'button', id: 'rd-edit', onclick: () => { ui.reading = null; openTrip(t); ui.editing.fromReader = true; } }, 'Bewerk'))),
    h('h2', { class: 'rd-title' }, t.name || 'Naamloze reis'),
    h('p', { class: 'rd-when' }, (when(t) || 'Zonder datum') + soon),
    tripOver(t) ? h('div', { class: 'over' }, 'Deze reis is voorbij.', h('button', { class: 'btn', type: 'button', id: 'rd-over', onclick: () => { store.saveTrip({ ...structuredClone(t), status: 'done' }, t).catch(saveFailed); toast(`${t.name || 'De reis'} staat nu bij Geweest.`); } }, 'Zet op Geweest')) : '',
    totalsLine ? h('p', { class: 'totals' }, totalsLine) : '',
    !plan && !any && t.stops.length ? h('div', { class: 'banner', id: 'rd-invite' }, h('b', {}, 'Hoe was het?'), "Voeg per plek een paar foto's en een verhaal toe, nu het nog vers is.",
      h('div', { class: 'add-row' }, h('button', { class: 'btn primary', type: 'button', id: 'rd-add-story', onclick: () => { ui.reading = null; openTrip(t); ui.editing.fromReader = true; const el = $('stops'); if (el) el.scrollIntoView({ block: 'start' }); } }, "Verhaal en foto's toevoegen"))) : '',
    ...lists,
    (t.note || '').trim() ? h('p', { class: 'rd-story rd-note' }, t.note.trim()) : '',
    ...body,
    !t.stops.length ? h('p', { class: 'empty' }, 'Deze reis heeft nog geen plekken. Tik op Bewerk om de route toe te voegen.')
      : '',
    // 5. verwijderen kan vanaf hier, zonder het formulier door te scrollen
    t.stops.length ? h('div', { class: 'stack' }, h('button', { class: 'btn', type: 'button', id: 'rd-copy', onclick: () => copyTrip(t) }, 'Kopieer als nieuw plan')) : '',
    h('div', { class: 'ed-foot' }, h('button', { class: 'btn danger', type: 'button', id: 'rd-delete', onclick: () => confirmBox('Reis verwijderen?', `${t.name || 'Deze reis'} en de route verdwijnen. Dit kun je niet terugdraaien.`, 'Verwijder reis', () => {
      for (const x of t.stops) dropPhotos(x.photos);
      store.deleteTrip(t.id).catch(saveFailed);
      if (ui.reading === t.id) closeReader();
      toast('De reis is verwijderd.');
    }) }, 'Verwijder reis')));
  ed.scrollTop = top;
  // een lopende reis opent bij de plek van vandaag
  if (fresh && hereId && $('rd-' + hereId)) $('rd-' + hereId).scrollIntoView({ block: 'start' });
}

// Zelfde route nog een keer: een nieuwe geplande reis met de plekken, het vervoer en de inpaklijst, zonder datums, verhaal en foto's.
function copyTrip(t) {
  ui.reading = null;
  openTrip(null, 'plan');
  const ed = ui.editing, it = ed.item;
  it.name = `${t.name || 'Reis'} (kopie)`;
  it.home = t.home !== false; if (t.backVia) it.backVia = t.backVia; if (t.people) it.people = t.people;
  it.stops = t.stops.map(x => ({ id: uid('s'), name: x.name, cc: x.cc, lat: x.lat, lng: x.lng, nights: +x.nights || 0, auto: true, note: '', ...(x.via ? { via: x.via } : {}), ...(x.stayName ? { stayName: x.stayName } : {}), ...(x.stayAddr ? { stayAddr: x.stayAddr } : {}) }));
  addPack(it, (t.todos || []).filter(x => x.list === 'pack').map(x => x.text));
  $('trip-name').value = it.name;
  renderChecks('pack'); touch(true);
  fitPlaces(way(it).pts);
  toast('Dit is een kopie. Vul de datums in en tik op Bewaar.', 6000);
}

// ---------- delen: één afbeelding van de reis, los van de database
let sharing = false;
async function shareTrip(id) {
  if (sharing) return;
  sharing = true;
  toast('De afbeelding wordt gemaakt.', 8000);
  try {
    const t = state.trips.find(x => x.id === id);
    if (!t) return;
    const blob = await tripImage(t);
    if (!blob) throw new Error('leeg');
    const name = `wereldbol-${norm(t.name || 'reis').replace(/ /g, '-') || 'reis'}.jpg`, file = new File([blob], name, { type: 'image/jpeg' });
    const url = URL.createObjectURL(blob), img = h('img', { class: 'big', alt: `Afbeelding van ${t.name || 'de reis'}`, src: url });
    const can = !!(navigator.canShare && navigator.canShare({ files: [file] }));
    $('toast').hidden = true;
    panel('Deel deze reis', img,
      h('p', { class: 'hint' }, 'Dit is een losse afbeelding. Wie hem krijgt, kan niet bij jullie bol.'),
      h('div', { class: 'stack' },
        can ? h('button', { class: 'btn primary', type: 'button', id: 'share-go', onclick: async () => { try { await navigator.share({ files: [file], title: t.name || 'Onze reis' }); } catch (err) { if (!err || err.name !== 'AbortError') toast('Delen lukte niet. Bewaar de afbeelding en deel hem zelf.'); } } }, 'Deel') : null,
        h('a', { class: 'btn' + (can ? '' : ' primary'), id: 'share-save', href: url, download: name }, 'Bewaar afbeelding')));
  } catch (err) { console.error(err); toast('De afbeelding maken lukte niet.'); }
  finally { sharing = false; }
}
async function tripImage(t) {
  const f = tripFacts(t), W = 1080, P = 64, CREAM = '#fff6e0', BG = '#0b1c26', GOLD = '#f2b93f';
  if (globe && t.stops.length) fitPlaces(f.w.pts, 1);
  await new Promise(r => setTimeout(r, 400));
  try { await Promise.all([document.fonts.load('64px Gloock'), document.fonts.load('600 28px Figtree')]); } catch {}
  const DISPLAY = '"Gloock", "Iowan Old Style", Georgia, serif', SANS = '"Figtree", system-ui, -apple-system, sans-serif';
  // hooguit vier foto's: eerst één per plek, daarna de rest
  const ids = [];
  for (const s of t.stops) if ((s.photos || []).length) ids.push(s.photos[0]);
  for (const s of t.stops) ids.push(...(s.photos || []).slice(1));
  const imgs = [];
  if (store.photos) for (const id of ids) {
    if (imgs.length >= 4) break;
    const u = await photoURL(id);
    if (!u) continue;
    const im = new Image(); im.src = u;
    try { await im.decode(); imgs.push(im); } catch {}
  }
  // indeling uitrekenen
  const c = document.createElement('canvas'), x = c.getContext('2d');
  const wrap = (text, font, max) => { x.font = font; const out = []; let line = ''; for (const w of text.split(/\s+/)) { const tryLine = line ? line + ' ' + w : w; if (line && x.measureText(tryLine).width > max) { out.push(line); line = w; } else line = tryLine; } if (line) out.push(line); return out.slice(0, 3); };
  const titleFont = `400 76px ${DISPLAY}`, title = wrap(t.name || 'Onze reis', titleFont, W - 2 * P);
  const nC = f.cc.size, figs = [nC > 1 && [String(nC), 'landen'], [String(t.stops.length), t.stops.length === 1 ? 'plek' : 'plekken'], f.dist >= 1 && [nf.format(Math.round(f.dist)), 'kilometer'], f.nights > 0 && [String(f.nights), f.nights === 1 ? 'nacht' : 'nachten']].filter(Boolean);
  const G = globe ? W : 0, gap = 14, inner = W - 2 * P, half = (inner - gap) / 2, tiles = [];
  let y = (G ? G - 24 : P + 40) + title.length * 86 + 54 + (figs.length ? 170 : 20);
  const rest = [...imgs];
  if (rest.length % 2) { const hh = Math.round(inner * 9 / 16); tiles.push([rest.shift(), P, y, inner, hh]); y += hh + gap; }
  while (rest.length) { tiles.push([rest.shift(), P, y, half, half], [rest.shift(), P + half + gap, y, half, half]); y += half + gap; }
  const H = y + 96;
  c.width = W; c.height = H;
  x.fillStyle = BG; x.fillRect(0, 0, W, H);
  // de bol: het vierkant rond het midden van de bol, zoals hij nu op het scherm staat
  if (G) {
    const snap = globe.snapshot(), d = snap.dpr, cw = snap.layers[0].width, ch = snap.layers[0].height;
    let side = Math.min(2.2 * snap.vp.r * d, cw, ch), sx = snap.vp.cx * d - side / 2, sy = snap.vp.cy * d - side / 2;
    sx = Math.max(0, Math.min(cw - side, sx)); sy = Math.max(0, Math.min(ch - side, sy));
    const dx = (W - G) / 2;
    for (const layer of snap.layers) x.drawImage(layer, sx, sy, side, side, dx, 0, G, G);
    const g = x.createLinearGradient(0, G - 140, 0, G); g.addColorStop(0, 'rgba(11,28,38,0)'); g.addColorStop(1, BG);
    x.fillStyle = g; x.fillRect(0, G - 140, W, 140);
  }
  // tekst
  x.textBaseline = 'alphabetic'; x.fillStyle = CREAM;
  let ty = G ? G - 24 : P + 40;
  x.font = titleFont;
  for (const line of title) { ty += 86; x.fillText(line, P, ty); }
  x.font = `500 32px ${SANS}`; x.fillStyle = 'rgba(255,246,224,.72)';
  ty += 54; x.fillText(when(t) || '', P, ty);
  if (figs.length) {
    const col = inner / figs.length;
    figs.forEach(([v, k], i) => {
      x.font = `400 64px ${DISPLAY}`; x.fillStyle = GOLD; x.fillText(v, P + i * col, ty + 100);
      x.font = `600 24px ${SANS}`; x.fillStyle = 'rgba(255,246,224,.72)'; x.fillText(k.toUpperCase(), P + i * col, ty + 138);
    });
  }
  // foto's, bijgesneden en met ronde hoeken
  for (const [im, px, py, pw, ph] of tiles) {
    const k = Math.max(pw / im.naturalWidth, ph / im.naturalHeight), sw = pw / k, sh = ph / k;
    x.save(); x.beginPath(); x.roundRect ? x.roundRect(px, py, pw, ph, 24) : x.rect(px, py, pw, ph); x.clip();
    x.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, px, py, pw, ph);
    x.restore();
  }
  x.font = `400 30px ${DISPLAY}`; x.fillStyle = 'rgba(255,246,224,.5)'; x.fillText('Onze wereldbol', P, H - 44);
  return new Promise(res => c.toBlob(res, 'image/jpeg', 0.9));
}

function openTrip(trip, statusNew) {
  stopPlay(); ui.reading = null;
  const item = trip ? structuredClone(trip) : { id: uid('t'), name: '', status: statusNew || 'plan', start: '', end: '', note: '', stops: [] };
  item.todos ||= []; item.costs ||= [];
  if (!trip) addPack(item, basePack());
  ui.editing = { type: 'trip', item, saved: !!trip, draft: !trip, seen: !!trip, base: trip ? structuredClone(item) : null, dirty: false, stopId: null, open: new Set() };
  const ed = $('editor');
  const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Status van de reis' },
    ...[['plan', 'Gepland'], ['done', 'Geweest']].map(([v, l]) => h('button', { type: 'button', id: 'st-' + v, 'aria-pressed': String(item.status === v), onclick: e => {
      item.status = v;
      for (const b of e.currentTarget.parentElement.children) b.setAttribute('aria-pressed', String(b === e.currentTarget));
      fitStatus(); touch(true);
    } }, mark(v), l)));
  const name = h('input', { class: 'title-in', id: 'trip-name', placeholder: namePlaceholder(item), maxlength: '120', value: item.name, 'aria-label': 'Naam van de reis', autocomplete: 'off', oninput: e => { item.name = e.target.value; touch(); const need = $('draft-need'); if (need) need.hidden = hasContent(ui.editing); } });
  const start = h('input', { type: 'date', id: 'trip-start', value: item.start, onchange: e => { item.start = e.target.value; checkDates('start'); touch(true); stopDates(true); } });
  const end = h('input', { type: 'date', id: 'trip-end', value: item.end, min: item.start || null, onchange: e => { item.end = e.target.value; ui.editing.autoEnd = false; checkDates('end'); touch(true); } });
  const note = h('textarea', { id: 'trip-note', placeholder: 'Tips, adressen, wat je niet wilt vergeten', oninput: e => { item.note = e.target.value; touch(); } });
  note.value = item.note || '';
  const section = (id, title, ...body) => h('details', { class: 'sec', id }, h('summary', {}, title, h('span', { class: 'cnt', id: id + '-cnt' })), ...body);
  // bij het plannen gebruik je de lijstjes het vaakst: dan staan ze boven de route
  const planFirst = item.status !== 'done' && !!trip;
  const lists = [section('sec-todo', 'Nog regelen', h('div', { id: 'list-todo' })), section('sec-pack', 'Inpakken', h('div', { id: 'list-pack' })), section('sec-cost', 'Budget', h('div', { id: 'list-cost' }))];
  if (planFirst && item.todos.some(x => x.list === 'todo' && !x.done)) lists[0].open = true;
  // bij een reis die al geweest is valt er niets meer te regelen of in te pakken
  const fitStatus = () => { const was = item.status === 'done'; lists[0].hidden = lists[1].hidden = was; lists[2].querySelector('summary').firstChild.textContent = was ? 'Kosten' : 'Budget'; };
  fitStatus();
  ed.replaceChildren(
    ...(trip ? [editorTop(seg)] : [draftTop(), h('div', { class: 'ed-row' }, seg)]), h('div', { class: 'name-field' }, field('Naam van de reis', name, true)),
    trip ? '' : h('p', { class: 'hint', id: 'draft-need' }, 'Vul een naam in of voeg een plek toe; daarna kun je bewaren.'),
    h('p', { class: 'field-err', id: 'date-err', role: 'alert', hidden: true }),
    h('div', { class: 'fields' }, field('Van', start), field('Tot', end)),
    ...(planFirst ? lists : []),
    h('div', { class: 'group-h' }, h('h2', {}, 'Route')),
    h('div', { id: 'home-row' }),
    h('ol', { class: 'stops', id: 'stops' }),
    h('p', { class: 'totals', id: 'trip-totals' }),
    h('div', { class: 'add-row' }, h('button', { class: 'btn wide', type: 'button', id: 'add-stop', onclick: () => pickPlace('Plek toevoegen aan de route', addStop) }, icon('plus'), 'Plek toevoegen')),
    h('p', { class: 'hint' }, 'Of tik op de bol om een plek te prikken.'),
    ...(planFirst ? [] : lists),
    h('div', { class: 'fields' }, field('Notities', note, true)),
    !trip ? '' : h('div', { class: 'ed-foot' }, h('button', { class: 'btn danger', type: 'button', id: 'trip-delete', onclick: () => confirmBox('Reis verwijderen?', `${item.name || 'Deze reis'} en de route verdwijnen. Dit kun je niet terugdraaien.`, 'Verwijder reis', () => {
      const ed0 = ui.editing; ed0.dirty = false; ed0.clash = null; ed0.fromReader = false; clearTimeout(saveT);
      for (const s of item.stops) dropPhotos(s.photos);
      ed0.deleting = true;
      if (ed0.saved) store.deleteTrip(item.id).catch(saveFailed);
      closeEditor();
    }) }, 'Verwijder reis')));
  showEditor(true); ed.scrollTop = 0;
  renderStops(); renderChecks('todo'); renderChecks('pack'); renderCosts(); renderTop(); syncGlobe();
  if (item.stops.length) fitPlaces(way(item).pts);
}
function addStop(place) {
  const ed = ui.editing;
  if (!ed || ed.type !== 'trip') return;
  const prev = ed.item.stops.at(-1);
  const stop = { id: uid('s'), ...place, nights: 1, auto: true, note: '' };
  if (prev) stop.via = guess(prev, place);
  ed.item.stops.push(stop); ed.stopId = stop.id;
  touch(true); fitPlaces(way(ed.item).pts);
}
function updateTotals() {
  const nm = $('trip-name'); if (nm && ui.editing && ui.editing.type === 'trip') nm.placeholder = namePlaceholder(ui.editing.item);
  const need = $('draft-need'); if (need && ui.editing) need.hidden = hasContent(ui.editing);
  const ed = ui.editing, f = tripFacts(ed.item), el = $('trip-totals');
  if (!el) return;
  el.textContent = f.w.legs.length ? `Totaal ${nf.format(Math.round(f.dist))} km · ${f.nights} ${f.nights === 1 ? 'nacht' : 'nachten'}${f.co2 >= 1 ? ` · ca. ${nf.format(Math.round(f.co2))} kg CO₂ per persoon` : ''}` : '';
}
function renderStops() {
  const ed = ui.editing, item = ed.item, stops = item.stops, list = $('stops'), h0 = home();
  $('home-row').replaceChildren(h0
    ? h('label', { class: 'check', for: 'trip-home' }, h('input', { type: 'checkbox', id: 'trip-home', checked: item.home !== false, onchange: e => { item.home = e.target.checked; touch(true); } }), `Begin en eindig thuis in ${h0.name}`)
    : h('button', { class: 'btn quiet', type: 'button', id: 'set-home', onclick: openSettings }, icon('home'), 'Thuisbasis instellen voor heen- en terugreis'));
  list.replaceChildren();
  if (!stops.length) list.append(h('li', { class: 'empty' }, h0 ? 'Nog geen plekken. Voeg de eerste bestemming toe.' : 'Nog geen plekken. Voeg de eerste toe; begin bijvoorbeeld thuis.'));
  const w = way(item);
  const legRow = (l, i) => {
    const key = l.b.home ? 'back' : l.b.id;
    const txt = h('span', {}, legText(l));
    const ic = h('span', { class: 'via-badge' }, viaIcon(l.via));
    const sel = h('select', { id: `via-${key}`, 'aria-label': `Vervoer van ${l.a.name} naar ${l.b.name}`, onchange: e => {
      if (l.b.home) item.backVia = e.target.value; else l.b.via = e.target.value;
      const n = way(item).legs[i]; ic.replaceChildren(viaIcon(n.via)); txt.textContent = legText(n); touch();
    } }, VIA.map(([v, t]) => h('option', { value: v, selected: l.via === v }, t)));
    const note = h('input', { class: 'leg-note', id: `vnote-${key}`, value: (l.b.home ? item.backNote : l.b.viaNote) || '', placeholder: 'Vluchtnummer of vertrektijd', 'aria-label': `Vluchtnummer of vertrektijd van ${l.a.name} naar ${l.b.name}`, autocomplete: 'off', maxlength: '80',
      oninput: e => { if (l.b.home) item.backNote = e.target.value; else l.b.viaNote = e.target.value; touch(); } });
    return h('li', { class: 'leg' }, ic, sel, txt, note);
  };
  let n = 0;
  w.pts.forEach((s, pi) => {
    if (pi) list.append(legRow(w.legs[pi - 1], pi - 1));
    if (s.home) return list.append(h('li', { class: 'stop home' }, h('span', { class: 'n' }, icon('home')), h('span', { class: 'name-fixed' }, 'Thuis'), h('span', { class: 'sub' }, s.name)));
    const i = n++;
    const move = d => { const j = i + d; [stops[i], stops[j]] = [stops[j], stops[i]]; touch(true); };
    // verhaal en foto's horen bij een reis die bezig of voorbij is; bij plannen staan ze achter de uitklapper
    const live = item.status === 'done' || (DATE.test(item.start || '') && daysUntil(item.start) <= 0);
    const open = ed.open.has(s.id), nPh = (s.photos || []).length, hasStay = !!(s.stayName || s.stayAddr || s.stayCode || s.stayLink);
    const moreLabel = live ? (hasStay ? `Verblijf: ${s.stayName || s.stayAddr || 'ingevuld'}` : 'Verblijf en boeking')
      : [hasStay && 'verblijf', s.story && 'verhaal', nPh && `${nPh} ${nPh === 1 ? 'foto' : "foto's"}`].filter(Boolean).join(' · ') || "Verblijf, verhaal en foto's";
    const nights = h('input', { type: 'number', id: `nights-${s.id}`, min: '0', max: '365', inputmode: 'numeric', value: String(s.nights ?? 0), 'aria-label': `Nachten in ${s.name}`, oninput: e => { s.nights = Math.max(0, Math.min(365, Math.round(+e.target.value || 0))); delete s.auto; touch(); stopDates(true); } });
    const step = d => { s.nights = Math.max(0, Math.min(365, (+s.nights || 0) + d)); delete s.auto; nights.value = String(s.nights); touch(); stopDates(true); };
    const fav = h('button', { class: 'fav-s', type: 'button', id: `fav-${s.id}`, 'aria-pressed': String(!!s.fav), 'aria-label': `${s.name} is een favoriete plek`, title: 'Favoriete plek', onclick: () => { s.fav = !s.fav; fav.setAttribute('aria-pressed', String(s.fav)); touch(); } }, icon('star'));
    list.append(h('li', { class: 'stop' },
      h('span', { class: 'n' }, String(i + 1)),
      h('input', { class: 'name', id: `name-${s.id}`, value: s.name, 'aria-label': `Naam van plek ${i + 1}`, autocomplete: 'off',
        onfocus: () => { ed.stopId = s.id; syncGlobe(); globe.flyTo(s.lat, s.lng, Math.max(globe.zoom, 3), 800); },
        oninput: e => { s.name = e.target.value; touch(); } }),
      h('div', { class: 'tools' },
        h('button', { class: 'icon-btn', type: 'button', disabled: i === 0, 'aria-label': `${s.name} eerder in de route`, onclick: () => move(-1) }, icon('up')),
        h('button', { class: 'icon-btn', type: 'button', disabled: i === stops.length - 1, 'aria-label': `${s.name} later in de route`, onclick: () => move(1) }, icon('down')),
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': `Verwijder ${s.name}`, onclick: () => {
          const go = () => { dropPhotos(s.photos); stops.splice(stops.indexOf(s), 1); touch(true); };
          if ((s.story || '').trim() || (s.photos || []).length) confirmBox(`${s.name} verwijderen?`, "Het verhaal en de foto's bij deze plek verdwijnen ook. Dit kun je niet terugdraaien.", 'Verwijder plek', go); else go();
        } }, icon('x'))),
      h('div', { class: 'meta' }, [countryName(s.cc) || 'Onbekend land', (regionOf(s) || {}).n].filter(Boolean).join(' · '), h('span', { class: 'dates', id: `dates-${s.id}` })),
      h('div', { class: 'stay-row' },
        h('div', { class: 'stepper' },
          h('button', { type: 'button', 'aria-label': `Een nacht minder in ${s.name}`, onclick: () => step(-1) }, '−'),
          nights,
          h('button', { type: 'button', 'aria-label': `Een nacht meer in ${s.name}`, onclick: () => step(1) }, '+')),
        h('span', { class: 'nl' }, 'nachten', h('span', { class: 'auto', id: `auto-${s.id}` })),
        fav),
      live && h('div', { class: 'inline' }, storyBox(s), photoGrid(s)),
      h('div', { class: 'more' },
        h('button', { class: 'more-btn', type: 'button', id: `more-${s.id}`, 'aria-expanded': String(open), onclick: () => { open ? ed.open.delete(s.id) : ed.open.add(s.id); renderStops(); } }, moreLabel, icon(open ? 'up' : 'down')),
        open && stopDetails(s, !live))));
  });
  stopDates(false);
  updateTotals();
}
// Een einddatum vóór de begindatum kan niet: zeg het en laat de einddatum leeg.
function checkDates(changed) {
  const ed = ui.editing, it = ed.item, endEl = $('trip-end'), err = $('date-err');
  if (endEl) endEl.min = it.start || '';
  const bad = DATE.test(it.start || '') && DATE.test(it.end || '') && it.end < it.start;
  if (bad) { it.end = ''; if (endEl) endEl.value = ''; ed.autoEnd = false; }
  if (err) { err.hidden = !bad; err.textContent = bad ? (changed === 'end' ? 'De einddatum ligt vóór de begindatum. Kies een latere einddatum.' : 'De einddatum lag vóór de nieuwe begindatum en is leeggemaakt.') : ''; }
}
// Datum per plek: begindatum plus de nachten ervoor. Met fill ook de einddatum, zolang je die niet zelf koos.
function stopDates(fill) {
  const ed = ui.editing, it = ed.item;
  // Staan beide datums vast, dan volgen de nachten daaruit: plekken waar je zelf niets koos, delen wat overblijft.
  const fixed = DATE.test(it.start || '') && DATE.test(it.end || '') && it.end >= it.start && !ed.autoEnd;
  const total = fixed ? Math.round((dayOf(it.end) - dayOf(it.start)) / DAY) : 0;
  if (fixed) {
    const autos = it.stops.filter(x => x.auto), rest = Math.max(0, total - it.stops.reduce((a, x) => a + (x.auto ? 0 : +x.nights || 0), 0));
    autos.forEach((x, i) => { x.nights = Math.floor(rest / autos.length) + (i < rest % autos.length ? 1 : 0); });
  }
  for (const x of it.stops) {
    const inp = $('nights-' + x.id), lab = $('auto-' + x.id);
    if (inp && document.activeElement !== inp) inp.value = String(x.nights ?? 0);
    if (lab) lab.textContent = fixed && x.auto ? 'uit de datums' : '';
  }
  const sum = it.stops.reduce((a, x) => a + (+x.nights || 0), 0), old = $('nights-hint');
  if (old) old.remove();
  if (fixed && it.stops.length && sum !== total && $('stops')) $('stops').after(h('div', { class: 'banner clash', id: 'nights-hint' },
    `De nachten tellen op tot ${sum}, maar tussen de datums zitten er ${total}.`,
    h('div', { class: 'add-row' }, h('button', { class: 'btn', type: 'button', id: 'nights-fix', onclick: () => { for (const x of it.stops) x.auto = true; touch(true); } }, 'Verdeel de nachten over de datums'))));
  let day = DATE.test(it.start || '') ? dayOf(it.start) : null;
  for (const s of it.stops) {
    const el = $('dates-' + s.id), n = +s.nights || 0;
    let txt = '';
    if (day) { const a = new Date(day); day.setDate(day.getDate() + n); txt = n ? `${shortDay(a)} – ${shortDay(day)}` : shortDay(a); }
    if (el) el.textContent = txt;
  }
  if (fill && day && it.stops.length && (!it.end || ed.autoEnd)) {
    const e = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
    if (it.end !== e) { it.end = e; const el = $('trip-end'); if (el) el.value = e; }
    ed.autoEnd = true;
  }
}
function storyBox(s) {
  const story = h('textarea', { id: `story-${s.id}`, placeholder: 'Wat deden jullie hier? Wat moet je onthouden?', 'aria-label': `Verhaal bij ${s.name}`, oninput: e => { s.story = e.target.value; touch(); } });
  story.value = s.story || '';
  return story;
}
function photoGrid(s) {
  const grid = h('div', { class: 'photos' });
  if (!store.photos) { grid.append(h('p', { class: 'hint' }, "Foto's bewaren kan in de versie op je beginscherm; daar staan ze op je telefoon zelf.")); return grid; }
  const file = h('input', { type: 'file', id: `file-${s.id}`, accept: 'image/*', multiple: true, hidden: true, onchange: async e => {
    for (const f of [...e.target.files].slice(0, 12)) {
      try { const id = uid('p'); await store.photos.put(id, await shrink(f)); (s.photos ||= []).push(id); }
      catch { toast('Een foto kon niet worden bewaard. Mogelijk is de opslag van je telefoon vol.'); break; }
    }
    touch(true);
  } });
  for (const id of s.photos || []) {
    const img = h('img', { alt: `Foto bij ${s.name}`, loading: 'lazy' });
    photoURL(id).then(u => { if (u) img.src = u; });
    grid.append(h('button', { class: 'ph', type: 'button', 'aria-label': 'Foto bekijken', onclick: () => viewPhoto(s, id) }, img));
  }
  grid.append(h('button', { class: 'ph add', type: 'button', 'aria-label': `Foto's toevoegen bij ${s.name}`, onclick: () => file.click() }, icon('plus'), "Foto's"), file);
  return grid;
}
function stopDetails(s, withStory) {
  const inp = (key, id, ph, extra = {}) => h('input', { id: `${id}-${s.id}`, value: s[key] || '', placeholder: ph, autocomplete: 'off', ...extra, oninput: e => { s[key] = e.target.value; touch(); } });
  const stay = h('div', { class: 'fields stay-in' },
    field('Verblijf', inp('stayName', 'stay-name', 'Naam van hotel of huisje', { maxlength: '120', 'data-next': `stay-addr-${s.id}` }), true),
    field('Adres', inp('stayAddr', 'stay-addr', 'Straat, plaats', { maxlength: '200', 'data-next': `stay-code-${s.id}` }), true),
    field('Reserveringscode', inp('stayCode', 'stay-code', 'Bijvoorbeeld ABC123', { maxlength: '60', 'data-next': `stay-link-${s.id}`, autocapitalize: 'characters', spellcheck: 'false' })),
    field('Link naar boeking', inp('stayLink', 'stay-link', 'https://', { maxlength: '500', type: 'url', inputmode: 'url', autocapitalize: 'none', spellcheck: 'false' })));
  return h('div', { class: 'details' }, stay, withStory && storyBox(s), withStory && photoGrid(s));
}

// ---------- verblijf tonen, in de leesweergave en onderweg
function safeUrl(v) {
  v = (v || '').trim();
  if (!v) return '';
  if (!/^https?:\/\//i.test(v)) v = 'https://' + v;
  try { const u = new URL(v); return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : ''; } catch { return ''; }
}
function stayBlock(s, compact) {
  const name = (s.stayName || '').trim(), addr = (s.stayAddr || '').trim(), code = (s.stayCode || '').trim(), link = safeUrl(s.stayLink);
  if (!name && !addr && !code && !link) return null;
  const ext = (href, text) => h('a', { href, target: '_blank', rel: 'noopener noreferrer' }, text);
  const copy = async () => { try { await navigator.clipboard.writeText(code); toast('Reserveringscode gekopieerd'); } catch { toast(code, 6000); } };
  const maps = 'https://maps.apple.com/?q=' + encodeURIComponent([name, addr || s.name].filter(Boolean).join(', '));
  // onderweg: alles op twee regels, zodat het blok in beeld past
  if (compact) return h('div', { class: 'stay compact' },
    (name || addr) && h('span', { class: 'tx' }, name && h('b', {}, name), name && addr ? ' · ' : '', addr),
    h('div', { class: 'chips' },
      (name || addr) && ext(maps, 'Kaarten'),
      code && h('button', { class: 'link', type: 'button', onclick: copy }, `Code ${code}`),
      link && ext(link, 'Boeking')));
  return h('div', { class: 'stay' },
    name && h('b', {}, name),
    addr && h('span', {}, addr),
    (name || addr) && ext('https://maps.apple.com/?q=' + encodeURIComponent([name, addr || s.name].filter(Boolean).join(', ')), 'Open in Kaarten'),
    code && h('button', { class: 'link', type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(code); toast('Reserveringscode gekopieerd'); } catch { toast(code, 6000); } } }, `Reserveringscode ${code} · kopieer`),
    link && ext(link, 'Open de boeking'));
}

// ---------- nu onderweg: waar zijn we vandaag, wat is de volgende stap
const dayOf = str => { const [y, m, d] = str.split('-').map(Number); return new Date(y, m - 1, d); };
const cap = x => x.charAt(0).toUpperCase() + x.slice(1);
const VIA_WORD = { vlucht: 'met het vliegtuig', auto: 'met de auto', trein: 'met de trein', bus: 'met de bus', boot: 'met de boot', fiets: 'op de fiets', voet: 'te voet' };
const onTrip = () => onTrips()[0] || null;
// Alle reizen die vandaag lopen; meestal één, soms een weekend binnen een langere reis.
function onTrips() {
  const now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate()), out = [];
  for (const t of state.trips) {
    if (!t.start || !DATE.test(t.start) || !t.stops.length) continue;
    const start = dayOf(t.start), nights = t.stops.reduce((a, x) => a + (+x.nights || 0), 0);
    const len = t.end && DATE.test(t.end) && t.end >= t.start ? Math.round((dayOf(t.end) - start) / DAY) : nights;
    const d = Math.round((today - start) / DAY);
    if (d < 0 || d > len) continue;
    // zijn de nachten op maar loopt de reis volgens de einddatum nog door, dan blijf je op de laatste plek tot die datum
    let cur = 0, idx = t.stops.length - 1, left = Math.max(0, len - d);
    let arrive = false;
    for (let i = 0; i < t.stops.length; i++) { const n = +t.stops[i].nights || 0; if (d < cur + n) { idx = i; left = cur + n - d; arrive = d === cur; break; } cur += n; }
    out.push({ t, day: d + 1, days: len + 1, idx, stop: t.stops[idx], left, arrive });
  }
  return out;
}
function nowBlock(on) {
  const { t, stop, idx, left } = on, w = way(t);
  const whenWord = left <= 0 ? 'Vandaag' : left === 1 ? 'Morgen' : `Over ${left} dagen`;
  let next = '';
  const nx = t.stops[idx + 1], leg = nx ? w.legs.find(l => l.b.id === nx.id) : w.legs.find(l => l.b.home && l.a.id === stop.id);
  if (leg) next = `${whenWord} ${VIA_WORD[leg.via] || ''} naar ${nx ? nx.name : 'huis'} · ${duration(leg)}${(nx ? nx.viaNote : t.backNote) ? ' · ' + (nx ? nx.viaNote : t.backNote).trim() : ''}`.replace('  ', ' ');
  else if (!nx) next = 'Dit is de laatste plek van de reis.';
  // reisdag: de reis van vandaag hoort bovenaan, met de eigen opmerking (vluchtnummer, vertrektijd)
  let today = '';
  const inLeg = on.arrive ? w.legs.find(l => l.b.id === stop.id) : null;
  if (inLeg) { const note = (stop.viaNote || '').trim(); today = `${cap(VIA_WORD[inLeg.via] || 'Op reis')} van ${inLeg.a.home ? 'huis' : inLeg.a.name} naar ${stop.name} · ${duration(inLeg)}${note ? ' · ' + note : ''}`; }
  let target = stop;
  const prev = on.arrive && idx > 0 ? t.stops[idx - 1] : null;
  const takePhoto = () => {
    if (!prev) { target = stop; return file.click(); }
    // reisdag: de foto kan nog van de vorige plek zijn
    panel('Bij welke plek hoort de foto?',
      h('div', { class: 'stack' }, ...[prev, stop].map(x => h('button', { class: 'btn' + (x === stop ? ' primary' : ''), type: 'button', onclick: () => { target = x; closeModal(); file.click(); } }, x.name))));
  };
  const file = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, id: 'now-file', onchange: async e => {
    const ids = [];
    for (const f of [...e.target.files].slice(0, 12)) {
      try { const id = uid('p'); await store.photos.put(id, await shrink(f)); ids.push(id); }
      catch { toast('Een foto kon niet worden bewaard. Mogelijk is de opslag van je telefoon vol.'); break; }
    }
    if (ids.length && saveStop(t.id, target.id, x => { (x.photos ||= []).push(...ids); })) toast(`${ids.length === 1 ? 'De foto staat' : "De foto's staan"} bij ${target.name}.`);
    e.target.value = '';
  } });
  return h('div', { class: 'now', id: 'now' },
    h('div', { class: 'k' }, `Nu onderweg · dag ${on.day} van ${on.days}`),
    h('div', { class: 'where' }, stop.name),
    h('p', {}, [t.name, left > 0 ? `nog ${left} ${left === 1 ? 'nacht' : 'nachten'} hier` : 'laatste dag hier'].filter(Boolean).join(' · ')),
    today && h('p', { class: 'today', id: 'now-today' }, h('b', {}, 'Vandaag: '), today),
    stayBlock(stop, true),
    next && h('p', { class: 'next' }, next),
    h('div', { class: 'add-row' },
      store && store.photos ? h('button', { class: 'btn', type: 'button', id: 'now-photo', onclick: takePhoto }, icon('plus'), 'Foto') : null,
      h('button', { class: 'btn', type: 'button', id: 'now-note', onclick: () => quickNote(t, stop) }, icon('plus'), 'Notitie'),
      h('button', { class: 'btn', type: 'button', id: 'now-open', onclick: () => showTrip(t) }, 'Open reis')),
    file);
}
// Bewaart een wijziging aan één plek zonder het bewerkscherm te openen.
function saveStop(tripId, stopId, change) {
  const cur = state.trips.find(x => x.id === tripId);
  const next = cur && structuredClone(cur), s = next && next.stops.find(x => x.id === stopId);
  if (!s) { toast('Deze plek bestaat niet meer.'); return false; }
  change(s);
  store.saveTrip(next, cur).catch(saveFailed);
  return true;
}
function quickNote(t, stop) {
  const ta = h('textarea', { id: 'quick-note', placeholder: 'Wat gebeurde er vandaag?', 'aria-label': `Notitie bij ${stop.name}` });
  panel(`Notitie bij ${stop.name}`,
    h('div', { class: 'fields' }, h('div', { class: 'field full' }, ta)),
    h('p', { class: 'hint' }, 'De notitie krijgt de datum van vandaag. Kies of hij bij deze plek hoort of bij de reis als geheel.'),
    h('div', { class: 'stack' },
      h('button', { class: 'btn primary', type: 'button', id: 'quick-save', onclick: () => {
        const text = ta.value.trim();
        if (!text) return toast('Typ eerst een notitie.');
        if (saveStop(t.id, stop.id, x => { x.story = ((x.story || '').trim() ? x.story.trimEnd() + '\n\n' : '') + `${shortDay(new Date())}: ${text}`; })) { closeModal(); toast(`De notitie staat bij ${stop.name}.`); }
      } }, `Bewaar bij ${stop.name}`),
      h('button', { class: 'btn', type: 'button', id: 'quick-trip', onclick: () => {
        const text = ta.value.trim();
        if (!text) return toast('Typ eerst een notitie.');
        const cur = state.trips.find(x => x.id === t.id);
        if (!cur) return toast('Deze reis bestaat niet meer.');
        const next = structuredClone(cur);
        next.note = ((next.note || '').trim() ? next.note.trimEnd() + '\n\n' : '') + `${shortDay(new Date())}: ${text}`;
        store.saveTrip(next, cur).catch(saveFailed);
        closeModal(); toast('De notitie staat bij de reis als geheel.');
      } }, 'Bewaar bij de hele reis'),
      h('button', { class: 'btn quiet', type: 'button', onclick: closeModal }, 'Annuleer')));
  ta.focus();
}

// ---------- foto's
const photoURLs = new Map();
async function photoURL(id) {
  if (photoURLs.has(id)) return photoURLs.get(id);
  try { const b = await store.photos.get(id); if (!b) return null; const u = URL.createObjectURL(b); photoURLs.set(id, u); return u; } catch { return null; }
}
function dropPhotos(ids) { if (store.photos) for (const id of ids || []) { store.photos.del(id).catch(() => {}); photoURLs.delete(id); } }
// Verkleint een foto zodat er veel passen; voor de gedeelde bol kleiner, want daar geldt een grens per foto.
async function shrink(file) {
  const max = store.photos.max || 1600, bmp = await createImageBitmap(file), k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  const enc = q => new Promise((res, rej) => c.toBlob(b => (b ? res(b) : rej(new Error('foto'))), 'image/jpeg', q));
  let blob = await enc(0.82);
  for (const q of [0.7, 0.55, 0.4]) { if (!store.photos.max || blob.size <= 650000) break; blob = await enc(q); }
  return blob;
}
async function viewPhoto(stop, id, readOnly) {
  const img = h('img', { class: 'big', alt: `Foto bij ${stop.name}` });
  img.src = (await photoURL(id)) || '';
  if (readOnly) return panel(stop.name, img);
  panel(stop.name, img, h('div', { class: 'stack' }, h('button', { class: 'btn danger', type: 'button', id: 'photo-delete', onclick: () => {
    stop.photos = stop.photos.filter(x => x !== id); dropPhotos([id]); closeModal(); touch(true);
  } }, 'Verwijder foto')));
}

// ---------- afvinklijsten en budget
const LISTS = { todo: ['Bijvoorbeeld: vlucht boeken', 'Nog te regelen'], pack: ['Bijvoorbeeld: paspoorten', 'In te pakken'] };
function renderChecks(kind) {
  const item = ui.editing.item, box = $('list-' + kind), rows = item.todos.filter(x => x.list === kind);
  if (!box) return;
  const open = rows.filter(x => !x.done).length;
  const late = kind === 'todo' ? rows.filter(x => !x.done && isLate(x.due)).length : 0;
  $(`sec-${kind}-cnt`).textContent = rows.length ? (open ? `${open} open${late ? ` · ${late} te laat` : ''}` : 'alles klaar') : '';
  const add = h('input', { id: `new-${kind}`, placeholder: LISTS[kind][0], 'aria-label': LISTS[kind][1], autocomplete: 'off', enterkeyhint: 'enter', onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); push(); } } });
  const push = () => { const text = add.value.trim(); if (!text) return; item.todos.push({ id: uid('c'), list: kind, text, done: false }); touch(); renderChecks(kind); $(`new-${kind}`).focus(); };
  box.replaceChildren(
    ...rows.map(r => h('div', { class: 'crow' + (r.done ? ' done' : '') },
      h('input', { type: 'checkbox', id: `chk-${r.id}`, checked: r.done, 'aria-label': r.text, onchange: e => { r.done = e.target.checked; touch(); renderChecks(kind); } }),
      h('input', { id: `txt-${r.id}`, value: r.text, 'aria-label': 'Tekst', autocomplete: 'off', oninput: e => { r.text = e.target.value; touch(); } }),
      kind === 'todo' && whoChip(r, 'who', 'Wie regelt dit', 'nog niemand', () => renderChecks(kind)),
      kind === 'todo' && h('button', { class: 'due' + (r.due ? ' set' : '') + (!r.done && isLate(r.due) ? ' late' : ''), type: 'button', id: `due-${r.id}`, 'aria-label': r.due ? `Klaar voor ${dueText(r.due)}, tik om te wijzigen` : 'Datum kiezen waarop dit klaar moet zijn', onclick: () => pickDue(r, kind) }, r.due ? dueText(r.due) : icon('cal')),
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': `Verwijder ${r.text}`, onclick: () => { item.todos = item.todos.filter(x => x !== r); touch(); renderChecks(kind); } }, icon('x')))),
    h('div', { class: 'crow new' }, add, h('button', { class: 'btn quiet', type: 'button', id: `add-${kind}`, onclick: push }, 'Voeg toe')),
    kind === 'todo' && rows.length ? whoLegend('nog niemand') : '',
    kind === 'pack' && packSources(item).length ? h('button', { class: 'btn quiet wide', type: 'button', id: 'pack-copy', onclick: () => packPick(item) }, 'Neem over van een eerdere reis') : '',
    kind === 'pack' && rows.length ? h('button', { class: 'btn quiet wide', type: 'button', id: 'pack-base', onclick: () => {
      const list = rows.map(r => r.text.trim()).filter(Boolean), save = () => { setSettings({ pack: list }); renderChecks('pack'); toast('Dit is nu jullie basislijst voor nieuwe reizen.'); };
      if (basePack().length) confirmBox('Basislijst vervangen?', `De basislijst heeft nu ${basePack().length} ${basePack().length === 1 ? 'ding' : 'dingen'}. Die wordt vervangen door deze lijst.`, 'Vervang', save); else save();
    } }, 'Maak dit de basislijst') : '');
}
// ---------- met z'n tweeën: wie regelt het, wie betaalde
function duo() {
  const p = Array.isArray(state.settings.people) ? state.settings.people : [], set = [0, 1].map(i => (typeof p[i] === 'string' ? p[i].trim() : ''));
  const names = set.map((n, i) => n || `Persoon ${i + 1}`);
  let ini = set.map((n, i) => (n ? n[0].toUpperCase() : String(i + 1)));
  if (set[0] && set[1] && ini[0] === ini[1]) ini = set.map(n => n[0].toUpperCase() + (n[1] || '').toLowerCase());
  return { names, ini, named: !!(set[0] || set[1]) };
}
// Rondje dat rouleert: niemand, de een, de ander.
function whoChip(row, key, what, none, after) {
  const p = duo(), v = row[key] === 0 || row[key] === 1 ? row[key] : null;
  return h('button', { class: 'who' + (v == null ? '' : ' p' + v), type: 'button', 'aria-label': `${what}: ${v == null ? none : p.names[v]}. Tik om te wisselen.`, onclick: () => {
    if (v == null) row[key] = 0; else if (v === 0) row[key] = 1; else delete row[key];
    touch(); after();
  } }, v == null ? '–' : p.ini[v]);
}
function whoLegend(none) {
  const p = duo();
  return h('p', { class: 'hint legend' }, `${p.ini[0]} = ${p.names[0]} · ${p.ini[1]} = ${p.names[1]} · – = ${none}`,
    p.named ? null : h('button', { class: 'link', type: 'button', onclick: () => goSettings('set-name-0') }, 'Vul jullie namen in'));
}
const isLate = due => !!due && DATE.test(due) && daysUntil(due) < 0;
const dueText = due => { const [, m, d] = due.split('-').map(Number); return `${d} ${MONTHS[m - 1]}`; };
function pickDue(row, kind) {
  const inp = h('input', { type: 'date', id: 'due-date', value: row.due || '' });
  const done = v => { if (v && DATE.test(v)) row.due = v; else delete row.due; closeModal(); touch(); renderChecks(kind); };
  panel('Wanneer moet dit klaar zijn?',
    h('p', {}, row.text || 'Deze taak'),
    h('div', { class: 'fields' }, field('Klaar voor', inp, true)),
    h('div', { class: 'stack' },
      h('button', { class: 'btn primary', type: 'button', id: 'due-save', onclick: () => done(inp.value) }, 'Bewaar'),
      row.due ? h('button', { class: 'btn', type: 'button', id: 'due-clear', onclick: () => done('') }, 'Geen datum') : null,
      h('button', { class: 'btn quiet', type: 'button', onclick: closeModal }, 'Annuleer')));
}

// ---------- inpaklijst hergebruiken: de basislijst uit Instellingen of de lijst van een eerdere reis
const basePack = () => (Array.isArray(state.settings.pack) ? state.settings.pack.filter(x => typeof x === 'string' && x.trim()) : []);
const packKey = t => norm(t);
function packSources(item) {
  const out = [], base = basePack();
  if (base.length) out.push({ id: 'base', name: 'Basislijst', sub: '', list: base });
  for (const t of [...state.trips].sort((a, b) => (b.start || '').localeCompare(a.start || ''))) {
    if (t.id === item.id) continue;
    const list = (t.todos || []).filter(x => x.list === 'pack' && (x.text || '').trim()).map(x => x.text.trim());
    if (list.length) out.push({ id: t.id, name: t.name || 'Naamloze reis', sub: when(t), list });
  }
  return out;
}
function addPack(item, list) {
  const have = new Set(item.todos.filter(x => x.list === 'pack').map(x => packKey(x.text)));
  let n = 0;
  for (const text of list) { const k = packKey(text); if (!k || have.has(k)) continue; have.add(k); item.todos.push({ id: uid('c'), list: 'pack', text, done: false }); n++; }
  return n;
}
function packPick(item) {
  panel('Inpaklijst overnemen',
    h('p', {}, 'Kies waar je de lijst van overneemt. Wat er al op staat, komt er niet dubbel in, en alles staat weer op niet ingepakt.'),
    h('ul', { class: 'rows' }, packSources(item).map(src => h('li', {}, h('button', { class: 'row', type: 'button', onclick: () => {
      const n = addPack(item, src.list);
      closeModal();
      if (n) { touch(); renderChecks('pack'); }
      toast(n ? `${n} ${n === 1 ? 'ding' : 'dingen'} toegevoegd aan de inpaklijst.` : 'Alles van die lijst stond er al op.');
    } }, h('span', {}, h('b', {}, src.name), h('span', { class: 'sub' }, [`${src.list.length} ${src.list.length === 1 ? 'ding' : 'dingen'}`, src.sub].filter(Boolean).join(' · '))))))));
}
function renderCosts() {
  const item = ui.editing.item, box = $('list-cost');
  const sum = () => item.costs.reduce((a, c) => a + (+c.amount || 0), 0);
  const total = h('p', { class: 'totals', id: 'cost-total' });
  const settle = h('p', { class: 'totals', id: 'cost-settle' });
  const upd = () => {
    const t = sum(), n = Math.max(1, +item.people || 2); $('sec-cost-cnt').textContent = t ? money(t) : ''; total.textContent = t ? `Totaal ${money(t)} · ${money(t / n)} per persoon` : 'Nog geen kosten ingevuld.';
    // wat de een voorschoot en de ander, gelijk gedeeld
    const paid = [0, 1].map(i => item.costs.reduce((a, c) => a + (c.by === i ? +c.amount || 0 : 0), 0)), diff = Math.round((paid[0] - paid[1]) * 50) / 100, p = duo();
    settle.hidden = !(paid[0] || paid[1]);
    settle.textContent = diff === 0 ? 'Jullie hebben evenveel voorgeschoten: niets te verrekenen.' : `${p.names[diff > 0 ? 0 : 1]} krijgt ${money(Math.abs(diff))} van ${p.names[diff > 0 ? 1 : 0]}, als jullie alles gelijk delen.`;
  };
  const people = h('input', { type: 'number', id: 'cost-people', min: '1', max: '20', inputmode: 'numeric', value: String(item.people || 2), oninput: e => { item.people = Math.max(1, Math.min(20, Math.round(+e.target.value || 2))); touch(); upd(); } });
  box.replaceChildren(
    item.costs.length ? h('div', { class: 'crow-head', 'aria-hidden': 'true' }, h('span', { class: 'c1' }, 'Omschrijving'), h('span', { class: 'c2' }, 'Bedrag'), h('span', { class: 'c3' }, 'Wie')) : '',
    ...item.costs.map(c => h('div', { class: 'crow cost' },
      h('input', { id: `cl-${c.id}`, value: c.label, placeholder: 'Bijvoorbeeld: vluchten', 'aria-label': 'Omschrijving', autocomplete: 'off', 'data-next': `ca-${c.id}`, oninput: e => { c.label = e.target.value; touch(); } }),
      h('span', { class: 'eur' }, '€'),
      h('input', { type: 'number', id: `ca-${c.id}`, min: '0', step: '0.01', inputmode: 'decimal', value: c.amount ? String(c.amount) : '', placeholder: '0', 'aria-label': 'Bedrag in euro', oninput: e => { c.amount = Math.max(0, Math.round((+e.target.value || 0) * 100) / 100); touch(); upd(); } }),
      whoChip(c, 'by', 'Wie betaalde dit', 'samen betaald', renderCosts),
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': `Verwijder ${c.label || 'kostenpost'}`, onclick: () => { item.costs = item.costs.filter(x => x !== c); touch(); renderCosts(); } }, icon('x')))),
    h('div', { class: 'add-row' }, h('button', { class: 'btn quiet wide', type: 'button', id: 'add-cost', onclick: () => { const c = { id: uid('k'), label: '', amount: 0 }; item.costs.push(c); touch(); renderCosts(); $(`cl-${c.id}`).focus(); } }, icon('plus'), 'Kostenpost toevoegen')),
    h('div', { class: 'fields' }, field('Aantal personen', people)),
    total, settle, item.costs.length ? whoLegend('samen betaald') : '');
  upd();
}

function openWish(wish, isNew) {
  stopPlay(); ui.reading = null;
  const item = structuredClone(wish);
  ui.editing = { type: 'wish', item, saved: !isNew, draft: !!isNew, seen: !isNew, base: isNew ? null : structuredClone(item), dirty: !!isNew };
  ui.tab = 'wishes';
  const name = h('input', { class: 'title-in', id: 'wish-name', value: item.name, 'aria-label': 'Naam van de plek', autocomplete: 'off', oninput: e => { item.name = e.target.value; touch(); } });
  const season = h('select', { id: 'wish-season', onchange: e => { item.season = e.target.value; touch(); } }, SEASONS.map(([v, l]) => h('option', { value: v, selected: item.season === v }, l)));
  const note = h('textarea', { id: 'wish-note', placeholder: 'Waarom willen jullie hierheen?', oninput: e => { item.note = e.target.value; touch(); } });
  note.value = item.note || '';
  const plans = state.trips.filter(t => t.status !== 'done' && !tripOver(t));
  const target = h('select', { id: 'wish-target' }, h('option', { value: '' }, 'Een nieuwe reis'), plans.map(t => h('option', { value: t.id }, t.name || 'Naamloze reis')));
  const been = beenAt(item), far = fromHome(item);
  const openLink = h('p', { class: 'hint', id: 'wish-link-open' });
  const drawLink = () => { const u = safeUrl(item.link); openLink.replaceChildren(...(u ? [h('a', { href: u, target: '_blank', rel: 'noopener noreferrer' }, 'Open de link')] : [])); openLink.hidden = !u; };
  const link = h('input', { id: 'wish-link', type: 'url', inputmode: 'url', autocapitalize: 'none', spellcheck: 'false', autocomplete: 'off', maxlength: '500', placeholder: 'https://', value: item.link || '', oninput: e => { item.link = e.target.value; touch(); drawLink(); } });
  drawLink();
  const whoBox = h('div', { class: 'who-row', id: 'wish-who' });
  const drawWho = () => { const p2 = duo(); whoBox.replaceChildren(h('span', { class: 'lbl' }, 'Wie wil hierheen'), whoChip(item, 'who', 'Wie wil hierheen', 'allebei', drawWho), h('span', {}, item.who === 0 || item.who === 1 ? p2.names[item.who] : 'Allebei')); };
  drawWho();
  // van droom naar reis: gepland, of meteen als gemaakte reis
  const toTrip = kind => {
    const place = { name: item.name || 'Plek', cc: item.cc, lat: item.lat, lng: item.lng };
    const existing = kind === 'plan' ? state.trips.find(t => t.id === target.value) : null;
    const ed0 = ui.editing; ed0.dirty = false; clearTimeout(saveT);
    // bij een nieuwe reis verdwijnt de droom pas als die reis ook echt bewaard is
    ed0.deleting = true;
    if (ed0.saved && existing) store.deleteWish(item.id).catch(saveFailed);
    ui.editing = null; ui.tab = 'trips';
    openTrip(existing || null, kind);
    if (!existing) ui.editing.backTab = 'wishes';
    if (!existing && ed0.saved) ui.editing.fromWish = item.id;
    if (!existing && !ui.editing.item.name) { ui.editing.item.name = place.name; $('trip-name').value = place.name; }
    addStop(place);
    const extra = [(item.note || '').trim(), item.season && 'beste tijd: ' + SEASONS.find(x => x[0] === item.season)[1].toLowerCase()].filter(Boolean).join(' · ');
    if (extra) {
      const tn = ui.editing.item;
      tn.note = existing && (tn.note || '').trim() ? tn.note.trimEnd() + '\n\n' + `${place.name}: ${extra}` : (tn.note || '').trim() ? tn.note : extra;
      $('trip-note').value = tn.note; touch();
    }
    toast(existing ? `${place.name} staat nu in ${existing.name || 'de reis'}` : kind === 'done' ? 'Vul de datums in en tik op Bewaar; de droom gaat dan van de lijst' : 'Tik op Bewaar om er een geplande reis van te maken');
  };
  $('editor').replaceChildren(
    ...(isNew ? [draftTop(), h('div', { class: 'ed-row' }, h('span', { class: 'lbl' }, countryName(item.cc) || 'Droomplek'))] : [editorTop(h('span', { class: 'lbl', style: 'padding-right:8px' }, countryName(item.cc) || 'Droomplek'))]), h('div', { class: 'name-field' }, field('Naam van de plek', name, true)),
    far ? h('p', { class: 'hint', id: 'wish-far' }, far.text) : '',
    h('div', { class: 'fields' }, field('Beste tijd', season, true), field('Notitie', note, true), field('Link', link, true)),
    openLink,
    whoBox,
    been && !isNew ? h('p', { class: 'hint', id: 'wish-been' }, `Jullie waren hier al: ${been.name || 'een reis'}${when(been) ? ', ' + when(been) : ''}.`) : '',
    ...(isNew ? [] : [
    h('div', { class: 'group-h' }, h('h2', {}, 'Er een reis van maken')),
    h('div', { class: 'fields' }, field('Toevoegen aan', target, true)),
    h('div', { class: 'stack' },
      h('button', { class: 'btn primary', type: 'button', id: 'wish-plan', onclick: () => toTrip('plan') }, 'Plan deze droom'),
      h('button', { class: 'btn', type: 'button', id: 'wish-done', onclick: () => toTrip('done') }, 'We zijn er geweest'))]),
    isNew ? '' : h('div', { class: 'ed-foot' }, h('button', { class: 'btn danger', type: 'button', id: 'wish-delete', onclick: () => confirmBox('Droomplek verwijderen?', `${item.name || 'Deze droomplek'} gaat van jullie lijst. Dit kun je niet terugdraaien.`, 'Verwijder droomplek', () => {
      const ed0 = ui.editing; ed0.dirty = false; ed0.clash = null; clearTimeout(saveT);
      ed0.deleting = true;
      if (ed0.saved) store.deleteWish(item.id).catch(saveFailed);
      closeEditor();
      toast('De droomplek is verwijderd.');
    }) }, 'Verwijder droomplek')));
  showEditor(true); $('editor').scrollTop = 0;
  renderTop(); syncGlobe();
  globe.flyTo(item.lat, item.lng, Math.max(globe.zoom, 3.5));
}

// ---------- back-up onthouden: wanneer is op deze telefoon voor het laatst een back-up bewaard?
const BACKUP_KEY = 'onze-wereldbol.backup', DAY = 864e5;
const lsNum = k => { try { return Number(localStorage.getItem(k)) || 0; } catch { return 0; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, String(v)); } catch {} };
const backupAt = () => lsNum(BACKUP_KEY);
const dayText = ms => new Date(ms).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });
// Herinner alleen als er iets te verliezen is: na drie maanden, of bij drie reizen zonder ooit een back-up.
function backupDue() {
  if (!status.ready || !state.trips.length) return false;
  const now = Date.now(), last = backupAt();
  if (now - lsNum(BACKUP_KEY + '.later') < 30 * DAY) return false;
  return last ? now - last > 90 * DAY : state.trips.length >= 3;
}
const backupLine = () => (backupAt() ? `Laatste back-up op deze telefoon: ${dayText(backupAt())}.` : 'Op deze telefoon is nog geen back-up gemaakt.');
function goSettings(id) { openSettings(); const el = $(id); if (el) el.scrollIntoView({ block: 'center' }); }

// ---------- vensters
function closeModal() { $('modal').hidden = true; $('modal').replaceChildren(); }
function panel(title, ...body) {
  const m = $('modal');
  m.replaceChildren(h('div', { class: 'panel', role: 'dialog', 'aria-label': title },
    h('div', { class: 'panel-h' }, h('h2', {}, title), h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Sluiten', onclick: closeModal }, icon('x'))),
    h('div', { class: 'panel-b' }, ...body)));
  m.hidden = false;
  m.onclick = e => { if (e.target === m) closeModal(); };
}
function confirmBox(title, text, yes, fn) {
  panel(title, h('p', {}, text), h('div', { class: 'stack' },
    h('button', { class: 'btn primary', type: 'button', id: 'confirm-yes', onclick: () => { closeModal(); fn(); } }, yes),
    h('button', { class: 'btn quiet', type: 'button', onclick: closeModal }, 'Annuleer')));
}

async function loadCities() {
  if (cities) return cities;
  const rows = await (await fetch('data/cities.json')).json();
  cityNorm = rows.map(r => norm(r[0]));
  cities = rows;
  return rows;
}
function cityPlace(r) {
  return { name: NL_BY_KEY.get(r[0] + '|' + r[1]) || r[0], cc: r[1], lat: r[2], lng: r[3] };
}
function searchCities(q) {
  const n = norm(q), out = [], seen = new Set();
  if (n.length < 2) return out;
  for (const [nl, [name, cc]] of Object.entries(NL_NAMES)) {
    if (!norm(nl).startsWith(n)) continue;
    const i = cities.findIndex(r => r[0] === name && r[1] === cc);
    if (i >= 0 && !seen.has(i)) { seen.add(i); out.push(cities[i]); }
  }
  for (let i = 0; i < cities.length && out.length < 6; i++) if (!seen.has(i) && cityNorm[i] === n) { seen.add(i); out.push(cities[i]); } // precies deze naam eerst
  for (let i = 0; i < cities.length && out.length < 30; i++) if (!seen.has(i) && cityNorm[i].startsWith(n)) { seen.add(i); out.push(cities[i]); }
  for (let i = 0; i < cities.length && out.length < 30 && n.length > 2; i++) if (!seen.has(i) && cityNorm[i].includes(n)) { seen.add(i); out.push(cities[i]); }
  return out;
}
function nearestCity(lat, lng, maxKm) {
  if (!cities) return null;
  let best = null, bd = maxKm;
  for (const r of cities) {
    if (Math.abs(r[2] - lat) > 1) continue;
    const d = km({ lat, lng }, { lat: r[2], lng: r[3] });
    if (d < bd) { bd = d; best = r; }
  }
  return best;
}
function pickPlace(title, cb) {
  const input = h('input', { class: 'search', id: 'place-search', type: 'search', placeholder: 'Zoek een stad of dorp', autocomplete: 'off', 'aria-label': 'Zoek een stad of dorp' });
  const list = h('ul', { class: 'results' });
  const hint = h('p', { class: 'hint' }, 'Ruim 49.000 plaatsen, ook zonder internet. Staat je plek er niet bij, sluit dit venster en tik op de bol.');
  panel(title, input, list, hint);
  // nog niets getypt: bied de plekken aan die jullie al eens gebruikten, de nieuwste reis eerst
  const recent = () => {
    const out = [], seen = new Set(), put = x => { const k = norm(x.name || '') + '|' + (x.cc || ''); if (!x.name || seen.has(k)) return; seen.add(k); out.push({ name: x.name, cc: x.cc, lat: x.lat, lng: x.lng }); };
    if (ui.editing && ui.editing.type === 'trip') ui.editing.item.stops.forEach(put);
    for (const t of [...state.trips].sort((a, b) => (b.start || '').localeCompare(a.start || ''))) t.stops.forEach(put);
    state.wishes.forEach(put);
    return out.slice(0, 8);
  };
  const run = () => {
    if (norm(input.value).length < 2) {
      const mine = recent();
      list.replaceChildren(...(mine.length ? [h('li', { class: 'results-h' }, 'Eerder gebruikt')] : []), ...mine.map(p => h('li', {}, h('button', { type: 'button', onclick: () => { closeModal(); cb(p); } }, h('b', {}, p.name), h('span', {}, countryName(p.cc) || '')))));
      hint.hidden = false; hint.textContent = 'Ruim 49.000 plaatsen, ook zonder internet. Staat je plek er niet bij, sluit dit venster en tik op de bol.';
      return;
    }
    if (!cities) return;
    const found = searchCities(input.value);
    list.replaceChildren(...found.map(r => {
      const p = cityPlace(r);
      return h('li', {}, h('button', { type: 'button', onclick: () => { closeModal(); cb(p); } }, h('b', {}, p.name), h('span', {}, `${countryName(r[1]) || r[1]} · ${nf.format(r[4])} inwoners`)));
    }));
    hint.hidden = found.length > 0;
    if (!found.length && norm(input.value).length >= 2) { hint.hidden = false; hint.textContent = 'Niets gevonden. Probeer de Engelse of lokale naam, of sluit dit venster en tik op de bol.'; }
  };
  input.addEventListener('input', run);
  run();
  loadCities().then(run, () => { hint.textContent = 'De plaatsenlijst kon niet worden geladen. Sluit dit venster en tik op de bol om een plek te prikken.'; });
  input.focus();
}

function onTap(g, country) {
  if (ui.play) return;
  const card = $('tapcard');
  if (!g) { ui.tap = null; card.hidden = true; return syncGlobe(); }
  if (!status.ready) return;
  const city = nearestCity(g.lat, g.lng, 25);
  const place = city ? cityPlace(city) : { name: country ? `Plek in ${country.n}` : 'Plek op zee', cc: country ? country.a : '', lat: +g.lat.toFixed(3), lng: +g.lng.toFixed(3) };
  if (!city) loadCities().catch(() => {});
  ui.tap = place;
  const done = () => { ui.tap = null; card.hidden = true; };
  const acts = ui.editing && ui.editing.type === 'trip'
    ? [h('button', { class: 'btn primary', type: 'button', id: 'tap-add', onclick: () => { done(); addStop(place); } }, 'Zet in de route')]
    : !city && !country ? [] // midden op zee valt er niets vast te leggen
    : [h('button', { class: 'btn', type: 'button', id: 'tap-wish', onclick: () => { done(); if (ui.editing) closeEditor(); openWish({ id: uid('w'), ...place, season: '', note: '' }, true); } }, 'Droom'),
       h('button', { class: 'btn primary', type: 'button', id: 'tap-done', onclick: () => { done(); if (ui.editing) closeEditor(); openTrip(null, 'done'); addStop(place); } }, 'Geweest'),
       h('button', { class: 'btn', type: 'button', id: 'tap-trip', onclick: () => { done(); if (ui.editing) closeEditor(); openTrip(null, 'plan'); addStop(place); } }, 'Plannen')];
  // staat hier al een reis, laat die dan eerst zien
  const cc = place.cc, hereTrips = !ui.editing && cc ? state.trips.filter(t => t.stops.some(x => x.cc === cc)).sort((a, b) => (b.start || '').localeCompare(a.start || '')).slice(0, 3) : [];
  card.replaceChildren(
    hereTrips.length ? h('div', { class: 'here' }, h('span', { class: 'lbl' }, `Jullie reizen in ${countryName(cc) || 'dit land'}`),
      ...hereTrips.map(t => h('button', { class: 'row', type: 'button', onclick: () => { done(); syncGlobe(); showTrip(t); } }, mark(t.status === 'done' ? 'done' : 'plan'), h('span', {}, h('b', {}, t.name || 'Naamloze reis')), h('span', { class: 'when' }, when(t))))) : '',
    h('div', { class: 't' }, h('b', {}, acts.length ? place.name : 'Hier is zee'), h('span', {}, !acts.length ? 'Tik op land, of zoek een plaats via Gemaakte reis of Reis plannen.' : city ? countryName(place.cc) : country ? 'Eigen plek, de naam kun je straks aanpassen' : 'Geen land gevonden')),
    h('div', { class: 'acts' }, ...acts),
    h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Sluiten', onclick: () => { done(); syncGlobe(); } }, icon('x')));
  card.hidden = false;
  syncGlobe();
}
function onPin(pin) {
  if (ui.play || !pin.ref) return;
  const src = state;
  if (pin.ref.type === 'home') return openSettings();
  if (pin.ref.type === 'wish') {
    if (ui.editing && ui.editing.type === 'wish' && ui.editing.item.id === pin.ref.id) return;
    const w = src.wishes.find(x => x.id === pin.ref.id);
    if (!w) return;
    if (ui.editing) closeEditor();
    return openWish(w);
  }
  if (ui.editing && ui.editing.type === 'trip' && ui.editing.item.id === pin.ref.id) {
    ui.editing.stopId = pin.ref.stopId; syncGlobe();
    const el = $('name-' + pin.ref.stopId);
    if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    return;
  }
  const t = src.trips.find(x => x.id === pin.ref.id);
  if (!t) return;
  if (!ui.editing && ui.reading === t.id) { const el = $('rd-' + pin.ref.stopId); if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
  if (ui.editing) closeEditor();
  ui.tab = 'trips';
  showTrip(t);
  if (ui.editing) { ui.editing.stopId = pin.ref.stopId; syncGlobe(); }
}

// ---------- tijdlijn
function startPlay() {
  const trips = state.trips.filter(t => t.status === 'done' && t.stops.length).sort((a, b) => (a.start || '9999').localeCompare(b.start || '9999')).map(t => ({ ...t, _w: way(t) }));
  if (!trips.length) return toast('Er is nog geen afgeronde reis om af te spelen.');
  if (ui.editing) closeEditor();
  if (ui.reading) closeReader();
  $('tapcard').hidden = true; ui.tap = null;
  ui.play = { trips, ti: 0, si: 0, t: 0, timer: 0 };
  if (!wide()) setSize('peek');
  $('layers').hidden = true;
  renderTop(); playStep();
}
function playStep() {
  const p = ui.play;
  if (!p) return;
  const trip = p.trips[p.ti], stop = trip._w.pts[p.si], cap = $('caption');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const photoId = !stop.home && store.photos ? (stop.photos || [])[0] : null, story = (!stop.home && stop.story || '').trim();
  const img = photoId ? h('img', { class: 'cap-photo', alt: `Foto bij ${stop.name}` }) : null;
  if (img) photoURL(photoId).then(u => { if (u) img.src = u; else img.remove(); });
  const advance = () => {
    if (ui.play !== p) return;
    p.atStop = false;
    if (++p.si >= trip._w.pts.length) { p.si = 0; p.ti++; }
    if (p.ti >= p.trips.length) { stopPlay(); globe.flyTo(stop.lat, stop.lng, 1, 1600); } else playStep();
  };
  const hold = reduce ? 1400 : img || story ? 3200 : 750; // bij een foto of verhaal even stilstaan
  const pause = h('button', { class: 'ghost', type: 'button', id: 'play-pause', onclick: () => {
    p.paused = !p.paused; pause.textContent = p.paused ? 'Verder' : 'Pauze';
    clearTimeout(p.timer);
    if (!p.paused && p.atStop) advance();
  } }, p.paused ? 'Verder' : 'Pauze');
  const next = h('button', { class: 'ghost', type: 'button', id: 'play-next', onclick: () => {
    clearTimeout(p.timer); globe.stop(); p.atStop = false; p.si = 0; p.ti++;
    if (p.ti >= p.trips.length) stopPlay(); else playStep();
  } }, p.ti + 1 < p.trips.length ? 'Volgende reis' : 'Einde');
  cap.replaceChildren(...[
    img,
    h('div', { class: 'when' }, when(trip) || 'Zonder datum'), h('div', { class: 'what' }, trip.name || 'Naamloze reis'),
    h('div', { class: 'where' }, stop.home ? 'Thuis' : [stop.name, countryName(stop.cc)].filter(Boolean).join(', ')),
    story ? h('div', { class: 'cap-story' }, story.length > 140 ? story.slice(0, 137) + '…' : story) : null,
    h('div', { class: 'cap-acts' }, pause, next)].filter(Boolean));
  cap.hidden = false;
  p.t = 0; p.atStop = false;
  globe.flyTo(stop.lat, stop.lng, 3.2, reduce ? 1 : p.si === 0 ? 1500 : 1300, {
    onStep: t => { if (ui.play === p) { p.t = t; syncGlobe(); } },
    done: () => {
      if (ui.play !== p) return;
      p.t = 1; p.atStop = true; syncGlobe();
      if (!p.paused) p.timer = setTimeout(advance, hold);
    },
  });
}
function stopPlay() {
  const p = ui.play;
  if (!p) return;
  clearTimeout(p.timer); ui.play = null; globe.stop();
  $('caption').hidden = true; $('layers').hidden = false;
  if (!wide() && ui.size === 'peek') setSize('half');
  renderTop(); syncGlobe();
}

// ---------- instellingen en back-up
const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const num = (v, lo, hi) => Math.max(lo, Math.min(hi, Number(v) || 0));
function cleanPlace(p) { return { name: str(p.name, 120), cc: str(p.cc, 2).toUpperCase(), lat: num(p.lat, -90, 90), lng: num(p.lng, -180, 180) }; }
const DATE = /^\d{4}-\d{2}-\d{2}$/, ID = /^[a-z0-9]{4,40}$/, isVia = v => VIA.some(x => x[0] === v);
function readBackup(text) {
  const d = JSON.parse(text);
  if (!d || !Array.isArray(d.trips) || !Array.isArray(d.wishes)) throw new Error('vorm');
  const arr = v => (Array.isArray(v) ? v : []);
  const photos = {};
  for (const [id, url] of Object.entries(d.photos && typeof d.photos === 'object' ? d.photos : {})) if (ID.test(id) && typeof url === 'string' && url.startsWith('data:image/jpeg;base64,')) photos[id] = url;
  const set = d.settings && typeof d.settings === 'object' ? d.settings : {};
  return {
    photos,
    settings: { ...(set.home && typeof set.home === 'object' ? { home: cleanPlace(set.home) } : {}), regions: set.regions !== false, names: set.names !== false, ...(arr(set.people).length ? { people: [0, 1].map(i => str(set.people[i], 30).trim()) } : {}), ...(arr(set.pack).length ? { pack: arr(set.pack).slice(0, 300).map(x => str(x, 200).trim()).filter(Boolean) } : {}) },
    trips: d.trips.slice(0, 2000).map(t => ({ id: uid('t'), name: str(t.name, 120), status: t.status === 'done' ? 'done' : 'plan', start: DATE.test(t.start) ? t.start : '', end: DATE.test(t.end) ? t.end : '', note: str(t.note, 5000),
      home: t.home !== false, ...(isVia(t.backVia) ? { backVia: t.backVia } : {}), ...(str(t.backNote, 80) ? { backNote: str(t.backNote, 80) } : {}), people: Math.round(num(t.people || 2, 1, 20)),
      todos: arr(t.todos).slice(0, 300).map(c => ({ id: uid('c'), list: c.list === 'pack' ? 'pack' : 'todo', text: str(c.text, 200), done: !!c.done, ...(c.who === 0 || c.who === 1 ? { who: c.who } : {}), ...(DATE.test(c.due) ? { due: c.due } : {}) })),
      costs: arr(t.costs).slice(0, 300).map(c => ({ id: uid('k'), label: str(c.label, 120), amount: num(c.amount, 0, 1e7), ...(c.by === 0 || c.by === 1 ? { by: c.by } : {}) })),
      stops: arr(t.stops).slice(0, 200).map(s => ({ id: uid('s'), ...cleanPlace(s), nights: Math.round(num(s.nights, 0, 365)), ...(isVia(s.via) ? { via: s.via } : {}), ...(s.auto ? { auto: true } : {}), ...Object.fromEntries([['viaNote', 80], ['stayName', 120], ['stayAddr', 200], ['stayCode', 60], ['stayLink', 500]].filter(([k]) => str(s[k], 1)).map(([k, n]) => [k, str(s[k], n)])), note: str(s.note, 2000), story: str(s.story, 5000), fav: !!s.fav, photos: arr(s.photos).filter(x => typeof x === 'string' && photos[x]).slice(0, 50) })) })),
    wishes: d.wishes.slice(0, 2000).map(w => ({ id: uid('w'), ...cleanPlace(w), season: SEASONS.some(s => s[0] === w.season) ? w.season : '', note: str(w.note, 2000), ...(str(w.link, 500) ? { link: str(w.link, 500) } : {}), ...(w.who === 0 || w.who === 1 ? { who: w.who } : {}) })),
  };
}
const toDataURL = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
function fromDataURL(url) { const bin = atob(url.split(',')[1]), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type: 'image/jpeg' }); }
async function backupJSON() {
  const photos = {};
  if (store.photos) for (const t of state.trips) for (const s of t.stops) for (const id of s.photos || []) { try { const b = await store.photos.get(id); if (b) photos[id] = await toDataURL(b); } catch {} }
  return JSON.stringify({ app: 'onze-wereldbol', versie: 2, bewaard: new Date().toISOString(), settings: state.settings, trips: state.trips, wishes: state.wishes, photos });
}
function setSettings(patch) {
  state.settings = { ...state.settings, ...patch };
  for (const k of Object.keys(state.settings)) if (state.settings[k] == null) delete state.settings[k];
  regionCache.clear();
  store.saveSettings(state.settings).catch(saveFailed);
  if (regionsOn() && !regions) loadRegions().then(() => { syncGlobe(); renderView(); }, () => toast("De regio's konden niet worden geladen."));
  renderView(); syncGlobe();
  if (ui.editing && ui.editing.type === 'trip') { renderStops(); if ('people' in patch) { renderChecks('todo'); renderCosts(); } }
}
// ---------- samen gebruiken (gedeelde bol)
const CODE = /^[a-z0-9]{24,40}$/;
function newCode() { const a = crypto.getRandomValues(new Uint8Array(26)); return [...a].map(b => (b % 36).toString(36)).join(''); }
function linkTo(code, carry) {
  try { localStorage.setItem(CODE_KEY, code); if (carry) localStorage.setItem(CODE_KEY + '.meenemen', '1'); } catch { return toast('Deze browser staat geen opslag toe, dus koppelen lukt hier niet.'); }
  location.reload();
}
// Na het koppelen: zet wat op deze telefoon stond bij de gedeelde bol.
async function carryOver() {
  let flag = null;
  try { flag = localStorage.getItem(CODE_KEY + '.meenemen'); localStorage.removeItem(CODE_KEY + '.meenemen'); } catch {}
  if (!flag || store.mode !== 'sync') return;
  const loc = localData();
  if (!loc.state.trips.length && !loc.state.wishes.length && !Object.keys(loc.state.settings).length) return;
  await store.addAll(loc.state, loc.photos);
  toast('De reizen van deze telefoon staan nu op de gedeelde bol.');
}
async function unlink() {
  // bewaar eerst een kopie van de gedeelde bol op deze telefoon, zodat er niets lijkt te verdwijnen
  const loc = localData();
  if (status.ready) {
    loc.write(state);
    if (loc.photos && store.photos) for (const t of state.trips) for (const s of t.stops) for (const id of s.photos || []) { try { const b = await store.photos.get(id); if (b) await loc.photos.put(id, b); } catch {} }
  }
  try { localStorage.removeItem(CODE_KEY); } catch {}
  location.reload();
}
// Uitnodigen: een link met de bolcode erin, zodat de ander niets hoeft over te typen.
const inviteUrl = code => location.origin + location.pathname + '#bol=' + code;
async function invite() {
  const url = inviteUrl(store.code);
  if (navigator.share) {
    try { await navigator.share({ title: 'Onze wereldbol', text: 'Doe mee met onze wereldbol. Open deze link op je telefoon.', url }); return; }
    catch (err) { if (err && err.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(url); toast('Uitnodigingslink gekopieerd'); }
  catch { toast('Delen lukte niet. Kopieer de bolcode hieronder.'); }
}
// Geopend via een uitnodigingslink: vraag één keer of deze telefoon mee wil doen.
function checkInvite() {
  const m = /^#bol=([a-z0-9]{24,40})$/i.exec(location.hash);
  if (!m) return;
  const code = m[1].toLowerCase();
  try { history.replaceState(null, '', location.pathname + location.search); } catch {} // de code hoort niet in de adresbalk te blijven staan
  if (self.claude && self.claude.use) return;
  if (store.mode === 'sync' || store.mode === 'sync-fout') {
    return toast(store.code === code ? 'Deze telefoon doet al mee met deze bol.' : 'Deze telefoon is al gekoppeld aan een andere bol. Ontkoppel eerst bij Instellingen.', 6000);
  }
  if (!store.canShare) return;
  const mine = state.trips.length + state.wishes.length;
  const joinBtns = quiet => [
    h('button', { class: 'btn' + (quiet ? '' : ' primary'), type: 'button', id: 'invite-carry', onclick: () => linkTo(code, true) }, mine ? `Koppel en neem mijn ${mine} ${mine === 1 ? 'item' : 'items'} mee` : quiet ? 'Koppel toch in deze browser' : 'Doe mee'),
    mine ? h('button', { class: 'btn', type: 'button', id: 'invite-plain', onclick: () => linkTo(code, false) }, 'Koppel zonder mijn reizen') : null,
    h('button', { class: 'btn quiet', type: 'button', onclick: closeModal }, 'Niet nu')];
  // Op een iPhone heeft de app op het beginscherm eigen opslag: koppelen in Safari geldt daar niet.
  if ('standalone' in navigator && !navigator.standalone) {
    return panel('Je bent uitgenodigd',
      h('p', {}, 'Zet de app eerst op je beginscherm: tik onderin op Deel en kies "Zet op beginscherm". Open hem daarna vanaf het beginscherm.'),
      h('p', {}, 'Kopieer nu de bolcode en plak hem in de app bij Instellingen, onder Samen gebruiken.'),
      h('div', { class: 'stack' },
        h('button', { class: 'btn primary', type: 'button', id: 'invite-copy', onclick: async () => { try { await navigator.clipboard.writeText(code); toast('Bolcode gekopieerd. Zet de app nu op je beginscherm.', 6000); } catch { toast('Kopiëren lukte niet. Vraag de bolcode aan wie je uitnodigde.', 6000); } } }, 'Kopieer bolcode'),
        ...joinBtns(true)));
  }
  panel('Je bent uitgenodigd',
    h('p', {}, 'Iemand nodigt je uit voor een gedeelde bol. Als je meedoet, zien en wijzigen jullie dezelfde reizen.'),
    h('div', { class: 'stack' }, ...joinBtns(false)));
}
function justShared() {
  if (!lsNum(CODE_KEY + '.nieuw')) return;
  try { localStorage.removeItem(CODE_KEY + '.nieuw'); } catch {}
  if (store.mode !== 'sync') return;
  const code = h('input', { id: 'new-code', readonly: true, value: store.code, 'aria-label': 'Bolcode' });
  panel('Jullie bol is gedeeld',
    h('p', {}, 'Nodig de ander uit met een link. Die hoeft dan niets over te typen.'),
    h('div', { class: 'stack' }, h('button', { class: 'btn primary', type: 'button', id: 'new-invite', onclick: invite }, 'Nodig iemand uit')),
    h('div', { class: 'group-h' }, h('h2', {}, 'Bewaar de bolcode')),
    h('p', {}, 'De bolcode is de enige sleutel tot jullie reizen. Bewaar hem op een veilige plek, bijvoorbeeld in je wachtwoordbeheerder. Zonder de code kom je op een nieuwe telefoon niet meer bij jullie bol.'),
    h('div', { class: 'fields' }, h('div', { class: 'field full' }, h('label', { for: 'new-code' }, 'Bolcode'), code)),
    h('div', { class: 'stack' },
      h('button', { class: 'btn', type: 'button', id: 'new-copy', onclick: async () => { try { await navigator.clipboard.writeText(store.code); toast('Bolcode gekopieerd'); } catch { code.select(); toast('Kopieer de geselecteerde code'); } } }, 'Kopieer bolcode'),
      h('button', { class: 'btn quiet', type: 'button', onclick: closeModal }, 'Klaar')));
}
function shareSection() {
  if (self.claude && self.claude.use) return [];
  const head = h('div', { class: 'group-h' }, h('h2', {}, 'Samen gebruiken'));
  if (store.mode === 'sync' || store.mode === 'sync-fout') {
    const code = h('input', { id: 'bol-code', readonly: true, value: store.code, 'aria-label': 'Bolcode' });
    return [head,
      h('p', {}, 'Deze telefoon is gekoppeld aan een gedeelde bol. Iedereen met de uitnodigingslink of de bolcode ziet en wijzigt dezelfde reizen. Deel ze dus alleen met wie mee mag doen.'),
      h('div', { class: 'stack' }, h('button', { class: 'btn primary', type: 'button', id: 'code-invite', onclick: invite }, 'Nodig iemand uit')),
      h('p', { class: 'hint' }, 'Bewaar de bolcode ook zelf op een veilige plek. Zonder de code kom je op een nieuwe telefoon niet meer bij jullie reizen.'),
      h('div', { class: 'fields' }, h('div', { class: 'field full' }, h('label', { for: 'bol-code' }, 'Bolcode'), code)),
      h('div', { class: 'stack' },
        h('button', { class: 'btn', type: 'button', id: 'code-copy', onclick: async () => { try { await navigator.clipboard.writeText(store.code); toast('Bolcode gekopieerd'); } catch { code.select(); toast('Kopieer de geselecteerde code'); } } }, 'Kopieer bolcode'),
        h('button', { class: 'btn danger', type: 'button', id: 'code-unlink', onclick: () => confirmBox('Deze telefoon ontkoppelen?', 'Je houdt een kopie van de reizen op deze telefoon, maar wijzigingen gaan niet meer naar de ander. De gedeelde bol zelf blijft bestaan.', 'Ontkoppel', unlink) }, 'Ontkoppel deze telefoon'))];
  }
  if (!store.canShare) return [head, h('p', { class: 'hint' }, 'Samen gebruiken is nog niet ingesteld voor deze app. Je reizen staan alleen op dit toestel.')];
  const mine = state.trips.length + state.wishes.length;
  const input = h('input', { id: 'join-code', placeholder: 'Plak hier de bolcode', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', 'aria-label': 'Bolcode van de ander', oninput: e => { const a = $('join-acts'); if (a) a.hidden = !e.target.value.trim(); } });
  const join = carry => { const c = input.value.trim().replace(/^.*#bol=/i, '').toLowerCase(); if (!CODE.test(c)) return toast('Dit is geen geldige bolcode. Kopieer de hele code uit de Instellingen van de ander.'); linkTo(c, carry); };
  return [head,
    h('p', {}, 'Houd samen één bol bij op twee telefoons. De reizen staan dan ook online in jullie eigen database, niet meer alleen op dit toestel.'),
    h('div', { class: 'stack' }, h('button', { class: 'btn primary', type: 'button', id: 'share-start', disabled: !status.ready, onclick: () => { lsSet(CODE_KEY + '.nieuw', 1); linkTo(newCode(), true); } }, 'Deel deze bol')),
    h('p', { class: 'hint' }, 'Of doe mee met de bol van een ander:'),
    h('div', { class: 'fields' }, h('div', { class: 'field full' }, input)),
    h('div', { class: 'stack', id: 'join-acts', hidden: true },
      h('button', { class: 'btn', type: 'button', id: 'join-carry', onclick: () => join(true) }, mine ? `Koppel en neem mijn ${mine} ${mine === 1 ? 'item' : 'items'} mee` : 'Koppel aan deze bol'),
      mine ? h('button', { class: 'btn quiet', type: 'button', id: 'join-plain', onclick: () => join(false) }, 'Koppel zonder mijn reizen') : null)];
}
function openSettings() {
  const h0 = home(), ok = status.ready;
  const filename = `wereldbol-${new Date().toISOString().slice(0, 10)}.json`;
  const msg = h('p', { class: 'hint', role: 'status' });
  const file = h('input', { type: 'file', id: 'backup-file', accept: '.json,application/json', hidden: true, onchange: async e => {
    const f = e.target.files[0];
    if (!f) return;
    let data;
    try { data = readBackup(await f.text()); } catch { msg.textContent = 'Dit bestand is geen back-up van de wereldbol. Kies het .json-bestand dat je eerder hebt bewaard.'; return; }
    const nPh = Object.keys(data.photos).length;
    const shared = store.mode === 'sync';
    const replace = async () => {
      if (ui.editing) { ui.editing.dirty = false; closeEditor(); }
      try {
        if (store.photos) { await store.photos.clear(); photoURLs.clear(); for (const [id, url] of Object.entries(data.photos)) await store.photos.put(id, fromDataURL(url)); }
        else for (const t of data.trips) for (const s of t.stops) s.photos = [];
        await store.replaceAll(data); toast('De back-up is teruggezet.');
      } catch { saveFailed(); }
    };
    panel('Back-up terugzetten?',
      h('p', {}, `Het bestand bevat ${data.trips.length} ${data.trips.length === 1 ? 'reis' : 'reizen'}, ${data.wishes.length} ${data.wishes.length === 1 ? 'droomplek' : 'droomplekken'} en ${nPh} ${nPh === 1 ? 'foto' : "foto's"}. Alles wat er nu staat wordt hierdoor vervangen${shared ? ', ook op de andere telefoon' : ''}. Dit kun je niet terugdraaien.`),
      isEmpty() ? null : h('p', { class: 'hint' }, 'Twijfel je? Maak dan eerst een back-up van wat er nu staat.'),
      h('div', { class: 'stack' },
        isEmpty() ? null : h('button', { class: 'btn', type: 'button', id: 'restore-first', onclick: () => { goSettings('backup-save'); toast('Bewaar eerst een back-up en zet daarna het bestand terug.', 6000); } }, 'Eerst een back-up maken'),
        h('button', { class: 'btn primary', type: 'button', id: 'confirm-yes', onclick: () => { closeModal(); replace(); } }, 'Vervang alles'),
        h('button', { class: 'btn quiet', type: 'button', onclick: closeModal }, 'Annuleer')));
  } });
  const save = h('button', { class: 'btn', type: 'button', id: 'backup-save', disabled: !ok || isEmpty(), onclick: async () => {
    let json = '';
    try {
      json = await backupJSON();
      if (self.claude && self.claude.use) {
        const dl = await self.claude.use('downloads');
        if (!dl) throw new Error('geen');
        await dl.save({ filename, data: json });
      } else {
        // Op een telefoon via het deelmenu (Bewaar in Bestanden): een gewone download werkt in een app op het beginscherm niet altijd.
        const file = new File([json], filename, { type: 'application/json' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          const share = async () => {
            try { await navigator.share({ files: [file], title: 'Back-up van Onze wereldbol' }); return 'ok'; }
            catch (err) { return err && err.name === 'AbortError' ? 'stop' : 'nee'; }
          };
          const done = () => { msg.textContent = 'De back-up is gedeeld of bewaard. Bewaar hem bijvoorbeeld in Bestanden of iCloud.'; lsSet(BACKUP_KEY, Date.now()); const bl = $('backup-last'); if (bl) bl.textContent = backupLine(); renderView(); };
          const first = await share();
          if (first === 'ok') return done();
          if (first === 'stop') { msg.textContent = 'Bewaren is afgebroken. Er is geen back-up gemaakt.'; return; }
          // het samenstellen duurde te lang voor één tik: het bestand staat klaar, tik nog één keer
          msg.textContent = 'De back-up staat klaar. Tik op de knop hieronder om hem te bewaren.';
          if (!$('backup-share')) msg.after(h('div', { class: 'stack' }, h('button', { class: 'btn primary', type: 'button', id: 'backup-share', onclick: async () => { const r = await share(); if (r === 'ok') { $('backup-share').parentElement.remove(); done(); } else if (r === 'nee') msg.textContent = 'Delen lukte niet op dit toestel.'; } }, 'Bewaar het bestand')));
          return;
        }
        const a = h('a', { href: URL.createObjectURL(new Blob([json], { type: 'application/json' })), download: filename });
        document.body.append(a); a.click(); a.remove();
      }
      msg.textContent = 'De back-up is aangeboden om te bewaren.';
      lsSet(BACKUP_KEY, Date.now()); const bl = $('backup-last'); if (bl) bl.textContent = backupLine();
      renderView();
    } catch (err) {
      if (err && err.code === 'declined') { msg.textContent = 'Bewaren is afgebroken.'; return; }
      // lukt een bestand niet, dan kan de tekst gekopieerd worden
      const ta = h('textarea', { id: 'backup-text', readonly: true, 'aria-label': 'Back-up als tekst' });
      ta.value = json;
      msg.textContent = 'Een bestand bewaren lukt hier niet. Kopieer de tekst hieronder en bewaar die in een notitie.';
      if (!$('backup-text')) msg.after(ta, h('div', { class: 'stack' }, h('button', { class: 'btn', type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(ta.value); toast('Gekopieerd'); } catch { ta.select(); } } }, 'Kopieer tekst')));
    }
  } }, 'Bewaar een back-up');
  panel('Instellingen',
    h('div', { class: 'group-h' }, h('h2', {}, 'Thuisbasis')),
    h('p', {}, h0 ? `${h0.name}${countryName(h0.cc) ? ', ' + countryName(h0.cc) : ''}. Elke reis begint en eindigt hier, tenzij je dat bij een reis uitzet.` : 'Kies waar jullie wonen. Elke reis begint en eindigt dan thuis, met een eigen vervoermiddel voor de heenreis en de terugreis.'),
    h('div', { class: 'stack' },
      h('button', { class: 'btn' + (h0 ? '' : ' primary'), type: 'button', id: 'home-pick', disabled: !ok, onclick: () => pickPlace('Waar wonen jullie?', place => { setSettings({ home: place }); openSettings(); toast('Thuisbasis bewaard.'); }) }, icon('home'), h0 ? 'Andere thuisbasis kiezen' : 'Thuisbasis kiezen'),
      h0 && h('button', { class: 'btn danger', type: 'button', id: 'home-clear', onclick: () => confirmBox('Thuisbasis weghalen?', 'De heen- en terugreis verdwijnen dan uit elke reis. De kilometers, de reistijd en de CO₂ van al jullie reizen worden daardoor lager.', 'Haal weg', () => { setSettings({ home: null }); openSettings(); toast('De thuisbasis is weggehaald.'); }) }, 'Thuisbasis weghalen')),
    h('div', { class: 'group-h' }, h('h2', {}, 'Reizigers')),
    h('p', {}, 'Jullie twee namen. Daarmee geef je bij een reis aan wie iets regelt en wie iets betaalde.'),
    h('div', { class: 'fields' }, ...[0, 1].map(i => field(`Naam ${i + 1}`, h('input', { id: `set-name-${i}`, 'data-next': i ? null : 'set-name-1', value: (Array.isArray(state.settings.people) && state.settings.people[i]) || '', maxlength: '30', autocomplete: 'off', disabled: !ok, onchange: () => {
      const v = [0, 1].map(j => $(`set-name-${j}`).value.trim().slice(0, 30));
      setSettings({ people: v[0] || v[1] ? v : null }); toast(v[0] || v[1] ? 'Namen bewaard.' : 'De namen zijn leeggemaakt.');
    } })))),
    ...shareSection(),
    h('div', { class: 'group-h' }, h('h2', {}, 'Inpaklijst')),
    h('p', {}, 'Wat altijd mee moet. Elke nieuwe reis begint met deze lijst; bij een reis kun je hem aanvullen.'),
    h('div', { class: 'fields' }, field('Basislijst, één ding per regel', (() => {
      const ta = h('textarea', { id: 'set-pack', rows: '6', placeholder: 'Paspoorten\nOpladers\nMedicijnen', disabled: !ok, onchange: e => {
        const list = [...new Set(e.target.value.split('\n').map(x => x.trim().slice(0, 200)).filter(Boolean))].slice(0, 300);
        setSettings({ pack: list.length ? list : null }); toast(list.length ? `Basislijst bewaard: ${list.length} ${list.length === 1 ? 'ding' : 'dingen'}.` : 'De basislijst is leeg.');
      } });
      ta.value = basePack().join('\n');
      return ta;
    })(), true)),
    h('div', { class: 'group-h' }, h('h2', {}, 'De bol')),
    h('label', { class: 'check', for: 'set-regions' }, h('input', { type: 'checkbox', id: 'set-regions', checked: regionsOn(), disabled: !ok, onchange: e => { setSettings({ regions: e.target.checked }); toast('Bewaard.'); } }), 'Kleur ook provincies, staten en regio\'s in'),
    h('p', { class: 'hint' }, 'Het land krijgt dan een lichte tint en de regio waar jullie waren de volle kleur.'),
    h('label', { class: 'check', for: 'set-names' }, h('input', { type: 'checkbox', id: 'set-names', checked: state.settings.names !== false, disabled: !ok, onchange: e => { setSettings({ names: e.target.checked }); toast('Bewaard.'); } }), 'Toon landnamen op de bol'),
    h('div', { class: 'group-h' }, h('h2', {}, 'Back-up')),
    h('p', {}, store.mode === 'db' ? 'Je reizen staan bij deze pagina in je Claude-account opgeslagen. Met een back-up heb je ze ook als los bestand.' : store.mode === 'sync' ? "Je reizen en foto's staan in jullie gedeelde bol. Met een back-up heb je ze ook als los bestand." : "Je reizen en foto's staan alleen op dit toestel. Bewaar af en toe een back-up, bijvoorbeeld in Bestanden of iCloud."),
    h('p', { class: 'hint', id: 'backup-last' }, backupLine()),
    h('div', { class: 'stack' }, save,
      h('button', { class: 'btn', type: 'button', id: 'backup-load', disabled: !ok, onclick: () => file.click() }, 'Zet een back-up terug'), file),
    msg, h('div', { class: 'stack' }, document.createElement('claude-share')),
    ...(self.claude && self.claude.use ? [] : [
      h('div', { class: 'group-h' }, h('h2', {}, 'Over deze app')),
      h('p', { id: 'app-version' }, appVersion ? `Versie ${appVersion}` : 'Versie onbekend'),
      h('div', { class: 'stack' }, h('button', { class: 'btn', type: 'button', id: 'app-update', onclick: checkVersion }, 'Zoek naar een nieuwe versie'))]));
}
// Het versienummer staat op één plek: de naam van de opslag in sw.js.
let appVersion = '';
const readVersion = async fresh => { const t = await (await fetch('sw.js', fresh ? { cache: 'reload' } : {})).text(); return (/wereldbol-v(\d+)/.exec(t) || [])[1] || ''; };
async function checkVersion() {
  const btn = $('app-update');
  if (btn) btn.disabled = true;
  try {
    const latest = await readVersion(true);
    if (!latest) throw new Error('leeg');
    if (latest === appVersion) toast(`Je hebt de nieuwste versie (${appVersion}).`);
    else {
      toast(`Versie ${latest} wordt geladen.`, 6000);
      // alles vers ophalen, voorbij de tussenopslag van de browser, en dan opnieuw starten
      await Promise.all(['./', 'index.html', 'js/app.js', 'js/globe.js', 'js/geo.js', 'js/store.js', 'js/sync.js', 'js/config.js'].map(f => fetch(f, { cache: 'reload' }).catch(() => {})));
      try { const reg = await navigator.serviceWorker.getRegistration(); if (reg) reg.update().catch(() => {}); } catch {}
      persist(true);
      setTimeout(() => location.reload(), 600);
    }
  } catch { toast('Zoeken lukte niet. Is er verbinding met internet?'); }
  if (btn) btn.disabled = false;
}

// ---------- start
async function boot() {
  $('play').replaceChildren(icon('play'), 'Speel af');
  $('menu').replaceChildren(icon('gear'));
  layout();
  try {
    world = await (await fetch('data/world.json')).json();
    globe = createGlobe($('gl'), $('ov'), world, { onTap, onPin, onTouch: () => { if (ui.play) stopPlay(); }, onZoom: zi => { $('fit').hidden = !zi; } });
    $('fit').addEventListener('click', () => { const c = globe.center; globe.flyTo(c.lat, c.lng, 1, 700); });
  } catch (err) {
    $('summary').textContent = 'De wereldbol kon niet worden getekend. Herlaad de pagina; werkt het dan nog niet, dan ondersteunt deze browser geen WebGL 2.';
    console.error(err);
  }
  layout();
  addEventListener('resize', layout);
  initGrip(); initKeyboard();
  $('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; ui.tab = b.dataset.tab; if (ui.size === 'peek') setSize('half'); renderView(); });
  $('legend').addEventListener('click', () => {
    const line = (mk, text) => h('li', { class: 'lg' }, h('span', { class: 'lg-m' }, mk), text);
    const sw = cls => h('i', { class: 'lg-line ' + cls });
    panel('Wat betekent wat',
      h('ul', { class: 'facts' },
        line(mark('done'), 'Een plek waar jullie zijn geweest'),
        line(mark('plan'), 'Een plek van een geplande reis'),
        line(mark('wish'), 'Een droomplek'),
        line(icon('star'), 'Een favoriete plek'),
        line(icon('home'), 'Jullie thuisbasis'),
        line(h('i', { class: 'mk mk-now' }), 'Waar jullie nu zijn, tijdens een reis'),
        line(sw('solid'), 'De route van een gemaakte reis'),
        line(sw('dash'), 'De route van een geplande reis'),
        line(sw('fill'), 'Een regio waar jullie waren; de rest van het land krijgt een lichte tint')),
      h('p', { class: 'hint' }, 'Met de knoppen Geweest, Gepland en Dromen zet je een laag aan of uit.'));
  });
  $('layers').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !b.dataset.layer) return; const k = b.dataset.layer; ui.layers[k] = !ui.layers[k]; b.setAttribute('aria-pressed', String(ui.layers[k])); syncGlobe(); });
  $('play').addEventListener('click', () => (ui.play ? stopPlay() : startPlay()));
  $('menu').addEventListener('click', openSettings);
  addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('modal').hidden) closeModal(); else if (ui.editing) { if (ui.editing.draft) cancelDraft(); else closeEditor(); } else if (ui.reading) closeReader(); } });
  // gaat de app naar de achtergrond, dan wordt ook een nieuwe, nog niet bewaarde reis vastgelegd: liever te veel dan kwijt
  addEventListener('pagehide', () => persist(true));
  document.addEventListener('visibilitychange', () => { if (document.hidden) persist(true); });
  renderView();
  readVersion(false).then(v => { appVersion = v; }, () => {});
  let first = true;
  store = await openStore((s, st) => {
    state = { trips: [], wishes: [], settings: {}, ...s }; status = st;
    try { syncGlobe(); } catch (err) { console.error(err); }
    mergeRemote();
    if (regionsOn() && !regions) loadRegions().then(() => { syncGlobe(); renderView(); }, () => {});
    renderView(); syncGlobe();
    if (first && st.ready && globe) {
      first = false;
      const places = state.trips.filter(t => t.status === 'done').flatMap(t => t.stops);
      const at = places.at(-1) || home();
      if (at) globe.flyTo(at.lat, at.lng, 1, 1);
    }
  });
  if (store.mode === 'sync') { store.onSync = renderSync; store.onError = syncFailed; setTimeout(renderSync, 6100); addEventListener('online', renderSync); addEventListener('offline', renderSync); }
  renderView(); syncGlobe(); // nu de opslag bekend is: toon wat van de opslagsoort afhangt
  checkInvite(); addEventListener('hashchange', checkInvite);
  justShared();
  carryOver().catch(() => toast('De reizen van deze telefoon konden niet worden meegenomen.'));
  if ('requestIdleCallback' in self) requestIdleCallback(() => loadCities().catch(() => {})); else setTimeout(() => loadCities().catch(() => {}), 1500);
  // Als losse app op het beginscherm: ook zonder internet te openen.
  if (!(self.claude && self.claude.use) && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
}
boot();
