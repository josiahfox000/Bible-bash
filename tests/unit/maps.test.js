import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createSim, PROPS, HP, FRUIT } from '../../src/core/sim.js';
import { STAGES } from '../../src/core/stages.js';
import { HAZARDS, STRIKES, VENTS, DEVOUR, seaEdge } from '../../src/core/hazards.js';
import { IDS, MAPS } from '../../src/core/roster.js';
const mk = (map, seed = 5, n = 2) =>
  createSim({ map, seed, items: false, hazards: false, players: IDS.slice(0, n).map((id) => ({ pid: id, id })) });
const run = (s, n, inp = {}) => {
  for (let i = 0; i < n; i++) s.step(inp);
};
const at = (f, x, y) => Object.assign(f, { x, y, vx: 0, vy: 0, inv: 0 });
const NEW = ['redsea', 'babel', 'whale', 'den', 'furnace', 'tomb', 'eden', 'dagon', 'leviathan'];
const clean = (s) =>
  !s.hz.kind &&
  !s.sea &&
  !s.water &&
  !s.mixed &&
  !s.lions.length &&
  !s.rumble &&
  !s.stone &&
  !s.snake &&
  !s.falls.length &&
  !s.ship?.half;

test('every map has a layout, hazards, an announcer line and reachable platforms', () => {
  const src = readFileSync(new URL('../../src/tv/audio.js', import.meta.url), 'utf8');
  for (const { id } of MAPS) {
    const S = STAGES[id];
    assert.ok(S && HAZARDS[id].length, id);
    assert.ok(existsSync(new URL(`../../web/audio/v_${id}.mp3`, import.meta.url)), id);
    assert.ok(src.includes(id));
    for (const p of S.props) assert.ok(PROPS[p[0]], p[0]);
    // one double jump (119 px) from something lower gets you onto every platform
    for (const p of S.plats)
      assert.ok(
        [...S.floor, ...S.plats].some((q) => q.y > p.y && q.y - p.y < 110),
        `${id} ${p.y}`,
      );
  }
});
test('each new hazard starts, ends and leaves nothing behind', () => {
  for (const m of NEW) {
    const s = mk(m);
    s.startHazard(HAZARDS[m][0]);
    run(s, STRIKES[HAZARDS[m][0]] + 30);
    assert.ok(s.hz.kind, m);
    for (let i = 0; i < 1300 && s.hz.kind; i++) s.step({});
    assert.ok(clean(s), m);
  }
});
test('a match that ends mid-hazard calls off the warning, and calm() clears the stage', () => {
  for (const m of NEW)
    for (const t of [40, STRIKES[HAZARDS[m][0]] + 60]) {
      const s = mk(m);
      s.startHazard(HAZARDS[m][0]);
      run(s, t);
      s.remove(s.f[1].pid);
      const hp = s.winner.hp;
      run(s, 5);
      assert.equal(s.mixed, false);
      if (t === 40) assert.ok(!s.hz.kind, m);
      run(s, 60);
      s.calm();
      assert.ok(clean(s), m);
      assert.equal(s.winner.hp, hp);
    }
});
test('babel: left is right, then back to normal', () => {
  const s = mk('babel');
  run(s, 70);
  const f = s.f[0];
  const go = (n) => {
    at(f, 320, 294);
    run(s, n, { [f.pid]: { x: 1, d: 0, j: 0, a: 0 } });
    return f.x - 320;
  };
  assert.ok(go(10) > 5);
  s.startHazard('babble');
  run(s, 110);
  assert.ok(go(10) < -5);
  run(s, 400);
  assert.ok(go(10) > 5);
});
test('red sea: the water pushes you back to the middle, and the middle is safe', () => {
  const s = mk('redsea');
  run(s, 70);
  s.props.length = 0;
  at(s.f[0], 100, 294);
  at(s.f[1], 320, 294);
  s.startHazard('walls');
  run(s, 460);
  assert.equal(s.f[1].hp, HP);
  assert.ok(s.f[0].hp < HP && s.f[0].stocks === 3);
  assert.ok(s.f[0].x > seaEdge(1) - 40, s.f[0].x);
});
test('whale: the platforms stay dry, the tongue does not, and the burp launches everyone', () => {
  const s = mk('whale');
  run(s, 70);
  at(s.f[0], 200, 294);
  at(s.f[1], 480, 240);
  s.startHazard('gulp');
  run(s, 325);
  assert.ok(s.f[0].hp < HP);
  assert.equal(s.f[1].hp, HP);
  run(s, 12);
  assert.ok(s.f[1].y < 200, s.f[1].y);
});
test('lions hurt, can be punched away, and never fall off', () => {
  const s = mk('den');
  run(s, 70);
  const [a, b] = s.f;
  at(a, 200, 294);
  b.inv = 1e9;
  s.startHazard('lions');
  let bopped = 0,
    n = 0;
  for (let i = 0; i < 900; i++) {
    s.step({ [a.pid]: { x: 0, d: 0, j: 0, a: i > 300 && i % 16 === 0 ? ++n : n } });
    bopped += s.drain().filter((e) => e.t === 'bop').length;
    for (const L of s.lions) assert.ok(L.x > 58 && L.x < 582 && L.y <= 294);
  }
  assert.ok(a.hp < HP || a.stocks < 3);
  assert.ok(bopped > 0);
});
test('furnace: there is always somewhere safe to stand, and it glows first', () => {
  for (let k = 0; k < 20; k++) {
    const s = mk('furnace', k);
    s.startHazard('flames');
    let glow = 0;
    for (let i = 0; i < 560; i++) {
      s.step({});
      if (s.hz.vents?.length && !s.hz.fire) glow++;
      if (s.hz.fire) assert.ok(glow >= 55 && s.hz.vents.length < VENTS - 1);
      else if (!s.hz.vents?.length) glow = 0;
    }
  }
});

const N0 = { x: 0, d: 0, j: 0, a: 0 };
test('tomb: the stone flattens you on the floor, a jump clears it, and up high is safe', () => {
  for (let seed = 0; seed < 6; seed++) {
    const s = mk('tomb', seed, 3);
    run(s, 70);
    const [a, b, up] = s.f;
    at(a, 300, 294);
    at(b, 380, 294);
    at(up, 320, 182);
    s.startHazard('stone');
    let j = 0,
      seen = 0;
    for (let i = 0; i < 700 && s.hz.kind; i++) {
      const K = s.stone;
      if (K?.down) seen++;
      if (K?.down && b.ground && (b.x - K.x) * K.d > 0 && Math.abs(b.x - K.x) < 56) j = 1;
      s.step({ [b.pid]: { ...N0, j } });
    }
    assert.ok(seen > 100);
    assert.equal(a.hp, HP - 24);
    assert.equal(b.hp, HP, 'one plain jump is enough');
    assert.equal(up.hp, HP);
  }
});
test('eden: ripe fruit gives health back, never past full, never to a full player, and always within reach', () => {
  const s = createSim({ map: 'eden', seed: 3, hazards: false, players: IDS.slice(0, 2).map((id) => ({ pid: id, id })) });
  s.f[0].hp = 40;
  s.f[1].inv = 1e9;
  let got = 0;
  for (let i = 0; i < 4000; i++) {
    const q = s.fruit.find((r) => r.t >= FRUIT.grow);
    if (q) at(s.f[0], q.x, q.y + 30);
    const was = s.f[0].hp;
    s.step({});
    const n = s.drain().filter((e) => e.t === 'fruit').length;
    if (n) {
      got += n;
      assert.equal(s.f[0].hp, Math.min(HP, was + FRUIT.heal));
    }
  }
  assert.equal(got, 4, 'stops eating at full health');
  assert.equal(s.f[0].hp, HP);
  assert.ok(s.fruit.length >= 2);
  const E = STAGES.eden;
  for (const [x, y] of E.fruit)
    assert.ok(
      [...E.floor, ...E.plats].some((p) => x > p.x && x < p.x + p.w && p.y > y && p.y - y < 54 + 50),
      `${x},${y}`,
    );
});
test('eden: the serpent marks a height first, bites there, and misses everyone else', () => {
  let bit = 0;
  for (let seed = 0; seed < 12; seed++) {
    const s = mk('eden', seed, 3);
    run(s, 70);
    const spots = [
      [260, 294],
      [120, 236],
      [320, 186],
    ];
    s.f.forEach((f, i) => at(f, ...spots[i]));
    s.startHazard('serpent');
    run(s, 30 + 58);
    assert.ok(
      s.f.every((f) => f.hp === HP),
      'warning only',
    );
    const y = s.snake.y;
    run(s, 24);
    s.f.forEach((f, i) => assert.equal(f.hp < HP, spots[i][1] === y, `${seed} ${y}`));
    bit++;
  }
  assert.equal(bit, 12);
});
test('dagon: the roof is marked before it falls, and a platform overhead shields you', () => {
  let hurt = 0;
  for (let seed = 0; seed < 8; seed++) {
    const s = mk('dagon', seed);
    run(s, 70);
    s.props.length = 0;
    const [a, b] = s.f;
    at(a, 320, 294);
    at(b, 138, 294);
    s.startHazard('roof');
    for (let i = 0; i < 700 && s.hz.kind; i++) {
      for (const q of s.falls) if (q.t < 48) assert.equal(q.y, 20);
      if (b.hp === HP) at(b, 138, 294);
      s.step({});
    }
    assert.ok(!s.hz.kind);
    assert.equal(b.hp, HP, 'under the platform');
    if (a.hp < HP) hurt++;
  }
  assert.ok(hurt >= 6, 'standing in the open gets you hit: ' + hurt);
});

test('leviathan: eats the marked half and everyone on it, the rest goes down, and the new ship saves whoever jumps', () => {
  for (let seed = 0; seed < 12; seed++) {
    const s = mk('leviathan', seed, 4);
    run(s, 70);
    s.startHazard('devour');
    const d = s.hz.dir;
    const [eaten, jumper, stays, fresh] = s.f;
    const put = () => {
      at(eaten, 320 + d * 150, 294);
      at(jumper, 320 - d * 60, 294);
      at(stays, 320 - d * 170, 294);
      at(fresh, 320 + d * 90, 294);
    };
    put();
    run(s, DEVOUR.snap - 1);
    assert.ok(
      s.f.every((f) => f.hp === HP && f.stocks === 3),
      'nothing before the bite',
    );
    put();
    fresh.inv = 1e9;
    run(s, 1);
    assert.equal(eaten.stocks, 2);
    assert.equal(eaten.how, 'eaten');
    assert.equal(fresh.stocks, 3, 'not somebody who only just came back');
    assert.equal(jumper.stocks + stays.stocks, 6);
    let j = 0,
      low = 0;
    while (s.hz.kind) {
      const go = s.hz.t > DEVOUR.here;
      const on = go && (jumper.x - 320) * d > 90;
      if (go && !on && jumper.ground && s.hz.t % 4 === 0) j++;
      if (go && !on && !jumper.ground && jumper.vy > 0 && jumper.jumps < 2 && s.hz.t % 4 === 0) j++;
      // hold on against the slide until the ship is there
      const back = (320 - d * 70 - jumper.x) * d < 0 ? -d : 0;
      s.step({
        [jumper.pid]: { ...N0, x: on ? 0 : go ? d : back, j },
        [stays.pid]: { ...N0, x: Math.abs(stays.x - (320 - d * 170)) > 6 ? Math.sign(320 - d * 170 - stays.x) : 0 },
      });
      if (stays.st === 'play') low = Math.max(low, stays.y);
    }
    assert.equal(jumper.stocks, 3, `seed ${seed}: the jump can be made`);
    assert.ok(jumper.ground && jumper.y === 294, `${jumper.x} ${jumper.y}`);
    assert.equal(stays.stocks, 2, 'going down with the ship');
    assert.ok(low > 330);
    assert.deepEqual(
      s.floor.map((q) => [q.x, q.y]),
      STAGES.leviathan.floor.map((q) => [q.x, q.y]),
    );
    assert.equal(s.ship.k, 1);
    // and again on the new one
    s.startHazard('devour');
    run(s, DEVOUR.end + 1);
    assert.equal(s.ship.k, 0);
  }
});
