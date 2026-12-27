// How the twelve specials look: poses for the caster, everything the moves throw around, and the name splash.
import { pose, keys, sprite } from './rig.js';
import { R, art, big, disc, hash, line, outlined, rot, text } from './gfx.js';
import { byId } from '../core/roster.js';
import { BILL, EAGLE, FIG, FLOOD, STORM, WHIRL, ZEAL, whirlW } from '../core/specials.js';
const P = pose,
  W = 640,
  H = 360;
const UP = P({ lean: -6, head: -16, bs: 168, be: 8, fs: 176, fe: 4, bh: -20, fh: 20, mouth: 1 });
const COIL = P({ lean: 30, head: 14, bs: -40, be: 60, fs: -20, fe: 70, bh: -24, bk: 40, fh: 40, fk: 60 });
const OUT = P({ lean: 4, bs: -88, be: -6, fs: 88, fe: 6, bh: -30, fh: 30, mouth: 2, eyes: 2 });
const GLARE = P({ lean: 12, head: 4, fs: 120, fe: 112, bs: -40, be: 70, bh: -26, fh: 28, mouth: 2, eyes: 2 });
const POSES = {
  peter: [
    [0, COIL],
    [9, P({ lean: 24, bs: 30, be: 10, fs: 36, fe: 8, bh: -26, bk: 40, fh: 44, fk: 60, mouth: 1 })],
    [18, P({ lean: -4, head: -10, bs: 100, be: 10, fs: 104, fe: 6, bh: -18, fh: 20, mouth: 1, eyes: 2 })],
    [27, P({ lean: -8, head: -18, bs: 160, be: 6, fs: 166, fe: 4, bh: -18, fh: 20, mouth: 2, eyes: 2 })],
    [40, P({ lean: -6, head: -14, bs: 156, be: 8, fs: 162, fe: 6, bh: -18, fh: 20, mouth: 2, eyes: 2 })],
  ],
  andrew: [
    [0, P({ lean: -14, bs: -70, be: 20, fs: -110, fe: 30, bh: -16, fh: 34 })],
    [12, P({ lean: -20, bs: -90, be: 20, fs: -140, fe: 20, bh: -16, fh: 40, mouth: 1 })],
    [18, P({ lean: 26, bs: 70, be: 4, fs: 92, fe: 2, bh: -40, fh: 44, fk: 30, mouth: 2 })],
    [38, P({ lean: 22, bs: 76, be: 4, fs: 90, fe: 2, bh: -40, fh: 44, fk: 30, mouth: 1 })],
    [50, P({ lean: -24, bs: 20, be: 100, fs: 40, fe: 104, bh: -10, bk: 30, fh: 50, fk: 20, mouth: 1 })],
    [62, P({ lean: -26, bs: 160, be: 10, fs: 170, fe: 6, bh: -16, fh: 40, mouth: 2 })],
    [70, P({ lean: 20, bs: 60, be: 10, fs: 70, fe: 6, bh: -36, fh: 40, fk: 30, mouth: 1 })],
  ],
  james: [
    [0, COIL],
    [10, P({ lean: -10, fs: 178, fe: 0, bs: -40, be: -30, bh: -26, fh: 26, mouth: 2, eyes: 2 })],
    [36, P({ lean: -12, fs: 182, fe: 0, bs: -50, be: -30, bh: -28, fh: 28, mouth: 2, eyes: 2 })],
    [44, P({ lean: 14, fs: 96, fe: 0, bs: -40, be: -20, bh: -34, fh: 34, mouth: 2, eyes: 2 })],
    [60, P({ lean: 10, fs: 92, fe: 4, bs: -30, be: -20, bh: -30, fh: 30, mouth: 1 })],
  ],
  john: [
    [0, P({ lean: 4, fs: 120, fe: 120, bs: 10, be: 60, mouth: 0 })],
    [10, P({ lean: -4, fs: 124, fe: 124, bs: 100, be: 130, mouth: 2, head: -10 })],
    [26, P({ lean: -4, fs: 124, fe: 124, bs: 100, be: 130, mouth: 2, head: -10 })],
    [32, P({ lean: 18, fs: 92, fe: 0, bs: -60, be: -10, bh: -36, fh: 36, mouth: 1 })],
    [50, P({ lean: 18, fs: 96, fe: 0, bs: -60, be: -10, bh: -36, fh: 36, mouth: 1 })],
  ],
  philip: Array.from({ length: 22 }, (_, i) => [
    i * 4,
    P({
      lean: i & 1 ? 14 : 4,
      fs: i & 1 ? 92 : 20,
      fe: i & 1 ? 0 : 100,
      bs: i & 1 ? 20 : 92,
      be: i & 1 ? 100 : 0,
      bh: -34,
      fh: 36,
      fk: 24,
      mouth: 2,
      eyes: 2,
    }),
  ]),
  bart: [
    [0, UP],
    [14, { ...UP, y: -5 }],
    [20, P({ lean: 46, head: -20, bs: 20, be: 4, fs: 26, fe: 4, bh: -20, bk: 70, fh: 70, fk: 100, y: 5, mouth: 2 })],
    [44, P({ lean: 44, head: -24, bs: 18, be: 4, fs: 24, fe: 4, bh: -20, bk: 70, fh: 70, fk: 100, y: 5, mouth: 1 })],
    [54, P({ lean: 14 })],
  ],
  matthew: [
    [0, P({ lean: 6, fs: 80, fe: 100, bs: 60, be: 80, head: 20 })],
    [16, P({ lean: -14, fs: 186, fe: 6, bs: 74, be: 60, head: 10, mouth: 1 })],
    [24, P({ lean: 26, fs: 60, fe: 6, bs: 70, be: 60, head: 20, mouth: 2, eyes: 2 })],
    [36, P({ lean: 20, fs: 60, fe: 6, bs: 70, be: 60, head: 16, mouth: 1 })],
    [46, P({ lean: -10, fs: 130, fe: 30, bs: -130, be: -30, bh: -22, fh: 22, mouth: 2 })],
    [64, P({ lean: -10, fs: 126, fe: 34, bs: -126, be: -34, bh: -22, fh: 22, mouth: 2 })],
  ],
  thomas: [
    [0, P({ lean: 0, fs: 60, fe: 118, bs: 60, be: 110, eyes: 0 })],
    [12, P({ lean: -4, fs: 64, fe: 118, bs: 60, be: 110, eyes: 0, head: -8 })],
    [16, P({ lean: -2, fs: 70, fe: 60, bs: -70, be: -60, sh: 1, mouth: 1, head: 8 })],
    [42, P({ lean: -2, fs: 66, fe: 64, bs: -66, be: -64, mouth: 1, head: -8 })],
  ],
  less: [
    [0, P({ lean: 10, fs: 120, fe: 110, bs: 110, be: 120, mouth: 0 })],
    [12, P({ lean: -6, fs: 118, fe: 120, bs: 112, be: 126, mouth: 2, head: -8 })],
    [18, OUT],
    [44, OUT],
  ],
  simon: [
    [0, P({ lean: 40, head: -30, bs: 30, be: 6, fs: 34, fe: 6, bh: -50, bk: 60, fh: 60, fk: 90, y: 4 })],
    [16, P({ lean: 46, head: -36, bs: 28, be: 6, fs: 32, fe: 6, bh: -60, bk: 50, fh: 66, fk: 96, y: 5, mouth: 1 })],
    [19, P({ lean: 62, head: -44, bs: -60, be: -10, fs: 92, fe: 0, bh: -70, bk: 10, fh: 30, fk: 70, mouth: 2, eyes: 2 })],
    [400, P({ lean: 62, head: -44, bs: -60, be: -10, fs: 92, fe: 0, bh: -70, bk: 10, fh: 30, fk: 70, mouth: 2, eyes: 2 })],
  ],
  judas: [
    [0, P({ lean: 10, head: 14, fs: 60, fe: 60, bs: 30, be: 60 })],
    [12, P({ lean: 16, head: 0, fs: 110, fe: 112, bs: -20, be: -40, eyes: 0, mouth: 1 })],
    [20, P({ lean: 24, head: 6, fs: 84, fe: 6, bs: -40, be: -30, bh: -30, bk: 50, fh: 26, eyes: 0, mouth: 1 })],
    [40, P({ lean: 20, head: 6, fs: 82, fe: 10, bs: -40, be: -30, bh: -30, bk: 40, fh: 26, eyes: 0 })],
  ],
};
export function specialFrame(id, t) {
  if (id === 'thad') {
    // arms out, turning on the spot: front, side, back, side
    if (t > 108) return ['spz', OUT];
    const q = t < 12 ? 4 : (t >> 1) & 3;
    return [
      'sp' + q,
      () =>
        [
          OUT,
          P({ lean: 0, bs: 12, be: 6, fs: 16, fe: 6, bh: -6, fh: 6, mouth: 1 }),
          P({ ...OUT, bs: 88, be: 6, fs: -88, fe: -6 }),
          P({ lean: 0, bs: -12, be: -6, fs: -6, fe: 0, bh: 6, fh: -6 }),
          COIL,
        ][q],
    ];
  }
  const list = POSES[id] || POSES.peter,
    q = Math.min(Math.floor(t / 3) * 3, list.at(-1)[0] > 100 ? 21 : list.at(-1)[0]);
  return ['sp' + q, () => keys(list, q)];
}
export const specialFrames = (id) => {
  const m = new Map();
  for (let t = 0; t < 120; t++) m.set(...specialFrame(id, t));
  return [...m];
};
// ---------- sprites
const M = {},
  m = (k, f) => (M[k] ||= f());
const eagle = (up) =>
  m('eagle' + up, () =>
    outlined(120, 84, (g) => {
      // long feathers fanned out from the shoulder, raised or swept down
      const wing = (x, lean, c1, c2, c3) => {
        for (let i = 0; i < 11; i++) {
          const u = i / 10,
            a = up ? -1.25 - u * 1.25 + lean : 1.05 + u * 1.3 + lean,
            len = (up ? 40 : 34) - Math.abs(u - 0.35) * 20;
          const tx = x + Math.cos(a) * len,
            ty = 42 + Math.sin(a) * len * 0.72; // swept wide, not tall: it has to match its damage box
          line(g, c1, x - u * 14, 42, tx, ty, 5);
          line(g, i & 1 ? c2 : c3, x - u * 14, 42, x + (tx - x) * 0.72, 42 + (ty - 42) * 0.72, 3);
        }
      };
      wing(70, 0.35, '#2e1a0a', '#4a2c12', '#5a3818');
      disc(g, '#5a3818', 58, 46, 26, 10);
      disc(g, '#8a5c2c', 60, 43, 22, 6);
      for (let i = 0; i < 6; i++) line(g, i & 1 ? '#fff' : '#d8d0c0', 34, 46, 14, 42 + i * 3, 3);
      wing(64, 0, '#4a2c12', '#8a5c2c', '#b98a48');
      disc(g, '#e8e0d0', 86, 40, 11, 9);
      disc(g, '#fff', 87, 38, 9, 6);
      R(g, '#ffb02a', 95, 39, 9, 4);
      R(g, '#dd7a10', 98, 43, 5, 4);
      R(g, '#12080f', 89, 37, 3, 3);
      R(g, '#4a2c12', 86, 34, 7, 2);
      for (const x of [58, 68]) {
        line(g, '#ffb02a', x, 54, x + 6, 64, 2);
        line(g, '#ffb02a', x + 6, 64, x + 11, 62, 2);
        line(g, '#ffb02a', x + 6, 64, x + 9, 67, 2);
      }
    }),
  );
const grub = (i) =>
  m('grub' + (i & 1), () =>
    i & 1
      ? outlined(18, 10, (g) => {
          disc(g, '#3a7fa8', 9, 5, 7, 3.5);
          disc(g, '#9fe0f0', 9, 6, 6, 2);
          for (let k = 0; k < 4; k++) R(g, '#3a7fa8', 2 - k * 0.5, 5 - k, 1, k * 2 + 1);
          R(g, '#fff', 12, 3, 2, 2);
          R(g, '#000', 13, 3, 1, 1);
        })
      : outlined(16, 11, (g) => {
          disc(g, '#b4702a', 8, 6, 7, 4);
          disc(g, '#e6a552', 7, 5, 5, 3);
          for (let k = 0; k < 3; k++) R(g, '#ffe0a0', 4 + k * 3, 3, 1, 3);
        }),
  );
const fig = () =>
  m('fig', () =>
    outlined(58, 92, (g) => {
      for (let i = 0; i < 60; i++) {
        const w = 9 - i * 0.09;
        R(g, '#4a2a12', 29 - w / 2 + Math.sin(i * 0.16) * 3, 90 - i, w, 1);
        R(g, '#9a6a34', 29 - w / 2 + Math.sin(i * 0.16) * 3 + 1, 90 - i, w / 3, 1);
      }
      line(g, '#4a2a12', 30, 52, 48, 34, 3);
      line(g, '#4a2a12', 28, 58, 10, 42, 3);
      for (const [x, y, r] of [
        [29, 18, 16],
        [12, 34, 11],
        [47, 28, 11],
        [29, 36, 12],
      ]) {
        disc(g, '#1d5a26', x, y, r, r * 0.85);
        disc(g, '#3fa03c', x - 2, y - 2, r * 0.75, r * 0.6);
        disc(g, '#96e06a', x - 4, y - 5, r * 0.35, r * 0.25);
      }
      for (const [x, y] of [
        [20, 26],
        [38, 24],
        [10, 40],
        [48, 36],
        [30, 44],
      ]) {
        disc(g, '#5a1f6a', x, y, 3, 3.6);
        R(g, '#c07ad0', x - 1, y - 2, 1, 2);
      }
    }),
  );
// the same tree a moment later: no leaves, no fruit, no harm
const bare = () =>
  m('bare', () =>
    art(58, 92, (g) => {
      for (let i = 0; i < 60; i++) R(g, '#6a6470', 27 + i * 0.03 + Math.sin(i * 0.16) * 3, 90 - i, 5 - i * 0.05, 1);
      line(g, '#6a6470', 30, 52, 48, 32, 2);
      line(g, '#6a6470', 28, 58, 10, 40, 2);
      line(g, '#6a6470', 29, 34, 22, 16, 2);
      line(g, '#6a6470', 29, 34, 38, 18, 1);
    }),
  );
const lips = (open) =>
  m('lips' + open, () =>
    outlined(34, 24, (g) => {
      disc(g, '#b0102c', 11, 9, 8, 5);
      disc(g, '#b0102c', 23, 9, 8, 5);
      disc(g, '#e0284a', 17, 15, 13, 6);
      disc(g, '#e0284a', 11, 8, 6, 3);
      disc(g, '#e0284a', 23, 8, 6, 3);
      R(g, '#5a0818', 5, 11, 24, open ? 4 : 1);
      if (open) R(g, '#fff', 9, 11, 16, 2);
      R(g, '#ffb0c4', 8, 6, 5, 1);
      R(g, '#ffb0c4', 11, 17, 7, 1);
    }),
  );
const mark = (c) =>
  m('q' + c, () =>
    art(30, 38, (g) => big(g, '?', 15, 3, 4, c ? ['#fff', '#d0d8ff', '#8a96e8'] : ['#fff', '#fff'], 0.5, '#1a1440', 0)),
  );
const coin = (g, x, y, i) => {
  const w = [7, 5, 2, 5][i & 3];
  R(g, '#7a4a08', x - w / 2 - 1, y - 4, w + 2, 8);
  R(g, '#ffcf45', x - w / 2, y - 3, w, 6);
  R(g, '#fff', x - w / 2, y - 3, 1, 4);
};
export function* specialSprites() {
  for (const f of [fig, bare, () => eagle(0), () => eagle(1), () => grub(0), () => grub(1), () => lips(0), () => lips(1)])
    yield f();
}
// a tax stamp: y is the top of the red part, r half its width
const stamp = (g, x, y, r) => {
  R(g, '#12080f', x - r, y - 1, r * 2, 13);
  R(g, '#c02030', x - r + 1, y, r * 2 - 2, 11);
  text(g, 'TAX', x, y + 2, '#fff', 0.5, null);
  R(g, '#12080f', x - 4, y - 14, 8, 13);
  R(g, '#6a4420', x - 3, y - 13, 6, 13);
};
// ---------- things in the world
const flip = (g, c, x, y, d, ox, oy) => {
  g.save();
  g.translate(Math.round(x), Math.round(y));
  if (d < 0) g.scale(-1, 1);
  g.drawImage(c, -ox, -oy);
  g.restore();
};
const DRAW = {
  flood(g, e, c) {
    const top = (x) => e.y + Math.sin(x * 0.045 + c * 0.09) * 2.4 + Math.sin(x * 0.11 - c * 0.06) * 1.4;
    g.save();
    g.beginPath();
    g.rect(0, 34, W, H);
    g.clip();
    g.globalAlpha = 0.5;
    R(g, '#0f4f9c', 0, e.y + 4, W, H);
    g.globalAlpha = 0.28;
    R(g, '#062a66', 0, Math.max(e.y + 4, 210), W, H);
    // light coming down through it
    g.globalAlpha = 0.09;
    g.fillStyle = '#d8f8ff';
    for (let i = 0; i < 7; i++) {
      const x = i * 104 + Math.sin(c * 0.015 + i) * 22;
      g.beginPath();
      g.moveTo(x, e.y + 5);
      g.lineTo(x + 26, e.y + 5);
      g.lineTo(x - 34, H);
      g.lineTo(x - 96, H);
      g.fill();
    }
    g.globalAlpha = 0.7;
    for (let i = 0; i < 34; i++) {
      const y = H - ((c * (0.7 + hash(i)) + hash(i + 5) * 400) % 400);
      if (y > e.y + 8) R(g, '#bfeaff', hash(i + 11) * W + Math.sin(c * 0.08 + i) * 4, y, 1 + (i % 3), 1 + (i % 3));
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 6; i++) {
      // passing fish
      const d = i & 1 ? 1 : -1,
        x = ((hash(i) * 760 + c * (1 + hash(i + 2))) % 760) - 60,
        y = 130 + hash(i + 8) * 190;
      if (y > e.y + 16) flip(g, grub(1), d > 0 ? x : W - x, y + Math.sin(c * 0.07 + i) * 5, d, 9, 5);
    }
    for (let x = 0; x < W; x += 2) {
      const y = top(x);
      R(g, '#2f7fd8', x, y, 2, 7);
      R(g, '#8fdcff', x, y, 2, 3);
      R(g, '#fff', x, y - 1, 2, hash((x >> 3) + (c >> 4)) > 0.55 ? 2 : 1);
    }
    // breath left: bubbles beside the head that pop one by one, then blink red while it hurts
    for (const [o, a] of e.air) {
      if (!a.under || o.st !== 'play') continue;
      const x = Math.round(o.x) + 13,
        full = Math.ceil((a.left / FLOOD.air) * 4);
      for (let i = 0; i < 4; i++) {
        const y = Math.round(o.y) - 18 - i * 7,
          red = a.left <= 0 && (c >> 3) & 1;
        R(g, '#12080f', x - 1, y - 1, 7, 7);
        R(g, i < full ? '#bfeaff' : red ? '#ff3a2a' : '#1f4a80', x, y, 5, 5);
        if (i < full) R(g, '#fff', x + 1, y + 1, 2, 2);
      }
    }
    // ripples spreading from his feet
    const f = e.by;
    if (f.st === 'play' && Math.abs(f.y - e.y) < 3)
      for (let k = 0; k < 3; k++) {
        const r = 6 + ((c * 0.7 + k * 9) % 27);
        R(g, '#fff', f.x - r - 4, e.y + 2 + k, 7, 1);
        R(g, '#fff', f.x + r - 3, e.y + 2 + k, 7, 1);
      }
    g.restore();
  },
  net(g, e, c) {
    const f = e.by,
      x0 = f.x + e.d * 14,
      y0 = f.y - 28,
      n = 9;
    const at = (u, v) => [
      x0 + e.d * e.r * u,
      y0 + (v - 0.45) * (14 + 78 * u) + Math.sin(u * 5 + v * 4 + c * 0.25) * 3 * u + 10 * u,
    ];
    for (let i = 0; i <= n; i++)
      for (let k = 0; k <= 6; k++) {
        const [ax, ay] = at(i / n, k / 6);
        if (i < n) {
          const [bx, by] = at((i + 1) / n, k / 6);
          line(g, '#12080f', ax, ay + 1, bx, by + 1, 1);
          line(g, k % 6 ? '#e8d8a8' : '#fff2c8', ax, ay, bx, by, 1);
        }
        if (k < 6) {
          const [bx, by] = at(i / n, (k + 1) / 6);
          line(g, i === n ? '#fff2c8' : '#c8b480', ax, ay, bx, by, i === n ? 2 : 1);
        }
        if (i === n) disc(g, '#7a8094', ax, ay, 2);
      }
  },
  storm(g, e, c) {
    const u = Math.min(1, e.t / 14);
    g.save();
    g.globalAlpha = 0.35 * u;
    R(g, '#0a0820', 0, 0, W, H);
    g.globalAlpha = u;
    for (let i = 0; i < 26; i++) {
      const x = (i * 27 + c * 0.7 + hash(i) * 20) % 690;
      disc(g, i & 1 ? '#2a2640' : '#3a3554', x - 20, 36 + hash(i + 7) * 12, 28, 13);
    }
    for (let i = 0; i < 18; i++) disc(g, '#5a5478', ((i * 41 + c * 0.7) % 690) - 20, 33 + hash(i + 3) * 8, 15, 5);
    g.restore();
    // where each bolt will land: a shaft of light exactly as wide as the bolt's reach, closing in until it strikes
    for (const m of e.marks) {
      const w = STORM.r,
        v = m.t / STORM.warn,
        x = Math.round(m.x),
        hot = m.t >= STORM.warn;
      g.save();
      g.globalAlpha = hot ? Math.max(0, 0.75 - (m.t - STORM.warn) * 0.08) : 0.12 + 0.16 * v;
      R(g, hot ? '#fff' : '#ffe14a', x - w, 40, w * 2, m.y - 40);
      g.globalAlpha = hot ? 0 : 0.5 + 0.5 * v;
      R(g, '#ffe14a', x - w, 40, 1, m.y - 40);
      R(g, '#ffe14a', x + w - 1, 40, 1, m.y - 40);
      R(g, (m.t >> 2) & 1 ? '#fff' : '#ffe14a', x - w, m.y - 2, w * 2, 3);
      R(g, '#fff', x - w * v, m.y - 5, w * 2 * v, 2);
      g.restore();
    }
  },
  eagle(g, e, c) {
    if (e.wait > 0) {
      // the lane it is about to fly down: anyone above it is safe
      const y0 = e.y + EAGLE.wings[2],
        h = EAGLE.wings[3] - EAGLE.wings[2];
      g.save();
      g.globalAlpha = 0.16 + 0.1 * ((c >> 2) & 1);
      R(g, '#fff', 0, y0, W, h);
      g.globalAlpha = 0.8;
      R(g, '#ff7ab8', 0, y0, W, 1);
      R(g, '#ff7ab8', 0, y0 + h, W, 1);
      g.globalAlpha = 1;
      for (let i = 0; i < 3; i++) {
        const x = (e.d > 0 ? 14 : W - 14) + e.d * (i * 16 + ((c >> 1) % 8));
        for (const [col, o] of [
          ['#12080f', 2],
          ['#ffe14a', 0],
        ])
          for (let k = -9; k <= 9; k++) R(g, col, x - e.d * Math.abs(k) - 3 - o / 2, e.y - 3 + k - o / 2, 6 + o, 1 + o);
      }
      g.restore();
      return;
    }
    const y = e.y + Math.sin(c * 0.3);
    for (let i = 0; i < 6; i++) R(g, '#fff', e.x - e.d * (50 + hash(i + c) * 60), y - 20 + i * 7, 24, 1);
    flip(g, eagle((c >> 2) & 1), e.x, y, e.d, 62, 46);
  },
  food(g, e) {
    const s = grub(e.i);
    rot(g, s, 'grub' + (e.i & 1), s.width / 2, s.height / 2, e.x, e.y, e.t * 0.35, e.vx < 0);
  },
  tree(g, e, c) {
    const x = Math.round(e.x),
      y = Math.round(e.y);
    if (e.wait > 0) {
      // a shoot in a crack: this is where one is coming
      const h = 6 + (e.wait < 8 ? 8 - e.wait : 0),
        w = c & 2 ? 1 : 0;
      R(g, '#2a1408', x - 13, y - 1, 26, 3);
      R(g, '#96e06a', x - 9, y - 1, 18, 1);
      R(g, '#12080f', x - 2 + w, y - h - 1, 4, h + 1);
      R(g, '#96e06a', x - 1 + w, y - h, 2, h);
      R(g, '#3fa03c', x - 5 + w, y - h, 4, 2);
      R(g, '#3fa03c', x + 1 + w, y - h - 2, 4, 2);
      return;
    }
    const live = e.t <= FIG.live,
      s = live ? fig() : bare(),
      w = Math.round(s.width * e.z),
      h = Math.round(s.height * FIG.tall(e.t) * e.z);
    g.save();
    if (!live) g.globalAlpha = Math.max(0, 0.6 * (1 - (e.t - FIG.live) / (FIG.gone - FIG.live)));
    if (h > 0) g.drawImage(s, 0, 0, s.width, s.height, Math.round(e.x - w / 2), y - h + 2, w, h);
    g.restore();
  },
  doubt(g, e, c) {
    for (let i = 0; i < 3; i++)
      for (let k = 3; k >= 0; k--) {
        const a = e.a + i * 2.094 - k * 0.14,
          x = e.x + Math.cos(a) * e.r,
          y = e.y + Math.sin(a) * e.r * 0.62;
        g.save();
        g.globalAlpha = k ? 0.3 - k * 0.07 : 1;
        g.drawImage(mark((c >> 3) & 1), Math.round(x - 15), Math.round(y - 19));
        g.restore();
      }
  },
  // the same stamp Matthew holds, over (and then on) everyone who owes; it shakes just before it drops
  bill(g, e, c) {
    const drop = e.at && e.t >= e.at + BILL.hang,
      x = e.x + (e.at && !drop ? (c & 2) - 1 : 0);
    if (drop) for (const d of [-11, 0, 11]) R(g, '#fff', x + d, e.y - 44, 1, 16);
    stamp(g, x, e.y - 12, BILL.r);
  },
  mini(g, e, c) {
    const f = sprite('less', 'mi' + ((c >> 1) & 3), () => {
      const k = (c >> 1) & 3,
        a = [-40, 0, 40, 0][k];
      return P({
        lean: 50,
        head: -30,
        bh: a,
        bk: 40,
        fh: -a,
        fk: 40,
        bs: -100,
        be: -10,
        fs: -90,
        fe: -10,
        mouth: 2,
        eyes: 2,
        y: k & 1 ? -2 : 0,
      });
    });
    if (e.t > 180 && e.t & 2) return;
    g.save();
    g.translate(Math.round(e.x), Math.round(e.y));
    g.scale(e.d < 0 ? -0.5 : 0.5, 0.5);
    g.drawImage(f.c, -f.box.ox, -f.box.oy);
    g.restore();
  },
  kiss(g, e, c) {
    const s = lips((c >> 3) & 1),
      z = 1 + 0.12 * Math.sin(c * 0.3);
    g.save();
    g.translate(Math.round(e.x), Math.round(e.y));
    g.scale(e.vx < 0 ? -z : z, z);
    g.drawImage(s, -s.width / 2, -s.height / 2);
    g.restore();
  },
};
export function drawSpecials(g, sim, c) {
  for (const e of sim.fx) DRAW[e.k](g, e, c);
  for (const f of sim.f) {
    if (f.act !== 'special' || f.st !== 'play') continue;
    if (f.id === 'thad' && f.t > 12 && f.t < 106) {
      const u = Math.min(1, (f.t - 12) / 14);
      // dust streaming in along the ground, from as far off as he can drag people
      for (let i = 0; i < 26; i++) {
        const k = 1 - ((c * 0.022 + hash(i)) % 1),
          x = f.x + (i & 1 ? 1 : -1) * (WHIRL.foot + k * (WHIRL.pull - WHIRL.foot));
        g.save();
        g.globalAlpha = 0.75 * u * (1.1 - k * 0.7);
        R(g, i % 3 ? '#d8c8a8' : '#fff', x - 4, f.y - 3 - hash(i + 40) * 34 * (1 - k * 0.6), 5 + k * 7, 2);
        g.restore();
      }
      for (let i = 0; i < 22; i++) {
        const v = i / 22,
          w = whirlW(v) * u,
          x = f.x + Math.sin(c * 0.22 + v * 5) * 7 * v,
          y = f.y - v * WHIRL.h * u,
          a = c * 0.7 + i * 1.3;
        g.save();
        g.globalAlpha = 0.62;
        R(g, i & 1 ? '#b8c8d8' : '#8fa4bc', x - w, y - 2, w * 2, 2);
        g.globalAlpha = 0.95;
        R(g, '#fff', x + Math.cos(a) * w * 0.8 - 4, y - 2, 9, 2);
        R(g, '#7a6a50', x + Math.sin(a * 1.3) * w * 1.1, y - 4, 3, 3);
        g.restore();
      }
    }
    if (f.id === 'simon' && f.t > 17) {
      for (let i = 0; i < 12; i++) {
        const w = 6 + i * 6,
          h = 40 - i * 2.6;
        if (w - 12 > Math.min(ZEAL.trail, f.run)) break; // no fire where he hasn't been: all of it burns
        g.save();
        g.globalAlpha = 0.85 - i * 0.06;
        disc(
          g,
          ['#fff6b0', '#ffd23f', '#ff8a1e', '#ff4a18'][Math.min(3, i >> 1)],
          f.x + f.face * 12 - f.face * w,
          f.y - 26 + Math.sin(c * 0.9 + i) * 3,
          9 - i * 0.3,
          h / 2.6,
        );
        g.restore();
      }
    }
    if (f.id === 'matthew' && f.t < 26) {
      // the stamp comes down
      const y = f.t < 16 ? f.y - 86 : f.y - 86 + (f.t - 16) * 8;
      stamp(g, f.x + f.face * 22, y, 13);
    }
  }
}
// drawn behind the fighters' faces is no good for money: these fly over everything
export function drawTax(g, e) {
  const n = 7;
  for (let i = 0; i < n; i++) {
    const u = Math.max(0, Math.min(1, (e.t - i * 2) / 26));
    if (u <= 0 || u >= 1) continue;
    coin(g, e.x + (e.tx - e.x) * u, e.y + (e.ty - e.y) * u - Math.sin(u * 3.14) * (34 + i * 5), (e.t >> 1) + i);
  }
}
// The splash: a band across the screen, the caster's face, the name of the move.
export const SPLASH = 46;
export function drawSplash(g, e) {
  const t = e.quick ? Math.round(e.t * 1.7) : e.t,
    col = byId[e.id].color,
    d = e.face,
    u = t < 5 ? t / 5 : t > 34 ? Math.max(0, (SPLASH - t) / 12) : 1,
    h = 92 * u,
    y = 150 - h / 2;
  if (h < 1) return;
  g.save();
  g.globalAlpha = 0.45 * u;
  R(g, '#05020a', 0, 31, W, H);
  g.restore();
  R(g, '#12080f', 0, y - 3, W, h + 6);
  R(g, '#fff', 0, y - 2, W, h + 4);
  R(g, '#1a0c24', 0, y, W, h);
  g.save();
  g.beginPath();
  g.rect(0, y, W, h);
  g.clip();
  g.globalAlpha = 0.5;
  for (let i = 0; i < 34; i++) {
    const w = 60 + hash(i) * 160,
      x = ((hash(i + 9) * 900 + t * (16 + hash(i + 4) * 20)) % 900) - 160;
    R(g, i % 3 ? col : '#fff', d > 0 ? x : W - x - w, 104 + hash(i + 20) * 92, w, 1 + (i & 1));
  }
  g.globalAlpha = 1;
  // crouchers and chargers sit up for their portrait
  const s = /peter|bart|simon/.test(e.id) ? sprite(e.id, 'spx', GLARE) : sprite(e.id, ...specialFrame(e.id, 21)),
    z = 4,
    X = (d > 0 ? 116 : W - 116) + d * (t < 8 ? -(8 - t) * 26 : (t - 8) * 0.8);
  for (const [c, o] of [
    [s.solid(col), 4],
    [s.c, 0],
  ]) {
    g.save();
    g.translate(Math.round(X - d * o), 150 + (e.id === 'less' ? 31 : 40) * z + 2);
    g.scale(d * z, z);
    g.drawImage(c, -s.box.ox, -s.box.oy);
    g.restore();
  }
  g.restore();
  if (u >= 1) {
    const k = e.name.length > 18 ? 2 : 3,
      x = d > 0 ? 410 : 230;
    big(g, e.name, x + (t < 9 ? d * (9 - t) * 40 : 0), 150 - k * 4, k, ['#fff', '#fff6b0', '#ffe14a', '#ff8a1e']);
    text(g, byId[e.id].name, x, 150 + k * 4 + 8, col, 0.5);
  }
}
