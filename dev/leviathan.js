// The whole Leviathan attack, frame by frame.
import { createSim } from '../src/core/sim.js';
import { createBot } from '../src/core/bot.js';
import { createView } from '../src/tv/view.js';
import { IDS } from '../src/core/roster.js';
const c = document.getElementById('c');
c.width = 1920;
c.height = 1080;
const g0 = c.getContext('2d');
new FontFace('PS2P', 'url(' + window.FONT + ')').load().then((x) => {
  document.fonts.add(x);
  const s = createSim({
    map: 'leviathan',
    seed: 3,
    players: IDS.slice(0, 6).map((id) => ({ pid: id, id, name: id.toUpperCase() })),
  });
  const v = createView({ quiet: true });
  let q = 9;
  const R = () => (q = (q * 16807) % 2147483647) / 2147483647;
  const b = s.f.map((f) => [f.pid, createBot(f.pid, R)]);
  const off = document.createElement('canvas');
  off.width = 640;
  off.height = 360;
  const g = off.getContext('2d');
  s.hz.next = 1e9;
  const AT = [-20, 110, 168, 186, 300, 400, 470, 590, 720];
  let n = 0,
    went = false;
  for (let i = 0; i < 4000 && n < 9; i++) {
    if (!went && s.clock === 260) {
      went = true;
      s.startHazard('devour');
    }
    const inp = {};
    for (const [p, f] of b) inp[p] = { ...f(s) };
    s.step(inp);
    for (const f of s.f) f.stocks = 3;
    for (const e of s.drain()) v.on(e, s);
    v.step(s);
    const t = went ? s.hz.t : s.clock - 260;
    if (t >= AT[n]) {
      const t0 = performance.now();
      for (let k = 0; k < 10; k++) {
        v.draw(g, s);
        g.getImageData(0, 0, 1, 1);
      }
      console.log(AT[n], ((performance.now() - t0) / 10).toFixed(1) + 'ms');
      v.hud(g, s);
      g0.drawImage(off, (n % 3) * 640, Math.floor(n / 3) * 360);
      n++;
    }
  }
  window.ok = 1;
});
