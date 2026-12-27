// Thaddaeus's whirlwind and Simon's charge: fair, honest about what they touch, and at home on every map.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../../src/core/sim.js';
import { WHIRL, ZEAL, whirlW } from '../../src/core/specials.js';
const N = { x: 0, d: 0, j: 0, a: 0, s: 0 };
function start(id, x, vx, o = {}) {
  const s = createSim({
    map: 'temple',
    seed: 5,
    items: false,
    hazards: false,
    players: [id, 'peter'].map((q) => ({ pid: q, id: q })),
    ...o,
  });
  s.props.length = 0;
  s.step({});
  const [f, v] = s.f;
  Object.assign(f, { x, sp: 1, face: 1, inv: 0 });
  Object.assign(v, { x: vx, inv: 0 });
  return { s, f, v };
}
// plays the whole move out; plan(f, v) is what the other player presses
function play({ s, f, v }, plan = () => ({}), steer = {}) {
  let busy = 0;
  for (let i = 0; i < 260; i++) {
    s.step({ [f.pid]: { ...N, s: 1, ...steer }, [v.pid]: { ...N, ...plan(f, v) } });
    if (f.act === 'special') busy++;
    else if (busy) break;
  }
  return { busy, took: f.dealt };
}
test('Simon can be hurt again as soon as his charge is over', () => {
  const g = start('simon', 320, 200);
  play(g);
  assert.ok(g.f.inv <= 12, String(g.f.inv));
});
test('Simon always gets two passes, even when he starts against the edge facing out', () => {
  const g = start('simon', 560, 300);
  play(g);
  assert.equal(g.f.pass, 2);
  assert.equal(g.f.dealt, ZEAL.first * 2);
});
test('Simon goes for the level somebody is on, burns nobody he has not run past, and can be jumped', () => {
  const up = start('simon', 120, 320);
  Object.assign(up.v, { y: 178 });
  assert.ok(play(up).took >= ZEAL.first);
  // standing behind him: the first pass leaves them alone
  const g = start('simon', 300, 265);
  for (let i = 0; i < 90 && !g.f.pass; i++) g.s.step({ simon: { ...N, s: 1 } });
  assert.equal(g.f.pass, 1);
  assert.equal(g.v.hp, 100);
  let j = 0,
    was = false;
  const hop = (f, v) => {
    const d = (v.x - f.x) * f.face,
      near = f.act === 'special' && f.t > 17 && d > 0 && d < 135;
    if (near && !was) j++;
    was = near;
    return { j };
  };
  assert.equal(play(start('simon', 200, 400), hop).took, 0);
});
test('the whirlwind hits the shape that is drawn: narrow at his feet, wide at the top', () => {
  const at = (dx, up) => {
    const g = start('thad', 320, 320 + dx);
    for (let i = 0; i < 90 && g.f.dealt === 0; i++) {
      if (g.f.act === 'special' && g.f.t > WHIRL.from) break;
      Object.assign(g.v, { x: 320 + dx, y: 294 - up, vx: 0, vy: 0 });
      g.s.step({ thad: { ...N, s: 1 } });
    }
    return g.f.dealt;
  };
  assert.equal(at(whirlW(0.8) + 2, 60), WHIRL.dmg);
  assert.equal(at(whirlW(0.8) + 2, 0), 0);
  assert.equal(at(0, WHIRL.h + 4), 0);
});
test('you can run out of the pull, and standing in the whirlwind never costs half your health', () => {
  // full speed away from him while he holds his ground, from right beside him
  const g = start('thad', 200, 235);
  play(g, (f, v) => ({ x: v.x < 540 ? 1 : 0 }));
  assert.equal(g.v.hp, 100);
  const still = play(start('thad', 300, 330));
  assert.ok(still.took >= 30 && still.took <= 46, String(still.took));
});
test('on a ship being eaten, neither of them is carried out to sea or stuck against the other deck', () => {
  for (const id of ['simon', 'thad'])
    for (let at = 190; at < 780; at += 30) {
      const { s, f, v } = start(id, 320, 320, { map: 'leviathan', hazards: true, seed: 5 + at });
      s.hz.next = 61;
      v.inv = 1e9;
      f.sp = 0;
      let cast = false,
        busy = 0;
      for (let i = 0; i < 1500; i++) {
        const h = s.hz;
        if (!cast) {
          Object.assign(f, { x: 320 - (h.dir || 1) * 100, inv: 99, y: Math.min(f.y, 290) });
          if (h.kind === 'devour' && h.t >= at) {
            cast = true;
            const q = s.floor.filter((p) => p.y < 340 && p.x < 600 && p.x + p.w > 40)[0];
            Object.assign(f, {
              x: Math.max(q.x + 10, 40),
              y: q.y,
              vx: 0,
              vy: 0,
              ground: true,
              sp: 1,
              stun: 0,
              act: 'idle',
              dur: 0,
            });
          }
        }
        const stocks = f.stocks;
        s.step({ [id]: { ...N, s: cast ? 1 : 0, x: cast && id === 'thad' ? h.dir : 0 } });
        if (!cast) continue;
        if (f.act === 'special') {
          busy++;
          assert.ok(f.x > 0 && f.x < 640, `${id} ${at} x ${f.x}`);
        } else if (busy) break;
        assert.equal(f.stocks, stocks, `${id} ${at}`);
      }
      assert.ok(busy > 20 && busy < 200, `${id} ${at} busy ${busy}`);
    }
});
test('the Red Sea turns Simon round at the water', () => {
  const { s, f } = start('simon', 320, 330, { map: 'redsea' });
  s.sea = 1;
  let lo = 640,
    hi = 0;
  for (let i = 0; i < 200; i++) {
    s.step({ simon: { ...N, s: 1 } });
    lo = Math.min(lo, f.x);
    hi = Math.max(hi, f.x);
  }
  assert.ok(lo > 190 && hi < 450, `${lo} ${hi}`);
});
