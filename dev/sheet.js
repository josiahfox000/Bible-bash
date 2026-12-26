import { sprite, SW, SH } from '../src/tv/rig.js';
import { frameFor, FLEX } from '../src/tv/anims.js';
import { IDS } from '../src/core/roster.js';
const c = document.getElementById('c');
const acts = [
  ['idle', 0],
  ['idle', 14],
  ['tired', 18],
  ['run', 4],
  ['run', 12],
  ['jump', 0],
  ['punchF', 5],
  ['punchB', 5],
  ['swing', 1],
  ['swing', 13],
  ['thrust', 6],
  ['hurt', 0],
  ['die', 48],
  ['dbl'],
  ['most'],
];
c.width = acts.length * 66;
c.height = 12 * 66;
const g = c.getContext('2d');
IDS.forEach((id, r) =>
  acts.forEach(([a, t], k) => {
    const [key, p] = FLEX[a] ? [a, FLEX[a]] : frameFor({ act: a, t, clock: t, tired: a === 'tired', wind: 8, flip: 0 });
    g.drawImage(sprite(id, key, p).c, k * 66 - 23, r * 66 - 26);
  }),
);
window.ok = 1;
