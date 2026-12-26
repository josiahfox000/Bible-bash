import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stickOrigin, nearest, roomFull } from '../../src/phone/touch.js';
test('a thumb at the screen edge can still push left, and does not duck by accident', () => {
  const zone = { left: 0, bottom: 384 }; // the pad has a 6px border on a 390px screen
  assert.deepEqual(stickOrigin(200, 200, zone), { x: 200, y: 200 });
  assert.ok((2 - stickOrigin(12, 200, zone).x) / 52 < -0.6, 'full speed left');
  assert.ok((389 - stickOrigin(200, 389, zone).y) / 52 < 0.72, 'no down');
});
test('near misses go to the closest button, far ones to none', () => {
  const b = [
    { k: 'j', x: 100, y: 200, r: 50 },
    { k: 'a', x: 220, y: 140, r: 50 },
  ];
  assert.equal(nearest(100, 200, b, 1), 'j');
  assert.equal(nearest(160, 175, b, 1), null, 'the gap does not count as rolling onto a button');
  assert.equal(nearest(200, 60, b, 2), 'a');
  assert.equal(nearest(600, 600, b, 2), null);
});
test('a full room opens up when somebody has left', () => {
  const p = Array.from({ length: 12 }, () => ({ on: true }));
  assert.equal(roomFull(p, 12), true);
  assert.equal(roomFull(p.slice(1), 12), false);
  assert.equal(roomFull([...p.slice(1), { on: false }], 12), false);
});
