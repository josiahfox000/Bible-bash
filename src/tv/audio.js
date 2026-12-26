// Plays the pre-rendered metal, sound effects and announcer (web/audio/*.mp3).
const SFX =
  'punch1 punch2 heavy swing swingbig slash block shieldbreak bow jump djump land poof pickup legend break wood trumpet water fire neigh ark angels die fall splat quake slab dark thunder stampede warn tables coin select ready tick gong rooster baa roar gulp burp hiss munch chomp levi charged eagle whirl smooch'.split(
    ' ',
  );
const VOX = (
  'title choose vote three two one fight tetelestai golgotha temple manger redsea babel whale den furnace tomb eden dagon stone serpent roof leviathan devour rescue walls babble gulp lions flames team wave1 wave2 wave3 ' +
  'sp_peter sp_andrew sp_james sp_john sp_philip sp_bart sp_matthew sp_thomas sp_less sp_thad sp_simon sp_judas goliath fallen defeat stampede earthquake darkness tables ark smote final peter andrew james john philip bart matthew thomas less thad simon judas'
).split(' ');
let ac, master, music, duck, voxBus, sfxBus;
const buf = {},
  raw = {};
let cur = null,
  want = null,
  musicOn = true,
  voxAt = 0;
const last = {};
let busy = 0, // quick sounds playing right now
  lines = [],
  choir = null;
const TAIL = 1.3; // every announcer file ends in this much reverb; the next line may start over it
const CUT = /^(three|two|one|fight|tetelestai|golgotha|temple|manger|redsea|babel|whale|den|furnace)$/; // must land on time, so these cut off whoever is talking
export function unlock() {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 5;
    const lim = ac.createDynamicsCompressor(); // twelve people punching at once must not clip
    lim.threshold.value = -7;
    lim.knee.value = 0;
    lim.ratio.value = 20;
    lim.attack.value = 0.001;
    lim.release.value = 0.12;
    comp.connect(lim).connect(ac.destination);
    master = ac.createGain();
    master.gain.value = 0.8;
    master.connect(comp);
    duck = ac.createGain();
    duck.connect(master);
    music = ac.createGain();
    music.gain.value = 0.5;
    music.connect(duck);
    sfxBus = ac.createGain();
    sfxBus.connect(master);
    voxBus = ac.createGain();
    voxBus.gain.value = 1.15;
    voxBus.connect(master);
    load();
    // laptops that slept, and Safari after a call, leave the sound paused
    for (const e of ['visibilitychange', 'pointerdown', 'keydown'])
      document.addEventListener(e, () => ac.state !== 'running' && !document.hidden && ac.resume());
  }
  if (ac.state !== 'running') ac.resume();
}
const grab = async (n) => {
  const r = await fetch(`audio/${n}.mp3`);
  if (!r.ok) throw Error(r.status);
  return r.arrayBuffer();
};
// Download while the title screen is up, so the first lines and songs are ready when the host clicks.
export function preload() {
  for (const n of ['m_lobby', 'v_title', 'v_choose', ...VOX.map((v) => 'v_' + v), ...SFX.map((v) => 's_' + v), 'm_battle'])
    raw[n] ||= grab(n).catch(() => null);
}
const get = async (n) => {
  try {
    const d = (await raw[n]) || (await grab(n));
    delete raw[n];
    buf[n] = await ac.decodeAudioData(d);
  } catch (e) {
    console.warn('audio', n, e.message);
  }
};
async function load() {
  await get('m_lobby');
  if (want) playMusic(want);
  VOX.forEach((v) => get('v_' + v));
  await Promise.all(SFX.map((s) => get('s_' + s)));
  await get('m_battle');
  if (want) playMusic(want);
}
export function sfx(n, vol = 1) {
  const b = buf['s_' + n];
  if (!b || ac.state !== 'running') return;
  const t = ac.currentTime;
  if (t - (last[n] ?? -9) < (n === 'angels' ? 1 : 0.045)) return;
  last[n] = t;
  const s = ac.createBufferSource();
  s.buffer = b;
  const quick = /punch|swing|slash|wood|break|jump|land|coin/.test(n);
  s.playbackRate.value = quick ? 0.9 + Math.random() * 0.22 : 1;
  const g = ac.createGain();
  g.gain.value = (vol * 0.7) / (quick ? Math.sqrt(1 + busy / 4) : 1); // a crowd gets thicker, not louder
  s.connect(g).connect(sfxBus);
  s.start();
  if (quick) {
    busy++;
    s.onended = () => busy--;
  }
  if (n === 'angels') {
    hush(choir, 0.15); // one choir at a time
    choir = { s, g };
  }
}
function hush(v, tau) {
  if (!v) return;
  v.g.gain.setTargetAtTime(0, ac.currentTime, tau);
  v.s.stop(ac.currentTime + tau * 6);
}
export function hushAngels() {
  hush(choir, 0.5);
  choir = null;
}
export function say(n, wait = 0) {
  const b = buf['v_' + n];
  if (!b || ac.state !== 'running') return;
  const now = ac.currentTime,
    talk = Math.max(0.3, b.duration - TAIL);
  lines = lines.filter((l) => l.end > now);
  let t = Math.max(now + wait * 0.1, voxAt);
  if (CUT.test(n)) {
    t = now + wait * 0.1;
    for (const l of lines) if (l.end > t) hush(l, 0.03);
    for (const d of [duck, sfxBus]) d.gain.cancelScheduledValues(now);
  } else if (t - now > 1.6) return;
  voxAt = t + talk + 0.05;
  const s = ac.createBufferSource(),
    g = ac.createGain();
  s.buffer = b;
  s.connect(g).connect(voxBus);
  s.start(t);
  lines.push({ s, g, end: t + talk });
  for (const [d, v] of [
    [duck, 0.45],
    [sfxBus, 0.6],
  ]) {
    d.gain.setTargetAtTime(v, t, 0.04);
    d.gain.setTargetAtTime(1, t + talk, 0.2);
  }
}
export function playMusic(n) {
  want = n;
  if (!ac || !musicOn) return;
  if (cur && cur.n === n) return;
  stopNow(0.25);
  if (!n || !buf['m_' + n]) return;
  const b = buf['m_' + n],
    s = ac.createBufferSource();
  s.buffer = b;
  s.loop = true;
  const lead = 0.1;
  s.loopStart = lead;
  s.loopEnd = LEN[n] + lead;
  const g = ac.createGain();
  s.connect(g).connect(music);
  s.start(ac.currentTime + 0.05, lead);
  cur = { n, s, g };
}
const LEN = { battle: 33.48837, lobby: 23.22581 };
function stopNow(f = 0.25) {
  if (!cur) return;
  const { s, g } = cur;
  g.gain.setTargetAtTime(0, ac.currentTime, f / 5);
  s.stop(ac.currentTime + f + 0.1);
  cur = null;
}
export function slowMusic(v) {
  if (cur) cur.s.playbackRate.setTargetAtTime(v, ac.currentTime, 0.15);
}
export function fadeMusic(sec = 1) {
  want = null;
  if (cur) stopNow(sec);
}
export function toggleMusic() {
  musicOn = !musicOn;
  if (musicOn) playMusic(want);
  else {
    const w = want;
    stopNow();
    want = w;
  }
  return musicOn;
}
// Sounds for the winner's signature: tick -> [sound, volume]. A list entry with a step repeats: [from, to, step, sound, volume].
const CUES = {
  peter: [
    [106, 'water', 0.7],
    [166, 'rooster', 0.6],
  ],
  andrew: [
    [30, 'djump', 0.6],
    [112, 'punch1', 1],
    [113, 'water', 0.4],
  ],
  james: [
    [57, 'thunder', 1],
    [118, 'heavy', 0.7],
  ],
  john: [
    [0, 96, 12, 'land', 0.5],
    [101, 'legend', 0.8],
  ],
  philip: [
    [46, 'poof', 0.6],
    [66, 150, 8, 'land', 0.4],
  ],
  bart: [
    [28, 'wood', 0.6],
    [116, 'wood', 1],
    [138, 'swingbig', 0.8],
    [176, 'land', 1],
  ],
  matthew: [[4, 160, 12, 'coin', 0.45]],
  thomas: [
    [28, 'select', 0.4],
    [134, 'pickup', 0.8],
    [160, 'legend', 0.8],
  ],
  less: [
    [50, 'ready', 0.6],
    [76, 'ready', 0.8],
    [100, 'heavy', 1],
    [170, 'fall', 0.35],
    [178, 'poof', 0.7],
  ],
  thad: [
    [0, 76, 19, 'swingbig', 0.7],
    [80, 'pickup', 0.8],
    [96, 224, 32, 'land', 0.6],
  ],
  simon: [
    [20, 'fire', 1],
    [54, 'heavy', 1],
    [70, 'fire', 0.8],
  ],
  judas: [
    [6, 54, 16, 'coin', 0.35],
    [62, 'swing', 0.5],
    [100, 152, 13, 'coin', 0.35],
    [160, 'tables', 0.7],
  ],
};
export const cuesAt = (id, t) =>
  (CUES[id] || []).flatMap((c) =>
    c.length === 3 ? (c[0] === t ? [c.slice(1)] : []) : t >= c[0] && t <= c[1] && (t - c[0]) % c[2] === 0 ? [c.slice(3)] : [],
  );
export const sigSfx = (id, t) => cuesAt(id, t).forEach(([n, v]) => sfx(n, v));
