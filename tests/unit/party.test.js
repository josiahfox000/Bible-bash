import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createParty, cleanName } from '../../src/core/party.js';
import { pack, unpack } from '../../src/net/input.js';
const setup = (n) => {
  const p = createParty(() => 0);
  for (let i = 0; i < n; i++) {
    p.intent('p' + i, { t: 'join', name: 'N' + i }, 0);
  }
  return p;
};
const IDS = ['peter', 'andrew', 'james'];
test('one of each disciple', () => {
  const p = setup(2);
  p.intent('p0', { t: 'pick', id: 'peter' }, 0);
  p.intent('p1', { t: 'pick', id: 'peter' }, 0);
  assert.equal(p.players.get('p1').pick, null);
});
test('everyone ready -> vote -> most votes wins -> fight, late joiner sits out', () => {
  const p = setup(3);
  IDS.forEach((id, i) => {
    p.intent('p' + i, { t: 'pick', id }, 0);
  });
  p.intent('p0', { t: 'ready', on: 1 }, 0);
  p.intent('p1', { t: 'ready', on: 1 }, 0);
  p.tick(1);
  assert.equal(p.startAt, 0);
  p.intent('p2', { t: 'ready', on: 1 }, 0);
  p.tick(1);
  p.tick(4000);
  assert.equal(p.phase, 'vote');
  p.intent('p0', { t: 'vote', id: 'manger' }, 4000);
  p.intent('p1', { t: 'vote', id: 'manger' }, 4000);
  p.intent('p2', { t: 'vote', id: 'temple' }, 4000);
  p.tick(4001);
  p.tick(6000);
  assert.equal(p.phase, 'fight');
  assert.equal(p.map, 'manger');
  assert.equal(p.match.length, 3);
  p.intent('p9', { t: 'join', name: 'late' }, 6000);
  p.intent('p9', { t: 'pick', id: 'judas' }, 6000);
  assert.equal(p.inMatch('p9'), false);
  assert.equal(p.players.get('p9').pick, 'judas');
});
test('swapping during the vote holds it, then resumes', () => {
  const p = setup(2);
  IDS.slice(0, 2).forEach((id, i) => {
    p.intent('p' + i, { t: 'pick', id }, 0);
    p.intent('p' + i, { t: 'ready', on: 1 }, 0);
  });
  p.goVote();
  p.intent('p0', { t: 'vote', id: 'temple' }, 1);
  p.intent('p1', { t: 'swap' }, 1);
  p.tick(5000);
  assert.equal(p.phase, 'vote');
  p.intent('p1', { t: 'pick', id: 'judas' }, 1);
  p.intent('p1', { t: 'ready', on: 1 }, 1);
  p.intent('p1', { t: 'vote', id: 'temple' }, 1);
  p.tick(5001);
  p.tick(7000);
  assert.equal(p.phase, 'fight');
});
test('dropped phones: short blip forgiven, long one leaves the match', () => {
  const p = setup(2);
  IDS.slice(0, 2).forEach((id, i) => {
    p.intent('p' + i, { t: 'pick', id }, 0);
    p.intent('p' + i, { t: 'ready', on: 1 }, 0);
  });
  p.goVote();
  p.force(0);
  p.presence('p1', false, 100);
  p.tick(3000);
  assert.ok(!p.drain().some((e) => e.t === 'drop'));
  p.tick(7000);
  assert.ok(p.drain().some((e) => e.t === 'drop'));
});
test('13th player is turned away; names are cleaned and unique', () => {
  const p = setup(12);
  p.intent('x', { t: 'join', name: 'X' }, 0);
  assert.equal(p.players.size, 12);
  assert.equal(cleanName('  josé 🔥 longname '), 'JOSE LON');
  const r = createParty();
  r.intent('a', { t: 'join', name: 'Sam' }, 0);
  r.intent('b', { t: 'join', name: 'sam' }, 0);
  assert.notEqual(r.players.get('a').name, r.players.get('b').name);
});
test('controller strings survive the trip and junk is refused', () => {
  assert.deepEqual(unpack(pack({ seq: 5, x: -1, d: 1, j: 3, a: 9, s: 2 })), { seq: 5, x: -1, d: 1, j: 3, a: 9, s: 2 });
  assert.equal(unpack('hi'), null);
  assert.equal(unpack('1|99|0|0|0').x, 1);
});

test('someone who walks in mid-match picks, readies and is in the next round, without stopping this one', () => {
  const p = createParty(() => 0);
  for (const [i, id] of ['peter', 'andrew'].entries()) {
    p.intent('p' + i, { t: 'join', name: 'P' + i }, 0);
    p.intent('p' + i, { t: 'pick', id }, 0);
    p.intent('p' + i, { t: 'ready', on: 1 }, 0);
  }
  p.goVote();
  p.force(0);
  assert.equal(p.phase, 'fight');
  p.intent('late', { t: 'join', name: 'LATE' }, 10);
  p.intent('late', { t: 'pick', id: 'peter' }, 11);
  assert.equal(p.players.get('late').pick, null, 'taken');
  p.intent('late', { t: 'pick', id: 'john' }, 12);
  p.intent('late', { t: 'ready', on: 1 }, 13);
  assert.equal(p.phase, 'fight');
  assert.ok(!p.inMatch('late'));
  // and can still change their mind while waiting
  p.intent('late', { t: 'swap' }, 14);
  p.intent('late', { t: 'pick', id: 'judas' }, 15);
  p.intent('late', { t: 'ready', on: 1 }, 16);
  p.finish();
  p.goVote();
  p.force(20);
  assert.ok(p.inMatch('late'));
  assert.equal(p.match.length, 3);
});
