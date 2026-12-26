// Plays the pre-rendered metal, sound effects and announcer (web/audio/*.mp3).
const SFX =
  'punch1 punch2 heavy swing swingbig slash block shieldbreak bow jump djump land poof pickup legend break wood trumpet water fire neigh ark angels die fall splat quake slab dark thunder stampede warn tables coin select ready tick gong rooster baa'.split(
    ' ',
  );
const VOX =
  'title choose vote three two one fight tetelestai golgotha temple manger stampede earthquake darkness tables ark smote final peter andrew james john philip bart matthew thomas less thad simon judas'.split(
    ' ',
  );
let ac, master, music, duck, voxBus;
const buf = {};
let cur = null,
  want = null,
  musicOn = true,
  voxAt = 0;
const last = {};
export function unlock() {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 5;
    comp.connect(ac.destination);
    master = ac.createGain();
    master.gain.value = 0.8;
    master.connect(comp);
    duck = ac.createGain();
    duck.connect(master);
    music = ac.createGain();
    music.gain.value = 0.5;
    music.connect(duck);
    voxBus = ac.createGain();
    voxBus.gain.value = 1.15;
    voxBus.connect(master);
    load();
  }
  if (ac.state !== 'running') ac.resume();
}
const get = async (n) => {
  try {
    const r = await fetch(`audio/${n}.mp3`);
    buf[n] = await ac.decodeAudioData(await r.arrayBuffer());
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
  if (t - (last[n] || 0) < 0.045) return;
  last[n] = t;
  const s = ac.createBufferSource();
  s.buffer = b;
  s.playbackRate.value = /punch|swing|slash|wood|break|jump|land|coin/.test(n) ? 0.9 + Math.random() * 0.22 : 1;
  const g = ac.createGain();
  g.gain.value = vol * 0.7;
  s.connect(g).connect(master);
  s.start();
}
export function say(n, wait = 0) {
  const b = buf['v_' + n];
  if (!b || ac.state !== 'running') return;
  const t = Math.max(ac.currentTime + wait * 0.1, voxAt);
  if (t - ac.currentTime > 1.6) return;
  voxAt = t + b.duration * 0.72;
  const s = ac.createBufferSource();
  s.buffer = b;
  s.connect(voxBus);
  s.start(t);
  duck.gain.setTargetAtTime(0.45, t, 0.04);
  duck.gain.setTargetAtTime(1, t + b.duration * 0.8, 0.2);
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
  const lead = 0.1 + Math.max(0, 0.0);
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
  g.gain.setTargetAtTime(0, ac.currentTime, f / 3);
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
