const { chromium } = require('playwright');
const OUT = '/tmp/claude-0/s/240784263506/scratchpad/';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto('http://localhost:8765/index.html');
  await p.waitForTimeout(1500);
  await p.click('#new-plan'); await p.fill('#trip-name', 'Test');
  for (const q of ['amsterdam', 'londen', 'dublin', 'cork', 'lissabon', 'porto', 'vigo']) { await p.click('#add-stop'); await p.fill('#place-search', q); await p.waitForTimeout(q === 'amsterdam' ? 1200 : 300); await p.click('.results li:first-child button'); }
  const sels = await p.$$('.leg select');
  const vals = ['trein', 'boot', 'fiets', 'vlucht', 'bus', 'voet'];
  for (let i = 0; i < sels.length; i++) await sels[i].selectOption(vals[i]);
  await p.waitForTimeout(1800);
  await p.screenshot({ path: OUT + 'v1.png' });
  await p.evaluate(() => document.getElementById('editor').scrollTop = 420); await p.waitForTimeout(200);
  await p.screenshot({ path: OUT + 'v2.png' });
  console.log(errs.join('\n') || 'geen fouten');
  await b.close();
})();
