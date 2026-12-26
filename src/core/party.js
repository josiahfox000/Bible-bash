// Who's in the room and what everyone's doing: join, pick, ready, vote, fight, repeat. Pure logic.
import { IDS, MAPS } from './roster.js';
export const MIN = 2,
  MAX = 12,
  COUNT = 3500,
  VOTE_MS = 25000,
  DROP_MS = 6000,
  FORGET_MS = 20000,
  IDLE_MS = 30000, // someone not ready who has touched nothing for this long stops holding up a vote
  AUTO_MS = 60000, // lobby: with 2+ ready and nobody touching anything for this long, start without the rest
  SWAP_MS = 15000; // changing disciple during a vote buys at least this long, once per vote
export const cleanName = (s) =>
  String(s || '')
    .toUpperCase()
    .normalize('NFD')
    .replace(/[^A-Z0-9 !?'.&-]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 8);
export function createParty(random = Math.random) {
  const P = new Map();
  const p = { phase: 'lobby', players: P, startAt: 0, autoAt: 0, voteEnds: 0, closeAt: 0, map: null, match: [], ev: [] };
  const emit = (t, o = {}) => p.ev.push({ t, ...o });
  const all = () => [...P.values()];
  const live = () => all().filter((q) => q.on);
  const taken = (id, but) => all().some((q) => q.pick === id && q !== but);
  const inMatch = (pid) => (p.phase === 'fight' || p.phase === 'finish') && p.match.includes(pid);
  const seated = (q) => q.on && q.pick && q.ready;
  p.seated = () => all().filter(seated);
  p.inMatch = inMatch;
  p.live = live;
  p.intent = (pid, m, now) => {
    let q = P.get(pid);
    if (m.t === 'join') {
      let name = cleanName(m.name) || 'PLAYER';
      if (!q) {
        if (P.size >= MAX) {
          const gone = all().find((x) => !x.on && now - x.off > 2500 && !inMatch(x.pid));
          if (!gone) return;
          P.delete(gone.pid);
        }
        q = { pid, name, pick: null, ready: false, vote: null, on: true, off: 0, act: now };
        P.set(pid, q);
        emit('join', { pid });
      }
      const dup = (n) => all().some((x) => x !== q && x.name === n);
      if (dup(name)) {
        let i = 2;
        const nth = () => name.slice(0, 8 - String(i).length) + i;
        while (dup(nth())) i++;
        name = nth();
      }
      q.name = name;
      return;
    }
    if (!q) return;
    q.act = now;
    if (inMatch(pid)) return;
    if (m.t === 'pick' && !q.ready && IDS.includes(m.id) && !taken(m.id, q)) {
      if (q.pick !== m.id) {
        q.pick = m.id;
        emit('pick', { pid, id: m.id });
      }
    } else if (m.t === 'ready' && q.pick && !!m.on !== q.ready) {
      q.ready = !!m.on;
      if (!q.ready) q.vote = null;
      emit(q.ready ? 'ready' : 'unready', { pid });
    } else if (m.t === 'vote' && p.phase === 'vote' && q.ready && MAPS.some((x) => x.id === m.id)) {
      q.vote = m.id;
      emit('vote', { pid, id: m.id });
      if (!p.voteEnds) p.voteEnds = now + VOTE_MS;
    } else if (m.t === 'swap' && p.phase !== 'fight') {
      q.ready = false;
      q.vote = null;
      if (p.voteEnds && !q.more) {
        q.more = true;
        p.voteEnds = Math.max(p.voteEnds, now + SWAP_MS);
      }
      emit('unready', { pid });
    } else if (m.t === 'leave') {
      P.delete(pid);
    }
  };
  p.presence = (pid, on, now) => {
    const q = P.get(pid);
    if (!q || q.on === on) return;
    q.on = on;
    q.off = on ? 0 : now;
    if (on) q.act = now;
  };
  // fell asleep mid-match: they have to ready up again before the next one waits for them
  p.bench = (pid) => {
    const q = P.get(pid);
    if (q) q.ready = false;
  };
  // the laptop was reloaded: remember who had whom. Anyone who doesn't come back is forgotten as usual
  p.restore = (list, now) => {
    for (const { pid, name, pick } of list)
      if (P.size < MAX && !P.has(pid))
        P.set(pid, {
          pid,
          name: cleanName(name) || 'PLAYER',
          pick: IDS.includes(pick) && !taken(pick) ? pick : null,
          ready: false,
          vote: null,
          on: false,
          off: now,
          act: now,
        });
  };
  p.goVote = () => {
    p.phase = 'vote';
    p.map = null;
    p.voteEnds = p.closeAt = p.startAt = p.autoAt = 0;
    p.match = [];
    for (const q of all()) {
      q.vote = null;
      q.more = false;
    }
    emit('phase', { phase: 'vote' });
  };
  p.goLobby = () => {
    p.phase = 'lobby';
    p.startAt = p.voteEnds = p.closeAt = 0;
    p.match = [];
    for (const q of all()) {
      q.ready = false;
      q.vote = null;
    }
    emit('phase', { phase: 'lobby' });
  };
  p.finish = () => {
    p.phase = 'finish';
    emit('phase', { phase: 'finish' });
  };
  const fight = () => {
    const c = {};
    for (const q of p.seated()) if (q.vote) c[q.vote] = (c[q.vote] || 0) + 1;
    const top = Math.max(0, ...Object.values(c));
    const o = top ? Object.keys(c).filter((k) => c[k] === top) : MAPS.map((m) => m.id);
    p.map = o[Math.floor(random() * o.length)];
    p.match = p.seated().map((q) => q.pid);
    p.phase = 'fight';
    emit('phase', { phase: 'fight' });
  };
  p.force = (now) => {
    if (p.seated().length < MIN) return false;
    if (p.phase === 'lobby') {
      p.goVote();
      return true;
    }
    if (p.phase === 'vote') {
      fight();
      return true;
    }
    return false;
  };
  p.tick = (now) => {
    for (const q of all()) {
      if (!q.on && now - q.off > DROP_MS && inMatch(q.pid) && !q.dropped) {
        q.dropped = true;
        emit('drop', { pid: q.pid });
      }
      if (q.on) q.dropped = false;
      if (!q.on && now - q.off > FORGET_MS && !inMatch(q.pid)) P.delete(q.pid);
    }
    const L = all().filter((q) => q.on || now - q.off < 2500),
      S = p.seated();
    if (p.phase === 'lobby') {
      const go = S.length >= MIN && S.length === L.length;
      if (go && !p.startAt) p.startAt = now + COUNT;
      if (!go) p.startAt = 0;
      p.autoAt = S.length >= MIN && !go ? Math.max(...L.map((q) => q.act)) + AUTO_MS : 0;
      if ((p.startAt && now >= p.startAt) || (p.autoAt && now >= p.autoAt)) p.goVote();
    } else if (p.phase === 'vote') {
      if (all().filter((q) => q.on || now - q.off < DROP_MS).length < MIN) return p.goLobby();
      const awake = L.filter((q) => q.ready || now - q.act < IDLE_MS);
      const done = S.length >= MIN && S.length === awake.length && S.every((q) => q.vote);
      if (done && !p.closeAt) p.closeAt = now + 1600;
      if (!done) p.closeAt = 0;
      if (p.closeAt && now >= p.closeAt) return fight();
      if (p.voteEnds && now >= p.voteEnds) {
        if (S.length >= MIN) fight();
        else p.voteEnds = now + VOTE_MS;
      }
    }
  };
  p.drain = () => {
    const e = p.ev;
    p.ev = [];
    return e;
  };
  p.snapshot = () => ({
    g: 'bb',
    phase: p.phase,
    starting: !!p.startAt,
    map: p.map,
    players: all().map((q) => ({
      pid: q.pid,
      name: q.name,
      pick: q.pick,
      ready: q.ready,
      vote: q.vote,
      on: q.on,
      m: inMatch(q.pid),
    })),
  });
  return p;
}
