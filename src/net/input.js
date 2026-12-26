// Controller state packed into a tiny string: seq|x|down|jumps|attacks|specials. Presses are counters, so a lost update never loses a punch.
export const pack = (s) => `${s.seq}|${s.x}|${s.d}|${s.j}|${s.a}|${s.s || 0}`;
export const unpack = (str) => {
  const v = String(str).split('|').map(Number);
  if (v.length < 5 || v.length > 6 || v.some((n) => !Number.isFinite(n))) return null;
  return { seq: v[0], x: Math.max(-1, Math.min(1, v[1])), d: v[2] ? 1 : 0, j: v[3], a: v[4], s: v[5] || 0 };
};
export const HOLD_MS = 1300; // the stick lets go if a phone goes silent this long (a held stick is re-sent every 50 ms direct, 500 ms through Firebase)
// The TV's view of every controller. Its own press counters only ever go up by real presses, whatever the phone's do.
export function createPads() {
  const inputs = {},
    raw = {},
    heard = {};
  const release = (pid) => {
    const i = inputs[pid];
    if (i) i.x = i.d = 0;
  };
  return {
    inputs,
    release,
    take(pid, str, now) {
      const n = unpack(str),
        was = raw[pid],
        o = inputs[pid] || { j: 0, a: 0, s: 0 };
      if (!n || (was && n.seq <= was.seq)) return;
      // First message ever: that's the starting point, not a press. A smaller count means the phone reloaded and began again from zero.
      const add = (k) => (!was ? 0 : n[k] < was[k] ? n[k] : n[k] - was[k]);
      inputs[pid] = { x: n.x, d: n.d, j: o.j + add('j'), a: o.a + add('a'), s: o.s + add('s') };
      raw[pid] = n;
      heard[pid] = now;
    },
    tick(now) {
      for (const pid in inputs) if (now - heard[pid] > HOLD_MS) release(pid);
    },
  };
}
