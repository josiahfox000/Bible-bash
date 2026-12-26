// The Tomb, the Garden of Eden and the Temple of Dagon: backgrounds, moving parts, and what is drawn in front.
import { art, grad, R, line, disc, circle, hash } from './gfx.js';
import { npc, animal, once, rock, fadeDown, edges, dove } from './stageart.js';
import { lite, alpha, pit } from './stageart2.js';
import { ART4, back4, front4 } from './stageart4.js';
import { STONE, MARK } from '../core/hazards.js';
import { W, H } from '../core/stages.js';
const hzOf = (sim, k) => (sim?.hz?.kind === k ? sim.hz.t : 0);
const hop = (c, o = 0) => Math.abs(Math.sin(c * 0.3 + o)) * 6;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
// a leafy blob: dark underneath, light on top
const leaves = (g, x, y, w, h, seed, cols = ['#1c5a2a', '#2f8a38', '#56b848', '#a8e070']) => {
  for (let L = 0; L < 3; L++)
    for (let i = 0; i < 16; i++) {
      const a = hash(seed + i) * 6.283,
        r = Math.sqrt(hash(seed + i + 40)) * (1 - L * 0.2);
      disc(g, cols[L], x + Math.cos(a) * w * r, y + Math.sin(a) * h * r - L * h * 0.2, w * 0.27, h * 0.33);
    }
  for (let i = 0; i < w; i++) {
    const a = hash(seed + i * 3) * 6.283,
      r = Math.sqrt(hash(seed + i + 9));
    R(g, cols[3], x + Math.cos(a) * w * r, y - h * 0.3 + Math.sin(a) * h * 0.7 * r, 2, 1);
  }
};
const trunk = (g, x, y0, y1, w, seed) => {
  for (let y = y0; y < y1; y++) {
    const u = (y - y0) / (y1 - y0),
      hw = w * (0.8 + 0.7 * u ** 5) + Math.sin(y * 0.09 + seed) * 2;
    R(g, '#4a2c18', x - hw, y, hw * 2, 1);
    R(g, '#7a4c28', x - hw + 2, y, hw * 1.1, 1);
    if (hash(y + seed) > 0.5) R(g, '#a87440', x - hw + 3 + hash(y) * hw, y, 2, 1);
  }
};
const flower = (g, x, y, col) => {
  R(g, '#2f8a38', x, y, 1, 5);
  R(g, col, x - 1, y - 2, 3, 3);
  R(g, '#fff6b0', x, y - 1, 1, 1);
};
// the round stone, once, at any size
const stoneArt = (r) =>
  once('stone' + r, () =>
    art(r * 2 + 2, r * 2 + 2, (g) => {
      const c = r + 1;
      disc(g, '#2c2420', c, c, r, r);
      disc(g, '#8a7862', c, c, r - 1.5, r - 1.5);
      disc(g, '#b09c80', c - r * 0.1, c - r * 0.12, r * 0.8, r * 0.8);
      disc(g, '#8a7862', c, c, r * 0.62, r * 0.62);
      disc(g, '#a08c72', c - 1, c - 1, r * 0.5, r * 0.5);
      disc(g, '#4a3c30', c, c, r * 0.16, r * 0.16);
      for (let i = 0; i < r * 3; i++) {
        const a = hash(i) * 6.283,
          q = Math.sqrt(hash(i + 60)) * (r - 3);
        R(g, i % 3 ? '#6a5a48' : '#d8c4a0', c + Math.cos(a) * q, c + Math.sin(a) * q, 1 + hash(i + 7) * 3, 1);
      }
      for (const a of [0.6, 2.7, 4.4])
        line(
          g,
          '#4a3c30',
          c + Math.cos(a) * r * 0.95,
          c + Math.sin(a) * r * 0.95,
          c + Math.cos(a + 0.35) * r * 0.55,
          c + Math.sin(a + 0.35) * r * 0.55,
          1,
        );
    }),
  );
const drawStone = (g, x, y, r, rot) => {
  g.save();
  g.translate(Math.round(x), Math.round(y));
  g.rotate(rot);
  g.drawImage(stoneArt(r), -r - 1, -r - 1);
  g.restore();
};
// gold idol of Dagon: a man on top, a fish below
const dagon = (g, x, y) => {
  for (let i = 0; i < 44; i++) {
    const w = i < 30 ? 13 - i * 0.2 : 7 - (i - 30) * 0.4;
    R(g, '#8a5a10', x - w, y - 48 + i, w * 2, 1);
    R(g, '#e0a02c', x - w + 2, y - 48 + i, w * 1.2, 1);
  }
  for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++) R(g, '#8a5a10', x - 9 + i * 5 + (j & 1) * 2, y - 44 + j * 5, 3, 1);
  for (let i = 0; i < 12; i++) R(g, i & 1 ? '#8a5a10' : '#e0a02c', x - 13 + i * 2.2, y - 6 + Math.abs(i - 5.5) * -0.8, 2, 6);
  R(g, '#8a5a10', x - 14, y - 74, 28, 28);
  R(g, '#e0a02c', x - 13, y - 74, 20, 27);
  R(g, '#ffe07a', x - 12, y - 73, 5, 22);
  R(g, '#8a5a10', x - 21, y - 70, 7, 20);
  R(g, '#e0a02c', x + 14, y - 70, 7, 20);
  disc(g, '#8a5a10', x, y - 84, 11, 12);
  disc(g, '#e0a02c', x - 1, y - 85, 9, 10);
  R(g, '#8a5a10', x - 8, y - 80, 16, 14);
  for (let i = 0; i < 5; i++) R(g, '#ffe07a', x - 7 + i * 3, y - 79, 1, 11);
  for (let i = 0; i < 12; i++) R(g, i & 1 ? '#ffe07a' : '#b87a18', x - i * 0.8, y - 108 + i, i * 1.6 + 1, 1);
  R(g, '#d02a22', x - 6, y - 87, 3, 2);
  R(g, '#d02a22', x + 3, y - 87, 3, 2);
};
const PX = [272, 368]; // the two pillars Samson stands between
export const ART3 = {
  leviathan: ART4,
  tomb: {
    back: () =>
      art(W, H, (g) => {
        grad(g, 0, 0, W, 240, ['#2c2a6a', '#6a4a92', '#c8709a', '#ffa878', '#ffe0a0', '#fff6d0']);
        for (let i = 0; i < 26; i++) R(g, '#ffffff', hash(i) * W, hash(i + 5) * 60, 1, 1);
        disc(g, '#fff2c0', 92, 196, 40);
        disc(g, '#ffffff', 92, 196, 28);
        for (let x = 0; x < W; x++) {
          const h = 34 + Math.sin(x * 0.012 + 1) * 16 + Math.sin(x * 0.04) * 4;
          R(g, '#9a5a7a', x, 236 - h, 1, h + 60);
        }
        // three empty crosses, far away
        for (const [x, y, s] of [
          [150, 188, 9],
          [166, 183, 13],
          [182, 189, 9],
        ]) {
          R(g, '#5a2f4e', x, y - s, 2, s * 1.7);
          R(g, '#5a2f4e', x - s * 0.4, y - s * 0.65, s * 0.8 + 2, 2);
        }
        // the rock the tomb is cut into
        for (let x = 214; x < W; x++) {
          const u = Math.min(1, (x - 214) / 60),
            top = 262 - Math.sin((u * Math.PI) / 2) * 190 + Math.sin(x * 0.05) * 7 + Math.sin(x * 0.17) * 3;
          R(g, '#4a3a40', x, top - 2, 1, 296 - top);
          R(g, '#8a7068', x, top, 1, 294 - top);
          R(g, '#c8a890', x, top, 1, 4);
          R(g, '#5a9a4a', x, top - 2 - hash(x) * 3, 1, 3);
        }
        for (let i = 0; i < 260; i++) {
          const x = 240 + hash(i) * 400,
            y = 88 + hash(i + 4) * 190;
          R(g, ['#a88a7a', '#6e5650', '#7c645c'][i % 3], x, y, 4 + hash(i + 8) * 18, 1 + hash(i + 2) * 3);
        }
        // doorway, with light inside
        disc(g, '#4a3a40', 352, 214, 50, 54);
        R(g, '#4a3a40', 302, 214, 100, 66);
        disc(g, '#d8bca0', 352, 214, 46, 50);
        R(g, '#d8bca0', 306, 214, 92, 66);
        disc(g, '#ffe8a8', 352, 218, 39, 43);
        R(g, '#ffe8a8', 313, 218, 78, 62);
        disc(g, '#fffbe6', 352, 226, 28, 34);
        R(g, '#fffbe6', 324, 226, 56, 54);
        // the shelf, and the linen folded on it
        R(g, '#c8a880', 320, 254, 62, 5);
        R(g, '#a88a68', 320, 259, 62, 9);
        R(g, '#ffffff', 334, 248, 22, 6);
        R(g, '#d8d8e8', 334, 251, 22, 1);
        R(g, '#ffffff', 361, 250, 10, 4);
        // ground
        grad(g, 0, 262, W, 32, ['#7ab050', '#558a3c', '#356428']);
        for (let i = 0; i < 300; i++) R(g, i % 3 ? '#a0d068' : '#3f7a30', hash(i + 9) * W, 262 + hash(i + 3) * 30, 1, 3);
        for (let y = 268; y < 294; y++) R(g, '#c8a878', 340 - (y - 262) * 1.2, y, 26 + (y - 262) * 2.2, 1);
        for (const [x, s] of [
          [44, 1],
          [214, 2],
          [598, 3],
        ]) {
          trunk(g, x, 176, 270, 6, s);
          leaves(g, x, 158, 42, 30, s * 50, ['#3a5a3a', '#5a8050', '#86a868', '#c8d890']);
        }
        for (let i = 0; i < 60; i++)
          flower(g, hash(i + 2) * W, 266 + hash(i + 6) * 22, ['#ffffff', '#ff8ab0', '#ffe14a', '#c08bff'][i % 4]);
        pit(g, ['#3a2f3a', '#1c1622', '#0a070e']);
      }),
    floor: (w, h) =>
      art(w, h, (g) => {
        rock(g, 0, 0, w, h, ['#7a6458', '#947c6c', '#b09684', '#44343a'], 23, ['#e8d0b0', '#c0a488']);
        for (let x = 0; x < w; x += 2) R(g, hash(x) > 0.4 ? '#6ab048' : '#a0d868', x, -1, 2, 3 + hash(x + 3) * 4);
        fadeDown(g, 0, 18, w, h - 18, '#120c16');
        edges(g, w, h);
      }),
    plat: (w) =>
      art(w, 16, (g) => {
        rock(g, 0, 0, w, 10, ['#8a7264', '#a88e7c', '#c8ae98', '#4a3a3c'], w + 5, ['#f0dcc0', '#d0b498']);
        for (let i = 2; i < w - 3; i += 5) R(g, i % 3 ? '#5a9a40' : '#8ac858', i, 0, 3, 2 + hash(i) * 7);
        edges(g, w, 10);
      }),
  },
  eden: {
    back: () =>
      art(W, H, (g) => {
        grad(g, 0, 0, W, 294, ['#3a9ae0', '#6ac0f0', '#a8e4f4', '#e0f8d8', '#fff6c0']);
        disc(g, '#fffbe0', 540, 66, 30);
        disc(g, '#ffffff', 540, 66, 22);
        for (let x = 0; x < W; x++) {
          const h = 70 + Math.sin(x * 0.01 + 2) * 26 + Math.sin(x * 0.033) * 8;
          R(g, '#7ac0a0', x, 262 - h, 1, h);
          const k = 38 + Math.sin(x * 0.017) * 16;
          R(g, '#58a870', x, 262 - k, 1, k);
        }
        // waterfall and the river out of Eden
        R(g, '#4a8a78', 296, 158, 48, 80);
        for (let x = 300; x < 340; x++) R(g, hash(x) > 0.5 ? '#c8f4ff' : '#8ad8f4', x, 160, 1, 82);
        for (let y = 240; y < 294; y++) {
          const u = (y - 240) / 54;
          R(g, u < 0.4 ? '#8ad8f4' : '#4ab0e0', 320 - 22 - u * 74 + Math.sin(y * 0.2) * 3, y, 44 + u * 148, 1);
        }
        for (let i = 0; i < 12; i++)
          leaves(g, i * 58, 236 + hash(i) * 10, 34, 18, i * 31, ['#2a7a44', '#3f9a50', '#62b860', '#98d880']);
        for (const s of [0, 1])
          for (let y = 252; y < 294; y++) {
            const u = (y - 252) / 42,
              w = 262 - u * 60 + Math.sin(y * 0.3) * 3;
            R(g, u < 0.35 ? '#66b84a' : '#4a9a3a', s ? W - w : 0, y, w, 1);
          }
        for (let i = 0; i < 260; i++) {
          const x = hash(i) * W;
          if (Math.abs(x - 320) > 124) R(g, i % 3 ? '#9ae068' : '#2f7a2c', x, 256 + hash(i + 3) * 36, 1, 4);
        }
        // the trees the branches belong to
        trunk(g, 146, 130, 286, 9, 1);
        trunk(g, 494, 130, 286, 9, 2);
        leaves(g, 146, 118, 88, 44, 11);
        leaves(g, 494, 118, 88, 44, 77);
        leaves(g, 146, 216, 62, 20, 140);
        leaves(g, 494, 216, 62, 20, 190);
        trunk(g, 320, 150, 262, 11, 3);
        leaves(g, 320, 128, 92, 50, 300, ['#2c5a1c', '#4c8a26', '#7cb83a', '#d8f070']);
        for (let i = 0; i < 80; i++) {
          const x = hash(i + 2) * W;
          if (Math.abs(x - 320) > 130)
            flower(g, x, 262 + hash(i + 6) * 26, ['#ff6a8a', '#ffffff', '#ffe14a', '#c08bff', '#ff9a3a'][i % 5]);
        }
        alpha(g, 0.16, () => R(g, '#0c3a4a', 0, 34, W, 258));
        disc(g, '#fffbe0', 556, 58, 16);
        disc(g, '#ffffff', 556, 58, 12); // the scenery sits back from the fight
        pit(g, ['#2a5a3a', '#123024', '#06140e']);
      }),
    floor: (w, h) =>
      art(w, h, (g) => {
        rock(g, 0, 0, w, h, ['#6a4428', '#855a36', '#a07448', '#3a2418'], 83, ['#c89a60', '#a87a48']);
        for (let x = 0; x < w; x += 2) {
          R(g, '#2f7a2c', x, 0, 2, 7 + hash(x) * 7);
          R(g, hash(x + 5) > 0.5 ? '#6ac84a' : '#8ae060', x, 0, 2, 4 + hash(x + 2) * 4);
        }
        R(g, '#c8f490', 0, 0, w, 1);
        for (let i = 0; i < 14; i++)
          line(g, '#c89a60', hash(i) * w, 14, hash(i) * w + (hash(i + 3) - 0.5) * 30, 30 + hash(i + 7) * 16, 1);
        fadeDown(g, 0, 20, w, h - 20, '#0a180e');
        edges(g, w, h);
      }),
    plat: (w) =>
      art(w, 18, (g) => {
        for (let i = 0; i < w; i++) {
          const t = 6 + Math.sin(i * 0.13) * 1.5;
          R(g, '#5a3820', i, 2, 1, t + 2);
          R(g, '#9a6a3a', i, 2, 1, 3);
        }
        for (let i = 0; i < w; i += 3) {
          R(g, '#2f8a38', i, 0, 3, 4 + hash(i) * 3);
          R(g, '#8ae060', i, 0, 3, 2);
          if (hash(i + 8) > 0.6) R(g, '#3f9a40', i, 9, 2, 3 + hash(i + 1) * 6);
        }
        edges(g, w, 10);
      }),
  },
  dagon: {
    back: () =>
      art(W, H, (g) => {
        grad(g, 0, 0, W, 294, ['#1a0e2c', '#2f1a48', '#4a2a62', '#5e3668', '#3e2450']);
        for (let y = 60; y < 256; y += 18)
          for (let x = -((y / 18) & 1) * 20; x < W; x += 40) {
            const k = hash(x * 3 + y);
            R(g, k > 0.6 ? '#4e2f66' : k > 0.3 ? '#46295c' : '#3c224f', x, y, 39, 17);
            R(g, '#6a4482', x, y, 39, 1);
          }
        // the balcony where the lords of the Philistines sit
        R(g, '#241230', 0, 84, W, 34);
        R(g, '#c8923a', 0, 118, W, 5);
        R(g, '#7a4c1c', 0, 123, W, 4);
        for (let x = 6; x < W; x += 14) R(g, '#a87428', x, 108, 4, 10);
        R(g, '#c8923a', 0, 106, W, 2);
        // roof beams
        R(g, '#3a2018', 0, 34, W, 22);
        R(g, '#6a4028', 0, 34, W, 4);
        for (let x = 10; x < W; x += 46) {
          R(g, '#50301e', x, 38, 14, 24);
          R(g, '#8a5a38', x, 38, 3, 24);
        }
        // side pillars, set back
        for (const x of [40, 160, 480, 600]) {
          for (let i = 0; i < 26; i++) R(g, i < 6 ? '#8a6a98' : i < 16 ? '#6e4f80' : '#4e3462', x - 13 + i, 60, 1, 206);
          R(g, '#a884b8', x - 17, 58, 34, 7);
          R(g, '#a884b8', x - 17, 258, 34, 8);
        }
        for (const x of [100, 540]) {
          dagon(g, x, 262);
          R(g, '#5a3a6a', x - 26, 262, 52, 12);
          R(g, '#8a6a98', x - 26, 262, 52, 2);
        }
        grad(g, 0, 262, W, 32, ['#6a4a78', '#4a3058', '#301c3e']);
        for (let x = -300; x < W + 300; x += 44) line(g, '#8a689a', 320 + (x - 320) * 0.7, 264, x, 293, 1);
        for (const y of [271, 281]) R(g, '#8a689a', 0, y, W, 1);
        pit(g);
      }),
    floor: (w, h) =>
      art(w, h, (g) => {
        R(g, '#5e4270', 0, 0, w, h);
        for (let y = 10; y < h; y += 16)
          for (let x = -((y / 16) & 1) * 18; x < w; x += 36) {
            R(g, ['#6e5082', '#644878', '#58406a'][Math.floor(hash(x + y * 3) * 3)], x, y, 35, 15);
            R(g, '#8a689a', x, y, 35, 1);
          }
        R(g, '#e8c878', 0, 0, w, 3);
        R(g, '#a87428', 0, 3, w, 6);
        for (let x = 4; x < w; x += 16) R(g, '#ffe8a8', x, 4, 8, 2);
        fadeDown(g, 0, 22, w, h - 22, '#0c0614');
        edges(g, w, h);
      }),
    plat: (w) =>
      art(w, 14, (g) => {
        R(g, '#7a5a8a', 0, 0, w, 9);
        R(g, '#e8c878', 0, 0, w, 3);
        for (let i = 5; i < w - 5; i += 9) R(g, '#4e3462', i, 5, 5, 2);
        for (const x of [5, w - 10]) R(g, '#5a3a6a', x, 9, 5, 4);
        edges(g, w, 10);
      }),
  },
};
let away = -1e9; // when the stone was last off its spot, so it can be rolled back
export const back3 = {
  leviathan: back4,
  tomb(g, c, sim) {
    const t = hzOf(sim, 'stone');
    lite(g, 0.16 + 0.04 * Math.sin(c * 0.04), () => {
      disc(g, '#ffe8a0', 352, 226, 78, 66);
      disc(g, '#fff6d0', 352, 230, 48, 44);
      g.fillStyle = '#fff2c0';
      g.beginPath();
      g.moveTo(326, 230);
      g.lineTo(380, 230);
      g.lineTo(430, 294);
      g.lineTo(276, 294);
      g.fill();
    });
    for (let i = 0; i < 26; i++) {
      const u = (hash(i) + c * 0.004) % 1;
      alpha(g, 1 - u, () => R(g, '#fffbe0', 310 + hash(i + 3) * 84 + Math.sin(u * 7 + i) * 6, 276 - u * 90, 1, 2));
    }
    for (let i = 0; i < 3; i++) dove(g, ((c * 0.6 + i * 230) % 760) - 60, 62 + i * 20 + Math.sin(c * 0.03 + i) * 8, c + i * 5);
    // the stone, rocking and then gone
    const R0 = 42,
      home = 440;
    if (t > 60) away = c;
    const since = c - away,
      back = since >= 0 && since < 110 ? 1 - since / 110 : 0,
      off = t > 60 ? Math.min(1, (t - 60) / 55) ** 2 : 0,
      d = sim?.hz?.dir > 0 ? -1 : 1,
      x = t ? home + d * off * 540 + (t < 60 ? Math.sin(c * 0.7) * (t / 22) : 0) : home + back * 260;
    if (off < 1) drawStone(g, x, 236, R0, (x - home) / R0);
    // the angel sits on it, until it moves
    const fly = t ? Math.min(1, t / 30) : back ? 1 : 0,
      ay = 214 - fly * 34 + Math.sin(c * 0.06) * (2 + fly * 3),
      ax = home;
    const flap = Math.sin(c * (fly ? 0.35 : 0.06)) * (fly ? 9 : 2);
    lite(g, 0.22, () => disc(g, '#fff6d0', ax, ay - 24, 34, 36));
    for (const s of [-1, 1])
      for (let i = 0; i < 9; i++)
        line(g, i & 1 ? '#ffffff' : '#dfe6fa', ax + s * 4, ay - 28 + i, ax + s * (30 - i * 1.6), ay - 44 + i * 5 - flap, 3);
    npc(g, 'angel', fly ? 'cheer' : c % 420 < 260 ? 'sit' : 'talk', ax, ay + 4, -1);
    circle(g, '#ffe14a', ax - 1, ay - 51, 7, 2);
    // two guards, not covering themselves in glory
    [
      [252, 1],
      [548, -1],
    ].forEach(([gx, gd], i) => {
      if (t) npc(g, 'roman', 'panic', gx + Math.sin(c * 0.3 + i) * 10, 270 - hop(c, i), gd, 0.15);
      else {
        npc(g, 'roman', 'sleep', gx, 274, gd, 0.15);
        const u = (c * 0.008 + i * 0.4) % 1;
        alpha(g, 1 - u, () => {
          const zx = gx - gd * (26 - u * 6),
            zy = 246 - u * 28,
            z = 3 + u * 3;
          R(g, '#fff', zx, zy, z, 1);
          line(g, '#fff', zx + z - 1, zy, zx, zy + z);
          R(g, '#fff', zx, zy + z, z, 1);
        });
      }
    });
    // the women arrive with spices, see it, and run to tell everyone
    const q = c % 1100,
      run = q > 620,
      wx = q < 380 ? -40 + q * 0.5 : run ? 150 - (q - 620) * 1.1 : 150;
    if (wx > -60)
      ['mary', 'mourn'].forEach((id, i) => {
        const X = wx - i * 30 * (run ? -1 : 1);
        npc(
          g,
          id,
          q < 380 || run ? 'w' + (((c >> (run ? 2 : 3)) + i) & 7) : i ? 'cheer' : 'gift',
          X,
          268 - (run ? hop(c, i) * 0.4 : 0),
          run ? -1 : 1,
          0.08,
        );
      });
  },
  eden(g, c, sim) {
    const t = hzOf(sim, 'serpent');
    for (let i = 0; i < 26; i++) {
      const y = 160 + ((hash(i) * 80 + c * 1.8) % 80);
      R(g, '#ffffff', 301 + hash(i + 4) * 37, y, 1, 8);
    }
    alpha(g, 0.5, () => {
      for (let i = 0; i < 6; i++) disc(g, '#ffffff', 304 + i * 6 + Math.sin(c * 0.1 + i) * 2, 242, 6, 3);
    });
    for (let i = 0; i < 24; i++) {
      const y = 248 + hash(i) * 44,
        w = (y - 240) * 1.2;
      R(g, '#e0f8ff', 320 + (((hash(i + 3) * 2 + c * 0.004) % 2) - 1) * w, y, 5 + (y - 248) * 0.2, 1);
    }
    lite(g, 0.08 + 0.02 * Math.sin(c * 0.02), () => {
      g.fillStyle = '#fff6c0';
      for (let i = 0; i < 4; i++) {
        g.beginPath();
        g.moveTo(520, 60);
        g.lineTo(100 + i * 120, 294);
        g.lineTo(150 + i * 120, 294);
        g.fill();
      }
    });
    // everybody gets along here
    animal(g, 'lion', t ? 2 : -1 - ((c >> 6) & 1), 214, 270, 1, 0.8);
    animal(g, 'sheep', -1 - ((c >> 5) & 1), 244, 274, -1, 0.8);
    const dx = (c * 0.25) % 760;
    animal(g, 'donkey', (c >> 3) & 7, 700 - dx, 262, -1, 0.72);
    for (let i = 0; i < 3; i++) dove(g, ((c * 0.8 + i * 210) % 760) - 60, 58 + i * 18 + Math.sin(c * 0.04 + i) * 8, c + i * 4);
    // Adam and Eve, keeping to the bushes
    npc(g, 'adam', t ? 'panic' : c % 500 < 250 ? 'talk' : 'point', 398, 268 - (t ? hop(c) * 0.5 : 0), 1, 0.06);
    npc(g, 'eve', t ? 'panic' : c % 700 < 300 ? 'gift' : 'talk', 432, 268 - (t ? hop(c, 2) * 0.5 : 0), -1, 0.06);
    g.drawImage(
      once('hedge', () =>
        art(124, 48, (q) => {
          leaves(q, 62, 28, 50, 16, 510);
          for (let i = 0; i < 9; i++) flower(q, 14 + i * 12, 22 + hash(i) * 16, ['#ff6a8a', '#ffffff', '#ffe14a'][i % 3]);
        }),
      ),
      354,
      240,
    );
    // the serpent, waiting in the middle tree, until it isn't
    if (!t) {
      const k = Math.sin(c * 0.03) * 3;
      for (let i = 0; i < 34; i++) {
        const x = 320 + Math.sin(i * 0.36) * 14,
          y = 168 + i * 2.2;
        if (Math.cos(i * 0.36) > -0.35) disc(g, i % 4 < 2 ? '#8a3ab0' : '#5a1f80', x, y, 4, 3);
      }
      disc(g, '#8a3ab0', 338 + k, 166, 7, 5);
      R(g, '#ffe14a', 340 + k, 164, 2, 2);
      if ((c >> 4) % 4 === 0) R(g, '#ff3a4a', 345 + k, 167, 6, 1);
    }
    for (let i = 0; i < 16; i++) {
      const x = hash(i) * W + Math.sin(c * 0.03 + i * 2) * 20,
        y = 90 + hash(i + 4) * 170 + Math.sin(c * 0.05 + i) * 10,
        f = (c >> 2) & 1;
      R(g, ['#ffb04a', '#fff', '#ff8ab0'][i % 3], x - 2 + f, y, 5 - f * 2, 2);
    }
  },
  dagon(g, c, sim) {
    const t = hzOf(sim, 'roof'),
      sway = t ? Math.sin(c * 0.8) * Math.min(3, t / 25) : 0;
    // torches
    for (const x of [220, 420]) {
      lite(g, 0.16 + hash(c >> 3) * 0.06, () => disc(g, '#ff9a30', x, 168, 40));
      R(g, '#6a4028', x - 2, 172, 4, 22);
      for (let i = 0; i < 4; i++)
        R(g, ['#ff7a1e', '#ffd23f', '#fff6b0', '#ff7a1e'][i], x - 4 + i * 2, 172 - 7 - hash((c >> 2) + i) * 7, 2, 8);
    }
    // the party on the balcony
    for (let i = 0; i < 9; i++) {
      const x = 36 + i * 71,
        id = ['phil1', 'phil2', 'phil3'][i % 3];
      g.save();
      g.beginPath();
      g.rect(0, 56, W, 50);
      g.clip();
      npc(
        g,
        id,
        t > 20 ? 'panic' : ((c >> 5) + i * 3) % 7 < 3 ? 'cheer' : 'point',
        x + (t > 20 ? Math.sin(c * 0.4 + i) * 5 : 0),
        134 - (t > 20 ? hop(c, i) : ((c >> 4) + i) & 1),
        x < 320 ? 1 : -1,
        0.3,
      );
      g.restore();
    }
    // a bright spot in the middle: there is only one man worth looking at in here
    lite(g, 0.13 + (t ? 0.05 * Math.sin(c * 0.5) : 0), () => {
      g.fillStyle = '#ffd890';
      g.beginPath();
      g.moveTo(296, 60);
      g.lineTo(344, 60);
      g.lineTo(404, 292);
      g.lineTo(236, 292);
      g.fill();
    });
    // two pillars that hold up everything
    PX.forEach((x, k) => {
      const lean = sway + (t ? (k ? 1 : -1) * Math.min(5, t / 30) : 0);
      for (let y = 58; y < 270; y += 4) {
        const u = 1 - Math.abs((y - 214) / 160),
          X = x + lean * Math.max(0, u);
        R(g, '#5a3a28', X - 15, y, 30, 4);
        R(g, '#c89a68', X - 14, y, 10, 4);
        R(g, '#a87850', X - 4, y, 9, 4);
        R(g, '#ecc898', X - 12, y, 3, 4);
        R(g, '#7e5638', X + 5, y, 9, 4);
      }
      R(g, '#ecc898', x - 21, 54, 42, 6);
      R(g, '#a87850', x - 18, 60, 36, 5);
      R(g, '#ecc898', x - 20, 264, 40, 9);
      R(g, '#a87850', x - 20, 270, 40, 3);
      if (t) {
        const n = Math.min(9, t / 14);
        for (let i = 0; i < n; i++) {
          const y = 196 + (hash(i + k * 9) - 0.5) * i * 24;
          line(g, '#2a1610', x + (hash(i) - 0.5) * 20, y, x + (hash(i + 5) - 0.5) * 24, y + 12, 2);
        }
      }
    });
    // Samson: chained between them, then not having it
    const heave = t > 20,
      s = heave ? 'push2' : c % 360 < 200 ? 'shake' : c % 360 < 280 ? 'push' : 'stand';
    const sx = 320 + (heave ? Math.sin(c * 0.9) * 1.5 : 0);
    if (heave)
      lite(g, 0.2 + 0.08 * Math.sin(c * 0.4), () => {
        disc(g, '#ffe8a0', 320, 226, 46, 56);
      });
    for (const k of [0, 1])
      for (let i = 0; i < 7; i++) {
        const u = i / 6;
        R(g, i & 1 ? '#c9d2e0' : '#7d8799', PX[k] + (sx - PX[k]) * u * 0.7, 206 + Math.sin(u * 3.1) * (heave ? 2 : 12), 3, 2);
      }
    npc(g, 'samson', s, sx, 272, 1);
    if (heave) for (let i = 0; i < 3; i++) R(g, '#8fdcff', sx - 14 + i * 13, 198 - ((c * 1.2 + i * 9) % 18), 2, 3);
    // dust off the ceiling
    for (let i = 0; i < (t ? 46 : 8); i++)
      R(g, '#c8b0a0', hash(i) * W, 56 + ((hash(i + 3) * 230 + c * (t ? 2.4 : 0.5)) % 230), 1, 2);
  },
};
// ripe fruit bobs and shines; new fruit swells first
const FR = ['#ff4a3a', '#ffb02a', '#b04ae0', '#8ae03a'];
export function drawFruit(g, sim, c) {
  for (const q of sim.fruit) {
    const u = Math.min(1, q.t / 70),
      ripe = u >= 1,
      y = q.y + (ripe ? Math.sin(c * 0.09 + q.x) * 1.5 : 0),
      r = 2 + u * 5;
    line(g, '#5a3820', q.x, q.y - 16, q.x, y - r, 1);
    if (ripe) lite(g, 0.28 + 0.1 * Math.sin(c * 0.12 + q.x), () => disc(g, '#fff2a0', q.x, y, 14));
    disc(g, '#12080f', q.x, y, r + 1);
    disc(g, FR[q.k], q.x, y, r);
    R(g, '#ffffff', q.x - r * 0.5, y - r * 0.6, 2, 2);
    R(g, '#56d048', q.x + 1, y - r - 3, 5, 3);
    if (ripe && (c + q.x) % 40 < 8) R(g, '#ffffff', q.x + 6, y - 7, 2, 2);
  }
}
const warnBand = (g, sim, y, h) => alpha(g, 0.4, () => R(g, '#ff3018', 0, y, W, h));
export const front3 = {
  leviathan: front4,
  tomb(g, sim, c) {
    const h = sim.hz,
      F = sim.floor[0],
      s = sim.stone;
    if (h.kind === 'stone' && (!s || !s.down)) {
      const x = h.dir > 0 ? F.x + 28 : F.x + F.w - 28;
      if ((h.t >> 3) & 1) {
        alpha(g, 0.42, () => {
          R(g, '#ff3018', x - 26, 34, 52, F.y - 34);
          R(g, '#ff3018', F.x, F.y - 8, F.w, 8);
        });
        for (let i = 0; i < 7; i++)
          for (let k = 0; k < 8; k++) R(g, '#ffe14a', x + h.dir * (50 + i * 62 + (k < 4 ? k : 7 - k)), F.y - 24 + k * 2, 3, 2);
      }
    }
    if (!s) return;
    if (s.down) {
      for (let i = 0; i < 8; i++)
        disc(
          g,
          i & 1 ? '#c8b090' : '#e8d8b8',
          s.x - s.d * (14 + i * 6),
          s.y - 3 - hash(i + (c >> 1)) * 8,
          Math.max(1, 6 - i * 0.6),
        );
    }
    drawStone(g, s.x, s.y - STONE, STONE, s.rot);
  },
  eden(g, sim, c) {
    const s = sim.snake;
    if (!s) return;
    const y = s.y - 17,
      X = (v) => (s.d > 0 ? v : W - v);
    if (s.q < 60 && (s.q >> 3) & 1) {
      warnBand(g, sim, s.y - 34, 34);
      for (let i = 0; i < 9; i++)
        for (let k = 0; k < 8; k++) R(g, '#ffe14a', X(70 + i * 62 + (k < 4 ? k : 7 - k)), s.y - 25 + k * 2, 3, 2);
    }
    const hd = s.head;
    for (let v = -40; v < hd - 6; v += 5) {
      const Y = y + Math.sin(v * 0.05 + c * 0.25) * 4,
        r = 11;
      disc(g, '#1c0a2a', X(v), Y, r + 1, r + 1);
    }
    for (let v = -40; v < hd - 6; v += 5) {
      const Y = y + Math.sin(v * 0.05 + c * 0.25) * 4,
        b = Math.floor((v - hd + 2000) / 20) & 1;
      disc(g, b ? '#8a3ab0' : '#5a1f80', X(v), Y, 11, 10);
      R(g, b ? '#d088f0' : '#8a3ab0', X(v) - 2, Y - 8, 5, 3);
      R(g, '#e8c878', X(v) - 2, Y + 6, 5, 3);
    }
    // head: jaws open on the way through
    const open = s.q >= 56 && s.q < 82 ? 8 : 2,
      hx = X(hd),
      d = s.d,
      Y = y + Math.sin(hd * 0.05 + c * 0.25) * 2;
    disc(g, '#1c0a2a', hx, Y - open / 2, 19, 12);
    disc(g, '#1c0a2a', hx - d * 2, Y + open, 16, 7);
    disc(g, '#8a1a3a', hx + d * 5, Y + open / 2, 11, open * 0.8);
    disc(g, '#8a3ab0', hx, Y - 2 - open / 2, 17, 9);
    disc(g, '#5a1f80', hx - d * 2, Y + open + 1, 14, 4);
    disc(g, '#b868e0', hx - d * 2, Y - 6 - open / 2, 11, 4);
    R(g, '#ffe14a', hx + d * 5 - 2, Y - 7 - open / 2, 5, 4);
    R(g, '#12080f', hx + d * 6 - 1, Y - 7 - open / 2, 2, 4);
    if (open > 4) for (const k of [9, 13]) R(g, '#ffffff', hx + d * k - 1, Y + 2, 2, 6);
    if ((c >> 2) & 1) {
      const a = hx + d * 17;
      line(g, '#ff3a4a', a, Y + 2, a + d * 12, Y + 2, 2);
      line(g, '#ff3a4a', a + d * 12, Y + 2, a + d * 17, Y - 2);
      line(g, '#ff3a4a', a + d * 12, Y + 2, a + d * 17, Y + 6);
    }
  },
  dagon(g, sim, c) {
    const tops = [...sim.plats, ...sim.floor];
    for (const q of sim.falls) {
      const s = tops.filter((p) => q.x > p.x && q.x < p.x + p.w && p.y >= q.y).sort((a, b) => a.y - b.y)[0];
      const u = clamp01(q.t / MARK);
      if (s) {
        alpha(g, 0.3 + 0.35 * u, () => disc(g, (c >> 2) & 1 ? '#ff3018' : '#5a0a10', q.x, s.y, 5 + q.s * u, 3));
        if (q.t < MARK) alpha(g, 0.16, () => R(g, '#ff6a4a', q.x - q.s, 56, q.s * 2, s.y - 56));
      }
      if (q.t < MARK) {
        for (let i = 0; i < 5; i++) R(g, '#d8c8b0', q.x - 6 + hash(i) * 12, 56 + ((hash(i + 3) * 60 + c * 3) % 60), 2, 3);
        continue;
      }
      g.save();
      g.translate(Math.round(q.x), Math.round(q.y - q.s * 0.7));
      g.rotate(q.rot);
      const z = q.s;
      R(g, '#1c1014', -z - 1, -z * 0.7 - 1, z * 2 + 2, z * 1.4 + 2);
      R(g, '#a87850', -z, -z * 0.7, z * 2, z * 1.4);
      R(g, '#ecc898', -z, -z * 0.7, z * 2, 4);
      R(g, '#7e5638', -z, z * 0.7 - 4, z * 2, 4);
      line(g, '#5a3a28', -z * 0.4, -z * 0.6, z * 0.2, z * 0.6, 2);
      g.restore();
    }
  },
};
