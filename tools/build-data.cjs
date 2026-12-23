// Bouwt data/world.json en data/cities.json uit npm-pakketten.
const fs = require('fs');
const iso = require('i18n-iso-countries');
iso.registerLocale(require('i18n-iso-countries/langs/nl.json'));
const { countries: cl } = require('countries-list');
const topo = require('world-atlas/countries-50m.json');
const extra = { Kosovo: ['XK', 'Kosovo', 'EU'], 'N. Cyprus': ['CY', 'Cyprus', 'EU'], Somaliland: ['SO', 'Somalië', 'AF'] };
const names = {}, cont = {};
for (const a2 of Object.keys(iso.getAlpha2Codes())) {
  const n = iso.getName(a2, 'nl', { select: 'alias' }); if (n) names[a2] = n;
  if (cl[a2]) cont[a2] = cl[a2].continent;
}
names.XK = 'Kosovo'; cont.XK = 'EU';
let miss = [];
for (const g of topo.objects.countries.geometries) {
  let a2 = g.id ? iso.numericToAlpha2(g.id) : null;
  if (!a2 && extra[g.properties.name]) a2 = extra[g.properties.name][0];
  if (!a2) miss.push(g.properties.name);
  g.properties = { a: a2 || '', n: (a2 && names[a2]) || g.properties.name };
  delete g.id;
}
delete topo.objects.land;
console.log('zonder code:', miss);
fs.writeFileSync('../data/world.json', JSON.stringify({ topo, names, cont }));
const cities = require('all-the-cities').filter(c => c.population >= 5000)
  .sort((a, b) => b.population - a.population)
  .map(c => [c.name, c.country, +c.loc.coordinates[1].toFixed(3), +c.loc.coordinates[0].toFixed(3), c.population]);
fs.writeFileSync('../data/cities.json', '[\n' + cities.map(r => JSON.stringify(r)).join(',\n') + '\n]');
console.log('steden:', cities.length);
