// Controller state packed into a tiny string: seq|x|down|jumps|attacks. Presses are counters, so a lost update never loses a punch.
export const pack = (s) => `${s.seq}|${s.x}|${s.d}|${s.j}|${s.a}`;
export const unpack = (str) => {
  const v = String(str).split('|').map(Number);
  if (v.length !== 5 || v.some((n) => !Number.isFinite(n))) return null;
  return { seq: v[0], x: Math.max(-1, Math.min(1, v[1])), d: v[2] ? 1 : 0, j: v[3], a: v[4] };
};
