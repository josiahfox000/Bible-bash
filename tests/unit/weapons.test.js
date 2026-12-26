import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSim, HP, STOCKS } from '../../src/core/sim.js';
import { IDS } from '../../src/core/roster.js';
const FLOOR = 294;
function arena(n = 2, map = 'temple', o = {}) {
  const s = createSim({
    map,
    seed: 5,
    items: false,
    hazards: false,
    players: IDS.slice(0, n).map((id) => ({ pid: id, id })),
    ...o,
  });
  const presses = {};
  const step = (k = 1, extra = {}) => {
    for (let i = 0; i < k; i++) {
      const inp = {};
      for (const f of s.f) inp[f.pid] = { x: 0, d: 0, j: 0, a: presses[f.pid] || 0, ...extra[f.pid] };
      s.step(inp);
    }
  };
  step(70);
  if (map === 'temple') s.props.length = 0;
  s.f.forEach((f, i) => Object.assign(f, { x: 500 + i, face: -1 }));
  s.drain();
  const fight = (f, k = 1) => {
    presses[f.pid] = (presses[f.pid] || 0) + 1;
    step(k);
  };
  const arm = (f, type) => (f.weapon = { type, uses: { bow: 10, jawbone: 3, trumpet: 3, staff: 3 }[type] ?? Infinity, lv: 1 });
  return { s, step, fight, arm };
}
function pair(type, dx = 16) {
  const w = arena();
  const [a, b] = w.s.f;
  Object.assign(a, { x: 240, face: 1 });
  Object.assign(b, { x: 240 + dx, face: -1 });
  if (type) w.arm(a, type);
  return { ...w, a, b };
}
const drop = (s, type, x, y = FLOOR) => s.items.push({ id: s.nid++, type, x, y, vy: 0, age: 50, life: 9999 });

test('an arrow hits at any range, including nose to nose', () => {
  for (const dx of [0, 4, 8, 11, 14, 20, 40, 120]) {
    const { fight, a, b } = pair('bow', dx);
    fight(a, 45);
    assert.equal(b.hp, HP - 8, `distance ${dx}`);
    assert.equal(a.weapon.uses, 9);
  }
});
test('an arrow stops at the nearest of two people', () => {
  const w = arena(3);
  const [far, a, near] = w.s.f;
  Object.assign(a, { x: 240, face: 1 });
  far.x = 262;
  near.x = 246;
  w.arm(a, 'bow');
  w.fight(a, 45);
  assert.equal(near.hp, HP - 8);
  assert.equal(far.hp, HP);
});
test('sword, spear and jawbone land once per swing', () => {
  for (const [type, dmg] of [
    ['sword', 10],
    ['spear', 9],
    ['jawbone', 24],
  ]) {
    const { fight, a, b } = pair(type);
    fight(a, 60);
    assert.equal(b.hp, HP - dmg, type);
    assert.equal(a.hp, HP);
  }
});
test('the staff hits both sides, once each, even someone on the same spot', () => {
  for (const dx of [-60, -16, -1, 0, 1, 16, 60, 120]) {
    const { fight, a, b } = pair('staff', dx);
    fight(a, 90);
    assert.equal(b.hp, HP - 12, `offset ${dx}`);
    if (Math.abs(dx) > 1) assert.equal(Math.sign(b.x - 240 - dx), Math.sign(dx));
    assert.equal(a.hp, HP);
  }
});
test('the trumpet always blows people away from the player holding it', () => {
  for (const dx of [-40, -5, 0, 4, 7, 16, 60]) {
    const { fight, a, b } = pair('trumpet', dx);
    fight(a, 45);
    assert.equal(b.hp, HP - 5);
    assert.equal(Math.sign(b.x - 240 - dx), Math.sign(dx) || 1, `offset ${dx}`);
  }
});
test('the shield blocks every weapon from the front and none from behind', () => {
  for (const type of [null, 'sword', 'spear', 'bow', 'jawbone', 'trumpet', 'staff'])
    for (const dx of [4, 7, 16])
      for (const front of [true, false]) {
        const { fight, a, b } = pair(type, dx);
        b.shield = 5;
        b.face = front ? -1 : 1;
        fight(a, 50);
        const msg = `${type || 'fist'} at ${dx}, ${front ? 'front' : 'back'}`;
        assert.equal(b.hp === HP, front, msg);
        assert.equal(b.shield, front ? 4 : 5, msg);
      }
});
test('the shield blocks the chariot from the front only, one charge per bump', () => {
  for (const front of [true, false]) {
    const { step, a, b } = pair(null, 60);
    a.chariot = 300;
    b.shield = 5;
    b.face = front ? -1 : 1;
    step(18);
    assert.equal(b.hp === HP, front);
    assert.equal(b.shield, front ? 4 : 5);
  }
});
test('the shield stops a flying prop by the way it is travelling', () => {
  for (const front of [true, false]) {
    const { s, step, a, b } = pair(null, 14);
    a.x = 100;
    // hay knocked to the right from the left, already overlapping the defender
    s.props.push({
      id: 900,
      type: 'hay',
      x: b.x + 12,
      y: FLOOR,
      hx: 266,
      hy: FLOOR,
      vx: 2.7,
      vy: -2.5,
      hp: 2,
      rot: 0,
      vr: 0,
      fly: 60,
      by: a,
      ground: false,
    });
    b.shield = 5;
    b.face = front ? -1 : 1;
    step(25);
    assert.equal(b.hp === HP, front);
    assert.equal(b.shield, front ? 4 : 5);
  }
});
test('being hit before the swing costs no use; after it lands, it does', () => {
  for (const type of ['bow', 'jawbone', 'trumpet', 'staff']) {
    const { fight, a, b } = pair(type, 16);
    fight(a, 3);
    fight(b, 20);
    assert.equal(a.act === 'hurt' || a.hp < HP, true);
    assert.equal(a.weapon.uses, type === 'bow' ? 10 : 3, type);
  }
  const { s, step, fight, a, b } = pair('jawbone', 16);
  const c = s.f[1];
  fight(a);
  while (c.hp === HP) step();
  // an arrow from behind arrives while the jawbone is still out
  s.shots.push({ id: 901, x: a.x - 12, y: a.y - 27, vx: 8.2, vy: 0, by: b, life: 90 });
  step(12);
  assert.ok(a.hp < HP);
  assert.equal(a.weapon.uses, 2);
});
test('no attack carries over death, and weapons are gone after respawn', () => {
  const { s, step, fight, a } = pair('sword');
  fight(a, 2);
  a.x = 20;
  a.y = 420;
  step();
  assert.equal(a.st, 'dead');
  assert.equal(a.dur, 0);
  fight(a, 100);
  while (a.st !== 'play') step();
  step(2);
  assert.equal(a.weapon, null);
  assert.equal(a.dur, 0);
  assert.equal(s.f[1].hp, HP);
});
test('FIGHT grabs the nearest item, also when standing on a table over it', () => {
  const { s, fight, step, a } = pair();
  s.f[1].x = 500;
  drop(s, 'spear', 252);
  drop(s, 'sword', 243);
  fight(a);
  assert.equal(a.weapon.type, 'sword');
  assert.equal(s.items.length, 1);
  s.items.length = 0;
  s.props.push({
    id: 902,
    type: 'table',
    x: 240,
    y: FLOOR,
    hx: 240,
    hy: FLOOR,
    vx: 0,
    vy: 0,
    hp: 1e9,
    rot: 0,
    vr: 0,
    fly: 0,
    by: null,
    ground: true,
  });
  a.y = FLOOR - 23;
  step(5);
  assert.ok(a.ground && a.y === FLOOR - 23);
  drop(s, 'bow', 240);
  fight(a);
  assert.equal(a.weapon.type, 'bow');
});
test('the winner cannot be smitten by the ark after the fight is over', () => {
  const { s, fight, a, b } = pair();
  b.stocks = 1;
  b.y = 420;
  fight(b);
  assert.equal(s.winner, a);
  drop(s, 'ark', 240);
  fight(a, 5);
  assert.equal(a.hp, HP);
  assert.equal(s.items.length, 1);
});
test('a chariot rolling past a table bumps it once, not every frame', () => {
  const { s, step, a } = pair();
  s.f[1].x = 100;
  s.props.push({
    id: 903,
    type: 'table',
    x: 290,
    y: FLOOR,
    hx: 290,
    hy: FLOOR,
    vx: 0,
    vy: 0,
    hp: 1e9,
    rot: 0,
    vr: 0,
    fly: 0,
    by: null,
    ground: true,
  });
  a.chariot = 300;
  step(30);
  assert.equal(s.drain().filter((e) => e.t === 'thud').length, 1);
});
test('items never appear on missing or falling floor, or on top of each other', () => {
  const { s, step } = arena(2, 'golgotha');
  step();
  s.startHazard('quake');
  for (let i = 0; i < 750; i++) {
    step();
    s.items.length = 0;
    for (let k = 0; k < 4; k++) s.put(k ? 'sword' : 'ark');
    for (const it of s.items) assert.ok(!s.hz.segs?.some((q) => q.y === it.y && it.x > q.x && it.x < q.x + q.w), `tick ${i}`);
    for (const p of s.items) for (const q of s.items) if (p !== q && p.y === q.y) assert.ok(Math.abs(p.x - q.x) >= 36);
  }
});
test('KO credit: last person to hit you, not for the ark, not for an old hit', () => {
  const go = (fn) => {
    const w = pair();
    w.fight(w.a, 20);
    fn(w);
    return w.a.kos;
  };
  const fall = (w) => {
    w.b.y = 420;
    w.step();
  };
  assert.equal(go(fall), 1);
  assert.equal(
    go((w) => (w.step(430), fall(w))),
    0,
  );
  assert.equal(
    go((w) => {
      drop(w.s, 'ark', w.b.x);
      w.step(60);
      w.fight(w.b);
      assert.equal(w.b.stocks, STOCKS - 1);
    }),
    0,
  );
});
test('the last two falling together still gives exactly one winner', () => {
  const { s, step, a, b } = pair();
  a.stocks = b.stocks = 1;
  a.y = b.y = 420;
  step(60);
  const ev = s.drain();
  assert.ok(s.over && s.winner);
  assert.equal(ev.filter((e) => e.t === 'finish').length, 1);
  assert.equal(s.f.filter((f) => f.stocks > 0).length, 1);
  assert.equal(s.winner.stocks, 1);
});
