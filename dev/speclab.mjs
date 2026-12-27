// How strong is each special? Drops one charged special at a time into ordinary CPU fights on every map.
//   node dev/speclab.mjs [ids|all] [casts per cell=60] [player counts=2,4,8,12]
// dmg: health taken per cast. hit: how many different people it touched. KO: lives it took (including falls it caused).
// miss: casts that touched nobody. most: the most health one cast took from one person.
import { createSim } from '../src/core/sim.js';
import { createBot } from '../src/core/bot.js';
import { IDS, MAPS } from '../src/core/roster.js';
const [who = 'all', want = 60, counts = '2,4,8,12'] = process.argv.slice(2);
const ids = who === 'all' ? IDS : who.split(',');
export function lab(id, n, casts, seed0 = 0) {
  const T = { casts: 0, dmg: 0, hit: 0, ko: 0, miss: 0, most: 0 };
  for (let k = 0; T.casts < casts && k < casts * 6; k++) {
    let q = (((k + seed0) * 7919 + n * 101 + 7) * 48271) % 2147483647;
    const R = () => (q = (q * 16807) % 2147483647) / 2147483647;
    const rest = IDS.filter((i) => i !== id).sort(() => R() - 0.5);
    const cast = [id, ...rest.slice(0, n - 1)];
    const s = createSim({ map: MAPS[k % MAPS.length].id, seed: k + 50, players: cast.map((i) => ({ pid: i, id: i, name: i })) });
    const B = cast.map((i) => [i, createBot(i, R)]);
    const me = s.f[0];
    let cur = null;
    s.tally = (by, o, d) => {
      if (by === me && cur) cur.got.set(o, (cur.got.get(o) || 0) + d);
    };
    const close = () => {
      const v = [...cur.got.values()];
      T.casts++;
      T.dmg += v.reduce((a, b) => a + b, 0);
      T.hit += v.length;
      T.ko += cur.ko;
      if (!v.length) T.miss++;
      T.most = Math.max(T.most, ...v, 0);
      cur = null;
    };
    for (let i = 0; i < 5400 && !s.over; i++) {
      for (const f of s.f) if (f !== me || cur || i < 400) f.sp = 0;
      if (!cur && i >= 400) me.sp = 1;
      const inp = {};
      for (const [p, b] of B) inp[p] = { ...b(s) };
      const alive = new Map(s.f.map((f) => [f, f.stocks]));
      const last = new Map(s.f.map((f) => [f, f.last]));
      s.step(inp);
      for (const e of s.drain()) if (e.t === 'cast') cur = { at: i, got: new Map(), ko: 0 };
      if (!cur) continue;
      for (const f of s.f)
        if (f !== me && f.stocks < alive.get(f)) {
          const l = f.last || last.get(f);
          if (l?.sp && l.pid === me.pid && s.clock - l.at < 300) cur.ko++;
        }
      if (i - cur.at > 560) close();
    }
    if (cur && s.over) close();
  }
  return T;
}
if (process.argv[1].endsWith('speclab.mjs'))
  for (const n of counts.split(',').map(Number)) {
    console.log(`${n} players`);
    for (const id of ids) {
      const t = lab(id, n, +want),
        c = t.casts;
      console.log(
        `  ${id.padEnd(8)} dmg ${(t.dmg / c).toFixed(0).padStart(4)}  hit ${(t.hit / c).toFixed(1)}  KO ${(t.ko / c).toFixed(2)}  miss ${((t.miss / c) * 100).toFixed(0).padStart(3)}%  most ${t.most.toFixed(0).padStart(3)}  (${c} casts)`,
      );
    }
  }
