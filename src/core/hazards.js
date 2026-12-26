// Hazards for the Red Sea, Babel, the Whale, the Lions' Den and the Furnace. Same rules as the rest of the
// sim: pure logic, 60 steps a second. (Quake, darkness, tables and the stampede live in sim.js.)
import { W, H, STAGES } from './stages.js';
export const HAZARDS = {
  golgotha: ['quake', 'dark'],
  temple: ['tables'],
  manger: ['stampede'],
  redsea: ['walls'],
  babel: ['babble'],
  whale: ['gulp'],
  den: ['lions'],
  furnace: ['flames'],
  tomb: ['stone'],
  eden: ['serpent'],
  dagon: ['roof'],
  leviathan: ['devour'],
};
export const STRIKES = {
  walls: 110,
  babble: 100,
  gulp: 120,
  lions: 110,
  flames: 130,
  stone: 120,
  serpent: 90,
  roof: 100,
  devour: 178,
};
// Leviathan's timetable: jaws shut, rescue ship sets sail, comes alongside, old half gone, new ship takes its place, over
export const DEVOUR = { snap: 178, sail: 250, here: 415, sunk: 640, glide: 640, end: 800, gap: 290 }; // steps of warning first
export const VENTS = 5;
export const STONE = 24; // radius of the rolling stone
export const MARK = 48; // steps a falling piece of roof shows where it will land
export const seaEdge = (u) => 40 + 156 * u; // how far the water wall reaches in from each side
export const waterY = (u) => H + 14 - 116 * u; // surface of the water in the whale
const ramp = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));

export function moreHazards(sim, { hit, emit, R, playing, done, breakProp, lose, PROPS, surfaces, restock }) {
  const rand = (a, b) => a + R() * (b - a);
  const floor = () => sim.floor[0];
  // first thing below a point: a platform, or the floor
  const under = (x, y) =>
    [...sim.plats, ...sim.floor].filter((q) => x > q.x && x < q.x + q.w && q.y >= y).sort((a, b) => a.y - b.y)[0];
  const again = (f, k, n) => {
    if (f.cd[k] > sim.clock) return false;
    f.cd[k] = sim.clock + n;
    return true;
  };
  const smooth = (u) => u * u * (3 - 2 * u);
  // cut a deck or a yardarm into short steps, so the half that is left can really tilt
  const slice = (q) => {
    const n = Math.ceil(q.w / 16),
      w = q.w / n;
    return [...Array(n).keys()].map((i) => ({ ...q, w, x: q.x + i * w, cx: q.x + (i + 0.5) * w, cy: q.y, tol: 5, doomed: true }));
  };
  // move the decks, and take everything standing on them along
  function carry(move) {
    const surf = surfaces(),
      on = (o, r) =>
        surf
          .filter((s) => Math.abs(o.y - s.y) < 0.01 && o.x + r > s.x && o.x - r < s.x + s.w)
          .sort((a, b) => Math.abs(a.x + a.w / 2 - o.x) - Math.abs(b.x + b.w / 2 - o.x))[0];
    const riders = [];
    for (const p of sim.props) if (!p.fly) riders.push([p, on(p, 3)]);
    for (const q of sim.items) riders.push([q, on(q, 2)]);
    for (const f of sim.f) if (playing(f) && f.ground) riders.push([f, on(f, 6)]);
    const was = new Map(surf.map((s) => [s, s.x]));
    const px = new Map(sim.props.map((p) => [p, p.x]));
    move();
    for (const [o, s] of riders) {
      if (!s) continue;
      if (s.prop) {
        if (s.prop === o) continue;
        o.x += s.prop.x - px.get(s.prop);
        o.y = s.prop.y - PROPS[s.prop.type].h;
      } else {
        o.x += s.x - was.get(s);
        o.y = s.y;
      }
    }
  }
  return {
    // Leviathan eats one half of the ship and everyone on it. The other half tips toward the hole and goes down,
    // while a second ship comes alongside, takes everybody on and becomes the new stage.
    devour(t) {
      const d = sim.hz.dir, // the half that gets eaten
        S = STAGES.leviathan,
        B = sim.ship,
        D = DEVOUR,
        mine = (q) => (q.x + q.w / 2 - 320) * d > 0;
      if (t === 1) for (const q of sim.floor) q.doomed = mine(q);
      if (t < D.snap) sim.rumble = (t / D.snap) * 2;
      if (t === D.snap - 34) emit('rise', { x: 320 + d * 150 });
      if (t === D.snap) {
        emit('chomp', { x: 320 + d * 150, dir: d });
        sim.floor = sim.floor.filter((q) => !mine(q)).flatMap(slice);
        sim.plats = sim.plats.filter((q) => !mine(q)).flatMap(slice);
        B.half = -d;
        for (const p of [...sim.props]) if ((p.x - 320) * d > 0) breakProp(p);
        sim.items = sim.items.filter((q) => (q.x - 320) * d <= 0);
        for (const f of sim.f)
          if (playing(f) && (f.x - 320) * d > 6) {
            if (f.inv > 0) {
              // just back from heaven: he spits you out
              f.vx = -d * 5;
              f.vy = -7;
              f.ground = false;
              f.jumps = 1;
            } else lose(f, 'eaten');
          }
      }
      if (t < D.snap) return;
      if (t === D.sail) {
        emit('sail', { dir: d });
        B.next = d * 580;
        for (const q of S.floor) sim.floor.push({ ...q, hx: q.x, x: q.x + B.next, dy: 0, gone: false });
        for (const q of S.plats) sim.plats.push({ ...q, hx: q.x, x: q.x + B.next });
        sim.floor.sort((a, b) => a.x - b.x);
      }
      carry(() => {
        B.ang = 0.2 * smooth(ramp(t, D.snap, 290)) + 0.08 * ramp(t, 290, D.sunk);
        B.dy = 34 * ramp(t, 200, 480) + 130 * ramp(t, 480, D.sunk) ** 2;
        const r = d * B.ang,
          px = 320 - d * 132,
          c = Math.cos(r),
          s = Math.sin(r);
        for (const q of [...sim.floor, ...sim.plats])
          if (q.tol) {
            q.x = px + (q.cx - px) * c - (q.cy - 294) * s - q.w / 2;
            q.y = 294 + B.dy + (q.cx - px) * s + (q.cy - 294) * c;
          }
        if (B.next !== null) {
          const was = B.next;
          B.next = d * (580 - (580 - D.gap) * smooth(ramp(t, D.sail, D.here)) - D.gap * smooth(ramp(t, D.glide, D.end)));
          for (const q of [...sim.floor, ...sim.plats]) if (q.hx !== undefined) q.x = q.hx + B.next;
          // anyone coming down from heaven comes down over the ship, wherever it has got to
          if (t > D.glide) for (const f of sim.f) if (f.st === 'descend') f.x += B.next - was;
        }
      });
      // wet, tilting deck: everything slides toward the hole
      const steep = B.ang * 3;
      for (const q of sim.floor)
        if (q.tol)
          for (const f of sim.f) if (playing(f) && f.ground && f.y === q.y && f.x >= q.x && f.x < q.x + q.w) f.x += d * steep;
      if (t === D.here) emit('alongside', { dir: d });
      if (t === D.sunk) {
        sim.floor = sim.floor.filter((q) => !q.tol);
        sim.plats = sim.plats.filter((q) => !q.tol);
        B.sunk = true;
      }
      if (t >= D.end) {
        sim.refit(B.k ^ 1);
        restock();
        emit('rescued');
        done();
      }
    },
    // the sea closes in: whoever is in the water gets slapped back toward the middle
    walls(t) {
      if (t < 110) sim.rumble = t / 110;
      if (t === 110) emit('walls');
      sim.sea = ramp(t, 110, 190) * (1 - ramp(t, 470, 540));
      if (sim.sea > 0) {
        const l = seaEdge(sim.sea);
        for (const f of sim.f)
          if (playing(f) && (f.x < l - 4 || f.x > W - l + 4) && again(f, 'sea', 36))
            hit(f, { dmg: 10, kb: 3.4, dir: f.x < W / 2 ? 1 : -1, up: 0.8, kind: 'splash' });
      }
      if (t >= 540) {
        sim.sea = 0;
        done();
      }
    },
    // the languages are confused: left is right for six seconds
    babble(t) {
      if (t === 100) emit('babble');
      sim.mixed = t >= 100 && t < 460;
      if (t >= 460) {
        emit('unbabble');
        done();
      }
    },
    // the whale swallows: water from below, then a burp
    gulp(t) {
      sim.rumble = t < 120 ? (t / 120) * 1.6 : t > 300 && t < 350 ? 3 : 0;
      if (t === 120) emit('gulp');
      sim.water = ramp(t, 120, 190) * (1 - ramp(t, 330, 365));
      if (sim.water > 0 && t < 330)
        for (const f of sim.f)
          if (playing(f) && f.y > waterY(sim.water) + 8 && again(f, 'wet', 40))
            hit(f, { dmg: 9, kb: 2, dir: f.x < W / 2 ? 1 : -1, up: 1.8, kind: 'splash' });
      if (t === 330 && !sim.over) {
        emit('burp');
        for (const f of sim.f)
          if (playing(f)) {
            f.vy = -8.4;
            f.vx += rand(-1.5, 1.5);
            f.ground = false;
            f.jumps = 1;
          }
        for (const p of sim.props) p.vy = -rand(4, 7);
      }
      if (t >= 365) {
        sim.water = 0;
        done();
      }
    },
    // lions pick someone, stalk, crouch, pounce
    lions(t) {
      const F = floor(),
        n = sim.f.filter(playing).length;
      if (t === 110) {
        emit('lions');
        const k = Math.min(4, 2 + Math.floor(n / 4));
        for (let i = 0; i < k; i++)
          sim.lions.push({
            x: i & 1 ? 500 : 140,
            y: F.y,
            vx: 0,
            vy: 0,
            d: i & 1 ? -1 : 1,
            st: 'in',
            t: -i * 14,
            ph: R() * 8,
            hit: null,
          });
      }
      for (const L of [...sim.lions]) {
        L.t++;
        const leave = t > 500 && L.y >= F.y;
        if (leave && L.st !== 'out') {
          L.st = 'out';
          L.t = 0;
        }
        if (L.st === 'in') {
          if (L.t > 24) L.st = 'stalk';
        } else if (L.st === 'stalk') {
          let o = null;
          for (const f of sim.f)
            if (
              playing(f) &&
              f.inv <= 0 &&
              (!o || Math.abs(f.x - L.x) + Math.abs(f.y - L.y) < Math.abs(o.x - L.x) + Math.abs(o.y - L.y))
            )
              o = f;
          if (o) {
            if (Math.abs(o.x - L.x) > 6) L.d = Math.sign(o.x - L.x);
            const near = Math.abs(o.x - L.x) < 84;
            L.vx = near ? 0 : L.d * 1.7;
            if (near && L.t > 30) {
              L.st = 'crouch';
              L.t = 0;
              L.vx = 0;
              L.high = o.y < L.y - 40;
            }
          } else L.vx = L.d * 0.8;
        } else if (L.st === 'crouch') {
          if (L.t >= 30) {
            L.st = 'leap';
            L.t = 0;
            L.vx = L.d * (L.high ? 3 : 4.6);
            L.vy = L.high ? -7.6 : -4.6;
            L.hit = new Set();
            emit('pounce', { x: L.x, y: L.y });
          }
        } else if (L.st === 'leap') {
          for (const f of sim.f)
            if (playing(f) && !L.hit.has(f) && Math.abs(f.x - L.x - L.d * 8) < 21 && f.y > L.y - 26 && f.y - 40 < L.y) {
              L.hit.add(f);
              hit(f, { dmg: 12, kb: 3.6, dir: L.d, srcX: L.x - L.d * 10, kind: 'slash' });
            }
        } else if (L.st === 'rest' || L.st === 'hurt') {
          L.vx *= 0.88;
          if (L.t > (L.st === 'hurt' ? 70 : 80)) {
            L.st = 'stalk';
            L.t = 0;
          }
        } else if (L.st === 'out') {
          const home = L.x < W / 2 ? 140 : 500;
          L.d = Math.sign(home - L.x) || 1;
          L.vx = L.d * 3;
          if (Math.abs(home - L.x) < 6) sim.lions.splice(sim.lions.indexOf(L), 1);
        }
        L.vy += 0.32;
        L.x = Math.max(F.x + 14, Math.min(F.x + F.w - 14, L.x + L.vx)); // lions never fall off
        L.y += L.vy;
        if (L.y >= F.y) {
          L.y = F.y;
          L.vy = 0;
          if (L.st === 'leap' && L.t > 2) {
            L.st = 'rest';
            L.t = 0;
          }
        }
      }
      if (t > 520 && !sim.lions.length) done();
    },
    // the stone gets loose: it drops in at one end and rolls the whole floor. Jump it.
    stone(t) {
      const F = floor(),
        d = sim.hz.dir;
      if (t < 120) sim.rumble = (t / 120) * 1.4;
      if (t === 120) {
        sim.stone = { x: d > 0 ? F.x + 28 : F.x + F.w - 28, y: -10, vy: 0, d, rot: 0, down: false };
        emit('loose');
      }
      const s = sim.stone;
      const round = (dx) => STONE - 6 + Math.sqrt(STONE * STONE - dx * dx); // it is a ball, so its shoulders are lower
      if (!s) {
        if (t > 120) done();
        return;
      }
      const v = s.down ? 3.8 : 0,
        on = s.x > F.x - 12 && s.x < F.x + F.w + 12;
      s.x += s.d * v;
      s.rot += (s.d * v) / STONE;
      s.vy = Math.min(9, s.vy + 0.34);
      s.y += s.vy;
      if (on && s.y >= F.y) {
        s.y = F.y;
        if (!s.down) emit('stoneland', { x: s.x, y: F.y });
        s.vy = s.down ? 0 : -2;
        s.down = true;
      }
      if (s.down && on) sim.rumble = 1;
      for (const f of sim.f)
        if (playing(f) && Math.abs(f.x - s.x) < 23 && f.y > s.y - round(f.x - s.x) && f.y - 40 < s.y && again(f, 'stone', 40))
          hit(f, { dmg: 24, kb: 3.4, dir: s.d, up: 1.1, srcX: s.x - s.d * 20, kind: 'trample' });
      for (const p of [...sim.props]) if (!p.fly && Math.abs(p.x - s.x) < 24 && p.y > s.y - 40 && p.y < s.y + 4) breakProp(p);
      if (s.y > H + 60) {
        sim.stone = null;
        done();
      }
    },
    // the serpent picks a height, shows it, then lunges right across the screen
    serpent(t) {
      const lanes = [floor().y, ...new Set(sim.plats.map((p) => p.y))],
        q = (t - 30) % 110,
        k = Math.floor((t - 30) / 110);
      if (t < 30) return;
      if (k >= 3) {
        sim.snake = null;
        return done();
      }
      if (q === 0) {
        const who = sim.f.filter((f) => playing(f) && !f.foe),
          y = who.length ? who[Math.floor(R() * who.length)].y : floor().y;
        sim.snake = {
          y: lanes.sort((a, b) => Math.abs(a - y) - Math.abs(b - y))[0],
          d: R() < 0.5 ? 1 : -1,
          q: 0,
          head: -60,
          hit: new Set(),
        };
        emit('hiss');
      }
      const s = sim.snake;
      if (!s) return;
      s.q = q;
      if (q === 60) emit('lunge', { y: s.y });
      s.head =
        q < 60
          ? -60 + 74 * ramp(q, 10, 40)
          : q < 80
            ? 14 + (W + 10) * ramp(q, 59, 72)
            : 14 + (W + 10) * (1 - ramp(q, 80, 104)) - 74 * ramp(q, 94, 104);
      if (q < 60 || q > 80) return;
      for (const f of sim.f) {
        const at = s.d > 0 ? f.x : W - f.x;
        if (playing(f) && !s.hit.has(f) && at < s.head && f.y > s.y - 28 && f.y - 42 < s.y - 6) {
          s.hit.add(f);
          hit(f, { dmg: 14, kb: 3.6, dir: s.d, srcX: f.x - s.d * 10, kind: 'slash' });
        }
      }
    },
    // Samson leans on the pillars and the roof comes down in pieces. A platform overhead takes the hit for you.
    roof(t) {
      const F = floor();
      if (t < 100) sim.rumble = (t / 100) * 1.6;
      if (t === 100) emit('roof');
      if (t >= 100 && t < 420) {
        sim.rumble = 0.6;
        if ((t - 100) % 32 === 0) {
          const who = sim.f.filter((f) => playing(f)),
            n = who.length > 6 ? 3 : 2;
          for (let i = 0; i < n; i++) {
            const o = i === 0 && who.length ? who[Math.floor(R() * who.length)] : null; // one is always aimed at somebody
            const x = o ? o.x + rand(-16, 16) : rand(F.x + 16, F.x + F.w - 16);
            sim.falls.push({
              x: Math.max(F.x + 16, Math.min(F.x + F.w - 16, x)),
              y: 20,
              vy: 0,
              t: 0,
              s: rand(10, 15),
              rot: R() * 6,
            });
          }
        }
      }
      for (const c of [...sim.falls]) {
        if (++c.t < MARK) continue;
        const oy = c.y;
        c.vy = Math.min(8.5, c.vy + 0.36);
        c.y += c.vy;
        c.rot += 0.06;
        let gone = false;
        for (const f of sim.f)
          if (playing(f) && Math.abs(f.x - c.x) < c.s + 6 && f.y - 44 < c.y && f.y > c.y - c.s * 2 && f.inv <= 0) {
            hit(f, { dmg: 16, kb: 3, dir: Math.sign(f.x - c.x) || 1, up: 0.9, srcX: c.x, kind: 'trample' });
            gone = true;
          }
        const s = under(c.x, oy);
        if (s && c.y >= s.y) {
          c.y = s.y;
          gone = true;
        }
        if (gone) {
          sim.falls.splice(sim.falls.indexOf(c), 1);
          emit('rubble', { x: c.x, y: c.y });
        }
      }
      if (t >= 420 && !sim.falls.length) done();
    },
    // seven times hotter: vents glow, then blow. Never all of them.
    flames(t) {
      const h = sim.hz,
        q = (t - 70) % 120,
        F = floor(),
        w = F.w / VENTS;
      if (t < 70) return;
      if (t >= 550) {
        h.vents = null;
        return done();
      }
      if (q === 0) {
        const n = t >= 430 ? 3 : 2;
        h.vents = [...Array(VENTS).keys()].sort(() => R() - 0.5).slice(0, n);
        emit('glow');
      }
      h.fire = q >= 60 && q < 104 ? q - 59 : 0;
      if (q === 60) emit('flames', { xs: h.vents.map((i) => F.x + w * (i + 0.5)) });
      if (q === 104) h.vents = [];
      if (h.fire > 3)
        for (const i of h.vents)
          for (const f of sim.f) {
            const cx = F.x + w * (i + 0.5);
            if (playing(f) && Math.abs(f.x - cx) < 43 && f.y > F.y - 84 && f.y < F.y + 6 && again(f, 'hot', 30))
              hit(f, { dmg: 17, kb: 3.3, dir: Math.sign(f.x - cx) || 1, up: 1.4, srcX: cx, kind: 'burn' });
          }
    },
  };
}
