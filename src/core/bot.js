// Simple brawler brain. Only used for the title-screen demo and for tests; real matches are people only.
export function createBot(pid, R = Math.random) {
  const s = { x: 0, d: 0, j: 0, a: 0 };
  let think = 0;
  return (sim) => {
    const me = sim.f.find((f) => f.pid === pid);
    if (!me || me.st !== 'play') return s;
    const L = sim.floor[0].x,
      Rr = sim.floor.at(-1).x + sim.floor.at(-1).w;
    const off = me.x < L + 18 || me.x > Rr - 18;
    if (off || me.y > sim.floor[0].y + 2) {
      s.x = me.x < 320 ? 1 : -1;
      if (me.vy > 1.5 && me.jumps < 2 && R() < 0.3) s.j++;
      return s;
    }
    if (
      sim.beasts.some((b) => Math.abs(b.x - me.x) < 60 && (b.x - me.x) * b.d < 0) &&
      me.y > 285 &&
      me.jumps < 2 &&
      me.vy >= -1
    ) {
      s.j++;
      return s;
    }
    if (--think > 0) return s;
    think = 4 + Math.floor(R() * 10);
    let tgt = null,
      bd = 1e9;
    const want = !me.weapon || R() < 0.2;
    for (const it of sim.items)
      if (want) {
        if (it.type === 'ark' && R() < 0.97) continue;
        const d = Math.abs(it.x - me.x) + Math.abs(it.y - me.y) * 1.6;
        if (d < bd && d < 170) {
          bd = d;
          tgt = { x: it.x, y: it.y, item: 1 };
        }
      }
    if (!tgt)
      for (const f of sim.f)
        if (f !== me && f.st === 'play') {
          const d = Math.abs(f.x - me.x) + Math.abs(f.y - me.y) * 1.4;
          if (d < bd) {
            bd = d;
            tgt = f;
          }
        }
    if (!tgt) {
      s.x = 0;
      return s;
    }
    const dx = tgt.x - me.x,
      dy = tgt.y - me.y,
      rng = tgt.item ? 8 : me.weapon?.type === 'bow' ? 150 : me.weapon ? 34 : 18;
    s.x = Math.abs(dx) > rng ? Math.sign(dx) : Math.sign(dx) * (Math.sign(dx) !== me.face ? 1 : 0);
    s.d = dy > 30 && R() < 0.5 ? 1 : 0;
    if (dy < -30 && R() < 0.5) s.j++;
    if (Math.abs(dx) <= rng + 6 && Math.abs(dy) < 34 && R() < 0.75) s.a++;
    return s;
  };
}
