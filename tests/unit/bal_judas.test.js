// Judas's kiss used to steer back onto anyone, whatever they did. It must punish standing still or running, and lose to a good jump.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../../src/core/sim.js';
const N = { x: 0, d: 0, j: 0, a: 0, s: 0 };
function duel(gap, move, setup = () => {}) {
  const s = createSim({
    map: 'temple',
    seed: 4,
    items: false,
    hazards: false,
    players: ['judas', 'peter'].map((id) => ({ pid: id, id })),
  });
  s.props.length = 0;
  s.plats.length = 0;
  s.step({});
  const [c, v] = s.f;
  Object.assign(c, { x: 200, face: 1, sp: 1, inv: 0 });
  Object.assign(v, { x: 200 + gap, face: -1, inv: 0 });
  setup(v, c);
  let j = 0,
    first = -1;
  for (let i = 0; i < 420; i++) {
    const k = s.fx.find((e) => e.k === 'kiss'),
      steps = k ? (Math.abs(k.x - v.x) - 21) / Math.hypot(k.vx, k.vy) : 1e9; // until it arrives
    const m = move(steps, i) || {};
    if (m.jump && first < 0) {
      first = i;
      j++;
    }
    if (first >= 0 && i === first + 14) j++; // and the double jump
    s.step({ judas: { ...N, s: 1 }, peter: { ...N, x: first >= 0 ? -1 : m.x || 0, j } });
  }
  assert.equal(s.fx.length, 0);
  return { took: c.dealt, v, c };
}
test('the kiss catches anyone who stands still or just runs, once, whichever side of Judas they are on', () => {
  for (const gap of [-120, -60, -8, 0, 8, 30, 60, 120, 200]) {
    const { took } = duel(gap, () => {});
    assert.ok(took > 20 && took < 45, `${gap}: ${took}`);
  }
  assert.ok(duel(80, () => ({ x: 1 })).took > 20, 'running away is not enough');
});
test('a well-timed double jump over the kiss beats it, with room for error, and it does not come back', () => {
  for (const gap of [90, 150, 250, 330])
    for (const lead of [12, 16, 20, 24])
      assert.equal(duel(gap, (n) => ({ jump: n <= lead })).took, 0, `${gap} px, ${lead} steps early`);
  assert.ok(duel(250, (n) => ({ jump: n <= 3 })).took > 20, 'too late is too late');
});
test('one kiss does not throw a half-healthy person off the stage from the middle', () => {
  const { v } = duel(
    120,
    () => {},
    (o) => (o.hp = 75),
  );
  assert.equal(v.stocks, 3);
});
test('the kiss is not wasted on someone glowing from heaven: it hangs there until they can be hurt', () => {
  assert.ok(
    duel(
      120,
      () => {},
      (o) => (o.inv = 120),
    ).took > 20,
  );
});
test('it goes from one person to the next with a pause in between, three at most, and whoever dodged stays safe', () => {
  const ids = ['judas', 'peter', 'john', 'andrew', 'james', 'philip'];
  const s = createSim({ map: 'temple', seed: 4, items: false, hazards: false, players: ids.map((id) => ({ pid: id, id })) });
  s.props.length = 0;
  s.plats.length = 0;
  s.step({});
  s.f.forEach((f, i) => Object.assign(f, { x: [150, 230, 300, 370, 440, 510][i], face: 1, inv: 0 }));
  s.f[0].sp = 1;
  const at = new Map();
  let j = 0;
  for (let i = 0; i < 500; i++) {
    const k = s.fx.find((e) => e.k === 'kiss');
    if (!j && k && 230 - k.x < 85) j = 1; // peter hops over it towards Judas
    s.step({ judas: { ...N, s: 1 }, peter: { ...N, j, x: j ? -1 : 0 } });
    for (const f of s.f) if (f.last && !at.has(f.id)) at.set(f.id, i);
  }
  assert.ok(!at.has('peter'), 'dodged');
  const t = [...at.values()].sort((a, b) => a - b);
  assert.equal(t.length, 3);
  assert.ok(t[1] - t[0] >= 16 && t[2] - t[1] >= 16, String(t));
});
