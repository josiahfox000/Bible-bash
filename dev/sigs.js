import { sprite, OX, OY } from '../src/tv/rig.js';
import { SIGS } from '../src/tv/sigs.js';
import { drawSig } from '../src/tv/actor.js';
import { IDS } from '../src/core/roster.js';
const c = document.getElementById('c');
const N = 8;
c.width = N * 100;
c.height = 12 * 104;
const g = c.getContext('2d');
IDS.forEach((id, r) => {
  for (let i = 0; i < N; i++) {
    const S = SIGS[id];
    g.save();
    g.beginPath();
    g.rect(i * 100, r * 104, 100, 104);
    g.clip();
    drawSig(g, id, i * 100 + 50, r * 104 + 98, Math.round(((i + 0.5) / N) * S.dur), 1);
    g.restore();
  }
});
window.ok = 1;
