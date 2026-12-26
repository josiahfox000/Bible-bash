import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../../src/core/sim.js';
const mk = (map) =>
  createSim({
    map,
    seed: 3,
    items: false,
    hazards: false,
    players: [
      { pid: 'a', id: 'peter', name: 'A' },
      { pid: 'b', id: 'john', name: 'B' },
    ],
  });
const run = (s, n) => {
  for (let i = 0; i < n; i++) s.step({});
};
test('winning in the dark brings the light back', () => {
  const s = mk('golgotha');
  s.startHazard('dark');
  run(s, 100);
  assert.equal(s.dark, 1);
  s.remove('b');
  s.calm();
  run(s, 30);
  assert.equal(s.dark, 0);
  assert.equal(s.hz.kind, null);
});
test('a stampede already running leaves the screen after the match ends', () => {
  const s = mk('manger');
  s.startHazard('stampede');
  run(s, 135);
  assert.ok(s.beasts.length);
  s.remove('b');
  s.calm();
  const hp = s.winner.hp;
  run(s, 400);
  assert.equal(s.beasts.length, 0);
  assert.equal(s.winner.hp, hp);
});
test('a stampede warning is cancelled when the match ends', () => {
  const s = mk('manger');
  s.startHazard('stampede');
  run(s, 60);
  s.remove('b');
  s.calm();
  run(s, 300);
  assert.equal(s.hz.kind, null);
  assert.equal(s.beasts.length, 0);
});
