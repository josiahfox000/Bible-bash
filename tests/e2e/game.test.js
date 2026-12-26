// Plays the real pages: one TV and several phones. EMU=1 uses the Firebase emulators (real rules, separate browsers) instead of the same-browser link.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { createRequire } from 'node:module';
const { MAP1 = 'manger', MAP2 = 'golgotha' } = process.env; // which maps the phones vote for
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = new URL('../../dist/', import.meta.url).pathname,
  SHOT = new URL('./shots/', import.meta.url).pathname;
const T = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.png': 'image/png',
};
let server, base, browser;
const EMU = !!process.env.EMU,
  N = Number(process.env.PHONES || 4),
  Q = EMU ? 'emu=1' : 'net=local';
before(async () => {
  await mkdir(SHOT, { recursive: true });
  server = createServer(async (q, r) => {
    const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/^\/+/, '') || 'index.html';
    try {
      const b = await readFile(join(ROOT, p));
      r.writeHead(200, { 'content-type': T[extname(p)] || 'application/octet-stream' });
      r.end(b);
    } catch {
      r.writeHead(404);
      r.end();
    }
  }).listen(0);
  base = `http://localhost:${server.address().port}/`;
  browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
});
after(async () => {
  await browser?.close();
  server?.close();
});
test(`TV + ${N} phones, ${EMU ? 'Firebase emulator' : 'local'}`, { timeout: 110000 }, async () => {
  const errs = [],
    tag = EMU ? 'emu-' : '';
  const shared = await browser.newContext();
  const page = async (n, vp) => {
    const c = EMU ? await browser.newContext({ hasTouch: n !== 'tv' }) : shared;
    const p = await c.newPage();
    if (process.env.NORTC)
      await p.addInitScript(() => {
        delete window.RTCPeerConnection;
      });
    await p.setViewportSize(vp);
    p.on('pageerror', (e) => errs.push(`${n}: ${e.message}`));
    p.on('console', (m) => {
      if (m.type() === 'error' || (m.type() === 'warning' && /audio|direct/.test(m.text()))) errs.push(`${n}: ${m.text()}`);
    });
    return p;
  };
  const tv = await page('tv', { width: 1280, height: 720 });
  await tv.goto(`${base}?${Q}`);
  await tv.waitForTimeout(2500);
  await tv.screenshot({ path: SHOT + tag + 'title.png' });
  await tv.click('#go');
  await tv.waitForFunction(() => __bb.mode === 'lobby');
  const code = await tv.evaluate(() => __bb.code);
  assert.match(await tv.evaluate(() => __bb.url), new RegExp('r=' + code));
  const ph = [];
  for (let i = 0; i < N; i++) {
    const p = await page('phone' + i, { width: 844, height: 390 });
    await p.goto(`${base}play.html?r=${code}&${Q}`);
    await p.fill('#name', ['Josiah', 'Chloe', 'Hutch', 'Mom', 'Dad', 'Sam'][i % 6]);
    await p.click('#go');
    await p.waitForSelector('#s-pick:not([hidden])');
    const ids = ['peter', 'james', 'less', 'matthew', 'bart', 'simon'];
    await p.click(`.card[data-id=${ids[i]}]`);
    await p.waitForSelector('.card.mine');
    ph.push(p);
  }
  await ph[1].click('.card[data-id=peter]', { force: true });
  await ph[1].waitForTimeout(250);
  assert.equal(await ph[1].getAttribute('.card.mine', 'data-id'), 'james');
  await tv.screenshot({ path: SHOT + tag + 'lobby.png' });
  await ph[0].setViewportSize({ width: 390, height: 844 });
  await ph[0].screenshot({ path: SHOT + tag + 'phone-pick.png' });
  for (const p of ph) await p.click('#ready');
  await tv.waitForFunction(() => __bb.mode === 'vote', null, { timeout: 9000 });
  await ph[0].waitForSelector('#s-vote:not([hidden])');
  await ph[0].click(`.map[data-id=${MAP1}]`);
  await ph[1].click(`.map[data-id=${MAP1}]`);
  await tv.waitForTimeout(700);
  await tv.screenshot({ path: SHOT + tag + 'vote.png' });
  await ph[0].screenshot({ path: SHOT + tag + 'phone-vote.png' });
  for (const p of ph.slice(2)) await p.click('.map[data-id=temple]');
  if (N === 2) {
    /* both voted */
  }
  await tv.waitForFunction(() => __bb.mode === 'fight', null, { timeout: 15000 });
  await ph[0].waitForSelector('#s-pad:not([hidden])');
  await ph[0].screenshot({ path: SHOT + tag + 'phone-pad-tall.png' });
  await ph[0].setViewportSize({ width: 844, height: 390 });
  await ph[0].screenshot({ path: SHOT + tag + 'phone-pad.png' });
  if (EMU) console.log('direct links up:', await tv.evaluate(() => __bb.net.links.live()));
  // stick right moves right, buttons punch and jump
  const pos = () =>
    tv.evaluate(() => {
      const f = __bb.sim.f.find((q) => q.id === 'peter');
      return { x: f.x, y: f.y, act: f.act, lj: f.lj, la: f.la, st: f.st };
    });
  const a = await pos();
  const dir = a.x < 320 ? 1 : -1;
  await ph[0].mouse.move(200, 220);
  await ph[0].mouse.down();
  await ph[0].mouse.move(200 + 60 * dir, 220, { steps: 3 });
  await tv.waitForTimeout(450);
  const b = await pos();
  await ph[0].mouse.up();
  assert.ok((b.x - a.x) * dir > 15, `moved ${b.x - a.x}`);
  const seenAt = await ph[0].evaluate(() => {
    document.getElementById('jump').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
    document.getElementById('fight').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
    return 1;
  });
  assert.ok(seenAt);
  await tv.waitForFunction(
    (v) => {
      const f = __bb.sim.f.find((q) => q.id === 'peter');
      return f.lj > v.lj && f.la > v.la;
    },
    b,
    { timeout: 2000 },
  );
  // mash everyone's buttons for a bit
  for (let k = 0; k < 14; k++) {
    for (const p of ph)
      await p.evaluate(
        (r) => {
          __pad.x = r[0] > 0.5 ? 1 : -1;
          if (r[1] > 0.4) __pad.a++;
          if (r[2] > 0.6) __pad.j++;
          document.getElementById('fight').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
        },
        [Math.random(), Math.random(), Math.random()],
      );
    await tv.waitForTimeout(180);
  }
  await tv.screenshot({ path: SHOT + tag + 'fight.png' });
  await tv.evaluate(() => {
    __bb.sim.hz.next = 1e9;
    __bb.sim.f.forEach((f, i) => {
      if (f.id !== 'peter') {
        f.stocks = 1;
        f.st = 'play';
        f.inv = 0;
        f.x = 20 + i;
        f.y = 350;
        f.ground = false;
      } else if (f.st === 'play') {
        f.x = 320;
        f.y = 180;
        f.vy = 0;
      }
    });
  });
  await tv.waitForFunction(() => __bb.mode === 'finish', null, { timeout: 8000 });
  await tv.waitForTimeout(1600);
  await tv.screenshot({ path: SHOT + tag + 'tetelestai.png' });
  await tv.waitForFunction(() => __bb.t > 330, null, { timeout: 12000 });
  await tv.screenshot({ path: SHOT + tag + 'winner.png' });
  await tv.waitForFunction(() => __bb.mode === 'vote', null, { timeout: 15000 });
  await ph[0].waitForSelector('#s-vote:not([hidden])');
  await ph[0].click('#swap');
  await ph[0].waitForSelector('#s-pick:not([hidden])');
  await ph[0].click('.card[data-id=judas]');
  await ph[0].waitForSelector('.card.mine[data-id=judas]');
  await ph[0].click('#ready');
  await ph[0].waitForSelector('#s-vote:not([hidden])');
  for (const p of ph) await p.click(`.map[data-id=${MAP2}]`);
  await tv.waitForFunction((m) => __bb.mode === 'fight' && __bb.sim.map === m, MAP2, { timeout: 15000 });
  for (const p of ph.slice(1)) await p.close();
  await tv.waitForFunction(() => __bb.mode === 'finish', null, { timeout: 16000 });
  assert.equal(await tv.evaluate(() => __bb.sim.winner?.id), 'judas', 'last phone still connected wins');
  assert.deepEqual(errs, []);
});
