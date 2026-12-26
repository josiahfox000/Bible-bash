// Signature moves, played on character select and on the win screen. (No spoilers for Josiah in the README!)
import { pose, keys, lerpPose, beast } from './rig.js';
import { FLEX, RUN, IDLE } from './anims.js';
import { R, disc, outlined, text, line, rot, hash, circle } from './gfx.js';
const P = pose,
  m = {};
const M = (k, f) => (m[k] ||= f());
const fish = () =>
  M('fish', () =>
    outlined(46, 20, (g) => {
      disc(g, '#3a7fa8', 22, 10, 17, 7);
      disc(g, '#7fd0e8', 22, 13, 14, 4);
      disc(g, '#d6f4f0', 24, 14, 10, 2.5);
      for (let i = 0; i < 9; i++) R(g, '#3a7fa8', 6 - i * 0.5, 10 - i, 2, i * 2);
      for (let i = 0; i < 12; i++) R(g, '#225a80', 12 + (i % 6) * 3, 7 + (i > 5 ? 3 : 0), 1, 2);
      R(g, '#fff', 33, 7, 3, 3);
      R(g, '#000', 34, 8, 1, 2);
      R(g, '#1c4058', 36, 12, 3, 1);
      R(g, '#225a80', 18, 2, 8, 2);
    }),
  );
const loaf = () =>
  M('loaf', () =>
    outlined(18, 11, (g) => {
      disc(g, '#b4702a', 9, 6, 8, 4);
      disc(g, '#e6a552', 8, 5, 6, 3);
      for (let i = 0; i < 3; i++) R(g, '#ffe0a0', 5 + i * 4, 3, 1, 3);
    }),
  );
const tree = () =>
  M('tree', () =>
    outlined(90, 92, (g) => {
      R(g, '#5a3518', 40, 40, 9, 50);
      R(g, '#8a5a2c', 41, 40, 3, 50);
      line(g, '#5a3518', 44, 52, 26, 34, 4);
      line(g, '#5a3518', 44, 48, 66, 30, 4);
      for (const [x, y, r] of [
        [22, 30, 17],
        [44, 20, 20],
        [68, 28, 17],
        [32, 38, 13],
        [58, 38, 13],
      ]) {
        disc(g, '#1f5a24', x, y, r, r * 0.8);
        disc(g, '#3f9a38', x - 2, y - 3, r * 0.75, r * 0.55);
        disc(g, '#7fd05a', x - 4, y - 6, r * 0.35, r * 0.22);
      }
      for (const [x, y] of [
        [18, 38],
        [36, 44],
        [52, 30],
        [70, 40],
        [60, 46],
        [28, 26],
      ]) {
        disc(g, '#6a2a78', x, y, 2.6, 3.2);
        R(g, '#b06ac0', x - 1, y - 2, 1, 1);
      }
    }),
  );
const bag = () =>
  M('bag', () =>
    outlined(20, 22, (g) => {
      disc(g, '#8a5a2c', 10, 14, 8.5, 7);
      disc(g, '#b9814a', 8, 12, 5, 5);
      R(g, '#8a5a2c', 6, 3, 8, 5);
      R(g, '#ffcf45', 6, 7, 8, 1);
      R(g, '#c9d2e0', 8, 12, 5, 1);
      R(g, '#c9d2e0', 8, 15, 5, 1);
    }),
  );
const heart = (g, x, y, s, c = '#ff4f8a') => {
  for (let j = 0; j < 7; j++)
    for (let i = 0; i < 7; i++)
      if (['0110110', '1111111', '1111111', '1111111', '0111110', '0011100', '0001000'][j][i] === '1')
        R(g, j < 2 && i < 3 ? '#ffd0e0' : c, x + (i - 3) * s, y + (j - 3) * s, Math.max(1, s), Math.max(1, s));
};
export const bolt = (g, x, y0, y1, seed, w = 3) => {
  let px = x + (hash(seed) - 0.5) * 60,
    y = y0;
  while (y < y1) {
    const ny = Math.min(y1, y + 14),
      nx = ny >= y1 ? x : px + ((x - px) * 14) / (y1 - y) + (hash(seed + ny) - 0.5) * 26;
    line(g, '#8fb8ff', px - 1, y, nx - 1, ny, w + 2);
    line(g, '#fff', px, y, nx, ny, w);
    px = nx;
    y = ny;
  }
};
const coin = (g, x, y, i, c = '#ffcf45') => {
  const w = [4, 3, 1, 3][Math.abs(i) & 3];
  R(g, '#7a4a08', x - w / 2 - 1, y - 2, w + 2, 5);
  R(g, c, x - w / 2, y - 2, w, 4);
  R(g, '#fff', x - w / 2, y - 2, 1, 2);
};
const bubble = (g, x, y, s) => {
  disc(g, '#12080f', x, y, 9, 8);
  disc(g, '#fff', x, y, 8, 7);
  R(g, '#fff', x - 6, y + 6, 3, 3);
  text(g, s, x, y - 4, '#d02a22', 0.5, null);
};
const flame = (g, x, y, h, t, i) => {
  const w = hash(i) * 4 + 3;
  for (let k = 0; k < h; k += 2) {
    const u = k / h;
    R(
      g,
      u < 0.3 ? '#fff6b0' : u < 0.6 ? '#ffb02a' : '#ff4a18',
      x + Math.sin(t * 0.3 + i + k * 0.2) * 2 * u - (w * (1 - u)) / 2,
      y - k,
      Math.max(1, w * (1 - u)),
      2,
    );
  }
};
const A = (dur, list, o = {}) => ({
  dur,
  frame: (t) => {
    const q = Math.floor(t / 3) * 3;
    return [
      'sg' + q,
      () =>
        keys(
          list.map(([a, p]) => [a, p]),
          q,
        ),
    ];
  },
  ...o,
});
const run = (t) => RUN[(t >> 1) & 7];
export const SIGS = {
  peter: {
    ...A(210, [
      [0, FLEX.stand],
      [20, P({ lean: -6, bs: -80, be: -10, fs: 80, fe: 10, head: 10 })],
      [80, P({ lean: -6, bs: -80, be: -10, fs: 80, fe: 10, head: 10 })],
      [92, P({ lean: 16, head: 34, eyes: 2, mouth: 2, bs: -60, be: -20, fs: 60, fe: 20 })],
      [106, P({ lean: 0, head: -20, eyes: 2, mouth: 2, bs: -160, be: 10, fs: 170, fe: -10 })],
      [150, P({ lean: 0, head: -20, eyes: 2, mouth: 2, bs: -160, be: 10, fs: 170, fe: -10 })],
      [166, FLEX.up],
      [180, FLEX.dbl],
      [210, FLEX.dbl],
    ]),
    dy: (t) => (t < 100 ? -5 - Math.sin(t * 0.3) : t < 142 ? -5 + (t - 100) * 1.15 : t < 160 ? 42 - (t - 142) * 2.6 : -5),
    clip: true,
    front: (g, x, y, t) => {
      for (let i = -30; i < 30; i += 2) {
        const h = Math.sin(i * 0.3 + t * 0.2) * 1.5;
        R(g, '#2f7fd8', x + i, y - 4 + h, 2, 12);
        R(g, '#8fdcff', x + i, y - 4 + h, 2, 2);
        if (hash(i + (t >> 3)) > 0.8) R(g, '#fff', x + i, y + h, 3, 1);
      }
      if (t > 104 && t < 146)
        for (let i = 0; i < 4; i++) circle(g, '#c8f0ff', x - 10 + i * 7, y - 6 - ((t * 1.3 + i * 9) % 22), 2);
    },
  },
  andrew: {
    ...A(200, [
      [0, P({ lean: 34, bs: 30, be: 10, fs: 30, fe: 6 })],
      [30, P({ lean: 42, bs: 26, be: 6, fs: 26, fe: 6, mouth: 1 })],
      [48, P({ lean: -8, bs: 170, be: 14, fs: 176, fe: 4, mouth: 1 })],
      [110, P({ lean: -8, bs: 174, be: 10, fs: 180, fe: 0, mouth: 1 })],
      [118, P({ lean: -34, head: -34, eyes: 0, mouth: 2, bs: 60, be: 20, fs: 90, fe: 20 })],
      [140, P({ lean: -20, head: -20, eyes: 0, bs: 40, be: 20, fs: 60, fe: 20 })],
      [160, FLEX.most],
      [200, FLEX.most],
    ]),
    front: (g, x, y, t) => {
      if (t < 26) return;
      if (t < 48) rot(g, fish(), 'fish', 22, 10, x + 16, y + 10 - (t - 26) * 3.2, -1.2);
      else if (t < 112) rot(g, fish(), 'fish', 22, 10, x, y - 62 + Math.sin(t * 0.5) * 2, Math.sin(t * 0.7) * 0.25);
      else if (t < 150) {
        const u = t - 112;
        rot(g, fish(), 'fish', 22, 10, x + 4 + u * 2, y - 56 + u * u * 0.06, u * 0.4);
        if (u < 9) {
          disc(g, '#fff', x + 4, y - 44, 9 - u);
          text(g, 'SLAP!', x + 12, y - 74, '#ffe14a', 0.5);
        }
      }
    },
  },
  james: {
    ...A(190, [
      [0, FLEX.stand],
      [22, FLEX.up],
      [60, FLEX.up],
      [62, P({ lean: 0, bs: -110, be: 30, fs: 110, fe: -30, bh: -34, fh: 34, eyes: 2, mouth: 2 })],
      [100, P({ lean: 0, bs: -110, be: 30, fs: 110, fe: -30, bh: -34, fh: 34, eyes: 2, mouth: 2 })],
      [118, FLEX.dbl],
      [190, FLEX.dbl],
    ]),
    tint: (t) => (t > 60 && t < 100 ? ((t >> 2) & 1 ? '#ffffff' : (t >> 3) & 1 ? '#1a1030' : null) : null),
    front: (g, x, y, t) => {
      if (t > 56 && t < 98 && (t >> 1) % 3) bolt(g, x, y - 190, y - 46, t >> 2);
      if (t > 100)
        for (let i = 0; i < 6; i++) {
          const u = (t * 1.1 + i * 13) % 44;
          disc(g, u < 20 ? '#9a94a8' : '#5c566a', x - 14 + i * 6 + Math.sin(u * 0.2) * 3, y - 40 - u, 3 - u / 18);
        }
    },
  },
  john: {
    dur: 210,
    frame: (t) =>
      t < 100
        ? ['ru' + ((t >> 1) & 7), run(t)]
        : A(0, [
            [0, FLEX.up],
            [40, FLEX.up],
            [56, P({ lean: 4, fs: 120, fe: 60, bs: -30, be: -90, eyes: 0 })],
            [66, P({ lean: 14, fs: 84, fe: 0, bs: -30, be: -90 })],
            [110, P({ lean: 14, fs: 84, fe: 0, bs: -30, be: -90 })],
          ]).frame(t - 100),
    front: (g, x, y, t) => {
      if (t < 104)
        for (let i = 0; i < 7; i++) {
          const u = (t * 2 + i * 7) % 40;
          disc(g, '#d8c8a8', x - 10 - u, y - 2 - u * 0.3, 5 - u / 9);
          line(g, '#fff', x - 20 - u, y - 10 - i * 5, x - 34 - u, y - 10 - i * 5);
        }
      if (t > 100 && t < 160) {
        text(g, '1ST!', x, y - 74, '#ffe14a', 0.5);
        for (let i = 0; i < 14; i++)
          R(
            g,
            ['#ff4f8a', '#5fd4ff', '#ffe14a', '#5dff5a'][i & 3],
            x - 30 + hash(i) * 60,
            y - 80 + (((t - 100) * 1.6 + hash(i + 4) * 60) % 80),
            2,
            2,
          );
      }
      if (t > 162) heart(g, x + 16 + (t - 162) * 0.9, y - 42 - (t - 162) * 0.5, 1 + (t - 162) / 22);
    },
  },
  philip: {
    ...A(220, [
      [0, P({ lean: 6, head: 16, fs: 70, fe: 60, bs: 10, be: 50 })],
      [36, P({ lean: 6, head: 16, fs: 70, fe: 60, bs: 10, be: 50 })],
      [48, P({ lean: -6, head: -24, eyes: 2, mouth: 2, bs: -70, be: -30, fs: 70, fe: 30 })],
      [150, P({ lean: -6, head: -24, eyes: 2, mouth: 2, bs: -120, be: -30, fs: 120, fe: 30 })],
      [170, P({ lean: 4, fs: 120, fe: 70, bs: -20, be: -60, mouth: 1 })],
      [220, P({ lean: 4, fs: 116, fe: 76, bs: -20, be: -60, mouth: 0 })],
    ]),
    front: (g, x, y, t) => {
      if (t < 46) g.drawImage(loaf(), x + 10, y - 38);
      const n = Math.min(46, Math.max(0, t - 46) * 0.5);
      for (let i = 0; i < n; i++) {
        const born = 46 + i * 2,
          u = t - born,
          col = i % 9,
          row = Math.floor(i / 9),
          gy = y - 9 - row * 6,
          px = x - 40 + col * 8 + (row & 1) * 4 - 1;
        g.drawImage(loaf(), Math.round(px), Math.round(Math.min(gy, y - 150 + u * u * 0.22)));
      }
      if (t > 168 && (t >> 3) & 1) g.drawImage(loaf(), x + 6, y - 50);
    },
  },
  bart: {
    ...A(230, [
      [0, P({ lean: 6, head: 20 })],
      [30, P({ lean: -4, eyes: 2 })],
      [50, P({ lean: -16, bs: -150, be: -110, fs: -150, fe: -100, bh: -6, bk: 4, fh: 24, fk: 50, eyes: 0 })],
      [112, P({ lean: -16, bs: -150, be: -110, fs: -150, fe: -100, bh: -6, bk: 4, fh: 24, fk: 50, eyes: 0 })],
      [118, P({ lean: 10, head: 26, eyes: 2, mouth: 2, bs: 0, be: 20, fs: 0, fe: 20 })],
      [136, P({ lean: 20, bh: 30, fh: 50, bk: 80, fk: 90, bs: -60, be: 10, fs: -60, fe: 10, rot: 0 })],
      [146, P({ lean: 0, bh: 60, fh: 80, bk: 110, fk: 120, rot: -90, fs: 60, bs: 60 })],
      [168, P({ lean: 0, bh: 60, fh: 80, bk: 110, fk: 120, rot: -330, fs: 60, bs: 60 })],
      [176, P({ ...FLEX.side, rot: -360 })],
      [230, P({ ...FLEX.side, rot: -360 })],
    ]),
    dy: (t) => (t > 136 && t < 176 ? -Math.sin(((t - 136) / 40) * Math.PI) * 44 : 0),
    back: (g, x, y, t) => {
      const u = Math.min(1, t / 30),
        k = u < 1 ? u * 1.12 : 1;
      const T = tree(),
        h = Math.round(92 * k);
      g.drawImage(T, 0, 0, 90, 92, x - 58, y - h + 1, 90, h);
    },
    front: (g, x, y, t) => {
      if (t > 100 && t < 128) {
        const yy = t < 116 ? y - 76 + (t - 100) * 1.9 : y - 46 + (t - 116) * 3;
        disc(g, '#12080f', x + (t < 116 ? 0 : t - 116), yy, 4, 5);
        disc(g, '#6a2a78', x + (t < 116 ? 0 : t - 116), yy, 3, 4);
        if (t > 115) text(g, 'BONK', x + 18, y - 66, '#ffe14a', 0.5);
      }
    },
  },
  matthew: {
    dur: 210,
    frame: (t) => {
      const a = (t >> 2) % 4;
      const p = [
        P({ lean: -6, fs: 100, fe: 70, bs: 64, be: 66 }),
        P({ lean: -6, fs: 104, fe: 20, bs: 64, be: 66, mouth: 1 }),
        P({ lean: -4, fs: 96, fe: 4, bs: 64, be: 66, mouth: 1 }),
        P({ lean: -6, fs: 100, fe: 40, bs: 64, be: 66 }),
      ];
      return t > 160 ? ['mm', FLEX.most] : ['mt' + a, p[a]];
    },
    front: (g, x, y, t) => {
      for (let i = 0; i < 40; i++) {
        const born = i * 4,
          u = t - born;
        if (u < 0) continue;
        const vx = 1 + hash(i) * 1.6,
          px = x + 16 + vx * u * 0.8,
          py = y - 40 - (2.4 + hash(i + 7) * 1.6) * u + 0.075 * u * u;
        if (py < y - 2) coin(g, px, py, u >> 2);
        else coin(g, x + 16 + vx * 0.8 * Math.min(u, 58), y - 2 - (i % 3), 0);
      }
      if (t < 160) for (let i = 0; i < 5; i++) coin(g, x + 13, y - 26 - i * 2, 0);
    },
  },
  thomas: {
    ...A(230, [
      [0, P({ lean: 2, bs: 30, be: 100, fs: 80, fe: 104, head: 0 })],
      [30, P({ lean: 6, head: 24, bs: 74, be: 92, fs: 80, fe: 104 })],
      [40, P({ lean: 6, head: 24, bs: 84, be: 70, fs: 80, fe: 104 })],
      [50, P({ lean: 6, head: 24, bs: 74, be: 92, fs: 80, fe: 104 })],
      [60, P({ lean: 6, head: 24, bs: 84, be: 70, fs: 80, fe: 104 })],
      [70, P({ lean: 4, head: 10, bs: 50, be: 120, fs: 40, fe: 90 })],
      [110, P({ lean: 4, head: 10, bs: 50, be: 120, fs: 40, fe: 90 })],
      [116, P({ lean: 6, head: 24, bs: 84, be: 70, fs: 80, fe: 108, bulk: 1.3 })],
      [140, P({ lean: -12, head: -20, eyes: 2, mouth: 2, bs: -60, be: -30, fs: 60, fe: 30 })],
      [160, FLEX.dbl],
      [230, FLEX.dbl],
    ]),
    front: (g, x, y, t) => {
      if (t > 26 && t < 110) bubble(g, x + 20, y - 60, '?');
      if (t > 134 && t < 165) bubble(g, x + 20, y - 60, '!!');
      if (t > 160)
        for (let i = 0; i < 4; i++) {
          const u = (t + i * 9) % 30;
          text(g, '+', x - 26 + hash(i) * 52, y - 50 + hash(i + 3) * 30, u < 15 ? '#fff' : '#ffe14a', 0.5);
        }
    },
  },
  less: {
    ...A(220, [
      [0, P({ scale: 0.8, lean: 0, head: -16 })],
      [30, P({ ...FLEX.dbl, scale: 0.8 })],
      [50, P({ ...FLEX.dbl, scale: 1 })],
      [56, P({ ...FLEX.dbl, scale: 0.95 })],
      [76, P({ ...FLEX.dbl, scale: 1.35, bulk: 1.2 })],
      [82, P({ ...FLEX.dbl, scale: 1.3, bulk: 1.2 })],
      [104, P({ ...FLEX.dbl, scale: 1.75, bulk: 1.3, eyes: 2 })],
      [170, P({ ...FLEX.most, scale: 1.75, bulk: 1.3 })],
      [178, P({ ...FLEX.stand, scale: 0.7, eyes: 2 })],
      [220, P({ ...FLEX.stand, scale: 0.7 })],
    ]),
    front: (g, x, y, t) => {
      if (t > 100 && t < 170) text(g, 'THE MORE', x, y - 90, '#ffe14a', 0.5);
      if (t > 168 && t < 190)
        for (let i = 0; i < 10; i++)
          disc(g, '#fff', x + Math.cos(i) * (t - 164) * 1.8, y - 30 + Math.sin(i) * (t - 164), 5 - (t - 168) / 5);
      if (t > 184) text(g, 'THE LESS', x, y - 52, '#fff', 0.5);
    },
  },
  thad: {
    dur: 230,
    dy: (t) => (t < 80 ? -7 : 0),
    frame: (t) => {
      if (t < 80) {
        const q = (t >> 2) % 10;
        return [
          'wm' + q,
          () => P({ lean: 0, rot: 180 + q * 36, bh: -60, bk: 10, fh: 60, fk: 10, bs: 150, be: 20, fs: 150, fe: 20, y: 6 }),
        ];
      }
      const b = (t >> 3) & 1;
      return [
        'pd' + b,
        () => P({ ...FLEX.stand, bs: -30, be: 40, fs: 40, fe: 50, chest: b ? 1.28 : 0.92, mouth: 1, y: b ? -1 : 0 }),
      ];
    },
    front: (g, x, y, t) => {
      if (t < 80) {
        for (let i = 0; i < 5; i++) disc(g, '#cdbf9f', x - 24 + i * 12, y - 1, 3 + (((t >> 2) + i) % 3));
      } else {
        const s = 1 + ((t >> 3) & 1);
        heart(g, x, y - 68, s, '#ff3a5a');
        for (let i = 0; i < 6; i++) {
          const u = (t * 1.2 + i * 16) % 60;
          heart(g, x - 32 + i * 13 + Math.sin(u * 0.15) * 4, y - 20 - u, 1, i & 1 ? '#5ce08f' : '#ff7ab8');
        }
      }
    },
  },
  simon: {
    ...A(210, [
      [0, P({ lean: 30, head: 20, bs: 0, be: 30, fs: 10, fe: 30 })],
      [40, P({ lean: 38, head: 24, bs: -10, be: 50, fs: 20, fe: 70, bulk: 1.1 })],
      [
        54,
        P({ lean: -20, head: -26, bs: -70, be: -60, fs: 70, fe: 60, bh: -34, fh: 34, mouth: 2, bulk: 1.25, chest: 1.2, eyes: 2 }),
      ],
      [
        140,
        P({ lean: -20, head: -26, bs: -74, be: -60, fs: 74, fe: 60, bh: -34, fh: 34, mouth: 2, bulk: 1.25, chest: 1.2, eyes: 2 }),
      ],
      [160, { ...FLEX.most, bulk: 1.25 }],
      [210, { ...FLEX.most, bulk: 1.25 }],
    ]),
    dx: (t) => (t > 50 && t < 140 ? ((t >> 1) & 1 ? 1 : -1) : 0),
    back: (g, x, y, t) => {
      if (t > 20)
        for (let i = 0; i < 15; i++)
          flame(
            g,
            x - 28 + i * 4,
            y + 2,
            Math.min(1, (t - 20) / 34) * (34 + 26 * Math.sin((i / 14) * Math.PI) + hash(i + (t >> 2)) * 16),
            t,
            i,
          );
    },
    front: (g, x, y, t) => {
      if (t > 54 && t < 140) {
        text(g, 'RAAAGH!', x + ((t >> 1) & 1), y - 88, '#ff4b3e', 0.5);
      }
      if (t > 30) for (let i = 0; i < 7; i++) flame(g, x - 24 + i * 8, y + 3, 10 + hash(i + (t >> 2)) * 8, t, i + 40);
    },
  },
  judas: {
    dur: 240,
    flip: (t) => t > 60 && t < 90,
    frame: (t) => {
      if (t < 60)
        return ['ja' + (t > 30 ? 1 : 0), () => P({ lean: 10, head: 20, fs: 66, fe: 70, bs: 50, be: 70, mouth: t > 30 ? 1 : 0 })];
      if (t < 100) return ['jb', () => P({ lean: 14, eyes: 2, fs: 60, fe: 90, bs: 60, be: 80 })];
      if (t < 160) {
        const q = (t >> 3) & 1;
        return [
          'jc' + q,
          () =>
            P({ lean: 26, bh: q ? -20 : 40, bk: q ? 30 : 70, fh: q ? 40 : -20, fk: q ? 70 : 30, fs: 60, fe: 96, bs: 60, be: 90 }),
        ];
      }
      return t < 200
        ? ['jd', () => P({ lean: -10, head: -14, eyes: 2, mouth: 2, bs: -80, be: -20, fs: 84, fe: 20 })]
        : ['je', () => P({ ...FLEX.dbl, eyes: 0 })];
    },
    front: (g, x, y, t) => {
      if (t < 160) {
        g.drawImage(bag(), Math.round(x + (t > 60 && t < 90 ? -24 : 4)), y - 36 - ((t >> 3) & 1));
        if (t < 60 && (t >> 3) & 1) text(g, '+', x + 24, y - 40, '#fff', 0.5);
      } else
        for (let i = 0; i < 30; i++) {
          const u = t - 160,
            vx = (hash(i) - 0.5) * 3.4,
            py = y - 26 - hash(i + 5) * 3 * u + 0.11 * u * u;
          coin(g, x + 10 + vx * Math.min(u, 40), Math.min(py, y - 2 - (i % 3)), u >> 2, '#d8e0ee');
        }
    },
  },
};
