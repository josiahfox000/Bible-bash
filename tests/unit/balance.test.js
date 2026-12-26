import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../../src/core/sim.js';
const mk = (map, seed = 5) => {
  const s = createSim({ map, seed, items: false, hazards: false, players: ['a', 'b'].map((id) => ({ pid: id, id })) });
  for (let i = 0; i < 70; i++) s.step({});
  return s;
};
// One hit on someone standing mid-stage who then does nothing at all: do they lose a life?
function oneHit(type, hp) {
  const s = mk('temple'),
    [a, b] = s.f;
  s.props.length = 0;
  Object.assign(a, { x: 300, face: 1, weapon: { type, uses: 3, lv: 1 } });
  Object.assign(b, { x: 320, face: -1, hp });
  s.step({ a: { x: 0, d: 0, j: 0, a: 1 } });
  for (let i = 0; i < 200; i++) s.step({ a: { x: 0, d: 0, j: 0, a: 1 } });
  assert.ok(b.hp < hp || b.stocks < 3, `${type} should hit`);
  return b.stocks < 3;
}
test('no single hit throws a healthy player off from the middle of the stage', () => {
  for (const w of ['sword', 'spear', 'jawbone', 'trumpet', 'staff']) assert.equal(oneHit(w, 100), false, w);
  assert.equal(oneHit('trumpet', 50), false, 'trumpet is solid, not insane');
});
test('the stampede hurts a healthy player a lot but does not kill them outright', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const s = mk('manger', seed),
      [a, b] = s.f;
    Object.assign(a, { x: 320, y: 182 });
    b.x = 320;
    s.startHazard('stampede');
    for (let i = 0; i < 420; i++) s.step({});
    assert.equal(b.stocks, 3, `seed ${seed}`);
    assert.ok(b.hp <= 70, `seed ${seed}: ${b.hp}`);
  }
});
