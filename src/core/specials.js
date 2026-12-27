// The twelve specials: how the bar fills and what each move does. Pure logic; the drawing is in src/tv/specials.js.
import { W, H } from './stages.js';
import { seaEdge } from './hazards.js';
export const FULL = 120, // damage dealt that fills the bar on its own
  ALIVE = 3000; // steps alive (50 s) that fill it on their own
const SAFE = 12; // steps the caster stays safe after the move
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
// Everyone has `air` steps of breath before it hurts. Getting your head out gives `gasp` more, `gasps` times; after that
// your arms are tired and you stay under. The water's pull is shared out: `dmg` each time for one person, less each for a crowd.
export const FLOOD = { rise: 60, hold: 190, drain: 60, top: 92, every: 15, dmg: 3.2, share: 0.4, air: 60, gasp: 40, gasps: 2 };
// Judas's kiss: how sharply it can turn (radians a step), how many steps it flies (afresh after each kiss), how close it must
// pass to give up on someone, and the pause after a kiss.
export const KISS = { speed: 4.6, turn: 0.025, life: 120, near: 130, wait: 16, dmg: 28, kb: 4 };
// Thomas's question marks: what a touch does, how much of it is left the next time, and the steps one pass covers
export const DOUBT = { dmg: 6.5, kb: 2.4, up: 0.8, fade: 0.87, gap: 10 };
// Bartholomew's fig trees: how long one is in leaf (and hurts), when the withered trunk is gone, and how tall it stands
export const FIG = {
  live: 18,
  size: [1.1, 1, 0.75, 0.55], // from him outward: smaller, and they hit less hard
  gone: 34,
  tall: (t) => (t < 6 ? t / 5 : 1 + 0.1 * Math.max(0, 1 - (t - 6) / 6)),
};
// Andrew's net: what being hauled over costs one person, how much less for each extra person (a full net swings slower), and
// the least it can be.
export const NET = { dmg: 30, share: 3, least: 22, kb: 6 };
// James's storm: bolts in all, how often one person can be aimed at and be hurt, the warning before a bolt lands, the gap
// between marks, when the last mark can appear, steps of running it aims ahead, and half the width of a bolt.
export const STORM = { bolts: 6, aims: 4, each: 2, warn: 32, gap: 9, last: 150, lead: 6, r: 18, dmg: 18, kb: 4.6 };
// John's eagle: it flies this far above the ground of whoever it is after, so a platform or a well-timed jump is over it.
// A lane shows the height for `warn` / `back` steps before each pass.
// Everyone it strikes tires it: each hit is `tire` times the last. The boxes are the drawn bird: beak to tail, then wings.
export const EAGLE = {
  up: 20,
  warn: 18,
  back: 34,
  dmg: 22,
  tire: 0.74,
  least: 4,
  kb: 4,
  body: [-46, 40, -8, 14],
  wings: [-20, 28, -29, 22],
};
// Philip's food: each loaf that reaches the same person fills them up a bit more, so it hurts less; it hops on to others.
export const FOOD = { dmg: [9, 7, 6, 5, 4, 3, 2, 1], hops: 1 };
// Matthew's stamps: each follows a head until `lock`, shakes over that spot for `hang` steps (time to run out from
// under it), then drops straight down. r: half its width. Costs `each`, plus `split` shared between everyone billed.
export const BILL = { lock: 18, hang: 7, fall: 7, r: 15, h: 26, each: 14, split: 15, heal: 6 };
// James the Less's helpers: each one bites a person once, and is spent after `bites` different people
export const MINI = { dmg: 7, bites: 3 };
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
  let lastCast = -999;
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
        // a move with its own direction comes from behind that direction, wherever the caster is (this decides who can block it)
        const srcX = o.srcX ?? (o.dir ? undefined : from);
        if (hit(f, { kind: 'special', heavy: false, ...o, dir: way(f.x), srcX, by, sp: true })) n++;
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
  // the first floor or platform under a point
  const ground = (x, y) =>
    [...sim.floor, ...sim.plats]
      .filter((q) => !q.gone && x >= q.x && x <= q.x + q.w && q.y >= y)
      .reduce((a, q) => (a && a.y <= q.y ? a : q), null);
  const boom = (k, x, y, o = {}) => emit('spfx', { k, x, y, ...o });

  const aim = (e, o, turn = 9) => {
    const was = Math.atan2(e.vy, e.vx),
      a = Math.atan2(o.y - 24 - e.y, o.x - e.x) - was,
      to = was + Math.max(-turn, Math.min(turn, Math.atan2(Math.sin(a), Math.cos(a))));
    e.vx = Math.cos(to) * KISS.speed;
    e.vy = Math.sin(to) * KISS.speed;
  };

  // ---------- while the caster is busy. Returns true when the move sets its own speed.
  const CAST = {
    peter(f, t) {
      if (t === 10) {
        add('flood', f, { y: H + 6, n: 1, air: new Map() });
        boom('flood', f.x, floorY);
      }
    },
    andrew(f, t) {
      if (t === 16) add('net', f, { x: f.x, y: f.y, d: f.face, r: 0, got: [] });
    },
    james(f, t) {
      if (t === 14) add('storm', f, { x: f.x, n: 0, next: 0, seen: new Map(), took: new Map(), marks: [] });
    },
    john(f, t) {
      if (t === 12)
        add('eagle', f, { x: f.face > 0 ? -70 : W + 70, y: f.y - EAGLE.up, d: f.face, pass: 0, n: 0, wait: EAGLE.warn });
    },
    philip(f, t, inp) {
      if (Math.abs(inp.x) > 0.3) f.face = Math.sign(inp.x);
      if (t === 12) f.fed = new Map(); // who has eaten how much
      if (t >= 12 && t < 76 && t % 4 === 0) {
        const i = (t - 12) / 4;
        add('food', f, {
          x: f.x + f.face * 14,
          y: f.y - 28,
          vx: f.face * (6 + (i % 3)),
          vy: -2.6 + ((i * 5) % 7) * 0.55,
          i,
          fed: f.fed,
        });
        boom('toss', f.x + f.face * 14, f.y - 28);
      }
    },
    bart(f, t) {
      if (t !== 6) return;
      // shoots come up first, each on the ground under it: no ground, no tree
      const once = new Set();
      for (let i = 0; i < FIG.size.length; i++)
        for (const d of [-1, 1]) {
          const x = f.x + d * (26 + i * 42),
            on = ground(x, Math.min(f.y, floorY) - 12);
          if (on)
            add('tree', f, { x, y: on.y, on, dx: x - on.x, wait: 24 + i * 5, d, z: FIG.size[i], hit: once, blocked: new Set() });
        }
    },
    matthew(f, t) {
      if (t === 24) boom('stamp', f.x, f.y);
      if (t !== 1) return;
      // one stamp over every head, and one bill split between everybody
      const due = sim.f.filter((o) => enemy(f, o)),
        b = sim.boss,
        once = new Set();
      if (b && b.st !== 'dying' && b.st !== 'drop') due.push(b);
      for (const o of due) add('bill', f, { o, x: o.x, y: o.y - 78, dmg: BILL.each + BILL.split / due.length, hit: once });
    },
    thomas(f, t) {
      if (t === 14) add('doubt', f, { x: f.x, y: f.y - 24, a: 0, cd: new Map(), n: new Map(), safe: new Set(), r: 0 });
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
      if (t !== 20) return;
      // blown at the nearest person in front; if there is nobody there he turns round
      const x = f.x + f.face * 4,
        y = f.y - 32,
        glow = sim.f.filter((o) => o.inv > 0),
        o =
          nearest(f, x, y, new Set([...glow, ...sim.f.filter((q) => (q.x - f.x) * f.face < -12)])) ||
          nearest(f, x, y, new Set(glow));
      if (o && (o.x - f.x) * f.face < -12) f.face = -f.face;
      const e = add('kiss', f, { x: f.x + f.face * 4, y, vx: f.face * KISS.speed, vy: 0, n: 0, wait: o ? 0 : 1 });
      if (o && (o.x - e.x) * f.face > 20) aim(e, o);
    },
  };
  sim.cast = (f, inp) => {
    const own = CAST[f.id]?.(f, f.t, inp);
    if (!own) f.vx *= 0.7;
    if (!f.dur) f.inv = Math.min(f.inv, SAFE); // the move ended itself early: so does the protection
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
    f.inv = Math.max(f.inv, S.dur + SAFE);
    // everything stops for the picture; when specials come one after another, the picture and the stop are both shorter
    const quick = sim.clock - lastCast < 180;
    emit('cast', { pid: f.pid, id: f.id, x: f.x, y: f.y, face: f.face, name: S.name, quick });
    sim.freeze = Math.max(sim.freeze, quick ? 14 : 26);
    lastCast = sim.clock;
  };
  sim.charge = (f, v) => {
    if (f.foe || sim.over || f.sp >= 1) return;
    f.sp = Math.min(1, f.sp + v);
    if (f.sp >= 1) emit('charged', { pid: f.pid, id: f.id, x: f.x, y: f.y });
  };

  // One question mark. The marks go by 18 steps apart and every pass has to count, so a hit only covers the few steps
  // that same pass takes. Each touch costs the same person a little less than the last.
  function doubtMark(e, i) {
    const by = e.by,
      x = e.x + Math.cos(e.a + i * 2.094) * e.r,
      y = e.y + Math.sin(e.a + i * 2.094) * e.r * 0.62,
      { dmg, kb, up, fade, gap } = DOUBT,
      // the shape of the drawn mark: a wide bowl (plus a few px, for the sleeves and elbows that stick out of the
      // 16 px body box) over a narrow stem
      boxes = [
        [x - 19, x + 18, y - 12, y + 3],
        [x - 10, x + 9, y + 3, y + 17],
      ];
    for (const o of [...sim.f]) {
      if (o === by || (sim.team && !o.foe === !by.foe) || e.t - e.cd.get(o) < gap) continue;
      if (!boxes.some(([x0, x1, y0, y1]) => x1 > o.x - 8 && x0 < o.x + 8 && y1 > o.y - 42 && y0 < o.y)) continue;
      const n = e.n.get(o) || 0;
      if (o.st === 'descend' || (playing(o) && o.inv > 0)) {
        // just back from heaven and can't be hurt yet: the mark glances off, and says so
        boom('glance', (x + o.x) / 2, Math.max(o.y - 40, Math.min(o.y - 4, y)), { first: !e.safe.has(o) });
        e.safe.add(o);
      } else if (!playing(o)) continue;
      else if (
        hit(o, { kind: 'special', dmg: dmg * fade ** n, kb, up, dir: Math.sign(o.x - e.x) || by.face, srcX: e.x, by, sp: true })
      )
        e.n.set(o, n + 1);
      e.cd.set(o, e.t);
    }
    // Goliath, lions and everything that breaks
    const once = new Set(sim.f);
    for (const [q, t] of e.cd) if (e.t - t < gap) once.add(q);
    const was = new Set(once);
    for (const [x0, x1, y0, y1] of boxes) area(e, x0, x1, y0, y1, { dmg: dmg * fade ** (e.n.get(sim.boss) || 0) }, once);
    for (const q of once)
      if (!was.has(q)) {
        e.cd.set(q, e.t);
        e.n.set(q, (e.n.get(q) || 0) + 1);
      }
  }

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
      for (const o of e.air.keys()) if (!playing(o)) e.air.delete(o); // back from heaven with fresh lungs
      const wet = sim.f.filter((o) => enemy(f, o) && o.y - 20 >= e.y);
      e.n = Math.max(e.n, wet.filter((o) => o.inv <= 0).length); // the most at once, so it never gets worse as people drown
      for (const o of wet) {
        // swimming: slow, floaty, and a fresh stroke every so often
        o.vx *= 0.94;
        o.vy = Math.min(1.7, o.vy * 0.97 - (o.ground ? 0 : 0.19));
        if (e.t % 22 === 0) o.jumps = Math.min(o.jumps, 1);
        let a = e.air.get(o);
        if (!a) e.air.set(o, (a = { left: FLOOD.air, gasps: FLOOD.gasps, under: false }));
        // head and shoulders come out for a gasp (and Peter can reach them there); too tired, and it stays under
        const cap = e.y + (a.gasps || !a.under ? 28 : 46);
        if (o.y < cap) {
          o.y = Math.min(o.y + 4, cap);
          o.vy = Math.max(0, o.vy);
        }
        const under = o.y - 34 >= e.y;
        if (!under && a.under) {
          a.gasps--;
          a.left = Math.min(FLOOD.air, Math.max(0, a.left) + FLOOD.gasp);
          boom('gasp', o.x, e.y);
        }
        a.under = under;
        if (!under || o.inv > 0 || a.left-- > 0 || -(a.left + 1) % FLOOD.every) continue;
        const d = FLOOD.dmg / e.n ** FLOOD.share;
        o.hp = Math.max(0, o.hp - d);
        o.flash = 4;
        o.last = { pid: f.pid, at: sim.clock, sp: true };
        f.dealt += d;
        sim.tally?.(f, o, d);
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
      e.r = e.t <= 20 ? e.t * 9.5 : Math.max(26, e.r - 8);
      // whoever the net touches is in it, whether it is flying out or being dragged back; the height is the net's own mouth
      if (e.t < 42)
        for (const o of sim.f) {
          const dx = (o.x - f.x) * e.d;
          if (
            enemy(f, o) &&
            o.inv <= 0 &&
            !o.chariot &&
            !e.got.includes(o) &&
            dx > -10 &&
            dx < 22 + e.r &&
            o.y > f.y - 60 &&
            o.y - 42 < f.y + 32
          )
            e.got.push(o);
        }
      if (e.t === 21) boom(e.got.length ? 'caught' : 'miss', hx + e.d * e.r, f.y - 20);
      e.got.forEach((o, i) =>
        hold(o, hx + e.d * Math.min(e.r, Math.max(26, Math.abs(o.x - hx))) + (i % 3) * 4 * e.d, f.y - 4 - (i % 4) * 7),
      );
      if (e.t < 46) return false;
      // reeled in: one big haul overhead. The net is wrapped right round them, so a shield is no help (it lands from behind)
      boom('haul', hx + e.d * 26, f.y - 20);
      for (const o of e.got)
        hit(o, {
          dmg: Math.max(NET.least, NET.dmg - NET.share * (e.got.length - 1)),
          kb: NET.kb,
          up: 1,
          dir: e.d,
          by: f,
          srcX: o.x - o.face,
          kind: 'special',
          heavy: true,
          sp: true,
        });
      area(
        e,
        Math.min(hx, hx + e.d * 40),
        Math.max(hx, hx + e.d * 40),
        f.y - 60,
        f.y,
        { dmg: 22, kb: 5, dir: e.d },
        new Set(e.got),
      );
      return true;
    },
    storm(e) {
      // A mark and a shaft of light show each bolt STORM.warn steps early, and then it does not move: walk out of it.
      // Next is whoever has been struck least, and nobody has two hanging over them at once.
      if (e.t >= 16 && e.n < STORM.bolts && e.t < STORM.last && e.t >= e.next) {
        const c = sim.f.filter((o) => enemy(e.by, o) && (e.seen.get(o) || 0) < STORM.aims && !e.marks.some((m) => m.o === o));
        c.sort((a, b) => (e.seen.get(a) || 0) - (e.seen.get(b) || 0) || Math.abs(a.x - e.x) - Math.abs(b.x - e.x));
        const o = c[0],
          b = sim.boss;
        if (o || b) {
          if (o) e.seen.set(o, (e.seen.get(o) || 0) + 1);
          // aimed a little ahead of someone running, so turning round is as good as running on
          const x = o ? o.x + Math.max(-2.5, Math.min(2.5, o.vx)) * STORM.lead : b.x;
          const m = { o, x: Math.max(L() + 8, Math.min(Rt() - 8, x)), y: floorY, t: 0 };
          e.marks.push(m);
          boom('mark', m.x, floorY);
          e.n++;
          e.next = e.t + STORM.gap;
        }
      }
      for (const m of [...e.marks])
        if (++m.t === STORM.warn) {
          boom('bolt', m.x, floorY);
          const once = new Set([...e.took].filter(([, n]) => n >= STORM.each).map(([o]) => o)),
            was = new Set(once);
          area(e, m.x - STORM.r, m.x + STORM.r, 0, floorY + 20, { dmg: STORM.dmg, kb: STORM.kb, up: 1.2, srcX: m.x }, once);
          for (const o of once) if (!was.has(o)) e.took.set(o, (e.took.get(o) || 0) + 1);
          m.o = null;
        } else if (m.t > STORM.warn + 10) e.marks.splice(e.marks.indexOf(m), 1);
      return !e.marks.length && (e.n >= STORM.bolts || e.t >= STORM.last);
    },
    eagle(e) {
      if (e.wait > 0) {
        e.wait--;
        return false;
      }
      e.x += e.d * 9;
      for (const [x0, x1, y0, y1] of [EAGLE.body, EAGLE.wings])
        e.n += area(e, e.x + (e.d > 0 ? x0 : -x1), e.x + (e.d > 0 ? x1 : -x0), e.y + y0, e.y + y1, {
          dmg: Math.max(EAGLE.least, EAGLE.dmg * EAGLE.tire ** e.n),
          kb: EAGLE.kb,
          up: 0.8,
          dir: e.d,
        });
      if ((e.d > 0 && e.x > W + 80) || (e.d < 0 && e.x < -80)) {
        if (++e.pass > 1) return true;
        e.d = -e.d;
        // comes back for whoever is left
        e.y = Math.max(70, Math.min(floorY, nearest(e.by, W / 2, e.y)?.y ?? e.y + EAGLE.up) - EAGLE.up);
        e.wait = EAGLE.back;
        e.hit = new Set();
        boom('screech', e.x, e.y);
      }
    },
    food(e) {
      e.x += e.vx;
      e.vy += 0.13;
      e.y += e.vy;
      const x0 = e.x - 8,
        x1 = e.x + 8,
        y0 = e.y - 6,
        y1 = e.y + 6,
        o = sim.f.find(
          (q) => enemy(e.by, q) && q.inv <= 0 && !e.hit.has(q) && x1 > q.x - 8 && x0 < q.x + 8 && y1 > q.y - 42 && y0 < q.y,
        );
      if (o) {
        // one mouth at a time, then it hops on to the next
        const n = e.fed.get(o) || 0,
          dir = Math.sign(e.vx);
        e.fed.set(o, n + 1);
        e.hit.add(o);
        hit(o, { dmg: FOOD.dmg[Math.min(n, 7)], kb: 2.8, up: 0.7, dir, srcX: e.by.x, by: e.by, kind: 'special', sp: true });
        boom('crumb', e.x, e.y);
        e.vy = -2.2;
        if (e.hit.size > FOOD.hops) return true;
      }
      const thing = new Set(sim.f);
      if (area(e, x0, x1, y0, y1, { dmg: 7, dir: Math.sign(e.vx) }, thing)) boom('crumb', e.x, e.y);
      return e.y > floorY + 60 || e.x < -20 || e.x > W + 20 || e.t > 120 || thing.size > sim.f.length;
    },
    tree(e) {
      // it stands on a floor that can tilt, sail or drop away
      const there = (q) => !q.gone && (sim.floor.includes(q) || sim.plats.includes(q));
      if (!there(e.on)) {
        const on = ground(e.x, e.y - 12);
        if (!on || on.y > e.y + 12) return true;
        e.on = on;
        e.dx = e.x - on.x;
      }
      e.x = e.on.x + e.dx;
      e.y = e.on.y;
      if (e.wait > 0) {
        e.wait--;
        e.t = 0;
        return false;
      }
      if (e.t === 1) boom('sprout', e.x, e.y);
      if (e.t <= FIG.live) {
        // the crown, the side branches and the trunk, as big as they are drawn
        const z = e.z,
          k = FIG.tall(e.t) * z,
          o = { dmg: 30 * z, kb: 5 * z, up: 1.5, heavy: true, dir: e.d, srcX: e.x },
          once = new Set([...e.hit, ...e.blocked]),
          was = new Map(sim.f.map((q) => [q, q.inv > 0 ? 'safe' : q.shield]));
        area(e, e.x - 15 * z, e.x + 15 * z, e.y - 88 * k, e.y - 46 * k, o, once);
        area(e, e.x - 27 * z, e.x + 27 * z, e.y - 72 * k, e.y - Math.min(48 * k, 40), o, once); // low enough for a head just under the leaves
        area(e, e.x - 6 * z, e.x + 6 * z, e.y - 46 * k, e.y, o, once);
        // one tree each. But one that went through somebody, or met their shield, doesn't count: the next can still have them
        for (const q of once)
          if (was.get(q) === 'safe') continue;
          else if (was.get(q) > q.shield && q.st === 'play') e.blocked.add(q);
          else if (!e.blocked.has(q)) e.hit.add(q);
      }
      if (e.t === FIG.live + 1) boom('wither', e.x, e.y);
      return e.t > FIG.gone;
    },
    doubt(e) {
      const f = e.by;
      if (!playing(f)) return true;
      e.x = f.x;
      e.y = f.y - 24;
      // Flying apart they cover up to 30 px a step, so that part is walked in halves.
      const n = e.t > 150 ? 2 : 1;
      for (let j = 0; j < n; j++) {
        e.a += 0.115 / n;
        e.r = Math.min(62, e.t * 2.2) + Math.max(0, e.t - 150 - (n - 1 - j) / n) * 6;
        for (let i = 0; i < 3; i++) doubtMark(e, i);
      }
      return e.t > 184;
    },
    bill(e, surf) {
      const { o } = e,
        f = e.by,
        boss = o === sim.boss;
      if (!e.at) {
        // following them. Nobody is let off for being fresh out of heaven: it waits until that wears off
        if (!(boss || playing(o)) || e.t > 200) return true;
        e.x = o.x;
        e.y = o.y - (boss ? 150 : 78);
        if (e.t < BILL.lock || o.inv > BILL.hang) return false;
        e.at = e.t;
        e.to = Math.min(400, ...surf.filter((s) => e.x > s.x && e.x < s.x + s.w && s.y >= o.y - 2).map((s) => s.y));
      }
      if (e.t < e.at + BILL.hang) return false;
      e.y = Math.min(e.to, e.y + BILL.fall);
      const was = new Map(sim.f.map((q) => [q, q.hp])),
        b = sim.boss,
        bhp = b?.hp,
        safe = sim.f.filter((q) => q.inv > 0 && !e.hit.has(q)); // passing through them doesn't settle their own bill
      let got = 0;
      area(e, e.x - BILL.r, e.x + BILL.r, e.y - BILL.h, e.y, { dmg: e.dmg, kb: 4.6, up: 1.2, srcX: e.x });
      for (const q of safe) e.hit.delete(q);
      for (const [q, hp] of was)
        if (q.hp < hp) {
          got++;
          boom('tax', q.x, q.y - 24, { tx: f.x, ty: f.y - 30 });
        }
      if (b && b.hp < bhp) {
        got += 3;
        boom('tax', b.x, b.y - 60, { tx: f.x, ty: f.y - 30 });
      }
      if (got && playing(f)) f.hp = Math.min(f.max, f.hp + got * BILL.heal);
      if (e.y < e.to) return false;
      if (e.to < 400) boom('stamped', e.x, e.to);
      return true;
    },
    mini(e, surf) {
      const o = nearest(e.by, e.x, e.y, e.hit); // whoever this one has not bitten yet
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
      // someone just back from heaven is left alone until they can be bitten
      const once = new Set([...e.hit, ...sim.f.filter((q) => q.inv > 0)]),
        was = new Set(once);
      if (area(e, e.x - 9, e.x + 9, e.y - 22, e.y, { dmg: MINI.dmg, kb: 3.5, up: 0.9, dir: e.d }, once)) {
        e.cool = 26;
        e.vx = -e.d * 3;
        e.vy = -3;
        e.hits++;
      }
      for (const q of once) if (!was.has(q)) e.hit.add(q);
      if (e.hits >= MINI.bites || (e.hits && !nearest(e.by, e.x, e.y, e.hit))) e.t = 999;
      if (e.t > 210 || e.y > 380) {
        if (e.y < 360) boom('poof', e.x, e.y - 10);
        return true;
      }
    },
    // Flies nose first and can only turn so fast: it follows someone who runs, but a jump at the right moment beats it.
    // It gets one pass at each person. Whoever it has gone past, or who is still glowing from heaven, it ignores.
    // After each kiss it hangs there a moment, then picks the next one: that pause is the next person's warning.
    kiss(e) {
      const glow = sim.f.filter((f) => f.inv > 0 && enemy(e.by, f) && !e.hit.has(f)),
        skip = new Set([...e.hit, ...glow]);
      if (e.wait) {
        if (--e.wait) return;
        const o = nearest(e.by, e.x, e.y, skip);
        if (!o) {
          e.wait = 1; // everyone left is glowing: hang there until one of them isn't
          return !glow.length || e.t > 200;
        }
        aim(e, o);
        e.t = 0;
      }
      for (const o of sim.boss ? [...sim.f, sim.boss] : sim.f) {
        const dx = o.x - e.x,
          dy = o.y - 24 - e.y,
          d = (dx * e.vx + dy * e.vy) / KISS.speed; // how far ahead of it they are
        if (d < 0) skip.add(o);
        if (d < -24 && Math.hypot(dx, dy) < KISS.near) e.hit.add(o);
      }
      const o = nearest(e.by, e.x, e.y, skip);
      if (o) aim(e, o, KISS.turn);
      e.x += e.vx;
      e.y += e.vy;
      const can = new Set([...e.hit, ...glow]);
      const n = area(
        e,
        e.x - 13,
        e.x + 13,
        e.y - 9,
        e.y + 9,
        { dmg: KISS.dmg - e.n * 4, kb: KISS.kb, up: 0.8, heavy: true, dir: Math.sign(e.vx) || 1 },
        can,
      );
      for (const q of can) if (!glow.includes(q)) e.hit.add(q);
      if (n) {
        boom('smooch', e.x, e.y);
        if (++e.n >= 3) return true;
        e.wait = KISS.wait;
      }
      return e.t > KISS.life || e.x < -20 || e.x > W + 20 || e.y < -20 || e.y > H + 20;
    },
  };
  return (surf) => {
    for (const e of [...fx]) {
      e.t++;
      if (STEP[e.k](e, surf)) fx.splice(fx.indexOf(e), 1);
    }
  };
}
