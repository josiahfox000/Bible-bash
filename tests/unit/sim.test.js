import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSim, rng, HP, WEAPONS } from '../../src/core/sim.js';
import { createBot } from '../../src/core/bot.js';
import { IDS, MAPS } from '../../src/core/roster.js';
const mk = (n = 2, map = 'temple', o = {}) =>
  createSim({ map, seed: 5, items: false, hazards: false, players: IDS.slice(0, n).map((id) => ({ pid: id, id })), ...o });
const I = (o = {}) => ({ x: 0, d: 0, j: 0, a: 0, ...o });
const run = (s, n, inp = {}) => {
  for (let i = 0; i < n; i++) s.step(inp);
};
function duel(map) {
  const s = mk(2, map);
  run(s, 70);
  const [a, b] = s.f;
  a.x = 240;
  b.x = 256;
  a.face = 1;
  b.face = -1;
  a.y = b.y = s.floor[0].y;
  s.props.length = 0;
  return [s, a, b];
}
const press = (s, a, n = 40) => {
  s._a = (s._a || 0) + 1;
  run(s, 1, { [a.pid]: I({ a: s._a }) });
  run(s, n, { [a.pid]: I({ a: s._a }) });
};
const give = (s, f, type) => {
  s.items.push({ id: 999, type, x: f.x, y: f.y, vy: 0, age: 50, life: 999 });
  press(s, f, 1);
};

test('punches alternate hands, hurt, and knock back harder at low health', () => {
  const [s, a, b] = duel();
  press(s, a, 1);
  assert.equal(a.act, 'punchF');
  run(s, 40, { [a.pid]: I({ a: 1 }) });
  assert.equal(b.hp, HP - 6);
  const far1 = b.x - 256;
  assert.ok(far1 > 5);
  b.x = a.x + 16;
  b.y = a.y;
  b.vx = b.vy = 0;
  b.hp = 20;
  press(s, a, 1);
  assert.equal(a.act, 'punchB');
  const x = b.x;
  run(s, 40, { [a.pid]: I({ a: 2 }) });
  assert.ok(b.x - x > far1 * 1.8, `${b.x - x} vs ${far1}`);
});
test('zero health costs a stock, then a 5 second wait, then heaven', () => {
  const [s, a, b] = duel();
  b.hp = 3;
  press(s, a, 8);
  assert.equal(b.stocks, 2);
  assert.equal(b.st, 'dead');
  run(s, 290);
  assert.equal(b.st, 'dead');
  run(s, 25);
  assert.equal(b.st, 'descend');
  run(s, 125);
  assert.equal(b.st, 'play');
  assert.equal(b.hp, HP);
  assert.equal(a.kos, 1);
});
test('falling off costs a stock; three and you are out; last one standing wins', () => {
  const [s, a, b] = duel();
  for (let i = 0; i < 3; i++) {
    b.st = 'play';
    b.x = 20;
    b.y = 340;
    run(s, 80);
  }
  assert.equal(b.stocks, 0);
  assert.ok(s.over);
  assert.equal(s.winner, a);
});
test('double jump works, triple does not', () => {
  const [s, a] = duel();
  const inp = (j) => ({ [a.pid]: I({ j }) });
  run(s, 1, inp(0));
  run(s, 12, inp(1));
  assert.equal(a.jumps, 1);
  run(s, 1, inp(2));
  assert.equal(a.jumps, 2);
  assert.ok(a.vy < -4);
  run(s, 25, inp(2));
  const v = a.vy;
  run(s, 1, inp(3));
  assert.ok(a.vy >= v);
});
test('second sword makes it longer; another weapon replaces it; attack picks up', () => {
  const [s, a] = duel();
  give(s, a, 'sword');
  assert.equal(a.weapon.type, 'sword');
  give(s, a, 'sword');
  assert.equal(a.weapon.lv, 2);
  give(s, a, 'spear');
  assert.equal(a.weapon.type, 'spear');
});
test('shield is its own slot, blocks 5 from the front, none from behind', () => {
  const [s, a, b] = duel();
  give(s, b, 'spear');
  give(s, b, 'shield');
  assert.equal(b.weapon.type, 'spear');
  assert.equal(b.shield, 5);
  for (let i = 0; i < 5; i++) {
    b.x = a.x + 16;
    b.face = -1;
    b.vx = 0;
    press(s, a);
  }
  assert.equal(b.hp, HP);
  assert.equal(b.shield, 0);
  b.x = a.x + 16;
  press(s, a);
  assert.ok(b.hp < HP);
  b.hp = HP;
  b.shield = 5;
  b.face = 1;
  b.x = a.x + 16;
  b.y = a.y;
  b.stun = 0;
  press(s, a);
  assert.ok(b.hp < HP);
  assert.equal(b.shield, 5);
});
test('limited weapons: bow 10, jawbone, trumpet and staff 3', () => {
  for (const [w, n] of [
    ['bow', 10],
    ['jawbone', 3],
    ['trumpet', 3],
    ['staff', 3],
  ]) {
    const [s, a, b] = duel();
    b.x = 520;
    give(s, a, w);
    for (let i = 0; i < n; i++) {
      assert.equal(a.weapon?.type, w, `${w} use ${i}`);
      press(s, a, 45);
    }
    assert.equal(a.weapon, null, w);
  }
});
test('the ark kills whoever grabs it, even with a shield', () => {
  const [s, a] = duel();
  a.shield = 5;
  give(s, a, 'ark');
  assert.equal(a.stocks, 2);
  assert.equal(a.st, 'dead');
});
test('chariot drives itself for 5 seconds then dies', () => {
  const [s, a, b] = duel();
  b.x = 540;
  a.x = 120;
  give(s, a, 'chariot');
  run(s, 20);
  assert.ok(a.vx > 3);
  let n = 21;
  while (a.chariot && n < 400) {
    s.step({ [a.pid]: I({ x: a.x > 400 ? -1 : a.x < 200 ? 1 : 0, a: s._a }) });
    n++;
  }
  assert.ok(n >= 299 && n <= 302, n);
});
test('ark shows up at most twice', () => {
  for (let k = 0; k < 6; k++) {
    const s = mk(2, 'temple', { items: true, seed: k });
    let c = 0;
    for (let i = 0; i < 12000; i++) {
      s.step({});
      c += s.drain().filter((e) => e.t === 'spawn' && e.type === 'ark').length;
    }
    assert.ok(c >= 1 && c <= 2, c);
  }
});
test('earthquake drops floor, then it comes back', () => {
  const s = mk(2, 'golgotha');
  s.f[0].x = 90;
  s.f[1].x = 550;
  s.startHazard('quake');
  run(s, 170);
  assert.ok(s.floor.some((q) => q.gone));
  run(s, 610);
  assert.ok(s.floor.every((q) => !q.gone && q.dy === 0));
});
test('stampede flattens you on the ground, not in the rafters', () => {
  const s = mk(2, 'manger');
  run(s, 70);
  const [a, b] = s.f;
  a.x = 320;
  b.x = 320;
  b.y = 182;
  s.startHazard('stampede');
  run(s, 330);
  assert.ok(a.hp <= 40 || a.stocks < 3, a.hp);
  assert.equal(b.hp, HP);
  assert.equal(b.stocks, 3);
});
test('a double jump clears the stampede', () => {
  let ok = 0;
  for (let k = 0; k < 10; k++) {
    const s = mk(2, 'manger', { seed: k + 20 });
    s.props.length = 0;
    run(s, 70);
    const a = s.f[0];
    a.x = 320;
    s.f[1].x = 320;
    s.f[1].y = 182;
    s.startHazard('stampede');
    let j = 0;
    for (let i = 0; i < 400; i++) {
      const near = s.beasts.some((q) => (a.x - q.x) * q.d > 0 && Math.abs(q.x - a.x) < 62);
      if (near && j === 0) j = 1;
      if (j === 1 && a.vy > 0.5 && !a.ground) j = 2;
      s.step({ [a.pid]: I({ j }) });
    }
    if (a.hp === HP && a.stocks === 3) ok++;
  }
  assert.ok(ok >= 8, `${ok}/10`);
});
test('tables fly when flipped and return', () => {
  const s = mk(2, 'temple');
  s.f.forEach((f) => {
    f.x = 320;
    f.y = 178;
  });
  s.startHazard('tables');
  run(s, 330);
  assert.equal(s.props.filter((p) => p.type === 'table' && !p.fly).length, 0);
  run(s, 800);
  assert.equal(s.props.filter((p) => p.type === 'table').length, 3);
});
test('a dropped player vanishes and the match can still end', () => {
  const s = mk(2);
  s.remove(s.f[1].pid);
  assert.ok(s.over);
  assert.equal(s.winner, s.f[0]);
});
for (const m of MAPS)
  test(`12 bots finish a match on ${m.id}`, () => {
    const secs = [];
    for (let k = 0; k < 3; k++) {
      const s = mk(12, m.id, { items: true, hazards: true, seed: 50 + k });
      const R = rng(k);
      const bots = s.f.map((f) => [f.pid, createBot(f.pid, R)]);
      let i = 0;
      const how = {};
      for (; i < 60 * 60 * 12 && !s.over; i++) {
        const inp = {};
        for (const [p, b] of bots) inp[p] = { ...b(s) };
        s.step(inp);
        for (const e of s.drain()) if (e.t === 'ko') how[e.how] = (how[e.how] || 0) + 1;
        for (const f of s.f) assert.ok(Number.isFinite(f.x + f.y + f.vx + f.vy + f.hp));
      }
      assert.ok(s.over, 'never ended');
      assert.equal(s.f.filter((f) => f.stocks > 0).length, 1);
      secs.push([Math.round(i / 60), JSON.stringify(how)]);
    }
    console.log(m.id, secs.join(' | '));
  });
