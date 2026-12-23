const { chromium } = require('playwright');
const OUT = '/tmp/claude-0/s/240784263506/scratchpad/';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errs = [];
  const phone = async name => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: 'nl-NL' });
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(name + ' PAGEERR ' + e.message));
    p.on('console', m => { if (m.type() === 'error') errs.push(name + ' CONSOLE ' + m.text().slice(0, 200)); });
    await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(1500);
    return p;
  };
  const pick = async (p, q) => { await p.fill('#place-search', q); await p.waitForTimeout(1500); await p.click('.results li:first-child button'); };
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC', 'base64');
  // telefoon A: lokale reis met foto, daarna delen
  const A = await phone('A');
  await A.click('#new-done'); await A.fill('#trip-name', 'Rome samen');
  await A.click('#add-stop'); await pick(A, 'rome');
  await A.click('.stops .more-btn'); await A.setInputFiles('.details input[type=file]', { name: 'a.png', mimeType: 'image/png', buffer: png });
  await A.waitForTimeout(900); await A.click('#ed-back');
  await A.click('#menu'); await A.screenshot({ path: OUT + 's1-share.png' });
  await A.click('#share-start'); await A.waitForTimeout(4000);
  await A.click('#menu'); const code = await A.inputValue('#bol-code');
  await A.screenshot({ path: OUT + 's2-linked.png' });
  await A.click('.panel-h .icon-btn');
  console.log('code', code.length, 'A reizen:', await A.locator('#view .row b').allTextContents());
  // telefoon B: eigen droom, dan meedoen en meenemen
  const B = await phone('B');
  await B.click('[data-tab=wishes]'); await B.click('#new-wish'); await pick(B, 'kyoto'); await B.waitForTimeout(700); await B.click('#ed-back');
  await B.click('#menu'); await B.fill('#join-code', code); await B.click('#join-carry'); await B.waitForTimeout(5000);
  await B.click('[data-tab=trips]');
  console.log('B reizen:', await B.locator('#view .row b').allTextContents());
  // B opent de reis en ziet de foto van A
  await B.click('#view .row'); await B.click('.stops .more-btn'); await B.waitForTimeout(1500);
  console.log('B foto geladen:', await B.evaluate(() => { const i = document.querySelector('.ph img'); return !!(i && i.naturalWidth); }));
  // B wijzigt de naam; A ziet het zonder herladen
  await B.fill('#trip-name', 'Rome met z\'n tweeën'); await B.waitForTimeout(1500); await B.click('#ed-back');
  await A.waitForTimeout(2500);
  console.log('A reizen na wijziging B:', await A.locator('#view .row b').allTextContents());
  await A.click('[data-tab=wishes]');
  console.log('A dromen (van B meegenomen):', await A.locator('#view .row b').allTextContents());
  // A ontkoppelt en houdt een kopie
  await A.click('#menu'); await A.click('#code-unlink'); await A.click('#confirm-yes'); await A.waitForTimeout(3000);
  await A.click('[data-tab=trips]');
  console.log('A na ontkoppelen:', await A.locator('#view .row b').allTextContents(), 'code weg:', await A.evaluate(() => localStorage.getItem('onze-wereldbol.bolcode')));
  console.log(errs.join('\n') || 'geen fouten');
  await b.close();
})();
