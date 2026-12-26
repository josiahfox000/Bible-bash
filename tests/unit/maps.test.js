import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createSim, PROPS, HP } from '../../src/core/sim.js';
import { STAGES } from '../../src/core/stages.js';
import { HAZARDS, STRIKES, VENTS, seaEdge } from '../../src/core/hazards.js';
import { IDS, MAPS } from '../../src/core/roster.js';
const mk = (map, seed = 5, n = 2) =>
  createSim({ map, seed, items: false, hazards: false, players: IDS.slice(0, n).map((id) => ({ pid: id, id })) });
const run = (s, n, inp = {}) => {
  for (let i = 0; i < n; i++) s.step(inp);
};
const at = (f, x, y) => Object.assign(f, { x, y, vx: 0, vy: 0, inv: 0 });
const NEW = ['redsea', 'babel', 'whale', 'den', 'furnace'];
const clean = (s) => !s.hz.kind && !s.sea && !s.water && !s.mixed && !s.lions.length && !s.rumble;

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
