// The TV: runs the room, the match and all the drawing.
import QRCode from 'qrcode';
import { openHost } from '../net/index.js';
import { createPads } from '../net/input.js';
import { createParty, VOTE_MS } from '../core/party.js';
import { createSim } from '../core/sim.js';
import { createBot } from '../core/bot.js';
import { ROSTER, MAPS, byId, IDS } from '../core/roster.js';
import { createView, prewarm } from './view.js';
import { R, big, text, tw, art, grad, disc, hash, circle, line } from './gfx.js';
import { sprite, OX, OY } from './rig.js';
import { frameFor } from './anims.js';
import { SIGS } from './sigs.js';
import { drawSig, drawFighter, put, headIcon } from './actor.js';
import { thumb, drawBack } from './stageart.js';
import * as au from './audio.js';
import { weapon } from './items.js';
const W = 640,
  H = 360,
  cv = document.getElementById('game'),
  g = cv.getContext('2d');
g.imageSmoothingEnabled = false;
const $ = (id) => document.getElementById(id);
const S = {
  mode: 'title',
  t: 0,
  sim: null,
  view: null,
  party: createParty(),
  net: null,
  code: '',
  qr: null,
  pads: createPads(),
  picked: {},
  fade: 0,
  count: 0,
  fin: 0,
  msg: '',
};
S.inputs = S.pads.inputs;
window.__bb = S;
const AFK = 45 * 60; // a fighter whose phone does nothing this long is taken out, so two sleepers can't hold the match
const limit = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
const params = new URLSearchParams(location.search);
function fit() {
  const s = Math.min(innerWidth / W, innerHeight / H),
    k = s >= 1 ? Math.floor(s * 4) / 4 : s;
  cv.style.width = `${W * k}px`;
  cv.style.height = `${H * k}px`;
}
addEventListener('resize', fit);
fit();
// ---------- title demo
function demo() {
  const R0 = IDS.slice()
    .sort(() => Math.random() - 0.5)
    .slice(0, 6);
  S.sim = createSim({
    map: MAPS[(Math.random() * MAPS.length) | 0].id,
    players: R0.map((id) => ({ pid: id, id, name: byId[id].name.slice(0, 8) })),
  });
  S.view = createView({ quiet: true });
  S.bots = R0.map((id) => [id, createBot(id)]);
}
// ---------- room
const newCode = () => Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[(Math.random() * 24) | 0]).join('');
async function openRoom(fresh) {
  const old = !fresh && sessionStorage.getItem('bb-room');
  let code = old;
  for (let i = 0; i < 6; i++) {
    code ||= newCode();
    try {
      S.net = await limit(openHost(code), 15000);
      break;
    } catch (e) {
      if (e.message !== 'room_taken') throw e;
      code = null;
    }
  }
  if (!S.net) throw new Error('no free room');
  S.code = code;
  sessionStorage.setItem('bb-room', code);
  if (code === old)
    try {
      S.party.restore(JSON.parse(sessionStorage.getItem('bb-who')) || [], Date.now());
      S.party.setCpus(Number(sessionStorage.getItem('bb-cpus')) || 0);
      S.party.setMode(sessionStorage.getItem('bb-mode'));
    } catch {
      /* start with an empty room */
    }
  const u = new URL('.', location.href); // index.html sends phones on to the controller: a shorter link makes a chunkier code
  u.search = '';
  u.searchParams.set('r', code);
  for (const k of ['net', 'emu']) if (params.has(k)) u.searchParams.set(k, params.get(k));
  S.url = u.href;
  const q = QRCode.create(u.href, { errorCorrectionLevel: 'L' }).modules;
  const n = q.size;
  const paint = (k, m) =>
    art((n + m * 2) * k, (n + m * 2) * k, (c, w) => {
      R(c, '#fff', 0, 0, w, w);
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) if (q.data[y * n + x]) R(c, '#12080f', (x + m) * k, (y + m) * k, k, k);
    });
  S.qr = paint(Math.max(2, Math.floor(136 / (n + 6))), 3);
  S.qrVote = paint(Math.max(2, Math.floor(104 / (n + 4))), 2);
  S.qrFight = paint(2, 2);
  S.net.onIntent((pid, m) => S.party.intent(pid, m, Date.now()));
  S.net.onPresence((pid, on) => {
    S.party.presence(pid, on, Date.now());
    if (!on) S.pads.release(pid);
  });
  S.net.onInput((pid, str) => S.pads.take(pid, str, Date.now()));
  S.net.start();
}
async function begin() {
  if (S.mode !== 'title' || S.busy) return;
  S.busy = true;
  au.unlock();
  S.msg = 'OPENING THE GATES...';
  try {
    await openRoom();
    S.mode = 'lobby';
    S.t = 0;
    S.sim = null;
    $('go').hidden = true;
    au.playMusic('lobby');
    setTimeout(() => au.say('title'), 500);
    setTimeout(() => au.say('choose'), 2300);
  } catch (e) {
    console.error(e);
    S.msg = 'NO CONNECTION. CHECK WIFI AND CLICK AGAIN';
  }
  S.busy = false;
}
// ---------- party events
function handle(e) {
  const P = S.party,
    q = P.players.get(e.pid);
  if (e.t === 'join' || e.t === 'cpus') au.sfx('coin');
  if (e.t === 'join' && S.sim && q) S.hello = { name: q.name, until: S.clock + 260 };
  if (e.t === 'pick') {
    S.picked[e.id] = S.clock;
    au.sfx('select');
    au.say(e.id);
  }
  if (e.t === 'ready') au.sfx('ready');
  if (e.t === 'mode') {
    au.sfx('gong', 0.5);
    if (e.m === 'team') au.say('team');
  }
  if (e.t === 'vote') au.sfx('select', 0.7);
  if (e.t === 'drop') S.sim?.remove(e.pid);
  if (e.t === 'phase') {
    S.t = 0;
    if (e.phase === 'vote') {
      S.mode = 'vote';
      S.sim = null;
      au.playMusic('lobby');
      au.slowMusic(1);
      au.say('vote', 3);
    }
    if (e.phase === 'lobby') {
      S.mode = 'lobby';
      S.sim = null;
      au.playMusic('lobby');
    }
    if (e.phase === 'fight') startFight();
  }
}
function startFight() {
  const P = S.party;
  const list = P.match.map((pid) => P.players.get(pid)).sort(() => Math.random() - 0.5);
  S.sim = createSim({
    map: P.map,
    team: P.mode === 'team',
    players: list.map((q) => ({ pid: q.pid, id: q.pick, name: q.name })),
  });
  S.view = createView();
  S.warm = prewarm(S.sim);
  S.mode = 'intro';
  S.t = 0;
  S.awake = {};
  S.cd = -1;
  S.bots = list.filter((q) => q.cpu).map((q) => [q.pid, createBot(q.pid)]);
  au.fadeMusic(0.6);
  au.say(P.map, 3);
}
const skip = () => {
  if ((S.mode === 'lobby' || S.mode === 'vote') && !S.party.force(Date.now()))
    S.note = {
      m:
        S.party.mode === 'team'
          ? 'SOMEONE HAS TO BE READY FIRST'
          : 'NEED AT LEAST 2 READY - CPUS COUNT, BUT NOT WITHOUT A PERSON',
      until: S.clock + 150,
    };
};
const endMatch = () => {
  if (S.mode === 'fight' || S.mode === 'intro' || S.mode === 'finish') {
    S.party.goVote();
  }
};
// ---------- per-tick logic (60 a second)
S.clock = 0;
let acc = 0,
  prev = performance.now(),
  slow = 1,
  who = '';
function room() {
  const P = S.party;
  P.tick(Date.now());
  for (const e of P.drain()) handle(e);
}
function publish() {
  const s = S.party.snapshot();
  if (S.mode === 'fight')
    for (const q of s.players)
      if (q.m && !q.cpu && S.sim.f.some((f) => f.pid === q.pid && f.sp >= 1 && f.st === 'play')) q.sp = 1; // the phone shows its SPECIAL button
  S.net.publish(s);
  sessionStorage.setItem('bb-cpus', S.party.cpus);
  sessionStorage.setItem('bb-mode', S.party.mode);
  const w = JSON.stringify(s.players.filter((q) => !q.cpu).map(({ pid, name, pick }) => ({ pid, name, pick })));
  if (w !== who) sessionStorage.setItem('bb-who', (who = w));
}
const isCpu = (pid) => S.bots.some(([p]) => p === pid);
const controls = () => {
  const inp = { ...S.inputs };
  for (const [p, b] of S.bots) inp[p] = { ...b(S.sim) };
  return inp;
};
// only CPUs left fighting: nobody wants to sit through that at normal speed
const rushing = () =>
  S.mode === 'fight' && !S.sim.over && S.bots.length > 0 && S.sim.f.every((f) => f.foe || f.st === 'out' || isCpu(f.pid));
// Nobody touching a phone? Warn, then take that fighter out.
function sleepers() {
  S.dozing = null;
  for (const f of S.sim.f) {
    if (f.st === 'out' || f.st === 'dying' || S.sim.over || f.foe || isCpu(f.pid)) continue;
    const i = S.inputs[f.pid],
      k = i ? `${i.j}|${i.a}|${i.s}` : '',
      w = (S.awake[f.pid] ||= { k, at: S.t });
    if (w.k !== k || i?.x || i?.d) {
      w.k = k;
      w.at = S.t;
    }
    const left = AFK - (S.t - w.at);
    if (left <= 0) {
      S.party.bench(f.pid);
      S.sim.remove(f.pid);
    } else if (left < 600 && (!S.dozing || left < S.dozing.left)) S.dozing = { name: f.name, left };
  }
}
let shown = '';
function buttons() {
  if (S.mode === shown) return;
  shown = S.mode;
  $('b-skip').hidden = shown !== 'lobby' && shown !== 'vote';
  $('b-mode').hidden = $('b-less').hidden = $('b-more').hidden = $('b-skip').hidden;
  $('b-end').hidden = !['intro', 'fight', 'finish'].includes(shown);
}
function tick() {
  S.clock++;
  S.t++;
  const P = S.party;
  if (S.mode !== 'title') {
    room();
    S.pads.tick(Date.now());
    if (S.clock % 6 === 0) publish();
  }
  buttons();
  if (S.mode === 'title') {
    if (!S.sim || S.sim.over || S.t > 3600) {
      demo();
      S.t = 0;
    }
    const inp = {};
    for (const [p, b] of S.bots) inp[p] = { ...b(S.sim) };
    S.sim.step(inp);
    for (const e of S.sim.drain()) S.view.on(e, S.sim);
    S.view.step(S.sim);
  } else if (S.mode === 'vote') {
    const n = P.voteEnds && !P.closeAt ? Math.ceil((P.voteEnds - Date.now()) / 1000) : 9;
    if (n !== S.count && n > 0 && n <= 5) au.sfx('tick', 1);
    S.count = n;
  } else if (S.mode === 'intro') {
    S.view.idle();
    const n = Math.floor((S.t - 110) / 48);
    if (n !== S.cd && n >= 0) {
      S.cd = n;
      if (n < 3) {
        au.say(['three', 'two', 'one'][n]);
        au.sfx('gong', 0.4);
      } else {
        au.say('fight');
        au.sfx('gong', 0.9);
        au.playMusic('battle');
        S.mode = 'fight';
        S.t = 0;
      }
    }
  } else if (S.mode === 'fight') {
    sleepers();
    for (let k = rushing() ? 3 : 1; k > 0 && !S.sim.over; k--) {
      S.sim.step(controls());
      for (const e of S.sim.drain()) S.view.on(e, S.sim);
      S.view.step(S.sim);
    }
    if (S.sim.over) {
      P.finish();
      S.mode = 'finish';
      S.t = 0;
      au.slowMusic(0.45);
      au.sfx('gong', 1);
      setTimeout(() => {
        if (S.mode !== 'finish') return;
        au.say(S.sim.team && !S.sim.won ? 'defeat' : 'tetelestai');
        au.fadeMusic(1.6);
      }, 420);
      S.view.addShake(14);
    }
  } else if (S.mode === 'finish') {
    if (S.t < 190) {
      if (S.t % 5 === 0) {
        S.sim.step(controls());
        for (const e of S.sim.drain()) S.view.on(e, S.sim);
        S.view.step(S.sim);
      }
    } else if (S.t === 190) {
      const w = S.sim.winner;
      if (!w) {
        P.goVote();
        return;
      }
      S.sim.calm();
      const F = S.sim.floor.filter((q) => !q.gone);
      if (!w.ground || w.st !== 'play') {
        const s = F.reduce((a, q) => (Math.abs(q.x + q.w / 2 - 320) < Math.abs(a.x + a.w / 2 - 320) ? q : a));
        w.x = s.x + s.w / 2;
        w.y = s.y;
      }
      w.x = Math.max(110, Math.min(530, w.x));
      for (const f of S.sim.f) if (f !== w) f.st = 'out'; // no bodies lying in the winner's spotlight
      w.chariot = 0;
      au.sfx('angels', 0.5);
      au.say(w.id, 4);
    } else {
      // the world settles behind the winner, who stays exactly where they are
      const w = S.sim.winner,
        { x, y } = w;
      S.sim.step({});
      S.sim.drain();
      w.x = x;
      w.y = y;
      S.view.step(S.sim);
      au.sigSfx(S.sim.winner.id, S.t - 224);
      const L = 190 + SIGS[S.sim.winner.id].dur + 70;
      if (S.t >= L + 50) P.goVote();
    }
  }
}
// ---------- screens
const bg = art(W, H, (c) => {
  grad(c, 0, 0, W, H, ['#1a0830', '#3a0f3c', '#6a1838', '#a83028', '#3a0f2c']);
});
function arcadeBack() {
  g.drawImage(bg, 0, 0);
  g.save();
  g.globalAlpha = 0.13;
  const o = (S.clock * 0.4) % 48;
  g.fillStyle = '#ffcf45';
  for (let i = -10; i < 24; i++) {
    g.beginPath();
    const x = i * 48 + o;
    g.moveTo(x, 0);
    g.lineTo(x + 20, 0);
    g.lineTo(x - 180, H);
    g.lineTo(x - 200, H);
    g.fill();
  }
  g.restore();
  for (let i = 0; i < 40; i++) {
    const u = (S.clock * (0.4 + hash(i)) + hash(i + 9) * 400) % 400;
    R(g, u < 200 ? '#ff8a1e' : '#d3321d', hash(i + 3) * W + Math.sin(u * 0.04) * 8, H - u, 2, 2);
  }
}
// text that is never wider than its box
const fitName = (s, w) => {
  while (tw(s) > w) s = s.slice(0, -1);
  return s;
};
// 'WAITING ON: A, B, C +4 MORE'
const roll = (label, names, w) => {
  let k = names.length,
    s;
  do s = label + names.slice(0, k).join(', ') + (k < names.length ? ` +${names.length - k} MORE` : '');
  while (tw(s) > w && --k > 0);
  return s;
};
const status = (m, secs) => {
  R(g, '#12080f', 0, 332, W, 28);
  R(g, '#ffcf45', 0, 331, W, 1);
  if (S.note?.until > S.clock) return text(g, S.note.m, 320, 342, '#ff8a5a', 0.5);
  text(g, m, 320, 342, '#ffe14a', 0.5);
  if (secs >= 0) big(g, String(secs), W - 10, 339, 1, undefined, 1);
};
const plate = (x, y, w, h, c = '#12080f', b = '#ffcf45') => {
  R(g, '#12080f', x - 2, y - 2, w + 4, h + 4);
  R(g, b, x - 1, y - 1, w + 2, h + 2);
  R(g, c, x, y, w, h);
};
function drawLobby() {
  arcadeBack();
  big(g, 'CHOOSE YOUR DISCIPLE', 238, 7, 2);
  const P = S.party,
    by = {};
  for (const q of P.players.values()) if (q.pick) by[q.pick] = q;
  const CW = 78,
    CH = 140;
  ROSTER.forEach((r, i) => {
    const x = 6 + (i % 6) * CW,
      y = 32 + Math.floor(i / 6) * (CH + 8),
      q = by[r.id];
    plate(x, y, CW - 6, CH, q ? '#2a1238' : '#170a20', q ? r.color : '#4a2a50');
    g.save();
    g.beginPath();
    g.rect(x, y, CW - 6, CH - 23);
    g.clip();
    if (q) {
      for (let k = 0; k < 6; k++) R(g, k & 1 ? '#3a1a4c' : '#46205a', x, y + CH - 40 + k * 3, CW - 6, 3);
      const a = S.clock - (S.picked[r.id] ?? -9999),
        cx = x + 36,
        cy = y + CH - 30;
      if (a < SIGS[r.id].dur) drawSig(g, r.id, cx, cy, a);
      else {
        const [k, p] = frameFor({ act: 'idle', t: 0, clock: S.clock + i * 9 });
        put(g, sprite(r.id, k, p).c, cx, cy, 1);
      }
    } else {
      const [k, p] = frameFor({ act: 'idle', t: 0, clock: 0 });
      put(g, sprite(r.id, k, p).solid('#37194a'), x + 36, y + CH - 30, 1);
      big(g, '?', x + 36, y + 14, 1, ['#6a4080'], 0.5, '#170a20', 0);
    }
    g.restore();
    const tl = tw(r.name) > CW - 8 ? r.name.slice(0, 11) : r.name;
    R(g, q ? '#12080f' : '#100616', x, y + CH - 23, CW - 6, 23);
    text(g, tl, x + 36, y + CH - 21, q ? r.color : '#6a4a78', 0.5);
    text(g, q ? q.name : 'OPEN', x + 36, y + CH - 10, q ? '#fff' : '#4a3056', 0.5);
    if (q?.ready) {
      big(g, 'READY', x + 36, y + 6, 1, ['#fff', '#b8ffb0', '#5dff5a']);
    }
  });
  const X = 480;
  plate(X, 32, 152, 288, '#1a0c24');
  text(g, 'SCAN WITH YOUR PHONE', X + 76, 38, '#ffe14a', 0.5);
  if (S.qr) {
    const q = S.qr;
    g.drawImage(q, X + 76 - (q.width >> 1), 50);
    const y = 50 + q.width + 6;
    text(g, 'OR GO TO', X + 76, y, '#b89ac8', 0.5);
    const u = S.url.replace(/^https?:\/\//, '').replace(/\?.*$/, '');
    const parts = tw(u) > 148 ? [u.slice(0, u.indexOf('/')), u.slice(u.indexOf('/'))] : [u];
    parts.forEach((p, i) => text(g, p, X + 76, y + 11 + i * 10, '#fff', 0.5));
    const y2 = y + 12 + parts.length * 10;
    text(g, 'ROOM CODE', X + 76, y2, '#b89ac8', 0.5);
    big(g, S.code, X + 78, y2 + 11, 3);
    text(g, 'MODE', X + 76, 240, '#b89ac8', 0.5);
    big(
      g,
      P.mode === 'team' ? 'VS GOLIATH' : 'FREE-FOR-ALL',
      X + 76,
      252,
      1,
      P.mode === 'team' ? ['#fff', '#ffb0a0', '#ff5a40', '#d02a22'] : undefined,
    );
    const L = P.live(),
      rd = P.seated().filter((q) => !q.cpu).length,
      n = P.robots().length;
    text(g, `${L.length} HERE - ${rd} READY`, X + 76, 306, '#5dff5a', 0.5);
    if (!P.autoAt)
      text(g, n ? `+ ${n} CPU${n > 1 ? 'S' : ''}` : 'ADD CPUS ON YOUR PHONE', X + 76, 292, n ? '#ffe14a' : '#b89ac8', 0.5);
    if (P.autoAt) {
      text(g, "DON'T WANT TO WAIT?", X + 76, 278, '#b89ac8', 0.5);
      text(g, 'PRESS SPACE ON THE LAPTOP', X + 76, 289, '#ffe14a', 0.5);
    }
  }
  const L = P.live(),
    noPick = L.filter((q) => !q.pick),
    alone = !L.length || L.length + P.robots().length < P.need();
  let m;
  if (P.startAt) {
    const s = Math.ceil((P.startAt - Date.now()) / 1000);
    m = `STARTING IN ${Math.max(1, s)}`;
  } else if (!L.length) m = 'WAITING FOR SOMEONE TO JOIN';
  else if (alone) m = 'NEED AT LEAST 2 - ADD A CPU ON YOUR PHONE';
  else if (P.autoAt && P.autoAt - Date.now() < 15000)
    m = `STARTING WITHOUT THE REST IN ${Math.max(1, Math.ceil((P.autoAt - Date.now()) / 1000))} - TAP YOUR PHONE TO WAIT`;
  else if (noPick.length)
    m = roll(
      'CHOOSING: ',
      noPick.map((q) => q.name),
      600,
    );
  else
    m = roll(
      'WAITING ON: ',
      L.filter((q) => !q.ready).map((q) => q.name),
      600,
    );
  status(P.startAt || (!((S.clock >> 5) & 1) && alone) ? '' : m);
  if (P.startAt) big(g, m, 320, 339, 1);
}
function drawVote() {
  arcadeBack();
  big(g, 'VOTE FOR A BATTLEGROUND', 320, 12, 2);
  const P = S.party,
    all = [...P.players.values()].filter((q) => !q.cpu);
  // anyone can still walk in: the way to join never leaves the screen
  plate(532, 40, 102, 280, '#1a0c24');
  text(g, 'JOIN IN', 583, 46, '#ffe14a', 0.5);
  if (S.qrVote) {
    const q = S.qrVote,
      y = 58 + q.height;
    g.drawImage(q, 583 - (q.width >> 1), 57);
    text(g, 'ROOM CODE', 583, y + 8, '#b89ac8', 0.5);
    big(g, S.code, 584, y + 20, 2);
    const n = P.robots().length;
    if (P.mode === 'team') big(g, 'VS GOLIATH', 583, y + 56, 1, ['#fff', '#ffb0a0', '#ff5a40', '#d02a22']);
    text(g, `${P.live().length} HERE`, 583, y + 76, '#5dff5a', 0.5);
    if (n) text(g, `+ ${n} CPU${n > 1 ? 'S' : ''}`, 583, y + 88, '#ffe14a', 0.5);
  }
  const best = Math.max(1, ...MAPS.map((m) => all.filter((q) => q.vote === m.id).length));
  MAPS.forEach((m, i) => {
    const w = 122,
      h = 54,
      row = Math.floor(i / 4),
      left = MAPS.length - row * 4, // a short last row sits in the middle
      x = 7 + (i % 4) * 130 + Math.max(0, 4 - left) * 65,
      y = 40 + row * 94,
      v = all.filter((q) => q.vote === m.id);
    const lead = v.length === best;
    plate(x, y, w, h, '#000', lead && (S.clock >> 3) & 1 ? '#fff' : lead ? '#ffe14a' : '#6a3a5a');
    g.drawImage(thumb(m.id, w, h), x, y);
    if (!lead) {
      g.save();
      g.globalAlpha = 0.3;
      R(g, '#12080f', x, y, w, h);
      g.restore();
    }
    big(g, m.name, x + w / 2, y + h + 3, 1);
    plate(x, y + 67, w, 21, '#1a0c24', '#6a3a5a');
    // up to two voters get their names; a crowd is just faces, shuffled up to fit
    const few = v.length < 3,
      col = few ? 60 : Math.min(19, 102 / (v.length - 1));
    v.forEach((q, k) => {
      const cx = x + 2 + k * col;
      g.drawImage(headIcon(q.pick), Math.round(cx), y + 69);
      if (few) text(g, fitName(q.name, 40), cx + 39, y + 74, byId[q.pick].color, 0.5);
    });
  });
  const wait = all.filter((q) => q.on && q.ready && !q.vote).map((q) => q.name),
    sw = all.filter((q) => q.on && !q.ready).map((q) => q.name);
  let m = wait.length ? roll('WAITING ON: ', wait, 540) : 'LOCKED IN!';
  if (sw.length && !P.closeAt) m = roll('CHOOSING A DISCIPLE: ', sw, 540);
  status(m, P.voteEnds && !P.closeAt ? Math.max(0, Math.ceil((P.voteEnds - Date.now()) / 1000)) : -1);
  if (S.t < 30) {
    g.save();
    g.globalAlpha = 1 - S.t / 30;
    R(g, '#000', 0, 0, W, H);
    g.restore();
  }
}
export function logo(x, y, t) {
  const bob = Math.sin(t * 0.04) * 2;
  big(g, 'BIBLE', x, y + bob, 7, ['#fff', '#fff6b0', '#ffe14a', '#ffb02a', '#ff7a1e', '#d3321d'], 0.5, '#2a0610', 1);
  big(g, 'BASH', x, y + 62 + bob, 8, ['#fff', '#ffd0b0', '#ff8a5a', '#ff4a2a', '#c81c1c', '#7a0c1c'], 0.5, '#2a0610', 1);
}
// During a match: a scannable code in the corner under the stage, and who is waiting for the next round.
function drawJoin() {
  const q = S.qrFight;
  if (!q || S.mode === 'title') return;
  const x = W - q.width - 4,
    y = H - q.height - 4;
  R(g, '#12080f', x - 2, y - 13, q.width + 4, q.height + 15);
  R(g, '#ffcf45', x - 1, y - 12, q.width + 2, q.height + 13);
  R(g, '#1a0c24', x, y - 11, q.width, 11);
  text(g, 'JOIN ' + S.code, x + q.width / 2, y - 9, '#ffe14a', 0.5);
  g.drawImage(q, x, y);
  // never hide a fighter clawing their way back up
  if (S.mode === 'fight')
    for (const f of S.sim.f)
      if (f.st === 'play' && f.x > x - 14 && f.y > y - 10)
        drawFighter(g, f, S.sim.clock, { outline: f.foe ? '#ff1c1c' : byId[f.id].color });
  const wait = S.party.live().filter((p) => !p.m && !S.party.inMatch(p.pid));
  if (S.hello?.until > S.clock) big(g, `${S.hello.name} IS IN NEXT ROUND!`, 6, H - 14, 1, ['#fff', '#b8ffb0', '#5dff5a'], 0);
  else if (wait.length)
    text(
      g,
      roll(
        'NEXT ROUND: ',
        wait.map((p) => p.name),
        S.sim?.team ? 100 : 230,
      ),
      6,
      H - 11,
      '#5dff5a',
      0,
    );
}
function drawFinish() {
  const s = S.sim,
    w = s.winner,
    t = S.t;
  if (t < 190 || !w) {
    S.view.draw(g, s);
    S.view.hud(g, s);
    if (t < 8) {
      g.save();
      g.globalAlpha = 1 - t / 8;
      R(g, '#fff', 0, 0, W, H);
      g.restore();
    }
    if (t > 22) {
      const a = t - 22,
        k = a < 3 ? 9 : a < 6 ? 8 : 7;
      g.save();
      g.globalAlpha = 0.5;
      R(g, '#12040a', 0, 118, W, 112);
      R(g, '#ffcf45', 0, 118, W, 2);
      R(g, '#ffcf45', 0, 228, W, 2);
      g.restore();
      const j = a < 24 ? Math.round((Math.random() - 0.5) * (24 - a) * 0.6) : 0;
      const lost = s.team && !s.won;
      big(g, lost ? 'DEFEATED' : 'TETELESTAI', 320 + j, 138 + j, k, [
        '#fff',
        '#fff6b0',
        '#ffe14a',
        '#ffb02a',
        '#ff7a1e',
        '#d3321d',
      ]);
      if (a > 30)
        text(
          g,
          lost
            ? s.wave > 3
              ? 'GOLIATH IS STILL STANDING. TRY AGAIN'
              : `THE PHILISTINES WIN ON WAVE ${Math.max(1, s.wave)}. TRY AGAIN`
            : 'IT IS FINISHED',
          320,
          210,
          '#fff',
          0.5,
        );
    }
    return;
  }
  const u = Math.min(1, (t - 190) / 34),
    e = 1 - (1 - u) ** 3,
    z = 1 + e * 1.7;
  const cx = Math.max(W / 2 / z, Math.min(W - W / 2 / z, 320 + (w.x - 320) * e)),
    cy = Math.max(H / 2 / z, Math.min(H - H / 2 / z, 180 + (w.y - 38 - 180) * e));
  g.save();
  g.translate(W / 2, H / 2);
  g.scale(z, z);
  g.translate(-cx, -cy);
  S.view.draw(g, s, { zoom: 1, star: w });
  g.save();
  g.globalAlpha = 0.45 * e;
  R(g, '#12040a', -10, -10, W + 20, H + 20);
  g.restore();
  g.save();
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = 0.22 * e;
  g.fillStyle = '#ffe8a0';
  g.beginPath();
  g.moveTo(w.x - 16, w.y - 160);
  g.lineTo(w.x + 16, w.y - 160);
  g.lineTo(w.x + 44, w.y + 2);
  g.lineTo(w.x - 44, w.y + 2);
  g.fill();
  g.restore();
  drawSig(g, w.id, w.x, w.y, Math.max(0, t - 224), 1);
  g.restore();
  R(g, '#12080f', 0, 0, W, 34 * e);
  R(g, '#12080f', 0, H - 54 * e, W, 54);
  R(g, '#ffcf45', 0, H - 54 * e, W, 1);
  R(g, '#ffcf45', 0, 34 * e, W, 1);
  if (u >= 1) {
    text(g, s.team ? 'GOLIATH HAS FALLEN - MOST DAMAGE' : 'LAST DISCIPLE STANDING', 320, 13, '#ffe14a', 0.5);
    big(g, s.team ? 'MVP: ' + w.name : w.name + ' WINS!', 320, H - 47, 3);
    text(g, `${byId[w.id].name} - ${byId[w.id].title}   KO${w.kos}`, 320, H - 13, byId[w.id].color, 0.5);
  }
  const L = 190 + SIGS[w.id].dur + 70;
  if (t > L) {
    g.save();
    g.globalAlpha = Math.min(1, (t - L) / 42);
    R(g, '#000', 0, 0, W, H);
    g.restore();
  }
}
function draw() {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  g.imageSmoothingEnabled = false;
  if (S.mode === 'title') {
    if (!S.sim) return;
    S.view.draw(g, S.sim);
    g.save();
    g.globalAlpha = 0.55;
    R(g, '#12040f', 0, 0, W, H);
    g.restore();
    logo(320, 62, S.clock);
    text(g, 'LAST DISCIPLE STANDING', 320, 206, '#fff', 0.5);
    if ((S.clock >> 5) & 1 || S.msg) big(g, S.msg || 'CLICK TO START', 320, 250, S.msg.length > 24 ? 1 : 2, ['#fff', '#ffe14a']);
    text(g, '1 TO 12 PLAYERS ON THEIR PHONES - ADD CPUS IF YOU LIKE', 320, 300, '#ffab52', 0.5);
  } else if (S.mode === 'lobby') drawLobby();
  else if (S.mode === 'vote') drawVote();
  else if (S.mode === 'finish') {
    drawFinish();
    drawJoin();
  } else {
    S.view.draw(g, S.sim);
    S.view.hud(g, S.sim);
    drawJoin();
    if (S.mode === 'intro') {
      for (const end = performance.now() + 7; performance.now() < end && !S.warm.next().done;);
      const m = MAPS.find((q) => q.id === S.party.map);
      if (S.t < 24) {
        g.save();
        g.globalAlpha = 1 - S.t / 24;
        R(g, '#000', 0, 0, W, H);
        g.restore();
      }
      text(g, 'GRAB A WEAPON WITH FIGHT - WHEN YOUR BLUE BAR IS FULL, HIT SPECIAL', 320, 318, '#ffe14a', 0.5);
      text(
        g,
        S.sim.team
          ? 'WORK TOGETHER - 3 WAVES OF PHILISTINES, THEN GOLIATH'
          : 'KNOCK EVERYONE OFF - 3 LIVES EACH - PRESS JUMP TWICE TO JUMP HIGHER',
        320,
        332,
        '#fff',
        0.5,
      );
      if (S.t < 108) {
        const x = S.t < 12 ? 320 - (12 - S.t) * 50 : S.t > 98 ? 320 + (S.t - 98) * 60 : 320;
        big(g, m.name, x, 110, 5);
      } else {
        const a = (S.t - 110) % 48;
        big(g, String(3 - S.cd), 320, 110 - Math.max(0, 8 - a) * 2, a < 4 ? 11 : 9);
      }
    } else if (S.mode === 'fight' && S.t < 50)
      big(g, 'FIGHT!', 320, 116, S.t < 5 ? 9 : 7, ['#fff', '#ffe14a', '#ff8a1e', '#d3321d']);
    else if (rushing()) big(g, 'FAST FORWARD >>', 320, 36, 1);
    else if (S.mode === 'fight' && S.dozing)
      big(g, `${S.dozing.name}, ARE YOU THERE? ${Math.ceil(S.dozing.left / 60)}`, 320, 36, 1);
  }
}
function loop(now) {
  requestAnimationFrame(loop); // first, so one bad frame can never freeze the TV
  acc += Math.min(100, now - prev);
  prev = now;
  let n = 0;
  while (acc >= 1000 / 60 && n < 6) {
    acc -= 1000 / 60;
    n++;
    tick();
  }
  try {
    if (n) draw();
  } catch (e) {
    cv.width = W; // drops any half-finished clipping or fading
    throw e;
  }
}
// The browser stops drawing a hidden tab, which pauses a fight. People can still join and vote meanwhile.
setInterval(() => {
  if (!document.hidden || !['lobby', 'vote'].includes(S.mode)) return;
  room();
  publish();
}, 500);
// ---------- host controls
au.preload();
$('go').onclick = begin;
$('b-music').onclick = () => au.toggleMusic();
$('b-skip').onclick = () => {
  skip();
};
const cpus = (d) => (S.mode === 'lobby' || S.mode === 'vote') && S.party.addCpus(d);
const flipMode = () => (S.mode === 'lobby' || S.mode === 'vote') && S.party.setMode(S.party.mode === 'team' ? 'brawl' : 'team');
$('b-mode').onclick = flipMode;
$('b-less').onclick = () => cpus(-1);
$('b-more').onclick = () => cpus(1);
$('b-full').onclick = () =>
  document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
// these two need a second click
let leaving = false;
for (const [id, go] of [
  ['b-end', endMatch],
  [
    'b-new',
    () => {
      leaving = true;
      sessionStorage.removeItem('bb-room');
      location.reload();
    },
  ],
]) {
  const b = $(id),
    label = b.textContent;
  let t;
  const reset = () => {
    clearTimeout(t);
    t = 0;
    b.textContent = label;
  };
  b.onclick = () => {
    if (t) {
      reset();
      go();
    } else {
      b.textContent = 'SURE?';
      t = setTimeout(reset, 2500);
    }
  };
}
// give the keyboard back, so Enter doesn't press the last button again
$('bar').addEventListener('click', () => document.activeElement?.blur());
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (S.mode === 'title' && (e.key === ' ' || e.key === 'Enter')) {
    e.preventDefault();
    return begin();
  }
  if (e.key === ' ') {
    e.preventDefault();
    skip();
  }
  if (e.key === 'g' || e.key === 'G') flipMode();
  if (e.key === '+' || e.key === '=') cpus(1);
  if (e.key === '-') cpus(-1);
  if (e.key === 'm' || e.key === 'M') au.toggleMusic();
  if (e.key === 'f' || e.key === 'F') $('b-full').click();
});
let hide;
addEventListener('mousemove', () => {
  document.body.classList.add('show');
  clearTimeout(hide);
  hide = setTimeout(() => document.body.classList.remove('show'), 2500);
});
addEventListener('beforeunload', (e) => {
  if (S.mode === 'fight' && !leaving) e.preventDefault();
});
const wake = async () => {
  try {
    await navigator.wakeLock?.request('screen');
  } catch {
    /* not supported */
  }
};
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    wake();
    prev = performance.now();
  }
});
wake();
const f = new FontFace('PS2P', 'url(pixel.woff2)');
f.load()
  .then((x) => document.fonts.add(x))
  .catch(() => {})
  .finally(() => {
    demo();
    requestAnimationFrame(loop);
  });
