// Draws one fighter: body, weapon, shield, chariot, glows, signature moves.
import { sprite, beast, OX, OY, SW, SH } from './rig.js';
import { frameFor } from './anims.js';
import { SIGS } from './sigs.js';
import { rot, art } from './gfx.js';
import { weapon, GRIP, shield, cart, wheel, arrow } from './items.js';
const put = (g, c, x, y, face, clipY) => {
  g.save();
  if (clipY !== undefined) {
    g.beginPath();
    g.rect(x - 80, clipY - 200, 160, 200);
    g.clip();
  }
  g.translate(Math.round(x), Math.round(y));
  if (face < 0) g.scale(-1, 1);
  g.drawImage(c, -OX, -OY);
  g.restore();
};
export { put };
export function drawSig(g, id, x, y, t, face = 1) {
  const S = SIGS[id];
  t = Math.min(t, S.dur - 1);
  const [k, p] = S.frame(t);
  const f = sprite(id, k, p);
  if (S.flip?.(t)) face = -face;
  S.back?.(g, x, y, t);
  const yy = y + (S.dy?.(t) || 0),
    tint = S.tint?.(t);
  put(g, tint ? f.solid(tint) : f.c, x + (S.dx?.(t) || 0), yy, face, S.clip ? y + 2 : undefined);
  S.front?.(g, x, y, t);
}
const glow = (g, f, col, x, y, face, r = 1) => {
  const s = f.solid(col);
  for (const [a, b] of r > 1
    ? [
        [-2, 0],
        [2, 0],
        [0, -2],
        [0, 2],
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]
    : [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ])
    put(g, s, x + a, y + b, face);
};
export function drawFighter(g, f, clock, o = {}) {
  const low = f.hp <= 45 && f.st === 'play';
  const [k, p] = frameFor({
    act: f.act,
    t: f.t,
    clock: clock + f.x * 0,
    tired: f.hp <= 35,
    wind: f.wind || 0,
    flip: f.flip,
    air: !f.ground,
  });
  const s = sprite(f.id, k, p);
  const x = f.x,
    y = f.y,
    by = y - (f.chariot ? 10 : 0), // the rider stands up in the cart
    face = f.face;
  if (o.outline) {
    // a chariot of fire lights itself
    if (f.chariot) put(g, beast('horse', (clock >> 1) & 7).c, x + face * 34, y, face);
    glow(g, s, o.outline, x, by, face, 1);
    put(g, s.solid('#05030a'), x, by, face);
    if (f.chariot) drawCart(g, x, y, face, clock);
    else drawArms(g, f, s, x, y, face, o.outline);
    return;
  }
  if (f.inv > 0 && f.st === 'play' && !o.still && (clock >> 2) & 1 && clock > 60) {
    glow(g, s, '#fff6b0', x, by, face);
  }
  if (f.chariot) {
    const ph = (clock >> 1) & 7;
    put(g, beast('horse', ph).c, x + face * 34, y, face);
  }
  if (low) {
    g.save();
    const u = 1 - f.hp / 45;
    g.globalAlpha = (0.35 + 0.5 * u) * (0.6 + 0.4 * Math.sin(clock * (0.12 + u * 0.22)));
    glow(g, s, '#ff2412', x, by, face, u > 0.4 ? 2 : 1);
    g.restore();
  }
  put(g, f.flash > 2 ? s.solid('#ffffff') : s.c, x, by, face);
  if (low && f.flash <= 2) {
    g.save();
    g.globalAlpha = 0.12 + 0.25 * (1 - f.hp / 45) * (0.6 + 0.4 * Math.sin(clock * 0.2));
    put(g, s.solid('#ff2412'), x, by, face);
    g.restore();
  }
  if (f.chariot) {
    drawCart(g, x, y, face, clock);
    return;
  }
  if (f.st !== 'play') return;
  drawArms(g, f, s, x, y, face);
}
// a sprite as one flat color, for the dark
const flat = {};
const tinted = (c, key, col) =>
  (flat[key + col] ||= art(c.width, c.height, (g, w, h) => {
    g.drawImage(c, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = col;
    g.fillRect(0, 0, w, h);
  }));
function drawArms(g, f, s, x, y, face, col) {
  const hx = x + s.hand[0] * face;
  let hy = y + s.hand[1];
  if (f.weapon || (f.dur > 0 && f.wk !== 'fist' && f.wk)) {
    const T = f.weapon?.type || f.wk,
      lv = f.weapon?.lv || 1,
      W = weapon(T, lv),
      G = GRIP[T];
    const atk = f.dur > 0;
    let a = s.hang;
    if (T === 'spear') a = f.act === 'thrust' ? 0 : -0.35;
    else if (T === 'bow') a = atk ? 0 : s.hang + 0.5;
    else if (T === 'staff') a = atk ? (f.t < f.wind ? -1.2 : -1.45) : -1.4;
    else if (T === 'trumpet') a = atk && f.t >= f.wind - 4 ? -0.35 : s.hang + 0.4;
    else if (T === 'sword' && atk) a = f.t < f.wind ? -2.2 : f.t < f.wind + 2 ? -1 : f.t < f.wind + 6 ? 0.1 : 0.7;
    else if (T === 'jawbone' && atk) a = f.t < f.wind ? -2.4 : f.t < f.wind + 2 ? -0.9 : f.t < f.wind + 6 ? 0.2 : 0.8;
    if (f.ground && atk) {
      // the staff is planted on the ground, and a long blade rests on it instead of sinking in
      if (T === 'staff') hy = Math.min(hy, y - G[0] + 1);
      else if (a > 0) a = Math.min(a, Math.asin(Math.max(0, Math.min(1, -s.hand[1] / (W.width - G[0])))));
    }
    const k = T + lv;
    if (col) rot(g, tinted(W, k, col), k + col, G[0], G[1], hx, hy, a, face < 0);
    else rot(g, W, k, G[0], G[1], hx, hy, a, face < 0);
    if (T === 'bow' && atk && f.t >= 3 && f.t < f.wind && !col) rot(g, arrow(), 'arrow', 10, 3, hx - 4 * face, hy, 0, face < 0);
  }
  if (f.shield) {
    const q = col ? tinted(shield(), 'shield', col) : shield();
    g.save();
    g.translate(Math.round(x + 13 * face), Math.round(y - 38));
    if (face < 0) g.scale(-1, 1);
    g.drawImage(q, -8, 0);
    g.restore();
  }
}
function drawCart(g, x, y, face, clock) {
  const c = cart();
  g.save();
  g.translate(Math.round(x), Math.round(y));
  if (face < 0) g.scale(-1, 1);
  g.drawImage(c, -17, -24);
  g.restore();
  rot(g, wheel(), 'wheel', 10, 10, x - face * 4, y - 8, clock * 0.4 * face);
}
export const headIcon = (() => {
  const c = {};
  return (id) =>
    (c[id] ||= (() => {
      const s = sprite(id, 'id0', frameFor({ act: 'idle', t: 0, clock: 0 })[1]);
      return art(17, 17, (g) => g.drawImage(s.c, -Math.round(OX + s.head[0] - 8), -Math.round(OY + s.head[1] - 9)));
    })());
})();
