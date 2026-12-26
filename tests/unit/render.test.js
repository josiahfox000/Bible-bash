import test from 'node:test';
import assert from 'node:assert/strict';
import { renderPose, SW, SH } from '../../src/tv/rig.js';
import { fightFrames, frameFor } from '../../src/tv/anims.js';
import { placeTags } from '../../src/tv/view.js';
import { IDS } from '../../src/core/roster.js';

test('no fight pose is cut off by the sprite box', () => {
  for (const id of IDS)
    for (const [k, p] of fightFrames()) {
      const { mask } = renderPose(id, typeof p === 'function' ? p() : p);
      let cut = false;
      for (let x = 0; x < SW; x++) cut ||= mask[x] || mask[(SH - 1) * SW + x];
      for (let y = 0; y < SH; y++) cut ||= mask[y * SW] || mask[y * SW + SW - 1];
      assert.ok(!cut, `${id} ${k}`);
    }
});
test('every frame a fighter can show is drawn ahead of time', () => {
  const have = new Set(fightFrames().map(([k]) => k));
  const acts = [
    'punchF',
    'punchB',
    'swing',
    'thrust',
    'bow',
    'slam',
    'blow',
    'ride',
    'hurt',
    'die',
    'descend',
    'jump',
    'fall',
    'run',
    'idle',
  ];
  for (const act of acts)
    for (const air of [true, false])
      for (const tired of [true, false])
        for (let flip = 1; flip > -0.05; flip -= 1 / 22)
          for (let t = 0; t < 80; t++) {
            const [k] = frameFor({ act, t, clock: t, tired, wind: 4, flip: Math.max(0, flip), air });
            assert.ok(have.has(k), `${act} ${k}`);
          }
});
test('name tags never overlap, stay on screen and stay below the HUD', () => {
  let q = 9;
  const R = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 500; n++) {
    const span = n % 2 ? 60 : 640;
    const tags = Array.from({ length: 12 }, () => ({ x: R() * span, y: -60 + R() * (n % 3 ? 400 : 40), w: 10 + R() * 42 }));
    placeTags(tags);
    tags.forEach((a, i) => {
      assert.ok(a.y >= 38 && a.x - a.w / 2 >= 0 && a.x + a.w / 2 <= 640);
      for (const b of tags.slice(0, i)) assert.ok(Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.y - b.y) >= 12);
    });
  }
});
