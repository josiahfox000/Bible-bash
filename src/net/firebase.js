// Firebase Realtime Database transport. Shares Deep Spot's project and its published rules; rooms are prefixed BB- so the games never collide.
//   rooms/BB-CODE/host             uid of the TV
//   rooms/BB-CODE/public           {json} room snapshot (TV writes)
//   rooms/BB-CODE/private/{uid}    {json} direct-link answer for one phone (TV writes)
//   rooms/BB-CODE/intents/{push}   {pid, json} join / pick / ready / vote (TV reads + deletes)
//   rooms/BB-CODE/presence/{uid}   {on, in: controller string, rtc: direct-link offer} (phone writes, removed on disconnect)
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged, connectAuthEmulator } from 'firebase/auth';
import {
  getDatabase,
  connectDatabaseEmulator,
  ref,
  set,
  get,
  push,
  remove,
  update,
  onValue,
  onChildAdded,
  onChildChanged,
  onChildRemoved,
  onDisconnect,
  serverTimestamp,
} from 'firebase/database';
import { phoneLink, tvLinks } from './rtc.js';
let ctx;
const key = (code) => `rooms/BB-${code}`;
async function init(config) {
  if (ctx) return ctx;
  const app = initializeApp(config),
    auth = getAuth(app),
    db = getDatabase(app);
  if (new URLSearchParams(location.search).has('emu') && ['localhost', '127.0.0.1'].includes(location.hostname)) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectDatabaseEmulator(db, '127.0.0.1', 9000);
  }
  const user = await new Promise((resolve, reject) => {
    let tried = false;
    const off = onAuthStateChanged(auth, (u) => {
      if (u) {
        off();
        resolve(u);
      } else if (!tried) {
        tried = true;
        signInAnonymously(auth).catch(reject);
      }
    });
  });
  return (ctx = { db, uid: user.uid });
}
export async function openHost(code, config) {
  const { db, uid } = await init(config),
    room = key(code);
  const h = await get(ref(db, `${room}/host`));
  if (h.exists() && h.val() !== uid) throw new Error('room_taken');
  await set(ref(db, `${room}/host`), uid);
  await set(ref(db, `${room}/created`), serverTimestamp());
  await remove(ref(db, `${room}/public`));
  let onIntent = () => {},
    onPresence = () => {},
    onInput = () => {},
    last = '';
  const links = tvLinks({
    sendAnswer: (pid, a) => set(ref(db, `${room}/private/${pid}`), { json: JSON.stringify(a) }),
    onData: (pid, s) => onInput(pid, s),
  });
  const lastIn = {};
  const pres = (snap) => {
    const v = snap.val() || {};
    onPresence(snap.key, true);
    if (v.in && v.in !== lastIn[snap.key]) {
      lastIn[snap.key] = v.in;
      onInput(snap.key, v.in);
    }
    if (v.rtc) links.offer(snap.key, v.rtc);
  };
  return {
    publish(d) {
      const json = JSON.stringify(d);
      if (json === last) return;
      last = json;
      set(ref(db, `${room}/public`), { json });
    },
    links,
    start() {
      onChildAdded(ref(db, `${room}/intents`), (s) => {
        const v = s.val();
        remove(s.ref);
        try {
          onIntent(v.pid, JSON.parse(v.json));
        } catch {
          /* ignore a bad message */
        }
      });
      const P = ref(db, `${room}/presence`);
      onChildAdded(P, pres);
      onChildChanged(P, pres);
      onChildRemoved(P, (s) => onPresence(s.key, false));
    },
    onIntent(cb) {
      onIntent = cb;
    },
    onPresence(cb) {
      onPresence = cb;
    },
    onInput(cb) {
      onInput = cb;
    },
  };
}
export async function roomExists(code, config) {
  const { db } = await init(config);
  return (await get(ref(db, `${key(code)}/host`))).exists();
}
export async function openPlayer(code, config) {
  const { db, uid } = await init(config),
    room = key(code),
    me = ref(db, `${room}/presence/${uid}`);
  let link = null,
    offer = null,
    lastIn = '',
    lastAt = 0,
    timer = null,
    pend = null,
    connected = false,
    onNet = () => {};
  onValue(ref(db, '.info/connected'), (s) => {
    const was = connected;
    connected = s.val() === true;
    onNet(connected);
    if (connected)
      onDisconnect(me)
        .remove()
        .then(() => set(me, { on: true, ...(offer ? { rtc: offer } : {}) }));
    if (connected && was === false && link && !link.isOpen()) link.redial();
  });
  link = phoneLink({
    sendOffer: (o) => {
      offer = o;
      update(me, { on: true, rtc: o });
    },
    onAnswer: (cb) => onValue(ref(db, `${room}/private/${uid}`), (s) => s.val() && cb(JSON.parse(s.val().json))),
  });
  const viaDb = (str) => {
    pend = str;
    const go = () => {
      timer = null;
      if (pend && pend !== lastIn) {
        lastIn = pend;
        lastAt = Date.now();
        update(me, { on: true, in: pend });
      }
    };
    const wait = 33 - (Date.now() - lastAt);
    if (wait <= 0) {
      clearTimeout(timer);
      go();
    } else if (!timer) timer = setTimeout(go, wait);
  };
  return {
    pid: uid,
    send(m) {
      push(ref(db, `${room}/intents`), { pid: uid, json: JSON.stringify(m) });
    },
    input(str, repeat) {
      if (link.send(str)) return;
      if (!repeat) viaDb(str);
    },
    onPublic(cb) {
      onValue(ref(db, `${room}/public`), (s) => s.val() && cb(JSON.parse(s.val().json)));
    },
    onNet(cb) {
      onNet = cb;
      cb(connected);
    },
    direct: () => link.isOpen(),
  };
}
