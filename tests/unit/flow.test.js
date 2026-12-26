// Nobody can hold the room up forever: sleepers, dead phones, late swaps, reloads.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createParty, AUTO_MS, IDLE_MS, VOTE_MS } from '../../src/core/party.js';
import { IDS } from '../../src/core/roster.js';
const setup = (n, ready = n) => {
  const p = createParty(() => 0);
  for (let i = 0; i < n; i++) {
    p.intent('p' + i, { t: 'join', name: 'N' + i }, 0);
    p.intent('p' + i, { t: 'pick', id: IDS[i] }, 0);
    if (i < ready) p.intent('p' + i, { t: 'ready', on: 1 }, 0);
  }
  return p;
};
const vote = (p, i, now) => p.intent('p' + i, { t: 'vote', id: 'temple' }, now);
test('lobby: someone who never readies only delays the group, and any tap buys more time', () => {
  const p = setup(3, 2);
  p.tick(AUTO_MS - 1);
  assert.equal(p.phase, 'lobby');
  p.intent('p2', { t: 'pick', id: 'judas' }, AUTO_MS - 1);
  p.tick(AUTO_MS + 5);
  assert.equal(p.phase, 'lobby');
  p.tick(2 * AUTO_MS);
  assert.equal(p.phase, 'vote');
});
test('lobby: one ready player never starts alone', () => {
  const p = setup(3, 1);
  p.tick(10 * AUTO_MS);
  assert.equal(p.phase, 'lobby');
});
test('un-readying during the countdown stops it, and it starts over', () => {
  const p = setup(2);
  p.tick(0);
  p.intent('p0', { t: 'ready', on: 0 }, 3000);
  p.tick(3600);
  assert.equal(p.phase, 'lobby');
  p.intent('p0', { t: 'ready', on: 1 }, 4000);
  p.tick(4000);
  p.tick(7000);
  assert.equal(p.phase, 'lobby');
  p.tick(7600);
  assert.equal(p.phase, 'vote');
});
test('vote: a sleeper who is not ready does not hold everyone to the full timer', () => {
  const p = setup(3, 2);
  p.goVote();
  const t = IDLE_MS + 1;
  vote(p, 0, t);
  vote(p, 1, t);
  p.tick(t);
  p.tick(t + 1700);
  assert.equal(p.phase, 'fight');
  assert.deepEqual(p.match, ['p0', 'p1']);
});
test('vote: swapping at the last second gives time to choose, but only once', () => {
  const p = setup(3);
  p.goVote();
  vote(p, 0, 0);
  vote(p, 1, 0);
  p.intent('p2', { t: 'swap' }, VOTE_MS - 100);
  p.tick(VOTE_MS + 100);
  assert.equal(p.phase, 'vote');
  p.intent('p2', { t: 'swap' }, VOTE_MS + 10000);
  p.tick(VOTE_MS + 15000);
  assert.equal(p.phase, 'fight');
});
test('vote with two players: a short phone blip does not throw the room back to the lobby', () => {
  const p = setup(2);
  p.goVote();
  p.presence('p1', false, 1000);
  p.tick(5000);
  assert.equal(p.phase, 'vote');
  p.tick(7100);
  assert.equal(p.phase, 'lobby');
});
test('a 13th phone cannot push out someone who is mid-match', () => {
  const p = setup(12);
  p.goVote();
  p.force(0);
  p.presence('p3', false, 100);
  p.intent('x', { t: 'join', name: 'X' }, 5000);
  assert.ok(p.players.has('p3'));
  p.tick(6200);
  assert.ok(p.drain().some((e) => e.t === 'drop' && e.pid === 'p3'));
});
test('everyone leaves mid-match: the room empties and is usable again', () => {
  const p = setup(3);
  p.goVote();
  p.force(0);
  for (let i = 0; i < 3; i++) p.presence('p' + i, false, 0);
  p.tick(7000);
  assert.equal(p.drain().filter((e) => e.t === 'drop').length, 3);
  p.finish();
  p.goVote();
  p.tick(21000);
  p.tick(21001);
  assert.equal(p.phase, 'lobby');
  assert.equal(p.players.size, 0);
});
test('reloaded laptop: picks come back with their phones, no-shows free their disciple', () => {
  const a = setup(3),
    p = createParty();
  p.restore(a.snapshot().players, 0);
  assert.equal(p.live().length, 0);
  p.presence('p0', true, 500);
  p.presence('p1', true, 500);
  p.tick(21000);
  assert.deepEqual(
    [...p.players.values()].map((q) => [q.pid, q.pick, q.ready]),
    [
      ['p0', IDS[0], false],
      ['p1', IDS[1], false],
    ],
  );
});
test('twelve people with the same long name all fit the 8-letter tag', () => {
  const p = createParty();
  for (let i = 0; i < 12; i++) p.intent('p' + i, { t: 'join', name: 'CHRISTOPHER' }, 0);
  const n = [...p.players.values()].map((q) => q.name);
  assert.equal(new Set(n).size, 12);
  assert.ok(
    n.every((s) => s.length <= 8),
    n.join(),
  );
});
