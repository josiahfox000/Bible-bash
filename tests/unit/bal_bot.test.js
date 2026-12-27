// CPUs and the specials: they pick a sensible moment for their own, and make an imperfect try at getting out of the way of others.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim, rng } from '../../src/core/sim.js';
import { createBot } from '../../src/core/bot.js';
const pair = (a, b) => {
  const s = createSim({
    map: 'temple',
    seed: 3,
    items: false,
    hazards: false,
    players: [a, b].map((i) => ({ pid: i, id: i, name: i })),
  });
  for (const f of s.f) f.inv = 0;
  return s;
};

test('a CPU keeps its special for somebody it can reach, in front of it, and not flashing', () => {
  // how often it asks for the special within a second and a half, with nobody moving
  const asks = (id, dx, dy, face, inv = 0) => {
    let n = 0;
    for (let k = 0; k < 30; k++) {
      const s = pair(id, 'john'),
        [me, o] = s.f,
        bot = createBot(id, rng(k + 1));
      Object.assign(me, { x: 250, y: 294, face, sp: 1 });
      Object.assign(o, { x: 250 + dx, y: 294 + dy, inv });
      for (let i = 0; i < 90; i++) {
        s.clock++;
        if (bot(s).s) {
          n++;
          break;
        }
      }
    }
    return n;
  };
  assert.ok(asks('andrew', 100, 0, 1) > 25);
  assert.equal(asks('andrew', 100, 0, -1), 0, 'the net goes forwards');
  assert.equal(asks('andrew', 100, -62, 1), 0, 'and not up to the next platform');
  assert.equal(asks('andrew', 100, 0, 1, 150), 0, 'and is wasted on somebody who cannot be hurt');
  assert.equal(asks('thad', 140, 0, 1), 0, 'the whirlwind is for close quarters');
  assert.ok(asks('thad', 40, 0, 1) > 25);
  assert.ok(asks('judas', 200, 0, 1) > 25, 'a kiss finds its own way');
});

test('a CPU sometimes jumps out of the way of a special, and sometimes does not see it coming', () => {
  let jumped = 0;
  for (let k = 0; k < 60; k++) {
    const s = pair('john', 'simon'),
      [me, o] = s.f,
      bot = createBot('john', rng(k + 1));
    Object.assign(me, { x: 420, y: 294 });
    Object.assign(o, { x: 200, y: 294, face: 1, sp: 1 });
    const none = { x: 0, d: 0, j: 0, a: 0, s: 0 };
    s.step({ john: none, simon: none });
    s.step({ john: none, simon: { ...none, s: 1 } });
    assert.equal(o.act, 'special');
    const j = bot(s).j;
    while (s.freeze > 0) s.step({});
    for (let i = 0; i < 40; i++) {
      s.step({ john: none, simon: { ...none, s: 1 } });
      if (bot(s).j > j) {
        assert.ok(i > 12, 'nobody reacts at once');
        jumped++;
        break;
      }
    }
  }
  assert.ok(jumped > 18 && jumped < 48, `${jumped} of 60`);
});
