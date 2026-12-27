import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../../src/core/sim.js';
import { FIG } from '../../src/core/specials.js';
const N = { x: 0, d: 0, j: 0, a: 0, s: 0 };
// Bartholomew at x (and height y), one victim put wherever `hold` says on every step; returns everything that happened
function plant({ map = 'redsea', x = 300, y = null, hold, steps = 200, each }) {
  const s = createSim({ map, seed: 5, items: false, hazards: false, players: ['bart', 'john'].map((id) => ({ pid: id, id })) });
  s.props.length = 0;
  s.step({});
  const [f, v] = s.f;
  Object.assign(f, { x, sp: 1, inv: 0 }, y === null ? {} : { y, vy: 0, ground: false });
  v.inv = 0;
  const seen = [];
  for (let i = 0; i < steps; i++) {
    if (hold && v.hp === 100) Object.assign(v, { vx: 0, vy: 0 }, hold(s, v));
    s.step({ bart: { ...N, s: 1 }, john: N });
    each?.(s, v, i);
    for (const e of s.fx) if (e.k === 'tree') seen.push({ e, x: e.x, y: e.y, t: e.t, wait: e.wait });
  }
  return { s, f, v, seen, trees: [...new Set(seen.map((q) => q.e))] };
}
test('fig trees catch whoever stands beside him, at any distance they reach, and once only', () => {
  for (const dx of [-150, -110, -60, -35, -10, 10, 20, 35, 60, 80, 110, 150]) {
    const { v } = plant({ hold: () => ({ x: 300 + dx }) });
    assert.ok(v.hp < 100, `missed at ${dx}`);
    assert.ok(v.hp >= 60, `${dx} took ${100 - v.hp}`);
  }
});
test('a fig tree hurts for as long as it is in leaf, and never once it has withered', () => {
  const walkIn = (at) =>
    plant({
      hold: (s) => {
        const e = s.fx.find((q) => q.k === 'tree' && q.d > 0 && q.z === FIG.size[0]);
        return { x: e && !e.wait && e.t >= at ? e.x : 560 };
      },
    }).v.hp;
  assert.ok(walkIn(FIG.live - 2) < 100);
  assert.equal(walkIn(FIG.live + 1), 100);
});
test('fig trees grow from real ground: under a jump, past the end of a platform, and never over a hole', () => {
  const on = (s, x, y) => [...s.floor, ...s.plats].some((q) => x > q.x && x < q.x + q.w && q.y === y);
  for (const [x, y] of [
    [300, 240],
    [300, 185],
    [160, 230],
    [80, 294],
  ]) {
    const { s, seen, trees } = plant({ x, y });
    assert.ok(trees.length >= 4, `${x},${y}: ${trees.length}`);
    for (const q of seen) assert.ok(on(s, q.x, q.y), `mid-air at ${q.x},${q.y}`);
  }
  // the floor drops away under some of them
  let gone = null;
  const { seen } = plant({
    map: 'golgotha',
    x: 320,
    each: (s, v, i) => {
      if (i === 45) (gone = s.floor[3]).gone = true;
      if (i > 46) assert.ok(!s.fx.some((e) => e.k === 'tree' && e.y === 292 && e.x > gone.x && e.x < gone.x + gone.w));
    },
  });
  assert.ok(seen.length);
});
test('a fig tree rides on a deck that moves', () => {
  let e = null,
    from = 0;
  plant({
    map: 'leviathan',
    each: (s) => {
      if (!e) {
        e = s.fx.find((q) => q.k === 'tree' && q.d > 0);
        if (e) from = e.x - e.on.x;
      }
      if (!e || !s.fx.includes(e)) return;
      assert.ok(Math.abs(e.x - e.on.x - from) < 1e-6 && Math.abs(e.y - e.on.y) < 1e-6);
      s.floor.forEach((q) => Object.assign(q, { x: q.x + 1, y: q.y + 0.5 }));
      e.want = { x: e.on.x + from, y: e.on.y };
      e.x = e.want.x;
      e.y = e.want.y;
    },
  });
  assert.ok(e);
});
test('a tree that goes through somebody does not use up the others, and a shield only stops the one in front', () => {
  const late = plant({ hold: (s, v) => ({ x: 347, inv: s.fx.some((e) => e.k === 'tree' && !e.wait && e.t > 8) ? 0 : 9 }) });
  assert.ok(late.v.hp < 100);
  const shield = plant({ hold: (s, v) => ({ x: 347, face: -1, shield: Math.min(v.shield || 5, 5) }) });
  assert.ok(shield.v.hp < 100);
});
