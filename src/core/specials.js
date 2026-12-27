// The twelve specials: how the bar fills and what each move does. Pure logic; the drawing is in src/tv/specials.js.
import { W, H } from './stages.js';
import { seaEdge } from './hazards.js';
export const FULL = 120, // damage dealt that fills the bar on its own
  ALIVE = 3000; // steps alive (50 s) that fill it on their own
// dur: how long the caster is busy (and can't be hurt)
export const SPECIALS = {
  peter: { name: 'WALK ON WATER!', dur: 40 },
  andrew: { name: 'FISHER OF MEN!', dur: 70 },
  james: { name: 'SON OF THUNDER!', dur: 60 },
  john: { name: 'EAGLE WINGS!', dur: 50 },
  philip: { name: 'LOAVES AND FISHES!', dur: 84 },
  bart: { name: 'FIG TREE!', dur: 54 },
  matthew: { name: 'TAX DAY!', dur: 64 },
  thomas: { name: 'I DOUBT IT!', dur: 42 },
  less: { name: 'LESS IS MORE!', dur: 44 },
  thad: { name: 'WHIRLWIND!', dur: 116 },
  simon: { name: 'ZEAL!', dur: 400 }, // ends itself after two passes
  judas: { name: 'BETRAYED WITH A KISS!', dur: 40 },
};
// Peter's flood: how long it rises, stays and drains, where the surface stops, and what it costs to be under it.
// Standing on the floor from start to finish takes about 80 of 100 health; a high platform goes under later.
export const FLOOD = { rise: 60, hold: 190, drain: 60, top: 92, every: 15, dmg: 4.6 };
// Thaddaeus's whirlwind: `foot` wide at his feet, `top` wide at height `h`; `pull` is how far off it drags people in.
// The pull is weaker than a jump's steering and he is only a little faster than a runner, so both get you out.
export const WHIRL = {
  from: 28,
  every: 14,
  end: 104,
  h: 104,
  foot: 10,
  top: 50,
  pull: 125,
  drag: 0.2,
  speed: 3.6,
  dmg: 5,
  burst: 90,
};
export const whirlW = (v) => WHIRL.foot + (WHIRL.top - WHIRL.foot) * v; // half-width at height v (0..1)
// Simon's charge: the flames behind him burn too, as far back as he has run on this pass
// first: what the first person he meets on a pass takes; every one after that takes a bit less, down to `least`
export const ZEAL = { speed: 10, climb: 4, trail: 60, first: 21, less: 4, least: 10 };
export function createSpecials(sim, { hit, lose, emit, playing, hitProp, bopLion, land, PROPS }) {
  const fx = (sim.fx = []); // everything a special has put into the world
  const floorY = sim.floor[0].y,
    L = () => sim.floor[0].x,
    Rt = () => sim.floor.at(-1).x + sim.floor.at(-1).w;
  // the ends of the floor somebody can charge along: not the half of the ship that is gone, nor the one still out at sea
  const ends = (f) => {
    const runs = [];
    for (const q of [...sim.floor].sort((a, b) => a.x - b.x)) {
      if (q.y > H - 10 || q.x > W - 50 || q.x + q.w < 50) continue;
      const u = runs.at(-1);
      if (u && q.x - u[1] < 60) u[1] = Math.max(u[1], q.x + q.w);
      else runs.push([q.x, q.x + q.w]);
    }
    const off = ([a, b]) => Math.max(a - f.x, f.x - b, 0);
    const [a, b] = runs.sort((p, q) => off(p) - off(q))[0] || [0, W];
    return [Math.max(a, 0), Math.min(b, W)];
  };
  const add = (k, by, o) => {
    const e = { k, by, t: 0, hit: new Set(), ...o };
    fx.push(e);
    return e;
  };
  const enemy = (by, o) => o !== by && playing(o) && !(sim.team && !o.foe === !by.foe);
  const nearest = (by, x, y, skip) => {
    let best = null,
      bd = 1e9;
    for (const o of sim.f)
      if (enemy(by, o) && !skip?.has(o)) {
        const d = Math.hypot(o.x - x, o.y - y);
        if (d < bd) {
          bd = d;
          best = o;
        }
      }
    const b = sim.boss;
    if (b && b.st !== 'dying' && b.st !== 'drop' && !skip?.has(b) && Math.hypot(b.x - x, b.y - 50 - y) < bd)
      best = { x: b.x, y: b.y - 30, boss: b };
    return best;
  };
  // Hurts everything in a box once per `once` set.
  function area(e, x0, x1, y0, y1, o, once = e.hit) {
    let n = 0;
    const by = e.by,
      from = o.srcX ?? by.x,
      way = (x) => o.dir || Math.sign(x - from) || by.face;
    for (const f of [...sim.f])
      if (enemy(by, f) && !once.has(f) && x1 > f.x - 8 && x0 < f.x + 8 && y1 > f.y - 42 && y0 < f.y) {
        once.add(f);
        if (hit(f, { kind: 'special', heavy: false, ...o, dir: way(f.x), srcX: from, by, sp: true })) n++;
      }
    const b = sim.boss;
    if (b && !once.has(b) && sim.onBoss(x0, x1, y0, y1)) {
      once.add(b);
      if (sim.hurtBoss(o.dmg * 1.3, by, way(b.x), (y0 + y1) / 2, true)) n++;
    }
    for (const l of sim.lions)
      if (!once.has(l) && x1 > l.x - 18 && x0 < l.x + 18 && y1 > l.y - 28 && y0 < l.y) {
        once.add(l);
        bopLion(l, way(l.x));
      }
    for (const p of [...sim.props]) {
      const q = PROPS[p.type];
      if (p.type !== 'table' && !once.has(p) && x1 > p.x - q.r && x0 < p.x + q.r && y1 > p.y - q.h && y0 < p.y) {
        once.add(p);
        hitProp(p, way(p.x), 6, by);
      }
    }
    return n;
  }
  const boom = (k, x, y, o = {}) => emit('spfx', { k, x, y, ...o });

  // ---------- while the caster is busy. Returns true when the move sets its own speed.
  const CAST = {
    peter(f, t) {
      if (t === 10) {
        add('flood', f, { y: H + 6 });
        boom('flood', f.x, floorY);
      }
    },
    andrew(f, t) {
      if (t === 16) add('net', f, { x: f.x, y: f.y, d: f.face, r: 0, got: [] });
    },
    james(f, t) {
      if (t === 14) add('storm', f, { x: f.x, n: 0, seen: new Map() });
    },
    john(f, t) {
      if (t === 12) add('eagle', f, { x: f.face > 0 ? -70 : W + 70, y: f.y - 32, d: f.face, pass: 0 });
    },
    philip(f, t, inp) {
      if (Math.abs(inp.x) > 0.3) f.face = Math.sign(inp.x);
      if (t >= 12 && t < 76 && t % 4 === 0) {
        const i = (t - 12) / 4;
        add('food', f, {
          x: f.x + f.face * 14,
          y: f.y - 28,
          vx: f.face * (6 + (i % 3)),
          vy: -2.6 + ((i * 5) % 7) * 0.55,
          i,
        });
        boom('toss', f.x + f.face * 14, f.y - 28);
      }
    },
    bart(f, t) {
      if (t !== 18) return;
      const once = new Set();
      for (let i = 1; i <= 5; i++)
        for (const d of [-1, 1]) add('tree', f, { x: f.x + d * i * 42, y: f.y, wait: i * 5, i, hit: once });
    },
    matthew(f, t) {
      if (t !== 24) return;
      let got = 0;
      boom('stamp', f.x, f.y);
      for (const o of [...sim.f])
        if (enemy(f, o)) {
          const { x, y } = o;
          if (
            hit(o, { dmg: 13, kb: 2.2, dir: Math.sign(f.x - o.x) || 1, up: 1.2, by: f, srcX: o.x, kind: 'special', sp: true })
          ) {
            got++;
            boom('tax', x, y - 24, { tx: f.x, ty: f.y - 30 });
          }
        }
      const b = sim.boss;
      if (b && sim.hurtBoss(38, f, Math.sign(b.x - f.x) || 1, b.y - 60, true)) {
        got += 3;
        boom('tax', b.x, b.y - 60, { tx: f.x, ty: f.y - 30 });
      }
      f.hp = Math.min(f.max, f.hp + Math.min(40, got * 8));
    },
    thomas(f, t) {
      if (t === 14) add('doubt', f, { x: f.x, y: f.y - 24, a: 0, cd: new Map(), r: 0 });
    },
    less(f, t) {
      if (t >= 14 && t < 38 && t % 4 === 2) {
        const i = (t - 14) >> 2;
        add('mini', f, { x: f.x, y: f.y - 14, d: i & 1 ? 1 : -1, vx: 0, vy: -4 - (i % 3), i, cool: 0, hits: 0 });
        boom('mini', f.x, f.y - 20);
      }
    },
    thad(f, t, inp) {
      const go = t > 14 && t < WHIRL.end;
      f.vx += ((go ? inp.x * WHIRL.speed : 0) - f.vx) * 0.12;
      if (go) {
        if (t === 15) boom('whirl', f.x, f.y);
        for (const o of sim.f)
          if (enemy(f, o) && o.inv <= 0 && Math.abs(o.x - f.x) < WHIRL.pull && Math.abs(o.y - f.y) < 70)
            o.vx += Math.sign(f.x - o.x) * WHIRL.drag; // everyone nearby is dragged in
        if (t >= WHIRL.from && t % WHIRL.every === 0) {
          // a funnel, not a box: four slices, wider toward the top
          const once = new Set(),
            n = 4;
          for (let i = 0; i < n; i++) {
            const w = whirlW((i + 0.5) / n),
              y = f.y - (WHIRL.h * i) / n;
            area({ by: f }, f.x - w, f.x + w, y - WHIRL.h / n, y + (i ? 0 : 2), { dmg: WHIRL.dmg, kb: 1.4, up: 1.6 }, once);
          }
        }
      }
      if (t === WHIRL.end) {
        boom('burst', f.x, f.y - 24, { r: WHIRL.burst });
        // round, like the ring that is drawn
        const r = WHIRL.burst,
          once = new Set();
        for (let y = -r; y < 30; y += 10) {
          const w = Math.sqrt(r * r - Math.min(y * y, (y + 10) ** 2));
          area({ by: f }, f.x - w, f.x + w, f.y - 24 + y, f.y - 14 + y, { dmg: 16, kb: 5.6, up: 0.9, heavy: true }, once);
        }
      }
      return true;
    },
    simon(f, t, inp) {
      let [l, r] = ends(f);
      if (sim.sea > 0) {
        // the walls of water turn him round
        l = Math.max(l, seaEdge(sim.sea));
        r = Math.min(r, W - seaEdge(sim.sea));
      }
      if (t === 1) f.pass = 0;
      if (t < 18) {
        f.vx = 0;
        if (Math.abs(inp.x) > 0.3) f.face = Math.sign(inp.x); // aim while he crouches
        return true;
      }
      const start = () => {
        f.hitset = new Set();
        f.run = f.met = 0;
        // he makes for the level the nearest person is on now. Changing level after he sets off is how to dodge him.
        const o = nearest(f, f.x, f.y);
        const under =
          o && [...sim.plats, ...sim.floor].filter((q) => !q.gone && o.x > q.x - 6 && o.x < q.x + q.w + 6 && q.y > o.y - 3);
        f.level = under?.length ? Math.min(...under.map((q) => q.y)) : f.y;
        boom('dash', f.x, f.y);
      };
      if (t === 18) {
        if (f.face > 0 ? f.x > r - 60 : f.x < l + 60) f.face = -f.face; // no room that way: that would waste a pass
        start();
      }
      f.vx = f.face * ZEAL.speed;
      const dy = Math.max(-ZEAL.climb, Math.min(ZEAL.climb, f.level - f.y));
      if (Math.abs(dy) > 0.5) {
        f.y += dy;
        f.ground = false;
      }
      const back = f.x - f.face * Math.min(ZEAL.trail, f.run),
        front = f.x + f.face * 20;
      f.run += ZEAL.speed;
      f.met += area(
        { by: f },
        Math.min(back, front, f.x - 20),
        Math.max(back, front, f.x + 20),
        f.y - 46,
        f.y + 2,
        { dmg: Math.max(ZEAL.least, ZEAL.first - ZEAL.less * f.met), kb: 4.4, up: 0.9, dir: f.face },
        f.hitset,
      );
      if (f.face > 0 ? f.x > r - 26 : f.x < l + 26) {
        f.face = -f.face;
        if (++f.pass >= 2) {
          f.dur = 0;
          f.vx = 0;
          f.inv = Math.min(f.inv, 12); // it was set for the longest charge there could be
        } else start();
      }
      return true;
    },
    judas(f, t) {
      if (t === 20) add('kiss', f, { x: f.x + f.face * 14, y: f.y - 32, vx: f.face * 3, vy: 0, n: 0 });
    },
  };
  sim.cast = (f, inp) => {
    const own = CAST[f.id]?.(f, f.t, inp);
    if (!own) f.vx *= 0.7;
    // held in the air, and never carried off the edge by their own move
    if (!f.ground) {
      f.vy = -0.32;
      f.jumps = 1;
    }
    if (own) {
      const x = f.x + f.vx,
        [l, r] = ends(f);
      if (x < l + 16) f.vx = Math.max(f.vx, Math.min(12, l + 16 - f.x));
      if (x > r - 16) f.vx = Math.min(f.vx, Math.max(-12, r - 16 - f.x));
      // a deck that is higher than their feet (tilting up, or the other ship's) lifts them, it isn't a wall
      if (sim.ship?.half)
        for (const q of sim.floor) {
          const n = f.x + f.vx;
          if (n > q.x - 8 && n < q.x + q.w + 8 && f.y > q.y && f.y < q.y + q.h) f.y = q.y;
        }
    }
  };
  sim.startSpecial = (f) => {
    const S = SPECIALS[f.id];
    Object.assign(f, { sp: 0, act: 'special', wk: 'special', t: 0, dur: S.dur, wind: 0, bufA: 0, bufJ: 0, flip: 0 });
    f.inv = Math.max(f.inv, S.dur + 12);
    emit('cast', { pid: f.pid, id: f.id, x: f.x, y: f.y, face: f.face, name: S.name });
    sim.freeze = Math.max(sim.freeze, 26);
  };
  sim.charge = (f, v) => {
    if (f.foe || sim.over || f.sp >= 1) return;
    f.sp = Math.min(1, f.sp + v);
    if (f.sp >= 1) emit('charged', { pid: f.pid, id: f.id, x: f.x, y: f.y });
  };

  // ---------- things in flight. Return true when finished.
  const STEP = {
    flood(e, surf) {
      const f = e.by,
        { rise, hold, drain, top } = FLOOD;
      if ((!playing(f) || sim.over) && e.t < rise + hold) e.t = rise + hold; // no Peter, no flood
      const out = e.t - rise - hold,
        u = out > 0 ? Math.max(0, 1 - out / drain) : Math.min(1, e.t / rise),
        was = e.y;
      // stopped early, it drains from wherever it had got to
      e.y = out > 0 ? Math.max(e.y, H + 6 - (H + 6 - top) * u) : H + 6 - (H + 6 - top) * u;
      if (playing(f)) {
        // he bobs up to the surface and it holds him like solid ground
        f.water = { x: -200, w: W + 400, y: e.y, solid: 1 };
        if (f.y > e.y) {
          f.y = Math.max(e.y, f.y - 9);
          f.vy = 0;
          f.jumps = 0;
        } else if (f.ground && Math.abs(f.y - was) < 1) {
          const s = surf.filter((q) => f.x > q.x && f.x < q.x + q.w && q.y >= f.y && q.y < e.y)[0];
          f.y = s ? s.y : e.y; // going down with it, until there is something to step onto
        }
        f.x = Math.max(20, Math.min(W - 20, f.x));
        if (out > 0) f.x += Math.max(0, Math.min(5, L() + 20 - f.x)) - Math.max(0, Math.min(5, f.x - Rt() + 20));
      }
      for (const o of [...sim.f]) {
        if (!enemy(f, o) || o.y - 20 < e.y) continue;
        // swimming: slow, floaty, a fresh stroke every so often, and no way up to the air
        o.vx *= 0.94;
        o.vy = Math.min(1.7, o.vy * 0.97 - (o.ground ? 0 : 0.19));
        if (e.t % 22 === 0) o.jumps = Math.min(o.jumps, 1);
        if (o.y < e.y + 46) {
          o.y = Math.min(o.y + 4, e.y + 46);
          o.vy = Math.max(0, o.vy);
        }
        if (e.t % FLOOD.every || o.inv > 0 || o.y - 34 < e.y) continue;
        o.hp = Math.max(0, o.hp - FLOOD.dmg);
        o.flash = 4;
        o.last = { pid: f.pid, at: sim.clock, sp: true };
        f.dealt += FLOOD.dmg;
        sim.tally?.(f, o, FLOOD.dmg);
        boom('drown', o.x, o.y - 38);
        if (o.hp <= 0) lose(o, 'hp');
      }
      const b = sim.boss;
      if (b && e.t % 30 === 0 && b.y - 60 > e.y) sim.hurtBoss(6, f, Math.sign(b.x - f.x) || 1, b.y - 90, true);
      for (const l of sim.lions)
        if (!e.hit.has(l) && l.y - 20 > e.y) {
          e.hit.add(l);
          bopLion(l, Math.sign(l.x - W / 2) || 1);
        }
      if (out < drain) return false;
      f.water = null;
      return true;
    },
    net(e) {
      const f = e.by,
        hx = f.x + e.d * 12;
      const hold = (o, x, y) => {
        o.vx = o.vy = 0;
        o.x += (x - o.x) * 0.5;
        o.y += (y - o.y) * 0.5;
        o.stun = Math.max(o.stun, 6);
        o.dur = 0;
        o.act = 'hurt';
      };
      e.got = e.got.filter(playing);
      if (e.t <= 20) {
        e.r = e.t * 9.5;
        const x = hx + e.d * e.r;
        for (const o of sim.f)
          if (
            enemy(f, o) &&
            o.inv <= 0 &&
            !o.chariot &&
            !e.got.includes(o) &&
            (o.x - f.x) * e.d > -10 &&
            (x - o.x) * e.d > -14 &&
            Math.abs(o.y - f.y) < 62
          )
            e.got.push(o);
      } else e.r = Math.max(26, e.r - 8);
      if (e.t === 21) boom(e.got.length ? 'caught' : 'miss', hx + e.d * e.r, f.y - 20);
      e.got.forEach((o, i) =>
        hold(o, hx + e.d * Math.min(e.r, Math.max(26, Math.abs(o.x - hx))) + (i % 3) * 4 * e.d, f.y - 4 - (i % 4) * 7),
      );
      if (e.t < 46) return false;
      // reeled in: one big haul overhead
      boom('haul', hx + e.d * 26, f.y - 20);
      for (const o of e.got)
        hit(o, { dmg: 28, kb: 6.6, up: 1, dir: e.d, by: f, srcX: f.x, kind: 'special', heavy: true, sp: true });
      area(
        e,
        Math.min(hx, hx + e.d * 70),
        Math.max(hx, hx + e.d * 70),
        f.y - 60,
        f.y,
        { dmg: 22, kb: 5, dir: e.d },
        new Set(e.got),
      );
      return true;
    },
    storm(e) {
      // every bolt aims at whoever has been struck least; two each at most
      if (e.n < 7 && e.t >= 16 && e.t % 9 === 0) {
        const c = sim.f.filter((o) => enemy(e.by, o) && (e.seen.get(o) || 0) < 2);
        c.sort((a, b) => (e.seen.get(a) || 0) - (e.seen.get(b) || 0) || Math.abs(a.x - e.x) - Math.abs(b.x - e.x));
        const o = c[0],
          b = sim.boss;
        if (o) e.seen.set(o, (e.seen.get(o) || 0) + 1);
        e.at = o ? o.x : b ? b.x : e.x + (e.n & 1 ? 1 : -1) * (30 + e.n * 26);
        e.when = e.t;
        boom('mark', e.at, floorY);
        e.n++;
      }
      if (e.at !== undefined && e.t === e.when + 7) {
        boom('bolt', e.at, floorY);
        area(e, e.at - 15, e.at + 15, 0, floorY + 20, { dmg: 17, kb: 4.6, up: 1.2, srcX: e.at }, new Set());
      }
      return e.n >= 7 && e.t > e.when + 14;
    },
    eagle(e) {
      e.x += e.d * 9;
      area(e, e.x - 38, e.x + 38, e.y - 34, e.y + 30, { dmg: 18, kb: 5.6, up: 0.8, dir: e.d });
      if ((e.d > 0 && e.x > W + 80) || (e.d < 0 && e.x < -80)) {
        if (++e.pass > 1) return true;
        e.d = -e.d;
        e.y = Math.max(70, Math.min(floorY - 32, (nearest(e.by, W / 2, e.y)?.y ?? e.y) - 20)); // comes back for whoever is left
        e.hit = new Set();
        boom('screech', e.x, e.y);
      }
    },
    food(e) {
      e.x += e.vx;
      e.vy += 0.13;
      e.y += e.vy;
      if (area(e, e.x - 7, e.x + 7, e.y - 6, e.y + 6, { dmg: 7, kb: 2.8, up: 0.7, dir: Math.sign(e.vx) })) {
        boom('crumb', e.x, e.y);
        return true;
      }
      return e.y > floorY + 60 || e.x < -20 || e.x > W + 20 || e.t > 90 || e.hit.size > 0;
    },
    tree(e) {
      if (e.wait > 0) {
        e.wait--;
        e.t = 0;
        return e.x < L() - 4 || e.x > Rt() + 4;
      }
      if (e.t === 1) boom('sprout', e.x, e.y);
      if (e.t < 9) area(e, e.x - 20, e.x + 20, e.y - 76, e.y + 4, { dmg: 28, kb: 5.8, up: 1.5, heavy: true });
      return e.t > 58;
    },
    doubt(e) {
      const f = e.by;
      if (!playing(f)) return true;
      e.x = f.x;
      e.y = f.y - 24;
      e.a += 0.115;
      e.r = Math.min(62, e.t * 2.2) + Math.max(0, e.t - 150) * 6;
      for (let i = 0; i < 3; i++) {
        const x = e.x + Math.cos(e.a + i * 2.094) * e.r,
          y = e.y + Math.sin(e.a + i * 2.094) * e.r * 0.62;
        const once = new Set();
        for (const [o, t] of e.cd) if (e.t - t < 34) once.add(o);
        const was = new Set(once);
        area(e, x - 12, x + 12, y - 12, y + 12, { dmg: 13, kb: 4.8, up: 0.8, srcX: e.x }, once);
        for (const o of once) if (!was.has(o)) e.cd.set(o, e.t);
      }
      return e.t > 184;
    },
    mini(e, surf) {
      const o = nearest(e.by, e.x, e.y);
      if (e.cool) e.cool--;
      if (o && e.t % 6 === 0 && Math.abs(o.x - e.x) > 8) e.d = Math.sign(o.x - e.x);
      const oy = e.y;
      if (!e.cool) e.vx += (e.d * 3.3 - e.vx) * 0.2;
      e.vy += 0.32;
      e.x += e.vx;
      e.y += e.vy;
      const g = land(e, oy, surf, 4);
      if (g) {
        e.y = g.y;
        e.vy = 0;
        if (o && o.y < e.y - 24 && e.t % 20 === 0) e.vy = -6;
      }
      if (!e.cool && area(e, e.x - 9, e.x + 9, e.y - 22, e.y, { dmg: 8, kb: 3.5, up: 0.9, dir: e.d }, new Set())) {
        e.cool = 26;
        e.vx = -e.d * 3;
        e.vy = -3;
        if (++e.hits >= 3) e.t = 999;
      }
      if (e.t > 210 || e.y > 380) {
        if (e.y < 360) boom('poof', e.x, e.y - 10);
        return true;
      }
    },
    kiss(e) {
      const o = nearest(e.by, e.x, e.y, e.hit);
      if (o) {
        const a = Math.atan2(o.y - 24 - e.y, o.x - e.x);
        e.vx += (Math.cos(a) * 5.4 - e.vx) * 0.16;
        e.vy += (Math.sin(a) * 5.4 - e.vy) * 0.16;
      }
      e.x += e.vx;
      e.y += e.vy;
      if (
        area(e, e.x - 11, e.x + 11, e.y - 9, e.y + 9, {
          dmg: 25 - e.n * 4,
          kb: 6,
          up: 0.8,
          heavy: true,
          dir: Math.sign(e.vx) || 1,
        })
      ) {
        boom('smooch', e.x, e.y);
        if (++e.n >= 3) return true;
      }
      return e.t > 190 || !o;
    },
  };
  return (surf) => {
    for (const e of [...fx]) {
      e.t++;
      if (STEP[e.k](e, surf)) fx.splice(fx.indexOf(e), 1);
    }
  };
}
