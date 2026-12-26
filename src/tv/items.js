// Weapon, pickup and breakable art. Weapons are drawn pointing right, then rotated.
import { outlined, R, line, disc, circle, rot, art, hash } from './gfx.js';
export const RARE = { common: '#ffffff', uncommon: '#5dff5a', rare: '#4aa8ff', super: '#c25bff', legendary: '#ffe23a' };
const memo = {};
const m = (k, f) => (memo[k] ||= f());
export const sword = (lv) =>
  m('sw' + lv, () => {
    const L = 12 + lv * 10; // each level adds 10, the same as its reach in the sim
    return outlined(L + 12, 11, (g) => {
      R(g, '#6a7488', 9, 6, L - 3, 2);
      R(g, '#c4cee0', 9, 4, L - 1, 2);
      R(g, '#ffffff', 9, 4, L - 5, 1);
      R(g, '#9aa6bc', L + 7, 5, 2, 1);
      R(g, '#ffcf45', 7, 1, 2, 9);
      R(g, '#a86a10', 8, 2, 1, 7);
      R(g, '#7a4423', 2, 4, 5, 3);
      R(g, '#ffcf45', 1, 4, 2, 3);
    });
  });
const W = {
  spear: () =>
    outlined(58, 9, (g) => {
      R(g, '#8a5a2c', 1, 4, 46, 2);
      R(g, '#c08a4c', 1, 4, 46, 1);
      R(g, '#d02a22', 42, 3, 3, 4);
      for (let i = 0; i < 10; i++)
        R(
          g,
          i < 2 ? '#8b97ab' : '#dfe7f4',
          46 + i,
          4 - Math.max(0, 3 - Math.floor(i / 2.6)) + (i < 2 ? 1 : 0),
          1,
          1 + 2 * Math.max(0, 3 - Math.floor(i / 2.6)) - (i < 2 ? 1 : 0),
        );
    }),
  bow: () =>
    outlined(14, 34, (g) => {
      for (let i = 0; i <= 30; i++) {
        const a = (i / 30 - 0.5) * 2.5;
        const x = 2 + Math.cos(a) * 9 - 2;
        R(g, i % 6 < 3 ? '#b5733a' : '#8a5024', x, 2 + i, 2, 1);
      }
      line(g, '#f1ead2', 4, 2, 4, 32);
      R(g, '#d02a22', 8, 15, 3, 4);
    }),
  jawbone: () =>
    outlined(32, 16, (g) => {
      R(g, '#d9cfae', 2, 6, 22, 4);
      R(g, '#f7f1d8', 2, 6, 22, 2);
      R(g, '#a99b74', 4, 9, 18, 1);
      R(g, '#f7f1d8', 22, 2, 6, 8);
      R(g, '#d9cfae', 24, 3, 5, 8);
      R(g, '#a99b74', 27, 4, 2, 6);
      for (let i = 0; i < 6; i++) R(g, i % 2 ? '#fff' : '#e8dfc0', 8 + i * 2.4, 10, 2, 3);
    }),
  staff: () =>
    outlined(62, 14, (g) => {
      R(g, '#6a4020', 1, 7, 50, 3);
      R(g, '#a0683a', 1, 7, 50, 1);
      for (let i = 0; i < 14; i++) {
        const a = -Math.PI / 2 + (i / 13) * 4.2;
        R(g, i % 3 ? '#a0683a' : '#6a4020', 52 + Math.cos(a) * -4 + 2, 6 + Math.sin(a) * 4, 3, 3);
      }
      R(g, '#5fd4ff', 46, 7, 2, 3);
    }),
  trumpet: () =>
    outlined(36, 15, (g) => {
      R(g, '#ffcf45', 2, 6, 22, 3);
      R(g, '#fff6b0', 2, 6, 22, 1);
      R(g, '#a86a10', 2, 8, 22, 1);
      for (let i = 0; i < 9; i++) {
        const h = 3 + Math.floor((i * i) / 7.5);
        R(g, i > 6 ? '#fff2a0' : '#ffcf45', 24 + i, 7 - h / 2, 1, h);
        R(g, '#a86a10', 24 + i, 7 + h / 2 - 1, 1, 1);
      }
      R(g, '#a86a10', 1, 5, 2, 5);
      R(g, '#d02a22', 10, 5, 2, 5);
    }),
};
export const weapon = (t, lv = 1) => (t === 'sword' ? sword(lv) : m(t, W[t]));
export const GRIP = { sword: [5, 5], spear: [20, 4], bow: [9, 17], jawbone: [4, 8], staff: [24, 8], trumpet: [6, 7] };
export const shield = () =>
  m('shield', () =>
    outlined(16, 28, (g) => {
      disc(g, '#8a5a2c', 8, 14, 6.5, 12.5);
      disc(g, '#c93a2c', 8, 14, 5, 11);
      disc(g, '#e8614a', 7, 12, 3.4, 8);
      R(g, '#ffcf45', 7, 4, 2, 20);
      R(g, '#ffcf45', 4, 11, 8, 2);
      disc(g, '#fff2a0', 8, 13, 2.4, 3);
    }),
  );
export const arrow = () =>
  m('arrow', () =>
    outlined(20, 7, (g) => {
      R(g, '#c08a4c', 3, 3, 12, 1);
      R(g, '#e6edf8', 15, 2, 2, 3);
      R(g, '#fff', 17, 3, 1, 1);
      R(g, '#e8463a', 1, 2, 4, 1);
      R(g, '#e8463a', 1, 4, 4, 1);
    }),
  );
export const ark = () =>
  m('ark', () =>
    outlined(42, 34, (g) => {
      R(g, '#7a4a08', 1, 24, 40, 2);
      R(g, '#d99a1c', 6, 15, 30, 15);
      R(g, '#ffcf45', 6, 15, 30, 9);
      R(g, '#fff2a0', 6, 15, 30, 2);
      R(g, '#a86a10', 6, 27, 30, 1);
      for (let i = 0; i < 5; i++) R(g, '#a86a10', 9 + i * 6, 19, 3, 5);
      R(g, '#fff2a0', 4, 12, 34, 3);
      R(g, '#d99a1c', 4, 14, 34, 1);
      for (const s of [-1, 1]) {
        const x = 21 + s * 9;
        R(g, '#ffcf45', x - 2, 5, 4, 7);
        R(g, '#fff2a0', x - 1, 2, 3, 3);
        for (let i = 0; i < 7; i++) R(g, i % 2 ? '#ffcf45' : '#fff2a0', x - s * i - 1, 6 - i * 0.8, 2, 5);
      }
      R(g, '#a86a10', 8, 30, 3, 2);
      R(g, '#a86a10', 31, 30, 3, 2);
    }),
  );
export const wheel = () =>
  m('wheel', () =>
    outlined(20, 20, (g) => {
      circle(g, '#ffcf45', 9.5, 9.5, 7.5, 2);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 4;
        line(g, '#ff9a20', 10 - Math.cos(a) * 7, 10 - Math.sin(a) * 7, 10 + Math.cos(a) * 7, 10 + Math.sin(a) * 7);
      }
      disc(g, '#fff2a0', 10, 10, 2.5);
    }),
  );
export const cart = () =>
  m('cart', () =>
    outlined(40, 24, (g) => {
      R(g, '#d99a1c', 4, 6, 24, 13);
      R(g, '#ffcf45', 4, 6, 24, 5);
      R(g, '#fff2a0', 3, 4, 27, 2);
      for (let i = 0; i < 4; i++) R(g, '#d02a22', 7 + i * 5, 11, 3, 5);
      R(g, '#a86a10', 28, 15, 11, 2);
      R(g, '#ffcf45', 27, 2, 3, 8);
    }),
  );
const P = {
  coral: (g) => {
    for (const [x, h] of [
      [3, 8],
      [7, 15],
      [11, 11],
      [14, 6],
    ]) {
      R(g, '#b02a5a', x, 18 - h, 3, h);
      R(g, '#ff6a8a', x, 18 - h, 2, h);
      R(g, '#ffb0a0', x, 17 - h, 2, 2);
    }
    R(g, '#ff6a8a', 4, 12, 11, 2);
    R(g, '#b02a5a', 2, 16, 14, 2);
  },
  bricks: (g) => {
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 2 + (j > 0); i++) {
        const x = 1 + i * 7.5 + (j ? 0 : 4);
        R(g, '#6a3420', x, 1 + j * 6, 7, 5);
        R(g, '#b5653a', x, 1 + j * 6, 7, 4);
        R(g, '#d88a54', x, 1 + j * 6, 7, 1);
      }
  },
  chest: (g) => {
    R(g, '#8a5a2c', 1, 6, 22, 11);
    R(g, '#b9814a', 2, 1, 20, 5);
    R(g, '#5a361c', 1, 6, 22, 1);
    for (const x of [3, 18]) R(g, '#ffcf45', x, 1, 3, 16);
    R(g, '#fff2a0', 10, 6, 4, 4);
    R(g, '#241018', 11, 7, 2, 2);
  },
  bones: (g) => {
    line(g, '#cfc7a8', 2, 9, 16, 4, 2);
    line(g, '#f2ecd2', 2, 4, 17, 9, 2);
    disc(g, '#f2ecd2', 9, 4, 4, 3);
    R(g, '#241018', 7, 3, 2, 2);
    R(g, '#241018', 10, 3, 2, 2);
  },
  idol: (g) => {
    R(g, '#a86a10', 2, 18, 12, 4);
    R(g, '#ffcf45', 4, 8, 8, 10);
    R(g, '#fff2a0', 4, 8, 2, 10);
    disc(g, '#ffcf45', 8, 5, 4, 4);
    R(g, '#a86a10', 5, 1, 6, 1);
    R(g, '#d02a22', 6, 4, 1, 1);
    R(g, '#d02a22', 9, 4, 1, 1);
    R(g, '#a86a10', 5, 12, 6, 1);
  },
  melon: (g) => {
    disc(g, '#1f6a2c', 9, 8, 8, 6);
    disc(g, '#4aa83c', 8, 7, 6, 4.5);
    for (let i = 0; i < 4; i++) R(g, '#1f6a2c', 3 + i * 4, 4, 1, 8);
    R(g, '#b4f59a', 5, 4, 4, 1);
    R(g, '#6a4020', 8, 1, 2, 2);
  },
  stump: (g) => {
    R(g, '#6a4020', 2, 4, 20, 12);
    R(g, '#8a5a2c', 3, 5, 8, 11);
    disc(g, '#e2ad70', 12, 4, 10, 3);
    disc(g, '#b9814a', 12, 4, 6, 2);
    disc(g, '#e2ad70', 12, 4, 3, 1);
    R(g, '#4aa83c', 1, 13, 5, 3);
    R(g, '#4aa83c', 17, 14, 6, 2);
  },
  jar: (g) => {
    disc(g, '#b4632f', 8, 11, 6, 6);
    disc(g, '#dd8a4c', 7, 10, 4, 4.5);
    R(g, '#b4632f', 5, 3, 6, 3);
    R(g, '#f0aa68', 4, 2, 8, 2);
    R(g, '#7a3a18', 3, 11, 10, 1);
  },
  urn: (g) => {
    disc(g, '#8a93b8', 9, 11, 7, 7);
    disc(g, '#d6dcf2', 7, 10, 4.5, 5.5);
    R(g, '#8a93b8', 6, 2, 6, 4);
    R(g, '#f4f6ff', 5, 1, 8, 2);
    R(g, '#3f63d8', 2, 11, 14, 2);
    R(g, '#8a93b8', 5, 18, 8, 3);
    R(g, '#d99a1c', 1, 6, 2, 5);
    R(g, '#d99a1c', 15, 6, 2, 5);
  },
  skull: (g) => {
    disc(g, '#cfc7a8', 7, 6, 6, 5);
    disc(g, '#f2ecd2', 6, 5, 4, 3.5);
    R(g, '#cfc7a8', 4, 9, 6, 2);
    R(g, '#241018', 3, 5, 3, 3);
    R(g, '#241018', 8, 5, 3, 3);
    R(g, '#241018', 6, 8, 1, 1);
    R(g, '#241018', 5, 10, 1, 1);
    R(g, '#241018', 8, 10, 1, 1);
  },
  bucket: (g) => {
    for (let i = 0; i < 11; i++) R(g, i % 5 === 2 ? '#8b97ab' : '#8a5a2c', 1 + i * 0.25, 2 + i, 14 - i * 0.5, 1);
    for (let i = 0; i < 4; i++) R(g, '#5e3a18', 4 + i * 3, 3, 1, 9);
    R(g, '#5fb4ff', 2, 1, 12, 2);
    R(g, '#c8ecff', 4, 1, 4, 1);
  },
  crate: (g) => {
    R(g, '#a0683a', 1, 1, 18, 18);
    R(g, '#c98e54', 2, 2, 16, 3);
    for (let i = 0; i < 3; i++) R(g, '#6a4020', 2, 6 + i * 4, 16, 1);
    line(g, '#7a4c26', 3, 16, 16, 3, 2);
    R(g, '#6a4020', 1, 1, 2, 18);
    R(g, '#6a4020', 17, 1, 2, 18);
    R(g, '#e2ad70', 1, 1, 18, 1);
  },
  barrel: (g) => {
    for (let i = 0; i < 20; i++) {
      const w = 13 + Math.round(4 * Math.sin((i / 19) * Math.PI));
      R(g, '#8a5a2c', 9 - w / 2, 1 + i, w, 1);
      R(g, '#b9814a', 9 - w / 2 + 2, 1 + i, 4, 1);
      R(g, '#5e3a18', 9 + 2, 1 + i, 1, 1);
    }
    R(g, '#7d8799', 1, 5, 17, 2);
    R(g, '#7d8799', 1, 15, 17, 2);
    R(g, '#c9d2e0', 3, 5, 5, 1);
    R(g, '#c9d2e0', 3, 15, 5, 1);
  },
  hay: (g) => {
    R(g, '#c98f22', 1, 1, 25, 17);
    R(g, '#efc24c', 1, 1, 25, 6);
    for (let i = 0; i < 60; i++) R(g, hash(i) > 0.5 ? '#ffe07a' : '#8f6010', 2 + hash(i + 9) * 21, 2 + hash(i + 50) * 14, 3, 1);
    R(g, '#8a2f1c', 7, 1, 2, 17);
    R(g, '#8a2f1c', 18, 1, 2, 17);
  },
  cage: (g) => {
    R(g, '#8a5a2c', 1, 1, 17, 3);
    R(g, '#8a5a2c', 1, 15, 17, 3);
    R(g, '#241a24', 2, 4, 15, 11);
    disc(g, '#ffffff', 9, 11, 4, 3);
    R(g, '#fff', 11, 7, 3, 3);
    R(g, '#ff9a20', 14, 8, 2, 1);
    for (let i = 0; i < 6; i++) R(g, '#c98e54', 2 + i * 3, 4, 1, 11);
  },
  table: (g) => {
    R(g, '#6a4020', 5, 9, 4, 15);
    R(g, '#6a4020', 45, 9, 4, 15);
    R(g, '#8a2436', 2, 6, 50, 9);
    for (let i = 0; i < 10; i++) R(g, '#5a1226', 4 + i * 5, 8, 1, 7);
    R(g, '#ffcf45', 2, 14, 50, 1);
    R(g, '#c98e54', 1, 4, 52, 3);
    R(g, '#f0c890', 1, 4, 52, 1);
    for (const [x, h] of [
      [8, 3],
      [12, 4],
      [16, 2],
      [34, 4],
      [38, 3],
      [42, 4],
    ]) {
      R(g, '#d99a1c', x, 4 - h, 4, h);
      R(g, '#fff2a0', x, 4 - h, 3, 1);
    }
  },
};
const SZ = {
  coral: [18, 19],
  bricks: [24, 19],
  chest: [24, 18],
  bones: [20, 12],
  idol: [16, 23],
  melon: [18, 15],
  stump: [24, 17],
  jar: [16, 18],
  urn: [18, 22],
  skull: [14, 13],
  bucket: [16, 14],
  crate: [20, 20],
  barrel: [18, 22],
  hay: [27, 19],
  cage: [19, 19],
  table: [54, 25],
};
export const prop = (t) => m('p' + t, () => outlined(...SZ[t], P[t]));
export const CHUNK = {
  coral: ['#ff6a8a', '#ffb0a0', '#b02a5a'],
  bricks: ['#b5653a', '#d88a54', '#6a3420'],
  chest: ['#8a5a2c', '#ffcf45', '#fff2a0'],
  bones: ['#f2ecd2', '#cfc7a8'],
  idol: ['#ffcf45', '#fff2a0', '#a86a10'],
  jar: ['#b4632f', '#dd8a4c', '#7a3a18'],
  urn: ['#d6dcf2', '#8a93b8', '#3f63d8'],
  skull: ['#f2ecd2', '#cfc7a8'],
  bucket: ['#8a5a2c', '#5fb4ff'],
  crate: ['#a0683a', '#c98e54', '#6a4020'],
  barrel: ['#8a5a2c', '#b9814a', '#7d8799'],
  hay: ['#efc24c', '#ffe07a', '#c98f22'],
  cage: ['#c98e54', '#ffffff', '#8a5a2c'],
};
// pickup on the ground: bobbing, glowing in its rarity color
export function drawItem(g, it, clock, col) {
  const bob = Math.round(Math.sin(clock * 0.07 + it.id) * 2),
    a = it.age,
    blink = it.life - a < 180 && (clock >> 2) & 1;
  if (blink) return;
  const x = Math.round(it.x),
    y = Math.round(it.y) - 14 + bob;
  const pop = Math.min(1, a / 10);
  g.save();
  g.globalAlpha = 0.28 + 0.1 * Math.sin(clock * 0.1);
  if (it.type === 'ark') {
    g.globalAlpha = 0.5;
    for (let i = 0; i < 12; i++) {
      const q = (i / 12) * 6.283 + clock * 0.012;
      g.fillStyle = i % 2 ? '#fff2a0' : '#ffcf45';
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(q) * 62, y + Math.sin(q) * 62);
      g.lineTo(x + Math.cos(q + 0.2) * 62, y + Math.sin(q + 0.2) * 62);
      g.fill();
    }
  } else {
    g.globalCompositeOperation = 'lighter';
    disc(g, col, x, y, 15 * pop, 13 * pop);
    disc(g, col, x, y, 10 * pop, 9 * pop);
  }
  g.restore();
  if (pop < 1) {
    circle(g, '#fff', x, y, 4 + a, 1);
    return;
  }
  if (it.type === 'ark') g.drawImage(ark(), x - 21, y - 16);
  else if (it.type === 'shield') g.drawImage(shield(), x - 8, y - 14);
  else if (it.type === 'chariot') {
    g.drawImage(cart(), x - 19, y - 15);
    g.drawImage(wheel(), x - 15, y - 4);
  } else {
    const s = weapon(it.type);
    rot(g, s, it.type + '1', s.width / 2, s.height / 2, x, y, it.type === 'bow' ? 0.4 : -0.8);
  }
  for (let i = 0; i < 3; i++) {
    const p = ((clock + i * 23 + it.id * 7) % 60) / 60;
    R(g, col, x - 10 + hash(i + it.id) * 20, y + 10 - p * 26, 1, p < 0.7 ? 2 : 1);
  }
}
