// The Red Sea, Tower of Babel, the Whale, the Lions' Den and the Fiery Furnace: backgrounds, plus what is drawn
// in front of the fighters (water, flames).
import { art, grad, R, line, disc, hash, big } from './gfx.js';
import { npc, animal, once, rock, fadeDown, edges, dove } from './stageart.js';
import { front3 } from './stageart3.js';
import { seaEdge, waterY, VENTS } from '../core/hazards.js';
import { W, H } from '../core/stages.js';
export const lite = (g, a, f) => {
  g.save();
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = a;
  f();
  g.restore();
};
export const alpha = (g, a, f) => {
  g.save();
  g.globalAlpha = a;
  f();
  g.restore();
};
export const pit = (g, cols = ['#14101e', '#0a0812', '#040308']) => grad(g, 0, 292, W, 68, cols);
// a tall column of fire, drawn from the bottom up
export const fire = (g, x, y, w, h, c, seed = 0) => {
  for (let i = 0; i < w; i += 4) {
    const e = Math.sin(((i + 2) / w) * Math.PI) ** 0.6,
      hh = h * e * (0.72 + 0.28 * hash(seed + i + (c >> 2) * 7));
    R(g, '#d3321d', x + i, y - hh, 4, hh);
    R(g, '#ff7a1e', x + i, y - hh * 0.8, 4, hh * 0.8);
    R(g, '#ffd23f', x + i, y - hh * 0.55, 4, hh * 0.55);
    R(g, '#fff6b0', x + i, y - hh * 0.28, 4, hh * 0.28);
  }
};
const fish = (g, x, y, d, col, k = 1) => {
  disc(g, col, x, y, 6 * k, 3 * k);
  for (let i = 0; i < 4 * k; i++) R(g, col, x - d * (6 * k + i), y - i, 1, i * 2 + 1);
  R(g, '#fff', x + d * 3 * k, y - k, 1, 1);
};
const glyph = (g, n, x, y, col) => {
  for (let i = 0; i < 9; i++) if (hash(n * 13 + i) > 0.42) R(g, col, x + (i % 3) * 2, y + Math.floor(i / 3) * 2, 2, 2);
};
// one wall of the parted sea, in perspective; mirrored for the other side
const seaWall = () =>
  art(276, 300, (g) => {
    const im = art(276, 300, (q) => grad(q, 0, 0, 276, 300, ['#8fe4f4', '#38a8d8', '#1f74c0', '#15509a', '#0c2f6a', '#081c48']));
    for (let x = 0; x < 276; x++) {
      const u = x / 276,
        t = 18 + u * 104,
        b = 294 - u * 84;
      g.drawImage(im, x, 0, 1, 300, x, t, 1, b - t);
    }
    g.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 260; i++) {
      const x = hash(i) * 276,
        u = x / 276,
        t = 18 + u * 104,
        b = 294 - u * 84;
      R(g, i % 3 ? '#5fc4ea' : '#0e3f86', x, t + hash(i + 7) * (b - t), (3 + hash(i + 2) * 16) * (1 - u * 0.7), 1);
    }
  });
export const ART2 = {
  redsea: {
    back: () =>
      art(W, H, (g) => {
        grad(g, 0, 0, W, 214, ['#1a1440', '#4a2a6a', '#a8507a', '#f08a5a', '#ffd890']);
        for (let i = 0; i < 40; i++) R(g, '#ffe8c0', hash(i) * W, hash(i + 5) * 70, 1, 1);
        for (let x = 250; x < 390; x++) R(g, '#6a3a5a', x, 196 - Math.sin((x - 250) / 22) * 5 - 6, 1, 30);
        // the dry road through
        for (let y = 206; y < 294; y++) {
          const u = (y - 206) / 88,
            w = 66 + u * 620;
          R(g, u < 0.3 ? '#b98a5a' : u < 0.65 ? '#a0744a' : '#84603e', 320 - w / 2, y, w, 1);
        }
        for (let i = 0; i < 260; i++) {
          const u = hash(i + 3) ** 0.7,
            w = 60 + u * 580;
          R(g, i % 3 ? '#d0a470' : '#6a4a34', 320 + (hash(i) - 0.5) * w, 208 + u * 84, 2 + u * 9, 1);
        }
        for (let i = 0; i < 14; i++) {
          const x = hash(i + 40) * W,
            y = 262 + hash(i + 44) * 26;
          disc(g, '#5a4030', x, y + 1, 7, 3);
          disc(g, ['#c8507a', '#d88a5a', '#5a9a8a'][i % 3], x, y - 1, 5, 3);
        }
        const w = seaWall();
        g.drawImage(w, 0, 0);
        g.save();
        g.translate(W, 0);
        g.scale(-1, 1);
        g.drawImage(w, 0, 0);
        g.restore();
        pit(g, ['#0e2a4a', '#081428', '#030814']);
      }),
    floor: (w, h) =>
      art(w, h, (g) => {
        rock(g, 0, 0, w, h, ['#6a4c38', '#8a6648', '#a88058', '#3c2a24'], 61, ['#f0d090', '#c89a5c']);
        for (let i = 0; i < 26; i++) {
          const x = hash(i + 9) * (w - 10);
          R(g, ['#fff0d8', '#ff9a9a', '#8ad8c8'][i % 3], x, 5 + hash(i) * 16, 4, 2);
        }
        fadeDown(g, 0, 18, w, h - 18, '#040a18');
        edges(g, w, h);
      }),
    plat: (w) =>
      art(w, 16, (g) => {
        rock(g, 1, 0, w - 2, 9, ['#8a3a5a', '#b8506a', '#e07a80', '#4a1a3a'], w + 3, ['#ffc0a8', '#ff8a8a']);
        for (let i = 3; i < w - 3; i += 6) R(g, i % 4 ? '#b8506a' : '#5a9a8a', i, 9, 2, 1 + hash(i) * 6);
        edges(g, w, 10);
      }),
  },
  babel: {
    back: () =>
      art(W, H, (g) => {
        grad(g, 0, 0, W, 294, ['#1c3a8a', '#3a6ac0', '#6aa4e0', '#a8d0f0', '#ffe8c8', '#ffc890']);
        disc(g, '#fff6d8', 96, 150, 24);
        disc(g, '#ffffff', 96, 150, 18);
        for (let L = 0; L < 3; L++)
          for (let i = 0; i < 24; i++)
            disc(
              g,
              ['#d8c8e0', '#ece0ec', '#ffffff'][L],
              hash(i + L * 30) * W,
              250 + L * 14 + hash(i + 50) * 14,
              30 + hash(i) * 34,
              12,
            );
        // the half-built top storeys
        const tier = (x, y, w, h) => {
          for (let i = 0; i < w; i++) {
            const s = Math.sin((i / w) * Math.PI);
            R(g, s > 0.86 && i < w * 0.62 ? '#e0a870' : s > 0.6 ? '#c88a56' : s > 0.35 ? '#a86c42' : '#7e4c34', x + i, y, 1, h);
          }
          for (let j = 0; j < h; j += 7) {
            R(g, '#8a5438', x, y + j, w, 1);
            for (let i = (j / 7) & 1 ? 0 : 8; i < w; i += 16) R(g, '#8a5438', x + i, y + j, 1, 7);
          }
          R(g, '#f0c088', x - 4, y, w + 8, 4);
          R(g, '#7e4c34', x - 4, y + 4, w + 8, 2);
        };
        tier(150, 206, 340, 88);
        tier(196, 140, 248, 66);
        for (let i = 0; i < 9; i++) {
          const x = 172 + i * 36;
          disc(g, '#3a2030', x, 240, 9, 11);
          R(g, '#3a2030', x - 9, 240, 18, 34);
        }
        for (let i = 0; i < 6; i++) {
          const x = 220 + i * 40;
          disc(g, '#4a2a34', x, 168, 7, 9);
          R(g, '#4a2a34', x - 7, 168, 14, 24);
        }
        for (let i = 0; i < 31; i++) {
          const hh = 6 + Math.floor(hash(i + 2) * 5) * 7;
          R(g, i & 1 ? '#c88a56' : '#b87a4a', 236 + i * 5.4, 140 - hh, 6, hh);
          R(g, '#f0c088', 236 + i * 5.4, 140 - hh, 6, 1);
        }
        for (const x of [160, 212, 428, 480]) {
          R(g, '#6a4428', x, 120, 3, 172);
          for (let y = 132; y < 290; y += 30) R(g, '#8a5c38', x - 12, y, 27, 2);
        }
        alpha(g, 0.3, () => R(g, '#5a6aa8', 150, 100, 340, 194));
        pit(g, ['#c0a8c8', '#8a7ab0', '#4a4a88']);
      }),
    floor: (w, h) =>
      art(w, h, (g) => {
        R(g, '#a8643c', 0, 0, w, h);
        for (let y = 5; y < h; y += 9)
          for (let x = -((y / 9) & 1) * 10; x < w; x += 20) {
            R(g, ['#b87048', '#c88054', '#9a5a38'][Math.floor(hash(x * 3 + y) * 3)], x, y, 19, 8);
            R(g, '#d89a68', x, y, 19, 1);
          }
        R(g, '#f4d8a8', 0, 0, w, 5);
        R(g, '#fff0cc', 0, 0, w, 2);
        for (let x = 0; x < w; x += 24) R(g, '#c8a070', x, 0, 1, 5);
        fadeDown(g, 0, 24, w, h - 24, '#4a3a70');
        edges(g, w, h);
      }),
    plat: (w) =>
      art(w, 18, (g) => {
        R(g, '#a87444', 0, 0, w, 7);
        R(g, '#d8a468', 0, 1, w, 2);
        for (let i = 0; i < w; i += 15) R(g, '#6a4428', i, 1, 1, 6);
        for (const x of [5, w - 9]) {
          R(g, '#8a5c38', x, 7, 4, 11);
          R(g, '#e8d8b0', x - 1, 9, 6, 2);
        }
        line(g, '#6a4428', 10, 17, 22, 7, 2);
        line(g, '#6a4428', w - 12, 17, w - 24, 7, 2);
        edges(g, w, 8);
      }),
  },
  whale: {
    back: () =>
      art(W, H, (g) => {
        grad(g, 0, 0, W, H, ['#2a0a24', '#5a1838', '#8a2a48', '#a83c54', '#7a2444', '#3c1030']);
        disc(g, '#4a1230', 320, 158, 216, 118);
        disc(g, '#360c28', 320, 160, 176, 96);
        disc(g, '#24081e', 320, 164, 118, 66);
        disc(g, '#14040f', 320, 168, 60, 36);
        for (let i = 0; i < 200; i++) {
          const a = hash(i) * 6.28,
            r = 0.5 + hash(i + 5) * 0.55;
          R(g, i % 3 ? '#c8586a' : '#6a1c3a', 320 + Math.cos(a) * 330 * r, 160 + Math.sin(a) * 180 * r, 3 + hash(i + 8) * 8, 1);
        }
        // ribs
        for (let k = 0; k < 5; k++) {
          const rx = 330 - k * 46,
            ry = 196 - k * 26;
          for (let i = 0; i <= 150; i++) {
            const a = Math.PI + (i / 150) * Math.PI,
              x = 320 + Math.cos(a) * rx,
              y = 206 + Math.sin(a) * ry,
              t = 8 - k * 1.3;
            disc(g, ['#8a7a78', '#74625e', '#5c4a4c', '#463440', '#342432'][k], x + 1, y + 1, t, t);
            disc(g, ['#f0e4d0', '#cdbcac', '#a08c86', '#745e66', '#523e4c'][k], x, y - 1, t - 2, t - 2);
          }
        }
        // the wreck Jonah's neighbours left behind
        line(g, '#3a2018', 486, 280, 520, 96, 6);
        line(g, '#5a3626', 486, 280, 520, 96, 3);
        line(g, '#3a2018', 470, 150, 548, 164, 4);
        for (let i = 0; i < 44; i++)
          R(g, i % 6 < 3 ? '#a89a88' : '#8a7c70', 478 + i * 1.3, 158 + i * 0.2, 2, 30 + hash(i) * 26 - Math.abs(i - 22) * 0.5);
        for (let i = 0; i < 70; i++) {
          const u = i / 70;
          R(g, i % 9 < 1 ? '#2a1612' : '#6a4230', 440 + i * 2.2, 252 + Math.sin(u * 3.1) * 14, 3, 30);
        }
        grad(g, 0, 268, W, 92, ['#3a7a6a', '#245a58', '#143a44', '#081c28']);
        for (let i = 0; i < 90; i++) R(g, '#6ab89a', hash(i) * W, 270 + hash(i + 3) * 80, 4 + hash(i + 6) * 12, 1);
      }),
    floor: (w, h) =>
      art(w, h, (g) => {
        rock(g, 0, 0, w, h, ['#a83c54', '#c8506a', '#e07888', '#7a2444'], 91, ['#ffb0b0', '#f08a94']);
        for (let i = 0; i < w / 7; i++) disc(g, '#ffc8c4', i * 7 + 3, 2 + hash(i) * 3, 2, 1);
        for (let y = 0; y < h; y++) R(g, '#8a2a48', w / 2 - 1 + Math.sin(y * 0.2) * 2, y, 3, 1);
        fadeDown(g, 0, 18, w, h - 18, '#1c0618');
        edges(g, w, h);
      }),
    plat: (w) =>
      art(w, 18, (g) => {
        for (let i = 0; i < w; i++) {
          const t = 9 + Math.sin((i / w) * Math.PI) * 4;
          R(g, '#8a7a70', i, 0, 1, t);
          R(g, '#d8c8b0', i, 0, 1, t - 3);
          R(g, '#fff6e0', i, 1, 1, 2);
        }
        for (let i = 6; i < w; i += 17) R(g, '#a89484', i, 4, 5, 1);
        edges(g, w, 10);
      }),
  },
  den: {
    back: () =>
      art(W, H, (g) => {
        grad(g, 0, 0, W, 294, ['#141018', '#2c2028', '#4a3430', '#5c4238', '#4a342e']);
        for (let y = 24; y < 250; y += 22)
          for (let x = -((y / 22) & 1) * 24; x < W; x += 48) {
            const k = hash(x * 2 + y);
            R(g, k > 0.6 ? '#5e463c' : k > 0.3 ? '#523a34' : '#46302c', x, y, 47, 21);
            R(g, '#765a4a', x, y, 47, 1);
            R(g, '#2c1c1e', x, y + 20, 47, 1);
          }
        // the opening in the roof
        disc(g, '#8a6a50', 320, 22, 88, 20);
        disc(g, '#c8d8f0', 320, 20, 78, 15);
        disc(g, '#f0f6ff', 320, 18, 60, 10);
        // two caves
        for (const x of [140, 500]) {
          disc(g, '#7a5c4a', x, 222, 47, 50);
          R(g, '#7a5c4a', x - 47, 222, 94, 62);
          disc(g, '#0a0608', x, 224, 38, 42);
          R(g, '#0a0608', x - 38, 224, 76, 60);
          for (let i = 0; i < 6; i++) {
            R(g, '#3a3440', x - 34 + i * 13, 184, 3, 18);
            R(g, '#6a6474', x - 34 + i * 13, 184, 1, 18);
          }
        }
        for (const [x, y] of [
          [250, 110],
          [390, 110],
          [40, 90],
          [600, 90],
        ])
          for (let i = 0; i < 3; i++) line(g, '#241618', x + i * 7, y, x - 5 + i * 7, y + 26, 2); // claw marks
        grad(g, 0, 250, W, 44, ['#6a4e3a', '#54392e', '#3a2624']);
        for (let i = 0; i < 160; i++)
          R(g, i % 3 ? '#8a6a4a' : '#2c1c1e', hash(i + 9) * W, 252 + hash(i + 4) * 40, 3 + hash(i) * 9, 1);
        for (let i = 0; i < 18; i++) {
          const x = hash(i + 3) * W,
            y = 262 + hash(i + 80) * 26;
          R(g, '#cfc7a8', x, y, 9, 2);
          R(g, '#f2ecd2', x - 1, y - 1, 2, 4);
          R(g, '#f2ecd2', x + 8, y - 1, 2, 4);
        }
        pit(g);
      }),
    floor: (w, h) =>
      art(w, h, (g) => {
        rock(g, 0, 0, w, h, ['#4a3630', '#64483c', '#7e5c4a', '#281a1c'], 47, ['#e0b880', '#a87c54']);
        fadeDown(g, 0, 18, w, h - 18, '#08050a');
        edges(g, w, h);
      }),
    plat: (w) =>
      art(w, 16, (g) => {
        rock(g, 0, 0, w, 10, ['#54403a', '#705448', '#8c6a58', '#30201f'], w + 11, ['#ecc890', '#b48a60']);
        for (let i = 2; i < w - 4; i += 5) R(g, '#46342f', i, 10, 4, hash(i + 2) * 5);
        edges(g, w, 10);
      }),
  },
  furnace: {
    back: () =>
      art(W, H, (g) => {
        grad(g, 0, 0, W, 294, ['#180808', '#3a1010', '#5c1a12', '#7e2a16', '#5c1a12']);
        for (let y = 26; y < 290; y += 14)
          for (let x = -((y / 14) & 1) * 15; x < W; x += 30) {
            const k = hash(x + y * 5);
            R(g, k > 0.6 ? '#7a2e1c' : k > 0.3 ? '#6a2418' : '#561c14', x, y, 29, 13);
            R(g, '#9a4426', x, y, 29, 1);
          }
        // the mouth of the furnace
        disc(g, '#2a1210', 320, 168, 156, 112);
        R(g, '#2a1210', 164, 168, 312, 118);
        disc(g, '#8a7a78', 320, 168, 150, 106);
        R(g, '#8a7a78', 170, 168, 300, 118);
        disc(g, '#3a0a04', 320, 170, 138, 96);
        R(g, '#3a0a04', 182, 170, 276, 116);
        disc(g, '#8a1e08', 320, 200, 124, 86);
        disc(g, '#d8480e', 320, 230, 108, 66);
        disc(g, '#ff9a2a', 320, 254, 90, 46);
        for (let i = 0; i <= 14; i++) {
          const a = Math.PI + (i / 14) * Math.PI;
          disc(g, '#c8bcb4', 320 + Math.cos(a) * 144, 168 + Math.sin(a) * 101, 3, 3);
        }
        // viewing window, chains, pipes
        R(g, '#2a1210', 516, 76, 84, 72);
        R(g, '#8a7a78', 520, 80, 76, 64);
        R(g, '#160a1c', 525, 85, 66, 54);
        for (const x of [40, 92]) {
          for (let y = 24; y < 196; y += 7) {
            R(g, '#6a5e60', x, y, 4, 5);
            R(g, '#241414', x + 1, y + 1, 2, 3);
          }
          disc(g, '#3a3034', x + 2, 204, 12, 9);
          R(g, '#8a7a78', x - 10, 196, 24, 3);
        }
        grad(g, 0, 268, W, 26, ['#5c1a12', '#3a1010', '#240a0a']);
        pit(g, ['#ff8a1e', '#a82a0c', '#3a0a06']);
        for (let i = 0; i < 60; i++) R(g, '#ffd23f', hash(i) * W, 310 + hash(i + 3) * 48, 6 + hash(i + 7) * 14, 2);
      }),
    floor: (w, h) =>
      art(w, h, (g) => {
        R(g, '#4a4450', 0, 0, w, h);
        for (let x = 0; x < w; x += 34)
          for (let y = 9; y < h; y += 20) {
            R(g, hash(x + y) > 0.5 ? '#5a5462' : '#504a58', x, y, 33, 19);
            R(g, '#7a7482', x, y, 33, 1);
            R(g, '#241e2a', x + 3, y + 3, 2, 2);
            R(g, '#241e2a', x + 28, y + 3, 2, 2);
          }
        R(g, '#a89ea8', 0, 0, w, 3);
        R(g, '#6a6470', 0, 3, w, 6);
        for (let i = 0; i < VENTS; i++) {
          const cx = (w / VENTS) * (i + 0.5);
          R(g, '#160a0a', cx - 40, 2, 80, 7);
          for (let k = 0; k < 14; k++) R(g, '#8a8290', cx - 40 + k * 6, 1, 3, 8);
        }
        fadeDown(g, 0, 22, w, h - 22, '#2a0806');
        edges(g, w, h);
      }),
    plat: (w) =>
      art(w, 14, (g) => {
        R(g, '#5a5462', 0, 0, w, 9);
        R(g, '#b0a6b0', 0, 1, w, 2);
        for (let i = 4; i < w - 4; i += 8) R(g, '#241e2a', i, 5, 4, 3);
        for (const x of [6, w - 10]) for (let y = 9; y < 14; y += 2) R(g, '#3a3440', x, y, 4, 1);
        edges(g, w, 10);
      }),
  },
};
const hzOf = (sim, k) => (sim?.hz?.kind === k ? sim.hz.t : 0);
const hop = (c, o = 0) => Math.abs(Math.sin(c * 0.3 + o)) * 6;
export const back2 = {
  redsea(g, c, sim) {
    const t = hzOf(sim, 'walls');
    // pillar of fire, far off
    lite(g, 0.5 + 0.1 * Math.sin(c * 0.1), () => {
      for (let y = 60; y < 200; y += 3) {
        const w = 5 + Math.sin(y * 0.2 - c * 0.12) * 2 + (200 - y) * 0.03;
        R(g, '#ff9a3a', 320 - w, y, w * 2, 3);
        R(g, '#ffe0a0', 320 - w / 2, y, w, 3);
      }
    });
    // Israel walks on dry ground, Moses waves them through
    for (let i = 0; i < 9; i++) {
      const u = (i / 9 + c * 0.0006) % 1,
        y = 246 - u * 36,
        x = 320 + Math.sin(i * 2.4) * 40 * (1 - u);
      const s = 0.7 - u * 0.5;
      g.save();
      g.translate(x, y);
      g.scale(s, s);
      npc(g, ['shep1', 'mary', 'joseph', 'shep2', 'mourn'][i % 5], 'w' + (((c >> 3) + i) & 7), 0, 0, i & 1 ? 1 : -1, 0.25);
      g.restore();
    }
    disc(g, '#4a3428', 236, 262, 30, 12);
    const m = npc(g, 'moses', 'cheer', 236, 254, 1, 0.12),
      sx = 236 + m.hand[0];
    line(g, '#8a5a30', sx, 254 + m.hand[1] - 18, sx, 254 + m.hand[1] + 26, 2);
    // things living in the walls
    for (let i = 0; i < 10; i++) {
      const L = i & 1,
        q = (hash(i) * 260 + c * (0.2 + hash(i + 2) * 0.3)) % 260,
        x = L ? q : W - q,
        k = 1 - q / 330,
        y = 90 + q * 0.32 + hash(i + 4) * 130 * k + Math.sin(c * 0.03 + i) * 4;
      fish(g, x, y, L ? 1 : -1, ['#ffb04a', '#ff7a8a', '#c8f0ff', '#ffe14a'][i % 4], k);
    }
    const q = (c * 0.25) % 700;
    if (q < 330) {
      const x = W + 50 - q * 0.8,
        y = 150 + Math.sin(c * 0.02) * 4,
        k = Math.min(1, (330 - q) / 60);
      alpha(g, 0.6 * k, () => {
        disc(g, '#0a2450', x, y, 48, 17);
        for (let i = 0; i < 16; i++) R(g, '#0a2450', x + 44 + i, y - i * 0.9 - 2, 2, 5 + i * 0.5);
        disc(g, '#5a8ac0', x - 8, y + 9, 32, 6);
        R(g, '#fff', x - 34, y - 3, 2, 2);
      });
    }
    // light and spray on the water
    for (let i = 0; i < 44; i++) {
      const L = i & 1,
        x0 = hash(i + 20) * 262,
        u = x0 / 276,
        top = 18 + u * 104,
        bot = 294 - u * 84,
        y = top + ((hash(i + 31) * (bot - top) + c * (0.8 + hash(i))) % (bot - top));
      R(g, i % 4 ? '#8fdcff' : '#ffffff', L ? x0 : W - x0, y, 1, 7 * (1 - u * 0.6));
    }
    for (let x = 0; x < 272; x += 5) {
      const y = 18 + (x / 276) * 104 + Math.sin(c * 0.1 + x * 0.12) * 2.4,
        s = 6 - x / 70;
      for (const X of [x, W - x - s]) {
        R(g, '#ffffff', X, y - s * 0.6, s, s);
        R(g, '#bfeaff', X, y + s * 0.4, s, s * 0.7);
      }
    }
    // Pharaoh's army shows up at the worst possible time
    if (t) {
      const adv = Math.min(1, t / 100) * 120;
      for (let i = 0; i < 5; i++) {
        const gone = t > 150 ? (t - 150) * 3 : 0,
          x = W + 30 - adv - i * 5 + i * 26 + gone,
          y = 268 - (i % 2) * 7 - (t > 110 ? hop(c, i) : 0);
        if (x < W + 40) npc(g, 'egypt', t > 100 ? 'panic' : 'w' + (((c >> 2) + i) & 7), x, y, t > 100 ? 1 : -1, 0.15);
      }
    }
  },
  babel(g, c, sim) {
    const t = hzOf(sim, 'babble'),
      mad = t > 100;
    for (let i = 0; i < 7; i++) {
      const x = ((hash(i) * 800 + c * (0.12 + hash(i + 3) * 0.2)) % 800) - 80,
        y = 40 + hash(i + 7) * 150;
      alpha(g, 0.75, () => {
        disc(g, '#ffffff', x, y, 26, 6);
        disc(g, '#ffffff', x + 12, y - 5, 15, 6);
        disc(g, '#d0e0f4', x, y + 4, 22, 3);
      });
    }
    for (let i = 0; i < 3; i++) dove(g, ((c * 0.7 + i * 190) % 760) - 60, 70 + i * 26 + Math.sin(c * 0.03 + i) * 8, c + i * 5);
    // crane
    const a = Math.sin(c * 0.012) * (mad ? 0.9 : 0.35),
      px = 470,
      py = 66;
    line(g, '#5a3a24', 486, 206, 486, 60, 4);
    line(g, '#8a5c38', 500, 74, 396, 56, 3);
    line(g, '#5a3a24', 486, 100, 440, 64, 2);
    const bx = px - 66 + Math.sin(a) * 50,
      by = py - 6 + Math.cos(a) * 54;
    line(g, '#e8d8b0', px - 66, py - 6, bx, by);
    R(g, '#7e4c34', bx - 11, by, 22, 14);
    R(g, '#e0a870', bx - 11, by, 22, 3);
    // masons at work, until nobody can understand anybody
    const men = [
      ['mason1', 176, 258, 1],
      ['mason2', 256, 256, 1],
      ['mason3', 330, 258, -1],
      ['mason1', 408, 256, -1],
      ['mason2', 462, 258, -1],
    ];
    men.forEach(([id, x, y, d], i) => {
      const walk = (c + i * 90) % 480,
        w = !mad && walk < 240 && i % 2 === 0,
        X = x + (w ? (walk < 120 ? walk : 240 - walk) * 0.3 * d : 0),
        D = w && walk >= 120 ? -d : d;
      npc(
        g,
        id,
        mad ? (((c >> 4) + i) & 1 ? 'panic' : 'point') : w ? 'w' + ((c >> 3) & 7) : i & 1 ? 'talk' : 'carry',
        X,
        y - (mad ? hop(c, i) * 0.6 : 0),
        D,
        0.46,
      );
      if (!mad && !(i & 1) && !w) {
        R(g, '#6a3420', X - 8, y - 52, 16, 8);
        R(g, '#d88a54', X - 8, y - 52, 16, 2);
      }
      if (mad || (i & 1 && (c + i * 50) % 200 < 100)) {
        R(g, '#12080f', X - 13, y - 66, 27, 14);
        R(g, '#ffffff', X - 12, y - 65, 25, 12);
        R(g, '#ffffff', X - 1, y - 53, 3, 3);
        for (let k = 0; k < 3; k++)
          glyph(
            g,
            mad ? i * 7 + k + (c >> 4) : k + 2,
            X - 10 + k * 8,
            y - 62,
            mad ? ['#d02a22', '#7747cc', '#2f6ad8'][(k + i) % 3] : '#4a3a4a',
          );
      }
    });
    if (t) {
      const u = Math.min(1, t / 60, (470 - t) / 40);
      lite(g, 0.22 * Math.max(0, u), () => {
        g.fillStyle = '#ffe8b0';
        for (const k of [1, 0.5]) {
          g.beginPath();
          g.moveTo(320 - 40 * k, 0);
          g.lineTo(320 + 40 * k, 0);
          g.lineTo(320 + 170 * k, 294);
          g.lineTo(320 - 170 * k, 294);
          g.fill();
        }
      });
      if (mad)
        for (let i = 0; i < 26; i++) {
          const y = (hash(i + 3) * 300 + c * (0.6 + hash(i))) % 300;
          glyph(g, i + (c >> 5), 60 + hash(i + 12) * 520, y, ['#fff', '#ffe14a', '#c08bff', '#8fdcff'][i % 4]);
        }
    }
  },
  whale(g, c, sim) {
    const t = hzOf(sim, 'gulp'),
      warn = t > 0 && t < 130;
    const p = Math.sin(c * (warn ? 0.2 : 0.035));
    alpha(g, 0.1 + 0.07 * p, () => R(g, warn ? '#ff3a5a' : '#ff8a9a', 0, 0, W, 268));
    // daylight whenever it opens wide
    const open = Math.max(0, Math.sin(c * 0.008) - 0.3) + (t > 320 && t < 365 ? 1.2 : 0);
    if (open > 0) {
      lite(g, Math.min(0.8, open), () => {
        disc(g, '#8ad0f0', 320, 170, 36 * Math.min(1.3, open + 0.3), 18 * open);
        disc(g, '#ffffff', 320, 170, 22 * Math.min(1.3, open + 0.3), 9 * open);
      });
      for (let i = 0; i < 9; i++) R(g, '#f0e4d0', 288 + i * 8, 170 - 18 * Math.min(1, open), 4, 6);
    }
    // the dangly bit
    const sw = Math.sin(c * 0.05) * 5 + (warn ? Math.sin(c * 0.9) * 4 : 0);
    line(g, '#c8506a', 320, 84, 320 + sw, 112, 5);
    disc(g, '#e07888', 322 + sw, 118, 7, 9);
    disc(g, '#ffb0b0', 320 + sw, 115, 3, 4);
    // drips and bubbles
    for (let i = 0; i < 12; i++) {
      const x = hash(i + 2) * W,
        y = (hash(i) * 240 + c * 1.6) % 270;
      R(g, '#8ad8b8', x, y, 1, 4);
    }
    for (let i = 0; i < (warn ? 30 : 10); i++) {
      const u = (hash(i) + c * (warn ? 0.02 : 0.006)) % 1,
        x = hash(i + 14) * W;
      disc(g, '#8ad8b8', x + Math.sin(c * 0.1 + i) * 2, 350 - u * 78, 1 + u * 3);
    }
    for (let x = 0; x < W; x += 8) R(g, '#a8f0cc', x, 268 + Math.sin(c * 0.06 + x * 0.05) * 2, 6, 1);
    // Jonah, regretting things
    R(g, '#5a3626', 214, 254, 40, 7);
    R(g, '#8a5c38', 214, 254, 40, 2);
    const up = t > 120 && t < 360 ? 26 * Math.min(1, (t - 120) / 60, (360 - t) / 30) : Math.sin(c * 0.05) * 1.5;
    npc(g, 'jonah', t ? 'panic' : c % 500 < 330 ? 'kneel' : 'shake', 232, 255 - up, 1, 0.14);
    if (!t) {
      R(g, '#f7f1d8', 248, 246 - up, 3, 8);
      lite(g, 0.25 + 0.05 * hash(c >> 2), () => disc(g, '#ffb04a', 249, 243 - up, 26, 20));
      R(g, '#ffe14a', 249, 242 - up - ((c >> 2) & 1), 2, 4);
    }
    fish(g, 90 + ((c * 0.4) % 460), 288 + Math.sin(c * 0.05) * 4, 1, '#ffb04a');
  },
  den(g, c, sim) {
    const t = hzOf(sim, 'lions');
    lite(g, 0.1 + 0.015 * Math.sin(c * 0.02), () => {
      g.fillStyle = '#d8e8ff';
      g.beginPath();
      g.moveTo(256, 24);
      g.lineTo(384, 24);
      g.lineTo(440, 294);
      g.lineTo(200, 294);
      g.fill();
    });
    for (let i = 0; i < 22; i++)
      R(g, '#e8dcc0', 230 + ((hash(i) * 180 + c * 0.08) % 180), 40 + ((hash(i + 5) * 230 + c * 0.15) % 230), 1, 1);
    // the king looks in now and then, worried sick
    const k = c % 900;
    if (k < 420) {
      const u = Math.min(1, k / 40, (420 - k) / 40);
      g.save();
      g.beginPath();
      g.rect(240, 0, 160, 34);
      g.clip();
      npc(g, 'king2', t || k > 200 ? 'panic' : 'talk', 356, 66 - u * 14, -1, 0.35);
      g.restore();
    }
    // eyes in the caves
    for (const [i, x] of [140, 500].entries())
      for (let j = 0; j < 3; j++) {
        const o = hash(i * 5 + j),
          hot = t > 0 && t < 130;
        if (!hot && (c + o * 400) % 260 < 12) continue;
        const X = x - 22 + j * 18 + Math.sin(c * 0.01 + j * 2) * 3,
          Y = 230 + o * 22;
        for (const d of [0, 6]) {
          R(g, hot ? '#ff3a1e' : '#ffcf45', X + d, Y, 3, hot ? 3 : 2);
          R(g, '#fff6b0', X + d + 1, Y, 1, 1);
        }
      }
    // Daniel, completely fine
    animal(g, 'lion', -3, 322, 270, 1, 0.8);
    npc(g, 'daniel', 'sleep', 336, 264 + Math.sin(c * 0.04), 1, 0.08);
    for (let i = 0; i < 3; i++) {
      const u = (c * 0.008 + i / 3) % 1;
      alpha(g, 1 - u, () => {
        const x = 296 - u * 16 + Math.sin(u * 8) * 3,
          y = 234 - u * 34,
          s = 3 + u * 4;
        R(g, '#fff', x, y, s, 1);
        line(g, '#fff', x + s - 1, y, x, y + s);
        R(g, '#fff', x, y + s, s, 1);
      });
    }
  },
  furnace(g, c, sim) {
    const t = hzOf(sim, 'flames'),
      hot = t ? Math.min(1, t / 60) : 0;
    for (let i = 0; i < 7; i++)
      fire(
        g,
        190 + i * 38,
        284,
        40,
        (52 + hash(i + 3) * 40) * (1 + hot * 0.7) * (0.9 + 0.1 * Math.sin(c * 0.08 + i * 2)),
        c + i * 3,
        i * 40,
      );
    lite(g, 0.1 + 0.05 * hash(c >> 3) + hot * 0.1, () => {
      disc(g, '#ff6a1e', 320, 220, 230, 120);
    });
    alpha(g, 0.42, () => R(g, '#1c0406', 164, 60, 312, 230)); // keeps the scenery fire well behind the dangerous kind
    // three men not on fire, and when it gets hottest, a fourth
    const men = ['shad', 'mesh', 'abed'];
    men.forEach((id, i) => {
      const x = 262 + i * 52 + Math.sin(c * 0.01 + i * 2) * 5,
        k = (c + i * 160) % 480;
      npc(g, id, k < 150 ? 'talk' : k < 260 ? 'fold' : k < 380 ? 'cheer' : 'point', x, 278, i === 2 ? -1 : 1, 0.1);
    });
    if (hot) {
      const a = Math.min(1, t / 80, (560 - t) / 30);
      lite(g, 0.4 * Math.max(0, a), () => {
        disc(g, '#fff2c0', 366, 252, 34, 42);
        disc(g, '#ffffff', 366, 252, 20, 32);
      });
      alpha(g, 0.9 * Math.max(0, a), () => {
        const s = npc(g, 'jesus', 'gift', 366, 278, -1);
        g.globalAlpha *= 0.55;
        g.save();
        g.translate(366, 278);
        g.scale(-1, 1);
        g.drawImage(s.solid('#fff6d0'), -56, -88);
        g.restore();
      });
    }
    alpha(g, 0.55, () => fire(g, 184, 288, 272, 16, c, 9));
    // Nebuchadnezzar at the window, counting again
    g.save();
    g.beginPath();
    g.rect(525, 85, 66, 54);
    g.clip();
    npc(g, 'neb', hot ? 'panic' : c % 400 < 200 ? 'fold' : 'point', 562, 156, -1, 0.1);
    g.restore();
    for (let i = 0; i < 5; i++) R(g, '#5a4e50', 530 + i * 13, 85, 2, 54);
    if (hot && (c >> 4) & 1) big(g, '4?!', 558, 64, 1);
    for (let i = 0; i < 30 + hot * 30; i++) {
      const u = (hash(i) + c * (0.003 + hash(i + 2) * 0.004)) % 1;
      R(g, i & 1 ? '#ffd23f' : '#ff7a1e', hash(i + 5) * W + Math.sin(u * 9 + i) * 10, 330 - u * 320, 2, 2);
    }
  },
};
// water with a bright edge: x range is the body, `lip` the side the foam is on
const body = (g, x, w, y, a, cols) => {
  alpha(g, a, () => {
    R(g, cols[1], x, y, w, H - y);
    R(g, cols[0], x, y, w, Math.max(0, H - y) * 0.35);
  });
};
export function drawFront(g, sim, c) {
  if (front3[sim.map]) return front3[sim.map](g, sim, c);
  const h = sim.hz,
    F = sim.floor[0];
  if (sim.map === 'redsea') {
    const e = seaEdge(sim.sea),
      rough = sim.sea > 0 || h.kind === 'walls' ? 2 : 1;
    for (const s of [0, 1]) {
      const X = (x, w) => (s ? W - x - w : x);
      alpha(g, 0.62, () => {
        for (let y = 28; y < H; y += 4) {
          const l = e + Math.sin(y * 0.09 + c * 0.09) * 4 * rough + Math.sin(y * 0.031 - c * 0.05) * 3 * rough;
          R(g, y < 120 ? '#2f8fd0' : y < 220 ? '#1f6cb4' : '#154c8c', X(-20, l + 20), y, l + 20, 4);
        }
      });
      for (let y = 28; y < H; y += 4) {
        const l = e + Math.sin(y * 0.09 + c * 0.09) * 4 * rough + Math.sin(y * 0.031 - c * 0.05) * 3 * rough;
        R(g, '#ffffff', X(l - 3, 4), y, 4, 4);
        R(g, '#a8e8ff', X(l - 7, 4), y, 4, 4);
        if (hash(y + (c >> 3)) > 0.8) R(g, '#ffffff', X(l + 2 + hash(y + c) * 7 * rough, 2), y, 2, 2);
      }
      for (let i = 0; i < 6 + sim.sea * 14; i++) {
        const y = 30 + ((hash(i + s * 40) * 320 + c * 3) % 320);
        R(g, '#8fdcff', X(hash(i + 9) * (e - 12), 1), y, 1, 12);
      }
      if (sim.sea > 0.3) fish(g, X(e * 0.5 + Math.sin(c * 0.04) * 30, 0), 130 + Math.sin(c * 0.06) * 30, s ? -1 : 1, '#ffb04a');
    }
    if (h.kind === 'walls' && h.t < 110 && (h.t >> 3) & 1)
      for (const x of [F.x, W - 196]) alpha(g, 0.35, () => R(g, '#ff3018', x, 60, 196 - F.x, F.y - 60));
  } else if (sim.map === 'whale') {
    if (h.kind === 'gulp' && h.t < 120 && (h.t >> 3) & 1) alpha(g, 0.4, () => R(g, '#ff3018', 0, F.y - 36, W, 36));
    if (sim.water > 0) {
      const y = waterY(sim.water);
      body(g, -20, W + 40, y, 0.62, ['#4ab890', '#1c6a68']);
      for (let x = -4; x < W + 4; x += 6) {
        const k = Math.sin(x * 0.05 + c * 0.13) * 4 + Math.sin(x * 0.021 - c * 0.08) * 3;
        R(g, '#eafff2', x, y + k - 2, 6, 3);
        R(g, '#8af0c0', x, y + k + 1, 6, 3);
      }
      for (let i = 0; i < 40; i++) {
        const u = (hash(i) + c * 0.012) % 1;
        disc(g, '#c0ffe0', hash(i + 4) * W, H - u * (H - y), 1 + hash(i + 8) * 2);
      }
    }
  } else if (sim.map === 'furnace' && h.kind === 'flames' && h.vents) {
    const w = F.w / VENTS;
    for (const i of h.vents) {
      const cx = F.x + w * (i + 0.5),
        q = (h.t - 70) % 120;
      if (h.fire) {
        const u = Math.min(1, h.fire / 6, (45 - h.fire) / 8);
        lite(g, 0.25 * u, () => R(g, '#ff6a1e', cx - 50, F.y - 104, 100, 104));
        alpha(g, 0.92, () => fire(g, cx - 42, F.y + 2, 84, 100 * u, c, i * 50));
      } else {
        const u = q / 60;
        lite(g, 0.2 + 0.5 * u * ((c >> 2) & 1 ? 1 : 0.6), () => {
          R(g, '#ff3a10', cx - 42, F.y - 4, 84, 10);
          R(g, '#ff6a1e', cx - 42, F.y - 84 * u, 84, 84 * u);
        });
        for (let k = 0; k < 5; k++) fire(g, cx - 40 + k * 17, F.y + 1, 12, 5 + 12 * u, c + k, k * 9);
      }
    }
  }
}
