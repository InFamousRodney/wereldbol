const { chromium } = require('playwright');
const OUT = '/tmp/claude-0/s/240784263506/scratchpad/';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(1800);
  await p.mouse.move(195, 400); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(300);
  await p.screenshot({ path: OUT + 'l1.png' });
  await p.mouse.move(195, 300); for (let i = 0; i < 6; i++) await p.mouse.wheel(0, -200); await p.waitForTimeout(600);
  await p.screenshot({ path: OUT + 'l2.png' });
  console.log(errs.join('\n') || 'geen fouten'); await b.close();
})();
