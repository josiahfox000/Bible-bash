// Is each special fair to a person? One caster against one victim who stands, mashes, or tries to get away.
//   node dev/dodge.mjs [ids|all] [tries per spot=2]        about a minute for all twelve
//   SRC=/path/to/other/src node dev/dodge.mjs              measure another copy of the game
//   LAG=18  steps before the victim reacts, counted after the freeze on the name card (a person has longer: the card is 26 more)
//   MORE=1  adds a line per special with every escape and every distance
// hit: share of casts that hurt the victim. dmg: health taken from a full bar. KO / KO40: share of casts that took a life from
// 100 health / from 40. "best way out" is the escape that got hurt least; if even that is hit often, a person cannot dodge it.
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const src = pathToFileURL(resolve(process.env.SRC || new URL('../src', import.meta.url).pathname) + '/').href;
const { createSim } = await import(src + 'core/sim.js');
const { KISS } = await import(src + 'core/specials.js');
if (process.env.KISS) Object.assign(KISS, JSON.parse(process.env.KISS)); // try other numbers without editing the game
const { IDS } = await import(src + 'core/roster.js');
const [who = 'all', tries = 2] = process.argv.slice(2);
const ids = who === 'all' ? IDS : who.split(',');
const LAG = +(process.env.LAG || 18);
const PLACES = ['golgotha', 'temple', 'babel', 'eden']; // a floor in pieces, a flat one, a narrow tower, a map of many heights

const on = (p, x) => x > p.x + 6 && x < p.x + p.w - 6;
const edges = (s) => [s.floor[0].x, s.floor.at(-1).x + s.floor.at(-1).w];
// get to a platform: walk under it, jump, jump again
function climb(s, me, c, top) {
  const P = s.plats.filter((p) => p.y < me.y - 10 && p.y > me.y - 118);
  const at = s.plats.find((p) => Math.abs(p.y - me.y) < 3 && on(p, me.x));
  if ((at && !top) || (me.ground && !P.length)) return { x: 0 };
  const gap = (p) => Math.max(0, Math.abs(p.x + p.w / 2 - me.x) - p.w / 2 + 14);
  c.to = me.ground || !c.to ? P.sort((a, b) => gap(a) - gap(b) || b.y - a.y)[0] : c.to;
  if (!c.to) return { x: 0 };
  const x = gap(c.to) > 0 ? Math.sign(c.to.x + c.to.w / 2 - me.x) : 0;
  return { x, j: gap(c.to) < 30 && (me.ground || (me.vy > -1 && me.jumps < 2 && me.y > c.to.y - 4)) };
}
const inside = (s, me, x) => {
  const [l, r] = edges(s);
  return (x < 0 && me.x < l + 24) || (x > 0 && me.x > r - 24) ? 0 : x;
};
const away = (s, me, by) => inside(s, me, Math.sign(me.x - by.x) || 1);
// what a sensible person tries. Each gives the stick and whether to press JUMP now.
const WAYS = {
  run: (s, me, by) => ({ x: away(s, me, by) }),
  jump: (s, me) => ({ x: 0, j: me.ground }),
  double: (s, me, by) => ({ x: away(s, me, by), j: me.ground || (me.jumps < 2 && me.vy > 0) }),
  level: (s, me, by, c) => {
    c.low ??= me.y > s.floor[0].y - 6; // from the floor go up one, from a platform drop to the floor
    if (c.low) return climb(s, me, c, false);
    return me.y > s.floor[0].y - 6 ? { x: away(s, me, by) } : { x: 0, d: 1 };
  },
  climb: (s, me, by, c) => climb(s, me, c, true),
  // keeps an eye on whatever is flying at them and double jumps over it as it arrives, a bit early or late each time
  watch: (s, me, by, c) => {
    const k = s.fx.find((e) => e.k === 'kiss');
    if (!k) return { x: 0 };
    c.lead ??= 11 + (((me.x * 7 + by.x * 13) % 14) | 0);
    const n = (Math.abs(k.x - me.x) - 21) / Math.max(1, Math.abs(k.vx));
    if (c.go === undefined && n <= c.lead && !k.wait) c.go = 0;
    if (c.go === undefined) return { x: 0 };
    c.go++;
    return { x: inside(s, me, Math.sign(k.x - me.x) || 1), j: c.go === 1 || (c.go > 12 && me.jumps < 2 && !me.ground) };
  },
  behind: (s, me, by, c) => {
    c.side ??= -by.face; // past him, jumping over, and on out the other side
    const past = (me.x - by.x) * c.side;
    return { x: past > 90 ? 0 : inside(s, me, c.side), j: me.ground && past < 0 && past > -50 };
  },
};
const REST = { x: 0, d: 0, j: 0, a: 0, s: 0 };
// everybody tries to get back to the stage once they are off it
function rescue(s, me) {
  const [l, r] = edges(s);
  if (me.x > l + 4 && me.x < r - 4 && me.y < s.floor[0].y + 4) return null;
  return { x: me.x < 320 ? 1 : -1, j: me.vy > 1.5 && me.jumps < 2 };
}
// vx/vy: where the victim stands. gap: how far off the caster is. way: 'stand' | 'mash' | one of WAYS
function trial(id, { map, vx, vy, bx, by: byY, way, hp, seed }) {
  const v = IDS.find((i) => i !== id);
  const s = createSim({
    map,
    seed,
    items: false,
    hazards: false,
    players: [id, v].map((i) => ({ pid: i, id: i, name: i })),
  });
  const [c, o] = s.f;
  Object.assign(c, { x: bx, y: byY, face: Math.sign(vx - bx) || 1, inv: 0 });
  Object.assign(o, { x: vx, y: vy, face: Math.sign(bx - vx) || 1, inv: 0, hp });
  const I = { [id]: { ...REST }, [v]: { ...REST } },
    mem = {};
  let dmg = 0,
    live = 0,
    calm = 0,
    t0 = 0,
    pad = 0;
  s.tally = (b, f, d) => b === c && f === o && (dmg += d);
  for (let i = 0; i < 4; i++) s.step(I);
  c.sp = 1;
  c.face = Math.sign(o.x - c.x) || 1;
  I[id].s++;
  for (let i = 0; i < 900; i++) {
    const frozen = s.freeze > 0;
    if (!frozen) live++;
    if (!frozen) {
      // the caster goes after the victim (this steers the whirlwind, the bread and the ring of question marks) but throws no punches
      const dx = o.x - c.x,
        ci = I[id],
        back = rescue(s, c);
      ci.x = back ? back.x : o.st === 'play' && Math.abs(dx) > 14 ? inside(s, c, Math.sign(dx)) : 0;
      ci.d = !back && o.y > c.y + 30 && Math.abs(dx) < 40 ? 1 : 0;
      if (back?.j || (c.ground && o.y < c.y - 30 && Math.abs(dx) < 60 && live % 20 === 0)) ci.j++;
      const vi = I[v];
      let w = rescue(s, o) || { x: 0 };
      if (!rescue(s, o)) {
        if (way === 'mash') {
          const far = Math.abs(dx) > 18;
          w = { x: far ? -Math.sign(dx) : Math.sign(-dx) !== o.face ? -Math.sign(dx) : 0 };
          if (live % 6 === 0) vi.a++;
          w.j = o.ground && c.y < o.y - 30 && Math.abs(dx) < 70 && live % 15 === 0;
          w.d = c.y > o.y + 30 && Math.abs(dx) < 70 ? 1 : 0;
        } else if (way !== 'stand' && live >= LAG && o.stun === 0) w = WAYS[way](s, o, c, mem);
      }
      vi.x = w.x;
      vi.d = w.d || 0;
      if (w.j && i > pad) {
        vi.j++;
        pad = i + 9; // a thumb, not a machine
      }
    }
    s.step(I);
    if (o.st !== 'play') return { hit: 1, dmg, ko: o.last?.sp ? 1 : 0, self: dmg ? 0 : 1 };
    calm = !s.fx.length && !c.dur && o.ground && !o.stun && !s.freeze ? calm + 1 : 0;
    if (live > 60 && calm > 12) break;
  }
  return { hit: dmg > 0 ? 1 : 0, dmg, ko: 0 };
}
const jit = (k, n) => (((k * 7919 + 13) % 101) / 100 - 0.5) * n;
// where the two of them can be. In plain view: level with each other at four distances, one above the other, both ways round.
function spots(kind) {
  const S = [];
  for (const map of PLACES) {
    const s = createSim({ map, seed: 1, items: false, hazards: false, players: [{ pid: 'a', id: IDS[0], name: 'a' }] });
    const F = s.floor[0].y,
      [l, r] = edges(s),
      low = s.plats[0];
    for (let k = 0; k < tries; k++) {
      const j = jit(k + map.length, 16),
        m = k & 1 ? -1 : 1, // mirror image
        X = (x) => 320 + m * (x - 320);
      if (kind === 'edge') {
        // the caster stands on the inside, the victim has their back to the drop
        for (const d of [18, 40, 70, 110]) S.push({ map, d, vx: X(l + 34 + j), vy: F, bx: X(l + 34 + j + d), by: F });
        continue;
      }
      for (const d of [30, 70, 130, 220]) S.push({ map, d, vx: X(320 + d / 2 + j), vy: F, bx: X(320 - d / 2 + j), by: F });
      const px = low.x + low.w / 2;
      S.push({ map, d: 'up', vx: X(px + j), vy: low.y, bx: X(px + 60 + j), by: F }); // victim on a platform
      S.push({ map, d: 'down', vx: X(px + 60 + j), vy: F, bx: X(px + j), by: low.y }); // caster on it
    }
    void r;
  }
  return S;
}
function run(id, S, way) {
  const T = { n: 0, hit: 0, dmg: 0, ko: 0, ko40: 0, most: 0, d: {} };
  S.forEach((p, i) => {
    const a = trial(id, { ...p, way, hp: 100, seed: 50 + i }),
      b = trial(id, { ...p, way, hp: 40, seed: 50 + i });
    T.n++;
    if (!a.self) {
      T.hit += a.hit;
      T.dmg += a.dmg;
      T.most = Math.max(T.most, a.dmg);
    }
    T.ko += a.ko;
    T.ko40 += b.ko;
    const q = (T.d[p.d] ||= [0, 0, 0]);
    q[0]++;
    q[1] += a.self ? 0 : a.hit;
    q[2] += a.self ? 0 : a.dmg;
  });
  return T;
}
const add = (L) => {
  const T = { n: 0, hit: 0, dmg: 0, ko: 0, ko40: 0, most: 0 };
  for (const q of L) {
    for (const k of ['n', 'hit', 'dmg', 'ko', 'ko40']) T[k] += q[k];
    T.most = Math.max(T.most, q.most);
  }
  return T;
};
const pc = (a, n) => String(Math.round((a / n) * 100)).padStart(3);
const cell = (t) => `${pc(t.hit, t.n)}% ${(t.dmg / t.n).toFixed(0).padStart(3)} ${pc(t.ko, t.n)} ${pc(t.ko40, t.n)}`;
const row = (a) => a.map((x, i) => String(x).padEnd([9, 18, 18, 18, 28, 23, 6][i])).join('| ');
if (process.argv[1].endsWith('dodge.mjs')) {
  const h = 'hit dmg KO KO40';
  console.log(row(['', 'stands still', 'mashes', 'gets away (avg)', 'best way out', 'smart caster, by edge', 'most']));
  console.log(row(['', h, h, h, h, h, 'dmg']));
  const plain = spots('plain'),
    edge = spots('edge');
  for (const id of ids) {
    const still = run(id, plain, 'stand'),
      mash = run(id, plain, 'mash');
    const E = Object.keys(WAYS).map((w) => [w, run(id, plain, w)]);
    const avg = add(E.map((q) => q[1]));
    const [name, best] = [...E].sort((a, b) => a[1].dmg - b[1].dmg || a[1].hit - b[1].hit)[0];
    // he knows his range: the distance that does the most, against someone doing any of the escapes or mashing
    const D = [...new Set(edge.map((p) => p.d))].map((d) => [
      d,
      add(['mash', 'run', 'double', 'behind'].map((w) => run(id, edge.filter((p) => p.d === d), w))), // prettier-ignore
    ]);
    const [d, smart] = D.sort((a, b) => b[1].dmg + b[1].ko * 60 - a[1].dmg - a[1].ko * 60)[0];
    const most = Math.max(still.most, mash.most, avg.most, smart.most).toFixed(0);
    console.log(row([id, cell(still), cell(mash), cell(avg), `${cell(best)} ${name}`, `${cell(smart)} @${d}`, most]));
    if (process.env.MORE) {
      console.log('    escapes: ' + E.map(([w, t]) => `${w} ${cell(t)}`).join('  '));
      const far = (t) => Object.entries(t.d).map(([k, q]) => `${k}: ${pc(q[1], q[0])}% ${(q[2] / q[0]).toFixed(0)}`).join('  '); // prettier-ignore
      console.log('    standing at ' + far(still));
      console.log('    mashing from ' + far(mash));
      console.log('    watching at ' + far(E.find((q) => q[0] === 'watch')[1]));
    }
  }
}
