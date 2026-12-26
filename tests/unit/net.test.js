import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPads, pack, HOLD_MS } from '../../src/net/input.js';
const msg = (seq, j, a, x = 0) => pack({ seq, x, d: 0, j, a });
test('the first message a TV hears is a starting point, not a press', () => {
  const p = createPads();
  p.take('a', msg(100, 37, 80), 0);
  assert.deepEqual(p.inputs.a, { x: 0, d: 0, j: 0, a: 0, s: 0 });
  p.take('a', msg(101, 37, 81), 0);
  assert.equal(p.inputs.a.a, 1);
});
test('late, repeated and broken messages change nothing', () => {
  const p = createPads();
  p.take('a', msg(100, 0, 0), 0);
  p.take('a', msg(105, 1, 2), 0);
  for (const m of [msg(105, 1, 2), msg(103, 1, 1, 1), 'junk', '']) p.take('a', m, 0);
  assert.deepEqual(p.inputs.a, { x: 0, d: 0, j: 1, a: 2, s: 0 });
});
test('a phone reload never presses by itself, whether its counters restart or carry on', () => {
  for (const again of [0, 5]) {
    const p = createPads();
    p.take('a', msg(100, 0, 0), 0);
    p.take('a', msg(101, 5, 5), 0);
    p.take('a', msg(9000, again, again), 0);
    assert.deepEqual([p.inputs.a.j, p.inputs.a.a], [5, 5]);
    p.take('a', msg(9001, again, again + 1), 0);
    assert.deepEqual([p.inputs.a.j, p.inputs.a.a], [5, 6]);
  }
});
test('the stick lets go when a phone goes silent, and comes back with it', () => {
  const p = createPads();
  p.take('a', msg(1, 0, 0, 1), 0);
  p.tick(HOLD_MS - 1);
  assert.equal(p.inputs.a.x, 1);
  p.tick(HOLD_MS + 1);
  assert.equal(p.inputs.a.x, 0);
  p.take('a', msg(2, 0, 0, 1), HOLD_MS + 50);
  assert.equal(p.inputs.a.x, 1);
});

test('SPECIAL is counted like the other buttons, and a phone still on the old page keeps working', () => {
  const p = createPads();
  p.take('a', '1|0|0|0|0|0', 0);
  p.take('a', '2|0|0|0|0|1', 0);
  assert.equal(p.inputs.a.s, 1);
  p.take('b', '1|0|0|0|0', 0);
  p.take('b', '2|1|0|0|1', 0);
  assert.deepEqual(p.inputs.b, { x: 1, d: 0, j: 0, a: 1, s: 0 });
});
