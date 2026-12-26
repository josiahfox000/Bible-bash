"""Announcer lines. Usage: make_voice.py <kokoro model dir> <shard> <shards> [names to redo...]

Respellings are for the voice model, checked against its phonemes: tetelestai = teh-TELL-is-tie, golgotha = GAHL-gah-thuh."""
import sys, numpy as np, sherpa_onnx
from scipy.signal import resample
from audio_lib import *
M, shard, shards = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
LINES = {
 'title': 'Bible! Bash!', 'choose': 'Choose! your! disciple!', 'vote': 'Choose! your! battleground!',
 'three': 'Three!', 'two': 'Two!', 'one': 'One!', 'fight': 'Fight!', 'tetelestai': 'To tellestai!',
 'golgotha': 'Golgothah!', 'temple': 'The Temple!', 'manger': 'The Manger!',
 'redsea': 'The Red Sea!', 'babel': 'The Tower of Bayble!', 'whale': 'The Belly of the Whale!', 'den': "The Lions' Den!", 'furnace': 'The Fiery Furnace!',
 'tomb': 'The Empty Tomb!', 'eden': 'The Garden of Eden!', 'dagon': 'The Temple of Daygon!', 'stone': 'The stone! is rolling!', 'serpent': 'Beware! the serpent!', 'roof': 'Samson! is pushing!', 'leviathan': 'Leviathan!', 'devour': 'He is hungry! Get to the other side!', 'rescue': 'Jump! to the other ship!',
 'walls': 'The sea is closing!', 'babble': 'Blargle shnorfin vadoobie!', 'gulp': 'Get off the tongue!', 'lions': 'Release the lions!', 'flames': 'Seven times hotter!',
 'team': 'All! versus Goliath!', 'wave1': 'Here come the Philistines!', 'wave2': 'Wave two!', 'wave3': 'Wave three!', 'goliath': 'Goliath!', 'fallen': 'Goliath has fallen!', 'defeat': 'You have been defeated!',
 'sp_peter': 'Walk on water!', 'sp_andrew': 'Fisher of men!', 'sp_james': 'Son of thunder!', 'sp_john': 'Eagle wings!', 'sp_philip': 'Loaves! and fishes!', 'sp_bart': 'Fig tree!',
 'sp_matthew': 'Tax day!', 'sp_thomas': 'I doubt it!', 'sp_less': 'Less! is more!', 'sp_thad': 'Whirlwind!', 'sp_simon': 'Zeal!', 'sp_judas': 'Betrayed! with a kiss!',
 'stampede': 'Stampede!', 'earthquake': 'Earthquake!', 'darkness': 'Darkness falls!', 'tables': 'Not in my house!',
 'ark': 'Do not touch the Ark!', 'smote': 'Smitten!', 'final': 'Final two!',
 'peter': 'Peter!', 'andrew': 'Andrew!', 'james': 'James! Son of Thunder!', 'john': 'John!', 'philip': 'Philip!',
 'bart': 'Bartholomew!', 'matthew': 'Matthew!', 'thomas': 'Thomas!', 'less': 'James! The Less!', 'thad': 'Thaddaeus!',
 'simon': 'Simon! The Zealot!', 'judas': 'Judas!',
}
cfg = sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(
  kokoro=sherpa_onnx.OfflineTtsKokoroModelConfig(model=f'{M}/model.onnx', voices=f'{M}/voices.bin', tokens=f'{M}/tokens.txt', data_dir=f'{M}/espeak-ng-data'), num_threads=1))
tts = sherpa_onnx.OfflineTts(cfg)
for i, (k, text) in enumerate(LINES.items()):
    if i % shards != shard or (sys.argv[4:] and k not in sys.argv[4:]): continue
    a = tts.generate(text, sid=5, speed=1.05)
    x = np.array(a.samples); idx = np.where(np.abs(x) > 0.01)[0]; x = x[max(0, idx[0] - 200):idx[-1] + 1500]
    pitch = 0.80
    x = resample(x, int(len(x) * SR / a.sample_rate / pitch)); x = norm(x)
    sub = resample(np.interp(np.arange(0, len(x), 1), np.arange(len(x)), x), len(x))
    low = filt(np.sign(filt(x, 'lowpass', 180)) * np.abs(filt(x, 'lowpass', 300)), 'lowpass', 300)
    x = np.tanh(3.2 * x) + 0.5 * low                       # arcade-speaker growl
    x = filt(filt(x, 'highpass', 70), 'lowpass', 7000)
    save('v_' + k, reverb(x, 1.3, 0.35), 80)
    print(k, round(len(x) / SR, 2))
