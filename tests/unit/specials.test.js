import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../../src/core/sim.js';
import { SPECIALS, FULL, ALIVE, FLOOD } from '../../src/core/specials.js';
import { createBot } from '../../src/core/bot.js';
import { existsSync } from 'node:fs';
import { IDS, MAPS } from '../../src/core/roster.js';
const mk = (ids, o = {}) =>
  createSim({ map: 'temple', seed: 5, items: false, hazards: false, players: ids.map((id) => ({ pid: id, id })), ...o });
const N = { x: 0, d: 0, j: 0, a: 0, s: 0 };
// one caster in the middle, one victim beside them; returns the damage done
function cast(id, gap, o = {}) {
  const other = id === 'peter' ? 'john' : 'peter',
    s = mk([id, other], o);
  s.props.length = 0;
  const [f, v] = s.f;
  s.step({});
  Object.assign(f, { x: 280, sp: 1, face: 1, inv: 0 });
  Object.assign(v, { x: 280 + gap, inv: 0, face: -1 });
  s.step({ [id]: { ...N, s: 1 } });
  assert.equal(f.act, 'special', id);
  assert.equal(f.sp, 0);
  let dealt = 0;
  for (let i = 0; i < 520; i++) {
    s.step({ [id]: { ...N, s: 1 } });
    dealt = f.dealt;
    for (const q of s.f) assert.ok(Number.isFinite(q.x + q.y + q.hp + q.vx + q.vy), id);
    if (f.st === 'play' && !f.last) assert.ok(f.x > 40 && f.x < 600, id + ' stays on the stage'); // unless a Philistine knocks them off it
  }
  assert.deepEqual(
    s.fx.map((e) => [e.k, e.t, e.x | 0, e.y | 0]),
    [],
    id + ' cleans up',
  );
  assert.notEqual(f.act, 'special');
  return { dealt, s, f, v };
}
test('every disciple has a special of their own, and each one hurts someone nearby', () => {
  assert.deepEqual(Object.keys(SPECIALS).sort(), [...IDS].sort());
  assert.equal(new Set(Object.values(SPECIALS).map((q) => q.name)).size, 12);
  for (const id of IDS) assert.ok(cast(id, 60).dealt >= 11, `${id} ${cast(id, 60).dealt}`);
});
test('the bar fills from staying alive and from damage, and halves when you die', () => {
  const s = mk(['peter', 'john']);
  for (let i = 0; i < 600; i++) s.step({});
  assert.ok(Math.abs(s.f[0].sp - 600 / ALIVE) < 0.02);
  s.charge(s.f[0], 30 / FULL);
  assert.ok(Math.abs(s.f[0].sp - 600 / ALIVE - 30 / FULL) < 0.02);
  s.charge(s.f[0], 5);
  assert.equal(s.f[0].sp, 1);
  assert.equal(s.drain().filter((e) => e.t === 'charged').length, 1);
  s.f[0].y = 500;
  s.step({});
  assert.ok(Math.abs(s.f[0].sp - 0.5) < 0.01);
});
test('SPECIAL does nothing until the bar is full, and a press while knocked about still counts a moment later', () => {
  const s = mk(['peter', 'john']);
  s.step({ peter: N });
  s.step({ peter: { ...N, s: 1 } });
  assert.notEqual(s.f[0].act, 'special');
  for (let i = 0; i < 40; i++) s.step({ peter: { ...N, s: 1 } });
  s.f[0].sp = 1;
  for (let i = 0; i < 40; i++) s.step({ peter: { ...N, s: 1 } });
  assert.notEqual(s.f[0].act, 'special', 'an old press is not saved up');
  s.f[0].stun = 10;
  s.step({ peter: { ...N, s: 2 } });
  assert.notEqual(s.f[0].act, 'special');
  for (let i = 0; i < 14; i++) s.step({ peter: { ...N, s: 2 } });
  assert.equal(s.f[0].act, 'special');
});
test('the caster cannot be hurt mid-move, and hits from a special do not refill the bar', () => {
  const { f } = cast('bart', 50);
  assert.ok(f.sp < 0.25, String(f.sp));
  const s = mk(['peter', 'john']);
  s.step({});
  s.f[0].sp = 1;
  s.step({ peter: { ...N, s: 1 } });
  assert.ok(s.f[0].inv >= SPECIALS.peter.dur);
});
test('used in mid-air off the edge, a special never drops the caster', () => {
  for (const id of IDS) {
    const s = mk([id, id === 'peter' ? 'john' : 'peter']);
    s.step({});
    const f = s.f[0];
    Object.assign(f, { x: 40, y: 250, vy: 3, ground: false, sp: 1, inv: 0 });
    s.step({ [id]: { ...N, s: 1 } });
    for (let i = 0; i < 26 + 36; i++) s.step({ [id]: { ...N, s: 1 } });
    assert.equal(f.stocks, 3, id);
    assert.ok(f.y < 300, id);
  }
});
test('in team mode specials spare teammates and hurt Goliath', () => {
  for (const id of IDS) {
    const { dealt, v } = cast(id, 40, { team: true });
    assert.ok(!v.last || v.last.pid.startsWith('foe'), id); // only a Philistine can have touched them
    assert.ok(dealt >= 0);
  }
  for (const id of IDS) {
    const s = mk([id], { team: true });
    for (let i = 0; i < 9000 && s.boss?.st !== 'walk'; i++) {
      for (const f of s.f) if (f.foe) Object.assign(f, { st: 'out', stocks: 0 });
      s.f.forEach((f) => !f.foe && Object.assign(f, { inv: 99, x: 320, y: Math.min(f.y, 290) }));
      s.step({ [id]: N });
    }
    const f = s.f[0];
    Object.assign(f, { x: s.boss.x - 60, face: 1, sp: 1, inv: 0, act: 'idle', dur: 0, stun: 0 });
    f.hp = 1e6;
    f.max = 1e6;
    const was = s.boss.hp;
    for (let i = 0; i < 420; i++) s.step({ [id]: { ...N, s: 1 } });
    assert.ok(was - s.boss.hp >= 12, `${id} ${was - s.boss.hp}`);
  }
});
test('CPUs use their specials, and full matches end cleanly on every map', () => {
  let used = 0;
  for (const { id: map } of MAPS) {
    let q = 7;
    const R = () => (q = (q * 16807) % 2147483647) / 2147483647;
    const s = createSim({ map, seed: 2, players: IDS.map((id) => ({ pid: id, id })) }),
      B = IDS.map((id) => [id, createBot(id, R)]);
    let i = 0;
    for (; i < 60 * 400 && !s.over; i++) {
      s.step(Object.fromEntries(B.map(([p, b]) => [p, { ...b(s) }])));
      used += s.drain().filter((e) => e.t === 'cast').length;
    }
    assert.ok(s.over, map);
    s.calm();
    assert.equal(s.fx.length, 0);
  }
  assert.ok(used > 20, String(used));
});

test('the announcer has a line for every special', () => {
  for (const id of IDS) assert.ok(existsSync(new URL(`../../web/audio/v_sp_${id}.mp3`, import.meta.url)), id);
});

test("Peter's flood: he walks on top, everyone else is under it, full health survives and hurt people drown", () => {
  for (const { id: map } of MAPS) {
    const s = mk(['peter', 'john', 'andrew', 'james'], { map });
    s.step({});
    const [p, full, hurt, fresh] = s.f;
    s.f.forEach((f, i) => Object.assign(f, { x: [320, 150, 480, 230][i], inv: 0 }));
    hurt.hp = 20;
    hurt.stocks = 1;
    fresh.inv = 1e9;
    p.sp = 1;
    let on = 0,
      x0 = 0;
    const far = FLOOD.rise + FLOOD.hold + FLOOD.drain + 60;
    for (let i = 0; i < far + 30; i++) {
      // Peter walks right while john keeps trying to swim up to him
      s.step({ peter: { ...N, s: 1, x: on > 20 && on < 60 ? 1 : 0 }, john: { ...N, j: i >> 3 } });
      const e = s.fx.find((q) => q.k === 'flood');
      if (!e) continue;
      if (e.t > FLOOD.rise + 5 && e.t < FLOOD.rise + FLOOD.hold) {
        if (!on) x0 = p.x;
        on++;
        assert.ok(Math.abs(p.y - e.y) < 1.5 && p.ground, `${map} on the surface`);
        assert.ok(['idle', 'run'].includes(p.act), p.act);
        assert.ok(full.y > e.y + 20, `${map} john never gets on top`);
      }
    }
    assert.ok(on > 150 && p.x > x0 + 50, `${map} he walked`);
    assert.equal(p.hp, 100);
    assert.equal(p.stocks, 3);
    assert.equal(p.water, null);
    assert.ok(full.stocks === 3 && full.hp > 55 && full.hp < 95, `${map} ${full.hp}`);
    assert.equal(hurt.st, 'out');
    assert.equal(p.kos, 1);
    assert.equal(fresh.hp, 100, 'just back from heaven');
  }
});
test('the water goes away if Peter does, and leaves him on solid ground if he wandered off the side', () => {
  const s = mk(['peter', 'john', 'andrew']);
  s.step({});
  s.f[0].sp = 1;
  for (let i = 0; i < 160; i++) s.step({ peter: { ...N, s: 1 } });
  s.remove('peter');
  for (let i = 0; i < FLOOD.drain + 2; i++) s.step({});
  assert.equal(s.fx.length, 0);
  for (const x of [-1, 1]) {
    const q = mk(['peter', 'john']);
    q.step({});
    q.f[0].sp = 1;
    q.f[1].inv = 1e9;
    for (let i = 0; i < 420; i++) q.step({ peter: { ...N, s: 1, x: i < 290 ? x : 0 } });
    assert.equal(q.f[0].stocks, 3);
    assert.ok(q.f[0].ground && q.f[0].y <= 294);
  }
});
