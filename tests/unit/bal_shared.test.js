// The parts every special shares: protection, blocking, the pause at the start, and the bar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../../src/core/sim.js';
import { IDS } from '../../src/core/roster.js';
const N = { x: 0, d: 0, j: 0, a: 0, s: 0 };
const mk = (ids, o = {}) => {
  const s = createSim({
    map: 'temple',
    seed: 5,
    items: false,
    hazards: false,
    players: ids.map((id) => ({ pid: id, id })),
    ...o,
  });
  s.props.length = 0;
  s.step({});
  return s;
};
test('nobody stays untouchable for more than a moment after their special, even one that ends itself early', () => {
  for (const id of IDS) {
    const s = mk([id, id === 'peter' ? 'john' : 'peter']),
      f = s.f[0];
    s.f[1].inv = 1e9;
    Object.assign(f, { x: 300, sp: 1, inv: 0 });
    let i = 0;
    do s.step({ [id]: { ...N, s: 1 } });
    while ((s.freeze || f.dur) && ++i < 900);
    assert.ok(f.dur === 0 && f.inv <= 13, `${id} ${f.inv}`);
  }
});
test('a shield stops what flies into its front, wherever the caster happens to be standing', () => {
  for (const [face, blocked] of [
    [1, true],
    [-1, false],
  ]) {
    const s = mk(['john', 'peter']),
      [f, v] = s.f;
    Object.assign(f, { x: 150, y: 100, sp: 1, face: 1, inv: 0 });
    Object.assign(v, { x: 420, inv: 1e9 });
    s.step({ john: { ...N, s: 1 } });
    // let the eagle go by once, then face it (or not) as it comes back from the right, John still on the left
    for (let i = 0; i < 400; i++) {
      s.step({ john: { ...N, s: 1 } });
      const e = s.fx.find((q) => q.k === 'eagle');
      if (e?.d < 0 && e.x > 480) Object.assign(v, { inv: 0, x: 420, y: e.y + 20, vx: 0, vy: 0, stun: 0, shield: 5, face });
      if (e?.d < 0 && e.x < 440) break;
    }
    assert.equal(v.hp === 100, blocked, `facing ${face}`);
    assert.equal(v.shield, blocked ? 4 : 5);
  }
});
test('the game stops for a special, but only briefly when another one has just been used', () => {
  const s = mk(['john', 'peter', 'andrew']);
  const go = (id) => {
    const f = s.f.find((q) => q.id === id);
    Object.assign(f, { sp: 1, inv: 0, stun: 0, dur: 0 });
    s.freeze = 0;
    s.startSpecial(f);
    return s.freeze;
  };
  assert.equal(go('john'), 26);
  s.clock += 60;
  assert.equal(go('peter'), 14);
  s.clock += 200;
  assert.equal(go('andrew'), 26);
});
test('with specials switched off nothing fills the bar, not even hitting Goliath', () => {
  const s = mk(['john'], { team: true, specials: false });
  s.boss = { st: 'walk', x: 320, y: 290, hp: 500, max: 500, flash: 0 };
  assert.equal(s.hurtBoss(200, s.f[0], 1), true);
  assert.equal(s.f[0].sp, 0);
});
