import { createSim } from '../src/core/sim.js';
import { createBot } from '../src/core/bot.js';
import { createView } from '../src/tv/view.js';
import { IDS, MAPS } from '../src/core/roster.js';
const c = document.getElementById('c');
c.width = 1280;
c.height = 1080;
const g0 = c.getContext('2d');
let n = 0;
const f = new FontFace('PS2P', 'url(' + window.FONT + ')');
f.load().then((x) => {
  document.fonts.add(x);
  const t0 = performance.now();
  let dn = 0;
  const shot = (map, frames, setup, k = 12) => {
    const s = createSim({
      map,
      seed: 11,
      players: IDS.slice(0, k).map((id, i) => ({
        pid: id,
        id,
        name: ['JOSIAH', 'CHLOE', 'MOM', 'DAD', 'HUTCH', 'SAM', 'BIG MIKE', 'ABBY', 'TITUS', 'LUKE', 'RUTH', 'EZRA'][i],
      })),
    });
    const v = createView({ quiet: true });
    let q = 7;
    const R = () => (q = (q * 16807) % 2147483647) / 2147483647;
    const b = s.f.map((x) => [x.pid, createBot(x.pid, R)]);
    const off = document.createElement('canvas');
    off.width = 640;
    off.height = 360;
    const g = off.getContext('2d');
    for (let i = 0; i < frames; i++) {
      const inp = {};
      for (const [p, x] of b) inp[p] = { ...x(s) };
      s.step(inp);
      setup?.(s, i);
      for (const e of s.drain()) v.on(e, s);
      v.step(s);
      if (i % 20 === 0) {
        v.draw(g, s);
        dn++;
      }
    }
    v.draw(g, s);
    v.hud(g, s, 'KJVB');
    g0.drawImage(off, (n % 2) * 640, Math.floor(n / 2) * 360);
    n++;
  };
  shot('golgotha', 500, (s, i) => {
    if (i === 330) s.startHazard('quake');
    if (i === 300) {
      s.put('trumpet');
      s.put('jawbone');
    }
    s.hz.next = 1e9;
  });
  shot('golgotha', 700, (s, i) => {
    s.hz.next = 1e9;
    if (i === 560) s.startHazard('dark');
  });
  shot('temple', 460, (s, i) => {
    s.hz.next = 1e9;
    if (i === 300) s.startHazard('tables');
  });
  shot(
    'temple',
    620,
    (s, i) => {
      s.hz.next = 1e9;
      if (i === 560) {
        s.put('ark');
        s.f[0].weapon = { type: 'sword', lv: 5, uses: 1e9 };
        s.f[1].weapon = { type: 'staff', lv: 1, uses: 3 };
        s.f[2].chariot = 200;
        s.f[3].shield = 4;
        s.f[4].weapon = { type: 'bow', lv: 1, uses: 9 };
        s.f[5].hp = 12;
      }
    },
    6,
  );
  shot('manger', 470, (s, i) => {
    s.hz.next = 1e9;
    if (i === 280) s.startHazard('stampede');
  });
  shot(
    'manger',
    380,
    (s, i) => {
      s.hz.next = 1e9;
      if (i === 285) {
        for (const t of ['sword', 'spear', 'bow', 'shield', 'jawbone', 'trumpet', 'staff', 'chariot']) s.put(t);
      }
    },
    8,
  );
  console.log('ms', Math.round(performance.now() - t0), 'draws', dn);
  window.ok = 1;
});
