// Draws a running match and turns rule events into sparks, shakes and sounds.
import { R, art, big, circle, disc, hash, line, text, tw, rot } from './gfx.js';
import { drawFighter, FOE, put, headIcon, drawBoss, bossFrame } from './actor.js';
import { drawBack, drawStage, drawJesus, dove } from './stageart.js';
import { drawFront } from './stageart2.js';
import { drawFruit } from './stageart3.js';
import { drawItem, prop, CHUNK, arrow, RARE, ark, weapon, wheel, GRIP } from './items.js';
import { FRUIT, WEAPONS, PROPS, HP, DESCEND } from '../core/sim.js';
import { byId } from '../core/roster.js';
import { drawSpecials, drawSplash, drawTax, specialFrames, specialSprites, SPLASH } from './specials.js';
import { beast, sprite, OX, OY } from './rig.js';
import { fightFrames } from './anims.js';
import { sfx, say, hushAngels } from './audio.js';
import { bolt } from './sigs.js';
const W = 640,
  H = 360;
const NOWHERE = { drawImage() {} };
export const LABEL = {
  sword: 'SWORD',
  spear: 'SPEAR',
  bow: 'BOW',
  shield: 'SHIELD',
  jawbone: "SAMSON'S JAWBONE",
  trumpet: 'JERICHO TRUMPET',
  staff: "MOSES' STAFF",
  chariot: 'CHARIOT OF FIRE',
  ark: 'ARK OF THE COVENANT',
};
// Name tags. First in the list keeps its place, later ones step out of the way, so nobody's name
// is hidden in a scrum and tags don't flicker between owners. Adds the clamped home spot as `to`.
const TOP = 38; // clear of the HUD
export function placeTags(tags) {
  const done = [];
  for (const t of tags) {
    t.x = Math.max(t.w / 2 + 6, Math.min(W - 6 - t.w / 2, t.x));
    t.y = t.to = Math.max(TOP, t.y);
    const hit = () => done.find((q) => Math.abs(q.x - t.x) < (q.w + t.w) / 2 && Math.abs(q.y - t.y) < 12);
    for (let q; (q = hit()) && t.y >= TOP;) t.y = q.y - 12;
    if (t.y < TOP) {
      t.y = t.to;
      for (let q; (q = hit());) t.y = q.y + 12;
    }
    done.push(t);
  }
}
// Draws everything a match can need ahead of time, one piece per next(), so nothing stutters mid-fight.
export function* prewarm(sim) {
  const frames = fightFrames();
  for (const [k, p] of frames) for (const f of sim.f) yield sprite(f.id, k, p);
  if (sim.team) {
    for (const [k, p] of frames)
      for (const id of ['phil1', 'phil2', 'phil3']) if (!/^(bl|sl|ride|de)/.test(k)) yield sprite(id, k, p);
    for (const st of ['walk', 'swing', 'slam', 'crouch', 'fall', 'dying'])
      for (const act of ['idle', 'run', 'swing', 'slam', 'jump', 'fall', 'hurt', 'die'])
        for (let t = 0; t < 90; t += 2) yield sprite('goliath', ...bossFrame({ st, act, t, wind: 38 }, t));
  }
  for (const f of sim.f) for (const [k, p] of specialFrames(f.id)) yield sprite(f.id, k, p);
  yield* specialSprites();
  const turn = function* (src, key, px, py) {
    for (let i = 0; i < 32; i++) yield rot(NOWHERE, src, key, px, py, 0, 0, (i * Math.PI) / 16);
  };
  for (const T in GRIP) yield* turn(weapon(T), T + '1', ...GRIP[T]);
  yield* turn(arrow(), 'arrow', 10, 3);
  yield* turn(wheel(), 'wheel', 10, 10);
  const kinds = sim.map === 'manger' ? ['horse', 'sheep', 'cow', 'donkey'] : ['horse'];
  for (const k of kinds) for (let i = 0; i < 8; i++) yield beast(k, i);
  if (sim.map === 'den') for (let i = -3; i < 8; i++) yield beast('lion', i);
  for (const t of new Set(sim.props.map((p) => p.type))) {
    const q = prop(t);
    yield* turn(q, 'pr' + t, q.width / 2, q.height / 2);
  }
}
export function createView({ quiet = false } = {}) {
  let ps = [],
    pops = [],
    fx = [],
    shake = 0,
    base = 0, // extra scenery time, so the background stays alive while the match itself is paused
    banner = null,
    singing = false;
  const snd = quiet ? () => {} : sfx,
    voice = quiet ? () => {} : say;
  const part = (x, y, vx, vy, life, col, s = 2, gv = 0.15) => {
    if (ps.length < 700) ps.push({ x, y, vx, vy, life, max: life, col, s, gv });
  };
  const burst = (x, y, n, cols, sp, o = {}) => {
    for (let i = 0; i < n; i++) {
      const a = o.a !== undefined ? o.a + (Math.random() - 0.5) * (o.w ?? 1) : Math.random() * 6.283,
        v = sp * (0.3 + Math.random() * 0.8);
      part(
        x,
        y,
        Math.cos(a) * v,
        Math.sin(a) * v - (o.up || 0),
        (o.life || 24) * (0.5 + Math.random()),
        cols[(Math.random() * cols.length) | 0],
        o.s || 1 + ((Math.random() * 2.4) | 0),
        o.g ?? 0.15,
      );
    }
  };
  const pop = (s, x, y, col = '#fff', life = 45) => pops.push({ s, x, y, col, life, max: life });
  const ban = (s, cols, life = 90) => {
    banner = { s, cols, life, max: life };
  };
  const FIRE = ['#fff6b0', '#ffd23f', '#ff8a1e', '#ff4a18'],
    RED = ['#ffb0a0', '#ff5a40', '#d02a22'];
  const DUST = ['#d8c8a8', '#8a6a4a', '#fff'];
  const STEPS = {
    flood(e) {
      snd('quake', 0.8);
      snd('water', 1);
      shake = 10;
      for (let i = 0; i < 40; i++)
        part(Math.random() * W, H - 4, 0, -4 - Math.random() * 6, 50, ['#bfeaff', '#fff', '#3f8fe8'][i % 3], 3, 0.16);
    },
    gasp(e) {
      snd('djump', 0.4);
      for (let i = 0; i < 9; i++)
        part(
          e.x + (Math.random() - 0.5) * 14,
          e.y,
          (Math.random() - 0.5) * 2,
          -1.5 - Math.random() * 2,
          26,
          i & 1 ? '#fff' : '#bfeaff',
          2,
          0.14,
        );
    },
    drown(e) {
      for (let i = 0; i < 4; i++)
        part(
          e.x + (Math.random() - 0.5) * 8,
          e.y,
          (Math.random() - 0.5) * 0.6,
          -0.8 - Math.random(),
          34,
          i & 1 ? '#fff' : '#bfeaff',
          2,
          -0.02,
        );
      if (Math.random() < 0.3) snd('gulp', 0.25);
    },
    caught() {
      snd('water', 0.6);
    },
    miss() {
      snd('djump', 0.5);
    },
    haul(e) {
      snd('swingbig', 1);
      burst(e.x, e.y, 24, ['#bfeaff', '#fff', '#3f8fe8'], 5, { up: 2 });
      shake = 9;
    },
    mark(e) {
      fx.push({ k: 'ring', x: e.x, y: e.y, t: 0, r: 26, col: '#fff', flat: 1 });
    },
    bolt(e) {
      snd('thunder', 0.7);
      snd('heavy', 0.5);
      fx.push({ k: 'zap', x: e.x, y: e.y, t: 0 });
      burst(e.x, e.y - 4, 16, ['#fff', '#8fb8ff', '#ffe14a'], 5, { up: 2 });
      shake = Math.max(shake, 8);
    },
    screech() {
      snd('eagle', 0.8);
    },
    toss() {
      snd('swing', 0.5);
    },
    crumb(e) {
      burst(e.x, e.y, 7, ['#ffe0a0', '#e6a552', '#9fe0f0'], 2.5);
    },
    sprout(e) {
      snd('wood', 0.8);
      burst(e.x, e.y - 2, 14, ['#3fa03c', '#96e06a', ...DUST], 4, { up: 2 });
      shake = Math.max(shake, 5);
    },
    wither(e) {
      burst(e.x, e.y - 60, 8, ['#3fa03c', '#96e06a', '#1d5a26'], 2);
    },
    stamp(e) {
      snd('slab', 0.8);
      snd('tables', 0.7);
      pop('PAY UP!', e.x, e.y - 62, '#ffcf45', 60);
      shake = 9;
    },
    tax(e) {
      snd('coin', 0.8);
      fx.push({ k: 'tax', x: e.x, y: e.y, tx: e.tx, ty: e.ty, t: 0 });
      pop('TAXED', e.x, e.y - 26, '#ff5a5a', 55);
    },
    stamped(e) {
      snd('slab', 0.35);
      burst(e.x, e.y - 2, 10, ['#c02030', ...DUST], 3, { up: 1 });
      shake = Math.max(shake, 5);
    },
    mini(e) {
      snd('jump', 0.7);
      burst(e.x, e.y, 5, ['#fff', '#ff8f6b'], 2);
    },
    glance(e) {
      snd('block', 0.45);
      burst(e.x, e.y, 7, ['#fff', '#fff6b0', '#ffe14a'], 3, { life: 12 });
      if (e.first) pop('NO DOUBT', e.x, e.y - 30, '#fff6b0', 40);
    },
    whirl() {
      snd('whirl', 1);
    },
    burst(e) {
      snd('swingbig', 1);
      snd('heavy', 1);
      fx.push({ k: 'ring', x: e.x, y: e.y, t: 0, r: e.r, col: '#fff' });
      burst(e.x, e.y, 40, [...DUST, '#b8c8d8'], 7);
      shake = 13;
    },
    dash(e) {
      snd('fire', 0.9);
      snd('swingbig', 0.7);
      burst(e.x, e.y - 20, 24, FIRE, 5);
    },
    smooch(e) {
      snd('smooch', 1);
      fx.push({ k: 'ring', x: e.x, y: e.y, t: 0, r: 34, col: '#ff7aa8' });
      burst(e.x, e.y, 18, ['#ff4f8a', '#ffd0e0', '#d8e0ee'], 4);
      pop('MWAH!', e.x, e.y - 26, '#ff7aa8', 45);
    },
    poof(e) {
      snd('poof', 0.5);
      fx.push({ k: 'puff', x: e.x, y: e.y, t: 0 });
    },
  };
  const special = (e) => STEPS[e.k](e);
  function on(e, sim) {
    switch (e.t) {
      case 'cast':
        fx = fx.filter((f) => f.k !== 'super');
        fx.push({ k: 'super', t: 0, id: e.id, face: e.face, name: e.name, quick: e.quick });
        snd('legend', 0.8);
        voice('sp_' + e.id);
        fx.push({ k: 'ring', x: e.x, y: e.y - 24, t: 0, r: 70, col: byId[e.id].color });
        break;
      case 'charged':
        snd('charged', 0.7);
        pop('SPECIAL READY!', e.x, e.y - 72, '#5ff0ff', 70);
        break;
      case 'special':
        snd(Math.random() < 0.5 ? 'punch1' : 'punch2', 0.8);
        if (e.heavy) snd('heavy', 1);
        fx.push({ k: 'star', x: e.x, y: e.y, t: 0, r: 12 + e.k });
        burst(e.x, e.y, 10 + e.k, ['#fff', '#5ff0ff', '#ffe14a', '#ff8a1e'], 3 + e.k * 0.35);
        shake = Math.max(shake, e.k * 0.5);
        break;
      case 'spfx':
        special(e);
        break;
      case 'punch':
      case 'thudhit':
      case 'hit':
        snd(Math.random() < 0.5 ? 'punch1' : 'punch2', 0.7);
        if (e.heavy) snd('heavy', 1);
        fx.push({ k: 'star', x: e.x + e.dir * -4, y: e.y, t: 0, r: 8 + e.k });
        burst(e.x, e.y, 5 + e.k, ['#fff', '#ffe14a', '#ffab52'], 2 + e.k * 0.3);
        shake = Math.max(shake, e.k * 0.3);
        break;
      case 'club':
        snd('heavy', 1);
        snd('gong', 0.5);
        fx.push({ k: 'star', x: e.x, y: e.y, t: 0, r: 24 });
        fx.push({ k: 'ring', x: e.x, y: e.y, t: 0, r: 60, col: '#fff' });
        burst(e.x, e.y, 30, ['#fff', '#ffe14a', ...RED], 7, { a: e.dir > 0 ? -0.4 : 3.5, w: 1 });
        pop('WHAM!', e.x, e.y - 34, '#ffe14a', 50);
        shake = 14;
        break;
      case 'foe':
        snd('djump', 0.3);
        break;
      case 'wave':
        snd('trumpet', 0.8);
        voice('wave' + e.n);
        ban(`WAVE ${e.n}`, undefined, 100);
        break;
      case 'clear':
        snd('ready', 1);
        ban(e.n < 3 ? `WAVE ${e.n} CLEARED` : 'IT GOT QUIET...', ['#fff', '#d8ffd0', '#5dff5a'], 110);
        break;
      case 'goliath':
        snd('roar', 1);
        snd('quake', 0.8);
        voice('goliath');
        ban('GOLIATH!', undefined, 150);
        break;
      case 'windup':
        snd('warn', 0.35);
        break;
      case 'clubswing':
      case 'leap':
        snd('swingbig', 1);
        break;
      case 'stomp':
        snd('slab', 1);
        shake = Math.max(shake, 11);
        burst(e.x, e.y - 2, 30, ['#d8c8a8', '#8a6a4a', '#fff'], 5, { up: 2, s: 3 });
        break;
      case 'bosshit':
        snd(e.dmg > 15 ? 'heavy' : Math.random() < 0.5 ? 'punch1' : 'punch2', 0.7);
        fx.push({ k: 'star', x: e.x, y: e.y, t: 0, r: 8 + e.dmg * 0.4 });
        burst(e.x, e.y, 6, ['#fff', '#ffcf45', ...RED], 3);
        break;
      case 'rage':
        snd('roar', 1);
        ban('GOLIATH IS ANGRY', undefined, 100);
        shake = 10;
        break;
      case 'stone':
        // one smooth stone, right in the forehead
        snd('gong', 1);
        snd('heavy', 1);
        fx.push({ k: 'star', x: e.x, y: e.y, t: 0, r: 34 });
        fx.push({ k: 'ring', x: e.x, y: e.y, t: 0, r: 90, col: '#fff2a0' });
        burst(e.x, e.y, 40, ['#fff', '#ffe14a', '#9a94a8'], 6);
        pop('BONK', e.x, e.y - 24, '#fff', 70);
        sim.freeze = 14;
        break;
      case 'fallen':
        snd('angels', 0.6);
        voice('fallen');
        ban('GOLIATH HAS FALLEN', ['#fff', '#fff2a0', '#ffcf45', '#ff8a1e'], 100);
        break;
      case 'slash':
        snd(e.heavy ? 'heavy' : 'slash', 0.8);
        if (e.heavy) {
          snd('gong', 0.35);
          fx.push({ k: 'ring', x: e.x, y: e.y, t: 0, r: 46, col: '#fff' });
          shake = Math.max(shake, 6);
        }
        fx.push({ k: 'star', x: e.x, y: e.y, t: 0, r: 10 + e.k });
        burst(e.x, e.y, 9, ['#fff', ...RED], 3);
        break;
      case 'burn':
        snd('heavy', 1);
        burst(e.x, e.y, 24, FIRE, 4, { up: 1 });
        shake = Math.max(shake, 5);
        break;
      case 'splash':
        snd('heavy', 0.6);
        burst(e.x, e.y, 20, ['#fff', '#8fdcff', '#2f7fd8'], 4, { up: 1 });
        break;
      case 'blast':
        snd('punch2', 0.7);
        burst(e.x, e.y, 10, ['#fff2a0', '#ffcf45'], 3);
        break;
      case 'trample':
        snd('heavy', 0.9);
        burst(e.x, e.y, 16, ['#d8c8a8', '#fff', ...RED], 4);
        shake = Math.max(shake, 5);
        break;
      case 'block':
        snd('block', 0.7);
        burst(e.x, e.y, 8, ['#fff', '#ffe14a'], 3, { life: 12 });
        break;
      case 'shieldbreak':
        snd('shieldbreak', 1);
        burst(e.x, e.y, 26, ['#c93a2c', '#ffcf45', '#8a5a2c', '#fff'], 4);
        pop('SHATTERED', e.x, e.y - 26, '#ff8a6a');
        break;
      case 'swing':
        snd(e.wk === 'jawbone' || e.wk === 'staff' ? 'swingbig' : 'swing', e.wk === 'fist' ? 0.25 : 0.5);
        break;
      case 'shoot':
        snd('bow', 0.7);
        break;
      case 'jump':
        snd('jump', 0.3);
        burst(e.x, e.y, 4, ['#d8c8a8'], 1, { life: 12, g: 0 });
        break;
      case 'djump':
        snd('djump', 0.35);
        fx.push({ k: 'ring', x: e.x, y: e.y, t: 0, r: 14, col: '#ffffff', flat: 1 });
        break;
      case 'land':
        snd('land', 0.3);
        burst(e.x, e.y, 5, ['#d8c8a8', '#a89878'], 1.4, { life: 12, g: 0 });
        break;
      case 'thud':
        snd('wood', 0.5);
        burst(e.x, e.y, 5, ['#c98e54'], 2);
        break;
      case 'break':
        snd(e.type === 'jar' || e.type === 'urn' ? 'break' : 'wood', 0.8);
        burst(e.x, e.y, 26, CHUNK[e.type] || ['#fff'], 4, { up: 1.2, life: 40, s: 3 });
        shake = Math.max(shake, 1.5);
        if (e.type === 'cage')
          for (let i = 0; i < 3; i++)
            fx.push({ k: 'dove', x: e.x, y: e.y, vx: (Math.random() - 0.5) * 5, vy: -1.5 - Math.random(), t: 0 });
        break;
      case 'spawn':
        snd('poof', 0.3);
        fx.push({ k: 'puff', x: e.x, y: e.y, t: 0 });
        if (e.type === 'ark') {
          snd('legend', 1);
          voice('ark', 1);
          ban('DO NOT TOUCH THE ARK', ['#fff', '#fff2a0', '#ffcf45', '#ff8a1e'], 130);
        } else if (e.rarity === 'legendary') snd('legend', 0.8);
        break;
      case 'poof':
      case 'vanish':
        snd('poof', 0.4);
        fx.push({ k: 'puff', x: e.x, y: e.y, t: 0 });
        break;
      case 'pickup':
        snd(e.rarity === 'common' ? 'pickup' : 'legend', 0.7);
        pop(LABEL[e.type], e.x, e.y - 46, RARE[e.rarity], 55);
        burst(e.x, e.y, 12, [RARE[e.rarity], '#fff'], 2.4, { g: 0 });
        if (e.type === 'chariot') {
          snd('fire', 1);
          snd('neigh', 0.8);
        }
        break;
      case 'longer':
        pop(e.lv >= 6 ? 'MAX SWORD!' : 'LONGER SWORD!', e.x, e.y - 30, '#dfe7f4');
        snd('slash', 0.6);
        break;
      case 'spent':
        pop(e.type === 'chariot' ? 'BURNED OUT' : 'USED UP', e.x, e.y - 24, '#a89eb4', 35);
        snd('poof', 0.5);
        if (e.type === 'chariot') burst(e.x, e.y, 30, ['#5c566a', '#9a94a8', ...FIRE], 2, { up: 1 });
        break;
      case 'trumpet':
        snd('trumpet', 1);
        shake = Math.max(shake, 5);
        break;
      case 'water':
        snd('water', 1);
        shake = Math.max(shake, 6);
        burst(e.x, e.y, 30, ['#fff', '#8fdcff', '#2f7fd8'], 5, { a: -1.57, w: 1.6 });
        break;
      case 'ko': {
        if (e.foe) {
          snd(e.how === 'fall' ? 'splat' : 'die', 0.45);
          fx.push({ k: 'puff', x: e.x, y: Math.min(H - 6, e.y - 14), t: 0 });
          burst(e.x, Math.min(H - 6, e.y - 18), 18, [...RED, '#ffcf45'], 4, { up: 1 });
          const k = e.by && sim.f.find((f) => f.pid === e.by);
          if (k) pop('KO!', k.x, k.y - 70, '#ffe14a', 35);
          break;
        }
        const c = byId[e.id].color;
        if (e.how === 'fall') {
          snd('splat', 0.9);
          fx.push({ k: 'column', x: e.x, y: e.y, t: 0, col: c });
          burst(e.x, Math.min(H - 4, e.y), 40, [c, '#fff'], 7, { a: e.y >= H - 6 ? -1.57 : e.x < 320 ? 0 : 3.14, w: 1 });
          shake = Math.max(shake, 7);
        } else if (e.how === 'eaten') {
          fx.push({ k: 'soul', x: e.x, y: Math.min(e.y, 250), t: 0, id: e.id });
          pop('GULP!', e.x, Math.max(60, e.y - 64), '#3cc8b0', 70);
        } else if (e.how === 'ark') {
          snd('ark', 1);
          voice('smote', 1);
          fx.push({ k: 'smite', x: e.x, y: e.y, t: 0 });
          ban('SMITTEN!', ['#fff', '#fff2a0', '#ffcf45', '#ff8a1e'], 90);
          shake = 12;
          burst(e.x, e.y - 20, 60, ['#fff', '#fff2a0', '#ffcf45'], 6);
        } else {
          snd('die', 0.9);
          fx.push({ k: 'soul', x: e.x, y: e.y, t: 0, id: e.id });
          burst(e.x, e.y - 22, 26, RED, 4);
          shake = Math.max(shake, 5);
        }
        const by = e.by && sim.f.find((f) => f.pid === e.by);
        pop(
          e.stocks > 0 ? `${e.stocks} LEFT` : 'ELIMINATED',
          Math.max(40, Math.min(600, e.x)),
          Math.min(e.y - 50, 300),
          e.stocks > 0 ? '#fff' : '#ff5a40',
          70,
        );
        if (by) pop('KO!', by.x, by.y - 70, '#ffe14a', 50);
        break;
      }
      case 'heaven':
        snd('angels', 0.8);
        singing = !quiet;
        fx.push({ k: 'heaven', x: e.x, t: 0, pid: 0 });
        break;
      case 'final':
        if (sim.over) break;
        voice('final');
        ban('FINAL TWO', undefined, 80);
        break;
      case 'warn':
        if (e.kind === 'quake') {
          snd('quake', 1);
          voice('earthquake');
          ban('EARTHQUAKE', ['#ffe0b0', '#ff8a4a', '#b03a1c'], 120);
        } else if (e.kind === 'dark') {
          voice('darkness');
          ban('DARKNESS FALLS', ['#d8c8ff', '#8a6ae0', '#4a2a90'], 80);
        } else if (e.kind === 'stampede') {
          snd('warn', 0.8);
          snd('baa', 0.7);
          voice('stampede');
          ban('STAMPEDE!', undefined, 110);
        } else if (e.kind === 'walls') {
          snd('quake', 0.8);
          voice('walls');
          ban('THE SEA IS CLOSING', ['#fff', '#bfeaff', '#4ab0f0', '#1f5cb0'], 105);
        } else if (e.kind === 'babble') {
          snd('warn', 0.8);
          ban('ONE LANGUAGE? NOPE', ['#fff', '#fff2a0', '#ffcf45', '#ff8a1e'], 95);
        } else if (e.kind === 'gulp') {
          snd('gulp', 1);
          voice('gulp');
          ban('GET OFF THE TONGUE', ['#fff', '#ffc0c0', '#f07888', '#b02a4a'], 110);
        } else if (e.kind === 'lions') {
          snd('roar', 1);
          voice('lions');
          ban('LIONS!', undefined, 105);
        } else if (e.kind === 'flames') {
          snd('fire', 1);
          voice('flames');
          ban('SEVEN TIMES HOTTER', undefined, 105);
        } else if (e.kind === 'stone') {
          snd('quake', 0.9);
          voice('stone');
          ban('THE STONE IS LOOSE', ['#fff', '#fff2d0', '#e0c090', '#8a6a4a'], 110);
        } else if (e.kind === 'serpent') {
          snd('hiss', 1);
          voice('serpent');
          ban('THE SERPENT!', ['#fff', '#e8ffb0', '#8ad83a', '#2f7a1c'], 85);
        } else if (e.kind === 'devour') {
          snd('levi', 1);
          voice('devour');
          ban('LEVIATHAN!', ['#fff', '#c8fff0', '#3cc8b0', '#0e6a68'], 110);
        } else if (e.kind === 'roof') {
          snd('quake', 1);
          voice('roof');
          ban('SAMSON IS PUSHING!', undefined, 95);
        } else ban('...', ['#fff', '#ddd'], 60);
        break;
      case 'walls':
      case 'gulp':
        snd('water', 1);
        shake = 7;
        break;
      case 'babble':
        voice('babble');
        snd('thunder', 0.7);
        ban('LEFT IS RIGHT!', ['#fff', '#e8d0ff', '#c08bff', '#7747cc'], 80);
        shake = 7;
        break;
      case 'unbabble':
        snd('ready', 0.7);
        ban('BACK TO NORMAL', ['#fff', '#d8ffd0', '#5dff5a'], 60);
        break;
      case 'burp':
        snd('burp', 1);
        ban('BUUURP', ['#fff', '#d8ffd0', '#74cf55', '#24641f'], 70);
        shake = 12;
        for (let i = 0; i < 60; i++)
          part(
            Math.random() * W,
            300,
            (Math.random() - 0.5) * 3,
            -4 - Math.random() * 7,
            50,
            ['#8af0c0', '#fff', '#4ab890'][i % 3],
            3,
          );
        break;
      case 'lions':
        snd('roar', 0.8);
        shake = 5;
        break;
      case 'rise':
        snd('water', 1);
        snd('levi', 0.7);
        shake = 9;
        break;
      case 'chomp':
        snd('chomp', 1);
        shake = 20;
        for (let i = 0; i < 90; i++)
          part(
            320 + e.dir * (10 + Math.random() * 270),
            200 + Math.random() * 110,
            (Math.random() - 0.5) * 9,
            -3 - Math.random() * 7,
            60,
            ['#c8945a', '#6e4424', '#fff', '#8e2832'][i & 3],
            2 + (i % 4),
          );
        break;
      case 'sail':
        snd('burp', 0.9);
        break;
      case 'alongside':
        snd('trumpet', 0.7);
        voice('rescue');
        ban('ABANDON SHIP!', ['#fff', '#d8ffd0', '#5dff5a', '#24641f'], 90);
        break;
      case 'rescued':
        snd('ready', 0.7);
        break;
      case 'loose':
        snd('swingbig', 0.8);
        break;
      case 'stoneland':
        snd('slab', 1);
        shake = 12;
        burst(e.x, e.y - 4, 26, ['#c8b090', '#8a7458', '#fff2d0'], 4, { a: -1.57, w: 2.6 });
        break;
      case 'hiss':
        snd('hiss', 0.6);
        break;
      case 'lunge':
        snd('swingbig', 1);
        snd('hiss', 0.9);
        shake = 5;
        break;
      case 'roof':
        snd('thunder', 0.8);
        shake = 9;
        break;
      case 'rubble':
        snd('break', 0.4);
        shake = Math.max(shake, 3);
        burst(e.x, e.y - 4, 12, ['#d8c8b0', '#9a8870', '#6a5a4c'], 3, { a: -1.57, w: 2.4 });
        break;
      case 'fruit':
        snd('munch', 0.9);
        pop('+' + FRUIT.heal, e.x, e.y - 8, '#5dff5a', 50);
        burst(e.x, e.y, 14, ['#5dff5a', '#fff', '#ffe14a'], 2.2, { g: 0 });
        break;
      case 'pounce':
        snd('roar', 0.35);
        snd('swingbig', 0.6);
        break;
      case 'bop':
        snd('punch1', 0.8);
        fx.push({ k: 'star', x: e.x, y: e.y, t: 0, r: 12 });
        burst(e.x, e.y, 10, ['#efc060', '#fff', '#b54c2e'], 3);
        break;
      case 'glow':
        snd('warn', 0.35);
        break;
      case 'flames':
        snd('fire', 1);
        shake = 5;
        for (const x of e.xs) burst(x, 286, 16, FIRE, 5, { a: -1.57, w: 1 });
        break;
      case 'darkfall':
        snd('dark', 1);
        break;
      case 'jesus':
        voice('tables');
        ban('NOT IN MY HOUSE', undefined, 100);
        snd('thunder', 0.7);
        shake = 5;
        break;
      case 'flip':
        snd('tables', 1);
        shake = 8;
        for (let i = 0; i < 34; i++)
          part(
            e.x,
            e.y,
            (Math.random() - 0.3) * 6 * e.dir,
            -2 - Math.random() * 6,
            50 + Math.random() * 30,
            ['#ffcf45', '#fff2a0', '#c9d2e0'][i % 3],
            3,
            0.2,
          );
        break;
      case 'stampede':
        snd('stampede', 1);
        break;
      case 'crack':
        snd('slab', 1);
        shake = 9;
        for (const x of e.segs) burst(x, 296, 30, ['#8a5a48', '#6b4238', '#4a2c2c'], 4, { s: 4 });
        break;
      case 'slab':
        snd('slab', 1);
        shake = 9;
        for (const x of e.segs) burst(x, 292, 24, ['#e0a878', '#8a5a48'], 4, { up: 2 });
        break;
      case 'finish':
        banner = null;
        break;
    }
  }
  function step(sim) {
    for (const p of ps) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gv;
      p.vx *= 0.97;
      p.life--;
    }
    ps = ps.filter((p) => p.life > 0);
    for (const p of pops) p.life--;
    pops = pops.filter((p) => p.life > 0);
    for (const f of fx) {
      f.t++;
      if (f.k === 'dove') {
        f.x += f.vx;
        f.y += f.vy;
        f.vx *= 1.01;
      }
    }
    fx = fx.filter(
      (f) =>
        f.t <
        {
          star: 9,
          ring: 14,
          puff: 16,
          column: 34,
          smite: 60,
          soul: 80,
          super: SPLASH,
          zap: 14,
          tax: 42,
          heaven: DESCEND + 40,
          dove: 150,
        }[f.k],
    );
    if (singing && !sim.f.some((f) => f.st === 'descend')) {
      singing = false;
      hushAngels();
    }
    if (banner && --banner.life <= 0) banner = null;
    shake *= 0.86;
    if (shake < 0.3) shake = 0;
    for (const f of sim.f) {
      if (f.chariot) {
        for (let i = 0; i < 3; i++)
          part(
            f.x - f.face * (6 + Math.random() * 26),
            f.y - Math.random() * 16,
            -f.face * Math.random() * 2,
            -Math.random() * 1.6,
            16 + Math.random() * 14,
            FIRE[(Math.random() * 4) | 0],
            3,
            -0.04,
          );
      }
      if (f.st === 'play' && f.stun > 6 && Math.hypot(f.vx, f.vy) > 5) part(f.x, f.y - 20, 0, 0, 14, '#ffffff', 3, 0);
      if (f.st === 'play' && f.hp <= 20 && !f.foe && Math.random() < 0.08)
        part(f.x + f.face * 7, f.y - 38, f.face * 0.5, -0.6, 16, '#8fdcff', 2, 0.12);
    }
    for (const b of sim.beasts) if (Math.random() < 0.5) part(b.x - b.d * 10, b.y - 2, -b.d, -Math.random(), 18, '#d8c8a8', 3, 0);
  }
  const shadow = (g, sim, f) => {
    if (f.st !== 'play' && f.st !== 'descend') return;
    let y = 1e9;
    for (const s of [...sim.floor.filter((q) => !q.gone), ...sim.plats])
      if (f.x > s.x && f.x < s.x + s.w && s.y >= f.y - 2 && s.y < y) y = s.y;
    if (y > 400) return;
    const r = Math.max(3, 11 - (y - f.y) * 0.07);
    g.save();
    g.globalAlpha = 0.4;
    disc(g, '#05020a', f.x, y + 2, r, 2);
    g.restore();
  };
  function draw(g, sim, o = {}) {
    const c = sim.clock + base;
    const sh = shake + sim.rumble;
    const sx = sh ? Math.round((Math.random() - 0.5) * sh * 2) : 0,
      sy = sh ? Math.round((Math.random() - 0.5) * sh * 2) : 0;
    g.save();
    if (!o.zoom) g.translate(sx, sy);
    drawBack(g, sim.map, c, sim);
    if (sx || sy) {
      R(g, '#05020a', -20, H, W + 40, 20);
    }
    for (const e of fx)
      if (e.k === 'heaven') {
        const u = Math.min(1, e.t / 20) * Math.min(1, (DESCEND + 40 - e.t) / 30);
        const f = sim.f.find((q) => q.st === 'descend' && Math.abs(q.x - e.x) < 200);
        g.save();
        g.globalCompositeOperation = 'lighter';
        g.globalAlpha = 0.34 * u;
        g.fillStyle = '#ffe8a0';
        g.beginPath();
        g.moveTo(e.x - 26, 0);
        g.lineTo(e.x + 26, 0);
        g.lineTo(e.x + 58, 300);
        g.lineTo(e.x - 58, 300);
        g.fill();
        g.globalAlpha = 0.3 * u;
        g.beginPath();
        g.moveTo(e.x - 12, 0);
        g.lineTo(e.x + 12, 0);
        g.lineTo(e.x + 26, 300);
        g.lineTo(e.x - 26, 300);
        g.fill();
        g.restore();
        g.save();
        g.globalAlpha = u;
        for (let i = 0; i < 14; i++) {
          const s = i < 7 ? -1 : 1,
            k = i % 7;
          disc(g, k & 1 ? '#fff' : '#ffe8b8', e.x + s * (24 + k * 8 + u * 10), 24 + (k % 3) * 7, 13, 8);
        }
        for (let i = 0; i < 8; i++) R(g, '#fff6d0', e.x - 40 + hash(i) * 80, 30 + ((hash(i + 3) * 260 + e.t * 1.5) % 260), 1, 4);
        for (const s of [-1, 1]) {
          const ax = e.x + s * 44,
            ay = 56 + Math.sin(e.t * 0.1 + s) * 3;
          disc(g, '#fff', ax, ay, 4, 7);
          disc(g, '#e8b088', ax, ay - 8, 3);
          circle(g, '#ffe14a', ax, ay - 14, 3, 1);
          line(g, '#fff', ax, ay - 2, ax + s * 9, ay - 8 - ((e.t >> 3) & 1) * 3, 2);
          line(g, '#ffcf45', ax - s * 3, ay - 7, ax - s * 11, ay - 9, 2);
        }
        g.restore();
      }
    drawStage(g, sim.map, sim);
    if (sim.jesus) drawJesus(g, sim.jesus, c);
    if (sim.hz.kind === 'stampede' && sim.hz.t < 130 && (sim.hz.t >> 3) & 1) {
      const d = sim.hz.dir;
      g.save();
      g.globalAlpha = 0.45;
      R(g, '#ff3018', sim.floor[0].x, sim.floor[0].y - 30, sim.floor[0].w, 30);
      g.restore();
      for (let i = 0; i < 9; i++) text(g, d > 0 ? '!' : '!', 90 + i * 58, sim.floor[0].y - 22, '#ffe14a', 0.5);
      for (let i = 0; i < 5; i++) {
        const x = (d > 0 ? 6 : 634) + d * i * 8;
        for (let k = 0; k < 8; k++) R(g, '#ffe14a', x + d * (k < 4 ? k : 7 - k), sim.floor[0].y - 24 + k * 2, 3, 2);
      }
    }
    for (const p of sim.props) {
      const q = prop(p.type),
        z = PROPS[p.type];
      if (p.fly || p.rot) rot(g, q, 'pr' + p.type, q.width / 2, q.height / 2, p.x, p.y - z.h / 2, (p.rot * Math.PI) / 180);
      else {
        const a = sim.clock - p.born;
        g.drawImage(q, Math.round(p.x - q.width / 2), Math.round(p.y - q.height + 1));
        if (a < 4 && sim.clock > 10) disc(g, '#fff', p.x, p.y - 8, 8 - a);
      }
    }
    for (const it of sim.items) drawItem(g, it, c, RARE[WEAPONS[it.type].rarity]);
    drawFruit(g, sim, c);
    if (!o.zoom) for (const f of sim.f) shadow(g, sim, f);
    const B = sim.boss;
    if (B) {
      g.save();
      g.globalAlpha = 0.45;
      disc(g, '#05020a', B.x, B.floor + 2, Math.max(8, 32 - (B.floor - B.y) * 0.1), 4);
      g.restore();
      if (B.st === 'swing' && B.t < B.wind && (c >> 2) & 1) {
        g.save();
        g.globalAlpha = 0.3;
        R(g, '#ff3018', B.d > 0 ? B.x : B.x - 104, B.y - 110, 104, 110);
        g.restore();
      }
      drawBoss(g, B, c);
      if (['swing', 'slam', 'crouch'].includes(B.st) && B.t < (B.wind || 30) && (c >> 2) & 1)
        big(g, '!', B.x, Math.max(34, B.y - 150), 3);
      if (B.st === 'dying' && B.t < 34)
        for (let i = 0; i < 5; i++)
          R(g, '#ffe14a', B.x + Math.cos(c * 0.2 + i * 1.26) * 26 - 2, B.y - 122 + Math.sin(c * 0.2 + i * 1.26) * 6, 4, 4);
    }
    // knocked-out flash: behind the fighters, so it never hides the ones still fighting
    for (const e of fx)
      if (e.k === 'column') {
        const u = 1 - e.t / 34;
        g.save();
        g.globalAlpha = u;
        const ver = e.y >= H - 4;
        for (const [k, col] of [
          [1, e.col],
          [0.5, '#fff'],
        ]) {
          if (ver) R(g, col, e.x - 22 * u * k, 0, 44 * u * k, H);
          else R(g, col, 0, e.y - 40 * u * k, W, 44 * u * k);
        }
        g.restore();
      }
    const order = [...sim.f].sort((a, b) => (a.st === 'play') - (b.st === 'play'));
    for (const f of order) {
      if (f.st === 'out' || (f.st === 'dead' && (f.how !== 'hp' || f.t > 70)) || (f.st === 'dying' && f.how === 'ark')) continue;
      if (f.st === 'dead' && f.t > 50 && f.t & 2) continue;
      if (f.st === 'dying' && f.t > 60 && f.t & 2) continue;
      if (f === o.star) continue;
      drawFighter(g, f, c, { still: sim.clock < 60, team: sim.team });
    }
    if (sim.hz.kind === 'dark') {
      // drawn under shots, waves and sparks, so blows light up the dark
      const t = sim.hz.t,
        a = Math.max(0, t < 60 ? t / 170 : Math.min(0.955, 0.35 + (t - 60) / 33, (560 - t) / 20));
      g.save();
      g.globalAlpha = a;
      R(g, '#030108', -20, -20, W + 40, H + 40);
      g.restore();
      if (a > 0.6) {
        for (const s of [...sim.floor.filter((q) => !q.gone), ...sim.plats]) R(g, '#3c3260', s.x, s.y, s.w, 1);
        for (const it of sim.items)
          if (it.type === 'ark') drawItem(g, it, c, RARE.legendary);
          else R(g, RARE[WEAPONS[it.type].rarity], it.x - 2, it.y - 13, 5, 5);
        for (const f of order)
          if ((f.st === 'play' || f.st === 'descend') && f !== o.star)
            drawFighter(g, f, c, { outline: f.foe ? FOE : byId[f.id].color });
        if (B) drawBoss(g, B, c, '#ff5a30');
      }
    }
    for (const q of sim.shocks || []) {
      // a ridge of broken ground racing along the floor: jump it
      const u = Math.min(1, q.t / 4, (60 - q.t) / 12);
      for (let i = -3; i <= 3; i++) {
        const hh = (17 - Math.abs(i) * 4) * u * (0.8 + 0.3 * hash(i + (c >> 1)));
        R(g, '#12080f', q.x + i * 5 - 1, q.y - hh - 1, 6, hh + 1);
        R(g, i & 1 ? '#8a6a4a' : '#c8a070', q.x + i * 5, q.y - hh, 4, hh);
        R(g, '#ffe0b0', q.x + i * 5, q.y - hh, 4, 2);
      }
    }
    for (const b of sim.beasts)
      put(g, beast(b.k, ((c + (b.ph | 0)) >> 1) & 7).c, b.x, b.y - Math.abs(Math.sin((c + b.ph) * 0.3)) * 3, b.d);
    for (const L of sim.lions) {
      const ph =
          L.st === 'crouch'
            ? -3
            : L.st === 'leap'
              ? 2
              : L.st === 'rest' || L.st === 'hurt'
                ? -1 - ((c >> 4) & 1)
                : Math.abs(L.vx) > 0.4
                  ? ((c + (L.ph | 0)) >> (L.st === 'out' ? 1 : 2)) & 7
                  : -1,
        x = L.x + (L.st === 'crouch' ? Math.sin(c * 1.4) : 0);
      if (L.st === 'in') {
        g.save();
        g.globalAlpha = Math.max(0, Math.min(1, L.t / 20));
      }
      put(g, beast('lion', ph).c, x, L.y + (ph === -3 ? 2 : 0), L.d);
      if (L.st === 'in') g.restore();
      if (L.st === 'crouch' && (c >> 2) & 1) big(g, '!', x, L.y - 50, 2);
      if (L.st === 'hurt')
        for (let i = 0; i < 3; i++)
          R(g, '#ffe14a', x + Math.cos(c * 0.2 + i * 2.1) * 12 - 1, L.y - 36 + Math.sin(c * 0.2 + i * 2.1) * 3, 3, 3);
    }
    for (const s of sim.shots) rot(g, arrow(), 'arrow', 10, 3, s.x, s.y, Math.atan2(s.vy, Math.abs(s.vx)), s.vx < 0);
    for (const w of sim.waves) {
      const u = Math.min(1, w.t / 6) * Math.min(1, (32 - w.t) / 10),
        h = 56 * u;
      for (let i = 0; i < 26; i += 2) {
        const k = i / 26,
          hh = h * Math.sin((0.25 + k * 0.75) * Math.PI * 0.5) * (1 - 0.15 * Math.sin(c * 0.6 + i));
        const x = w.x + (i - 16) * w.d;
        R(g, '#1c4fa8', x, w.y - hh, 2, hh);
        R(g, '#3f8fe8', x, w.y - hh, 2, hh * 0.6);
        R(g, '#bfeaff', x, w.y - hh, 2, 4);
        if (hash(i + c) > 0.7) R(g, '#fff', x + w.d * 2, w.y - hh - 3 - hash(c + i) * 7, 2, 2);
      }
    }
    for (const r of sim.rings) {
      circle(g, '#ffcf45', r.x, r.y, r.r, 3);
      circle(g, '#fff6d0', r.x, r.y, r.r - 4, 2);
      g.save();
      g.globalAlpha = 0.5;
      circle(g, '#ffcf45', r.x, r.y, r.r * 0.7, 2);
      circle(g, '#ffcf45', r.x, r.y, r.r * 0.45, 1);
      g.restore();
    }
    drawSpecials(g, sim, c);
    drawFront(g, sim, c);
    for (const p of ps) {
      g.globalAlpha = Math.min(1, (p.life / p.max) * 2);
      R(g, p.col, p.x, p.y, p.s, p.s);
    }
    g.globalAlpha = 1;
    for (const e of fx) {
      if (e.k === 'star') {
        const r = e.r * (1 - e.t / 12);
        for (let i = 0; i < 8; i++) {
          const a = i * 0.785 + e.r,
            l = r * (i & 1 ? 0.6 : 1.3);
          line(g, i & 1 ? '#ffe14a' : '#fff', e.x, e.y, e.x + Math.cos(a) * l, e.y + Math.sin(a) * l, e.t < 4 ? 2 : 1);
        }
        if (e.t < 5) disc(g, '#fff', e.x, e.y, r * 0.5);
      } else if (e.k === 'zap') {
        if (e.t < 11) for (let i = 0; i < 2; i++) bolt(g, e.x + i * 5, 34, e.y, (e.t >> 1) + i * 7 + (e.x | 0), 4);
        g.save();
        g.globalAlpha = Math.max(0, 0.28 - e.t / 40);
        R(g, '#fff', 0, 0, W, H);
        g.restore();
      } else if (e.k === 'tax') drawTax(g, e);
      else if (e.k === 'ring') {
        const r = (e.r * e.t) / 14;
        if (e.flat) {
          for (let i = 0; i < 20; i++) R(g, e.col, e.x + Math.cos(i * 0.314) * r, e.y + Math.sin(i * 0.314) * r * 0.3, 2, 1);
        } else circle(g, e.col, e.x, e.y, r, e.t < 7 ? 2 : 1);
      } else if (e.k === 'puff') {
        for (let i = 0; i < 7; i++) {
          const a = i * 0.9,
            d = e.t * 0.9;
          disc(g, e.t < 8 ? '#fff' : '#cfc8dc', e.x + Math.cos(a) * d, e.y + Math.sin(a) * d * 0.7, Math.max(0, 5 - e.t / 3.4));
        }
      } else if (e.k === 'dove') dove(g, e.x, e.y, e.t);
      else if (e.k === 'smite') {
        const u = 1 - e.t / 60;
        if (e.t < 26) {
          for (let i = 0; i < 3; i++) bolt(g, e.x + (i - 1) * 8, -10, e.y, (e.t >> 1) + i * 9, 3);
        }
        g.save();
        g.globalAlpha = Math.max(0, 0.8 - e.t / 20);
        R(g, '#fff', 0, 0, W, H);
        g.globalAlpha = u;
        g.drawImage(ark(), Math.round(e.x - 21), Math.round(e.y - 34 - e.t * 0.8));
        g.restore();
        for (let i = 0; i < 9; i++) R(g, i & 1 ? '#5c566a' : '#2a2634', e.x - 12 + i * 3, e.y - 3 - hash(i) * 4 * u, 3, 4);
        R(g, '#7a4423', e.x - 7, e.y - 3, 5, 3);
        R(g, '#7a4423', e.x + 3, e.y - 3, 5, 3);
      } else if (e.k === 'soul') {
        if (e.t < 24) continue;
        g.save();
        g.globalAlpha = Math.max(0, 1 - (e.t - 24) / 54);
        const y = e.y - 30 - (e.t - 24) * 1.4;
        g.drawImage(headIcon(e.id), Math.round(e.x - 8 + Math.sin(e.t * 0.15) * 4), Math.round(y));
        circle(g, '#ffe14a', e.x + Math.sin(e.t * 0.15) * 4, y - 3, 5, 1);
        const f = (e.t >> 2) & 1;
        for (const s of [-1, 1])
          for (let i = 0; i < 5; i++)
            R(g, '#fff', e.x + s * (8 + i * 2) + Math.sin(e.t * 0.15) * 4, y + 6 - i * (f ? 1.4 : 0.2), 2, 6 - i);
        g.restore();
      }
    }
    if (!o.zoom && !sim.over)
      for (const it of sim.items)
        if (
          it.age > 12 &&
          sim.f.some((f) => f.st === 'play' && Math.abs(it.x - f.x) < 18 && it.y > f.y - 34 && it.y < f.y + 12)
        ) {
          const s = LABEL[it.type] + (it.type === 'ark' ? '' : ': PRESS FIGHT');
          text(g, s, Math.max(tw(s) / 2 + 3, Math.min(W - 3 - tw(s) / 2, it.x)), it.y + 5, RARE[WEAPONS[it.type].rarity], 0.5);
        }
    if (!o.zoom) {
      const tags = sim.f
        .filter((f) => !f.foe && (f.st === 'play' || f.st === 'descend'))
        .map((f) => ({
          f,
          x: f.x,
          y: f.st === 'descend' ? f.y + 5 : f.y - 57 - (f.chariot ? 8 : 0), // under the feet while coming down from heaven
          w: tw(f.name) + 4,
        }));
      placeTags(tags);
      for (const f of sim.f)
        if (f.foe && f.st === 'play') {
          const x = Math.round(f.x),
            y = f.y - 58;
          R(g, '#12080f', x - 9, y, 18, 4);
          R(g, '#ff3a2a', x - 8, y + 1, (16 * f.hp) / f.max, 2);
        }
      // just arrived: a bouncing arrow so you can find yourself (drawn first, so it never covers a name)
      const b = (sim.clock >> 3) & 1;
      for (const { f, x, y } of tags)
        if (f.inv > 0 && f.st === 'play') {
          R(g, '#12080f', x - 5, y - 9 - b, 11, 3);
          for (let i = 0; i < 5; i++) R(g, i ? byId[f.id].color : '#fff', x - 4 + i, y - 8 - b + i, 9 - i * 2, 1);
        }
      for (const { f, x, y, to } of tags) {
        const col = byId[f.id].color;
        // moved aside: a thin line down to its owner
        if (to - y > 6) R(g, col, f.x, y + 12, 1, to - y);
        text(g, sim.mixed ? [...f.name].reverse().join('') : f.name, x, y, col, 0.5);
        if (f.st === 'play') {
          R(g, '#12080f', x - 11, y + 8, 22, 6);
          R(g, f.sp >= 1 && (sim.clock >> 2) & 1 ? '#fff' : '#5ff0ff', x - 10, y + 12, 20 * f.sp, 1);
          R(g, f.hp > 50 ? '#5dff5a' : f.hp > 25 ? '#ffd23f' : '#ff3a2a', x - 10, y + 9, (20 * f.hp) / f.max, 2);
        }
        if (f.y < -4) for (let i = 0; i < 4; i++) R(g, col, x - i, y - 5 + i - b, i * 2 + 1, 1); // above the screen
      }
    }
    for (const p of pops) {
      const u = 1 - p.life / p.max;
      const x = Math.max(tw(p.s) / 2 + 3, Math.min(W - 3 - tw(p.s) / 2, p.x));
      if (p.life > 10 || p.life & 2) text(g, p.s, x, Math.max(TOP - 2, p.y - u * 16), p.col, 0.5);
    }
    g.restore();
    if (sim.mixed && !o.zoom && (!banner || banner.life < 8))
      big(g, `LEFT IS RIGHT ${Math.ceil((460 - sim.hz.t) / 60)}`, 320, 36, 1, ['#fff', '#e8d0ff', '#c08bff']);
    const sup = !o.zoom && fx.find((e) => e.k === 'super');
    if (sup) drawSplash(g, sup);
    if (banner && !o.zoom && !sup) {
      const a = banner.max - banner.life,
        y = 92,
        x = a < 8 ? 320 + (8 - a) * 60 : banner.life < 8 ? 320 - (8 - banner.life) * 60 : 320;
      if (a > 20 || (a >> 1) & 1 || a < 8) big(g, banner.s, x, y, 3, banner.cols);
    }
  }
  function hud(g, sim) {
    const team = sim.f.filter((f) => !f.foe),
      n = team.length,
      cw = Math.min(106, Math.floor(636 / n));
    const x0 = Math.floor((W - cw * n) / 2);
    g.save();
    g.globalAlpha = 0.62;
    R(g, '#0a0410', 0, 0, W, 31);
    g.restore();
    R(g, '#7a1410', 0, 29, W, 4);
    R(g, '#ff5a30', 0, 30, W, 1);
    R(g, '#ffcf45', 0, 28, W, 1);
    R(g, '#ffcf45', 0, 33, W, 1);
    for (const x of [0, W - 6]) {
      R(g, '#ffcf45', x, 27, 6, 8);
      R(g, '#fff2a0', x + 1, 28, 2, 5);
    }
    team.forEach((f, i) => {
      const x = x0 + i * cw,
        out = f.stocks <= 0,
        col = byId[f.id].color;
      g.save();
      if (out) g.globalAlpha = 0.35;
      if (n < 9) {
        g.drawImage(headIcon(f.id), x + 1, 4);
      }
      const bx = x + (n < 9 ? 20 : 2),
        bw = cw - (n < 9 ? 24 : 4);
      g.save();
      g.beginPath();
      g.rect(x, 0, cw - 1, 28);
      g.clip();
      text(g, f.name, bx, 3, out ? '#8a8494' : col);
      g.restore();
      R(g, '#12080f', bx - 1, 11, bw + 2, 6);
      R(g, '#5a1410', bx, 12, bw, 4);
      const hp = f.st === 'play' ? f.hp : f.st === 'descend' ? HP : 0;
      f.vh = f.vh === undefined ? HP : f.vh + (hp - f.vh) * 0.12;
      R(g, '#fff', bx, 12, (bw * Math.max(hp, f.vh)) / HP, 4);
      R(g, hp > 50 ? '#ffd23f' : hp > 25 ? '#ff8a1e' : '#ff3a2a', bx, 12, (bw * hp) / HP, 4);
      R(g, '#fff6b0', bx, 12, (bw * hp) / HP, 1);
      for (let k = 0; k < 3; k++) {
        R(g, '#12080f', bx + k * 7, 22, 6, 5);
        R(g, k < f.stocks ? col : '#3a3040', bx + k * 7 + 1, 23, 4, 3);
      }
      // the special bar
      const full = f.sp >= 1;
      R(g, '#12080f', bx - 1, 17, bw + 2, 4);
      R(g, '#0c3a4a', bx, 17, bw, 3);
      R(g, full && (sim.clock >> 3) & 1 ? '#fff' : '#2fc8e8', bx, 17, bw * f.sp, 3);
      R(g, '#b8faff', bx, 17, bw * f.sp, 1);
      if (f.kos && bw > 38) text(g, 'KO' + f.kos, bx + bw, 21, '#ffe14a', 1);
      if (out) {
        g.globalAlpha = 1;
        line(g, '#d02a22', bx, 4, bx + bw, 20, 2);
      } else if (f.st === 'dead') {
        g.globalAlpha = 1;
        text(g, Math.ceil(f.wait / 60), bx + bw / 2, 10, '#fff', 0.5);
      }
      g.restore();
    });
    const b = sim.boss;
    if (b) {
      const x = 110,
        w = 420,
        y = 339;
      b.vh = b.vh === undefined ? 0 : b.vh + (b.hp - b.vh) * (b.vh < b.hp ? 0.05 : 0.08);
      const full = Math.min(b.hp, b.st === 'drop' || b.t < 0 ? b.vh : b.hp);
      R(g, '#12080f', x - 3, y - 3, w + 6, 17);
      R(g, '#ffcf45', x - 2, y - 2, w + 4, 15);
      R(g, '#3a0808', x, y, w, 11);
      R(g, '#fff', x, y, (w * b.vh) / b.max, 11);
      R(g, b.rage ? '#ff3a1e' : '#d02a22', x, y, (w * full) / b.max, 11);
      R(g, b.rage ? '#ffb05a' : '#ff7a5a', x, y, (w * full) / b.max, 3);
      for (let i = 1; i < 10; i++) R(g, '#12080f', x + (w * i) / 10, y, 1, 11);
      big(g, 'GOLIATH OF GATH', 320, 322, 1, ['#fff', '#ffe14a', '#ff8a1e']);
    } else if (sim.team && sim.wave && !sim.over) {
      text(
        g,
        sim.left
          ? `WAVE ${sim.wave} OF 3 - ${sim.left} PHILISTINE${sim.left > 1 ? 'S' : ''} LEFT`
          : sim.wave < 3
            ? 'CATCH YOUR BREATH'
            : 'SOMETHING BIG IS COMING',
        320,
        H - 13,
        '#ffe14a',
        0.5,
      );
    }
  }
  return {
    on,
    step,
    draw,
    hud,
    burst,
    addShake: (v) => {
      shake = Math.max(shake, v);
    },
    ban,
    idle: () => base++,
  };
}
