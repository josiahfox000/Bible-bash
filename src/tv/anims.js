// Every pose and animation. Each entry: frames(t in frames) -> [cacheKey, pose].
import { pose, keys, lerpPose } from './rig.js';
import { specialFrame } from './specials.js';
const P = pose;
const IDLE = [P({}), P({ y: 0.6, lean: 10, bs: 24, fs: 52, bh: -23, fh: 29, bk: 17, fk: 27 })];
const TIRED = [
  P({ lean: 30, head: 18, bs: 4, be: 18, fs: 18, fe: 30, bh: -16, fh: 34, bk: 26, fk: 44, mouth: 1 }),
  P({ lean: 37, head: 26, bs: 0, be: 12, fs: 12, fe: 22, bh: -18, fh: 38, bk: 30, fk: 50, mouth: 2, chest: 1.12 }),
];
const RUN = [
  [-38, 12, 46, 30],
  [-26, 40, 30, 14],
  [-4, 70, 6, 8],
  [22, 74, -18, 8],
  [46, 30, -38, 12],
  [30, 14, -26, 40],
  [6, 8, -4, 70],
  [-18, 8, 22, 74],
].map(([bh, bk, fh, fk], i) => {
  const a = Math.cos((i / 8) * Math.PI * 2);
  return P({
    lean: 20,
    bh,
    bk,
    fh,
    fk,
    bs: a * 50,
    be: 92,
    fs: -a * 50 + 6,
    fe: 92,
    y: -Math.abs(Math.sin((i / 8) * Math.PI * 2)) * 2,
  });
});
const JUMP = P({ lean: 10, bh: -14, bk: 60, fh: 62, fk: 88, bs: -40, be: 60, fs: 130, fe: 40 });
const FALL = P({ lean: 4, bh: -30, bk: 30, fh: 40, fk: 50, bs: -100, be: 40, fs: 118, fe: 30, mouth: 1 });
const PUNCH_F = [
  P({ lean: 2, fs: -40, fe: 120, bs: 40, be: 100, bh: -26, fh: 24 }),
  P({ lean: 24, fs: 88, fe: 2, bs: -20, be: 110, bh: -42, bk: 6, fh: 40, fk: 34, mouth: 1 }),
  P({ lean: 16, fs: 70, fe: 40, bs: 0, be: 105, bh: -32, fh: 34, fk: 30 }),
];
const PUNCH_B = [
  P({ lean: 2, bs: -50, be: 120, fs: 40, fe: 100, bh: -26, fh: 24 }),
  P({ lean: 28, bs: 84, be: 4, fs: -24, fe: 118, bh: -44, bk: 6, fh: 42, fk: 36, mouth: 1, sh: 0.7 }),
  P({ lean: 16, bs: 66, be: 44, fs: 10, fe: 105, bh: -32, fh: 34, fk: 30 }),
];
const SWING = [
  P({ lean: -8, fs: 190, fe: 24, bs: 120, be: 40, bh: -20, fh: 20, mouth: 1 }),
  P({ lean: 14, fs: 128, fe: 8, bs: 60, be: 60, bh: -34, fh: 38, fk: 30, mouth: 1 }),
  P({ lean: 28, fs: 66, fe: 6, bs: 20, be: 80, bh: -44, bk: 8, fh: 44, fk: 40, mouth: 1 }),
  P({ lean: 26, fs: 26, fe: 12, bs: 0, be: 80, bh: -40, fh: 40, fk: 36 }),
];
const THRUST = [
  P({ lean: 0, fs: -30, fe: 118, bs: 20, be: 90 }),
  P({ lean: 26, fs: 86, fe: 4, bs: 40, be: 60, bh: -46, bk: 4, fh: 44, fk: 40, mouth: 1 }),
  P({ lean: 14, fs: 50, fe: 44, bs: 20, be: 80, bh: -32, fh: 32, fk: 28 }),
];
const BOW = [
  P({ lean: 2, fs: 84, fe: 6, bs: 74, be: 20 }),
  P({ lean: -4, fs: 88, fe: 2, bs: -58, be: 128, mouth: 0 }),
  P({ lean: -2, fs: 88, fe: 2, bs: -80, be: 60 }),
];
const SLAM = [
  P({ lean: -14, fs: 178, fe: 10, bs: 172, be: 14, bh: -12, fh: 14, mouth: 1, y: -3 }),
  P({ lean: 36, fs: 40, fe: 10, bs: 34, be: 16, bh: -30, bk: 40, fh: 60, fk: 74, mouth: 1 }),
];
const BLOW = [
  P({ lean: -10, fs: 70, fe: 90, bs: 30, be: 100, chest: 1.15 }),
  P({ lean: -4, fs: 104, fe: 46, bs: 60, be: 96, bh: -30, fh: 32, fk: 24, mouth: 1, chest: 1.05 }),
];
const HURT = [
  P({ lean: -28, head: -24, fs: 60, fe: 30, bs: 40, be: 20, bh: 12, bk: 20, fh: 44, fk: 26, mouth: 1, eyes: 0 }),
  P({ lean: -40, head: -30, rot: -20, fs: 100, fe: 20, bs: 80, be: 20, bh: 20, bk: 30, fh: 60, fk: 40, mouth: 2, eyes: 0 }),
];
const RIDE = P({ lean: 26, fs: 74, fe: 20, bs: 60, be: 24, bh: -20, bk: 20, fh: 30, fk: 40, mouth: 1 });
const DIE = [
  [0, HURT[0]],
  [0.25, P({ lean: -10, head: -36, bs: 150, be: 30, fs: 150, fe: 30, mouth: 2, eyes: 2, bh: -14, fh: 14 })],
  [0.5, P({ lean: 14, head: 30, bh: -8, bk: 110, fh: 30, fk: 118, bs: 10, be: 10, fs: 12, fe: 10, eyes: 0, mouth: 1 })],
  [0.75, P({ lean: 10, rot: 60, head: 20, bh: -8, bk: 60, fh: 10, fk: 60, bs: 60, be: 10, fs: 90, fe: 10, eyes: 0, y: 6 })],
  [1, P({ lean: 0, rot: 88, head: 6, bh: -4, bk: 6, fh: 6, fk: 10, bs: 150, be: 10, fs: 160, fe: 10, eyes: 0, mouth: 1, y: 17 })],
];
const DESCEND = [
  P({ lean: 0, head: -12, bs: -74, be: -14, fs: 74, fe: 14, bh: -6, bk: 14, fh: 6, fk: 26, eyes: 0 }),
  P({ lean: 0, head: -14, bs: -82, be: -16, fs: 82, fe: 16, bh: -8, bk: 18, fh: 8, fk: 32, eyes: 0 }),
];

const pick = (name, arr, i) => [name + i, arr[i]];
// f: fighter view {act, t (frames in act), dur, tired, vy, moving, clock}
export function frameFor(f) {
  const t = f.t;
  const seq = (n, A, cuts) => {
    let i = 0;
    while (i < cuts.length && t >= cuts[i]) i++;
    return pick(n, A, Math.min(i, A.length - 1));
  };
  switch (f.act) {
    case 'punchF':
      return seq('pf', PUNCH_F, [3, 9]);
    case 'punchB':
      return seq('pb', PUNCH_B, [3, 9]);
    case 'swing':
      return seq('sw', SWING, [f.wind, f.wind + 2, f.wind + 6]);
    case 'thrust':
      return seq('th', THRUST, [4, 11]);
    case 'bow':
      return seq('bw', BOW, [3, 9]);
    case 'slam':
      return seq('sl', SLAM, [f.wind]);
    case 'blow':
      return seq('bl', BLOW, [f.wind]);
    case 'special':
      return specialFrame(f.id, t);
    case 'ride':
      return ['ride', RIDE];
    case 'hurt':
      return f.air ? pick('hu', HURT, 1) : pick('hu', HURT, 0);
    case 'die': {
      const i = Math.min(12, Math.floor(t / 4));
      return ['di' + i, () => keys(DIE, i / 12)];
    }
    case 'descend':
      return pick('de', DESCEND, (f.clock >> 4) & 1);
    case 'jump':
      if (f.flip > 0) {
        const i = Math.floor((1 - f.flip) * 8);
        return ['fl' + i, () => P({ ...JUMP, fh: 90, fk: 120, bh: 60, bk: 120, fs: 60, bs: 50, lean: 30, rot: i * 45 })];
      }
      return ['ju', JUMP];
    case 'fall':
      return ['fa', FALL];
    case 'run':
      return pick('ru', RUN, (f.clock >> 2) & 7);
    default: {
      const T = f.tired ? TIRED : IDLE;
      const n = f.tired ? 36 : 28;
      const u = Math.round((0.5 - 0.5 * Math.cos(((f.clock % n) / n) * 6.283)) * 3);
      return [(f.tired ? 'ti' : 'id') + u, () => lerpPose(T[0], T[1], u / 3)];
    }
  }
}
// every pose a fighter can take in a match, as [cacheKey, pose], so they can be drawn ahead of time
export function fightFrames() {
  const m = new Map();
  const add = (f) => {
    const [k, p] = frameFor({ clock: 0, wind: 16, ...f });
    if (!m.has(k)) m.set(k, p);
  };
  for (const clock of Array(36).keys())
    for (const act of ['idle', 'run', 'descend']) for (const tired of [0, 1]) add({ act, clock, tired });
  for (const act of ['punchF', 'punchB', 'swing', 'thrust', 'bow', 'slam', 'blow', 'ride', 'hurt', 'jump', 'fall', 'die'])
    for (const air of [false, true]) for (let t = 0; t < 52; t++) add({ act, t, air });
  for (let i = 0; i < 22; i++) add({ act: 'jump', t: 0, flip: 1 - i / 22 });
  return [...m];
}
export const FLEX = {
  dbl: P({ lean: -4, bs: -96, be: -118, fs: 96, fe: 118, bh: -20, fh: 20, bulk: 1.14, chest: 1.12, mouth: 1 }),
  most: P({ lean: 26, head: -10, bs: -40, be: 118, fs: 34, fe: 74, bh: -22, fh: 26, bulk: 1.16, chest: 1.1, mouth: 1 }),
  side: P({ lean: -8, bs: 20, be: 90, fs: 30, fe: 104, bh: -10, bk: 6, fh: 34, fk: 44, chest: 1.22, bulk: 1.06 }),
  up: P({ lean: -4, bs: -160, be: -10, fs: 165, fe: 10, bh: -18, fh: 18, mouth: 1 }),
  stand: P({ lean: 0, bs: -12, be: 14, fs: 14, fe: 16, bh: -10, bk: 4, fh: 12, fk: 6 }),
};
export { IDLE, JUMP, RUN, FALL };
