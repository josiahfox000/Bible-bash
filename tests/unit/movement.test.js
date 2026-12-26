// Movement and physics: random-input fuzzing plus the specific edge cases it turned up.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSim, rng, PROPS } from '../../src/core/sim.js';
import { IDS, MAPS } from '../../src/core/roster.js';
import { HAZARDS } from '../../src/core/hazards.js';
const I = (o = {}) => ({ x: 0, d: 0, j: 0, a: 0, ...o });

// Three styles of random player: masher, runner, and edge-hugger who keeps diving off and coming back.
function monkey(R, style) {
  const s = I();
  let hold = 0;
  return (f, sim) => {
    if (--hold <= 0) {
      hold = 2 + Math.floor(R() * (style === 1 ? 50 : 18));
      s.x = [-1, -0.5, 0, 0.5, 1][Math.floor(R() * 5)];
      s.d = R() < 0.2 ? 1 : 0;
    }
    if (style === 2) {
      const l = sim.floor[0].x,
        r = sim.floor.at(-1).x + sim.floor.at(-1).w;
      const off = f.x < l || f.x > r;
      s.x = off || f.y > 300 ? (f.x < 320 ? 1 : -1) : f.x < 320 ? -1 : 1;
    }
    if (R() < 0.06) s.j++;
    if (R() < 0.08) s.a++;
    return { ...s };
  };
}
function fuzz(map, seed, steps, bad) {
  const R = rng(seed * 7 + 1);
  const n = 2 + (seed % 11);
  const sim = createSim({ map, seed, players: IDS.slice(0, n).map((id) => ({ pid: id, id })) });
  const M = sim.f.map((_, i) => monkey(R, i % 3));
  const air = sim.f.map(() => 0);
  const say = (w, f) =>
    bad(
      `${map} seed ${seed} step ${sim.clock} ${w} ${f ? JSON.stringify({ x: f.x, y: f.y, vx: f.vx, vy: f.vy, st: f.st, stun: f.stun, t: f.type }) : ''}`,
    );
  for (let i = 0; i < steps && !sim.over; i++) {
    for (const f of sim.f) if (f.st !== 'out') f.stocks = 3; // keep everyone in, so every run is a long one
    if (i % 2000 === 0 && !(sim.ship && sim.hz.kind)) sim.startHazard(HAZARDS[map][(i / 2000) % HAZARDS[map].length]);
    const pre = sim.f.map((f) => ({ ...f }));
    const pp = new Map(sim.props.map((p) => [p, { ...p }]));
    const floor = sim.floor.filter((s) => !s.gone);
    const inp = {};
    sim.f.forEach((f, k) => (inp[f.pid] = M[k](f, sim)));
    const clock = sim.clock;
    sim.step(inp);
    const ev = sim.drain();
    if (sim.clock === clock) continue; // hit-freeze
    // Leviathan's ships move: a deck carries you a little before you jump, and a hull can shoulder a swimmer aside
    const afloat = sim.ship ? 5 : 0;
    const slab = sim.hz.kind === 'quake' && sim.hz.t >= 740;
    sim.f.forEach((f, k) => {
      const b = pre[k];
      if (![f.x, f.y, f.vx, f.vy, f.hp].every(Number.isFinite)) say('NaN', f);
      if (b.st !== f.st) return void (air[k] = 0);
      if (f.st === 'dead' && f.t > 310) say('stuck dead', f);
      if (f.st === 'descend' && f.t > 121) say('stuck descending', f);
      if (f.st !== 'play') return;
      if (f.stun > 60 || f.dur > 60) say('stuck in a state', f);
      if (f.x < -46 || f.x > 686 || f.y > 406 || f.y < -260) say('out of world', f);
      const bite = ev.some((e) => e.t === 'chomp'); // half the floor just went, and he spits some people back out
      const lifted = (sim.hz.kind === null && ev.some((e) => e.t === 'slab')) || ev.some((e) => e.t === 'burp') || bite;
      if (f.stun <= b.stun && Math.abs(f.x - b.x) > Math.max(Math.abs(b.vx), Math.abs(f.vx)) + 3 + afloat)
        say(`teleport x from ${b.x}`, f);
      if (Math.abs(f.y - b.y) > (slab ? 26 : 10.5) && !lifted) say(`teleport y from ${b.y}`, f);
      for (const s of floor)
        if (f.x > s.x + 7 && f.x < s.x + s.w - 7 && !s.gone) {
          if (!bite && b.y <= s.y && f.y > s.y && b.x > s.x && b.x < s.x + s.w) say('fell through floor', f);
          if (f.y > s.y + 8.01) say('inside the stone', f);
        }
      const on =
        [...floor, ...sim.floor.filter((s) => !s.gone), ...sim.plats].some(
          (s) => f.y === s.y && f.x > s.x - 9 && f.x < s.x + s.w + 9,
        ) ||
        [...pp.values()].some(
          (p) => PROPS[p.type].stand && Math.abs(f.y - p.y + PROPS[p.type].h) < 0.01 && Math.abs(f.x - p.x) < PROPS[p.type].r + 9,
        );
      if (f.ground && !on) say('standing on nothing', f);
      // jumps: nobody gets a second air jump without touching down or being hit
      if (f.ground || b.ground || f.act === 'hurt' || f.stun || lifted) air[k] = 0;
      else if (
        b.vy > -5 &&
        f.vy < -5 &&
        !lifted &&
        !ev.some((e) => e.t === 'jump' && Math.abs(e.x - b.x) <= afloat) &&
        ++air[k] > 1
      )
        say('extra air jump', f);
    });
    for (const p of sim.props) {
      if (![p.x, p.y, p.vx, p.vy].every(Number.isFinite)) say('prop NaN', p);
      const b = pp.get(p);
      if (!b || (p.type === 'table' && p.fly)) continue;
      for (const s of floor)
        if (!s.gone && p.x > s.x && p.x < s.x + s.w && b.x > s.x && b.x < s.x + s.w && b.y <= s.y && p.y > s.y)
          say('prop fell through floor', p);
    }
  }
}
for (const m of MAPS)
  test(`fuzz: random players never break physics on ${m.id}`, () => {
    const bad = [];
    for (let seed = 1; seed <= +(process.env.SEEDS || 24); seed++) fuzz(m.id, seed, 2400, (b) => bad.push(b));
    assert.equal(bad.length, 0, `${bad.length} problems\n${bad.slice(0, 12).join('\n')}`);
  });

const solo = (map = 'temple') => {
  const s = createSim({ map, seed: 5, items: false, hazards: false, players: IDS.slice(0, 2).map((id) => ({ pid: id, id })) });
  s.props.length = 0;
  const [a, b] = s.f;
  b.x = 540;
  const go = (n, inp = {}) => {
    for (let i = 0; i < n; i++) s.step({ [a.pid]: I(inp) });
  };
  go(70);
  return { s, a, go };
};
test('coming up just short of the edge puts you on the stage, not back over the drop', () => {
  const { s, a, go } = solo();
  const L = s.floor[0];
  Object.assign(a, { x: L.x - 5, y: L.y + 8, vx: 2.5, vy: -1.9, ground: false, jumps: 2 });
  go(25, { x: 1 });
  assert.ok(a.ground && a.y === L.y && a.x > L.x, `${a.x},${a.y}`);
});
test('running off an edge still leaves both jumps for a moment, then only one', () => {
  for (const [wait, want] of [
    [3, 1],
    [12, 2],
  ]) {
    const { s, a, go } = solo();
    a.x = s.floor[0].x + s.floor[0].w - 5;
    let n = 0;
    while (a.ground && n++ < 60) go(1, { x: 1 });
    go(wait, { x: 1 });
    go(1, { x: 1, j: 1 });
    assert.ok(a.vy < -5);
    assert.equal(a.jumps, want);
  }
});
test('dropping through a platform gives no grace jump, and never drops through the main floor', () => {
  const { s, a, go } = solo();
  Object.assign(a, { x: 130, y: 222 });
  go(2);
  assert.ok(a.ground);
  go(3, { d: 1 });
  assert.ok(a.y > 222);
  go(1, { j: 1 });
  assert.equal(a.jumps, 2);
  go(300, { d: 1, j: 1 });
  assert.equal(a.y, s.floor[0].y);
  assert.ok(a.ground);
});
test('a knockback always leaves one jump to recover with, never more', () => {
  const { s, a, go } = solo();
  Object.assign(a, { x: 320, y: 100, ground: false, jumps: 2, act: 'hurt', stun: 5, vy: -2 });
  go(6);
  go(1, { j: 1 });
  assert.ok(a.vy < -5);
  go(20, { j: 1 });
  go(1, { j: 2 });
  assert.ok(a.vy > -5);
  assert.equal(s.f[0].jumps, 2);
});
test('the returning slab lifts a falling player straight up', () => {
  const { s, a, go } = solo('golgotha');
  s.startHazard('quake');
  go(735);
  const q = s.floor.find((f) => f.gone);
  Object.assign(a, { x: q.x + 20, y: 330, vx: 0, vy: 0, ground: false, jumps: 2, stocks: 3, st: 'play' });
  go(90);
  assert.equal(a.st, 'play');
  assert.equal(a.x, q.x + 20);
  assert.equal(a.y, q.y);
});
