// Contact sheet of the newer maps: calm on the left, hazard on the right.
import { createSim } from '../src/core/sim.js';
import { createBot } from '../src/core/bot.js';
import { createView } from '../src/tv/view.js';
import { IDS } from '../src/core/roster.js';
import { HAZARDS } from '../src/core/hazards.js';
const c = document.getElementById('c');
c.width = 1280;
c.height = 2880;
const g0 = c.getContext('2d');
new FontFace('PS2P', 'url(' + window.FONT + ')').load().then((x) => {
  document.fonts.add(x);
  const AT = {
    redsea: [40, 300],
    babel: [40, 200],
    whale: [90, 260],
    den: [40, 190],
    furnace: [40, 146],
    tomb: [40, 190],
    eden: [330, 101],
    dagon: [40, 215],
  };
  (window.ONLY || ['redsea', 'babel', 'whale', 'den', 'furnace', 'tomb', 'eden', 'dagon']).forEach((map, row) => {
    for (const col of [0, 1]) {
      const s = createSim({
        map,
        seed: 11,
        players: IDS.slice(0, col ? 8 : 4).map((id) => ({ pid: id, id, name: id.toUpperCase() })),
      });
      const v = createView({ quiet: true });
      let q = 7;
      const R = () => (q = (q * 16807) % 2147483647) / 2147483647;
      const b = s.f.map((f) => [f.pid, createBot(f.pid, R)]);
      const off = document.createElement('canvas');
      off.width = 640;
      off.height = 360;
      const g = off.getContext('2d');
      s.hz.next = 1e9;
      const pre = col ? 260 : 330,
        end = pre + AT[map][col];
      let ms = 0;
      for (let i = 0; i < end; i++) {
        if (i === pre && (col || map === 'whale')) s.startHazard(HAZARDS[map][0]);
        const inp = {};
        for (const [p, f] of b) inp[p] = { ...f(s) };
        s.step(inp);
        for (const e of s.drain()) v.on(e, s);
        v.step(s);
        if (i % 20 === 0) {
          v.draw(g, s);
        }
      }
      for (let k = 0; k < 30; k++) {
        const t = performance.now();
        v.draw(g, s);
        g.getImageData(0, 0, 1, 1);
        ms += performance.now() - t;
      }
      console.log(map, col ? 'hazard' : 'calm', (ms / 30).toFixed(1) + 'ms a frame');
      v.hud(g, s, 'KJVB');
      g0.drawImage(off, col * 640, row * 360);
    }
  });
  window.ok = 1;
});
