import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSim, HP } from '../../src/core/sim.js';
import { IDS } from '../../src/core/roster.js';
const mk = (map, seed = 5) =>
  createSim({ map, seed, items: false, hazards: false, players: IDS.slice(0, 2).map((id) => ({ pid: id, id })) });
const run = (s, n, inp = {}) => {
  for (let i = 0; i < n; i++) s.step(inp);
};
const at = (f, x, y) => Object.assign(f, { x, y, vx: 0, vy: 0, inv: 0 });

test('a hazard that has not struck yet is called off when the match ends', () => {
  for (const [map, kind] of [
    ['golgotha', 'quake'],
    ['golgotha', 'dark'],
    ['temple', 'tables'],
    ['manger', 'stampede'],
  ]) {
    const s = mk(map);
    s.startHazard(kind);
    run(s, 40);
    s.remove(s.f[1].pid);
    assert.ok(s.over);
    run(s, 400);
    assert.equal(s.hz.kind, null, kind);
    assert.equal(s.beasts.length + s.dark + s.rumble, 0, kind);
    assert.equal(s.jesus, null, kind);
    assert.ok(s.floor.every((q) => !q.gone));
  }
});
test('darkness lifts quickly once there is a winner, and no new hazard starts', () => {
  const s = mk('golgotha');
  s.startHazard('dark');
  run(s, 200);
  assert.equal(s.dark, 1);
  s.remove(s.f[1].pid);
  run(s, 25);
  assert.equal(s.dark, 0);
  s.hz.next = 0;
  run(s, 50);
  assert.equal(s.hz.kind, null);
});
test('calm clears a herd or Jesus off the stage for the winner', () => {
  for (const [map, kind] of [
    ['temple', 'tables'],
    ['manger', 'stampede'],
  ]) {
    const s = mk(map);
    s.startHazard(kind);
    run(s, 150);
    assert.ok(s.jesus || s.beasts.length);
    s.calm();
    assert.equal(s.jesus, null);
    assert.equal(s.beasts.length, 0);
    assert.equal(s.hz.kind, null);
  }
});
test('nobody respawns over a hole in the floor', () => {
  for (let k = 0; k < 40; k++) {
    const s = mk('golgotha', k);
    s.startHazard('quake');
    run(s, 170);
    const f = s.f[0];
    Object.assign(f, { st: 'dead', act: 'die', how: 'fall', wait: 1, stocks: 2 });
    run(s, 1);
    assert.equal(f.st, 'descend');
    assert.ok(
      s.floor.some((q) => !q.gone && f.x > q.x && f.x < q.x + q.w),
      `seed ${k}`,
    );
  }
});
test('the returning slab lifts a falling player back up', () => {
  const s = mk('golgotha');
  s.startHazard('quake');
  run(s, 738);
  const q = s.floor.find((z) => z.gone),
    f = s.f[0];
  at(f, q.x + q.w / 2, q.y + 60);
  f.ground = false;
  run(s, 120);
  assert.equal(f.stocks, 3);
  assert.ok(f.ground && f.y <= q.y, f.y);
});
test('props in the way of the stampede are smashed, not thrown at people', () => {
  const s = mk('manger');
  at(s.f[0], 300, 182);
  at(s.f[1], 340, 182);
  s.startHazard('stampede');
  for (let i = 0; i < 330; i++) {
    s.step({});
    assert.ok(!s.props.some((p) => p.fly));
  }
  assert.equal(s.props.filter((p) => p.y === s.floor[0].y).length, 0);
  s.hz.next = 1e9;
  run(s, 1600);
  assert.equal(s.props.filter((p) => p.y === s.floor[0].y).length, 4);
});
test('one table flip cannot hit the same player twice or kill from mid stage', () => {
  for (let k = 0; k < 20; k++) {
    const s = mk('temple', k);
    run(s, 70);
    at(s.f[0], 320, s.floor[0].y);
    at(s.f[1], 320, 178);
    s.f[1].inv = 1e9;
    s.startHazard('tables');
    run(s, 400);
    assert.equal(s.f[0].stocks, 3, `seed ${k}`);
    assert.ok(s.f[0].hp >= HP - 28);
  }
});
