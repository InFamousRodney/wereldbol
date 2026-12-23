// De wereldbol: WebGL voor zee, land en grenzen; een 2D-laag erboven voor routes, pins en labels.
import { D2R, toVec, fromVec } from './geo.js';

const VS = `#version 300 es
in vec3 aPos; in vec3 aCol;
uniform mat4 uMVP; uniform float uScale;
out vec3 vCol; out vec3 vN;
void main(){ vCol = aCol; vN = aPos; gl_Position = uMVP * vec4(aPos * uScale, 1.0); }`;
const FS = `#version 300 es
precision mediump float;
in vec3 vCol; in vec3 vN;
uniform vec3 uLight; uniform float uShade; uniform float uAlpha;
out vec4 o;
void main(){
  float l = mix(1.0, 0.70 + 0.36 * max(dot(normalize(vN), uLight), 0.0), uShade);
  o = vec4(vCol * l * uAlpha, uAlpha);
}`;

const COL = {
  sea: [0.086, 0.22, 0.29],
  sand: [0.866, 0.827, 0.737],
  done: [0.886, 0.376, 0.247],
  plan: [0.945, 0.78, 0.42],
  doneSoft: [0.874, 0.655, 0.55],
  planSoft: [0.896, 0.809, 0.616],
  border: [0.07, 0.19, 0.25],
  grat: [0.75, 0.86, 0.88],
};
const INK = '#0d1b23', CREAM = '#fff6e0', SAFFRON = '#f2b93f', FOAM = '#79dccb';
// Vervoer-iconen (24×24), getekend in een rondje halverwege elke lijn en in de routelijst.
export const VIA_ICONS = {
  vlucht: 'M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z',
  auto: 'M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.5 16c-.83 0-1.5-.67-1.5-1.5S5.67 13 6.5 13s1.5.67 1.5 1.5S7.33 16 6.5 16zm11 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM5 11l1.5-4.5h11L19 11H5z',
  trein: 'M12 2c-4 0-8 .5-8 4v9.5C4 17.43 5.57 19 7.5 19L6 20.5v.5h2.23l2-2H14l2 2h2v-.5L16.5 19c1.93 0 3.5-1.57 3.5-3.5V6c0-3.5-3.58-4-8-4zM7.5 17c-.83 0-1.5-.67-1.5-1.5S6.67 14 7.5 14s1.5.67 1.5 1.5S8.33 17 7.5 17zm3.5-7H6V6h5v4zm2 0V6h5v4h-5zm3.5 7c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z',
  bus: 'M4 16c0 .88.39 1.67 1 2.22V20c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h8v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1.78c.61-.55 1-1.34 1-2.22V6c0-3.5-3.58-4-8-4s-8 .5-8 4v10zm3.5 1c-.83 0-1.5-.67-1.5-1.5S6.67 14 7.5 14s1.5.67 1.5 1.5S8.33 17 7.5 17zm9 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm1.5-6H6V6h12v5z',
  boot: 'M20 21c-1.39 0-2.78-.47-4-1.32-2.44 1.71-5.56 1.71-8 0C6.78 20.53 5.39 21 4 21H2v2h2c1.38 0 2.74-.35 4-.99 2.52 1.29 5.48 1.29 8 0 1.26.65 2.62.99 4 .99h2v-2h-2zM3.95 19H4c1.6 0 3.02-.88 4-2 .98 1.12 2.4 2 4 2s3.02-.88 4-2c.98 1.12 2.4 2 4 2h.05l1.89-6.68c.08-.26.06-.54-.06-.78s-.34-.42-.6-.5L20 10.62V6c0-1.1-.9-2-2-2h-3V1H9v3H6c-1.1 0-2 .9-2 2v4.62l-1.29.42c-.26.08-.48.26-.6.5s-.15.52-.06.78L3.95 19zM6 6h12v3.97L12 8 6 9.97V6z',
  fiets: 'M15.5 5.5c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zM5 12c-2.8 0-5 2.2-5 5s2.2 5 5 5 5-2.2 5-5-2.2-5-5-5zm0 8.5c-1.9 0-3.5-1.6-3.5-3.5s1.6-3.5 3.5-3.5 3.5 1.6 3.5 3.5-1.6 3.5-3.5 3.5zm5.8-10l2.4-2.4.8.8c1.3 1.3 3 2.1 5.1 2.1V9c-1.5 0-2.7-.6-3.6-1.5l-1.9-1.9c-.5-.4-1-.6-1.6-.6s-1.1.2-1.4.6L7.8 8.4c-.4.4-.6.9-.6 1.4 0 .6.2 1.1.6 1.4L11 14v5h2v-6.2l-2.2-2.3zM19 12c-2.8 0-5 2.2-5 5s2.2 5 5 5 5-2.2 5-5-2.2-5-5-5zm0 8.5c-1.9 0-3.5-1.6-3.5-3.5s1.6-3.5 3.5-3.5 3.5 1.6 3.5 3.5-1.6 3.5-3.5 3.5z',
  voet: 'M13.5 5.5c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zM9.8 8.9L7 23h2.1l1.8-8 2.1 2v6h2v-7.5l-2.1-2 .6-3C14.8 12 16.8 13 19 13v-2c-1.9 0-3.5-1-4.3-2.4l-1-1.6c-.4-.6-1-1-1.7-1-.3 0-.5.1-.8.1L6 8.3V13h2V9.6l1.8-.7',
};
const ICON_PATHS = {};
const FOV = 30 * D2R, TAN = Math.tan(FOV / 2);
const SUB = 5; // graden: langere driehoekszijden worden opgedeeld zodat land de bolvorm volgt

const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// Landen die over de datumgrens liggen: lengtegraden doortellen zodat de vorm heel blijft.
function unwrap(poly) {
  let ref = null;
  return poly.map(ring => {
    let off = 0;
    const out = ring.map((p, i) => {
      if (i) { const d = p[0] - ring[i - 1][0]; if (d > 180) off -= 360; else if (d < -180) off += 360; }
      return [p[0] + off, p[1]];
    });
    if (Math.abs(out[out.length - 1][0] - out[0][0]) > 1) return ring; // omsluit een pool
    if (ref === null) ref = out[0][0];
    const shift = Math.round((ref - out[0][0]) / 360) * 360;
    return shift ? out.map(p => [p[0] + shift, p[1]]) : out;
  });
}

function buildLand(features) {
  const ec = self.earcut.default || self.earcut;
  const pos = [], idx = [], countries = [];
  features.forEach((f, fi) => {
    if (!f.geometry) return;
    const polys = (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).map(unwrap);
    const vStart = pos.length / 3;
    let x0 = 999, x1 = -999, y0 = 90, y1 = -90;
    for (const poly of polys) {
      const flat = [], holes = [];
      poly.forEach((ring, ri) => {
        if (ri) holes.push(flat.length / 2);
        for (let i = 0; i < ring.length - 1; i++) {
          const [x, y] = ring[i];
          flat.push(x, y);
          if (!ri) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        }
      });
      const tris = ec(flat, holes, 2), mids = new Map(), stack = [];
      for (let i = 0; i < tris.length; i += 3) stack.push(tris[i], tris[i + 1], tris[i + 2]);
      const len2 = (i, j) => (flat[i * 2] - flat[j * 2]) ** 2 + (flat[i * 2 + 1] - flat[j * 2 + 1]) ** 2;
      const mid = (i, j) => {
        const k = i < j ? i + '_' + j : j + '_' + i;
        let m = mids.get(k);
        if (m === undefined) {
          m = flat.length / 2;
          flat.push((flat[i * 2] + flat[j * 2]) / 2, (flat[i * 2 + 1] + flat[j * 2 + 1]) / 2);
          mids.set(k, m);
        }
        return m;
      };
      const out = [];
      while (stack.length) {
        const c = stack.pop(), b = stack.pop(), a = stack.pop();
        const ab = len2(a, b), bc = len2(b, c), ca = len2(c, a), mx = Math.max(ab, bc, ca);
        if (mx <= SUB * SUB) { out.push(a, b, c); continue; }
        if (mx === ab) { const m = mid(a, b); stack.push(a, m, c, m, b, c); }
        else if (mx === bc) { const m = mid(b, c); stack.push(a, b, m, a, m, c); }
        else { const m = mid(c, a); stack.push(a, b, m, m, b, c); }
      }
      const base = pos.length / 3;
      for (let i = 0; i < flat.length; i += 2) pos.push(...toVec(flat[i + 1], flat[i]));
      for (const i of out) idx.push(base + i);
    }
    let best = null;
    for (const poly of polys) {
      const r = poly[0];
      let A = 0, cx = 0, cy = 0;
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const k = r[j][0] * r[i][1] - r[i][0] * r[j][1]; A += k; cx += (r[j][0] + r[i][0]) * k; cy += (r[j][1] + r[i][1]) * k; }
      if (Math.abs(A) < 1e-9) continue;
      const lat = cy / (3 * A), area = Math.abs(A / 2) * Math.cos(lat * D2R);
      if (!best || area > best.area) best = { area, lat, lng: cx / (3 * A) };
    }
    const label = best && best.lat > -60 ? { v: toVec(best.lat, best.lng), size: Math.sqrt(best.area) * D2R, text: (f.properties.n || '').toUpperCase() } : null;
    countries.push({ label, a: f.properties.a, n: f.properties.n, fi, vStart, vCount: pos.length / 3 - vStart, bbox: [x0, y0, x1, y1], polys });
  });
  return { pos: new Float32Array(pos), idx: new Uint32Array(idx), countries };
}

function linesFromMesh(mesh) {
  const out = [];
  for (const line of mesh.coordinates)
    for (let i = 0; i < line.length - 1; i++) out.push(...toVec(line[i][1], line[i][0]), ...toVec(line[i + 1][1], line[i + 1][0]));
  return new Float32Array(out);
}
function graticule() {
  const out = [], seg = (a, b, c, d) => out.push(...toVec(a, b), ...toVec(c, d));
  for (let lng = -180; lng < 180; lng += 15) for (let lat = -80; lat < 80; lat += 4) seg(lat, lng, lat + 4, lng);
  for (let lat = -75; lat <= 75; lat += 15) for (let lng = -180; lng < 180; lng += 4) seg(lat, lng, lat, lng + 4);
  return new Float32Array(out);
}
function sphere(nLat = 48, nLng = 96) {
  const pos = [], idx = [];
  for (let i = 0; i <= nLat; i++) for (let j = 0; j <= nLng; j++) pos.push(...toVec(90 - (180 * i) / nLat, -180 + (360 * j) / nLng));
  for (let i = 0; i < nLat; i++) for (let j = 0; j < nLng; j++) {
    const a = i * (nLng + 1) + j, b = a + nLng + 1;
    idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  return { pos: new Float32Array(pos), idx: new Uint32Array(idx) };
}

export function createGlobe(glCanvas, ovCanvas, world, handlers = {}) {
  const gl = glCanvas.getContext('webgl2', { antialias: true, alpha: true });
  if (!gl) throw new Error('WebGL2 ontbreekt');
  const ctx = ovCanvas.getContext('2d');
  const topo = world.topo;
  const features = self.topojson.feature(topo, topo.objects.countries).features;
  const land = buildLand(features);
  const borders = linesFromMesh(self.topojson.mesh(topo, topo.objects.countries));
  const grat = graticule(), sea = sphere();

  // --- GL-opzet
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.bindAttribLocation(prog, 0, 'aPos'); gl.bindAttribLocation(prog, 1, 'aCol');
  gl.linkProgram(prog); gl.useProgram(prog);
  const U = n => gl.getUniformLocation(prog, n);
  const uMVP = U('uMVP'), uScale = U('uScale'), uLight = U('uLight'), uShade = U('uShade'), uAlpha = U('uAlpha');
  const mesh = (pos, idx, colors) => {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    let cbuf = null;
    if (colors) {
      cbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, cbuf); gl.bufferData(gl.ARRAY_BUFFER, colors, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.UNSIGNED_BYTE, true, 0, 0);
    }
    if (idx) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); }
    gl.bindVertexArray(null);
    return { vao, cbuf, n: idx ? idx.length : pos.length / 3 };
  };
  const landCol = new Uint8Array(land.pos.length);
  const mSea = mesh(sea.pos, sea.idx), mLand = mesh(land.pos, land.idx, landCol), mBorder = mesh(borders), mGrat = mesh(grat);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  // --- toestand
  let W = 1, H = 1, dpr = 1;
  const cam = { lat: 28, lng: 12, zoom: 1 };
  const vp = { cx: 0, cy: 0, r: 100 }, vpT = { cx: 0, cy: 0, r: 100 };
  let vpInit = false;
  let M = new Float32Array(16), eye = [0, 0, 1], bx = [1, 0, 0], by = [0, 1, 0], bz = [0, 0, 1], dist = 3;
  let data = { pins: [], arcs: [], fills: new Map() };
  let fly = null, vel = { lat: 0, lng: 0 }, spin = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let showNames = true;
  const named = land.countries.filter(c => c.label && c.label.text).sort((a, b) => b.label.size - a.label.size);
  let frame = 0, pinHits = [], fillSig = null, regSig = '', mReg = null, mRegLine = null;
  const ZMAX = 30;

  function paintFills() {
    for (const c of land.countries) {
      const kind = data.fills.get(c.a);
      const base = COL[kind] || COL.sand;
      const j = kind ? 1 : 0.955 + ((c.fi * 37) % 9) / 100; // lichte toonverschillen tussen buurlanden
      const r = Math.min(255, base[0] * j * 255), g = Math.min(255, base[1] * j * 255), b = Math.min(255, base[2] * j * 255);
      for (let i = c.vStart * 3, e = (c.vStart + c.vCount) * 3; i < e; i += 3) { landCol[i] = r; landCol[i + 1] = g; landCol[i + 2] = b; }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, mLand.cbuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, landCol);
  }

  function updateCamera() {
    const k = H / (2 * TAN * vp.r);
    dist = Math.sqrt(1 + (k / cam.zoom) ** 2);
    bz = toVec(cam.lat, cam.lng);
    eye = [bz[0] * dist, bz[1] * dist, bz[2] * dist];
    bx = norm(cross([0, 1, 0], bz)); by = cross(bz, bx);
    const near = Math.max((dist - 1) * 0.4, dist - 1.05), far = dist + 1.1, f = 1 / TAN, asp = W / H;
    const P = [f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0];
    const V = [bx[0], by[0], bz[0], 0, bx[1], by[1], bz[1], 0, bx[2], by[2], bz[2], 0, -dot(bx, eye), -dot(by, eye), -dot(bz, eye), 1];
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      let s = 0; for (let i = 0; i < 4; i++) s += P[i * 4 + r] * V[c * 4 + i];
      M[c * 4 + r] = s;
    }
    const ox = (vp.cx / W) * 2 - 1, oy = 1 - (vp.cy / H) * 2;
    for (let c = 0; c < 4; c++) { M[c * 4] += ox * M[c * 4 + 3]; M[c * 4 + 1] += oy * M[c * 4 + 3]; }
  }
  function project(x, y, z) {
    const w = M[3] * x + M[7] * y + M[11] * z + M[15];
    return [((M[0] * x + M[4] * y + M[8] * z + M[12]) / w * 0.5 + 0.5) * W, (0.5 - (M[1] * x + M[5] * y + M[9] * z + M[13]) / w * 0.5) * H];
  }
  // Verborgen als de zichtlijn van het oog naar het punt door de bol gaat.
  function hidden(x, y, z) {
    const dx = x - eye[0], dy = y - eye[1], dz = z - eye[2];
    const t = -(eye[0] * dx + eye[1] * dy + eye[2] * dz) / (dx * dx + dy * dy + dz * dz);
    if (t <= 0 || t >= 1) return false;
    const cx = eye[0] + t * dx, cy = eye[1] + t * dy, cz = eye[2] + t * dz;
    return cx * cx + cy * cy + cz * cz < 0.998;
  }
  function unproject(sx, sy) {
    const nx = (sx - vp.cx) / W * 2, ny = -(sy - vp.cy) / H * 2;
    const ax = nx * TAN * W / H, ay = ny * TAN;
    const d = norm([bx[0] * ax + by[0] * ay - bz[0], bx[1] * ax + by[1] * ay - bz[1], bx[2] * ax + by[2] * ay - bz[2]]);
    const b = dot(eye, d), disc = b * b - (dist * dist - 1);
    if (disc < 0) return null;
    const t = -b - Math.sqrt(disc);
    return fromVec([eye[0] + t * d[0], eye[1] + t * d[1], eye[2] + t * d[2]]);
  }

  function drawGL() {
    gl.viewport(0, 0, glCanvas.width, glCanvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(uMVP, false, M);
    const L = norm([bz[0] * 0.75 - bx[0] * 0.45 + by[0] * 0.5, bz[1] * 0.75 - bx[1] * 0.45 + by[1] * 0.5, bz[2] * 0.75 - bx[2] * 0.45 + by[2] * 0.5]);
    gl.uniform3fv(uLight, L);
    const flat = (m, mode, scale, col, alpha, shade) => {
      gl.bindVertexArray(m.vao); gl.vertexAttrib3f(1, col[0], col[1], col[2]);
      gl.uniform1f(uScale, scale); gl.uniform1f(uAlpha, alpha); gl.uniform1f(uShade, shade);
      if (mode === gl.TRIANGLES) gl.drawElements(mode, m.n, gl.UNSIGNED_INT, 0); else gl.drawArrays(mode, 0, m.n);
    };
    flat(mSea, gl.TRIANGLES, 0.997, COL.sea, 1, 1);
    gl.depthMask(false);
    flat(mGrat, gl.LINES, 0.9976, COL.grat, 0.1, 0);
    gl.depthMask(true);
    gl.bindVertexArray(mLand.vao); gl.uniform1f(uScale, 1); gl.uniform1f(uAlpha, 1); gl.uniform1f(uShade, 1);
    gl.drawElements(gl.TRIANGLES, mLand.n, gl.UNSIGNED_INT, 0);
    if (mReg) {
      gl.bindVertexArray(mReg.vao); gl.uniform1f(uScale, 1.0004); gl.uniform1f(uAlpha, 1); gl.uniform1f(uShade, 1);
      gl.drawElements(gl.TRIANGLES, mReg.n, gl.UNSIGNED_INT, 0);
    }
    gl.depthMask(false);
    if (mRegLine) flat(mRegLine, gl.LINES, 1.0008, COL.border, 0.4, 0);
    flat(mBorder, gl.LINES, 1.0008, COL.border, cam.zoom > 3 ? 0.6 : 0.42, 0);
    gl.depthMask(true);
  }

  function strokeArc(a) {
    const p = a.pts, n = p.length / 3, last = Math.max(1, Math.round((n - 1) * (a.progress ?? 1)));
    ctx.beginPath();
    let pen = false;
    for (let i = 0; i <= last; i++) {
      const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2];
      if (hidden(x, y, z)) { pen = false; continue; }
      const s = project(x, y, z);
      if (pen) ctx.lineTo(s[0], s[1]); else ctx.moveTo(s[0], s[1]);
      pen = true;
    }
    const alpha = a.dim ? 0.3 : 1;
    ctx.setLineDash([]); ctx.globalAlpha = alpha * 0.55; ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.stroke();
    ctx.globalAlpha = alpha; ctx.lineWidth = 2;
    if (a.kind === 'plan') { ctx.setLineDash([7, 5]); ctx.strokeStyle = SAFFRON; } else ctx.strokeStyle = CREAM;
    ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
    // vervoer-icoon halverwege, als de lijn lang genoeg is om het te dragen
    if (!a.via || a.dim || (a.progress ?? 1) < 1 || !VIA_ICONS[a.via]) return;
    if (!a.focus && cam.zoom < 3) return;
    const big = !!a.focus, R = big ? 11 : 8.5, K = big ? 0.56 : 0.43;
    const m = Math.floor((n - 1) * 0.38), e = n - 1; // niet precies in het midden: heen en terug overlappen dan niet
    if (hidden(p[m * 3], p[m * 3 + 1], p[m * 3 + 2])) return;
    const s0 = project(p[0], p[1], p[2]), s1 = project(p[e * 3], p[e * 3 + 1], p[e * 3 + 2]);
    if (Math.hypot(s1[0] - s0[0], s1[1] - s0[1]) < 54) return;
    const c = project(p[m * 3], p[m * 3 + 1], p[m * 3 + 2]), q = project(p[m * 3 + 3], p[m * 3 + 4], p[m * 3 + 5]);
    const tint = a.kind === 'plan' ? SAFFRON : CREAM;
    ctx.beginPath(); ctx.arc(c[0], c[1], R, 0, 7); ctx.fillStyle = INK; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = tint; ctx.stroke();
    ctx.save(); ctx.translate(c[0], c[1]);
    if (a.via === 'vlucht') ctx.rotate(Math.atan2(q[1] - c[1], q[0] - c[0]) + Math.PI / 2);
    ctx.scale(K, K); ctx.translate(-12, -12); ctx.fillStyle = tint;
    ctx.fill(ICON_PATHS[a.via] || (ICON_PATHS[a.via] = new Path2D(VIA_ICONS[a.via])), 'evenodd');
    ctx.restore();
  }

  function drawOverlay() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    // gloed rond de bol
    const rpx = (H / 2 / TAN) / Math.sqrt(dist * dist - 1);
    if (rpx < Math.max(W, H)) {
      const g = ctx.createRadialGradient(vp.cx, vp.cy, rpx * 0.985, vp.cx, vp.cy, rpx * 1.16);
      g.addColorStop(0, 'rgba(121,220,203,0)'); g.addColorStop(0.08, 'rgba(121,220,203,.22)'); g.addColorStop(1, 'rgba(121,220,203,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(vp.cx, vp.cy, rpx * 1.16, 0, 7); ctx.fill();
    }
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const a of data.arcs) strokeArc(a);
    pinHits = [];
    const boxes = [], marks = [], labelAll = cam.zoom > 1.7 || data.pins.length <= 14;
    ctx.font = '600 12px Figtree, system-ui, sans-serif'; ctx.textBaseline = 'middle';
    const order = [...data.pins].sort((a, b) => (a.sel ? 1 : 0) - (b.sel ? 1 : 0));
    for (const p of order) {
      const v = p.v || (p.v = toVec(p.lat, p.lng));
      if (dot(v, eye) < 1.0) continue;
      const [x, y] = project(v[0], v[1], v[2]);
      if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
      pinHits.push({ x, y, pin: p });
      const r = p.sel ? 7 : 4.6;
      ctx.globalAlpha = p.dim ? 0.45 : 1;
      ctx.lineWidth = 1.8; ctx.strokeStyle = INK;
      ctx.beginPath();
      if (p.kind === 'home') {
        const q = r + 1.5; ctx.moveTo(x, y - q - 2); ctx.lineTo(x + q + 1, y - 1); ctx.lineTo(x + q - 1, y - 1); ctx.lineTo(x + q - 1, y + q); ctx.lineTo(x - q + 1, y + q); ctx.lineTo(x - q + 1, y - 1); ctx.lineTo(x - q - 1, y - 1); ctx.closePath();
        ctx.fillStyle = INK; ctx.fill(); ctx.lineWidth = 3.4; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 1.6; ctx.strokeStyle = CREAM; ctx.stroke();
      } else if (p.fav) {
        const R = r + 4.5;
        for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? R * 0.46 : R; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); }
        ctx.closePath(); ctx.fillStyle = p.kind === 'plan' ? SAFFRON : CREAM; ctx.fill(); ctx.stroke();
      } else if (p.kind === 'wish') { ctx.moveTo(x, y - r - 1.5); ctx.lineTo(x + r + 1.5, y); ctx.lineTo(x, y + r + 1.5); ctx.lineTo(x - r - 1.5, y); ctx.closePath(); ctx.fillStyle = FOAM; ctx.fill(); ctx.stroke(); }
      else if (p.kind === 'plan') { ctx.arc(x, y, r, 0, 7); ctx.fillStyle = INK; ctx.fill(); ctx.lineWidth = 3.4; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 2; ctx.strokeStyle = SAFFRON; ctx.stroke(); }
      else { ctx.arc(x, y, r, 0, 7); ctx.fillStyle = CREAM; ctx.fill(); ctx.stroke(); }
      if (p.sel) { ctx.beginPath(); ctx.arc(x, y, r + 5, 0, 7); ctx.lineWidth = 1.5; ctx.strokeStyle = CREAM; ctx.stroke(); }
      if (p.now) { ctx.beginPath(); ctx.arc(x, y, r + 6.5, 0, 7); ctx.lineWidth = 2.4; ctx.strokeStyle = SAFFRON; ctx.stroke(); }
      marks.push({ p, x, y, r });
      ctx.globalAlpha = 1;
    }
    // naam rechts van de speld; is daar geen plek, dan links, eronder of erboven
    for (const m of marks) {
      const { p, x, y, r } = m;
      if (!p.label || !(labelAll || p.sel || p.now) || (p.dim && !p.now)) continue;
      const text = p.now ? 'Nu: ' + p.label : p.label, w = ctx.measureText(text).width;
      const spots = [[x + r + 6, y - 8], [x - r - 6 - w, y - 8], [x - w / 2, y + r + 5], [x - w / 2, y - r - 21]];
      const free = ([bx, by]) => !boxes.some(b => bx < b[0] + b[2] && bx + w > b[0] && by < b[1] + 16 && by + 16 > b[1])
        && !marks.some(o => o !== m && bx < o.x + 9 && bx + w > o.x - 9 && by < o.y + 9 && by + 16 > o.y - 9);
      const spot = spots.find(free) || (p.sel || p.now ? spots[0] : null);
      if (!spot) continue;
      boxes.push([spot[0], spot[1], w]);
      ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(13,27,35,.85)'; ctx.strokeText(text, spot[0], spot[1] + 8.5);
      ctx.fillStyle = p.now ? SAFFRON : CREAM; ctx.fillText(text, spot[0], spot[1] + 8.5);
    }
    if (showNames) drawNames(boxes);
  }
  // Landnamen: grote landen eerst, kleinere zodra je inzoomt; ze wijken voor pins en hun labels.
  function drawNames(pinBoxes) {
    const pxPerRad = H / (2 * TAN * (dist - 1)), taken = pinBoxes.map(b => [b[0] - 4, b[1] - 2, b[2] + 8, 20]);
    for (const h of pinHits) taken.push([h.x - 12, h.y - 12, 24, 24]);
    ctx.font = '700 10px Figtree, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if ('letterSpacing' in ctx) ctx.letterSpacing = '1.2px';
    const mine = c => data.fills.has(c.a);
    for (const c of [...named.filter(mine), ...named.filter(c => !mine(c))]) {
      const L = c.label, facing = dot(L.v, bz), own = mine(c);
      if (facing < 0.45 || dot(L.v, eye) < 1) continue;
      const w = L.w || (L.w = ctx.measureText(L.text).width);
      if (L.size * pxPerRad * facing < w * (own ? 0.3 : 0.62)) continue;
      const [x, y] = project(L.v[0], L.v[1], L.v[2]);
      if (x < -w || y < -10 || x > W + w || y > H + 10) continue;
      const box = [x - w / 2 - 3, y - 8, w + 6, 16];
      if (taken.some(b => box[0] < b[0] + b[2] && box[0] + box[2] > b[0] && box[1] < b[1] + b[3] && box[1] + box[3] > b[1])) continue;
      taken.push(box);
      ctx.fillStyle = own ? 'rgba(13,27,35,.85)' : 'rgba(13,27,35,.55)'; ctx.fillText(L.text, x, y);
    }
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    ctx.textAlign = 'start';
  }

  let zoomedIn = false;
  const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
  function tick(now) {
    frame = 0;
    let again = false;
    if (!vpInit) { Object.assign(vp, vpT); vpInit = true; }
    for (const k of ['cx', 'cy', 'r']) {
      const d = vpT[k] - vp[k];
      if (Math.abs(d) > 0.3) { vp[k] += d * 0.22; again = true; } else vp[k] = vpT[k];
    }
    if (fly) {
      const t = Math.min(1, (now - fly.t0) / fly.ms), e = ease(t);
      cam.lat = fly.a.lat + (fly.b.lat - fly.a.lat) * e;
      cam.lng = fly.a.lng + fly.dLng * e;
      // onderweg iets uitzoomen zodat de sprong te volgen is
      const zl = Math.log(fly.a.zoom) + (Math.log(fly.b.zoom) - Math.log(fly.a.zoom)) * e - fly.hop * Math.sin(Math.PI * t);
      cam.zoom = Math.max(1, Math.exp(zl));
      if (fly.onStep) fly.onStep(t);
      if (t >= 1) { const done = fly.done; fly = null; if (done) done(); } else again = true;
    } else if (Math.abs(vel.lat) + Math.abs(vel.lng) > 0.002) {
      cam.lat += vel.lat; cam.lng += vel.lng; vel.lat *= 0.93; vel.lng *= 0.93; again = true;
    } else if (spin) { cam.lng += 0.035; again = true; }
    cam.lat = Math.max(-84, Math.min(84, cam.lat));
    cam.lng = ((cam.lng + 540) % 360) - 180;
    updateCamera(); drawGL(); drawOverlay();
    const zi = cam.zoom > 1.3;
    if (zi !== zoomedIn) { zoomedIn = zi; if (handlers.onZoom) handlers.onZoom(zi); }
    if (again) request();
  }
  function request() { if (!frame) frame = requestAnimationFrame(tick); }

  function resize() {
    const r = glCanvas.parentElement.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height); dpr = Math.min(devicePixelRatio || 1, 2);
    for (const c of [glCanvas, ovCanvas]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    request();
  }
  new ResizeObserver(resize).observe(glCanvas.parentElement);
  resize();

  // --- aanraking
  const ptrs = new Map();
  let tap = null, pinch = 0;
  const el = ovCanvas;
  const local = e => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  el.addEventListener('pointerdown', e => {
    el.setPointerCapture(e.pointerId);
    const [x, y] = local(e);
    ptrs.set(e.pointerId, [x, y]);
    spin = false; fly = null; vel.lat = vel.lng = 0;
    tap = ptrs.size === 1 ? { x, y, t: performance.now() } : null;
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); }
    if (handlers.onTouch) handlers.onTouch();
  });
  el.addEventListener('pointermove', e => {
    if (!ptrs.has(e.pointerId)) return;
    const prev = ptrs.get(e.pointerId), cur = local(e);
    ptrs.set(e.pointerId, cur);
    if (ptrs.size === 1) {
      const k = ((dist - 1) * 2 * TAN) / H / D2R;
      vel.lng = -(cur[0] - prev[0]) * k / Math.max(0.25, Math.cos(cam.lat * D2R)); vel.lat = (cur[1] - prev[1]) * k;
      cam.lng += vel.lng; cam.lat += vel.lat;
      if (tap && Math.hypot(cur[0] - tap.x, cur[1] - tap.y) > 8) tap = null;
    } else if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) cam.zoom = Math.max(1, Math.min(ZMAX, cam.zoom * d / pinch));
      pinch = d;
    }
    request();
  });
  const up = e => {
    if (!ptrs.delete(e.pointerId)) return;
    if (ptrs.size) { vel.lat = vel.lng = 0; return; }
    if (tap && e.type === 'pointerup' && performance.now() - tap.t < 450) {
      vel.lat = vel.lng = 0;
      let best = null;
      for (const h of pinHits) { const d = Math.hypot(h.x - tap.x, h.y - tap.y); if (d < 24 && (!best || d < best.d)) best = { d, pin: h.pin }; }
      if (best) handlers.onPin && handlers.onPin(best.pin);
      else { const g = unproject(tap.x, tap.y); if (handlers.onTap) handlers.onTap(g, g && countryAt(g.lat, g.lng)); }
    }
    tap = null; request();
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', e => {
    e.preventDefault(); spin = false;
    cam.zoom = Math.max(1, Math.min(ZMAX, cam.zoom * Math.exp(-e.deltaY * 0.0015))); request();
  }, { passive: false });

  function countryAt(lat, lng0) {
    for (const c of land.countries) for (const L of [lng0, lng0 - 360, lng0 + 360]) {
      const b = c.bbox, lng = L;
      if (lng < b[0] || lng > b[2] || lat < b[1] || lat > b[3]) continue;
      for (const poly of c.polys) {
        let inside = false;
        for (const ring of poly)
          for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
            const xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1];
            if ((yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
          }
        if (inside) return { a: c.a, n: c.n };
      }
    }
    return null;
  }

  return {
    setData(d) {
      data = d;
      const sig = [...d.fills].join();
      if (sig !== fillSig) { fillSig = sig; paintFills(); }
      request();
    },
    // Bezochte of geplande regio's als eigen laag boven het land.
    setRegions(regs, sig) {
      if (sig === regSig) return;
      regSig = sig; mReg = mRegLine = null;
      if (regs.length) {
        const b = buildLand(regs.map(r => ({ geometry: { type: 'MultiPolygon', coordinates: r.polys }, properties: { a: r.kind, n: '' } })));
        const col = new Uint8Array(b.pos.length);
        for (const c of b.countries) { const k = COL[c.a]; for (let i = c.vStart * 3, e = (c.vStart + c.vCount) * 3; i < e; i += 3) { col[i] = k[0] * 255; col[i + 1] = k[1] * 255; col[i + 2] = k[2] * 255; } }
        mReg = mesh(b.pos, b.idx, col);
        mRegLine = mesh(linesFromMesh({ coordinates: regs.flatMap(r => r.polys.flat()) }));
      }
      request();
    },
    setViewport(v) { Object.assign(vpT, v); request(); },
    flyTo(lat, lng, zoom, ms = 1100, opts = {}) {
      spin = false; vel.lat = vel.lng = 0;
      const dLng = ((lng - cam.lng + 540) % 360) - 180;
      const far = Math.hypot(dLng * Math.cos(lat * D2R), lat - cam.lat);
      const b = { lat, lng, zoom: Math.max(1, Math.min(ZMAX, zoom ?? cam.zoom)) };
      const hop = Math.max(0, Math.min(Math.log(Math.min(cam.zoom, b.zoom)) * 0.9, far / 60));
      fly = { a: { ...cam }, b, dLng, hop, t0: performance.now(), ms, onStep: opts.onStep, done: opts.done };
      request();
    },
    stop() { fly = null; },
    setNames(on) { if (on !== showNames) { showNames = on; request(); } },
    zoomBy(f) { cam.zoom = Math.max(1, Math.min(ZMAX, cam.zoom * f)); spin = false; request(); },
    get zoom() { return cam.zoom; },
    get center() { return { lat: cam.lat, lng: cam.lng }; },
    // Stilstaand beeld: teken nu en geef beide lagen terug. Kopieer ze meteen, want de WebGL-laag is na dit moment weer leeg.
    snapshot() { updateCamera(); drawGL(); drawOverlay(); return { layers: [glCanvas, ovCanvas], dpr, vp: { ...vp } }; },
    countryAt, redraw: request,
    countries: land.countries,
  };
}
