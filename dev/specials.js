// Contact sheet of the specials: a few moments of each, side by side.
import { createSim } from '../src/core/sim.js';
import { createView } from '../src/tv/view.js';
import { IDS } from '../src/core/roster.js';
const c = document.getElementById('c'),
  AT = {
    peter: [44, 140],
    andrew: [32, 58],
    james: [44, 70],
    john: [40, 62],
    philip: [40, 70],
    bart: [28, 44],
    matthew: [22, 40],
    thomas: [50, 110],
    less: [40, 100],
    thad: [60, 108],
    simon: [30, 60],
    judas: [36, 56],
  };
const ids = IDS.slice(0, 6);
c.width = 1920;
c.height = 360 * 6;
const g0 = c.getContext('2d');
new FontFace('PS2P', 'url(' + window.FONT + ')').load().then((x) => {
  document.fonts.add(x);
  const off = document.createElement('canvas');
  off.width = 640;
  off.height = 360;
  const g = off.getContext('2d');
  ids.forEach((id, row) => {
    const rest = IDS.filter((q) => q !== id).slice(0, 4),
      s = createSim({
        map: ['temple', 'den', 'babel', 'furnace', 'manger', 'golgotha'][row],
        seed: 3,
        items: false,
        hazards: false,
        players: [id, ...rest].map((q) => ({ pid: q, id: q, name: q.toUpperCase() })),
      });
    const v = createView({ quiet: true });
    s.step({});
    s.f.forEach((f, i) => Object.assign(f, { x: [250, 330, 400, 150, 480][i], inv: 0, face: i ? -1 : 1 }));
    s.f[0].sp = 1;
    let col = 0;
    const snap = () => {
      v.draw(g, s);
      v.hud(g, s);
      g0.drawImage(off, col++ * 640, row * 360);
    };
    for (let i = 0; i < 200; i++) {
      s.step({ [id]: { x: 0, d: 0, j: 0, a: 0, s: 1 } });
      for (const e of s.drain()) v.on(e, s);
      v.step(s);
      if (i === 14) snap();
      if (AT[id].includes(i - 26)) snap();
    }
  });
  window.ok = 1;
});
