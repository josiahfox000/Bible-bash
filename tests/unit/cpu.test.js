import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createParty, MAX } from '../../src/core/party.js';
import { createSim } from '../../src/core/sim.js';
import { createBot } from '../../src/core/bot.js';
import { IDS, MAPS } from '../../src/core/roster.js';
import { HAZARDS } from '../../src/core/hazards.js';
const join = (p, i, now = 0) => p.intent('p' + i, { t: 'join', name: 'N' + i }, now);
const sit = (p, i, id, now = 0) => {
  join(p, i, now);
  p.intent('p' + i, { t: 'pick', id }, now);
  p.intent('p' + i, { t: 'ready', on: 1 }, now);
};
const okay = (p) => {
  const picks = [...p.players.values()].map((q) => q.pick).filter(Boolean);
  assert.equal(new Set(picks).size, picks.length, 'one of each disciple');
  assert.ok(p.players.size <= MAX);
  assert.ok(p.robots().every((q) => q.pick && q.ready));
};
test('one person and a CPU can play, and only the person is waited for', () => {
  const p = createParty();
  sit(p, 0, 'peter');
  p.tick(1);
  assert.equal(p.startAt, 0, 'not alone');
  p.intent('p0', { t: 'cpus', d: 1 }, 1);
  p.tick(2);
  p.tick(4000);
  assert.equal(p.phase, 'vote');
  p.tick(5000);
  assert.equal(p.phase, 'vote');
  p.intent('p0', { t: 'vote', id: 'den' }, 5000);
  p.tick(5001);
  p.tick(7000);
  assert.equal(p.phase, 'fight');
  assert.equal(p.map, 'den');
  assert.deepEqual(p.match.sort(), ['cpu1', 'p0']);
  p.finish();
  p.goVote();
  assert.equal(p.robots().length, 1);
  okay(p);
});
test('CPUs never start or keep a room going without a person', () => {
  const p = createParty();
  p.setCpus(4);
  p.tick(1);
  p.tick(99999);
  assert.equal(p.phase, 'lobby');
  assert.equal(p.force(1), false);
  sit(p, 0, 'peter', 100000);
  assert.equal(p.force(100000), true);
  p.presence('p0', false, 100001);
  p.tick(110000);
  assert.equal(p.phase, 'lobby');
  assert.ok(p.robots().every((q) => q.ready));
});
test('people come first: a CPU gives up its disciple and its seat', () => {
  const p = createParty();
  join(p, 0);
  for (let i = 0; i < 20; i++) p.intent('p0', { t: 'cpus', d: 1 }, 0);
  assert.equal(p.robots().length, 11);
  okay(p);
  const want = p.robots()[3].pick;
  p.intent('p0', { t: 'pick', id: want }, 0);
  assert.equal(p.players.get('p0').pick, want);
  okay(p);
  for (let i = 1; i < 12; i++) {
    join(p, i);
    okay(p);
  }
  assert.equal(p.robots().length, 0);
  p.intent('p3', { t: 'leave' }, 0);
  assert.equal(p.robots().length, 1, 'and comes back when a seat frees up');
  for (let i = 0; i < 20; i++) p.intent('p0', { t: 'cpus', d: -1 }, 0);
  assert.equal(p.robots().length, 0);
});
test('joining or picking mid-match works even when CPUs fill the room', () => {
  const p = createParty();
  sit(p, 0, 'peter');
  p.setCpus(11);
  p.force(0);
  p.force(0);
  assert.equal(p.match.length, 12);
  sit(p, 1, 'judas', 10);
  assert.equal(p.players.get('p1').pick, 'judas');
  okay(p);
  p.intent('p0', { t: 'cpus', d: -1 }, 10);
  assert.equal(p.robots().length, 10, 'the fighter in the match cannot change it');
  p.goVote();
  okay(p);
});
test('CPU matches finish on every map, and CPUs survive most hazards', () => {
  for (const { id: map } of MAPS)
    for (let seed = 1; seed <= 3; seed++) {
      let q = seed * 977;
      const R = () => (q = (q * 16807) % 2147483647) / 2147483647;
      const s = createSim({ map, seed, players: IDS.slice(0, 4).map((id) => ({ pid: id, id })) });
      const bots = s.f.map((f) => [f.pid, createBot(f.pid, R)]);
      let i = 0;
      for (; i < 60 * 240 && !s.over; i++) s.step(Object.fromEntries(bots.map(([k, b]) => [k, { ...b(s) }])));
      assert.ok(s.over, `${map} ${seed}`);
    }
});
test('a CPU that notices gets out of the way of the sea, the gulp and the flames', () => {
  for (const map of ['redsea', 'whale', 'furnace']) {
    let hurt = 0;
    for (let seed = 1; seed <= 10; seed++) {
      const s = createSim({ map, seed, items: false, hazards: false, players: IDS.slice(0, 2).map((id) => ({ pid: id, id })) });
      for (let i = 0; i < 70; i++) s.step({});
      s.props.length = 0;
      const [a, b] = s.f;
      Object.assign(a, { x: 130, y: 294, inv: 0 });
      Object.assign(b, { x: 320, y: s.plats[2].y, inv: 1e9 });
      const bot = createBot(a.pid, () => 0.5);
      s.startHazard(HAZARDS[map][0]);
      for (let i = 0; i < 600; i++) s.step({ [a.pid]: { ...bot(s) } });
      if (a.hp < 100 || a.stocks < 3) hurt++;
    }
    assert.ok(hurt <= 4, `${map}: hurt ${hurt} of 10`);
  }
});
