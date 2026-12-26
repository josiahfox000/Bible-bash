// The phone: join, pick, ready, vote, and then it's just a joystick and two buttons.
import { openPlayer, roomExists } from '../net/index.js';
import { pack } from '../net/input.js';
import { ROSTER, MAPS, byId } from '../core/roster.js';
import { sprite, OX, OY } from '../tv/rig.js';
import { frameFor } from '../tv/anims.js';
import { thumb } from '../tv/stageart.js';
const $ = (id) => document.getElementById(id),
  q = new URLSearchParams(location.search);
let net = null,
  room = null,
  me = null,
  name = '',
  sel = null,
  lastJoin = 0;
const store = (k, v) => {
  try {
    if (v === undefined) return localStorage.getItem(k);
    localStorage.setItem(k, v);
  } catch {
    return null;
  }
};
const show = (id) => {
  for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id;
  document.body.classList.toggle('pad', id === 's-pad');
  if (id !== 's-pad') rest();
};
$('code').value = (q.get('r') || '').toUpperCase();
$('name').value = store('bb-name') || '';
if (!q.get('r')) $('code').hidden = false;
const err = (m) => {
  $('err').textContent = m;
};
$('join').onsubmit = async (e) => {
  e.preventDefault();
  const code = $('code').value.trim().toUpperCase();
  name = $('name').value.trim();
  if (!name) return err('Type a name first');
  if (code.length !== 4) {
    $('code').hidden = false;
    return err('Type the 4-letter code from the TV');
  }
  store('bb-name', name);
  $('go').disabled = true;
  err('Connecting...');
  try {
    if (!(await roomExists(code))) {
      $('go').disabled = false;
      $('code').hidden = false;
      return err("Can't find that room. Check the code on the TV");
    }
    net ||= await openPlayer(code);
    net.onPublic(onRoom);
    net.onNet((on) => {
      $('net').hidden = on;
    });
    lastJoin = Date.now();
    net.send({ t: 'join', name });
    setTimeout(() => {
      if (!me) {
        $('go').disabled = false;
        err('The TV is not answering, or the room is full. Try again');
      }
    }, 6000);
    wake();
  } catch (x) {
    console.error(x);
    $('go').disabled = false;
    err('Could not connect. Check your internet and try again');
  }
};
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
    const o = room.players.find((p) => p.pick === r.id && p.pid !== net.pid);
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
$('swap').onclick = () => net.send({ t: 'swap' });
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
    if (Date.now() - lastJoin > 2500) {
      lastJoin = Date.now();
      net.send({ t: 'join', name });
    }
    clearTimeout(retry);
    retry = setTimeout(() => !me && onRoom(room), 3000); // the room may never change again, so don't wait for it to
    return;
  }
  const col = me.pick ? byId[me.pick].color : '#ffcf45';
  document.body.style.setProperty('--me', col);
  if (me.m) {
    show('s-pad');
    return;
  }
  if (!me.ready || r.phase === 'lobby') {
    show('s-pick');
    for (const b of $('grid').children) {
      const o = r.players.find((p) => p.pick === b.dataset.id);
      const mine = o?.pid === me.pid;
      b.classList.toggle('mine', !!mine);
      b.classList.toggle('taken', !!o && !mine);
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
const st = { seq: Date.now(), x: 0, d: 0, j: 0, a: 0 };
st.j = st.a = 0;
let stick = null,
  ox = 0,
  oy = 0;
const send = () => {
  st.seq++;
  net?.input(pack(st));
};
function rest() {
  stick = null;
  $('knob').style.transform = '';
  $('base').style.transform = '';
  if (st.x || st.d) {
    st.x = st.d = 0;
    send();
  }
}
const zone = $('stick');
zone.addEventListener('pointerdown', (e) => {
  if (stick !== null) return;
  stick = e.pointerId;
  try {
    zone.setPointerCapture(e.pointerId);
  } catch {
    /* fine */
  }
  const b = $('base');
  b.style.transform = '';
  const r = b.getBoundingClientRect();
  ox = e.clientX;
  oy = e.clientY;
  b.style.transform = `translate(${ox - r.left - r.width / 2}px,${oy - r.top - r.height / 2}px)`;
  move(e);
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
zone.addEventListener('pointermove', move);
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'])
  zone.addEventListener(t, (e) => {
    if (e.pointerId === stick) rest();
  });
for (const [id, k] of [
  ['jump', 'j'],
  ['fight', 'a'],
]) {
  const b = $(id);
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    st[k]++;
    send();
    b.classList.add('down');
  });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, () => b.classList.remove('down'));
}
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
let lock;
async function wake() {
  try {
    lock = await navigator.wakeLock?.request('screen');
  } catch {
    /* not supported */
  }
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && net) wake();
  else rest();
});
addEventListener('blur', rest);
window.__pad = st;
show('s-join');
