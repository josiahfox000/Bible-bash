// Computer player: the CPUs in a match, the title-screen demo and the tests.
import { VENTS, MARK, DEVOUR, seaEdge } from './hazards.js';
// Where a bot should be heading to stay out of the current hazard: {x} to run to, {x, up} to climb to, or null.
function refuge(sim, me) {
  const h = sim.hz,
    F = sim.floor[0],
    b = sim.boss;
  // Goliath is winding up and we are in front of him: get behind him
  if (
    b &&
    !me.foe &&
    (b.st === 'swing' || b.st === 'slam') &&
    b.t < b.wind &&
    (me.x - b.x) * b.d > -10 &&
    Math.abs(me.x - b.x) < 125
  )
    return { x: Math.max(F.x + 20, Math.min(sim.floor.at(-1).x + sim.floor.at(-1).w - 20, b.x - b.d * 70)) };
  if (h.kind === 'walls' && h.t > 50 && h.t < 480) {
    const e = seaEdge(1) + 14;
    if (me.x < e || me.x > 640 - e) return { x: 320 };
  }
  if (h.kind === 'gulp' && h.t > 40 && h.t < 330) {
    const on = sim.plats.find((p) => Math.abs(p.y - me.y) < 3 && me.x > p.x && me.x < p.x + p.w);
    if (on) return { x: Math.max(on.x + 14, Math.min(on.x + on.w - 14, me.x)) }; // dry: stay put
    if (me.y < F.y - 34) return null;
    const P = sim.plats.filter((p) => F.y - p.y < 60);
    const p = P.sort((a, b) => Math.abs(a.x + a.w / 2 - me.x) - Math.abs(b.x + b.w / 2 - me.x))[0];
    if (p) return { x: Math.max(p.x + 14, Math.min(p.x + p.w - 14, me.x)), up: 1 };
  }
  if (h.kind === 'devour' && h.t > 20 && h.t < DEVOUR.snap && (me.x - 320) * h.dir > -24) return { x: 320 - h.dir * 70 };
  if (h.kind === 'stone' && h.t > 40 && !sim.stone?.down) {
    const x = h.dir > 0 ? F.x + 28 : F.x + F.w - 28;
    if (Math.abs(me.x - x) < 60) return { x: 320 };
  }
  if (h.kind === 'roof') {
    const c = sim.falls.find((q) => q.t < MARK + 20 && q.y < me.y && Math.abs(q.x - me.x) < q.s + 12);
    const roofed = sim.plats.some((p) => p.y < me.y - 30 && me.x > p.x + 6 && me.x < p.x + p.w - 6);
    if (c && !roofed) {
      const to = c.x + (me.x < c.x ? -44 : 44);
      return { x: to < F.x + 20 ? c.x + 44 : to > F.x + F.w - 20 ? c.x - 44 : to };
    }
  }
  if (h.kind === 'flames' && h.vents?.length && me.y > F.y - 90) {
    const w = F.w / VENTS,
      at = (i) => F.x + w * (i + 0.5);
    if (h.vents.some((i) => Math.abs(at(i) - me.x) < 50)) {
      const safe = [...Array(VENTS).keys()].filter((i) => !h.vents.includes(i)).map(at);
      return { x: safe.sort((a, b) => Math.abs(a - me.x) - Math.abs(b - me.x))[0] };
    }
  }
  return null;
}
// is the next step a step into a glowing or burning vent?
function scorching(sim, me, dir) {
  const h = sim.hz,
    F = sim.floor[0],
    w = F.w / VENTS;
  if (h.kind !== 'flames' || !h.vents?.length || !dir || me.y < F.y - 90) return false;
  return h.vents.some((i) => {
    const d = F.x + w * (i + 0.5) - me.x;
    return d * dir > 0 && Math.abs(d) < 74;
  });
}
// opt is for Philistines: foe, lag (steps between thoughts), aggro (chance to swing), speed
export function createBot(pid, R = Math.random, { foe = false, lag = 0, aggro = 0.75, speed = 1 } = {}) {
  const s = { x: 0, d: 0, j: 0, a: 0, s: 0 };
  let think = 0,
    dizzy = 0, // how long left has been right
    heed = true,
    fleeing = false,
    hazard = null;
  // Babel fools a CPU for a second or two, then it works it out, like a person would
  return (sim) => {
    dizzy = sim.mixed ? dizzy + 1 : 0;
    fleeing = false;
    let o = brain(sim);
    const me = sim.f.find((f) => f.pid === pid);
    if (me && heed && !fleeing && me.ground && scorching(sim, me, o.x)) o = { ...o, x: 0 };
    if (speed !== 1) o = { ...o, x: o.x * speed };
    return dizzy > 90 ? { ...o, x: -o.x } : o;
  };
  function brain(sim) {
    const me = sim.f.find((f) => f.pid === pid);
    if (!me || me.st !== 'play') return s;
    // half a ship, going down: hang on until the other one is alongside, then get over there
    const B = sim.ship?.half ? sim.hz : null;
    if (B) {
      const d = B.dir,
        out = (me.x - 320) * d, // how far past the break
        here = B.t > DEVOUR.here - 25,
        safe = here ? out > 40 : out < -36;
      const wet = me.y > 330 && (!me.ground || here);
      if (!safe || wet || me.x < 60 || me.x > 580) {
        fleeing = true;
        const to = here ? 320 + d * (B.t < DEVOUR.glide ? 110 : 60) : 320 - d * 90;
        s.d = 0;
        s.x = Math.sign(to - me.x);
        if (me.ground ? here && out < 40 && out > -44 : me.vy > 1 && me.jumps < 2 && me.y > 250 && R() < 0.4) s.j++;
        return s;
      }
    }
    const L = sim.floor[0].x,
      Rr = sim.floor.at(-1).x + sim.floor.at(-1).w;
    const off = me.x < L + 18 || me.x > Rr - 18;
    if (!B && (off || me.y > sim.floor[0].y + 2)) {
      s.x = me.x < 320 ? 1 : -1;
      if (me.vy > 1.5 && me.jumps < 2 && R() < 0.3) s.j++;
      return s;
    }
    if (
      (sim.beasts.some((b) => Math.abs(b.x - me.x) < 60 && (b.x - me.x) * b.d < 0) ||
        (heed && sim.shocks?.some((b) => Math.abs(b.x - me.x) < 46 && (b.x - me.x) * b.d < 0))) &&
      me.y > 285 &&
      me.jumps < 2 &&
      me.vy >= -1
    ) {
      s.j++;
      return s;
    }
    const now = sim.boss ? `${sim.boss.st}` : sim.hz.kind;
    if (now !== hazard) {
      hazard = now;
      heed = R() < 0.75; // not every CPU notices every hazard
    }
    // the serpent is about to come through at this height, or the stone is nearly here: jump
    const N = sim.snake,
      K = sim.stone;
    if (
      heed &&
      me.ground &&
      me.jumps < 2 &&
      ((N && N.q >= 55 && N.q < 62 && Math.abs(me.y - N.y) < 12) ||
        (K?.down && me.y > K.y - 30 && (me.x - K.x) * K.d > 0 && Math.abs(me.x - K.x) < 58))
    ) {
      s.j++;
      return s;
    }
    const go = heed && refuge(sim, me);
    if (go) {
      fleeing = true;
      s.d = 0;
      s.x = Math.abs(go.x - me.x) > 6 ? Math.sign(go.x - me.x) : 0;
      if (go.up && think <= 1 && Math.abs(go.x - me.x) < 40) {
        s.j++;
        think = 16;
      } else if (--think <= 0) {
        think = 8;
        const foe = sim.f.find((f) => f !== me && f.st === 'play' && Math.abs(f.x - me.x) < 26 && Math.abs(f.y - me.y) < 30);
        if (foe && !s.x) s.x = Math.sign(foe.x - me.x) === me.face ? 0 : Math.sign(foe.x - me.x) * 0.5;
        if (foe) s.a++;
      }
      return s;
    }
    if (--think > 0) return s;
    think = (lag || 4) + Math.floor(R() * (lag || 10));
    let tgt = null,
      bd = 1e9;
    const want = !foe && (!me.weapon || R() < 0.2);
    for (const it of sim.items)
      if (want) {
        if (it.type === 'ark' && R() < 0.97) continue;
        const d = Math.abs(it.x - me.x) + Math.abs(it.y - me.y) * 1.6;
        if (d < bd && d < 170) {
          bd = d;
          tgt = { x: it.x, y: it.y, item: 1 };
        }
      }
    // hurt, and there is fruit about
    if (!foe && me.hp < 70)
      for (const q of sim.fruit) {
        const d = Math.abs(q.x - me.x) + Math.abs(q.y + 40 - me.y) * 1.3;
        if (q.t > 60 && d < 190) tgt = { x: q.x, y: q.y + 26, item: 1 };
      }
    if (!tgt)
      for (const f of sim.f)
        if (f !== me && f.st === 'play' && !(sim.team && !f.foe === !foe)) {
          const d = Math.abs(f.x - me.x) + Math.abs(f.y - me.y) * 1.4;
          if (d < bd) {
            bd = d;
            tgt = f;
          }
        }
    const G = !foe && sim.boss;
    if (G && !tgt && G.st !== 'dying' && G.st !== 'drop') tgt = { x: G.x, y: Math.max(G.y - 60, Math.min(G.y, me.y)), big: 1 };
    for (const l of sim.lions) if (heed && l.st !== 'out' && Math.abs(l.x - me.x) < 60 && Math.abs(l.y - me.y) < 30) tgt = l;
    if (!tgt) {
      s.x = 0;
      return s;
    }
    const dx = tgt.x - me.x,
      dy = tgt.y - me.y,
      rng = (tgt.item ? 8 : me.weapon?.type === 'bow' ? 150 : me.weapon ? 34 : 18) + (tgt.big ? 18 : 0);
    s.x = Math.abs(dx) > rng ? Math.sign(dx) : Math.sign(dx) * (Math.sign(dx) !== me.face ? 1 : 0);
    if (!foe && me.sp >= 1 && !tgt.item && Math.abs(dx) < 150 && Math.abs(dy) < 70 && R() < 0.3) s.s++;
    s.d = dy > 30 && R() < 0.5 ? 1 : 0;
    if (dy < -30 && R() < 0.5) s.j++;
    if (Math.abs(dx) <= rng + 6 && Math.abs(dy) < 34 && R() < aggro) s.a++;
    return s;
  }
}
