// Team mode: three waves of Philistines, then Goliath. Pure logic, called once per step by sim.js.
import { createBot } from './bot.js';
import { W } from './stages.js';
import { FULL } from './specials.js';
export const WAVES = 3;
export const BOSS = { r: 26, h: 112, reach: 104, top: 152 }; // half-width and height of Goliath, and how far the club goes
const KITS = [
  ['fist', 'sword', 'fist'],
  ['sword', 'spear', 'sword+'],
  ['spear', 'sword+', 'bow', 'sword'],
];
export const waveSize = (w, n) => Math.round(2 + w * (1 + n / 4) + n * 1.5);
export function createWaves(sim, { hit, emit, R, playing, fighter, hitProp, breakProp, end }) {
  const heroes = () => sim.f.filter((f) => !f.foe && !f.gone);
  const n0 = sim.f.length;
  const T = { st: 'rest', t: 0, wait: 100, queue: 0, next: 0, id: 1 };
  sim.wave = 0; // 1..3, then 4 = Goliath
  sim.left = 0; // Philistines still to beat in this wave
  sim.shocks = [];
  sim.boss = null;
  const F = () => ({ x: sim.floor[0].x, r: sim.floor.at(-1).x + sim.floor.at(-1).w, y: sim.floor[0].y });

  function spawn() {
    const w = sim.wave - 1,
      kit = KITS[w][Math.floor(R() * KITS[w].length)],
      s = sim.floor.filter((q) => !q.gone),
      L = R() < 0.5,
      q = L ? s[0] : s.at(-1);
    const x = L ? q.x + 18 + R() * 40 : q.x + q.w - 18 - R() * 40;
    const f = fighter({ pid: 'foe' + T.id++, id: 'phil' + (1 + Math.floor(R() * 3)), name: '' }, x, -30, L ? 1 : -1);
    const type = kit.replace('+', '');
    Object.assign(f, {
      foe: true,
      ground: false,
      jumps: 1,
      stocks: 1,
      max: 24 + w * 8,
      hp: 24 + w * 8,
      pow: 0.5 + w * 0.08,
      inv: 30,
      weapon: type === 'fist' ? null : { type, uses: Infinity, lv: 1 },
      shield: kit.endsWith('+') ? 2 : 0,
    });
    f.brain = createBot(f.pid, R, { foe: true, lag: 20 - w * 3, aggro: 0.36 + w * 0.06, speed: 0.66 + w * 0.09 });
    sim.f.push(f);
    emit('foe', { x });
  }
  // a breather between waves: heal up, and anyone knocked out gets one more life
  function regroup() {
    for (const f of heroes()) {
      if (f.st === 'play') f.hp = Math.min(f.max, f.hp + 40);
      if (f.st === 'out' || f.st === 'dying') {
        f.stocks = 1;
        f.st = 'dead';
        f.how = 'back';
        f.wait = 1;
      }
    }
  }

  // ---------- Goliath
  function enter() {
    const f = F(),
      max = 120 + n0 * 290;
    sim.boss = {
      x: 320,
      y: -40,
      vx: 0,
      vy: 0,
      d: 1,
      st: 'drop',
      act: 'fall',
      t: 0,
      wind: 0,
      hp: max,
      max,
      cool: 60,
      walk: 0,
      flash: 0,
      cd: {},
    };
    sim.boss.floor = f.y;
    emit('goliath');
  }
  sim.hurtBoss = (dmg, by, dir, y, sp = false) => {
    const b = sim.boss;
    if (!b || b.st === 'drop' || b.st === 'dying' || sim.over || by?.foe) return false;
    b.hp = Math.max(0, b.hp - dmg);
    b.flash ||= 14; // a crowd hitting him must not turn him solid white
    if (by) by.dealt += dmg;
    if (by && !sp) sim.charge(by, dmg / FULL);
    emit('bosshit', { x: b.x - dir * 14, y: Math.max(b.y - BOSS.h + 8, Math.min(b.y - 8, y ?? b.y - 50)), dmg, dir });
    if (!b.rage && b.hp <= b.max / 2 && b.hp > 0) {
      b.rage = true;
      emit('rage');
    }
    if (b.hp <= 0) {
      Object.assign(b, { st: 'dying', act: 'hurt', t: 0, vx: 0 });
      sim.shocks.length = 0;
      emit('stone', { x: b.x, y: b.y - BOSS.h + 10 });
    }
    return true;
  };
  sim.onBoss = (x0, x1, y0, y1) => {
    const b = sim.boss;
    return !!b && b.st !== 'dying' && x1 > b.x - BOSS.r && x0 < b.x + BOSS.r && y1 > b.y - BOSS.h && y0 < b.y;
  };
  function stomp(b, dmg) {
    const once = new Set();
    for (const f of sim.f)
      if (playing(f) && Math.abs(f.x - b.x - b.d * (b.st === 'slam' ? 50 : 0)) < 46 && f.y > b.y - 60) {
        once.add(f);
        hit(f, { dmg, kb: 6, max: 13, dir: Math.sign(f.x - b.x) || b.d, up: 1, srcX: b.x, kind: 'thudhit', heavy: true });
      }
    const x = b.x + (b.st === 'slam' ? b.d * 60 : 0);
    for (const d of [-1, 1]) sim.shocks.push({ x: x + d * 14, d, t: 0, y: b.y, hit: once });
    emit('stomp', { x, y: b.y });
  }
  function swing(b) {
    const x0 = Math.min(b.x - b.d * 12, b.x + b.d * BOSS.reach),
      x1 = Math.max(b.x - b.d * 12, b.x + b.d * BOSS.reach);
    for (const f of sim.f)
      if (playing(f) && !b.hit.has(f) && f.x > x0 - 6 && f.x < x1 + 6 && f.y > b.y - BOSS.top + 42 && f.y - 44 < b.y) {
        b.hit.add(f);
        hit(f, { dmg: 22, kb: 9.5, max: 14, dir: b.d, up: 0.6, srcX: b.x, kind: 'club', heavy: true });
      }
    for (const p of [...sim.props])
      if (!b.hit.has(p) && p.x > x0 && p.x < x1 && p.y > b.y - 110) {
        b.hit.add(p);
        hitProp(p, b.d, 9, null);
      }
  }
  const go = (b, st, o = {}) => Object.assign(b, { st, t: 0, ...o });
  function stepBoss(b) {
    b.t++;
    if (b.flash) b.flash--;
    if (b.cool) b.cool--;
    const f = F(),
      fast = b.rage ? 0.74 : 1,
      flying = b.st === 'drop' || b.st === 'leap';
    if (flying) {
      b.vy += 0.32;
      b.x += b.vx;
      b.y += b.vy;
      b.act = b.vy < 0 ? 'jump' : 'fall';
      if (b.y >= f.y && b.vy > 0) {
        b.y = f.y;
        b.vx = b.vy = 0;
        stomp(b, 14);
        go(b, 'rest', { act: 'slam', wind: 0, dur: 34 });
      }
    } else if (b.st === 'dying') {
      if (b.t === 34) Object.assign(b, { act: 'die' });
      if (b.t === 74) emit('stomp', { x: b.x, y: b.y });
      if (b.t === 78) emit('fallen');
      if (b.t >= 170) {
        const best = heroes().sort((a, c) => c.dealt - a.dealt)[0];
        end(best || null, true);
      }
    } else if (b.st === 'rest') {
      if (b.t >= b.dur) go(b, 'walk');
    } else if (b.st === 'swing') {
      if (b.t === b.wind) emit('clubswing', { x: b.x + b.d * 40, y: b.y - 50 });
      if (b.t >= b.wind && b.t < b.wind + 8) swing(b);
      if (b.t >= b.wind + 34 * fast) go(b, 'walk', { cool: Math.round(46 * fast) });
    } else if (b.st === 'slam') {
      if (b.t === b.wind) stomp(b, 20);
      if (b.t >= b.wind + 46 * fast) go(b, 'walk', { cool: Math.round(50 * fast) });
    } else if (b.st === 'crouch') {
      if (b.t >= 30) {
        go(b, 'leap', { vy: -8.8, vx: Math.max(-5, Math.min(5, (b.to - b.x) / 55)) });
        emit('leap', { x: b.x, y: b.y });
      }
    } else {
      // walk: pick someone, close in, choose an attack
      let o = null;
      for (const q of sim.f) if (!q.foe && playing(q) && (!o || Math.abs(q.x - b.x) < Math.abs(o.x - b.x))) o = q;
      if (!o || sim.over) {
        b.act = 'idle';
        return;
      }
      b.walk++;
      const dx = o.x - b.x,
        near = Math.abs(dx) < 78;
      if (Math.abs(dx) > 14) b.d = Math.sign(dx);
      b.act = near ? 'idle' : 'run';
      if (!near) b.x += b.d * (b.rage ? 1.45 : 0.95);
      if (!b.cool && near) {
        if (R() < 0.36) go(b, 'slam', { act: 'slam', wind: Math.round(40 * fast) });
        else go(b, 'swing', { act: 'swing', wind: Math.round(38 * fast), hit: new Set() });
        b.walk = 0;
        emit('windup', { x: b.x, y: b.y });
      } else if (!b.cool && (b.walk > 170 || (Math.abs(dx) > 210 && R() < 0.02))) {
        b.walk = 0;
        go(b, 'crouch', { act: 'slam', wind: 0, to: o.x });
      }
    }
    b.x = Math.max(f.x + 24, Math.min(f.r - 24, b.x));
    // he does not walk around the furniture
    if (b.st !== 'dying' && b.st !== 'drop')
      for (const p of [...sim.props])
        if (p.type !== 'table' && !p.fly && Math.abs(p.x - b.x) < 22 && p.y > b.y - 6 && b.y > f.y - 20) breakProp(p);
  }
  function stepShocks() {
    const f = F();
    for (const s of [...sim.shocks]) {
      s.t++;
      s.x += s.d * 4.1;
      for (const o of sim.f)
        if (playing(o) && !s.hit.has(o) && Math.abs(o.x - s.x) < 13 && o.y > s.y - 14 && o.y < s.y + 12) {
          s.hit.add(o);
          hit(o, { dmg: 10, kb: 4, dir: s.d, up: 1.1, srcX: s.x - s.d * 20, kind: 'trample' });
        }
      if (s.t > 58 || s.x < f.x || s.x > f.r) sim.shocks.splice(sim.shocks.indexOf(s), 1);
    }
  }

  return function step() {
    for (let i = sim.f.length - 1; i >= 0; i--) if (sim.f[i].foe && sim.f[i].st === 'out') sim.f.splice(i, 1);
    if (sim.boss) stepBoss(sim.boss);
    stepShocks();
    if (sim.over) return;
    const live = sim.f.filter((f) => f.foe && f.st === 'play').length;
    sim.left = T.queue + live;
    if (T.st === 'rest') {
      if (sim.wave === WAVES) sim.hz.next = Infinity; // Goliath is hazard enough
      if (++T.t < T.wait || (sim.wave === WAVES && sim.hz.kind)) return;
      sim.wave++;
      if (sim.wave > WAVES) {
        T.st = 'boss';
        enter();
        return;
      }
      T.st = 'wave';
      T.queue = waveSize(sim.wave - 1, n0);
      T.next = sim.clock + 40;
      emit('wave', { n: sim.wave });
    } else if (T.st === 'wave') {
      if (T.queue && sim.clock >= T.next && sim.hz.kind !== 'devour' && live < Math.min(10, 2 + n0)) {
        T.queue--;
        T.next = sim.clock + 26 + R() * 40;
        spawn();
      }
      if (!T.queue && !live) {
        T.st = 'rest';
        T.t = 0;
        T.wait = sim.wave === WAVES ? 270 : 210;
        emit('clear', { n: sim.wave });
        regroup();
      }
    }
  };
}
