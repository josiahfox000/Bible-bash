// The phone: join, pick, ready, vote, and then it's just a joystick, two buttons and SPECIAL when it's charged.
import { openPlayer, roomExists } from '../net/index.js';
import { pack } from '../net/input.js';
import { ROSTER, MAPS, byId } from '../core/roster.js';
import { sprite, OX, OY } from '../tv/rig.js';
import { frameFor } from '../tv/anims.js';
import { thumb } from '../tv/stageart.js';
import { MAX } from '../core/party.js';
import { stickOrigin, nearest, roomFull } from './touch.js';
const $ = (id) => document.getElementById(id),
  q = new URLSearchParams(location.search);
let net = null,
  room = null,
  me = null,
  name = '',
  sel = null,
  lastJoin = 0,
  netCode = '',
  joinTimer;
const people = (r) => r.players.filter((p) => !p.cpu);
const store = (k, v) => {
  try {
    if (v === undefined) return localStorage.getItem(k);
    localStorage.setItem(k, v);
  } catch {
    return null;
  }
};
// Survives a refresh, or iOS reloading the tab, but not a new tab.
const keep = (k, v) => {
  try {
    if (v === undefined) return sessionStorage.getItem(k);
    sessionStorage.setItem(k, v);
  } catch {
    return null;
  }
};
const show = (id) => {
  if ($(id).hidden) {
    document.activeElement?.blur();
    scrollTo(0, 0);
  }
  for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id;
  document.body.classList.toggle('pad', id === 's-pad');
  if (id !== 's-pad') rest(true);
};
$('code').value = (q.get('r') || keep('bb-in') || '').toUpperCase();
$('name').value = store('bb-name') || '';
if (!q.get('r')) $('code').hidden = false;
$('join').addEventListener('focusin', (e) => {
  if (e.target.tagName === 'INPUT') $('s-join').classList.add('typing');
});
const err = (m) => {
  $('err').textContent = m;
};
$('join').onsubmit = (e) => {
  e.preventDefault();
  join();
};
async function join() {
  const code = $('code').value.trim().toUpperCase();
  name = $('name').value.trim();
  if (!name) return err('Type a name first');
  if (!/^[A-Z]{4}$/.test(code)) {
    $('code').hidden = false;
    return err('Type the 4-letter code from the TV');
  }
  store('bb-name', name);
  $('go').disabled = true;
  err('Connecting...');
  wake(); // before any await: iOS may only allow it straight after a tap
  try {
    const slow = new Promise((_, no) => setTimeout(no, 12000, new Error('timeout')));
    if (!(await Promise.race([roomExists(code), slow]))) {
      $('go').disabled = false;
      $('code').hidden = false;
      return err("Can't find that room. Check the code on the TV");
    }
    if (net && netCode !== code) {
      // Already tied to another room: start clean on the new one.
      keep('bb-in', code);
      q.set('r', code);
      location.search = q;
      return;
    }
    if (!net) {
      net = await openPlayer(code);
      netCode = code;
      net.onPublic(onRoom);
      let t;
      net.onNet((on) => {
        clearTimeout(t);
        if (on) $('net').hidden = true;
        else t = setTimeout(() => ($('net').hidden = false), 1500);
      });
    }
    lastJoin = Date.now();
    net.send({ t: 'join', name });
    clearTimeout(joinTimer);
    joinTimer = setTimeout(() => {
      if (me || (room && roomFull(people(room), MAX))) return;
      keep('bb-in', '');
      $('go').disabled = false;
      $('code').hidden = false;
      err('The TV is not answering. Check the code on the TV and try again');
    }, 6000);
  } catch (x) {
    console.error(x);
    $('go').disabled = false;
    err('Could not connect. Check your internet and try again');
  }
}
const still = (id, px, dark) => {
  const c = document.createElement('canvas');
  c.width = 60;
  c.height = 62;
  const [k, p] = frameFor({ act: 'idle', t: 0, clock: 0 }),
    s = sprite(id, k, p);
  c.getContext('2d').drawImage(dark ? s.solid('#37194a') : s.c, -(OX - 28), -(OY - 57));
  return c;
};
for (const r of ROSTER) {
  const b = document.createElement('button');
  b.className = 'card';
  b.dataset.id = r.id;
  b.style.setProperty('--c', r.color);
  b.append(still(r.id));
  const n = document.createElement('b');
  n.textContent = r.name;
  const t = document.createElement('i');
  t.textContent = r.title;
  b.append(n, t);
  b.onclick = () => {
    if (!me || me.ready) return;
    const o = people(room).find((p) => p.pick === r.id && p.pid !== net.pid);
    if (o) return;
    net.send({ t: 'pick', id: r.id });
  };
  $('grid').append(b);
}
for (const m of MAPS) {
  const b = document.createElement('button');
  b.className = 'map';
  b.dataset.id = m.id;
  const n = document.createElement('b');
  n.textContent = m.name;
  b.append(n);
  b.onclick = () => net.send({ t: 'vote', id: m.id });
  $('maps').append(b);
}
let retry,
  wasPad = false;
let thumbs = false;
const paintMaps = () => {
  if (thumbs) return;
  thumbs = true;
  for (const b of $('maps').children) b.prepend(thumb(b.dataset.id, 256, 128));
};
$('ready').onclick = () => {
  if (me?.pick) net.send({ t: 'ready', on: !me.ready });
};
for (const b of $('modes').children) b.onclick = () => net.send({ t: 'mode', m: b.dataset.m });
for (const [id, d] of [
  ['less', -1],
  ['more', 1],
])
  $(id).onclick = () => net.send({ t: 'cpus', d });
$('swap').onclick = $('swap2').onclick = () => net.send({ t: 'swap' });
function onRoom(r) {
  if (r?.g !== 'bb' || !net) return;
  if (r.taken) {
    show('s-join');
    net = me = room = null;
    $('go').disabled = false;
    err('You are playing in another tab. Tap to play here instead');
    return;
  }
  $('tvgone').hidden = !r.gone;
  if (r.gone) return clearTimeout(retry);
  room = r;
  me = r.players.find((p) => p.pid === net.pid) || null;
  if (!me) {
    if (roomFull(people(r), MAX)) {
      show('s-join');
      $('go').disabled = false;
      err(`The room is full (${MAX} players). You'll jump in if someone leaves`);
    }
    if (Date.now() - lastJoin > 2500) {
      lastJoin = Date.now();
      net.send({ t: 'join', name });
    }
    clearTimeout(retry);
    retry = setTimeout(() => !me && onRoom(room), 3000); // the room may never change again, so don't wait for it to
    return;
  }
  keep('bb-in', netCode);
  const col = me.pick ? byId[me.pick].color : '#ffcf45';
  document.body.style.setProperty('--me', col);
  if (me.m) {
    show('s-pad');
    if (me.sp && $('special').hidden) navigator.vibrate?.(60);
    $('special').hidden = !me.sp;
    if (!history.state?.pad) history.pushState({ pad: 1 }, ''); // something for a stray back-swipe to eat
    return;
  }
  if (!me.ready || r.phase === 'lobby') {
    show('s-pick');
    const n = r.players.length - people(r).length;
    $('ncpu').textContent = n;
    for (const b of $('modes').children) b.classList.toggle('on', b.dataset.m === (r.mode || 'brawl'));
    $('less').disabled = !n;
    $('more').disabled = r.players.length >= MAX;
    for (const b of $('grid').children) {
      const o = r.players.find((p) => p.pick === b.dataset.id);
      const mine = o?.pid === me.pid;
      b.classList.toggle('mine', !!mine);
      b.classList.toggle('taken', !!o && !o.cpu && !mine);
      b.querySelector('i').textContent = mine ? 'YOU' : o ? o.name : byId[b.dataset.id].title;
    }
    $('grid').classList.toggle('locked', me.ready);
    const R = $('ready');
    R.disabled = !me.pick;
    R.classList.toggle('on', me.ready);
    R.textContent = !me.pick ? 'PICK A DISCIPLE' : me.ready ? 'READY! TAP TO CHANGE' : 'READY UP';
    $('sub').textContent =
      r.phase === 'fight' || r.phase === 'finish'
        ? 'A match is on. You are in the next one!'
        : me.ready
          ? r.starting
            ? 'Here we go...'
            : 'Waiting for everyone else'
          : 'Each disciple can only be taken once';
    return;
  }
  if (r.phase === 'vote') {
    paintMaps();
    show('s-vote');
    for (const b of $('maps').children) {
      b.classList.toggle('mine', me.vote === b.dataset.id);
    }
    return;
  }
  show('s-wait');
}
// ---------- controller
const st = { seq: Date.now(), x: 0, d: 0, j: 0, a: 0, s: 0 };
// Carry on counting after a refresh: the TV reads any change in the count as a press.
[st.j, st.a, st.s = 0] = (keep('bb-n') || '0|0|0').split('|').map(Number);
let stick = null,
  lastDown = null,
  ox = 0,
  oy = 0;
const BTN = { j: 'jump', a: 'fight' },
  held = new Map(); // finger -> the button it is on
const lit = () => {
  const on = [...held.values()];
  for (const k in BTN) $(BTN[k]).classList.toggle('down', on.includes(k));
  $('special').classList.toggle('down', on.includes('s'));
};
const send = () => {
  st.seq++;
  net?.input(pack(st));
};
function rest(all) {
  stick = null;
  if (all) {
    held.clear();
    lit();
  }
  $('knob').style.transform = '';
  $('base').style.transform = '';
  if (st.x || st.d) {
    st.x = st.d = 0;
    send();
  }
}
const zone = $('stick');
function grab(e) {
  stick = e.pointerId;
  try {
    zone.setPointerCapture(e.pointerId);
  } catch {
    /* fine */
  }
  const b = $('base');
  b.style.transform = '';
  const r = b.getBoundingClientRect(),
    o = stickOrigin(e.clientX, e.clientY, zone.getBoundingClientRect());
  ox = o.x;
  oy = o.y;
  b.style.transform = `translate(${ox - r.left - r.width / 2}px,${oy - r.top - r.height / 2}px)`;
  move(e);
}
zone.addEventListener('pointerdown', (e) => {
  lastDown = e;
  if (stick === null) grab(e);
});
function move(e) {
  if (e.pointerId !== stick) return;
  const R = 52;
  let dx = e.clientX - ox,
    dy = e.clientY - oy;
  const l = Math.hypot(dx, dy);
  if (l > R) {
    if (l > R * 1.5) {
      ox += dx * (1 - (R * 1.5) / l);
      oy += dy * (1 - (R * 1.5) / l);
    }
    dx *= R / l;
    dy *= R / l;
  }
  $('knob').style.transform = `translate(${dx}px,${dy}px)`;
  const v = dx / R,
    x = Math.abs(v) < 0.2 ? 0 : Math.abs(v) < 0.6 ? Math.sign(v) * 0.5 : Math.sign(v),
    d = dy / R > 0.72 ? 1 : 0;
  if (x !== st.x || d !== st.d) {
    st.x = x;
    st.d = d;
    send();
  }
}
zone.addEventListener('pointermove', (e) => {
  // A thumb still down after an interruption or a rotation picks the stick back up where it is.
  if (stick === null && e.buttons) grab(e);
  else move(e);
});
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'])
  zone.addEventListener(t, (e) => {
    if (e.pointerId === stick) rest();
  });
// Phones sometimes swallow a pointerup (calls, notifications). The live touch list is the truth, so a lost one can't jam the stick.
const onStick = (e) => [...e.touches].filter((t) => t.target === zone).length;
for (const t of ['touchend', 'touchcancel'])
  document.addEventListener(t, (e) => {
    if (stick !== null && !onStick(e)) rest();
  });
zone.addEventListener('touchstart', (e) => {
  if (stick !== null && lastDown && lastDown.pointerId !== stick && onStick(e) === 1) {
    rest();
    grab(lastDown);
  }
});
// Buttons: a near miss counts for the closest one, and a thumb rolling from one onto the other presses both.
const press = (id, k) => {
  held.set(id, k);
  st[k]++;
  send();
  lit();
};
const spots = () =>
  Object.entries(BTN).map(([k, id]) => {
    const b = $(id),
      r = b.getBoundingClientRect();
    return { k, x: r.left + r.width / 2, y: r.top + r.height / 2, r: b.offsetWidth / 2 };
  });
$('btns').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  const on = e.target.id,
    k = on === 'special' ? 's' : on === BTN.j ? 'j' : on === BTN.a ? 'a' : nearest(e.clientX, e.clientY, spots(), 2);
  if (k) press(e.pointerId, k);
});
$('btns').addEventListener('pointermove', (e) => {
  if (!held.has(e.pointerId)) return;
  const k = nearest(e.clientX, e.clientY, spots(), 1);
  if (k && k !== held.get(e.pointerId)) press(e.pointerId, k);
});
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'])
  $('btns').addEventListener(t, (e) => {
    held.delete(e.pointerId);
    lit();
  });
setInterval(() => {
  const pad = document.body.classList.contains('pad') && !!net;
  if (pad) {
    st.seq++;
    net.input(pack(st), wasPad); // the first one always goes, so the TV knows where the counters stand before the first punch
  }
  wasPad = pad;
}, 50); // repeats over the direct link in case a packet drops
for (const t of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(t, (e) => e.preventDefault());
document.addEventListener(
  'touchmove',
  (e) => {
    if (document.body.classList.contains('pad')) e.preventDefault();
  },
  { passive: false },
);
// Stops the iOS magnifier, double-tap zoom and edge swipes at the source. Pointer events still arrive.
$('s-pad').addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
addEventListener('popstate', () => {
  if (document.body.classList.contains('pad')) history.pushState({ pad: 1 }, '');
});
matchMedia('(orientation: portrait)').addEventListener('change', rest);
let lock,
  asked = 0;
async function wake() {
  asked = Date.now();
  try {
    lock = await navigator.wakeLock?.request('screen');
  } catch {
    /* not supported */
  }
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    if (net) wake();
    return;
  }
  keep('bb-n', `${st.j}|${st.a}|${st.s}`);
  rest(true);
  if (document.body.classList.contains('pad')) for (let i = 0; i < 3; i++) send(); // the page may freeze now, so make sure "let go" gets through
});
addEventListener('pagehide', () => keep('bb-n', `${st.j}|${st.a}|${st.s}`));
// The phone can refuse or drop the keep-awake request; ask again on a later tap.
addEventListener('pointerup', () => {
  if (net && (!lock || lock.released) && Date.now() - asked > 5000) wake();
});
addEventListener('blur', rest);
window.__pad = st;
show('s-join');
if (keep('bb-in') && keep('bb-in') === $('code').value && $('name').value) join(); // refreshed mid-game: straight back in
