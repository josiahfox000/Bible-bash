import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../../src/core/sim.js';
const N = { x: 0, d: 0, j: 0, a: 0, s: 0 };
// Thomas mid-stage with someone held in place next to him; returns when they were touched, and what each touch cost
function ring(dx, dy, o = {}) {
  const s = createSim({
    map: 'temple',
    seed: 5,
    items: false,
    hazards: false,
    players: ['thomas', 'peter'].map((id) => ({ pid: id, id })),
  });
  s.props.length = 0;
  s.step({});
  const [f, v] = s.f;
  Object.assign(f, { x: 280, sp: 1, inv: 0 });
  const y = f.y,
    at = [],
    cost = [],
    cues = [];
  for (let i = 0; i < 300; i++) {
    Object.assign(v, { x: 280 + dx, y: y + dy, vx: 0, vy: 0, inv: o.inv || 0, hp: 100 });
    s.step({ thomas: { ...N, s: 1 } });
    const e = s.fx.find((q) => q.k === 'doubt');
    if (e && v.hp < 100) {
      at.push(e.t);
      cost.push(100 - v.hp);
    }
    for (const q of s.drain()) if (q.k === 'glance') cues.push(q);
  }
  return { at, cost, cues, hp: v.hp };
}
test('every question mark that sweeps past hurts, not just every other one', () => {
  for (const dx of [62, -62]) {
    // full size from step 28 to 150, one mark every 18 steps
    const { at, cost } = ring(dx, 0);
    const full = at.filter((t) => t > 28 && t <= 150);
    assert.ok(full.length >= 6, `${full}`);
    for (let i = 1; i < full.length; i++) assert.ok(full[i] - full[i - 1] <= 20, `${full}`);
    // and standing in it for the whole cast still leaves more than half your health
    assert.ok(cost.every((c, i) => !i || c < cost[i - 1]));
    assert.ok(cost.reduce((a, b) => a + b, 0) <= 46, `${cost}`);
  }
});
test('the edge of the drawn mark counts, and outside or above the ring is safe until it flies apart', () => {
  assert.ok(ring(62 + 24, 0).at.some((t) => t > 28 && t <= 150)); // sleeve against the bowl of the mark
  assert.deepEqual(
    ring(62 + 34, 0).at.filter((t) => t <= 150),
    [],
  ); // a step further out it doesn't
  assert.ok(!ring(62, -76).at.some((t) => t > 28 && t <= 150));
});
test('a mark that meets someone who cannot be hurt yet glances off with a cue', () => {
  const { at, cues } = ring(62, 0, { inv: 99 });
  assert.equal(at.length, 0);
  assert.ok(cues.length >= 6);
  assert.equal(cues.filter((c) => c.first).length, 1);
});
