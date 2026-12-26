"""Shared helpers for the pre-rendered audio (needs numpy, scipy, soundfile, ffmpeg)."""
import subprocess, os, tempfile
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
SR = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web', 'audio')
rng = np.random.default_rng(7)
def filt(x, kind, f, order=2):
    return sosfilt(butter(order, f, kind, fs=SR, output='sos'), x)
def t_(d): return np.arange(int(SR * d)) / SR
def noise(d): return rng.uniform(-1, 1, int(SR * d))
def env(d, decay, attack=0.002):
    t = t_(d); return np.minimum(1, t / attack) * np.exp(-t / decay)
def sweep(d, f0, f1, tau):
    t = t_(d); f = f1 + (f0 - f1) * np.exp(-t / tau); return np.sin(2 * np.pi * np.cumsum(f) / SR)
def mix(*parts):
    n = max(int(o * SR) + len(p) for o, p in parts); out = np.zeros(n)
    for o, p in parts: i = int(o * SR); out[i:i + len(p)] += p
    return out
def reverb(x, d=1.6, wet=0.3, tail=True):
    ir = noise(d) * np.exp(-t_(d) / (d / 5)); ir = filt(ir, 'lowpass', 5000); ir /= np.sqrt((ir ** 2).sum())
    w = fftconvolve(x, ir); dry = np.concatenate([x, np.zeros(len(w) - len(x))])
    return dry + wet * w if tail else (dry + wet * w)[:len(x)]
def norm(x, peak=0.9): return x / (np.abs(x).max() + 1e-9) * peak
def save(name, x, kbps=96, peak=0.9):
    x = norm(np.asarray(x), peak); os.makedirs(OUT, exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix='.wav') as f:
        sf.write(f.name, x if x.ndim == 1 else x.T, SR)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f.name, '-b:a', f'{kbps}k', os.path.join(OUT, name + '.mp3')], check=True)
