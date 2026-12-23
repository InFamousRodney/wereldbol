const { chromium } = require('playwright');
const OUT = '/tmp/claude-0/s/240784263506/scratchpad/';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'nl-NL' });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  const pick = async (q, first) => { await p.fill('#place-search', q); await p.waitForTimeout(first ? 1500 : 350); await p.click('.results li:first-child button'); };
  await p.goto('http://localhost:8765/index.html');
  await p.waitForTimeout(1500);
  // instellingen: thuisbasis en regio's
  await p.click('#menu'); await p.click('#home-pick'); await pick('tilburg', true);
  await p.waitForTimeout(300); await p.check('#set-regions'); await p.waitForTimeout(1200);
  await p.screenshot({ path: OUT + 'n1-settings.png' });
  await p.click('.panel-h .icon-btn');
  // afgeronde reis
  await p.click('#new-done'); await p.fill('#trip-name', 'Toscane');
  await p.click('#add-stop'); await pick('florence');
  await p.click('#add-stop'); await pick('siena');
  await p.fill('#trip-start', '2025-06-01'); await p.fill('#trip-end', '2025-06-09');
  await p.selectOption('#via-back', 'trein');
  await p.click('.stops .more-btn'); await p.waitForTimeout(200);
  await p.click('.fav'); await p.fill('.details textarea', 'Uffizi en de beste gelato.');
  // foto
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC', 'base64');
  await p.setInputFiles('.details input[type=file]', { name: 'a.png', mimeType: 'image/png', buffer: png });
  await p.waitForTimeout(900);
  await p.screenshot({ path: OUT + 'n2-route.png' });
  await p.evaluate(() => document.getElementById('editor').scrollTop = 520); await p.waitForTimeout(200);
  await p.screenshot({ path: OUT + 'n3-route2.png' });
  await p.click('#ed-back');
  // geplande reis met lijsten en budget
  await p.click('#new-plan'); await p.fill('#trip-name', 'Lissabon');
  await p.click('#add-stop'); await pick('lissabon');
  const d = new Date(Date.now() + 40 * 864e5).toISOString().slice(0, 10);
  await p.fill('#trip-start', d);
  await p.click('#sec-todo summary'); await p.fill('#new-todo', 'Vlucht boeken'); await p.press('#new-todo', 'Enter'); await p.fill('#new-todo', 'Hotel'); await p.click('#add-todo');
  await p.check('#list-todo .crow input[type=checkbox]');
  await p.click('#sec-pack summary'); await p.fill('#new-pack', 'Paspoorten'); await p.press('#new-pack', 'Enter');
  await p.click('#sec-cost summary'); await p.click('#add-cost'); await p.fill('#list-cost .cost input:not([type=number])', 'Vluchten'); await p.fill('#list-cost .cost input[type=number]', '380');
  await p.waitForTimeout(900);
  await p.evaluate(() => document.getElementById('editor').scrollTop = 99999); await p.waitForTimeout(200);
  await p.setViewportSize({ width: 390, height: 1500 }); await p.waitForTimeout(600);
  await p.screenshot({ path: OUT + 'n4-lists.png' });
  await p.setViewportSize({ width: 390, height: 844 });
  await p.click('#ed-back'); await p.waitForTimeout(1200);
  await p.screenshot({ path: OUT + 'n5-home.png' });
  await p.click('[data-tab=stats]'); await p.evaluate(() => document.getElementById('view').scrollTop = 300); await p.waitForTimeout(300);
  await p.screenshot({ path: OUT + 'n6-stats.png' });
  await p.click('#play'); await p.waitForTimeout(9000);
  const saved = await p.evaluate(() => localStorage.getItem('onze-wereldbol.v1'));
  console.log(saved.slice(0, 1200));
  console.log(errs.join('\n') || 'geen fouten');
  await b.close();
})();
