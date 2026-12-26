// Procedural 16-bit fighters: a joint rig rasterized into shaded, outlined pixel sprites.
// Angles in degrees. Limbs: 0 = straight down, + = forward (the way the fighter faces).
export const SW = 112,
  SH = 104,
  OX = 56,
  OY = 88; // sprite box; origin = between the feet

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const ramp = (...c) => c.map(hex); // [outline-dark, shadow, base, light, highlight]
const SKIN = {
  tan: ramp('#4a1f16', '#8a4526', '#c47a45', '#e8a868', '#ffd59a'),
  olive: ramp('#3f2214', '#7a4a26', '#b07a42', '#d6a463', '#f5d193'),
  brown: ramp('#2c140f', '#5d3019', '#8d5230', '#b67848', '#dfa56c'),
  dark: ramp('#1f0e0e', '#432217', '#6b3a24', '#935a37', '#c08a58'),
  fair: ramp('#54261c', '#a05a38', '#dc9a68', '#f7c594', '#ffe6c0'),
};
const C = {
  blue: ramp('#101c48', '#1f3f94', '#2f6ad8', '#5f9cff', '#a8ccff'),
  teal: ramp('#07302f', '#0f625c', '#1c9a8c', '#3fd0bc', '#a0f5e4'),
  gold: ramp('#4a2606', '#9a5a0c', '#dd981c', '#ffcf45', '#fff2a0'),
  pink: ramp('#4a1030', '#96285f', '#d94f8f', '#ff8cbc', '#ffcce2'),
  orange: ramp('#4a1a06', '#9a400c', '#e0701c', '#ff9f48', '#ffd59a'),
  green: ramp('#0f3010', '#24641f', '#429c34', '#74cf55', '#c0f59a'),
  purple: ramp('#26104a', '#4b2690', '#7747cc', '#a87bf5', '#d9c0ff'),
  grey: ramp('#23262f', '#4c5260', '#868e9e', '#b9c1cf', '#eef2f8'),
  rust: ramp('#3a120c', '#782c1a', '#b54c2e', '#e47b52', '#ffb893'),
  lime: ramp('#103018', '#1c6a3c', '#2ca45e', '#5cdc8e', '#b4ffd0'),
  red: ramp('#400808', '#8a1414', '#d02a22', '#ff5a40', '#ffae88'),
  mustard: ramp('#2b2a0c', '#5a5618', '#8d8a2a', '#b9b84a', '#e6e68c'),
  white: ramp('#3a3a4c', '#8688a0', '#c9cbd9', '#eeeef5', '#ffffff'),
  leather: ramp('#24110a', '#4b2614', '#7a4423', '#a86a3a', '#d39a62'),
  black: ramp('#07060c', '#17141f', '#2a2634', '#463f54', '#6f6782'),
  brownhair: ramp('#1a0c08', '#3a1d10', '#5e331a', '#87512b', '#b57d49'),
  greyhair: ramp('#2c2e38', '#5c6070', '#959bab', '#c9cedb', '#f4f7ff'),
  redhair: ramp('#380f08', '#78260e', '#b84a18', '#e67a30', '#ffb468'),
  gore: ramp('#fff', '#fff', '#fff', '#fff', '#fff').map(() => [255, 255, 255]),
};
// hair: bald|short|long|curly|mohawk|tail|topknot|hood   beard: none|full|long|goatee|stubble
export const LOOK = {
  peter: { skin: 'tan', cloth: 'blue', trim: 'white', hair: 'bald', beard: 'full', hc: 'greyhair', sash: 1 },
  andrew: { skin: 'olive', cloth: 'teal', trim: 'gold', hair: 'long', beard: 'full', hc: 'redhair', band: 'teal' },
  james: { skin: 'brown', cloth: 'gold', trim: 'black', hair: 'mohawk', beard: 'full', hc: 'black', wrist: 'gold' },
  john: { skin: 'fair', cloth: 'pink', trim: 'white', hair: 'long', beard: 'none', hc: 'brownhair', sash: 1 },
  philip: { skin: 'tan', cloth: 'orange', trim: 'white', hair: 'curly', beard: 'goatee', hc: 'brownhair' },
  bart: { skin: 'dark', cloth: 'green', trim: 'gold', hair: 'short', beard: 'long', hc: 'black', band: 'gold' },
  matthew: { skin: 'olive', cloth: 'purple', trim: 'gold', hair: 'hood', beard: 'goatee', hc: 'black', hood: 'purple', chain: 1 },
  thomas: { skin: 'fair', cloth: 'grey', trim: 'black', hair: 'short', beard: 'full', hc: 'brownhair', sash: 1 },
  less: { skin: 'brown', cloth: 'rust', trim: 'gold', hair: 'topknot', beard: 'stubble', hc: 'black', scale: 0.86 },
  thad: { skin: 'dark', cloth: 'lime', trim: 'white', hair: 'curly', beard: 'full', hc: 'black', wrist: 'white' },
  simon: { skin: 'tan', cloth: 'red', trim: 'black', hair: 'tail', beard: 'long', hc: 'redhair', band: 'red', paint: 1 },
  // crowd
  jesus: {
    skin: 'olive',
    cloth: 'white',
    trim: 'red',
    hair: 'long',
    beard: 'full',
    hc: 'brownhair',
    robe: 1,
    bare: 1,
    sash2: 'red',
    scale: 1.08,
  },
  changer: { skin: 'tan', cloth: 'purple', trim: 'gold', hair: 'turban', beard: 'goatee', hc: 'black', robe: 1, scale: 0.82 },
  changer2: { skin: 'olive', cloth: 'green', trim: 'gold', hair: 'turban', beard: 'full', hc: 'black', robe: 1, scale: 0.82 },
  phar1: { skin: 'fair', cloth: 'blue', trim: 'white', hair: 'tall', beard: 'long', hc: 'greyhair', robe: 1, scale: 0.84 },
  phar2: { skin: 'tan', cloth: 'black', trim: 'gold', hair: 'tall', beard: 'long', hc: 'black', robe: 1, scale: 0.84 },
  phar3: { skin: 'olive', cloth: 'rust', trim: 'white', hair: 'tall', beard: 'long', hc: 'greyhair', robe: 1, scale: 0.8 },
  roman: { skin: 'fair', cloth: 'red', trim: 'gold', hair: 'helm', beard: 'none', hc: 'grey', robe: 1, armor: 1, scale: 0.8 },
  mary: {
    skin: 'olive',
    cloth: 'blue',
    trim: 'white',
    hair: 'hood',
    hood: 'blue',
    beard: 'none',
    hc: 'brownhair',
    robe: 1,
    scale: 0.76,
  },
  mourn: {
    skin: 'tan',
    cloth: 'black',
    trim: 'grey',
    hair: 'hood',
    hood: 'black',
    beard: 'none',
    hc: 'black',
    robe: 1,
    scale: 0.76,
  },
  joseph: { skin: 'tan', cloth: 'leather', trim: 'mustard', hair: 'short', beard: 'full', hc: 'brownhair', robe: 1, scale: 0.82 },
  shep1: {
    skin: 'olive',
    cloth: 'mustard',
    trim: 'leather',
    hair: 'hood',
    hood: 'rust',
    beard: 'full',
    hc: 'black',
    robe: 1,
    scale: 0.8,
  },
  shep2: {
    skin: 'brown',
    cloth: 'grey',
    trim: 'leather',
    hair: 'hood',
    hood: 'teal',
    beard: 'none',
    hc: 'black',
    robe: 1,
    scale: 0.7,
  },
  shep3: {
    skin: 'tan',
    cloth: 'rust',
    trim: 'leather',
    hair: 'hood',
    hood: 'white',
    beard: 'long',
    hc: 'greyhair',
    robe: 1,
    scale: 0.8,
  },
  moses: {
    skin: 'olive',
    cloth: 'red',
    trim: 'white',
    hair: 'long',
    beard: 'long',
    hc: 'greyhair',
    robe: 1,
    sash2: 'white',
    scale: 0.9,
  },
  egypt: {
    skin: 'brown',
    cloth: 'white',
    trim: 'gold',
    hair: 'hood',
    hood: 'blue',
    beard: 'none',
    hc: 'black',
    robe: 1,
    scale: 0.7,
  },
  mason1: { skin: 'brown', cloth: 'leather', trim: 'white', hair: 'turban', beard: 'full', hc: 'black', scale: 0.74 },
  mason2: { skin: 'tan', cloth: 'rust', trim: 'leather', hair: 'short', beard: 'stubble', hc: 'brownhair', scale: 0.74 },
  mason3: { skin: 'dark', cloth: 'grey', trim: 'gold', hair: 'curly', beard: 'none', hc: 'black', scale: 0.74 },
  jonah: { skin: 'fair', cloth: 'teal', trim: 'leather', hair: 'short', beard: 'full', hc: 'greyhair', robe: 1, scale: 0.8 },
  daniel: { skin: 'olive', cloth: 'purple', trim: 'gold', hair: 'long', beard: 'full', hc: 'black', robe: 1, scale: 0.8 },
  neb: { skin: 'tan', cloth: 'purple', trim: 'gold', hair: 'crown', beard: 'long', hc: 'black', robe: 1, scale: 0.86 },
  shad: { skin: 'olive', cloth: 'blue', trim: 'gold', hair: 'turban', beard: 'goatee', hc: 'black', robe: 1, scale: 0.78 },
  mesh: { skin: 'tan', cloth: 'green', trim: 'gold', hair: 'turban', beard: 'full', hc: 'black', robe: 1, scale: 0.78 },
  abed: { skin: 'brown', cloth: 'orange', trim: 'white', hair: 'turban', beard: 'none', hc: 'black', robe: 1, scale: 0.78 },
  andrew2: { skin: 'olive', cloth: 'teal', trim: 'gold', hair: 'turban', beard: 'full', hc: 'black', robe: 1, scale: 0.8 },
  adam: { skin: 'tan', cloth: 'green', trim: 'lime', hair: 'curly', beard: 'full', hc: 'brownhair', scale: 0.8 },
  eve: { skin: 'olive', cloth: 'green', trim: 'lime', hair: 'long', beard: 'none', hc: 'redhair', robe: 1, scale: 0.74 },
  angel: { skin: 'fair', cloth: 'white', trim: 'gold', hair: 'long', beard: 'none', hc: 'gold', robe: 1, scale: 0.82 },
  samson: {
    skin: 'tan',
    cloth: 'leather',
    trim: 'gold',
    hair: 'long',
    beard: 'full',
    hc: 'brownhair',
    wrist: 'grey',
    scale: 1.3,
  },
  king1: { skin: 'fair', cloth: 'purple', trim: 'gold', hair: 'crown', beard: 'long', hc: 'greyhair', robe: 1, scale: 0.86 },
  king2: { skin: 'dark', cloth: 'red', trim: 'gold', hair: 'crown', beard: 'full', hc: 'black', robe: 1, scale: 0.86 },
  king3: { skin: 'olive', cloth: 'teal', trim: 'gold', hair: 'crown', beard: 'goatee', hc: 'brownhair', robe: 1, scale: 0.86 },
  phil1: {
    skin: 'tan',
    cloth: 'rust',
    trim: 'gold',
    hair: 'plume',
    plume: 'red',
    beard: 'goatee',
    hc: 'black',
    wrist: 'gold',
    scale: 0.92,
  },
  phil2: {
    skin: 'olive',
    cloth: 'black',
    trim: 'gold',
    hair: 'plume',
    plume: 'white',
    beard: 'none',
    hc: 'black',
    wrist: 'gold',
    scale: 0.96,
  },
  phil3: {
    skin: 'brown',
    cloth: 'purple',
    trim: 'gold',
    hair: 'plume',
    plume: 'orange',
    beard: 'full',
    hc: 'black',
    wrist: 'gold',
    scale: 0.92,
  },
  goliath: {
    skin: 'tan',
    cloth: 'red',
    trim: 'gold',
    hair: 'helm',
    beard: 'long',
    hc: 'black',
    wrist: 'gold',
    chain: 1,
    paint: 1,
    big: 2.25,
  },
  judas: { skin: 'olive', cloth: 'mustard', trim: 'black', hair: 'hood', beard: 'full', hc: 'black', hood: 'mustard' },
};
const D = Math.PI / 180;
export const BASE = {
  x: 0,
  y: 0,
  rot: 0,
  lean: 8,
  head: 0,
  sh: 1,
  bulk: 1,
  bs: 20,
  be: 95,
  fs: 48,
  fe: 88,
  bh: -20,
  bk: 14,
  fh: 26,
  fk: 22,
  mouth: 0,
  eyes: 1,
  scale: 1,
};
export const pose = (o) => ({ ...BASE, ...o });
export const lerpPose = (a, b, t) => {
  const r = {};
  for (const k in a) r[k] = typeof a[k] === 'number' ? a[k] + ((b[k] ?? a[k]) - a[k]) * t : a[k];
  return r;
};
export function keys(list, t) {
  // [[time, pose], ...] with smoothing
  if (t <= list[0][0]) return list[0][1];
  for (let i = 1; i < list.length; i++)
    if (t <= list[i][0]) {
      let u = (t - list[i - 1][0]) / (list[i][0] - list[i - 1][0] || 1);
      u = u * u * (3 - 2 * u);
      return lerpPose(list[i - 1][1], list[i][1], u);
    }
  return list[list.length - 1][1];
}

export function joints(p, s = 1) {
  s *= p.scale;
  const v = (a, l) => [Math.sin(a * D) * l, Math.cos(a * D) * l];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const TH = 10 * s,
    SHN = 10.5 * s,
    TO = 15 * s,
    UA = 8.5 * s,
    FA = 8.5 * s;
  const mk = (hip) => {
    const leg = (h, k, dx) => {
      const h0 = [hip[0] + dx, hip[1]];
      const kn = add(h0, v(h, TH));
      return [h0, kn, add(kn, v(h - k, SHN))];
    };
    return [leg(p.bh, p.bk, -2.2 * s), leg(p.fh, p.fk, 2.2 * s)];
  };
  let hip = [0, 0];
  let legs = mk(hip);
  const low = Math.max(legs[0][2][1], legs[1][2][1]);
  hip = [p.x, -low - 2.5 * s + p.y];
  legs = mk(hip);
  const up = v(180 - p.lean, 1); // unit vector up the spine
  const fw = [-up[1], up[0]];
  const at = (u, f) => [hip[0] + up[0] * u + fw[0] * f, hip[1] + up[1] * u + fw[1] * f];
  const neck = at(TO + 1 * s, 0);
  const bS = at(TO - 2.2 * s, -6.6 * s * p.sh),
    fS = at(TO - 2.4 * s, 5.4 * s * p.sh);
  const arm = (S, a, e) => {
    const el = add(S, v(a + p.lean * -0.3, UA));
    return [S, el, add(el, v(a + e, FA))];
  };
  const bA = arm(bS, p.bs, p.be),
    fA = arm(fS, p.fs, p.fe);
  const hd = add(neck, v(180 - p.lean * 0.5 - p.head, 6.3 * s));
  const j = { s, hip, up, fw, at, neck, head: hd, TO, bL: legs[0], fL: legs[1], bA, fA };
  if (p.rot) {
    // spin about the body's middle (flips, knockouts)
    const c = at(TO * 0.4, 0),
      sn = Math.sin(p.rot * D),
      cs = Math.cos(p.rot * D);
    const R = (q) => [c[0] + (q[0] - c[0]) * cs - (q[1] - c[1]) * sn, c[1] + (q[0] - c[0]) * sn + (q[1] - c[1]) * cs];
    const R0 = (q) => [q[0] * cs - q[1] * sn, q[0] * sn + q[1] * cs];
    j.at = (u, f) => R(at(u, f));
    j.up = R0(up);
    j.fw = R0(fw);
    for (const k of ['hip', 'neck', 'head']) j[k] = R(j[k]);
    for (const k of ['bL', 'fL', 'bA', 'fA']) j[k] = j[k].map(R);
  }
  j.hrot = p.rot + p.lean * 0.4 + p.head;
  return j;
}

class Buf {
  // k > 1: a bigger canvas for giants, with details (eyes, straps) drawn k pixels wide
  constructor(k = 1) {
    this.k = Math.round(k);
    this.w = Math.round(SW * k);
    this.h = Math.round(SH * k);
    this.ox = Math.round(OX * k);
    this.oy = Math.round(OY * k);
    this.c = new Uint8ClampedArray(this.w * this.h * 4);
    this.g = new Uint8Array(this.w * this.h);
    this.n = 0;
  }
  // tapered capsule with spherical shading; new group darkens its rim where it overlaps older parts
  cap(a, b, r0, r1, R, { bias = 0, rim = true, clip } = {}) {
    const g = ++this.n;
    const ax = a[0] + this.ox,
      ay = a[1] + this.oy,
      bx = b[0] + this.ox,
      by = b[1] + this.oy;
    const m = Math.max(r0, r1) + 1;
    const dx = bx - ax,
      dy = by - ay,
      L2 = dx * dx + dy * dy || 1e-6;
    for (let y = Math.max(0, Math.floor(Math.min(ay, by) - m)); y <= Math.min(this.h - 1, Math.ceil(Math.max(ay, by) + m)); y++)
      for (
        let x = Math.max(0, Math.floor(Math.min(ax, bx) - m));
        x <= Math.min(this.w - 1, Math.ceil(Math.max(ax, bx) + m));
        x++
      ) {
        const px = x + 0.5,
          py = y + 0.5;
        let t = ((px - ax) * dx + (py - ay) * dy) / L2;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const r = r0 + (r1 - r0) * t,
          nx = (px - ax - dx * t) / r,
          ny = (py - ay - dy * t) / r,
          d = nx * nx + ny * ny;
        if (d > 1 || (clip && !clip(px - this.ox, py - this.oy))) continue;
        const i = y * this.w + x;
        const nz = Math.sqrt(1 - d);
        const l = nx * 0.38 - ny * 0.62 + nz * 0.62 + bias;
        let k = l > 0.86 ? 4 : l > 0.52 ? 3 : l > 0.08 ? 2 : 1;
        if (rim && this.g[i] && (1 - Math.sqrt(d)) * r < 0.85 && l < 0.6) k = 0;
        this.set(i, R[k], g);
      }
  }
  set(i, col, g = this.n) {
    this.c[i * 4] = col[0];
    this.c[i * 4 + 1] = col[1];
    this.c[i * 4 + 2] = col[2];
    this.c[i * 4 + 3] = 255;
    this.g[i] = g || 1;
  }
  px(q, col, only = true) {
    const x = Math.floor(q[0] + this.ox),
      y = Math.floor(q[1] + this.oy);
    for (let v = y; v < y + this.k; v++)
      for (let u = x; u < x + this.k; u++) {
        if (u < 0 || v < 0 || u >= this.w || v >= this.h) continue;
        const i = v * this.w + u;
        if (!only || this.g[i]) this.set(i, col, this.g[i] || 1);
      }
  }
  line(a, b, col, only = true) {
    const n = Math.ceil(Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]))) || 1;
    for (let i = 0; i <= n; i++) this.px([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n], col, only);
  }
  outline() {
    const { g, c } = this;
    const add = [];
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const i = y * this.w + x;
        if (g[i]) continue;
        if ((x && g[i - 1]) || (x < this.w - 1 && g[i + 1]) || (y && g[i - this.w]) || (y < this.h - 1 && g[i + this.w]))
          add.push(i);
      }
    for (const i of add) {
      c[i * 4] = 18;
      c[i * 4 + 1] = 8;
      c[i * 4 + 2] = 16;
      c[i * 4 + 3] = 255;
      g[i] = 255;
    }
  }
}

function drawHead(b, j, L, p, S, H) {
  const s = j.s,
    a = j.hrot * D,
    cs = Math.cos(a),
    sn = Math.sin(a);
  const q = (x, y) => [j.head[0] + (x * cs - y * sn) * s, j.head[1] + (x * sn + y * cs) * s]; // head space: +x face, -y crown
  const hood = L.hood && C[L.hood];
  if (L.hair === 'long') {
    b.cap(q(-2.5, -1), q(-5, 8), 4.2 * s, 2.4 * s, H);
  }
  if (L.hair === 'tail') {
    b.cap(q(-4, -3), q(-10, 1), 2 * s, 1.6 * s, H);
    b.cap(q(-10, 1), q(-12, 7), 1.8 * s, 0.8 * s, H);
  }
  if (hood) b.cap(q(-2, 0), q(-3.5, 6), 5.6 * s, 4.6 * s, hood);
  b.cap(q(0, -0.8), q(0.4, 0), 5 * s, 4.9 * s, S); // skull
  b.cap(q(1, 2.4), q(1.6, 2.8), 3.7 * s, 3.4 * s, S, { rim: false }); // jaw
  b.cap(q(5, 0.8), q(5.3, 1.2), 1.1 * s, 1.2 * s, S, { rim: false }); // nose
  // beard
  if (L.beard === 'full' || L.beard === 'long') {
    b.cap(q(-2, 1.6), q(1.4, 4.8), 1.8 * s, 2.7 * s, H, { rim: false });
    b.cap(q(1.4, 4.6), q(3.6, 4), 2.6 * s, 1.9 * s, H, { rim: false });
    if (L.beard === 'long') b.cap(q(2, 5.5), q(2.6, 11), 2.6 * s, 0.9 * s, H, { rim: false });
  } else if (L.beard === 'goatee') b.cap(q(3.2, 4.6), q(3.4, 6.8), 1.6 * s, 0.8 * s, H, { rim: false });
  else if (L.beard === 'stubble') for (let i = 0; i < 6; i++) b.px(q(-1 + i, 4.4 + (i % 2)), S[1]);
  b.px(q(-1.6, 0.8), S[1]);
  b.px(q(-1.6, 1.6), S[0]); // ear
  // face
  const W = [255, 255, 255],
    K = [20, 8, 16];
  if (p.eyes > 0.5) {
    b.px(q(2.2, -0.6), W);
    b.px(q(3.2, -0.6), K);
    b.px(q(4.4, -0.6), W);
    if (p.eyes > 1.5) {
      b.px(q(2.2, -1.5), W);
      b.px(q(3.2, -1.5), W);
      b.px(q(4.4, -1.5), W);
    }
  } else {
    b.px(q(2.2, -0.2), K);
    b.px(q(3.2, -0.2), K);
    b.px(q(4.4, -0.2), K);
  }
  b.line(
    q(1.6, -2.1 - (p.eyes > 1.5 ? 1 : 0)),
    q(4.8, -1.5 - (p.eyes > 1.5 ? 1.6 : 0)),
    L.beard === 'none' || L.hair === 'hood' ? K : H[0],
  );
  if (p.mouth > 0.5) {
    for (let x = 2; x <= 4; x++) {
      b.px(q(x, 3.4), K);
      b.px(q(x, 4.3), p.mouth > 1.5 ? K : [190, 50, 50]);
    }
    b.px(q(3, 2.9), W);
  } else b.line(q(2.6, 3.2), q(4.2, 3.2), K);
  if (L.paint) {
    b.px(q(2, 0.8), [220, 30, 30]);
    b.px(q(2, 1.7), [220, 30, 30]);
    b.px(q(3.6, 0.9), [220, 30, 30]);
  }
  // hair
  if (L.hair === 'short' || L.hair === 'topknot' || L.hair === 'tail' || L.hair === 'long') {
    b.cap(q(-2.2, -2.8), q(1.4, -4.2), 3.6 * s, 2.5 * s, H, { rim: false });
    b.cap(q(-3.6, -1.4), q(-3.4, 1.2), 1.9 * s, 1.4 * s, H, { rim: false });
    if (L.hair === 'topknot') b.cap(q(-1.6, -7.2), q(-1.4, -6.6), 2.2 * s, 2 * s, H);
  } else if (L.hair === 'curly') {
    for (const [x, y] of [
      [-4.2, 0],
      [-4.6, -2.6],
      [-3, -5],
      [-0.4, -6],
      [2.2, -5],
      [-1.4, -3.8],
    ])
      b.cap(q(x, y), q(x, y), 2.4 * s, 2.4 * s, H);
  } else if (L.hair === 'mohawk') {
    for (let i = 0; i < 6; i++) {
      const t = (-150 + i * 24) * D;
      b.cap(q(Math.cos(t) * 4.2, Math.sin(t) * 4.4), q(Math.cos(t) * 8.2 - 1, Math.sin(t) * 8.6), 1.6 * s, 0.8 * s, H);
    }
  } else if (L.hair === 'bald') {
    b.cap(q(-4, 0), q(-3.4, 2), 1.9 * s, 1.6 * s, H, { rim: false });
    b.px(q(-0.5, -4.2), [255, 255, 255]);
    b.px(q(0.5, -4.2), S[4]);
  }
  if (hood) {
    b.cap(q(-3.4, -2.6), q(0.6, -5), 3.2 * s, 2.2 * s, hood, { rim: false });
    b.cap(q(-4.2, -2), q(-3, 5), 2.4 * s, 2.4 * s, hood, { rim: false });
    b.line(q(1.6, -3.4), q(-1.4, 4), hood[0]);
  }
  if (L.hair === 'turban') {
    b.cap(q(-3, -3.6), q(2, -4.4), 3.6 * s, 3 * s, C[L.cloth]);
    b.line(q(-4, -2), q(3, -6), C.gold[3]);
  }
  if (L.hair === 'tall') {
    b.cap(q(-1.6, -4), q(-1.4, -9), 4.6 * s, 3.8 * s, C[L.trim]);
    b.line(q(-6, -3), q(4, -3), C.gold[3]);
    b.cap(q(-4, -1), q(-4.6, 5), 2 * s, 1.6 * s, C[L.trim]);
  }
  if (L.hair === 'crown') {
    b.cap(q(-2.4, -2.8), q(1.4, -3.6), 3 * s, 2.6 * s, H);
    b.cap(q(-4, -4.6), q(3.4, -4.6), 1.6 * s, 1.6 * s, C.gold);
    for (const x of [-4, -1, 2, 4]) {
      b.cap(q(x, -5), q(x, -8), 1 * s, 0.7 * s, C.gold);
    }
    b.px(q(0, -4.4), [230, 40, 60]);
  }
  if (L.hair === 'plume') {
    // the tall feathered headdress Philistines wear in old Egyptian carvings
    for (let i = 0; i < 7; i++)
      b.cap(q(-5 + i * 1.5, -4), q(-7.4 + i * 1.9, -10.4 - Math.sin((i / 6) * 3.1) * 1.6), 1.1 * s, 0.9 * s, C[L.plume]);
    b.cap(q(-4.4, -3.4), q(3.8, -3.6), 1.7 * s, 1.6 * s, C.gold);
    b.cap(q(-4.4, -1), q(-4.2, 2.4), 1.6 * s, 1.2 * s, C.gold);
  }
  if (L.hair === 'helm') {
    b.cap(q(-2, -2.6), q(1.4, -3.4), 4.2 * s, 3.4 * s, C.gold);
    b.cap(q(-3.6, 0), q(-3, 3), 1.8 * s, 1.6 * s, C.gold);
    for (let i = 0; i < 7; i++)
      b.cap(q(-6 + i * 1.6, -7.6 - Math.sin((i / 6) * 3.1) * 2.4), q(-6 + i * 1.6, -6), 1.3 * s, 1.1 * s, C.red);
  }
  if (L.band) {
    const B = C[L.band];
    for (let x = -5; x <= 5; x++) {
      b.px(q(x, -3), B[x > 1 ? 3 : 2]);
      b.px(q(x, -2.2), B[1]);
    }
    b.cap(q(-5, -2), q(-9, 0.6), 1 * s, 1 * s, B);
    b.cap(q(-5, -2), q(-8, 3), 1 * s, 0.7 * s, B);
  }
}

export function renderPose(id, p) {
  if (LOOK[id].big) p = { ...p, y: p.y * LOOK[id].big };
  const L = LOOK[id],
    b = new Buf(L.big),
    j = joints(p, L.big || L.scale || 1),
    s = j.s,
    u = p.bulk;
  const S = SKIN[L.skin],
    K = C[L.cloth],
    T = C[L.trim],
    H = C[L.hc],
    LE = C.leather,
    at = j.at;
  const arm = (A, back) => {
    const o = back ? { bias: -0.22 } : {};
    b.cap(A[0], A[1], 3.9 * s * u, 2.7 * s * u, S, o); // upper arm
    const m = [A[0][0] * 0.45 + A[1][0] * 0.55, A[0][1] * 0.45 + A[1][1] * 0.55];
    b.cap(m, m, 3.7 * s * u, 3.7 * s * u, S, { ...o, rim: false }); // biceps bulge
    b.cap(A[1], A[2], 3.4 * s * u, 2 * s, S, o); // forearm
    const w = [A[1][0] * 0.25 + A[2][0] * 0.75, A[1][1] * 0.25 + A[2][1] * 0.75],
      w2 = [A[1][0] * 0.1 + A[2][0] * 0.9, A[1][1] * 0.1 + A[2][1] * 0.9];
    b.cap(w, w2, 2.5 * s, 2.3 * s, L.wrist ? C[L.wrist] : LE, o); // wrap
    b.cap(A[2], A[2], 2.9 * s, 2.9 * s, S, o); // fist
    b.cap(A[0], A[0], 4.6 * s * u, 4.6 * s * u, S, o); // delt
  };
  const leg = (G, back) => {
    const o = back ? { bias: -0.22 } : {};
    b.cap(G[1], G[2], 3.5 * s, 2 * s, S, o);
    const c = [G[1][0] * 0.65 + G[2][0] * 0.35, G[1][1] * 0.65 + G[2][1] * 0.35];
    b.cap(c, c, 3.3 * s, 3.3 * s, S, { ...o, rim: false });
    const a = Math.atan2(G[2][1] - G[1][1], G[2][0] - G[1][0]) - Math.PI / 2;
    const f = (x, y) => [G[2][0] + (x * Math.cos(a) - y * Math.sin(a)) * s, G[2][1] + (x * Math.sin(a) + y * Math.cos(a)) * s];
    b.cap(f(-1, 1), f(3.6, 1.4), 1.9 * s, 1.5 * s, LE, o);
    b.line(f(-2, -2), f(2, -3.4), LE[1]);
    b.line(f(-2, -4.4), f(2, -5.6), LE[1]); // sandal + straps
    b.cap(G[0], [G[0][0] * 0.15 + G[1][0] * 0.85, G[0][1] * 0.15 + G[1][1] * 0.85], 4.7 * s, 4.6 * s, K, o); // robe over thigh
  };
  if (L.robe) {
    const o = { bias: 0 };
    const sl = (A, back) => {
      if (L.bare) return arm(A, back);
      const q = back ? { bias: -0.22 } : o;
      b.cap(A[1], A[2], 2.6 * s, 1.8 * s, S, q);
      b.cap(A[2], A[2], 2.3 * s, 2.3 * s, S, q);
      b.cap(A[0], A[1], 4 * s, 3.6 * s, K, q);
      b.cap(A[1], [A[1][0] * 0.5 + A[2][0] * 0.5, A[1][1] * 0.5 + A[2][1] * 0.5], 3.6 * s, 3.4 * s, K, q);
    };
    sl(j.bA, true);
    const foot = (G) => b.cap([G[2][0] - s, G[2][1] + s], [G[2][0] + 3 * s, G[2][1] + 1.2 * s], 1.8 * s, 1.4 * s, LE);
    foot(j.bL);
    foot(j.fL);
    const hem = (G) => [G[1][0] * 0.25 + G[2][0] * 0.75, G[2][1] - 3.6 * s];
    const lh = L.armor ? 0.45 : 1;
    const H1 = [j.bL, j.fL].map((G) => {
      const h = hem(G);
      return [G[0][0] + (h[0] - G[0][0]) * lh, G[0][1] + (h[1] - G[0][1]) * lh];
    });
    if (L.armor) for (const G of [j.bL, j.fL]) b.cap(G[1], G[2], 2.6 * s, 1.9 * s, S);
    b.cap(at(1 * s, -1.4 * s), H1[0], 5 * s, 4.6 * s, K, { bias: -0.15, rim: false });
    b.cap(at(1 * s, 1.6 * s), H1[1], 5 * s, 4.6 * s, K, { rim: false });
    b.cap(at(1 * s, 0), at(12 * s, 0), 5.4 * s, 6.2 * s, L.armor ? C.gold : K, { rim: false });
    if (L.sash2) b.cap(at(1 * s, 4 * s), at(14 * s, -3.6 * s), 2.2 * s, 2.6 * s, C[L.sash2]);
    b.cap(at(1.6 * s, -4.6 * s), at(1.6 * s, 4.8 * s), 1.3 * s, 1.3 * s, T);
    if (!L.sash2 && !L.armor) b.line(at(13 * s, 1.6 * s), at(-12 * s, 1.8 * s), T[2]);
    b.cap(j.neck, j.head, 2.4 * s, 2.4 * s, S, { rim: false });
    drawHead(b, j, L, p, S, H);
    sl(j.fA, false);
    b.outline();
    const an = (A) => Math.atan2(A[2][1] - A[1][1], A[2][0] - A[1][0]);
    return {
      data: b.c,
      box: b,
      mask: b.g,
      hand: j.fA[2],
      hang: an(j.fA),
      hand2: j.bA[2],
      hang2: an(j.bA),
      head: j.head,
      neck: j.neck,
      chest: at(10 * s, 0),
    };
  }
  arm(j.bA, true);
  leg(j.bL, true);
  leg(j.fL, false);
  b.cap(at(-0.5 * s, -1 * s), at(1.5 * s, 1 * s), 5 * s, 5 * s, K, { rim: false }); // hips
  // torso: tiny waist, ridiculous chest
  const ch = u * (p.chest || 1);
  b.cap(at(2.5 * s, 0), at(8 * s, 0.4 * s), 4.7 * s, 5.6 * s, S);
  b.cap(at(9.5 * s, -3.6 * s), at(12.5 * s, -4 * s), 4.6 * s, 4 * s, S, { rim: false }); // lat / back
  b.cap(at(14 * s, -3 * s), at(14.6 * s, 2 * s), 3 * s, 2.6 * s, S, { rim: false }); // traps
  b.cap(at(10.8 * s, -1.2 * s), at(11 * s, -0.8 * s), 4.5 * s * ch, 4.3 * s * ch, S, { rim: false }); // far pec
  b.cap(at(10.8 * s, 3.4 * s), at(11 * s, 3.8 * s), 4.5 * s * ch, 4.3 * s * ch, S, {}); // near pec
  for (const h of [3.2, 5.2, 7]) {
    b.line(at(h * s, -1.4 * s), at(h * s, 4.4 * s), S[1]);
    b.px(at((h + 1) * s, 0.2 * s), S[4]);
    b.px(at((h + 1) * s, 3.2 * s), S[4]);
  }
  b.line(at(2 * s, 1.5 * s), at(7.6 * s, 1.5 * s), S[1]);
  b.px(at(9.2 * s, 5 * s), S[0]);
  b.px(at(9.2 * s, -1.6 * s), S[0]);
  if (L.chain) {
    for (const [h, f] of [
      [14, -2],
      [12, -0.5],
      [10.6, 1.4],
      [12, 3.4],
      [14, 4.6],
    ]) {
      b.px(at(h * s, f * s), C.gold[3]);
      b.px(at((h - 0.8) * s, f * s), C.gold[1]);
    }
    b.cap(at(9 * s, 1.4 * s), at(9 * s, 1.4 * s), 1.8 * s, 1.8 * s, C.gold);
  }
  if (L.sash) b.cap(at(2 * s, 4.4 * s), at(14.6 * s, -3.6 * s), 2 * s, 2.2 * s, K);
  b.cap(at(1.6 * s, -4.4 * s), at(1.6 * s, 4.6 * s), 1.5 * s, 1.5 * s, T); // belt
  b.cap(at(0.5 * s, 4 * s), [at(0, 4 * s)[0] + (j.fL[1][0] - j.fL[0][0]) * 0.5, at(0, 0)[1] + 8 * s], 1.6 * s, 1.1 * s, T); // belt tail
  b.cap(j.neck, j.head, 2.7 * s, 2.7 * s, S, { rim: false });
  drawHead(b, j, L, p, S, H);
  arm(j.fA, false);
  b.outline();
  const fa = j.fA,
    ba = j.bA;
  const ang = (A) => Math.atan2(A[2][1] - A[1][1], A[2][0] - A[1][0]);
  return {
    data: b.c,
    box: b,
    mask: b.g,
    hand: fa[2],
    hang: ang(fa),
    hand2: ba[2],
    hang2: ang(ba),
    head: j.head,
    neck: j.neck,
    chest: at(10 * s, 0),
  };
}
const cache = new Map();
const mkCanvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};
// Returns {c: canvas, glow(color): canvas, hand, ...} for a named frame, drawing it the first time.
export function sprite(id, key, p) {
  const k = id + '|' + key;
  let f = cache.get(k);
  if (f) return f;
  f = renderPose(id, typeof p === 'function' ? p() : p);
  const { w, h } = f.box;
  f.box = { w, h, ox: f.box.ox, oy: f.box.oy };
  f.c = mkCanvas(w, h);
  f.c.getContext('2d').putImageData(new ImageData(f.data, w, h), 0, 0);
  f.tints = {};
  f.solid = (col) => {
    let t = f.tints[col];
    if (!t) {
      t = f.tints[col] = mkCanvas(w, h);
      const g = t.getContext('2d');
      g.drawImage(f.c, 0, 0);
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = col;
      g.fillRect(0, 0, w, h);
    }
    return t;
  };
  f.data = null;
  cache.set(k, f);
  return f;
}

// ---- animals: same rasterizer. kind: sheep|cow|donkey|horse|camel, ph 0..7 = gallop phase, -1/-2 = standing, -3 = crouching (lion)
const FUR = {
  sheep: [C.white, C.black],
  cow: [C.white, C.white],
  donkey: [C.grey, C.grey],
  camel: [C.gold, C.gold],
  lion: [
    ramp('#4a2606', '#94601c', '#cf9434', '#efc060', '#ffe6a0'),
    ramp('#4a2606', '#94601c', '#cf9434', '#efc060', '#ffe6a0'),
  ],
  horse: [
    ramp('#a02000', '#ff5a10', '#ff9a20', '#ffd84a', '#fffbd0'),
    ramp('#a02000', '#ff5a10', '#ff9a20', '#ffd84a', '#fffbd0'),
  ],
};
export function beast(kind, ph) {
  const k = 'beast|' + kind + ph;
  let f = cache.get(k);
  if (f) return f;
  const b = new Buf(),
    [F, Fc] = FUR[kind];
  const run = ph >= 0;
  const a = (ph / 8) * Math.PI * 2;
  const big = kind === 'sheep' ? 0.8 : kind === 'camel' ? 1.15 : kind === 'lion' ? 1.18 : 1;
  const bob = run ? Math.sin(a) * 1.6 : ph === -2 ? 0.6 : 0;
  const by = (ph === -3 ? -11 : -17) * big + bob;
  const L = (x, o, back) => {
    const sw = run ? Math.sin(a + o) : 0,
      up = run ? Math.max(0, Math.cos(a + o)) : 0;
    const kn = [x + sw * 6, by + 9 * big],
      ft = [x + sw * 10 - up * 3, -1 - up * 6];
    const R = kind === 'sheep' ? C.black : F;
    b.cap([x, by + 2], kn, 3.2 * big, 1.9 * big, R, { bias: back ? -0.3 : 0 });
    b.cap(kn, ft, 1.8 * big, 1.5 * big, R, { bias: back ? -0.3 : 0 });
    b.cap(ft, [ft[0] + 1, ft[1]], 1.6, 1.4, kind === 'horse' ? F : C.black);
  };
  L(-9 * big, 0, 1);
  L(8 * big, 2.4, 1);
  if (kind === 'sheep') {
    for (const [x, y] of [
      [-9, 0],
      [-5, -4],
      [0, -5],
      [5, -4],
      [8, 0],
      [-6, 4],
      [0, 4],
      [5, 3],
      [0, 0],
      [-3, 0],
      [4, 0],
    ])
      b.cap([x, by + y], [x, by + y], 4.4, 4.4, F, { rim: true });
  } else {
    b.cap([-10 * big, by], [9 * big, by - 0.5], 6 * big, 6.4 * big, F);
    if (kind === 'camel') {
      b.cap([-3, by - 6], [-1, by - 9], 5, 3.4, F, { rim: false });
      b.cap([-6, by - 3], [6, by - 3], 3, 3, C.red);
    }
  }
  if (kind === 'cow')
    for (const [x, y, r] of [
      [-7, -2, 3],
      [2, 1, 3.4],
      [7, -3, 2.2],
    ])
      b.cap([x, by + y], [x + 1.6, by + y], r, r * 0.8, C.leather, { rim: false });
  L(-7 * big, 1.2);
  L(10 * big, 3.4);
  const hy = by + (run ? -7 : ph === -2 ? -5 : -8) * (kind === 'camel' ? 1.7 : 1),
    hx = 17 * big;
  b.cap([9 * big, by - 3], [hx - 2, hy], 4.4 * big, 3.2 * big, kind === 'sheep' ? F : F); // neck
  b.cap([hx - 1, hy], [hx + 6, hy + 3], 3.8 * big, 2.7 * big, kind === 'sheep' ? Fc : F);
  b.px([hx + 1, hy - 1], [255, 255, 255]);
  b.px([hx + 2, hy - 1], [10, 5, 10]);
  if (run) b.px([hx + 7, hy + 5], [220, 60, 60]);
  if (kind === 'cow') {
    b.cap([hx - 2, hy - 3], [hx - 1, hy - 8], 1.2, 0.8, C.mustard);
    b.cap([hx + 1, hy - 3], [hx + 4, hy - 7], 1.2, 0.8, C.mustard);
    b.cap([hx + 6, hy + 3], [hx + 7, hy + 3], 2.6, 2.4, C.pink, { rim: false });
    b.line([4, by - 5], [7, by + 4], F[1]);
  }
  if (kind === 'lion') {
    for (let i = 0; i < 9; i++) {
      const t = (i / 9) * Math.PI * 2;
      b.cap(
        [hx - 3 + Math.cos(t) * 5, hy + 1 + Math.sin(t) * 6],
        [hx - 3 + Math.cos(t) * 7, hy + 1 + Math.sin(t) * 8.5],
        3,
        1.8,
        C.rust,
      );
    }
    b.cap([hx - 2, hy], [hx + 4, hy + 2], 4.6, 3.2, F);
    b.cap([hx + 5, hy + 3], [hx + 6, hy + 3], 2.4, 2.2, C.white, { rim: false });
    b.px([hx + 8, hy + 1], [30, 10, 10]);
    b.px([hx + 3, hy], [20, 8, 10]);
    b.px([hx + 4, hy], [20, 8, 10]);
    b.px([hx + 3, hy - 1], [255, 240, 120]);
    if (run || ph === -3) {
      b.line([hx + 4, hy + 6], [hx + 8, hy + 6], [150, 20, 30]);
      b.px([hx + 5, hy + 5], [255, 255, 255]);
      b.px([hx + 8, hy + 5], [255, 255, 255]);
    }
    b.cap([-21, by - 5], [-23, by - 6], 2.6, 2, C.rust);
  }
  if (kind === 'donkey') {
    b.cap([hx - 3, hy - 2], [hx - 5, hy - 10], 1.8, 1.2, F);
    b.cap([hx - 1, hy - 3], [hx, hy - 10], 1.8, 1.2, F);
    b.cap([hx + 6, hy + 3], [hx + 7, hy + 3], 2.7, 2.4, C.white, { rim: false });
    b.cap([8, by - 8], [hx - 5, hy - 3], 1.8, 1.6, C.black, { rim: false });
  }
  if (kind === 'sheep') b.cap([hx - 3, hy - 3], [hx, hy - 4], 2.6, 2.2, F);
  if (kind === 'horse')
    for (let i = 0; i < 6; i++) b.cap([6 + i * 2, by - 7 - i], [1 + i * 2 - (ph % 2) * 2, by - 11 - i * 1.4], 2, 0.6, F);
  if (kind !== 'sheep')
    b.cap([-15 * big, by - 2], [-20 * big, by + (run ? -4 : 5)], 1.2, 1.6, kind === 'horse' ? F : kind === 'cow' ? F : C.black);
  b.outline();
  f = { c: mkCanvas(SW, SH) };
  f.c.getContext('2d').putImageData(new ImageData(b.c, SW, SH), 0, 0);
  cache.set(k, f);
  return f;
}
