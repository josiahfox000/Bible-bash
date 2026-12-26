// Hazards for the Red Sea, Babel, the Whale, the Lions' Den and the Furnace. Same rules as the rest of the
// sim: pure logic, 60 steps a second. (Quake, darkness, tables and the stampede live in sim.js.)
import { W, H } from './stages.js';
export const HAZARDS = {
  golgotha: ['quake', 'dark'],
  temple: ['tables'],
  manger: ['stampede'],
  redsea: ['walls'],
  babel: ['babble'],
  whale: ['gulp'],
  den: ['lions'],
  furnace: ['flames'],
};
export const STRIKES = { walls: 110, babble: 100, gulp: 120, lions: 110, flames: 130 }; // steps of warning first
export const VENTS = 5;
export const seaEdge = (u) => 40 + 156 * u; // how far the water wall reaches in from each side
export const waterY = (u) => H + 14 - 116 * u; // surface of the water in the whale
const ramp = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));

export function moreHazards(sim, { hit, emit, R, playing, done }) {
  const rand = (a, b) => a + R() * (b - a);
  const floor = () => sim.floor[0];
  const again = (f, k, n) => {
    if (f.cd[k] > sim.clock) return false;
    f.cd[k] = sim.clock + n;
    return true;
  };
  return {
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
