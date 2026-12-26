// Contact sheet of team mode: waves, then each of Goliath's moves.
import { createSim } from '../src/core/sim.js';
import { createBot } from '../src/core/bot.js';
import { createView } from '../src/tv/view.js';
import { IDS } from '../src/core/roster.js';
const c = document.getElementById('c');
c.width = 1280;
c.height = 1440;
const g0 = c.getContext('2d');
new FontFace('PS2P', 'url(' + window.FONT + ')').load().then((x) => {
  document.fonts.add(x);
  const shots = [
    ['temple', 1, (s) => s.wave === 1 && s.f.filter((f) => f.foe).length > 4],
    ['golgotha', 7, (s) => s.wave === 3 && s.f.filter((f) => f.foe).length > 5],
    ['den', 3, (s) => s.boss?.st === 'walk' && s.boss.t > 20],
    ['manger', 4, (s) => s.boss?.st === 'swing' && s.boss.t === 30],
    ['redsea', 5, (s) => s.boss?.st === 'swing' && s.boss.t === s.boss.wind + 4],
    ['babel', 6, (s) => s.boss?.st === 'slam' && s.boss.t === s.boss.wind + 8],
    ['furnace', 2, (s) => s.boss?.rage && s.boss.st === 'leap' && s.boss.t > 20],
    ['whale', 8, (s) => s.boss?.st === 'dying' && s.boss.t > 120],
  ];
  shots.forEach(([map, seed, ok], k) => {
    const s = createSim({
      map,
      seed,
      team: true,
      players: IDS.slice(0, 5).map((id) => ({ pid: id, id, name: id.toUpperCase() })),
    });
    const v = createView({ quiet: true });
    let q = seed * 77;
    const R = () => (q = (q * 16807) % 2147483647) / 2147483647;
    const b = s.f.map((f) => [f.pid, createBot(f.pid, R)]);
    const off = document.createElement('canvas');
    off.width = 640;
    off.height = 360;
    const g = off.getContext('2d');
    let i = 0;
    for (; i < 20000 && !ok(s) && !s.over; i++) {
      s.step(Object.fromEntries(b.map(([p, f]) => [p, { ...f(s) }])));
      for (const e of s.drain()) v.on(e, s);
      v.step(s);
      if (i % 30 === 0) v.hud(g, s);
    }
    const t = performance.now();
    for (let n = 0; n < 20; n++) {
      v.draw(g, s);
      g.getImageData(0, 0, 1, 1);
    }
    console.log(map, 'step', i, 'over', s.over, ((performance.now() - t) / 20).toFixed(1) + 'ms');
    v.hud(g, s, 'KJVB');
    g0.drawImage(off, (k & 1) * 640, (k >> 1) * 360);
  });
  window.ok = 1;
});
