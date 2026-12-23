const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(1200);
  await p.click('#new-done'); await p.fill('#trip-name', 'Test'); await p.waitForTimeout(800); await p.click('#ed-back');
  await p.click('#menu');
  let t0 = Date.now(); await p.click('#share-start');
  await p.waitForSelector('#view .row b', { timeout: 60000 }); console.log('na delen zichtbaar na ms:', Date.now() - t0, await p.textContent('#summary'));
  t0 = Date.now(); await p.reload(); await p.waitForSelector('#view .row b', { timeout: 60000 }); console.log('na herladen zichtbaar na ms:', Date.now() - t0);
  await b.close();
})();
