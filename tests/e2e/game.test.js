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

test('one phone against CPUs, all the way to the next vote', { timeout: 100000 }, async () => {
  const errs = [],
    c = await browser.newContext(),
    c2 = EMU ? await browser.newContext() : c,
    tv = await c.newPage(),
    p = await c2.newPage();
  for (const x of [tv, p]) x.on('pageerror', (e) => errs.push(e.message));
  await tv.setViewportSize({ width: 1280, height: 720 });
  await p.setViewportSize({ width: 320, height: 568 });
  await tv.goto(`${base}?${Q}`);
  await tv.waitForTimeout(1500);
  await tv.click('#go');
  await tv.waitForFunction(() => __bb.mode === 'lobby');
  await p.goto(`${base}play.html?r=${await tv.evaluate(() => __bb.code)}&${Q}`);
  await p.fill('#name', 'Josiah');
  await p.click('#go');
  await p.waitForSelector('#s-pick:not([hidden])');
  for (let i = 1; i <= 3; i++) {
    await p.click('#more');
    await p.waitForFunction((n) => document.getElementById('ncpu').textContent === String(n), i);
  }
  await tv.keyboard.press('+');
  await p.waitForFunction(() => document.getElementById('ncpu').textContent === '4');
  await p.click('#less');
  await p.waitForFunction(() => document.getElementById('ncpu').textContent === '3');
  // take a disciple a CPU is holding
  const id = await tv.evaluate(() => __bb.party.robots()[0].pick);
  await p.click(`.card[data-id=${id}]`);
  await p.waitForSelector(`.card.mine[data-id=${id}]`);
  await tv.waitForTimeout(500);
  await tv.screenshot({ path: SHOT + 'cpu-lobby.png' });
  await p.evaluate(() => scrollTo(0, 0));
  await p.screenshot({ path: SHOT + 'cpu-phone.png' });
  await p.click('#ready');
  await p.waitForSelector('#s-vote:not([hidden])', { timeout: 9000 });
  await tv.waitForTimeout(700);
  await tv.screenshot({ path: SHOT + 'cpu-vote.png' });
  await p.click('.map[data-id=den]');
  await tv.waitForFunction(() => __bb.mode === 'fight', null, { timeout: 15000 });
  const at = await tv.evaluate(() => __bb.sim.f.map((f) => f.x));
  await tv.waitForTimeout(1500);
  assert.ok(
    await tv.evaluate((a) => __bb.sim.f.filter((f, i) => f.pid.startsWith('cpu') && f.x !== a[i]).length >= 2, at),
    'CPUs move',
  );
  // out of the fight: the CPUs finish it in fast forward
  await tv.evaluate(() => {
    for (const f of __bb.sim.f)
      if (f.pid.startsWith('cpu')) f.stocks = 2;
      else Object.assign(f, { stocks: 1, st: 'play', inv: 0, x: 20, y: 350, ground: false });
  });
  await tv.waitForTimeout(3000);
  await tv.screenshot({ path: SHOT + 'cpu-rush.png' });
  await tv.waitForFunction(() => __bb.mode === 'finish', null, { timeout: 50000 });
  assert.ok(await tv.evaluate(() => __bb.sim.winner.pid.startsWith('cpu')));
  await p.waitForSelector('#s-vote:not([hidden])', { timeout: 25000 });
  assert.equal(await tv.evaluate(() => __bb.party.robots().length), 3);
  assert.deepEqual(errs, []);
});

test('team mode, one phone: three waves, Goliath, a win, then a loss', { timeout: 100000 }, async () => {
  const errs = [],
    c = await browser.newContext(),
    c2 = EMU ? await browser.newContext() : c,
    tv = await c.newPage(),
    p = await c2.newPage();
  for (const x of [tv, p]) x.on('pageerror', (e) => errs.push(e.message));
  await tv.setViewportSize({ width: 1280, height: 720 });
  await p.setViewportSize({ width: 320, height: 568 });
  await tv.goto(`${base}?${Q}`);
  await tv.waitForTimeout(1500);
  await tv.click('#go');
  await tv.waitForFunction(() => __bb.mode === 'lobby');
  await p.goto(`${base}play.html?r=${await tv.evaluate(() => __bb.code)}&${Q}`);
  await p.fill('#name', 'Josiah');
  await p.click('#go');
  await p.waitForSelector('#s-pick:not([hidden])');
  await p.click('#modes [data-m=team]');
  await p.waitForSelector('#modes [data-m=team].on');
  await p.click('.card[data-id=peter]');
  await p.waitForSelector('.card.mine');
  await tv.waitForTimeout(3500);
  await tv.screenshot({ path: SHOT + 'team-lobby.png' });
  await p.evaluate(() => scrollTo(0, 0));
  await p.screenshot({ path: SHOT + 'team-phone.png' });
  await p.click('#ready');
  const fight = async () => {
    await p.waitForSelector('#s-vote:not([hidden])', { timeout: 30000 });
    await p.click('.map[data-id=den]');
    await tv.waitForFunction(() => __bb.mode === 'fight', null, { timeout: 15000 });
  };
  await fight();
  await tv.waitForFunction(() => __bb.sim.f.some((f) => f.foe), null, { timeout: 8000 });
  // skip through the waves: Philistines drop dead, the hero cannot be hurt
  await tv.evaluate(() => {
    window.cheat = setInterval(() => {
      for (const f of __bb.sim.f)
        if (f.foe) Object.assign(f, { st: 'out', stocks: 0 });
        else Object.assign(f, { inv: 60, x: 320, y: Math.min(f.y, 290) });
    }, 30);
  });
  await tv.waitForFunction(() => __bb.sim.boss?.st === 'walk', null, { timeout: 45000 });
  await tv.screenshot({ path: SHOT + 'team-boss.png' });
  await tv.evaluate(() => __bb.sim.hurtBoss(99999, __bb.sim.f[0], 1));
  await tv.waitForFunction(() => __bb.mode === 'finish', null, { timeout: 8000 });
  assert.ok(await tv.evaluate(() => __bb.sim.won && __bb.sim.winner.id === 'peter'));
  await tv.evaluate(() => clearInterval(window.cheat));
  await tv.waitForFunction(() => __bb.t > 300, null, { timeout: 12000 });
  await tv.screenshot({ path: SHOT + 'team-win.png' });
  await fight();
  await tv.evaluate(() => {
    Object.assign(__bb.sim.f[0], { stocks: 1, st: 'play', inv: 0, x: 20, y: 420, ground: false });
  });
  await tv.waitForFunction(() => __bb.mode === 'finish' && __bb.t > 80, null, { timeout: 9000 });
  await tv.screenshot({ path: SHOT + 'team-loss.png' });
  assert.equal(await tv.evaluate(() => __bb.sim.won), false);
  await p.waitForSelector('#s-vote:not([hidden])', { timeout: 15000 });
  assert.deepEqual(errs, []);
});

test(
  'a latecomer scans the code mid-match, waits, and plays the next round; SPECIAL appears when charged',
  { timeout: 100000 },
  async () => {
    const errs = [],
      c = await browser.newContext(),
      tv = await c.newPage(),
      pages = [];
    tv.on('pageerror', (e) => errs.push(e.message));
    await tv.setViewportSize({ width: 1280, height: 720 });
    await tv.goto(`${base}?${Q}`);
    await tv.waitForTimeout(1500);
    await tv.click('#go');
    await tv.waitForFunction(() => __bb.mode === 'lobby');
    // exactly what the QR code holds
    const url = await tv.evaluate(() => __bb.url);
    assert.ok(!url.includes('play.html'));
    const join = async (name, id, w, h) => {
      const p = await (EMU ? await browser.newContext() : c).newPage();
      p.on('pageerror', (e) => errs.push(e.message));
      await p.setViewportSize({ width: w, height: h });
      await p.goto(url);
      await p.waitForURL(/play\.html/);
      await p.fill('#name', name);
      await p.click('#go');
      await p.waitForSelector('#s-pick:not([hidden])');
      await p.click(`.card[data-id=${id}]`);
      await p.waitForSelector('.card.mine');
      await p.click('#ready');
      pages.push(p);
      return p;
    };
    const a = await join('ANN', 'thomas', 667, 375);
    const b = await join('BOB', 'bart', 320, 568);
    await tv.waitForFunction(() => __bb.mode === 'vote', null, { timeout: 15000 });
    await tv.waitForTimeout(700);
    await tv.screenshot({ path: SHOT + 'join-vote.png' });
    for (const p of [a, b]) {
      await p.waitForSelector('#s-vote:not([hidden])');
      await p.click('.map[data-id=manger]');
    }
    await tv.waitForFunction(() => __bb.mode === 'fight', null, { timeout: 15000 });
    assert.ok(await a.locator('#special').isHidden());
    // walk in mid-match
    const late = await join('LATE', 'peter', 390, 844);
    await late.waitForSelector('#s-wait:not([hidden]), #s-pick:not([hidden])');
    await tv.waitForFunction(() => [...__bb.party.players.values()].some((q) => q.name === 'LATE' && q.ready));
    assert.equal(await tv.evaluate(() => __bb.sim.f.length), 2);
    assert.equal(await tv.evaluate(() => __bb.mode), 'fight');
    await tv.screenshot({ path: SHOT + 'join-fight.png' });
    // charge both bars: the button shows up, works, and goes away
    await tv.evaluate(() => __bb.sim.f.forEach((f) => (f.sp = 1)));
    await a.waitForSelector('#special:not([hidden])');
    await b.waitForSelector('#special:not([hidden])');
    await a.screenshot({ path: SHOT + 'special-land.png' });
    await b.screenshot({ path: SHOT + 'special-port.png' });
    for (const p of [a, b]) {
      const box = (id) => p.locator(id).boundingBox(),
        s = await box('#special'),
        f = await box('#fight'),
        j = await box('#jump'),
        v = p.viewportSize();
      assert.ok(s.y >= 0 && s.y + s.height <= Math.min(f.y, j.y) + 1, 'above both buttons ' + JSON.stringify([s, f, j]));
      assert.ok(s.x >= 0 && s.x + s.width <= v.width + 1);
    }
    await a.locator('#special').dispatchEvent('pointerdown', { pointerId: 5, bubbles: true });
    await tv.waitForFunction(() => __bb.sim.f.find((f) => f.id === 'thomas').act === 'special', null, { timeout: 4000 });
    await tv.screenshot({ path: SHOT + 'special-tv.png' });
    await a.waitForSelector('#special', { state: 'hidden', timeout: 4000 });
    // finish it: the latecomer is in the next one with no refresh
    await tv.evaluate(() => {
      const f = __bb.sim.f.find((q) => q.id === 'bart');
      Object.assign(f, { stocks: 1, st: 'play', inv: 0, y: 500, x: 20 });
    });
    await tv.waitForFunction(() => __bb.mode === 'finish' && __bb.t > 280, null, { timeout: 15000 });
    await tv.screenshot({ path: SHOT + 'join-finish.png' });
    await late.waitForSelector('#s-vote:not([hidden])', { timeout: 25000 });
    for (const p of [a, b, late]) await p.click('.map[data-id=den]');
    await tv.waitForFunction(() => __bb.mode === 'intro' && __bb.sim.f.some((f) => f.name === 'LATE'), null, { timeout: 15000 });
    assert.equal(await tv.evaluate(() => __bb.sim.f.length), 3);
    await late.waitForSelector('#s-pad:not([hidden])');
    assert.deepEqual(errs, []);
  },
);
