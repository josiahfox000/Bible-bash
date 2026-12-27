import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../../src/core/sim.js';
import { BILL, MINI } from '../../src/core/specials.js';
const N = { x: 0, d: 0, j: 0, a: 0, s: 0 };
// the caster at 280 with everyone else placed at xs; `play(i, s)` gives the others' input; returns health lost by each
function run(id, xs, { play = () => ({}), before = () => {}, steps = 420 } = {}) {
  const ids = ['peter', 'john', 'andrew', 'james', 'philip'].slice(0, xs.length),
    s = createSim({
      map: 'temple',
      seed: 5,
      items: false,
      hazards: false,
      players: [id, ...ids].map((q) => ({ pid: q, id: q })),
    });
  s.props.length = 0;
  s.step({});
  const [f, ...rest] = s.f;
  Object.assign(f, { x: 280, sp: 1, face: 1, inv: 0 });
  rest.forEach((o, i) => Object.assign(o, { x: xs[i], inv: 0 }));
  before(f, rest);
  const lost = rest.map(() => 0),
    ev = [];
  s.tally = (by, o, d) => (lost[rest.indexOf(o)] += d);
  for (let i = 0; i < steps; i++) {
    s.step({ [id]: { ...N, s: 1 }, ...play(i, s) });
    ev.push(...s.drain());
  }
  return { s, f, rest, lost, taxed: ev.filter((e) => e.k === 'tax').length };
}
test("Matthew's stamp lands once on everyone who stands still, the bill is split, and he is paid for each", () => {
  const one = run('matthew', [400], { before: (f) => (f.hp = 50) });
  assert.equal(one.lost[0], BILL.each + BILL.split);
  assert.ok(one.lost[0] <= 45);
  assert.equal(one.f.hp, 50 + BILL.heal);
  assert.equal(one.taxed, 1);
  const four = run('matthew', [120, 200, 400, 480], { before: (f) => (f.hp = 50) });
  for (const d of four.lost) assert.equal(d, BILL.each + BILL.split / 4);
  assert.equal(four.f.hp, 50 + 4 * BILL.heal);
  assert.equal(four.taxed, 4);
});
test("running dodges Matthew's stamp, wherever you are", () => {
  for (const x of [1, -1]) {
    const { lost, f, taxed } = run('matthew', [320 - x * 120], {
      play: (i) => ({ peter: { ...N, x: i < 80 ? x : 0 } }),
      before: (f) => (f.hp = 50),
    });
    assert.equal(lost[0], 0);
    assert.equal(f.hp, 50);
    assert.equal(taxed, 0);
  }
});
test('the stamp waits for someone fresh out of heaven, and a shield that stops it pays nothing', () => {
  assert.ok(run('matthew', [400], { before: (f, [o]) => (o.inv = 120) }).lost[0] > 0);
  // two people on the same spot: the first stamp must not use up the protected one's
  const { lost } = run('matthew', [400, 404], { before: (f, o) => (o[1].inv = 120) });
  assert.ok(lost[0] > 0 && lost[1] > 0, String(lost));
  const {
    lost: l,
    f,
    taxed,
  } = run('matthew', [400], { before: (c, [o]) => ((c.hp = 50), Object.assign(o, { shield: 3, face: -1 })) });
  assert.ok(l[0] === 0 ? f.hp === 50 && taxed === 0 : taxed === 1);
});
test("each of James the Less's helpers bites a person once, so one cast cannot eat one person", () => {
  const { lost, s } = run('less', [330]);
  assert.ok(lost[0] >= MINI.dmg && lost[0] <= 6 * MINI.dmg && lost[0] <= 45, String(lost));
  assert.equal(s.fx.length, 0);
  const crowd = run('less', [200, 240, 330, 370]).lost;
  assert.ok(crowd.filter((d) => d > 0).length >= 3, String(crowd));
  for (const d of crowd) assert.ok(d <= 6 * MINI.dmg, String(crowd));
});
