// Bouwt data/regions.json: provincies, staten en regio's per land, vereenvoudigd.
// Bron: Natural Earth admin-1 (10m). Landen met heel kleine eenheden worden per regio samengevoegd.
const fs = require('fs'), { execFileSync } = require('child_process');
const SRC = process.argv[2], TMP = SRC.replace(/[^/]+$/, 'pre.geojson');
const g = JSON.parse(fs.readFileSync(SRC));
const count = {}, withRegion = {};
for (const f of g.features) { const p = f.properties, c = p.iso_a2; count[c] = (count[c] || 0) + 1; if (p.region) withRegion[c] = (withRegion[c] || 0) + 1; }
const skipped = new Set(), feats = [];
for (const f of g.features) {
  const p = f.properties, c = p.iso_a2;
  if (!c || c === '-1' || !f.geometry) continue;
  let n;
  if (count[c] > 60) {
    if ((withRegion[c] || 0) < count[c] * 0.9) { skipped.add(c); continue; }
    n = p.region;
  } else n = p.name_nl || p.name;
  if (!n) continue;
  feats.push({ type: 'Feature', properties: { k: c + '|' + n, c, n }, geometry: f.geometry });
}
fs.writeFileSync(TMP, JSON.stringify({ type: 'FeatureCollection', features: feats }));
console.log('overgeslagen (te fijn, geen regio-indeling):', [...skipped].join(' '));
execFileSync('node_modules/.bin/mapshaper', [TMP, '-dissolve', 'k', 'copy-fields=c,n', '-simplify', process.argv[3] || '2.5%', 'keep-shapes', '-filter-islands', 'min-area=40km2', '-rename-layers', 'r', '-o', 'format=topojson', 'quantization=20000', '../data/regions.json'], { stdio: 'inherit' });
const t = JSON.parse(fs.readFileSync('../data/regions.json'));
for (const x of t.objects.r.geometries) delete x.properties.k;
fs.writeFileSync('../data/regions.json', JSON.stringify(t));
const per = {}; for (const x of t.objects.r.geometries) (per[x.properties.c] ||= []).push(x.properties.n);
console.log(t.objects.r.geometries.length, 'regio\'s;', 'NL:', per.NL.join(', '), '| IT:', per.IT.length, per.IT.slice(0, 5).join(', '), '| ES:', per.ES.length, '| FR:', per.FR.length, '| GB:', per.GB.length, per.GB.join(', '), '| US:', per.US.length, '| DE:', per.DE.length);
