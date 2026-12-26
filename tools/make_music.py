"""Heavy metal, in E phrygian dominant so it sounds like the ancient Near East brought a Marshall stack."""
import sys
from audio_lib import *
def hz(n): return 440 * 2 ** ((n - 69) / 12)
E2 = 40
def pluck(f, d, mute, det=0.0, seed=0):
    t = t_(d); f = f * (1 + det); x = np.zeros(len(t))
    r = np.random.default_rng(seed)
    for h in range(1, 22):
        if f * h > 9000: break
        tau = (0.07 if mute else 1.6) / (1 + h * (0.5 if mute else 0.12))
        x += np.sin(2 * np.pi * f * h * t * (1 + 0.00004 * h * h) + r.uniform(0, 6)) / h ** 0.9 * np.exp(-t / tau)
    x[:120] += r.uniform(-.6, .6, 120)
    rel = min(len(x), int(.008 * SR)); x[-rel:] *= np.linspace(1, 0, rel)
    return x
def amp(x, gain):
    x = filt(x, 'highpass', 110); x = np.tanh(gain * x); x = np.tanh(2.2 * (x + 0.12 * x * x))
    x = filt(filt(x, 'highpass', 85), 'lowpass', 4600, 4)
    return x + 0.5 * filt(x, 'bandpass', [1400, 3200])
def guitar(seq, step, total, det, seed, lead=False):
    out = np.zeros(total); pos = 0
    for n, ln, m in seq:
        if n is not None:
            i = int(pos * step * SR); d = ln * step
            if lead:
                t = t_(d); f = hz(E2 + n); vib = 1 + 0.006 * np.sin(2 * np.pi * 6 * t) * np.minimum(1, t / .18)
                ph = 2 * np.pi * np.cumsum(f * (1 + det) * vib) / SR
                x = sum(np.sin(h * ph) / h for h in range(1, 14)) * np.minimum(1, t / .004) * np.exp(-t / 1.5)
                k = min(len(x), 300); x[-k:] *= np.linspace(1, 0, k)
            else:
                f = hz(E2 + n); x = pluck(f, d, m, det, seed + pos) + (0.9 * pluck(f * 1.4983, d, m, det, seed + pos + 1) + 0.6 * pluck(f * 2, d, m, det, seed + pos + 2))
            e = min(total, i + len(x)); out[i:e] += x[:e - i]
        pos += ln
    return amp(out, 5 if lead else 7)
kick = lambda: norm(sweep(.22, 190, 48, .03) * env(.22, .08) + .5 * filt(noise(.22), 'highpass', 2500) * env(.22, .006))
snare = lambda: norm(sweep(.22, 260, 180, .02) * env(.22, .06) + .9 * filt(noise(.22), 'highpass', 1200) * env(.22, .075))
hat = lambda: .35 * filt(noise(.05), 'highpass', 7500) * env(.05, .015)
crash = lambda: .5 * filt(noise(1.4), 'highpass', 4000) * env(1.4, .4)
tom = lambda f: norm(sweep(.3, f * 1.8, f, .05) * env(.3, .12))
def drums(bars, pats, step, total):
    out = np.zeros(total + SR * 2)
    fx = {'k': (kick(), .95), 's': (snare(), .8), 'h': (hat(), .7), 'c': (crash(), .6), 't': (tom(140), .8), 'T': (tom(90), .9)}
    for b in range(bars):
        for ch, line in pats[b].items():
            s, v = fx[ch]
            for i, c in enumerate(line):
                if c != '.': p = int((b * 16 + i) * step * SR); out[p:p + len(s)] += s * v * (1 if c == 'x' else .6)
    out[:SR * 2] += out[total:]; return out[:total]
def choir(chords, dur, total, vol=1):
    out = np.zeros(total + SR * 2); r = np.random.default_rng(3)
    for i, ch in enumerate(chords):
        d = dur * 1.12; t = t_(d); x = np.zeros(len(t))
        for n in ch:
            for v in range(4):
                f = hz(n) * (1 + r.normal(0, .004)) * (1 + .004 * np.sin(2 * np.pi * (4.6 + r.uniform(0, 1.2)) * t + r.uniform(0, 6)))
                ph = 2 * np.pi * np.cumsum(f) / SR; x += sum(np.sin(h * ph + r.uniform(0, 6)) / h for h in range(1, 16))
        y = filt(x, 'bandpass', [600, 900]) + .7 * filt(x, 'bandpass', [1000, 1300]) + .25 * filt(x, 'bandpass', [2500, 3100]) + .15 * filt(x, 'lowpass', 500)
        y *= np.minimum(1, t / .25) * np.minimum(1, (d - t) / .3); p = int(i * dur * SR); out[p:p + len(y)] += y
    out[:SR * 2] += out[total:]; return norm(out[:total]) * vol
def finish(name, L, R, ctr, bpm):
    x = np.stack([L * .55 + ctr, R * .55 + ctr]); x = np.tanh(1.1 * x / np.abs(x).max() * 1.5)
    pad = int(.1 * SR); x = np.concatenate([x[:, -pad:], x, x[:, :pad]], 1)   # lead-in/out: the game loops between them
    save(name, x, 128, .85); print(name, (x.shape[1] - 2 * pad) / SR)
def song(name, bpm, riffs, pats, lead=None, cho=None, chvol=.4):
    step = 60 / bpm / 4; bars = len(riffs); total = int(round(bars * 16 * step * SR)); seq = [n for r in riffs for n in r]
    assert sum(n[1] for n in seq) == bars * 16, sum(n[1] for n in seq) / 16
    gl = guitar(seq, step, total, -.0015, 1); gr = guitar(seq, step, total, .0018, 900)
    bs = np.zeros(total); pos = 0
    for n, ln, m in seq:
        if n is not None:
            x = pluck(hz(E2 + n - 12), ln * step, False, 0, 5) * (np.exp(-t_(ln * step) / .12) if m else 1); i = int(pos * step * SR); bs[i:i + len(x)] += x[:total - i]
        pos += ln
    bs = filt(np.tanh(1.5 * bs), 'lowpass', 900)
    ctr = drums(bars, pats, step, total) * 1.0 + bs * .38
    if lead:
        assert sum(n[1] for n in lead) == bars * 16, sum(n[1] for n in lead) / 16
        l = guitar(lead, step, total, 0, 4, True); d = int(step * 3 * SR); l = l + .35 * np.roll(l, d) + .18 * np.roll(l, 2 * d); ctr = ctr + l * .27
    if cho: ctr = ctr + choir(cho, total / SR / len(cho), total, chvol)
    finish(name, gl, gr, ctr, bpm)
g = lambda n: [(n, 1, 1), (n, 1, 1), (n, 2, 1)]
o = lambda n, l=4: [(n, l, 0)]
G1 = g(0) + g(0) + [(1, 2, 0), (0, 2, 1), (4, 2, 0), (1, 2, 0)]
G2 = g(0) + g(0) + [(5, 2, 0), (4, 2, 0), (1, 2, 0), (0, 2, 0)]
CH = [o(0, 6) + o(1, 6) + o(4, 4), o(5, 6) + o(4, 6) + o(1, 4), o(8, 6) + o(7, 6) + o(5, 4), o(4, 4) + o(1, 4) + g(0) + g(0)]
B1 = {'k': 'xxx.xxx.xx..x.x.', 's': '....x.......x...', 'h': 'x.x.x.x.x.x.x.x.'}
BD = {'k': 'xxxxxxxxxxxxxxxx', 's': '....x.......x...', 'h': 'x...x...x...x...'}
BF = {'k': 'x.x.x.x.........', 's': '....x...xx..xx..', 't': '..........xx....', 'T': '..............xx'}
C = lambda p: {**p, 'c': 'x...............'}
L_ = lambda s: [(None if n is None else n + 24, l, 0) for n, l in s]
lead = L_([(None, 128)]) + L_([(7, 4), (8, 2), (7, 2), (5, 4), (4, 4), (5, 4), (7, 2), (5, 2), (4, 4), (1, 4), (0, 6), (1, 2), (4, 4), (5, 4), (4, 2), (1, 2), (0, 12)]) \
  + L_([(12, 4), (11, 2), (8, 2), (7, 4), (8, 4), (7, 2), (5, 2), (4, 2), (5, 2), (7, 8), (12, 2), (13, 2), (12, 2), (11, 2), (8, 2), (7, 2), (5, 2), (4, 2), (1, 2), (4, 2), (1, 2), (0, 10)]) + L_([(None, 128)])
battle = lambda: song('m_battle', 172, [G1, G2] * 4 + CH * 2 + [G1, G1, G2, G2, G1, G1, G2, CH[3]], [C(B1), B1, B1, B1, C(B1), B1, B1, BF] + [C(BD), BD, BD, BF] * 2 + [C(B1), B1, B1, B1, C(BD), BD, BD, BF], lead,
  [[52, 59, 64]] * 4 + [[52, 59, 64], [57, 60, 64], [60, 64, 67], [53, 57, 65]] * 1 + [[52, 59, 64]] * 4, .22)
S1 = o(0, 6) + [(0, 2, 1), (1, 4, 0), (0, 4, 1)]; S2 = o(0, 6) + [(0, 2, 1), (4, 2, 0), (5, 2, 0), (4, 2, 0), (1, 2, 0)]; S3 = o(8, 8) + o(7, 8); S4 = o(5, 4) + o(4, 4) + o(1, 8)
H = {'k': 'x.....x...x.....', 's': '........x.......', 'h': 'x...x...x...x...'}; HF = {'k': 'x.....x.........', 's': '........x.x.....', 't': '...........xx...', 'T': '.............xxx'}
lobby = lambda: song('m_lobby', 124, [S1, S2, S1, S4, S1, S2, S3, S4] + [S1, S2, S1, S4], [C(H), H, H, HF, C(H), H, C(H), HF, C(H), H, H, HF], None,
  [[52, 59, 64], [52, 59, 64], [57, 60, 64], [53, 57, 60]] * 2 + [[52, 59, 64], [53, 60, 65], [57, 64, 69], [56, 59, 64]], .55)
{'battle': battle, 'lobby': lobby}[sys.argv[1]]()
