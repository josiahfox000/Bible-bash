import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSim, HP } from '../../src/core/sim.js';
import { createBot } from '../../src/core/bot.js';
import { createParty } from '../../src/core/party.js';
import { waveSize } from '../../src/core/waves.js';
import { IDS, MAPS } from '../../src/core/roster.js';
const mk = (n = 2, o = {}) =>
  createSim({
    map: 'temple',
    seed: 4,
    team: true,
    hazards: false,
    items: false,
    players: IDS.slice(0, n).map((id) => ({ pid: id, id })),
    ...o,
  });
const until = (s, ok, n = 4000, each = () => {}) => {
  for (let i = 0; i < n && !ok(); i++) {
    s.step({});
    each();
  }
  assert.ok(ok(), 'never happened');
};
const foes = (s) => s.f.filter((f) => f.foe);
const slay = (s) => foes(s).forEach((f) => ((f.st = 'out'), (f.stocks = 0)));
const safe = (s) => s.f.forEach((f) => !f.foe && ((f.inv = 99), f.st === 'play' && f.y > 300 && ((f.y = 200), (f.x = 320))));
const toBoss = (s) => {
  until(
    s,
    () => s.boss,
    6000,
    () => (slay(s), safe(s)),
  );
  until(
    s,
    () => s.boss.st === 'walk',
    400,
    () => safe(s),
  );
  s.f.forEach((f) => (f.inv = 0));
};
test('three waves, the right number of Philistines in each, then Goliath', () => {
  const s = mk(3),
    seen = {};
  const waves = [];
  until(
    s,
    () => s.boss,
    8000,
    () => {
      for (const e of s.drain()) {
        if (e.t === 'wave') waves.push(e.n);
        if (e.t === 'foe') seen[s.wave] = (seen[s.wave] || 0) + 1;
      }
      slay(s);
      safe(s);
    },
  );
  assert.deepEqual(waves, [1, 2, 3]);
  assert.deepEqual(
    Object.values(seen),
    [0, 1, 2].map((w) => waveSize(w, 3)),
  );
  assert.equal(s.over, false);
});
test('no friendly fire, but Philistines and disciples hurt each other', () => {
  const s = mk(2);
  until(
    s,
    () => foes(s).length && foes(s)[0].ground,
    900,
    () => safe(s),
  );
  const [a, b] = s.f,
    x = foes(s)[0];
  s.f.length = 0;
  s.f.push(a, b, x);
  const face = (p, q) => {
    Object.assign(p, { x: 300, y: 292, face: 1, inv: 0, dur: 0, stun: 0, weapon: null, vx: 0, vy: 0 });
    Object.assign(q, { x: 316, y: 292, inv: 0, hp: q.max, vx: 0, vy: 0, stun: 0, shield: 0, dur: 0 });
    x.brain = null;
    const inp = (n) => ({ [p.pid]: { x: 0, d: 0, j: 0, a: n } });
    for (const f of [a, b, x]) if (f !== p && f !== q) Object.assign(f, { x: 480, y: 292 });
    s.step(inp(0));
    for (let i = 0; i < 12; i++) s.step(inp(1));
    return q.max - q.hp;
  };
  assert.equal(face(a, b), 0);
  assert.ok(face(a, x) > 0);
  assert.ok(face(x, a) > 0);
});
test('knocked-out teammates come back for the next wave, and losing everyone ends it', () => {
  const s = mk(2);
  until(s, () => s.wave === 1);
  Object.assign(s.f[1], { st: 'out', stocks: 0 });
  until(
    s,
    () => s.wave === 2,
    5000,
    () => (slay(s), safe(s)),
  );
  assert.equal(s.f[1].stocks, 1);
  assert.notEqual(s.f[1].st, 'out');
  s.f[1].stocks = 1;
  for (const f of s.f.filter((q) => !q.foe)) Object.assign(f, { st: 'play', stocks: 1, inv: 0, x: 5, y: 430 });
  s.step({});
  assert.ok(s.over && !s.won && !s.winner);
});
test("Goliath's club sends you very far, much further than a punch", () => {
  const far = (kind) => {
    const s = mk(2);
    toBoss(s);
    const [a, b] = s.f;
    s.props.length = 0;
    Object.assign(b, { x: 560, y: 60, inv: 1e9 });
    Object.assign(a, { x: 260, y: 292, hp: HP, vx: 0, vy: 0, stun: 0 });
    Object.assign(s.boss, { x: 210, d: 1, st: 'swing', act: 'swing', t: 0, wind: 4, hit: new Set() });
    let max = 0;
    for (let i = 0; i < 60; i++) {
      s.step({});
      max = Math.max(max, a.x - 260);
      if (kind) break;
    }
    return max;
  };
  assert.ok(far() > 190, far());
});
test('Goliath telegraphs, rages at half health, and beating him wins it with the top hitter up front', () => {
  const s = mk(2);
  toBoss(s);
  const [a, b] = s.f;
  a.dealt = 5;
  s.hurtBoss(s.boss.max * 0.6, b, 1);
  assert.ok(s.boss.rage);
  s.hurtBoss(9999, a, 1);
  assert.equal(s.boss.st, 'dying');
  assert.equal(s.hurtBoss(5, a, 1), false);
  b.dealt = 1e6;
  until(s, () => s.over, 400);
  assert.ok(s.won);
  assert.equal(s.winner, b);
  s.calm();
  assert.equal(s.boss, null);
});
test('Goliath stays on the stage on every map and everything ends', () => {
  for (const { id: map } of MAPS) {
    let q = 99;
    const R = () => (q = (q * 16807) % 2147483647) / 2147483647;
    const s = createSim({ map, seed: 3, team: true, players: IDS.slice(0, 4).map((id) => ({ pid: id, id })) });
    const bots = s.f.map((f) => [f.pid, createBot(f.pid, R)]);
    const F = s.floor[0],
      G = s.floor.at(-1);
    let i = 0;
    for (; i < 60 * 600 && !s.over; i++) {
      s.step(Object.fromEntries(bots.map(([k, b]) => [k, { ...b(s) }])));
      s.drain();
      if (s.boss) assert.ok(s.boss.x > F.x && s.boss.x < G.x + G.w && s.boss.y <= F.y + 0.01, map);
      for (const f of s.f) assert.ok(Number.isFinite(f.x + f.y + f.hp));
    }
    assert.ok(s.over, map);
  }
});
test('one person can start team mode alone; a phone can switch modes', () => {
  const p = createParty();
  p.intent('p0', { t: 'join', name: 'J' }, 0);
  p.intent('p0', { t: 'pick', id: 'peter' }, 0);
  p.intent('p0', { t: 'ready', on: 1 }, 0);
  p.tick(1);
  assert.equal(p.startAt, 0);
  p.intent('p0', { t: 'mode', m: 'team' }, 1);
  assert.equal(p.snapshot().mode, 'team');
  p.tick(2);
  p.tick(4000);
  assert.equal(p.phase, 'vote');
  p.tick(4100);
  assert.equal(p.phase, 'vote');
  p.intent('p0', { t: 'mode', m: 'nonsense' }, 1);
  assert.equal(p.mode, 'team');
});
