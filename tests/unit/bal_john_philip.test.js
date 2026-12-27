import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../../src/core/sim.js';
import { EAGLE, FOOD } from '../../src/core/specials.js';
import { IDS, MAPS } from '../../src/core/roster.js';
const N = { x: 0, d: 0, j: 0, a: 0, s: 0 };
// the caster at x=120 facing right, everyone else where `at` puts them
function setup(id, at, map = 'temple') {
  const ids = [id, ...IDS.filter((q) => q !== id).slice(0, at.length)],
    s = createSim({ map, seed: 5, items: false, hazards: false, players: ids.map((q) => ({ pid: q, id: q })) });
  s.props.length = 0;
  s.step({});
  Object.assign(s.f[0], { x: 120, sp: 1, face: 1, inv: 0 });
  at.forEach((x, i) => Object.assign(s.f[i + 1], { x, inv: 0, face: -1 }));
  return s;
}
const go = (s, n, each = () => ({})) => {
  const me = s.f[0].pid;
  for (let i = 0; i < n; i++) s.step({ [me]: { ...N, s: 1 }, ...each(i) });
};

test("John's eagle shows its lane before both passes, and hurts nobody until it moves", () => {
  const s = setup('john', [320]),
    waits = [0, 0];
  go(s, 330, () => {
    const e = s.fx[0];
    if (e?.wait > 0) {
      waits[e.pass]++;
      if (!e.pass) assert.equal(s.f[1].hp, 100);
    }
    return {};
  });
  assert.ok(waits[0] >= 15 && waits[1] >= 30, String(waits));
  assert.ok(s.f[1].hp < 100);
  assert.equal(s.fx.length, 0);
});
test("a single jump clears John's eagle, and so does the platform above it on every map", () => {
  const s = setup('john', [320]),
    v = s.f[1];
  let j = 0;
  go(s, 330, () => {
    const e = s.fx[0];
    if (e && !e.wait && v.ground && Math.abs(v.x - e.x - e.d * 9 * 20) < 9) j++;
    return { [v.pid]: { ...N, j } };
  });
  assert.ok(j > 0);
  assert.equal(v.hp, 100);
  for (const { id: map } of MAPS) {
    const q = setup('john', [320], map),
      o = q.f[1],
      y = Math.max(...q.plats.map((p) => p.y)); // the lowest platform there is
    go(q, 26 + 12 + EAGLE.warn + 90, () => (Object.assign(o, { x: 320, y, vy: 0, ground: true }), {}));
    assert.equal(o.hp, 100, map);
  }
});
test("John's eagle tires: a crowd shares it, and nobody takes more than 45", () => {
  const s = setup('john', [200, 230, 260, 290, 320, 350, 380, 410, 440, 470, 500]);
  const got = new Map(),
    first = [];
  s.tally = (by, o, d) => (first.push(d), got.set(o, (got.get(o) || 0) + d));
  go(s, 330);
  assert.equal(first[0], EAGLE.dmg);
  assert.ok(first.at(-1) < EAGLE.dmg / 3 && first.at(-1) >= EAGLE.least);
  assert.ok(Math.max(...got.values()) <= 45);
});
test("Philip's food fills one person up instead of flattening them, and hops on to the next", () => {
  const s = setup('philip', [145]),
    v = s.f[1];
  go(s, 330, () => (Object.assign(v, { x: 145, y: s.f[0].y, vx: 0, vy: 0 }), {})); // held in front of every throw
  assert.ok(v.hp < 70 && v.hp >= 55, String(v.hp));
  const q = setup('philip', [170, 260]);
  let both = 0;
  go(q, 330, () => ((both = Math.max(both, ...q.fx.map((e) => e.hit.size), 0)), {}));
  assert.equal(both, FOOD.hops); // it is gone the moment it reaches the last
  assert.ok(q.f[1].hp < 100 && q.f[2].hp < 100);
});
test('a loaf that touches someone always hurts them, and one that passes someone just back from heaven flies on', () => {
  const s = setup('philip', [200, 280, 360]);
  s.f[1].inv = 1e9;
  let touched = 0;
  go(s, 330, () => {
    for (const e of s.fx)
      for (const o of s.f.slice(1))
        if (Math.abs(e.x - o.x) < 15 && e.y > o.y - 47 && e.y < o.y + 5 && o.inv <= 0 && o.st === 'play') {
          touched++;
          assert.ok(e.hit.has(o));
        }
    return {};
  });
  assert.ok(touched > 0);
  assert.equal(s.f[1].hp, 100);
  assert.ok(s.f[2].hp < 100);
});
