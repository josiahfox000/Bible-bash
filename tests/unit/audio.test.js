import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { IDS } from '../../src/core/roster.js';
import { SIGS } from '../../src/tv/sigs.js';

// A stand-in for the browser's audio engine with a clock we can move. Every announcer clip is 2.08 s, like "Three!".
let now = 0;
const played = [];
const param = () => ({ value: 1, setTargetAtTime() {}, cancelScheduledValues() {} });
const node = (o = {}) => ({ gain: param(), connect: (x) => x, ...o });
class FakeAudio {
  state = 'running';
  destination = {};
  get currentTime() {
    return now;
  }
  createGain() {
    return node();
  }
  createDynamicsCompressor() {
    return node({ threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() });
  }
  createBufferSource() {
    return node({
      playbackRate: param(),
      start(t = now) {
        played.push({ n: this.buffer.n, at: t, src: this });
      },
      stop(t = now) {
        this.stopped = t;
      },
    });
  }
  async decodeAudioData(d) {
    return { n: d, duration: 2.08 };
  }
}
globalThis.window = { AudioContext: FakeAudio };
globalThis.document = { addEventListener() {}, hidden: false };
globalThis.fetch = async (u) => ({ ok: true, arrayBuffer: async () => u.slice(6, -4) });
const au = await import('../../src/tv/audio.js');
au.unlock();
await new Promise((r) => setTimeout(r, 50));
const at = (t) => {
  now = t;
  played.length = 0;
};

test('the countdown is spoken on the beat and FIGHT is never dropped', () => {
  at(100);
  au.say('golgotha', 3);
  ['three', 'two', 'one', 'fight'].forEach((n, i) => {
    now = 101.83 + i * 0.8;
    au.say(n);
  });
  assert.deepEqual(
    played.map((p) => [p.n, +p.at.toFixed(2)]),
    [
      ['v_golgotha', 100.3],
      ['v_three', 101.83],
      ['v_two', 102.63],
      ['v_one', 103.43],
      ['v_fight', 104.23],
    ],
  );
});
test('ordinary lines wait their turn and stale ones are skipped, but Tetelestai cuts in', () => {
  at(200);
  for (const n of ['peter', 'andrew', 'james', 'john', 'philip']) au.say(n);
  assert.deepEqual(
    played.map((p) => p.n),
    ['v_peter', 'v_andrew'],
  );
  assert.ok(played[1].at >= 200.78);
  au.say('tetelestai');
  assert.equal(played.at(-1).n, 'v_tetelestai');
  assert.equal(played.at(-1).at, 200);
  assert.ok(played[0].src.stopped < 200.5 && played[1].src.stopped < played[1].at);
});
test('only one angel choir sings at a time', () => {
  at(300);
  au.sfx('angels');
  now = 300.5;
  au.sfx('angels');
  now = 303;
  au.sfx('angels');
  assert.equal(played.length, 2);
  assert.ok(played[0].src.stopped < 305);
  au.hushAngels();
  assert.ok(played[1].src.stopped < 307);
});
test('music comes back after being switched off across a screen change', () => {
  at(400);
  au.playMusic('lobby');
  au.toggleMusic();
  au.playMusic('battle');
  assert.deepEqual(
    played.map((p) => p.n),
    ['m_lobby'],
  );
  au.toggleMusic();
  assert.equal(played.at(-1).n, 'm_battle');
});
test('every sound asked for has a file, every file is used, and each signature has sounds inside its length', () => {
  const dir = new URL('../../web/audio/', import.meta.url),
    code = ['audio', 'main', 'view'].map((f) => readFileSync(new URL(`../../src/tv/${f}.js`, import.meta.url), 'utf8')).join('');
  for (const id of IDS) {
    let n = 0;
    for (let t = 0; t <= SIGS[id].dur; t++)
      for (const [s, v] of au.cuesAt(id, t)) {
        n++;
        assert.ok(existsSync(new URL(`s_${s}.mp3`, dir)), `${id}: ${s}`);
        assert.ok(v > 0 && v <= 1);
      }
    assert.ok(n > 0, `${id} is silent`);
  }
  for (const f of readdirSync(dir).filter((f) => f.startsWith('s_'))) assert.match(code, new RegExp(`'${f.slice(2, -4)}'`), f);
});
