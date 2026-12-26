"""Sound effects. Usage: make_sfx.py [names to redo...]"""
import sys
from audio_lib import *
def brass(f, d, vol=1):
    t = t_(d); vib = 1 + .006 * np.sin(2 * np.pi * 5.5 * t); ph = 2 * np.pi * np.cumsum(f * vib * (1 - .06 * np.exp(-t / .03))) / SR
    x = sum(np.sin(h * ph) / h ** .8 * np.minimum(1, t / (.01 + .006 * h)) for h in range(1, 16)); return np.tanh(x) * np.minimum(1, (d - t) / .08) * vol
def choir(notes, d):
    t = t_(d); x = np.zeros(len(t))
    for n in notes:
        for v in range(5):
            f = 440 * 2 ** ((n - 69) / 12) * (1 + rng.normal(0, .004)) * (1 + .005 * np.sin(2 * np.pi * rng.uniform(4.5, 6) * t + rng.uniform(0, 6)))
            ph = 2 * np.pi * np.cumsum(f) / SR; x += sum(np.sin(h * ph + rng.uniform(0, 6)) / h for h in range(1, 14))
    y = filt(x, 'bandpass', [650, 950]) + .8 * filt(x, 'bandpass', [1050, 1350]) + .3 * filt(x, 'bandpass', [2600, 3200]) + .1 * x
    return y * np.minimum(1, t / .35) * np.minimum(1, (d - t) / .6)
def clang(fs, d, tau): t = t_(d); return sum(np.sin(2 * np.pi * f * t + i) * np.exp(-t / (tau / (1 + i * .3))) for i, f in enumerate(fs))
def hit(low, d=.25, crack=1800, amt=.8): return np.tanh(2.5 * (sweep(d, low * 3, low, .03) * env(d, .07) + amt * filt(noise(d), 'bandpass', [crack * .4, crack * 1.8]) * env(d, .025)))
def whoosh(d, lo, hi): n = noise(d); t = np.linspace(0, 1, len(n)); a = filt(n, 'bandpass', [lo, hi]); return a * np.sin(np.pi * t) ** 1.5
def baa(f, d):
    t = t_(d); ph = 2 * np.pi * np.cumsum(f * (1 + .05 * np.sin(2 * np.pi * 11 * t))) / SR; x = sum(np.sin(h * ph) / h for h in range(1, 20)) * (1 + .5 * np.sin(2 * np.pi * 11 * t))
    return filt(x, 'bandpass', [600, 1800]) * np.sin(np.pi * np.linspace(0, 1, len(t))) ** .5
rumble = lambda d: filt(np.tanh(6 * filt(noise(d), 'lowpass', 90, 4)), 'lowpass', 400)
S = {
 'punch1': hit(70), 'punch2': hit(85, crack=2300), 'heavy': mix((0, hit(45, .5, 1200, 1.2)), (.01, .7 * rumble(.4) * env(.4, .12))),
 'swing': whoosh(.18, 700, 3000), 'swingbig': whoosh(.35, 250, 1600), 'slash': mix((0, .6 * whoosh(.15, 2000, 8000)), (.03, .5 * hit(90, .2, 3500)), (.02, .25 * clang([2400, 3700, 5100], .3, .08))),
 'block': clang([880, 1370, 2210, 3300], .5, .16) + .5 * np.pad(hit(120), (0, int(.25 * SR)))[:int(.5 * SR)], 'shieldbreak': mix((0, clang([600, 910, 1500, 2700], .7, .2)), (0, 1.4 * filt(noise(.5), 'highpass', 1500) * env(.5, .12))),
 'bow': mix((0, sweep(.18, 420, 190, .05) * env(.18, .05)), (.02, .5 * whoosh(.2, 1500, 6000))), 'jump': sweep(.16, 200, 520, -.12 if False else .3) * env(.16, .08) + .4 * whoosh(.16, 500, 2000),
 'djump': whoosh(.24, 900, 4500), 'land': .7 * hit(60, .15, 700, .4), 'poof': whoosh(.3, 400, 2500) + .3 * sweep(.3, 900, 1500, .1) * env(.3, .1),
 'pickup': mix(*[(i * .06, clang([f, f * 2.01], .3, .12)) for i, f in enumerate([660, 880, 1320])]), 'legend': reverb(mix(*[(i * .07, clang([f, f * 2, f * 3.01], .6, .3)) for i, f in enumerate([523, 659, 784, 1047, 1319])]), 1.2, .5),
 'break': mix((0, 1.2 * filt(noise(.3), 'highpass', 2000) * env(.3, .05)), *[(rng.uniform(.01, .2), .4 * clang([rng.uniform(1500, 4500)], .15, .04)) for _ in range(12)]),
 'wood': mix((0, hit(110, .3, 900, 1.4)), *[(rng.uniform(.01, .12), .5 * hit(rng.uniform(150, 300), .1, 1500)) for _ in range(6)]),
 'trumpet': reverb(mix((0, brass(220, .75)), (0, .8 * brass(330, .75)), (0, .6 * brass(441, .75)), (0, .6 * rumble(.7) * env(.7, .3))), 1.4, .5),
 'water': reverb(mix((0, hit(40, .4, 700)), (.02, 1.3 * filt(noise(1.1), 'bandpass', [300, 3500]) * env(1.1, .35, .05))), 1, .3),
 'fire': filt(noise(1.2), 'lowpass', 900) * (1 + .6 * np.sin(2 * np.pi * 17 * t_(1.2))) * env(1.2, .6, .05) + .3 * whoosh(1.2, 800, 3000), 'neigh': baa(700, .8) * np.linspace(1, .5, int(.8 * SR)),
 'ark': reverb(mix((0, hit(35, .8, 2500, 2)), (0, .8 * choir([64, 71, 76], 1.6)), (.02, 1.5 * filt(noise(1), 'highpass', 800) * env(1, .3))), 2, .5),
 'angels': reverb(mix((0, choir([64, 68, 71, 76], 2.2)), (1.7, choir([69, 73, 76, 81], 2.3)), (3.4, choir([68, 71, 76, 80], 2.2))), 2, .5),
 'die': reverb(mix((0, sweep(.9, 600, 60, .3) * env(.9, .5)), (0, hit(50, .5))), 1, .3), 'fall': sweep(.9, 1400, 200, .45) * env(.9, .7), 'splat': reverb(mix((0, hit(38, .6, 900, 1.5)), (0, rumble(.8) * env(.8, .3))), 1.2, .4),
 'quake': rumble(3.2) * np.minimum(1, t_(3.2) / .8) * np.minimum(1, (3.2 - t_(3.2)) / .6), 'slab': reverb(mix((0, hit(32, .7, 600, 1.5)), (0, 1.2 * rumble(.9) * env(.9, .3))), 1, .3),
 'dark': reverb(mix((0, brass(55, 1.8)), (0, brass(58.3, 1.8)), (0, brass(82.4, 1.8, .6))), 2, .6), 'thunder': reverb(mix((0, 1.5 * filt(noise(.3), 'highpass', 500) * env(.3, .05)), (.05, rumble(1.8) * env(1.8, .6))), 2, .5),
 'stampede': mix(*[(i * .045 + rng.uniform(0, .03), rng.uniform(.4, 1) * hit(rng.uniform(55, 90), .14, 500, .5)) for i in range(62)], (.3, .5 * baa(330, .5)), (.9, .5 * baa(420, .45)), (1.4, .6 * baa(150, .8)), (2.0, .45 * baa(380, .5))),
 'warn': mix(*[(i * .22, brass(440, .13)) for i in range(4)]), 'tables': mix((0, hit(80, .4, 1200, 1.6)), (.12, hit(100, .4, 1500, 1.6)), *[(rng.uniform(.05, .9), .3 * clang([rng.uniform(2500, 5500), rng.uniform(5000, 7500)], .25, .07)) for _ in range(40)]),
 'coin': clang([1980, 2640], .3, .1), 'select': mix((0, brass(330, .07)), (.07, brass(494, .12))), 'ready': mix((0, hit(60, .4, 1500)), (0, .6 * brass(165, .35)), (0, .5 * brass(247, .35))), 'tick': clang([1200], .06, .015),
 'gong': reverb(clang([82, 131, 207, 311, 466, 702], 2.6, 1.6) + np.pad(hit(40, .5, 800), (0, int(2.6 * SR) - int(.5 * SR))), 2, .5),
 'rooster': mix((0, baa(620, .16)), (.2, baa(780, .14)), (.38, baa(980, .32)), (.72, baa(760, .5))), 'baa': baa(360, .6),
}
def growl(f0, f1, d, am=28, lo=180, hi=1500):
    t = t_(d); f = np.linspace(f0, f1, len(t)) * (1 + .04 * np.sin(2 * np.pi * am * t)); ph = 2 * np.pi * np.cumsum(f) / SR
    x = sum(np.sin(h * ph + h) / h ** .6 for h in range(1, 24)) * (1 + .7 * np.sin(2 * np.pi * am * t)) + 1.2 * noise(d)
    return np.tanh(1.5 * norm(filt(x, 'bandpass', [lo, hi])))
S['roar'] = reverb(growl(150, 75, 1.3) * np.minimum(1, t_(1.3) / .12) * np.minimum(1, (1.3 - t_(1.3)) / .6), 1.2, .35)
S['gulp'] = reverb(mix((0, rumble(1.2) * env(1.2, .6, .2)), *[(.25 + i * .28, .9 * sweep(.24, 130 + 30 * i, 420 + 60 * i, -.12 if False else .1) * env(.24, .1, .02)) for i in range(3)]), 1, .4)
S['burp'] = reverb(growl(95, 60, 1.5, 19, 120, 1100) * np.minimum(1, t_(1.5) / .04) * np.minimum(1, (1.5 - t_(1.5)) / .3), 1.6, .4)
S['levi'] = reverb(growl(78, 38, 2.4, 17, 90, 1000) * np.minimum(1, t_(2.4) / .3) * np.minimum(1, (2.4 - t_(2.4)) / .8), 2, .5)
S['hiss'] = filt(noise(1.1), 'bandpass', [2600, 8500]) * (1 + .35 * np.sin(2 * np.pi * 23 * t_(1.1))) * np.minimum(1, t_(1.1) / .12) * np.minimum(1, (1.1 - t_(1.1)) / .5)
S['munch'] = mix(*[(i * .13, (1 - i * .2) * filt(noise(.1), 'bandpass', [900, 4200]) * env(.1, .025)) for i in range(3)], (.3, .5 * clang([880, 1320, 1760], .35, .14)))
S['charged'] = reverb(mix(*[(i * .055, clang([f, f * 2.01], .35, .14)) for i, f in enumerate([440, 554, 659, 880, 1109, 1319])], (0, .5 * whoosh(.4, 600, 5000))), .9, .4)
def cry(d): t = t_(d); f = np.linspace(2900, 1900, len(t)) * (1 + .03 * np.sin(2 * np.pi * 34 * t)); return np.tanh(2 * sum(np.sin(h * 2 * np.pi * np.cumsum(f) / SR) / h for h in (1, 2, 3))) * np.sin(np.pi * np.linspace(0, 1, len(t))) ** .4
S['eagle'] = reverb(mix((0, cry(.55)), (.5, .8 * cry(.4)), (0, .5 * whoosh(.7, 300, 1800))), 1.4, .4)
S['whirl'] = filt(noise(1.9), 'bandpass', [250, 1900]) * (1 + .6 * np.sin(2 * np.pi * 7 * t_(1.9))) * np.minimum(1, t_(1.9) / .3) * np.minimum(1, (1.9 - t_(1.9)) / .4)
S['smooch'] = mix((0, .8 * sweep(.16, 500, 1500, -.12 if False else .2) * env(.16, .1, .03)), (.15, hit(260, .12, 2600, .9)), (.17, .5 * clang([1700, 2300], .2, .06)))
# TV speakers play almost nothing below 150 Hz, so the deep hits also need cracks and rubble higher up.
def rubble(d, tau, lo=250, hi=1600): return filt(noise(d), 'bandpass', [lo, hi]) * env(d, tau, .004)
S['heavy'] = mix((0, norm(S['heavy'])), (0, 1.1 * norm(rubble(.3, .06))))
S['splat'] = mix((0, norm(S['splat'])), (0, 1.0 * norm(rubble(.9, .16))))
S['slab'] = mix((0, norm(S['slab'])), (0, .9 * norm(rubble(1.2, .25, 200, 1100))), *[(.1 + i * .11, .5 / (1 + i * .3) * norm(rubble(.15, .03, 400, 2200))) for i in range(5)])
S['quake'] = norm(S['quake']) + .8 * norm(rubble(3.2, 9, 160, 700) * (1 + .7 * np.sin(2 * np.pi * 9 * t_(3.2))) * np.minimum(1, t_(3.2) / .8) * np.minimum(1, (3.2 - t_(3.2)) / .6))
S['chomp'] = reverb(mix((0, 1.3 * hit(38, .7, 1100, 1.6)), (.02, 1.2 * norm(rubble(.8, .16, 300, 3200))), (.05, .8 * norm(S['wood'])), (.12, .8 * norm(S['break'])), (.2, .7 * norm(S['water']))), 1.4, .35)
if __name__ == '__main__':
    for k in sys.argv[1:] or S: save('s_' + k, S[k], 64)
    print(len(S))
