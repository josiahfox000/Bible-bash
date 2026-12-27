import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../../src/core/sim.js';
import { FLOOD } from '../../src/core/specials.js';
import { IDS, MAPS } from '../../src/core/roster.js';
const N = { x: 0, d: 0, j: 0, a: 0, s: 0 };
// n-1 people start on the floor under Peter's flood; swim(i, e, o) says when john presses jump
function flood(map, n, swim = () => 0, hp = 100) {
  const ids = ['peter', 'john', ...IDS.filter((q) => q !== 'peter' && q !== 'john')].slice(0, n);
  const s = createSim({ map, seed: 3, items: false, hazards: false, players: ids.map((q) => ({ pid: q, id: q, name: q })) });
  s.step({});
  s.f.forEach((f, i) => Object.assign(f, { x: i ? 110 + i * 34 : 320, inv: 0, hp: i ? hp : 100 }));
  s.f[0].sp = 1;
  const o = s.f[1],
    seen = { o, s, gasps: 0, under: 0, breath: 0, top: 1e9 };
  for (let i = 0; i < FLOOD.rise + FLOOD.hold + FLOOD.drain + 60; i++) {
    const e = s.fx.find((q) => q.k === 'flood');
    s.step({ peter: { ...N, s: 1 }, john: { ...N, j: swim(i, e, o) } });
    if (e && o.st === 'play' && o.y - 34 >= e.y) seen.under++;
    if (o.hp === hp) seen.breath = seen.under;
    if (e && e.t > FLOOD.rise && e.t < FLOOD.rise + FLOOD.hold) seen.top = Math.min(seen.top, o.y - e.y);
    for (const v of s.drain()) if (v.k === 'gasp' && e?.t < FLOOD.rise + FLOOD.hold) seen.gasps++;
  }
  return seen;
}
const mash = (i) => i >> 3;
test('the flood gives a breath first, hurts a lot, and never takes more than about 45 on any map', () => {
  for (const { id } of MAPS) {
    const q = flood(id, 2);
    assert.ok(q.breath >= FLOOD.air, `${id} ${q.breath}`);
    assert.ok(q.o.stocks === 3 && q.o.hp >= 55 && q.o.hp <= 70, `${id} ${q.o.hp}`);
  }
});
test('swimming up for air helps, but only so many times, and nobody else gets on top', () => {
  for (const { id } of MAPS) {
    const still = flood(id, 2),
      up = flood(id, 2, mash);
    assert.equal(up.gasps, FLOOD.gasps, id);
    assert.ok(up.o.hp > still.o.hp + 8 && up.o.hp < 90, `${id} ${up.o.hp} ${still.o.hp}`);
    assert.ok(up.top >= 26, `${id} ${up.top}`);
  }
});
test('a crowd shares the flood out, and it can still finish somebody', () => {
  const lost = (n) => 100 - flood('temple', n).o.hp;
  const [a, b, c] = [2, 4, 12].map(lost);
  assert.ok(a > b && b > c && c > 10, `${a} ${b} ${c}`);
  assert.ok(c * 11 > a * 2, 'more people is still more damage in all');
  assert.equal(flood('temple', 2, () => 0, 20).o.stocks, 2);
});
test('Peter can reach a head that comes up for air', () => {
  const s = createSim({
    map: 'temple',
    seed: 3,
    items: false,
    hazards: false,
    players: ['peter', 'john'].map((q) => ({ pid: q, id: q, name: q })),
  });
  s.step({});
  const [p, o] = s.f;
  Object.assign(p, { x: 320, inv: 0, sp: 1, face: 1 });
  Object.assign(o, { x: 336, inv: 0 });
  let hits = 0;
  for (let i = 0; i < 300; i++) {
    s.step({ peter: { ...N, s: 1, a: i >> 4 }, john: { ...N, j: i >> 3 } });
    for (const v of s.drain()) if (v.t === 'punch' && v.id === 'john') hits++;
  }
  assert.ok(hits > 0);
});
