// Animated backgrounds, floors and platforms for the first three maps (the rest are in stageart2.js).
import { art, grad, R, line, disc, circle, hash, outlined } from './gfx.js';
import { sprite, beast, pose, OX, OY } from './rig.js';
import { FLEX, RUN } from './anims.js';
import { bolt } from './sigs.js';
import { STAGES, W, H } from '../core/stages.js';
import { ART2 as A2, back2 as B2 } from './stageart2.js';
import { ART3, back3 } from './stageart3.js';
import { drawShip } from './stageart4.js';
import { rot } from './gfx.js';
const P = pose;
const memo = {};
export const once = (k, f) => (memo[k] ||= f());
const N = {
  stand: P({ lean: 0, bs: 0, be: 20, fs: 10, fe: 30, bh: -6, bk: 4, fh: 8, fk: 6 }),
  talk: P({ lean: 2, bs: 0, be: 30, fs: 60, fe: 70, bh: -6, bk: 4, fh: 8, fk: 6, mouth: 1 }),
  point: P({ lean: 6, bs: 0, be: 30, fs: 86, fe: 4, bh: -6, bk: 4, fh: 8, fk: 6, mouth: 1 }),
  fold: P({ lean: -2, bs: 30, be: 100, fs: 36, fe: 104, bh: -6, bk: 4, fh: 8, fk: 6 }),
  shake: P({ lean: -2, head: -10, bs: 30, be: 100, fs: 36, fe: 104, bh: -6, bk: 4, fh: 8, fk: 6, eyes: 0 }),
  kneel: P({ lean: 22, head: 20, bh: -10, bk: 100, fh: 80, fk: 90, bs: 40, be: 80, fs: 50, fe: 80, eyes: 0 }),
  kneel2: P({ lean: 26, head: 24, bh: -10, bk: 100, fh: 80, fk: 90, bs: 50, be: 60, fs: 70, fe: 30 }),
  panic: P({ lean: 0, bs: -150, be: 20, fs: 150, fe: -10, mouth: 2, eyes: 2 }),
  sleep: P({ lean: -70, head: -10, bh: 50, bk: 40, fh: 66, fk: 60, bs: -60, be: 150, fs: 20, fe: 40, eyes: 0 }),
  carry: P({ lean: -6, bs: 150, be: 20, fs: 160, fe: 10, bh: -14, bk: 10, fh: 16, fk: 8 }),
  cheer: P({ lean: -4, bs: -140, be: 10, fs: 150, fe: 10, mouth: 1, bh: -6, bk: 4, fh: 8, fk: 6 }),
  push: P({ lean: 0, head: 14, bs: -92, be: 6, fs: 92, fe: 6, bh: -26, bk: 18, fh: 30, fk: 20, eyes: 0 }),
  push2: P({ lean: 0, head: -12, bs: -98, be: 4, fs: 98, fe: 4, bh: -34, bk: 34, fh: 38, fk: 36, mouth: 2 }),
  sit: P({ lean: 0, bs: 20, be: 50, fs: 40, fe: 50, bh: 70, bk: 80, fh: 84, fk: 84 }),
  gift: P({ lean: 6, bs: 50, be: 60, fs: 56, fe: 50 }),
  whip: P({ lean: 24, bs: 40, be: 80, fs: 150, fe: 20, mouth: 2, bh: -30, bk: 30, fh: 34, fk: 20 }),
  whip2: P({ lean: 34, bs: 20, be: 80, fs: 50, fe: 10, mouth: 2, bh: -30, fh: 40, fk: 30 }),
};
const wlk = (i) => {
  const r = RUN[i & 7];
  return P({ lean: 4, bh: r.bh * 0.5, bk: r.bk * 0.5, fh: r.fh * 0.5, fk: r.fk * 0.5, bs: 0, be: 30, fs: 30, fe: 60 });
};
export function npc(g, id, key, x, y, face = 1, tint = 0) {
  const p = key.startsWith('w') && key.length < 3 ? wlk(+key[1]) : N[key];
  const s = sprite(id, 'n' + key, p);
  g.save();
  g.translate(Math.round(x), Math.round(y));
  if (face < 0) g.scale(-1, 1);
  g.drawImage(s.c, -OX, -OY);
  if (tint) {
    g.globalAlpha = tint;
    g.drawImage(s.solid('#0c0a1e'), -OX, -OY);
  }
  g.restore();
  return s;
}
export const animal = (g, k, ph, x, y, face, dim = 0) => {
  // dimmed copies are cached: canvas filters are far too slow to run every frame
  const s = once(`an${k}${ph}|${dim}`, () => {
    const b = beast(k, ph).c;
    return art(b.width, b.height, (q) => {
      q.drawImage(b, 0, 0);
      if (!dim) return;
      q.globalCompositeOperation = 'source-atop';
      q.globalAlpha = 1 - dim;
      R(q, '#000', 0, 0, b.width, b.height);
    });
  });
  g.save();
  g.translate(Math.round(x), Math.round(y));
  if (face < 0) g.scale(-1, 1);
  g.drawImage(s, -OX, -OY);
  g.restore();
};
export const rock = (g, x, y, w, h, c, seed, top) => {
  // cracked stone body
  R(g, c[1], x, y, w, h);
  for (let i = 0; i < (w * h) / 34; i++) {
    const px = x + hash(seed + i) * w,
      py = y + hash(seed + i + 500) * h,
      k = hash(seed + i + 900);
    R(g, k > 0.66 ? c[2] : k > 0.33 ? c[0] : c[1], px, py, 2 + k * 9, 1 + hash(i + seed) * 3);
  }
  for (let i = 0; i < w / 22; i++) {
    let px = x + hash(seed + i * 3) * w,
      py = y + 2;
    for (let j = 0; j < 9 && py < y + h; j++) {
      const nx = px + (hash(seed + i * 9 + j) - 0.5) * 12,
        ny = py + 5;
      line(g, c[3], px, py, Math.max(x, Math.min(x + w - 1, nx)), ny);
      px = nx;
      py = ny;
    }
  }
  if (top) {
    R(g, top[1], x, y, w, 4);
    R(g, top[0], x, y, w, 2);
    for (let i = 0; i < w / 5; i++)
      R(g, top[hash(seed + i) > 0.5 ? 1 : 0], x + hash(i + seed) * (w - 3), y + 3 + hash(i) * 2, 3, 1);
  }
};
export const fadeDown = (g, x, y, w, h, col) => {
  for (let j = 0; j < h; j++) {
    g.globalAlpha = (j / h) ** 1.5 * 0.92;
    g.fillStyle = col;
    g.fillRect(x, y + j, w, 1);
  }
  g.globalAlpha = 1;
};
export const edges = (g, w, h) => {
  R(g, '#12080f', 0, 0, 1, h);
  R(g, '#12080f', w - 1, 0, 1, h);
  R(g, '#12080f', 0, 0, w, 1);
};

const ART = {
  golgotha: {
    back: () =>
      art(W, H, (g) => {
        grad(g, 0, 0, W, 232, ['#120818', '#2a0f2a', '#5a1a30', '#9a3328', '#d86a30', '#f0a850']);
        disc(g, '#ffdf9a', 330, 196, 30);
        disc(g, '#fff3c8', 330, 196, 24);
        for (let k = 0; k < 3; k++) {
          const c = ['#6a2438', '#4c1830', '#341226'][k];
          for (let x = 0; x < W; x += 2) {
            const y = 176 + k * 15 + Math.sin(x * 0.013 + k * 2) * 12 + Math.sin(x * 0.041 + k) * 5;
            R(g, c, x, y, 2, 90);
          }
        }
        for (let x = 20; x < 170; x += 1) {
          const t = 190 - (x % 12 < 7 ? 4 : 0);
          R(g, '#241020', x, t, 1, 50);
        }
        R(g, '#241020', 60, 166, 26, 40);
        disc(g, '#241020', 73, 166, 13, 10);
        R(g, '#241020', 130, 172, 14, 40);
        for (let i = 0; i < 14; i++) R(g, '#ffb04a', 28 + hash(i) * 130, 196 + hash(i + 3) * 12, 2, 2);
        for (let x = 210; x < 460; x++) {
          const u = (x - 335) / 125,
            y = 206 - Math.round((1 - u * u) * 40 + Math.sin(x * 0.3) * 1.5);
          R(g, '#1c0b18', x, y, 1, 80);
        } // the hill
        for (const [x, y, s] of [
          [282, 180, 0.82],
          [335, 168, 1.1],
          [388, 180, 0.82],
        ]) {
          R(g, '#12060f', x - 1.5, y - 44 * s, 4, 46 * s);
          R(g, '#12060f', x - 14 * s, y - 34 * s, 28 * s + 1, 4);
        }
        grad(g, 0, 232, W, 128, ['#3c1a22', '#2c121c', '#1a0a14', '#0c050c', '#060208']);
        for (let i = 0; i < 260; i++) {
          const y = 234 + hash(i) * 46;
          R(g, hash(i + 4) > 0.5 ? '#5a2a2c' : '#22101a', hash(i + 8) * W, y, 3 + (hash(i) * 14 * (y - 220)) / 50, 1);
        }
        for (let i = 0; i < 16; i++) {
          const x = hash(i + 70) * W,
            y = 238 + hash(i + 30) * 34;
          disc(g, '#241018', x, y, 6 + hash(i) * 6, 4);
          disc(g, '#5a2c2e', x - 1, y - 1, 4 + hash(i) * 4, 2);
        }
      }),
    clouds: () =>
      art(W * 2, 130, (g) => {
        for (let L = 0; L < 3; L++)
          for (let i = 0; i < 26; i++) {
            const x = hash(i + L * 40) * W * 2,
              y = 14 + L * 26 + hash(i + 90 + L) * 24,
              r = 26 + hash(i + 7) * 44;
            for (const ox of [0, -W * 2, W * 2]) {
              disc(g, ['#1a0c1e', '#2c1226', '#451a2c'][L], x + ox, y, r, r * 0.26);
              disc(g, ['#2a1228', '#451a2e', '#6e2830'][L], x + ox, y + r * 0.12, r * 0.7, r * 0.1);
            }
          }
      }),
    floor: (w, h, i) =>
      art(w, h, (g) => {
        rock(g, 0, 0, w, h, ['#4a2c2c', '#6b4238', '#8a5a48', '#24121a'], i * 77 + 5, ['#e0a878', '#b0755a']);
        fadeDown(g, 0, 16, w, h - 16, '#0a040a');
        if (i === 2) {
          for (const [x, y, r] of [
            [34, 34, 10],
            [66, 34, 10],
          ]) {
            disc(g, '#12060f', x, y, r, 9);
          }
          R(g, '#12060f', 47, 46, 7, 7);
          for (let k = 0; k < 6; k++) R(g, '#12060f', 30 + k * 7, 60, 4, 9);
        }
        R(g, '#12080f', 0, 0, w, 1);
      }),
    plat: (w) =>
      art(w, 14, (g) => {
        rock(g, 1, 1, w - 2, 9, ['#4a2c2c', '#6b4238', '#8a5a48', '#24121a'], w, ['#e0a878', '#b0755a']);
        for (let i = 0; i < w - 4; i += 3) R(g, '#3c2226', 2 + i, 10, 3, hash(i) * 4);
        edges(g, w, 10);
      }),
  },
  temple: {
    back: () =>
      art(W, H, (g) => {
        grad(g, 0, 0, W, 258, ['#3a2030', '#6a3a34', '#a8663c', '#c88a4a', '#a8683c']);
        for (let y = 20; y < 250; y += 18)
          for (let x = ((y / 18) & 1) * 20 - 20; x < W; x += 40) {
            R(g, hash(x + y) > 0.5 ? '#a8683c' : '#96583a', x, y, 39, 17);
            R(g, '#c08050', x, y, 39, 1);
          }
        R(g, '#3c1c28', 236, 34, 168, 216);
        for (let x = 0; x < 160; x++) {
          const c = ['#4a2f9a', '#7a2f8a', '#b02a3c'][Math.floor(x / 9) % 3];
          R(g, c, 240 + x, 40, 1, 208);
          if (x % 9 === 2) R(g, '#ffffff33', 240 + x, 40, 2, 208);
          if (x % 9 === 7) R(g, '#00000044', 240 + x, 40, 2, 208);
        }
        R(g, '#ffcf45', 236, 32, 168, 5);
        R(g, '#a86a10', 236, 37, 168, 2);
        for (let i = 0; i < 20; i++) R(g, '#ffcf45', 241 + i * 8, 242, 4, 6);
        for (let k = 0; k < 2; k++) {
          const x = 285 + k * 70;
          R(g, '#ffcf45', x - 9, 90, 18, 3);
          disc(g, '#ffcf45', x, 108, 9, 11);
          disc(g, '#b02a3c', x, 108, 5, 7);
        }
        const mx = 320,
          my = 226;
        g.fillStyle = '#ffcf45';
        for (let r = 10; r <= 34; r += 12)
          for (let a = 0; a <= 24; a++) {
            const q = (a / 24) * Math.PI;
            R(g, '#ffcf45', mx + Math.cos(q) * r - 1, my - 40 + Math.sin(q) * r * 0.8, 3, 3);
          }
        R(g, '#ffcf45', mx - 1, my - 46, 4, 62);
        R(g, '#a86a10', mx - 12, my + 14, 26, 5);
        for (const x of [22, 124, 214, 426, 516, 618]) {
          const w = 30;
          for (let i = 0; i < w; i++) {
            const s = Math.sin((i / w) * Math.PI),
              c =
                i % 6 < 1
                  ? '#a89a90'
                  : s > 0.85 && i < w * 0.6
                    ? '#fff6e4'
                    : s > 0.5
                      ? '#e8d8c4'
                      : s > 0.25
                        ? '#c0aa9c'
                        : '#8a7470';
            R(g, c, x - w / 2 + i, 46, 1, 200);
          }
          R(g, '#f4e6d0', x - 21, 34, 42, 8);
          R(g, '#ffcf45', x - 19, 42, 38, 4);
          R(g, '#a86a10', x - 19, 45, 38, 1);
          R(g, '#e8d8c4', x - 20, 244, 40, 8);
          R(g, '#a89a90', x - 20, 250, 40, 3);
        }
        R(g, '#e8d8c4', 0, 22, W, 12);
        R(g, '#ffcf45', 0, 30, W, 3);
        for (let x = 4; x < W; x += 16) R(g, '#c0aa9c', x, 24, 8, 4);
        grad(g, 0, 252, W, 40, ['#8a6458', '#6a4648', '#4a2e3a']);
        for (let i = -14; i < 15; i++) line(g, '#3a2230', 320 + i * 26, 252, 320 + i * 44, 292);
        for (const y of [258, 268, 281]) R(g, '#3a2230', 0, y, W, 1);
        grad(g, 0, 292, W, 68, ['#2a1626', '#160a18', '#08040c']);
      }),
    floor: (w, h) =>
      art(w, h, (g) => {
        R(g, '#cfc2b8', 0, 0, w, h);
        for (let x = 0; x < w; x += 32) {
          R(g, hash(x) > 0.5 ? '#e4d8cc' : '#d8cabc', x, 0, 31, 12);
          R(g, '#fffaf0', x, 0, 31, 2);
        }
        R(g, '#ffcf45', 0, 12, w, 4);
        R(g, '#a86a10', 0, 15, w, 1);
        for (let y = 16; y < h; y += 14)
          for (let x = -((y / 14) & 1) * 18; x < w; x += 36) {
            R(g, hash(x + y) > 0.5 ? '#a89488' : '#988478', x, y, 35, 13);
            R(g, '#c0aea0', x, y, 35, 1);
          }
        fadeDown(g, 0, 20, w, h - 20, '#08040c');
        edges(g, w, h);
      }),
    plat: (w) =>
      art(w, 14, (g) => {
        R(g, '#e8dccf', 0, 0, w, 7);
        R(g, '#fffaf0', 0, 1, w, 2);
        R(g, '#ffcf45', 0, 7, w, 3);
        R(g, '#a86a10', 0, 9, w, 1);
        for (let i = 6; i < w - 8; i += 14) R(g, '#a89488', i, 10, 8, 3);
        edges(g, w, 10);
      }),
  },
  manger: {
    back: () =>
      art(W, H, (g) => {
        grad(g, 0, 0, W, 240, ['#060a26', '#0c1644', '#16286c', '#2c4a94', '#5a78b4']);
        for (let i = 0; i < 150; i++) R(g, hash(i) > 0.8 ? '#ffffff' : '#8fa8e8', hash(i + 1) * W, hash(i + 2) * 190, 1, 1);
        for (let k = 0; k < 2; k++)
          for (let x = 0; x < W; x++) {
            const y = 200 + k * 16 + Math.sin(x * 0.014 + k * 3) * 14;
            R(g, ['#142450', '#0e1a3c'][k], x, y, 1, 80);
          }
        for (let i = 0; i < 15; i++) {
          const x = 170 + hash(i) * 300,
            y = 200 + hash(i + 5) * 14,
            w = 9 + hash(i + 2) * 10;
          R(g, '#0a1230', x, y - 8, w, 22);
          R(g, '#ffcf6a', x + 3, y - 4, 2, 3);
        }
        // the open barn: posts, beams, thatch
        grad(g, 0, 246, W, 48, ['#5a3c22', '#46301e', '#2c1e18']);
        for (let i = 0; i < 300; i++)
          R(g, ['#c98f22', '#8f6010', '#efc24c'][i % 3], hash(i + 20) * W, 250 + hash(i + 60) * 40, 5, 1);
        grad(g, 0, 294, W, 66, ['#1c1218', '#100a14', '#06040a']);
        const wood = (x, y, w, h) => {
          R(g, '#4a2c18', x, y, w, h);
          if (h > w) {
            R(g, '#7a4c2a', x + 2, y, w * 0.4, h);
            for (let j = 0; j < h; j += 9) R(g, '#341c10', x + 2 + hash(j + x) * (w - 6), y + j, 1, 7);
          } else {
            R(g, '#7a4c2a', x, y + 1, w, h * 0.4);
            for (let j = 0; j < w; j += 13) R(g, '#341c10', x + j, y + 2 + hash(j) * (h - 4), 9, 1);
          }
          R(g, '#1c0f0a', x, y + h - 1, w, 1);
        };
        for (let x = 0; x < 120; x += 15) {
          wood(x, 60, 14, 190);
          wood(W - 14 - x, 60, 14, 190);
        }
        wood(112, 40, 14, 214);
        wood(514, 40, 14, 214);
        wood(0, 40, W, 13);
        for (let i = 0; i < 44; i++) {
          line(g, '#4a2c18', 126 + i, 98 - i, 126 + i, 92 - i, 4);
          line(g, '#4a2c18', 513 - i, 98 - i, 513 - i, 92 - i, 4);
        }
        for (let y = 0; y < 40; y += 3)
          for (let x = 0; x < W; x += 5)
            R(g, ['#a87a24', '#c99a3a', '#8a5f1c', '#6e4a18'][Math.floor(hash(x * 3 + y) * 4)], x, y + hash(x) * 3, 4, 4);
        for (let x = 0; x < W; x += 4) R(g, '#8a5f1c', x, 38, 2, 3 + hash(x) * 8);
        for (const x of [60, 580]) {
          R(g, '#12080f', x, 53, 1, 26);
          R(g, '#7a4a08', x - 4, 79, 9, 12);
        }
      }),
    floor: (w, h) =>
      art(w, h, (g) => {
        rock(g, 0, 0, w, h, ['#4a3220', '#66452a', '#7e5836', '#2a1a12'], 31, ['#e8c060', '#b48a34']);
        for (let i = 0; i < w * 1.1; i++)
          R(g, ['#ffe07a', '#c98f22', '#efc24c'][i % 3], hash(i) * (w - 6), hash(i + 9) * 6, 3 + hash(i + 4) * 4, 1);
        fadeDown(g, 0, 18, w, h - 18, '#08050a');
        edges(g, w, h);
      }),
    plat: (w) =>
      art(w, 16, (g) => {
        R(g, '#8a5a30', 0, 0, w, 10);
        R(g, '#b98248', 0, 1, w, 3);
        R(g, '#5a361c', 0, 8, w, 2);
        for (let i = 0; i < w; i += 24) R(g, '#4a2c18', i, 1, 1, 9);
        for (let i = 0; i < w / 3; i++) R(g, i & 1 ? '#ffe07a' : '#c98f22', hash(i) * (w - 5), hash(i + 5) * 3, 4, 1);
        for (let i = 3; i < w; i += 5) R(g, '#c98f22', i, 9, 1, hash(i) * 6);
        edges(g, w, 10);
      }),
  },
};
const more = (m) => A2[m] || ART3[m],
  moving = (m) => B2[m] || back3[m];
const back = (m) => once(m + 'back', (ART[m] || more(m)).back);
export const floorArt = (m, w, h, i) => once(`${m}f${i}`, () => (ART[m] || more(m)).floor(w, h, i));
export const platArt = (m, w) => once(`${m}p${w}`, () => (ART[m] || more(m)).plat(w));

// c = clock, hz = current hazard {kind,t}, panic = background should freak out
export function drawBack(g, m, c, sim = null) {
  g.drawImage(back(m), 0, 0);
  if (moving(m)) return moving(m)(g, c, sim);
  if (m === 'temple') {
    g.save();
    g.globalAlpha = 0.26;
    R(g, '#140826', 0, 0, W, 292);
    g.restore();
  }
  const hz = sim?.hz?.kind ? sim.hz : null;
  const tk = (a, n = 2) => (c >> a) % n;
  if (m === 'golgotha') {
    const cl = once('gc', ART.golgotha.clouds),
      o = (c * 0.22) % (W * 2);
    g.drawImage(cl, -o, 0);
    g.drawImage(cl, W * 2 - o, 0);
    const f = c % 540;
    if (f < 8 || (f > 14 && f < 19)) {
      g.save();
      g.globalAlpha = 0.28;
      R(g, '#e8d8ff', 0, 0, W, 240);
      g.restore();
      bolt(g, 90 + hash(Math.floor(c / 540)) * 460, 0, 176, Math.floor(c / 540), 1);
    }
    // soldiers casting lots
    npc(g, 'roman', 'kneel2', 58, 262, 1, 0.32);
    npc(g, 'roman', c % 260 < 60 ? 'talk' : 'fold', 108, 260, -1, 0.32);
    npc(g, 'roman', 'kneel', 134, 266, -1, 0.32);
    {
      const q = c % 130;
      for (let i = 0; i < 3; i++)
        R(
          g,
          '#f7f1d8',
          74 + i * 6 + Math.min(q, 30) * 0.3,
          262 - Math.abs(Math.sin((Math.min(q, 30) / 30) * 6.3)) * (q < 30 ? 9 : 0),
          3,
          3,
        );
    }
    line(g, '#3a2028', 20, 262, 24, 206, 1);
    R(g, '#8a93a8', 23, 200, 3, 7);
    npc(g, 'mary', c % 400 < 200 ? 'kneel' : 'kneel2', 520, 260, -1, 0.34);
    npc(g, 'mourn', 'shake', 546, 262, -1, 0.34);
    npc(g, 'mourn', c % 300 < 150 ? 'kneel' : 'fold', 574, 260, -1, 0.34);
    for (let i = 0; i < 26; i++) {
      const x = ((hash(i) * 700 + c * (0.5 + hash(i + 3))) % 700) - 30;
      R(g, i & 1 ? '#c98a6a' : '#7a4a48', x, 200 + hash(i + 6) * 150 + Math.sin(c * 0.02 + i) * 6, 2, 1);
    }
  } else if (m === 'temple') {
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.07 + 0.02 * Math.sin(c * 0.02);
    g.fillStyle = '#ffd890';
    for (const x of [70, 170, 470, 570]) {
      g.beginPath();
      g.moveTo(x, 34);
      g.lineTo(x + 26, 34);
      g.lineTo(x + 96, 292);
      g.lineTo(x + 20, 292);
      g.fill();
    }
    g.restore();
    for (let i = 0; i < 7; i++) {
      const x = 286 + i * 11.6,
        h = 5 + tk(2 + (i % 3)) + hash(i + (c >> 3)) * 3;
      R(g, '#ff8a1e', x - 1, 184 - h, 4, h);
      R(g, '#fff2a0', x, 185 - h * 0.6, 2, h * 0.6);
    }
    const pan = hz?.kind === 'tables' && hz.t > 90;
    const stall = (x, id, d) => {
      npc(
        g,
        id,
        pan ? 'panic' : c % 180 < 100 ? 'talk' : 'point',
        x + (pan ? Math.sin(c * 0.4) * 4 : 0),
        266 - (pan ? Math.abs(Math.sin(c * 0.3)) * 6 : 0),
        d,
        0.2,
      );
      R(g, '#3a2028', x - 26, 252, 56, 3);
      R(g, '#7a4a30', x - 26, 248, 56, 5);
      R(g, '#5a2440', x - 24, 253, 52, 15);
      for (let k = 0; k < 5; k++) R(g, k & 1 ? '#c98a2a' : '#ffcf45', x - 20 + k * 9, 246 - (k % 3), 5, 3 + (k % 3));
      R(g, '#4a2c24', x - 27, 206, 2, 46);
      R(g, '#4a2c24', x + 29, 206, 2, 46);
      for (let k = 0; k < 10; k++) R(g, k & 1 ? '#c0b0a0' : '#8a2f3c', x - 30 + k * 6.4, 200, 7, 9 + (k & 1));
    };
    stall(72, 'changer', 1);
    stall(568, 'changer2', -1);
    const ph = (id, x, y, d, o) =>
      npc(
        g,
        id,
        pan ? 'panic' : (c + o) % 240 < 90 ? 'shake' : (c + o) % 240 < 150 ? 'fold' : 'point',
        x + (pan ? ((((c + o) * 1.4) % 60) - 30) * 0.3 : ((c + o) >> 3) % 2 && (c + o) % 240 < 90 ? 1 : 0),
        y - (pan ? Math.abs(Math.sin((c + o) * 0.3)) * 7 : 0),
        d,
        0.2,
      );
    ph('phar1', 172, 262, 1, 0);
    ph('phar2', 196, 266, 1, 60);
    ph('phar3', 456, 264, -1, 130);
    ph('phar2', 480, 262, -1, 190);
    for (const x of [140, 500]) {
      R(g, '#3a2028', x, 34, 1, 60);
      R(g, '#7a4a30', x - 13, 94, 27, 3);
      R(g, '#241420', x - 12, 97, 25, 22);
      for (const k of [0, 1]) {
        const f = tk(3 - k) * 2;
        if (!pan) {
          disc(g, '#ece6f0', x - 5 + k * 10, 112 - f, 4, 3);
          R(g, '#ece6f0', x - 4 + k * 10, 107 - f, 3, 4);
          if (tk(2)) R(g, '#fff', x - 9 + k * 10, 106 - f, 5, 4);
        }
      }
      for (let i = 0; i < 7; i++) R(g, '#b9814a', x - 12 + i * 4, 97, 1, 22);
      R(g, '#7a4a30', x - 13, 118, 27, 3);
    }
    if (pan)
      for (let i = 0; i < 10; i++) {
        const u = hz.t - 90,
          x = (i & 1 ? 140 : 500) + (hash(i) - 0.5) * u * 7,
          y = 104 - u * (0.6 + hash(i + 2));
        dove(g, x, y, c + i * 3);
      }
    if (hz?.kind === 'tables' && hz.t < 150) {
      // light pours in from the side He is about to enter
      const u = Math.min(1, hz.t / 60, (150 - hz.t) / 40);
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = 0.1 * u;
      for (let i = 1; i < 8; i++) {
        const w = i * 16 * u + Math.sin(c * 0.1 + i) * 3;
        R(g, '#ffd880', hz.dir > 0 ? 0 : W - w, 30, w, 264);
      }
      g.restore();
    }
    for (let i = 0; i < 24; i++)
      R(g, '#ffe8b0', (hash(i) * W + c * 0.1) % W, 60 + (hash(i + 5) * 200 + Math.sin(c * 0.01 + i) * 14), 1, 1);
  } else {
    const warn = hz?.kind === 'stampede';
    const pu = warn ? 1.7 + Math.sin(c * 0.35) * 0.6 : 1 + Math.sin(c * 0.04) * 0.14;
    const sx = 320,
      sy = 82;
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.15 * pu;
    disc(g, warn ? '#ffb060' : '#ffe8a0', sx, sy, 34 * pu);
    disc(g, '#ffe8a0', sx, sy, 20 * pu);
    g.globalAlpha = 0.1 * pu;
    g.fillStyle = '#ffe8a0';
    g.beginPath();
    g.moveTo(sx - 2, sy);
    g.lineTo(sx + 2, sy);
    g.lineTo(sx + 40, 262);
    g.lineTo(sx - 40, 262);
    g.fill();
    g.restore();
    for (let i = 0; i < 30 * pu; i++) {
      const a = 1 - i / (30 * pu);
      R(g, a > 0.5 ? '#fff' : '#ffe07a', sx, sy - i, a > 0.6 ? 2 : 1, 1);
      R(g, a > 0.5 ? '#fff' : '#ffe07a', sx, sy + i * 1.5, a > 0.6 ? 2 : 1, 2);
      R(g, a > 0.5 ? '#fff' : '#ffe07a', sx - i, sy, 1, a > 0.6 ? 2 : 1);
      R(g, a > 0.5 ? '#fff' : '#ffe07a', sx + i, sy, 1, a > 0.6 ? 2 : 1);
      if (i < 11 * pu)
        for (const [u, v] of [
          [1, 1],
          [-1, 1],
          [1, -1],
          [-1, -1],
        ])
          R(g, '#fff2c0', sx + i * u, sy + i * v, 1, 1);
    }
    disc(g, '#fff', sx + 1, sy + 1, 5 * pu);
    // kings and shepherds drift past, in turn
    const cyc = 1500,
      q = c % cyc,
      turn = Math.floor(c / cyc) % 2;
    const go = (id, off, y, k) => {
      const x = turn ? 700 - (q - off) * 0.75 : -60 + (q - off) * 0.75;
      if (x < -80 || x > 720) return;
      const s = npc(g, id, 'w' + ((c >> 3) & 7), x, y, turn ? -1 : 1, 0.42);
      k?.(x, y, turn ? -1 : 1, s);
    };
    g.save(); // they walk by outside, so only the barn opening shows them
    g.beginPath();
    g.rect(126, 0, 388, H);
    g.clip();
    if (Math.floor(c / cyc) % 4 < 2) {
      ['king1', 'king2', 'king3'].forEach((id, i) => {
        go(id, i * 72, 240, (x, y, d) => {
          R(g, '#a86a10', x + d * 10 - 3, y - 24, 8, 7);
          R(g, '#e8b040', x + d * 10 - 3, y - 24, 8, 3);
        });
        const cx = turn ? 700 - (q - i * 72 - 36) * 0.75 : -60 + (q - i * 72 - 36) * 0.75;
        if (cx > -60 && cx < 700) animal(g, 'camel', (c >> 3) & 7, cx, 240, turn ? -1 : 1, 0.55);
      });
    } else {
      ['shep1', 'shep2', 'shep3'].forEach((id, i) =>
        go(id, i * 60, 240, (x, y, d) => {
          line(g, '#6a4020', x + d * 11, y, x + d * 11, y - 42, 2);
          line(g, '#6a4020', x + d * 11, y - 42, x + d * 16, y - 44, 2);
        }),
      );
      for (let i = 0; i < 3; i++) {
        const cx = turn ? 700 - (q - i * 60 - 30) * 0.75 : -60 + (q - i * 60 - 30) * 0.75;
        animal(g, 'sheep', (c >> 3) & 7, cx, 241, turn ? -1 : 1, 0.6);
      }
    }
    g.restore();
    npc(g, 'mary', c % 500 < 250 ? 'kneel' : 'kneel2', 286, 264, 1, 0.12);
    npc(g, 'joseph', c % 600 < 400 ? 'fold' : 'gift', 360, 262, -1, 0.12);
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.16 + 0.04 * Math.sin(c * 0.05);
    disc(g, '#ffd880', 320, 250, 34, 24);
    disc(g, '#fff2c0', 320, 250, 18, 13);
    g.restore();
    line(g, '#5a361c', 304, 268, 334, 252, 3);
    line(g, '#5a361c', 336, 268, 306, 252, 3);
    R(g, '#8a5a30', 302, 250, 36, 6);
    for (let i = 0; i < 16; i++) R(g, i & 1 ? '#ffe07a' : '#c98f22', 302 + i * 2.3, 247 + (i % 3), 2, 5);
    disc(g, '#f4f0ff', 322, 247, 9, 4);
    disc(g, '#e8b088', 312, 245, 3.4);
    const id = (k, x, y, d, o) => animal(g, k, -1 - (((c + o) >> 5) % 2), x + (warn ? Math.sin(c * 0.8 + o) : 0), y, d, 0.72);
    id('cow', 170, 266, 1, 0);
    id('donkey', 226, 262, 1, 40);
    id('sheep', 256, 270, 1, 90);
    id('cow', 474, 264, -1, 70);
    id('donkey', 420, 266, -1, 20);
    id('sheep', 394, 272, -1, 130);
    id('sheep', 140, 272, 1, 60);
    id('sheep', 506, 271, -1, 15);
    for (const x of [60, 580]) {
      const f = hash(c >> 3) * 0.06;
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = 0.14 + f;
      disc(g, '#ff9a30', x, 85, 46);
      disc(g, '#ffd070', x, 85, 24);
      g.restore();
      R(g, '#fff2a0', x - 1, 82, 3, 6);
    }
  }
}
export function dove(g, x, y, c) {
  x = Math.round(x);
  y = Math.round(y);
  R(g, '#c8c0d4', x - 3, y, 7, 3);
  R(g, '#fff', x - 3, y, 6, 2);
  R(g, '#fff', x + 3, y - 2, 3, 3);
  R(g, '#ff9a20', x + 6, y - 1, 1, 1);
  if ((c >> 2) & 1) {
    R(g, '#fff', x - 2, y - 5, 4, 5);
  } else R(g, '#fff', x - 2, y + 2, 4, 4);
}
export function drawStage(g, m, sim) {
  if (m === 'leviathan') return drawShip(g, sim);
  const F = sim ? sim.floor : STAGES[m].floor;
  F.forEach((s, i) => {
    const warn = sim?.hz.kind === 'quake' && sim.hz.t < 160 && sim.hz.segs.includes(s);
    const j = warn ? (sim.clock & 1 ? 1 : -1) : 0;
    const a = floorArt(m, s.w, s.h, i);
    g.drawImage(a, s.x + j, s.y + (s.dy || 0));
    if (warn && (sim.clock >> 3) & 1) {
      g.save();
      g.globalAlpha = 0.65;
      R(g, '#ff3018', s.x, s.y, s.w, 8);
      g.restore();
      for (let k = 0; k < 3; k++)
        line(g, '#12060f', s.x + s.w * (0.2 + k * 0.3), s.y, s.x + s.w * (0.25 + k * 0.3) + 6, s.y + sim.hz.t * 0.3, 2);
    }
  });
  for (const p of sim ? sim.plats : STAGES[m].plats) g.drawImage(platArt(m, p.w), p.x, p.y);
}
export function drawJesus(g, J, c) {
  const w = J.flip > 6 ? 'whip' : J.flip > 0 ? 'whip2' : 'w' + ((c >> 1) & 7);
  const s = npc(g, 'jesus', w, J.x, J.y, J.d);
  const hx = J.x + s.hand[0] * J.d,
    hy = J.y + s.hand[1];
  let px = hx,
    py = hy;
  for (let i = 1; i < 16; i++) {
    const a = J.flip > 6 ? -2.4 + i * 0.16 : J.flip > 0 ? -0.3 + i * 0.05 : 1.2 + Math.sin(c * 0.4 + i * 0.5) * 0.5;
    const nx = px + Math.cos(a) * 3 * J.d,
      ny = py + Math.sin(a) * 3;
    line(g, '#5a3518', px, py, nx, ny, i < 8 ? 2 : 1);
    px = nx;
    py = ny;
  }
}
export function thumb(m, w, h) {
  // cropped to the shape asked for, never squashed
  const sh = Math.min(H - 40, (W * h) / w);
  return once(`th${m}${w}x${h}`, () => {
    const f = art(W, H, (g) => {
      drawBack(g, m, 200);
      drawStage(g, m, null);
    });
    return art(w, h, (g) => {
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = 'high';
      g.drawImage(f, 0, 20 + (H - 40 - sh) * 0.75, W, sh, 0, 0, w, h);
    });
  });
}
