// Bolmeetkunde: graden, eenheidsvectoren en afstanden.
export const D2R = Math.PI / 180;
export const EARTH_KM = 6371;

// lengtegraad 0 wijst naar +z, het noorden naar +y
export function toVec(lat, lng) {
  const a = lat * D2R, o = lng * D2R, c = Math.cos(a);
  return [c * Math.sin(o), Math.sin(a), c * Math.cos(o)];
}
export function fromVec(v) {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return { lat: Math.asin(v[1] / l) / D2R, lng: Math.atan2(v[0], v[2]) / D2R };
}
export function angle(a, b) {
  const va = toVec(a.lat, a.lng), vb = toVec(b.lat, b.lng);
  return Math.acos(Math.max(-1, Math.min(1, va[0] * vb[0] + va[1] * vb[1] + va[2] * vb[2])));
}
export const km = (a, b) => angle(a, b) * EARTH_KM;

// Punten op de grootcirkel van a naar b; lift tilt het midden van de boog op.
export function arcPoints(a, b, lift, n = 48) {
  const va = toVec(a.lat, a.lng), vb = toVec(b.lat, b.lng);
  const w = Math.acos(Math.max(-1, Math.min(1, va[0] * vb[0] + va[1] * vb[1] + va[2] * vb[2])));
  const out = new Float32Array((n + 1) * 3), s = Math.sin(w);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    let p;
    if (s < 1e-6) p = va;
    else {
      const ka = Math.sin((1 - t) * w) / s, kb = Math.sin(t * w) / s;
      p = [va[0] * ka + vb[0] * kb, va[1] * ka + vb[1] * kb, va[2] * ka + vb[2] * kb];
    }
    const r = 1.004 + lift * Math.sin(Math.PI * t);
    out[i * 3] = p[0] * r; out[i * 3 + 1] = p[1] * r; out[i * 3 + 2] = p[2] * r;
  }
  return out;
}
