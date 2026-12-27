// Bible Bash rules. Pure logic, 60 steps a second, no drawing. The TV runs it; tests run it headless.
import { STAGES, W, H } from './stages.js';
import { createWaves } from './waves.js';
import { createSpecials, FULL, ALIVE } from './specials.js';
import { HAZARDS, STRIKES, moreHazards } from './hazards.js';
export const HP = 100,
  STOCKS = 3,
  RESPAWN = 300,
  DESCEND = 120;
const GRAV = 0.32,
  RUNV = 2.5,
  JUMPV = 6.5;
export const WEAPONS = {
  fist: { wind: 3, active: 4, dur: 15, dmg: 6, kb: 3.1, reach: 21, top: 38, bot: 12 },
  sword: { rarity: 'common', w: 22, wind: 4, active: 5, dur: 21, dmg: 10, kb: 3.9, reach: 30, top: 50, bot: 2 },
  spear: { rarity: 'common', w: 18, wind: 4, active: 6, dur: 21, dmg: 9, kb: 3.5, reach: 47, top: 34, bot: 16 },
  bow: { rarity: 'common', w: 16, wind: 9, dur: 20, uses: 10 },
  shield: { rarity: 'common', w: 16, uses: 5 },
  jawbone: { rarity: 'uncommon', w: 12, wind: 16, active: 6, dur: 38, dmg: 24, kb: 7, reach: 34, top: 52, bot: 0, uses: 3 },
  trumpet: { rarity: 'rare', w: 8, wind: 10, dur: 32, dmg: 5, kb: 5, uses: 3 },
  staff: { rarity: 'super', w: 5, wind: 16, dur: 36, dmg: 12, kb: 5.8, uses: 3 },
  chariot: { rarity: 'legendary', w: 3, dmg: 22, kb: 6.2 },
  ark: { rarity: 'legendary', w: 0 },
};
export const PROPS = {
  // half-width, height, hits to break, how far it flies
  jar: { r: 7, h: 15, hp: 1, m: 1 },
  urn: { r: 8, h: 20, hp: 1, m: 1 },
  skull: { r: 6, h: 10, hp: 2, m: 1.3 },
  bucket: { r: 7, h: 12, hp: 2, m: 1.2 },
  crate: { r: 10, h: 19, hp: 3, m: 0.75, stand: 1 },
  barrel: { r: 9, h: 21, hp: 3, m: 0.9, stand: 1 },
  hay: { r: 13, h: 18, hp: 3, m: 0.6, stand: 1 },
  cage: { r: 9, h: 18, hp: 1, m: 0.7 },
  table: { r: 27, h: 23, hp: 1e9, m: 0, stand: 1 },
  coral: { r: 8, h: 17, hp: 1, m: 0.9 },
  bricks: { r: 11, h: 17, hp: 3, m: 0.6, stand: 1 },
  chest: { r: 11, h: 16, hp: 3, m: 0.8, stand: 1 },
  bones: { r: 9, h: 9, hp: 1, m: 1.1 },
  idol: { r: 7, h: 21, hp: 2, m: 0.9 },
  melon: { r: 8, h: 13, hp: 1, m: 1.1 },
  stump: { r: 11, h: 15, hp: 3, m: 0.7, stand: 1 },
};
export const FRUIT = { heal: 15, grow: 70 }; // health back, and steps until it is ripe
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createSim({ map, players, seed = Date.now(), items = true, hazards = true, team = false, specials = true }) {
  const R = rng(seed),
    S = STAGES[map];
  const rand = (a, b) => a + R() * (b - a);
  const sim = {
    map,
    team, // everyone against the Philistines
    won: false,
    clock: 0,
    freeze: 0,
    over: false,
    winner: null,
    ev: [],
    f: [],
    items: [],
    shots: [],
    waves: [],
    rings: [],
    props: [],
    beasts: [],
    hz: { kind: null, t: 0, next: 0 },
    dark: 0,
    rumble: 0,
    jesus: null,
    sea: 0, // 0..1, how far the Red Sea has closed in
    water: 0, // 0..1, how full the whale is
    mixed: false, // left is right
    lions: [],
    stone: null, // rolling across the tomb
    snake: null, // lunging across Eden
    falls: [], // pieces of Dagon's roof
    fruit: [],
    ship: null, // Leviathan's map: which ship, how it is tilting, and the one coming to help
    nid: 1,
  };
  // put the stage back to how it was drawn; k picks which of the two ships it is
  sim.refit = (k = 0) => {
    sim.floor = S.floor.map((s) => ({ ...s, dy: 0, gone: false }));
    sim.plats = S.plats.map((p) => ({ ...p }));
    if (map === 'leviathan') sim.ship = { k, half: 0, ang: 0, dy: 0, next: null, sunk: false };
  };
  sim.refit();
  const emit = (t, o = {}) => sim.ev.push({ t, ...o });
  const n = players.length;
  const fighter = (p, x, y, face) => ({
    pid: p.pid,
    id: p.id,
    name: p.name,
    x,
    y,
    vx: 0,
    vy: 0,
    face,
    hp: HP,
    max: HP,
    stocks: STOCKS,
    st: 'play',
    act: 'idle',
    t: 0,
    dur: 0,
    stun: 0,
    inv: 60,
    jumps: 0,
    ground: true,
    weapon: null,
    shield: 0,
    chariot: 0,
    side: 0,
    wait: 0,
    kos: 0,
    last: null,
    lj: null,
    la: null,
    bufA: 0,
    bufJ: 0,
    flip: 0,
    drop: 0,
    coy: 0,
    moving: false,
    hitset: null,
    cd: {},
    flash: 0,
    dealt: 0,
    sp: 0, // special bar, 0..1
    ls: null,
    bufS: 0,
    water: null, // the surface Peter is walking on
  });
  players.forEach((p, i) => {
    const x = n === 1 ? 320 : 110 + (420 * i) / (n - 1);
    sim.f.push(fighter(p, x, S.floor[0].y, x < 320 ? 1 : -1));
  });
  const addProp = (type, x, y, vy = 0) => {
    const p = {
      id: sim.nid++,
      type,
      x,
      y,
      hx: x,
      hy: y,
      vx: 0,
      vy,
      hp: PROPS[type].hp,
      rot: 0,
      vr: 0,
      fly: 0,
      by: null,
      born: sim.clock,
      ground: true,
    };
    sim.props.push(p);
    return p;
  };
  for (const [t, x, y] of S.props) addProp(t, x, y ?? S.floor[0].y);
  const back = []; // props waiting to come back
  let nextItem = 150,
    nextFruit = 200;
  let arks = [rand(1080, 2100)]; // early enough that short matches still get one
  if (R() < 0.5) arks.push(arks[0] + rand(1200, 2400));
  sim.hz.next = rand(780, 1200);
  if (team) arks = []; // touching it would only hurt your own side
  if (!items) {
    nextItem = Infinity;
    arks = [];
  }
  if (!hazards) sim.hz.next = Infinity;

  const alive = () => sim.f.filter((f) => f.st !== 'out' && !f.foe);
  sim.alive = alive;
  const playing = (f) => f.st === 'play';
  const firm = (q) => !q.gone && !q.doomed && !(sim.hz.kind === 'quake' && sim.hz.segs.includes(q)); // floor that is here to stay

  function surfaces() {
    const s = [];
    for (const q of sim.floor) if (!q.gone) s.push({ x: q.x, w: q.w, y: q.y, solid: 1 });
    for (const q of sim.plats) s.push(q);
    for (const p of sim.props)
      if (PROPS[p.type].stand && !p.fly)
        s.push({ x: p.x - PROPS[p.type].r, w: PROPS[p.type].r * 2, y: p.y - PROPS[p.type].h, prop: p });
    return s;
  }
  function land(o, oy, surf, r = 4, dropping = false, self = null) {
    // feet crossed a surface this step?
    if (o.vy < 0) return null;
    let best = null;
    for (const s of surf) {
      if (s.prop && s.prop === self) continue;
      if (dropping && !s.solid) continue;
      if (o.x + r > s.x && o.x - r < s.x + s.w && oy <= s.y + (s.tol || 0.01) && o.y >= s.y && (!best || s.y < best.y)) best = s;
    }
    return best;
  }

  function lose(f, how) {
    if (!playing(f) || sim.over) return;
    f.stocks--;
    f.sp *= 0.5; // staying alive is half the point
    f.weapon = null;
    f.shield = 0;
    f.chariot = 0;
    f.stun = 0;
    f.dur = 0;
    f.wait = RESPAWN;
    f.act = 'die';
    f.t = 0;
    f.st = 'dead';
    f.how = how;
    const k = f.last && sim.clock - f.last.at < 420 ? sim.f.find((q) => q.pid === f.last.pid) : null;
    if (k && k !== f) k.kos++;
    emit('ko', {
      how,
      x: clamp(f.x, 14, W - 14),
      y: Math.min(f.y, H),
      id: f.id,
      pid: f.pid,
      by: k && k !== f ? k.pid : null,
      stocks: f.stocks,
      foe: f.foe,
    });
    if (how === 'hp') {
      f.vx *= 0.5;
      f.vy = Math.min(f.vy, -2);
      sim.freeze = Math.max(sim.freeze, 5);
    }
    if (f.stocks <= 0) {
      f.st = how === 'hp' || how === 'ark' ? 'dying' : 'out';
      checkEnd();
      if (!sim.over && !team && alive().filter((q) => q.st !== 'dying').length === 2) emit('final');
    }
  }
  function end(winner, won = false) {
    sim.over = true;
    sim.winner = winner;
    sim.won = won;
    windDown();
    emit('finish', { pid: winner?.pid });
  }
  function checkEnd() {
    if (team) {
      if (!sim.over && sim.boss?.st !== 'dying' && !alive().some((q) => q.st !== 'dying')) end(null);
      return;
    }
    const a = sim.f.filter((q) => q.st !== 'out' && q.st !== 'dying');
    if (a.length <= 1 && !sim.over) end(a[0] || null);
  }

  // One place for all damage. src = where it came from, so the shield knows front from back.
  function hit(f, { dmg, kb, dir, up = 0.62, by = null, srcX, kind = 'hit', heavy = false, max = 11, sp = false }) {
    if (!playing(f) || f.inv > 0 || sim.over) return false;
    if (team && by && by !== f && !by.foe === !f.foe) return false; // no friendly fire
    if (by?.foe) dmg *= by.pow;
    const sx = srcX ?? f.x - dir;
    if (f.shield > 0 && Math.sign(sx - f.x || -dir) === f.face) {
      f.shield--;
      f.vx += dir * 1.4;
      emit(f.shield ? 'block' : 'shieldbreak', { x: f.x + f.face * 12, y: f.y - 24 });
      return 'block';
    }
    if (sim.dark > 0) dmg *= 1.25;
    const d = f.chariot ? dmg * 0.5 : dmg;
    f.hp = Math.max(0, f.hp - d);
    f.flash = 5;
    if (by) {
      f.last = { pid: by.pid, at: sim.clock, sp };
      by.dealt += d;
      if (sp) sim.tally?.(by, f, d);
      if (!sp && specials && by !== f) sim.charge(by, d / FULL); // a special doesn't pay for the next one
    }
    const k = Math.min(max, kb * (0.6 + 1.4 * (1 - f.hp / f.max)));
    if (!f.chariot) {
      f.vx = dir * k * 0.95;
      f.vy = -(k * up + 0.9);
      f.ground = false;
      f.stun = Math.round(8 + k * 2.8);
      // knocked out of a jawbone swing that was already landing: that swing still counts
      if (f.dur > 0 && f.wk === 'jawbone' && f.t >= f.wind && f.t < f.wind + WEAPONS.jawbone.active) use(f);
      f.act = 'hurt';
      f.t = 0;
      f.dur = 0;
    }
    emit(kind, { x: f.x, y: f.y - 24, k, heavy, dir, id: f.id });
    if (heavy) sim.freeze = Math.max(sim.freeze, 4);
    if (f.hp <= 0) lose(f, 'hp');
    return true;
  }
  function breakProp(p) {
    emit('break', { x: p.x, y: p.y - PROPS[p.type].h / 2, type: p.type });
    sim.props.splice(sim.props.indexOf(p), 1);
    back.push({ at: sim.clock + rand(900, 1500), type: p.type, x: p.hx, y: p.hy });
  }
  function hitProp(p, dir, pow, by) {
    if (p.type === 'table') {
      emit('thud', { x: p.x, y: p.y - 14 });
      return;
    }
    const q = PROPS[p.type];
    p.hp--;
    p.vx = dir * pow * q.m;
    p.vy = -pow * 0.55 * q.m - 1;
    p.vr = dir * pow * 4;
    p.fly = 60;
    p.by = by;
    p.hits = null;
    p.ground = false;
    if (p.hp <= 0) breakProp(p);
    else emit('thud', { x: p.x, y: p.y - 10 });
  }
  function strike(f, w, reach) {
    // melee swing: everything in the box
    const x0 = f.face > 0 ? f.x - 2 : f.x - reach,
      x1 = f.face > 0 ? f.x + reach : f.x + 2,
      y0 = f.y - w.top,
      y1 = f.y - w.bot;
    const jaw = f.wk === 'jawbone';
    for (const o of sim.f)
      if (o !== f && !f.hitset.has(o) && x1 > o.x - 8 && x0 < o.x + 8 && y1 > o.y - 42 && y0 < o.y) {
        f.hitset.add(o);
        hit(o, { dmg: w.dmg, kb: w.kb, dir: f.face, by: f, srcX: f.x, kind: f.wk === 'fist' ? 'punch' : 'slash', heavy: jaw });
      }
    for (const p of [...sim.props])
      if (
        !f.hitset.has(p) &&
        x1 > p.x - PROPS[p.type].r &&
        x0 < p.x + PROPS[p.type].r &&
        y1 > p.y - PROPS[p.type].h &&
        y0 < p.y
      ) {
        f.hitset.add(p);
        hitProp(p, f.face, jaw ? 9 : 4.5, f);
      }
    for (const s of [...sim.shots])
      if (s.by !== f && x1 > s.x && x0 < s.x && y1 > s.y && y0 < s.y) {
        sim.shots.splice(sim.shots.indexOf(s), 1);
        emit('block', { x: s.x, y: s.y });
      }
    if (sim.boss && !f.foe && !f.hitset.has(sim.boss) && sim.onBoss(x0, x1, y0, y1)) {
      f.hitset.add(sim.boss);
      if (sim.hurtBoss(w.dmg, f, f.face, f.y - 30) && jaw) sim.freeze = 4;
    }
    for (const L of sim.lions)
      if (!f.hitset.has(L) && x1 > L.x - 18 && x0 < L.x + 18 && y1 > L.y - 28 && y0 < L.y) {
        f.hitset.add(L);
        bopLion(L, f.face);
      }
  }
  // lions can't be killed, only told off
  function bopLion(L, dir) {
    if (L.st === 'out') return;
    Object.assign(L, { st: 'hurt', t: 0, vx: dir * 4.5, vy: -2.6 });
    emit('bop', { x: L.x, y: L.y - 16, dir });
  }
  function use(f) {
    const w = f.weapon;
    if (w && --w.uses <= 0) {
      emit('spent', { x: f.x, y: f.y - 30, type: w.type });
      f.weapon = null;
    }
  }

  function take(f, it) {
    sim.items.splice(sim.items.indexOf(it), 1);
    const T = it.type,
      r = WEAPONS[T].rarity;
    if (T === 'ark') {
      emit('ark', { x: f.x, y: f.y });
      f.last = null;
      f.hp = 0;
      lose(f, 'ark');
      return;
    }
    emit('pickup', { x: f.x, y: f.y - 24, type: T, rarity: r, pid: f.pid });
    if (T === 'shield') {
      f.shield = WEAPONS.shield.uses;
      return;
    }
    if (T === 'chariot') {
      f.weapon = null;
      f.chariot = 300;
      f.act = 'ride';
      f.t = 0;
      f.cd = {};
      return;
    }
    if (T === 'sword' && f.weapon?.type === 'sword') {
      f.weapon.lv = Math.min(6, f.weapon.lv + 1);
      emit('longer', { x: f.x, y: f.y - 40, lv: f.weapon.lv });
      return;
    }
    f.weapon = { type: T, uses: WEAPONS[T].uses ?? Infinity, lv: 1 };
  }
  function attack(f) {
    let best = null;
    for (const it of f.foe ? [] : sim.items)
      if (
        it.y > 0 &&
        Math.abs(it.x - f.x) < 18 &&
        it.y > f.y - 34 &&
        it.y < f.y + (f.ground ? 26 : 12) && // reach down past a table or crate you stand on
        it.age > 12 &&
        !(sim.over && it.type === 'ark') &&
        (!best || Math.abs(it.x - f.x) < Math.abs(best.x - f.x))
      )
        best = it;
    if (best) {
      f.act = 'idle';
      take(f, best);
      return;
    }
    f.wk = f.weapon?.type || 'fist';
    const w = WEAPONS[f.wk];
    f.hitset = new Set();
    f.t = 0;
    f.dur = w.dur;
    f.wind = w.wind;
    if (f.wk === 'fist') {
      f.act = f.side ? 'punchB' : 'punchF';
      f.side ^= 1;
    } else f.act = { sword: 'swing', jawbone: 'swing', spear: 'thrust', bow: 'bow', staff: 'slam', trumpet: 'blow' }[f.wk];
    if (f.ground && f.wk === 'fist') f.vx += f.face * 1.1;
    emit('swing', { wk: f.wk, x: f.x });
  }
  function act(f) {
    // attack timeline
    if (f.wk === 'special') {
      if (f.t >= f.dur) {
        f.act = 'idle';
        f.t = 0;
        f.dur = 0;
      }
      return;
    }
    const w = WEAPONS[f.wk],
      t = f.t;
    if (w.active && t >= w.wind && t < w.wind + w.active) strike(f, w, w.reach + (f.wk === 'sword' ? (f.weapon.lv - 1) * 10 : 0));
    if (f.wk === 'jawbone' && t === w.wind + w.active) use(f);
    if (t === w.wind) {
      if (f.wk === 'bow') {
        sim.shots.push({
          id: sim.nid++,
          x: f.x + f.face * 14,
          px: f.x + f.face * 9,
          y: f.y - 27,
          vx: f.face * 8.2,
          vy: -0.35,
          by: f,
          life: 90,
        });
        emit('shoot', { x: f.x, y: f.y - 27 });
        use(f);
      }
      if (f.wk === 'trumpet') {
        sim.rings.push({ x: f.x + f.face * 8, ox: f.x, d: f.face, y: f.y - 26, r: 6, by: f, hit: new Set([f]) });
        emit('trumpet', { x: f.x + f.face * 16, y: f.y - 30 });
        use(f);
      }
      if (f.wk === 'staff') {
        const once = new Set([f]); // shared, so nobody is caught by both walls
        for (const d of [-1, 1]) sim.waves.push({ x: f.x + d * 12, y: f.y, d, t: 0, by: f, hit: once });
        emit('water', { x: f.x, y: f.y });
        use(f);
      }
    }
    if (t >= f.dur) {
      f.act = 'idle';
      f.t = 0;
      f.dur = 0;
    }
  }

  function stepFighter(f, inp, surf) {
    f.t++;
    if (f.flash) f.flash--;
    if (f.flip > 0) f.flip = Math.max(0, f.flip - 1 / 22);
    if (f.lj === null) {
      f.lj = inp.j;
      f.la = inp.a;
      f.ls = inp.s || 0;
    }
    const s = inp.s ?? f.ls;
    if (s !== f.ls) {
      f.ls = s;
      f.bufS = 24;
    } else if (f.bufS) f.bufS--;
    if (inp.j !== f.lj) {
      f.lj = inp.j;
      f.bufJ = 8;
    } else if (f.bufJ) f.bufJ--;
    if (inp.a !== f.la) {
      f.la = inp.a;
      f.bufA = 10;
    } else if (f.bufA) f.bufA--;
    if (f.st === 'out') return;
    if (f.st === 'dying' || f.st === 'dead') {
      if (f.how === 'hp') {
        const oy = f.y;
        f.vy += GRAV;
        f.vx *= 0.94;
        f.x += f.vx;
        f.y += f.vy;
        const s = land(f, oy, surf);
        if (s) {
          f.y = s.y;
          f.vy = 0;
          f.vx *= 0.8;
        }
      }
      if (f.st === 'dying') {
        if (f.t > 80) f.st = 'out';
        return;
      }
      if (--f.wait <= 0) {
        f.st = 'descend';
        f.act = 'descend';
        f.t = 0;
        for (let i = 0; i < 80; i++) {
          f.x = rand(170, 470);
          if (sim.floor.some((q) => (i < 40 ? firm(q) : !q.gone) && f.x > q.x + 8 && f.x < q.x + q.w - 8)) break; // never drop in over a hole
        }
        f.y = 60;
        f.vx = f.vy = 0;
        f.hp = f.max;
        f.last = null;
        f.face = f.x < 320 ? 1 : -1;
        emit('heaven', { x: f.x });
      }
      return;
    }
    if (f.st === 'descend') {
      f.y = 60 + 60 * (f.t / DESCEND);
      f.x = clamp(f.x + inp.x * 1.2, 120, 520);
      if (f.t >= DESCEND) {
        f.st = 'play';
        f.act = 'idle';
        f.inv = 150;
        f.vy = 1;
        f.jumps = 1;
        f.ground = false;
        f.bufA = f.bufJ = 0;
      }
      return;
    }
    if (f.inv > 0) f.inv--;
    if (f.stun > 0) f.stun--;
    if (f.drop) f.drop--;
    if (f.coy) f.coy--;
    if (specials) sim.charge(f, 1 / ALIVE);
    const free = f.stun === 0;
    if (f.bufS && free && f.sp >= 1 && !f.chariot && !sim.over) {
      f.bufS = 0;
      sim.startSpecial(f);
    }
    const casting = f.dur > 0 && f.wk === 'special';
    const busy = f.dur > 0;
    if (f.chariot) {
      if (Math.abs(inp.x) > 0.3) f.face = Math.sign(inp.x);
      f.vx = clamp(f.vx + f.face * 0.42, -5.2, 5.2);
      f.chariot--;
      f.act = 'ride';
      for (const o of sim.f)
        if (o !== f && Math.abs(o.x - f.x - f.face * 6) < 28 && Math.abs(o.y - f.y) < 36 && !(f.cd[o.pid] > sim.clock)) {
          if (hit(o, { dmg: 22, kb: 6.2, dir: f.face, by: f, srcX: f.x, kind: 'burn', heavy: true }))
            f.cd[o.pid] = sim.clock + 32;
        }
      if (sim.onBoss?.(f.x - 24, f.x + 24, f.y - 30, f.y) && !(f.cd.boss > sim.clock)) {
        sim.hurtBoss(22, f, f.face, f.y - 20);
        f.cd.boss = sim.clock + 32;
      }
      for (const p of [...sim.props])
        if (Math.abs(p.x - f.x) < 26 && Math.abs(p.y - f.y) < 26 && !p.fly) {
          const k = 'p' + p.id;
          if (!(f.cd[k] > sim.clock)) hitProp(p, f.face, 7, f);
          f.cd[k] = sim.clock + 10;
        }
      if (!f.chariot) {
        f.act = 'idle';
        f.vx *= 0.3;
        emit('spent', { x: f.x, y: f.y - 16, type: 'chariot' });
      }
    } else if (free) {
      if (f.act === 'hurt') {
        f.act = 'idle';
        f.t = 0;
        f.jumps = Math.min(f.jumps, 1); // getting hit always leaves you one jump to fight your way back
      }
      const slow = busy && f.ground ? (f.wk === 'fist' ? 0.55 : 0.3) : 1;
      const want = inp.x * RUNV * slow;
      f.vx += clamp(want - f.vx, f.ground ? -0.5 : -0.24, f.ground ? 0.5 : 0.24);
      if (Math.abs(inp.x) > 0.2 && !busy) f.face = Math.sign(inp.x);
      f.moving = Math.abs(inp.x) > 0.2;
      if (f.bufA && !busy) {
        f.bufA = 0;
        attack(f);
        if (!playing(f)) return;
      }
    } else {
      f.vx *= f.ground ? 0.9 : 0.985;
      if (!f.ground) f.vx += inp.x * 0.05;
    }
    if (casting) sim.cast(f, inp);
    else if (free && f.bufJ && f.jumps < 2) {
      f.bufJ = 0;
      const air = !f.ground && !f.coy; // a few steps of grace after running off an edge
      f.coy = 0;
      f.vy = air ? -JUMPV * 0.95 : -JUMPV;
      f.ground = false;
      if (air) {
        f.jumps = 2;
        f.flip = 1;
      } else f.jumps = 1;
      emit(air ? 'djump' : 'jump', { x: f.x, y: f.y });
    }
    if (inp.d && f.ground && !f.drop && !casting) {
      f.drop = 12;
    }
    if (f.dur > 0 && !f.chariot && free) act(f);
    else if (!free) f.dur = 0;
    if (!playing(f)) return;
    let oy = f.y;
    const was = f.ground;
    f.vy = Math.min(8.5, f.vy + GRAV);
    f.x += f.vx;
    f.y += f.vy;
    // came up just short of the top: help the feet over the lip instead of throwing them back out
    for (const s of sim.floor)
      if (!s.gone && f.vy >= 0 && oy > s.y && oy <= s.y + 8 && f.x > s.x && f.x < s.x + s.w) oy = f.y = s.y;
    // cliff sides: you can't walk through the stage from below
    for (const s of sim.floor)
      if (!s.gone && f.y > s.y + 8 && oy > s.y + 2 && f.y - 30 < s.y + s.h && f.x + 7 > s.x && f.x - 7 < s.x + s.w) {
        const inner = sim.floor.some((q) => q !== s && !q.gone && Math.abs(q.x + q.w - s.x) < 1);
        const l = f.x < s.x + s.w / 2;
        const to = l ? s.x - 7 : s.x + s.w + 7;
        f.x = f.x > s.x && f.x < s.x + s.w ? to : f.x + clamp(to - f.x, -2.5, 2.5); // a shoulder brushing the wall eases out
        if (!inner || l) f.vx = 0;
      }
    let g = land(f, oy, surf, 6, f.drop > 0);
    // walking down a tilted deck: keep the feet on it
    if (!g && was && f.vy >= 0 && !f.drop && sim.ship?.half)
      g = surf
        .filter((s) => s.tol && s.y > f.y && s.y < f.y + 6 && f.x + 6 > s.x && f.x - 6 < s.x + s.w)
        .sort((a, b) => a.y - b.y)[0];
    if (g) {
      f.y = g.y;
      if (!was && f.vy > 3) emit('land', { x: f.x, y: f.y });
      if (f.stun > 0 && f.vy > 4) {
        f.vy *= -0.4;
        f.ground = false;
      } else {
        f.vy = 0;
        f.ground = true;
        f.jumps = 0;
        f.flip = 0;
      }
    } else {
      if (was && f.jumps === 0) {
        f.jumps = 1;
        if (!f.drop) f.coy = 6;
      }
      f.ground = false;
    }
    if (f.ground && free && !f.chariot)
      for (const p of sim.props) {
        const q = PROPS[p.type];
        if (
          p.type !== 'table' &&
          !p.fly &&
          Math.abs(p.y - f.y) < 4 &&
          Math.abs(p.x - f.x) < q.r + 7 &&
          Math.sign(p.x - f.x) === Math.sign(f.vx)
        ) {
          p.x += f.vx * 0.55;
          f.x -= f.vx * 0.45;
        }
      }
    if (f.dur === 0 && free && !f.chariot) {
      const a = f.ground ? (Math.abs(f.vx) > 0.5 && f.moving ? 'run' : 'idle') : f.vy < 0 ? 'jump' : 'fall';
      if (a !== f.act) {
        f.act = a;
        f.t = 0;
      }
    }
    if (f.y > H + 46 || f.x < -46 || f.x > W + 46) lose(f, 'fall');
  }

  function stepProps(surf) {
    for (const p of [...sim.props]) {
      const q = PROPS[p.type];
      const oy = p.y;
      p.vy = Math.min(9, p.vy + GRAV);
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      if (p.fly) {
        p.fly--;
        const sp = Math.hypot(p.vx, p.vy);
        if (sp > 2.5)
          for (const o of sim.f)
            if (o !== p.by && Math.abs(o.x - p.x) < q.r + 8 && p.y > o.y - 44 && p.y - q.h < o.y && !p.hits?.has(o)) {
              (p.hits ||= new Set()).add(o);
              const big = p.type === 'table';
              if (big && o.cd.table > sim.clock) continue; // one table each per flip, or nobody survives
              if (
                hit(o, {
                  dmg: big ? 25 : 8,
                  kb: big ? 5.8 : 3.6,
                  dir: Math.sign(p.vx) || 1,
                  by: p.by,
                  kind: 'thudhit',
                  heavy: big,
                })
              ) {
                if (big) {
                  o.cd.table = sim.clock + 150;
                  continue;
                }
                p.vx *= -0.3;
                if (--p.hp <= 0) {
                  breakProp(p);
                  break;
                }
              }
            }
        if (!sim.props.includes(p)) continue;
        if (sp > 2.5 && p.by && sim.onBoss?.(p.x - q.r, p.x + q.r, p.y - q.h, p.y) && !p.hits?.has(sim.boss)) {
          (p.hits ||= new Set()).add(sim.boss);
          sim.hurtBoss(8, p.by, Math.sign(p.vx) || 1, p.y - 8);
          p.vx *= -0.3;
        }
      }
      const g = p.type === 'table' && p.fly ? null : land(p, oy, surf, 3, false, p);
      if (g) {
        p.y = g.y;
        if (p.vy > 3.5 && p.type !== 'table') {
          p.vy *= -0.35;
          p.vr *= 0.5;
        } else {
          p.vy = 0;
          p.vr = 0;
          p.rot = 0;
          p.fly = 0;
          p.hits = null;
        }
        p.vx *= 0.82;
        if (Math.abs(p.vx) < 0.1) p.vx = 0;
      }
      if (p.y > H + 70 || p.x < -80 || p.x > W + 80) {
        sim.props.splice(sim.props.indexOf(p), 1);
        back.push({ at: sim.clock + (p.type === 'table' ? 600 : 1100), type: p.type, x: p.hx, y: p.hy });
      }
    }
    for (const b of [...back])
      if (sim.clock >= b.at && !sim.ship?.half && !(b.type === 'table' && sim.hz.kind)) {
        const seg = surf.some((s) => !s.prop && s.y === b.y && b.x > s.x && b.x < s.x + s.w);
        if (!seg) continue;
        back.splice(back.indexOf(b), 1);
        addProp(b.type, b.x, b.y);
        emit('poof', { x: b.x, y: b.y - 10 });
      }
  }
  function stepItems(surf) {
    const spots = () => {
      const s = [...sim.floor.filter(firm), ...sim.plats];
      const q = s[Math.floor(R() * s.length)];
      return [rand(q.x + 14, q.x + q.w - 14), q.y];
    };
    const put = (type) => {
      // leave room around other items, so FIGHT never grabs the ark by surprise
      let x, y;
      for (let i = 0; i < 20; i++) {
        [x, y] = spots();
        if (!sim.items.some((q) => Math.abs(q.x - x) < 36 && Math.abs(q.y - y) < 40)) break;
      }
      sim.items.push({ id: sim.nid++, type, x, y, vy: 0, age: 0, life: type === 'ark' ? 900 : 1300 });
      emit('spawn', { x, y: y - 12, type, rarity: WEAPONS[type].rarity });
    };
    sim.put = put;
    const calm = !sim.ship || !sim.hz.kind; // nothing new turns up on a ship that is being eaten
    if (calm && sim.clock >= nextItem) {
      const cnt = alive().length;
      nextItem = sim.clock + rand(170, 330) / (0.6 + cnt * 0.14);
      if (sim.items.length < 3 + cnt * 0.5) {
        const T = Object.entries(WEAPONS).filter(([, w]) => w.w);
        let r = R() * T.reduce((a, [, w]) => a + w.w, 0);
        for (const [k, w] of T)
          if ((r -= w.w) <= 0) {
            put(k);
            break;
          }
      }
    }
    if (calm && arks.length && sim.clock >= arks[0]) {
      arks.shift();
      put('ark');
    }
    for (const it of [...sim.items]) {
      it.age++;
      const oy = it.y;
      it.vy = Math.min(6, it.vy + GRAV);
      it.y += it.vy;
      const g = land(
        it,
        oy,
        surf.filter((s) => !s.prop),
        2,
      );
      if (g) {
        it.y = g.y;
        it.vy = 0;
      }
      if (it.age > it.life || it.y > H + 30) {
        sim.items.splice(sim.items.indexOf(it), 1);
        if (it.y < H) emit('poof', { x: it.x, y: it.y - 10 });
      }
    }
  }
  // Eden only: fruit grows on the trees, and touching a ripe one gives some health back
  function stepFruit() {
    if (!S.fruit || !items) return;
    const cnt = alive().length;
    if (sim.clock >= nextFruit) {
      nextFruit = sim.clock + rand(200, 340) / (0.7 + cnt * 0.1);
      const free = S.fruit.filter(([x, y]) => !sim.fruit.some((q) => q.x === x && q.y === y));
      if (sim.fruit.length < 2 + cnt / 3 && free.length) {
        const [x, y] = free[Math.floor(R() * free.length)];
        sim.fruit.push({ x, y, t: 0, k: Math.floor(R() * 4) });
      }
    }
    for (const q of [...sim.fruit]) {
      if (++q.t < FRUIT.grow) continue;
      const f = sim.f.find(
        (o) => playing(o) && !o.foe && o.hp < o.max && Math.abs(o.x - q.x) < 15 && q.y > o.y - 54 && q.y < o.y + 4,
      );
      if (!f) continue; // at full health you leave it for someone who needs it
      f.hp = Math.min(f.max, f.hp + FRUIT.heal);
      sim.fruit.splice(sim.fruit.indexOf(q), 1);
      emit('fruit', { x: q.x, y: q.y, k: q.k, pid: f.pid });
    }
  }
  function stepShots() {
    for (const s of [...sim.shots]) {
      const d = Math.sign(s.vx),
        from = s.px ?? s.x; // the first step sweeps out from the bow, so point blank hits
      s.px = null;
      s.x += s.vx;
      s.vy += 0.028;
      s.y += s.vy;
      let gone = --s.life <= 0 || s.x < -20 || s.x > W + 20;
      const x0 = Math.min(from, s.x) - 11,
        x1 = Math.max(from, s.x) + 11;
      for (const o of [...sim.f].sort((a, b) => (a.x - b.x) * d))
        if (!gone && o !== s.by && playing(o) && o.x > x0 && o.x < x1 && s.y > o.y - 43 && s.y < o.y) {
          if (hit(o, { dmg: 8, kb: 3.2, dir: d, by: s.by, kind: 'slash' })) gone = true;
        }
      if (!gone && !s.by?.foe && sim.onBoss?.(x0, x1, s.y - 1, s.y + 1)) gone = sim.hurtBoss(8, s.by, d, s.y);
      for (const L of sim.lions)
        if (!gone && L.x > x0 - 8 && L.x < x1 + 8 && s.y > L.y - 28 && s.y < L.y) {
          bopLion(L, d);
          gone = true;
        }
      for (const p of [...sim.props])
        if (!gone && Math.abs(p.x - s.x) < PROPS[p.type].r && s.y > p.y - PROPS[p.type].h && s.y < p.y) {
          hitProp(p, Math.sign(s.vx), 3, s.by);
          gone = true;
        }
      for (const q of sim.floor) if (!gone && !q.gone && s.y > q.y && s.x > q.x && s.x < q.x + q.w) gone = true;
      if (gone) sim.shots.splice(sim.shots.indexOf(s), 1);
    }
    for (const w of [...sim.waves]) {
      w.t++;
      w.x += w.d * 5;
      for (const o of sim.f)
        if (!w.hit.has(o) && Math.abs(o.x - w.x) < 18 && o.y > w.y - 54 && o.y - 40 < w.y) {
          w.hit.add(o);
          hit(o, { dmg: 12, kb: 5.8, dir: w.d, by: w.by, srcX: w.x - w.d * 20, kind: 'splash', heavy: true });
        }
      for (const p of [...sim.props])
        if (!w.hit.has(p) && Math.abs(p.x - w.x) < 18 && Math.abs(p.y - w.y) < 40) {
          w.hit.add(p);
          hitProp(p, w.d, 6, w.by);
        }
      if (sim.onBoss?.(w.x - 14, w.x + 14, w.y - 50, w.y) && !w.hit.has(sim.boss)) {
        w.hit.add(sim.boss);
        sim.hurtBoss(24, w.by, w.d, w.y - 30);
      }
      if (w.t > 30) sim.waves.splice(sim.waves.indexOf(w), 1);
    }
    for (const r of [...sim.rings]) {
      r.r += 6.5;
      for (const o of sim.f) {
        const dx = o.x - r.x,
          dy = o.y - 22 - r.y,
          d = Math.hypot(dx, dy);
        if (!r.hit.has(o) && d < r.r + 10) {
          r.hit.add(o);
          hit(o, { dmg: 5, kb: 5, dir: Math.sign(o.x - r.ox) || r.d, up: 0.5, by: r.by, kind: 'blast' });
        }
      }
      for (const p of [...sim.props])
        if (!r.hit.has(p) && Math.hypot(p.x - r.x, p.y - 8 - r.y) < r.r + 6) {
          r.hit.add(p);
          hitProp(p, Math.sign(p.x - r.ox) || r.d, 5, r.by);
        }
      if (sim.onBoss?.(r.x - r.r, r.x + r.r, r.y - r.r, r.y + r.r) && !r.hit.has(sim.boss)) {
        r.hit.add(sim.boss);
        sim.hurtBoss(20, r.by, r.d, r.y);
      }
      if (r.r > 104) sim.rings.splice(sim.rings.indexOf(r), 1);
    }
  }

  function start(kind) {
    const h = sim.hz;
    if (sim.ship?.half) sim.refit(sim.ship.k);
    h.kind = kind;
    h.t = 0;
    h.dir = R() < 0.5 ? 1 : -1;
    emit('warn', { kind, dir: h.dir });
    if (kind === 'quake') {
      const c = sim.floor.filter((s) => s.can).sort(() => R() - 0.5);
      h.segs = c.slice(0, R() < 0.5 ? 1 : 2);
    }
  }
  sim.startHazard = start;
  const done = () => {
    sim.hz.kind = null;
    sim.hz.next = sim.clock + rand(900, 1500);
  };
  // The match just ended: cancel a hazard that has not struck yet, lift the darkness, let the rest run out.
  function windDown() {
    const h = sim.hz;
    if (h.kind === 'dark' && h.t >= 60) h.t = Math.max(h.t, 540);
    else if (h.t < { quake: 160, dark: 60, tables: 90, stampede: 130, ...STRIKES }[h.kind]) h.kind = null;
    sim.mixed = false;
    sim.rumble = 0;
  }
  // Clear the stage for the winner's moment.
  sim.calm = () => {
    if (sim.ship && (sim.ship.half || sim.hz.kind)) {
      sim.refit(sim.ship.k);
      if (sim.winner) sim.winner.ground = false; // the screen puts them somewhere dry
    }
    sim.hz.kind = null;
    sim.dark = sim.rumble = 0;
    sim.jesus = null;
    sim.beasts.length = sim.lions.length = sim.falls.length = 0;
    sim.stone = sim.snake = null;
    sim.boss = null;
    sim.fx.length = 0;
    for (const f of sim.f) f.water = null;
    if (sim.shocks) sim.shocks.length = 0;
    sim.sea = sim.water = 0;
    sim.mixed = false;
  };
  function stepHazard() {
    const h = sim.hz;
    sim.rumble = 0;
    if (!h.kind) {
      if (!sim.over && sim.clock >= h.next) start(HAZARDS[map][Math.floor(R() * HAZARDS[map].length)]);
      return;
    }
    const t = ++h.t;
    if (h.kind === 'quake') {
      if (t < 160) sim.rumble = (t / 160) * 2.2;
      if (t === 160) {
        h.segs.forEach((s) => {
          s.gone = true;
          s.vy = 0;
        });
        emit('crack', { segs: h.segs.map((s) => s.x + s.w / 2) });
      }
      if (t > 160 && t < 740)
        for (const s of h.segs) {
          s.vy += 0.2;
          s.dy = Math.min(170, s.dy + s.vy);
        }
      if (t >= 740) {
        for (const s of h.segs) {
          s.dy = 170 * Math.max(0, 1 - (t - 740) / 20);
          // the rising slab carries up anyone still in the hole
          for (const f of sim.f)
            if (playing(f) && f.x > s.x && f.x < s.x + s.w && f.y > s.y + s.dy) {
              f.y = s.y + s.dy;
              f.vy = t === 760 ? -7 : 0;
            }
        }
        sim.rumble = 1;
      }
      if (t === 760) {
        for (const s of h.segs) {
          s.dy = 0;
          s.gone = false;
        }
        emit('slab', { segs: h.segs.map((s) => s.x + s.w / 2) });
        done();
      }
    } else if (h.kind === 'dark') {
      sim.dark = t < 60 ? 0 : 1;
      if (t === 60) emit('darkfall');
      if (t >= 560) {
        sim.dark = 0;
        done();
      }
    } else if (h.kind === 'tables') {
      if (t === 90) {
        sim.jesus = { x: h.dir > 0 ? -30 : W + 30, d: h.dir, y: S.floor[0].y, flip: 0 };
        emit('jesus');
      }
      const J = sim.jesus;
      if (J) {
        if (J.flip > 0) J.flip--;
        else J.x += J.d * 4.2;
        for (const p of sim.props)
          if (p.type === 'table' && !p.fly && Math.abs(p.x - J.x) < 24 && !J.flip) {
            p.fly = 400;
            p.vx = J.d * rand(3.5, 6);
            p.vy = -rand(5.5, 8);
            p.vr = J.d * rand(8, 14);
            J.flip = 16;
            emit('flip', { x: p.x, y: p.y - 20, dir: J.d });
          }
        if (J.x < -40 || J.x > W + 40) {
          sim.jesus = null;
          done();
        }
      }
    } else if (h.kind === 'stampede') {
      if (t === 130) {
        emit('stampede', { dir: h.dir });
        const K = ['sheep', 'cow', 'donkey'];
        let x = h.dir > 0 ? -30 : W + 30;
        for (let i = 0; i < 6; i++) {
          const k = K[Math.floor(R() * 3)];
          sim.beasts.push({ k, x, y: S.floor[0].y, d: h.dir, ph: R() * 10 });
          x -= h.dir * rand(22, 30);
        }
      }
      sim.rumble = t > 110 ? 1.2 : 0;
      for (const b of [...sim.beasts]) {
        b.x += b.d * 6.2;
        const ht = b.k === 'sheep' ? 18 : 24;
        for (const o of sim.f)
          if (playing(o) && Math.abs(o.x - b.x) < 17 && o.y > b.y - ht + 4 && o.y < b.y + 12 && !(o.cd.st > sim.clock)) {
            o.cd.st = sim.clock + 7;
            hit(o, { dmg: 30, kb: 3, dir: b.d, up: 1.2, srcX: b.x - b.d * 20, kind: 'trample', heavy: false });
          }
        for (const p of [...sim.props]) if (Math.abs(p.x - b.x) < 18 && Math.abs(p.y - b.y) < 6 && !p.fly) breakProp(p); // trampled flat, not thrown at whoever is jumping
        if ((b.x < -240 && b.d < 0) || (b.x > W + 240 && b.d > 0)) sim.beasts.splice(sim.beasts.indexOf(b), 1);
      }
      if (t > 140 && !sim.beasts.length) done();
    } else more[h.kind](t);
    if (sim.over) sim.mixed = false;
  }

  // a new ship comes with its own crates and barrels
  const restock = () => back.forEach((b) => (b.at = Math.min(b.at, sim.clock + rand(20, 160))));
  const more = moreHazards(sim, { hit, emit, R, playing, done, breakProp, lose, PROPS, surfaces, restock });
  const stepWaves = team && createWaves(sim, { hit, emit, R, playing, fighter, hitProp, breakProp, end });
  const stepSpecials = createSpecials(sim, { hit, lose, emit, playing, hitProp, bopLion, land, PROPS });
  if (!specials) sim.charge = () => {}; // hitting Goliath must not fill it either
  const NONE = { x: 0, d: 0, j: 0, a: 0 };
  sim.step = (inputs) => {
    if (sim.freeze > 0) {
      sim.freeze--;
      return;
    }
    sim.clock++;
    stepHazard();
    if (team) stepWaves();
    const surf = surfaces(); // after the hazard, so a slab that just came back can be stood on
    for (const f of sim.f) {
      const inp = inputs[f.pid] || f.brain?.(sim) || (f.lj === null ? NONE : { x: 0, d: 0, j: f.lj, a: f.la });
      stepFighter(f, sim.mixed ? { ...inp, x: -inp.x } : inp, f.water ? [...surf, f.water] : surf);
    }
    stepProps(surf);
    if (!sim.over) {
      stepItems(surf);
      stepFruit();
    }
    stepShots();
    stepSpecials(surf);
  };
  sim.remove = (pid) => {
    const f = sim.f.find((q) => q.pid === pid);
    if (!f || f.st === 'out') return;
    const seen = f.st === 'play';
    f.st = 'out';
    f.stocks = 0;
    f.gone = true;
    if (seen) emit('vanish', { x: f.x, y: f.y - 20 });
    checkEnd();
  };
  sim.drain = () => {
    const e = sim.ev;
    sim.ev = [];
    return e;
  };
  return sim;
}
