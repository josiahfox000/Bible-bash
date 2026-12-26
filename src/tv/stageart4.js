// Leviathan: a ship in a storm, the thing that eats half of it, and the ship that comes to the rescue.
import { art, grad, R, line, disc, hash, big } from './gfx.js';
import { npc, once, edges } from './stageart.js';
import { bolt } from './sigs.js';
import { lite, alpha } from './stageart2.js';
import { DEVOUR as D } from '../core/hazards.js';
import { STAGES, W, H } from '../core/stages.js';
const SEA = 322, // water line
  UP = 64; // the ship picture starts this far down the screen
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const hzOf = (sim) => (sim?.hz?.kind === 'devour' ? sim.hz.t : 0);
// ---------- the ship. k: 0 = red striped sails, 1 = white sails with a fish
const shipArt = (k) =>
  once('ship' + k, () =>
    art(W, 300, (g) => {
      g.translate(0, -UP);
      const wood = k ? ['#4a2c18', '#8a5a30', '#b4804a', '#e0b078'] : ['#38200f', '#6e4424', '#96643a', '#c8945a'];
      // masts, ropes and sails, behind everything else
      for (const x of [204, 436]) {
        for (const e of [70, 320]) line(g, '#6a5a48', x, 84, x < 320 === e < 320 ? x + (x < 320 ? -120 : 120) : 320, 290, 1);
        R(g, wood[0], x - 4, 72, 9, 222);
        R(g, wood[2], x - 3, 72, 3, 222);
        for (let y = 0; y < 66; y++) {
          const w = 50 + Math.sin((y / 66) * Math.PI) * 7,
            X = x - w + Math.sin((y / 66) * Math.PI) * 5;
          for (let i = 0; i < w * 2; i += 2) {
            const s = k ? i > w * 1.7 : ((i / 18) | 0) & 1;
            const dim = i > w * 1.5 ? 1 : 0;
            R(
              g,
              k ? (s ? '#a8a8c0' : dim ? '#c4c4d6' : '#dcdce8') : s ? (dim ? '#6e1c26' : '#8e2832') : dim ? '#a89a84' : '#c4b69c',
              X + i,
              92 + y,
              2,
              1,
            );
          }
        }
        R(g, wood[0], x - 54, 88, 109, 5);
        R(g, wood[2], x - 54, 88, 109, 2);
        if (k) {
          // the fish
          for (let i = -22; i <= 22; i++) {
            const h = Math.sqrt(Math.max(0, 1 - ((i + 4) / 18) ** 2)) * 10;
            if (i < 14) {
              R(g, '#c08a20', x + i, 125 - h, 2, 2);
              R(g, '#c08a20', x + i, 125 + h, 2, 2);
            }
          }
          line(g, '#c08a20', x + 12, 122, x + 23, 134, 2);
          line(g, '#c08a20', x + 12, 128, x + 23, 116, 2);
          R(g, '#c08a20', x - 14, 122, 2, 2);
        }
        const f = x < 320 ? -1 : 1;
        for (let i = 0; i < 16; i++) R(g, k ? '#ffcf45' : '#d02a22', x + f * i, 72 + i * 0.3, 1, 9 - i * 0.5);
      }
      // rail behind the deck
      for (let x = 62; x < 580; x += 15) R(g, wood[0], x, 280, 3, 14);
      R(g, wood[1], 58, 278, 524, 3);
      // hull
      for (let x = 34; x < 606; x++) {
        const u = Math.abs(x - 320) / 286,
          top = x > 56 && x < 584 ? 294 : 294 - ((x <= 56 ? 56 - x : x - 584) / 22) ** 1.5 * 46,
          bot = 294 + 62 * Math.sqrt(Math.max(0, 1 - u ** 5)) * (1 - u * 0.2);
        for (let y = Math.floor(top); y < bot; y++) {
          const r = Math.floor((y - 294 + u * u * 26) / 9);
          const seam = (y - 294 + Math.round(u * u * 26)) % 9 === 0;
          R(g, seam ? wood[0] : hash(r * 7 + ((x / 46) | 0)) > 0.5 ? wood[1] : wood[2], x, y, 1, 1);
        }
        R(g, wood[3], x, top, 1, 3);
        R(g, wood[0], x, top + 3, 1, 1);
      }
      for (let x = 100; x < 560; x += 46) {
        disc(g, wood[0], x, 312, 6, 6);
        disc(g, k ? '#c08a20' : '#8e2832', x, 312, 4, 4);
      }
      for (const x of [36, 602]) {
        disc(g, wood[0], x, 246, 7, 7);
        disc(g, wood[3], x, 246, 5, 5);
        disc(g, wood[1], x, 246, 2, 2);
      }
      // the parts you can stand on
      for (const p of STAGES.leviathan.plats) {
        const m = p.x < 320 ? 204 : 436;
        for (const x of [p.x + 4, p.x + p.w - 5]) line(g, '#6a5a48', x, p.y, m, p.y - 40, 1);
        g.drawImage(plank(p.w, k), p.x, p.y);
      }
    }),
  );
const plank = (w, k) =>
  once(`plank${w}${k}`, () =>
    art(w, 10, (g) => {
      R(g, k ? '#8a5a30' : '#6e4424', 0, 0, w, 8);
      R(g, k ? '#e0b078' : '#c8945a', 0, 0, w, 3);
      for (let i = 9; i < w; i += 14) R(g, '#2a160a', i, 1, 1, 6);
      edges(g, w, 8);
    }),
  );
// one half, with bite marks where the other half used to be
const halfArt = (k, side, bitten) =>
  once(`half${k}${side}${bitten}`, () =>
    art(320, 300, (g) => {
      g.drawImage(shipArt(k), side > 0 ? -320 : 0, 0);
      if (!bitten) return;
      const e = side > 0 ? 0 : 320;
      g.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 5; i++) disc(g, '#000', e, 244 + i * 14, 9 + (i % 2) * 5, 8);
      g.globalCompositeOperation = 'source-over';
      for (let i = 0; i < 12; i++)
        line(
          g,
          i & 1 ? '#e0b078' : '#6e4424',
          e - side * -4,
          233 + i * 5,
          e + side * -(5 + hash(i) * 12) + side * 6,
          230 + i * 5 + hash(i + 3) * 6,
          2,
        );
    }),
  );
const crew = (g, k, side, c, scared) => {
  if (k === 0 && side < 0) npc(g, 'jonah', scared ? 'panic' : c % 400 < 260 ? 'shake' : 'panic', 262, 293, 1, 0.4); // not again
  if (k === 0 && side > 0) npc(g, 'mason2', scared ? 'panic' : 'point', 388, 293, 1, 0.4);
  if (k === 1) npc(g, side < 0 ? 'andrew2' : 'shep3', 'cheer', side < 0 ? 262 : 388, 293, side < 0 ? -1 : 1, 0.35);
};
export function drawShip(g, sim) {
  const s = sim?.ship || { k: 0, off: 0, half: 0 },
    c = sim?.clock || 0,
    t = hzOf(sim);
  const half = (side, bitten) => {
    crew(g, s.k, side, c, t > 0);
    g.drawImage(halfArt(s.k, side, bitten), side > 0 ? 320 : 0, UP);
  };
  if (s.next) {
    g.save();
    g.translate(Math.round(s.next), 0);
    for (const side of [-1, 1]) {
      crew(g, s.k ^ 1, side, c, false);
      g.drawImage(halfArt(s.k ^ 1, side, 0), side > 0 ? 320 : 0, UP);
    }
    g.restore();
  }
  if (!s.half) {
    half(-1, 0);
    half(1, 0);
  } else if (!s.sunk) {
    const px = 320 + s.half * 132;
    g.save();
    g.translate(px, 294 + s.dy);
    g.rotate(-s.half * s.ang);
    g.translate(-px, -294);
    half(s.half, 1);
    g.restore();
  }
}
// ---------- him. One jaw, standing upright, tip at the top; the mouth side is the right-hand edge.
const JW = 190,
  JH = 440;
const girth = (v) => 172 * Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, v / 270)) ** 2)) + (v > 270 ? (v - 270) * 0.05 : 0);
const jaw = () =>
  once('levjaw', () =>
    art(JW + 40, JH, (g) => {
      const e = JW; // the lips
      // spines down the back
      for (let i = 0; i < 11; i++) {
        const v = 34 + i * 36,
          w = girth(v);
        for (let j = 0; j < 26; j++) R(g, j < 12 ? '#0c4a50' : '#1c8a80', e - w - 14 + j * 0.8, v - 22 + j, 18 - j * 0.3, 1);
      }
      for (let v = 0; v < JH; v++) {
        const w = girth(v);
        R(g, '#04141c', e - w - 2, v, w + 2, 1);
        for (let i = 0; i < w; i += 2) {
          const u = i / w,
            sc = (Math.floor(i / 11) + Math.floor(v / 9)) & 1;
          const col =
            u < 0.12
              ? '#0a3038'
              : u < 0.35
                ? sc
                  ? '#12505a'
                  : '#0e444e'
                : u < 0.72
                  ? sc
                    ? '#1a6e70'
                    : '#165f64'
                  : sc
                    ? '#2a9088'
                    : '#238078';
          R(g, col, e - w + i, v, 2, 1);
        }
        if (v % 9 === 0) for (let i = 4; i < w - 20; i += 11) R(g, '#3cb8a0', e - w + i, v, 5, 1);
        if (v > 12) {
          R(g, '#0a3038', e - 15, v, 2, 1);
          R(g, '#c04058', e - 13, v, 8, 1);
          R(g, '#e87088', e - 13, v, 2, 1);
        }
      }
      // teeth as long as a man
      for (let i = 0; i < 9; i++) {
        const v = 26 + i * 33,
          L = i & 1 ? 20 : 34;
        for (let j = 0; j < 20; j++) {
          const l = L * (1 - j / 20);
          R(g, '#8a8468', e - 6, v + j - 4, l + 1, 1);
          R(g, '#fff8dc', e - 6, v + j - 4, l * 0.8, 1);
        }
      }
      // the eye
      const ex = e - 104,
        ey = 172;
      disc(g, '#04141c', ex, ey, 30, 21);
      disc(g, '#ff8a1e', ex, ey, 26, 17);
      disc(g, '#ffe14a', ex - 1, ey - 1, 19, 13);
      disc(g, '#fff6b0', ex - 4, ey - 4, 8, 5);
      R(g, '#12060f', ex - 3, ey - 15, 7, 30);
      for (let i = 0; i < 46; i++) R(g, i < 40 ? '#04141c' : '#1a6e70', ex - 32 + i * 1.4, ey - 30 + i * 0.55, 3, 11);
      for (let i = 0; i < 4; i++) line(g, '#0a3038', ex - 20 + i * 9, ey + 26, ex - 26 + i * 10, ey + 44, 3);
      disc(g, '#04141c', e - 34, 56, 6, 9);
    }),
  );
// both jaws around x, tips at y = top, open by `a`
function maw(g, x, top, a) {
  const base = top + JH - 30;
  for (const s of [1, -1]) {
    g.save();
    g.translate(Math.round(x), Math.round(base));
    g.scale(s, 1);
    g.rotate(-a);
    g.drawImage(jaw(), -JW + 3, -(JH - 30));
    g.restore();
  }
}
// jaws shut and dimmed, for lurking behind the ship
const lurking = () =>
  once('levlurk', () =>
    art(460, JH, (g) => {
      maw(g, 230, 0, 0);
      g.globalCompositeOperation = 'source-atop';
      g.globalAlpha = 0.5;
      R(g, '#0a1a30', 0, 0, 460, JH);
    }),
  );
// one coil of him, arching out of the sea, drawn once per size and color
const coil = (r, dark) =>
  once(`coil${r}${dark[0]}`, () =>
    art(r * 2.8, r * 1.5, (g) => {
      const x = r * 1.4,
        y = r * 1.35;
      for (let i = 0; i <= 26; i++) {
        const a = Math.PI + (i / 26) * Math.PI,
          X = x + Math.cos(a) * r,
          Y = y + Math.sin(a) * r * 0.86,
          t = r * 0.27;
        if (i % 3 === 0)
          for (let j = 0; j < 9; j++) R(g, dark[0], X + Math.cos(a) * (t + j) - 2, Y + Math.sin(a) * (t + j), 5 - j * 0.4, 2);
        disc(g, dark[1], X, Y, t, t);
      }
      for (let i = 0; i <= 26; i++) {
        const a = Math.PI + (i / 26) * Math.PI;
        disc(g, (i >> 1) & 1 ? dark[2] : dark[3], x + Math.cos(a) * r * 1.03, y + Math.sin(a) * r * 0.9, r * 0.17, r * 0.17);
      }
    }),
  );
const hump = (g, x, y, r, dark) => g.drawImage(coil(r, dark), Math.round(x - r * 1.4), Math.round(y - r * 1.35));
export const ART4 = {
  back: () =>
    art(W, H, (g) => {
      grad(g, 0, 0, W, 250, ['#0a1026', '#141e3c', '#22345a', '#36506e', '#54707e']);
      disc(g, '#c8d8e0', 320, 74, 27);
      disc(g, '#eef6fa', 317, 71, 22);
      for (let L = 0; L < 3; L++)
        for (let i = 0; i < 26; i++)
          disc(
            g,
            ['#0c1228', '#141c38', '#1e2a4a'][L],
            hash(i + L * 40) * W,
            40 + L * 17 + hash(i + 70) * 18 - (Math.abs(hash(i + L * 40) - 0.5) < 0.09 ? 26 : 0),
            34 + hash(i + 5) * 40,
            12,
          );
      grad(g, 0, 226, W, 134, ['#2a5068', '#1a3a56', '#102a44', '#081a30']);
      for (let i = 0; i < 160; i++)
        R(g, i % 3 ? '#3a6880' : '#0c2038', hash(i) * W, 228 + hash(i + 4) * 110, 6 + hash(i + 8) * 24, 1);
    }),
};
export function back4(g, c, sim) {
  const t = hzOf(sim),
    f = c % 460;
  if (f < 7 || (f > 13 && f < 18)) {
    alpha(g, 0.25, () => R(g, '#dceaff', 0, 0, W, 240));
    bolt(g, 70 + hash(Math.floor(c / 460)) * 500, 34, 228, Math.floor(c / 460), 1);
  }
  // swells far off, and his back going by among them
  const far = ['#0e2a3c', '#0a2030', '#123648', '#174256'];
  const near = ['#0c343c', '#08222c', '#124e54', '#1a6464'];
  for (let i = 0; i < 3; i++) {
    const p = (c * 0.0022 + i * 0.12) % 1.5;
    if (p < 1) hump(g, 700 - ((c * 0.22 + i * 96) % 1100) * 0.8, 262 + 62 * (1 - Math.sin(p * Math.PI)), 34, far);
  }
  if (t && t < D.snap) {
    // he passes right behind the ship on his way to the half he wants
    const u = t / D.snap,
      side = sim.hz.dir;
    for (let i = 0; i < 4; i++) {
      const x = 320 + side * (-470 + u * 640 - i * 128);
      hump(g, x, 300 + 24 * Math.sin(u * 9 + i * 1.3), 74, near);
    }
  } else if (t > 236 && t < D.end - 20) {
    // still hungry: watching from behind while everybody scrambles
    const u = clamp01((t - 236) / 60) * clamp01((D.end - 20 - t) / 50),
      x = 320 - sim.hz.dir * 214 + Math.sin(c * 0.02) * 12;
    g.drawImage(lurking(), Math.round(x - 230), Math.round(340 - 300 * u + Math.sin(c * 0.05) * 4));
  }
  for (let L = 0; L < 2; L++)
    for (let x = 0; x < W; x += 5) {
      const y = 246 + L * 26 + Math.sin(x * (0.03 - L * 0.008) + c * (0.03 + L * 0.02)) * (5 + L * 3);
      R(g, ['#1e4862', '#183c56'][L], x, y, 5, L ? 100 : 40);
      R(g, ['#4a7c94', '#5a90a8'][L], x, y, 5, 2);
    }
}
export function front4(g, sim, c) {
  const h = sim.hz,
    t = hzOf(sim),
    side = h.dir,
    X = 320 + side * 150;
  if (t && t < D.snap) {
    if ((t >> 3) & 1) {
      alpha(g, 0.4, () => R(g, '#ff3018', side > 0 ? 320 : 0, 34, 320, H));
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 3; j++)
          for (let k = 0; k < 12; k++)
            R(g, '#ffe14a', X - side * (-90 + i * 42 + (k < 6 ? k : 11 - k)), 110 + j * 62 + k * 2, 4, 2);
    }
    // the water goes dark under the half he is coming for
    const u = t / D.snap;
    alpha(g, 0.6 * u, () => disc(g, '#020a14', X, 344, 40 + 150 * u, 12));
    if (t > 60) for (const s of [-1, 1]) lite(g, 0.5 * u, () => disc(g, '#ff8a1e', X + s * 62, 345, 13, 5));
  }
  if (t > D.snap - 34 && t < 262) {
    const up = clamp01((t - D.snap + 34) / 26),
      down = clamp01((t - D.snap - 22) / 60),
      open = t < D.snap - 8 ? 0.36 : 0.36 * clamp01((D.snap - t) / 8);
    maw(g, X, 372 - 344 * (1 - (1 - up) ** 2) + 400 * down * down, open);
    for (let i = 0; i < 40; i++) {
      const a = (hash(i) + c * 0.03) % 1;
      R(
        g,
        i % 3 ? '#cfe8f4' : '#ffffff',
        X + (hash(i + 3) - 0.5) * 380,
        SEA - Math.sin(a * Math.PI) * (40 + hash(i + 5) * 110) * (1 - down),
        3,
        4,
      );
    }
  }
  if (sim.ship?.next && t < D.glide && (c >> 4) & 1 && t > D.sail + 60) {
    // which way to go
    const x = 320 + side * 14;
    for (let i = 0; i < 3; i++)
      for (let k = 0; k < 14; k++) R(g, '#5dff5a', x + side * (i * 16 + (k < 7 ? k : 13 - k)), 226 + k * 2, 4, 2);
    big(g, 'JUMP!', 320 + side * 40, 204, 1, ['#fff', '#d8ffd0', '#5dff5a']);
  }
  // the sea in front of the ship
  const rough = t ? 1.7 : 1;
  alpha(g, 0.74, () => {
    for (let x = -20; x < W + 20; x += 4) {
      const y = SEA + Math.sin(x * 0.034 + c * 0.06) * 4 * rough + Math.sin(x * 0.013 - c * 0.04) * 3 * rough;
      R(g, '#1c5674', x, y, 4, 16);
      R(g, '#103a58', x, y + 16, 4, 50);
    }
  });
  for (let x = -20; x < W + 20; x += 4) {
    const y = SEA + Math.sin(x * 0.034 + c * 0.06) * 4 * rough + Math.sin(x * 0.013 - c * 0.04) * 3 * rough;
    R(g, '#d8f0fa', x, y - 1, 4, 2);
    R(g, '#6ab0cc', x, y + 1, 4, 2);
    if (hash((x >> 2) + (c >> 4)) > 0.86) R(g, '#ffffff', x, y - 4, 2, 2);
  }
  // rain
  for (let i = 0; i < 60; i++) {
    const y = 34 + ((hash(i) * 330 + c * 9) % 330),
      x = (hash(i + 3) * 760 - c * 2.4 + 76000) % 760;
    R(g, i % 3 ? '#8ab0c8' : '#c8e0ee', x, y, 1, 7);
  }
}
