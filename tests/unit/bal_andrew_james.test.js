// Andrew's net and James's storm: what is drawn is what hits, and both can be dodged.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../../src/core/sim.js';
import { STORM } from '../../src/core/specials.js';
const N = { x: 0, d: 0, j: 0, a: 0, s: 0 };
function start(id, gap, up = 0) {
  const s = createSim({
    map: 'temple',
    seed: 5,
    items: false,
    hazards: false,
    players: [id, 'peter'].map((q) => ({ pid: q, id: q })),
  });
  s.props.length = 0;
  s.plats.length = 0;
  s.step({});
  const [f, v] = s.f;
  Object.assign(f, { x: 280, sp: 1, face: 1, inv: 0 });
  Object.assign(v, { x: 280 + gap, y: v.y - up, inv: 0, face: -1 });
  return { s, f, v, go: (inp = N) => s.step({ [id]: { ...N, s: 1 }, peter: inp }) };
}
const net = (s) => s.fx.find((e) => e.k === 'net');
test('the net catches what it is drawn over: in front, as far as its edge, and not above it or behind', () => {
  for (const [gap, up, hit] of [
    [40, 0, true],
    [208, 0, true],
    [218, 0, false],
    [-30, 0, false],
    [100, 50, true],
    [100, 66, false],
  ]) {
    const { s, v, go } = start('andrew', gap, up),
      y = v.y;
    let was = false;
    for (let i = 0; i < 140; i++) {
      if (!was && !net(s)?.got.length && (net(s)?.t ?? 0) < 46) Object.assign(v, { x: 280 + gap, y, vy: 0 });
      go();
      was ||= !!net(s)?.got.includes(v);
    }
    assert.equal(was, hit, `${gap} ahead, ${up} up`);
    assert.equal(v.hp < 100, hit);
  }
});
test('walking into the net while it is dragged back gets you caught', () => {
  const { s, v, go } = start('andrew', 260);
  for (let i = 0; i < 140; i++) {
    if (net(s)?.t === 24) v.x = 350;
    go();
  }
  assert.ok(v.hp < 100);
});
test('a shield does not help inside the net', () => {
  const { v, go } = start('andrew', 60);
  v.shield = 4;
  for (let i = 0; i < 140; i++) go();
  assert.ok(v.hp <= 70, String(v.hp));
});
test('every bolt lands exactly where its mark was, a fair warning later, and only there', () => {
  const { s, v, go } = start('james', 60),
    marks = [];
  let bolts = 0,
    i = 0;
  s.drain();
  for (; i < 260; i++) {
    v.inv = 0;
    const hp = v.hp;
    go();
    for (const e of s.drain()) {
      if (e.k === 'mark') marks.push([i, e.x]);
      if (e.k !== 'bolt') continue;
      const [at, x] = marks[bolts++];
      assert.equal(e.x, x);
      assert.ok(i - at >= 30, String(i - at));
      if (Math.abs(v.x - x) > STORM.r + 20) assert.equal(v.hp, hp);
    }
  }
  assert.ok(bolts >= 3 && bolts === marks.length);
  assert.ok(v.hp >= 100 - STORM.each * STORM.dmg && v.hp < 100, String(v.hp));
});
test('someone who sees the mark can walk out from under every bolt, a quarter of a second late', () => {
  const { s, v, go } = start('james', 60);
  for (let i = 0; i < 260; i++) {
    const m = s.fx[0]?.marks.find((q) => q.t >= 15 && q.t < STORM.warn && Math.abs(q.x - v.x) < STORM.r + 12);
    go(m ? { ...N, x: Math.sign(v.x - m.x) || 1 } : N);
  }
  assert.equal(v.hp, 100);
});
