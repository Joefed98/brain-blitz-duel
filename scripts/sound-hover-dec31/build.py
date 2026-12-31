"""Makes Hover's own sounds for the skimming race (hoverRev 17, 31 Dec 2026) from sums: no recording, no library file.

  skip   a stone on water: a hard "tock", a plip that rises, a little spray. Played a step higher for each skip of a chain, so it is short and clean.
  power  the same stone thrown hard: a deep knock under it and a longer, brighter ring.
  roll   air whipped round once and let go, with a rising tone as the speed comes.
  engine the two engines' hum: a second that loops, louder as each comes on (the volume follows the thumbs).

Usage: python3 scripts/sound-hover-dec31/build.py [out dir = public/sounds]     (numpy and ffmpeg)
"""
import os, sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "sound-audit-nov-2026"))
from fix import write  # noqa: E402
from measure import lufs  # noqa: E402

SR = 44100
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "..", "..", "public", "sounds")
rng = np.random.default_rng(17)


def t(ms):
    return np.arange(int(SR * ms / 1000)) / SR


def tone(ms, f0, f1, decay, bend=1.0):
    x = t(ms)
    f = f0 + (f1 - f0) * (x / x[-1]) ** bend
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x / decay)


def noise(ms, lo, hi, env):
    n = int(SR * ms / 1000)
    s = np.fft.rfft(rng.standard_normal(n))
    f = np.fft.rfftfreq(n, 1 / SR)
    band = 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4)
    y = np.fft.irfft(s * band, n)
    return y / np.max(np.abs(y)) * env(np.linspace(0, 1, n))


def mix(ms, *parts):
    y = np.zeros(int(SR * ms / 1000))
    for at, gain, x in parts:
        i = int(SR * at / 1000)
        x = x[: len(y) - i]
        y[i : i + len(x)] += gain * x
    fade = int(SR * 0.012)
    y[-fade:] *= np.linspace(1, 0, fade)
    return y


def sweep(ms):
    """A band of air that rises, passes and falls away."""
    n = int(SR * ms / 1000)
    p = np.linspace(0, 1, n)
    out = np.zeros(n)
    x = rng.standard_normal(n)
    fc = 350 * (2600 / 350) ** np.sin(np.pi * np.minimum(1, p * 1.12) ** 0.9)
    low = band = 0.0
    for i in range(n):
        f = 2 * np.sin(np.pi * fc[i] / SR)
        low += f * band
        high = x[i] - low - 0.32 * band
        band += f * high
        out[i] = band
    return out / np.max(np.abs(out)) * np.sin(np.pi * p ** 0.7) ** 1.4


SOUNDS = {
    "hover.skip": (mix(250,
        (0, 0.55, noise(7, 1500, 9000, lambda p: (1 - p) ** 2)),
        (0, 0.95, tone(90, 690, 600, 0.020)),
        (0, 0.42, tone(70, 1720, 1650, 0.011)),
        (26, 0.75, tone(150, 760, 1480, 0.046, 0.7)),
        (30, 0.16, noise(180, 2600, 9000, lambda p: (1 - p) ** 3))), -17.5),
    "hover.powerSkip": (mix(460,
        (0, 0.6, noise(10, 900, 8000, lambda p: (1 - p) ** 2)),
        (0, 1.0, tone(220, 165, 62, 0.075, 0.5)),
        (0, 0.75, tone(100, 520, 460, 0.024)),
        (30, 0.6, tone(300, 620, 1560, 0.095, 0.7)),
        (30, 0.34, tone(380, 1244, 1244, 0.13)),
        (30, 0.22, tone(380, 1865, 1865, 0.10)),
        (34, 0.2, noise(320, 2200, 9000, lambda p: (1 - p) ** 2.4))), -15.5),
    "hover.roll": (mix(430,
        (0, 0.9, sweep(420)),
        (150, 0.34, tone(260, 392, 784, 0.12, 0.8)),
        (150, 0.17, tone(260, 588, 1176, 0.10, 0.8))), -17.0),
}

for name, (x, want) in SOUNDS.items():
    x = x / np.max(np.abs(x)) * 0.7
    got, _ = lufs(x[:, None], SR)
    if got > -60:
        x = x * 10 ** ((want - got) / 20)
    peak = np.max(np.abs(x))
    if peak > 0.84:
        x = np.tanh(x / peak * 1.15) / np.tanh(1.15) * 0.84
    path = os.path.join(OUT, f"{name}.mp3")
    write(path, x[:, None], SR, SR, 64)
    print(name, len(x) * 1000 // SR, "ms", os.path.getsize(path), "bytes", round(lufs(x[:, None], SR)[0], 1), "LUFS")

# The hum: whole numbers of turns a second and noise made from its own spectrum, so the end meets the start.
n = SR
at = np.arange(n) / SR
hum = sum(g * np.sin(2 * np.pi * f * at + 0.35 * np.sin(2 * np.pi * 6 * at)) for f, g in ((92, 1.0), (184, 0.55), (276, 0.34), (368, 0.2), (93, 0.5), (552, 0.08)))
spec = np.fft.rfft(rng.standard_normal(n))
f = np.fft.rfftfreq(n, 1 / SR)
air = np.fft.irfft(spec / (1 + (320 / np.maximum(f, 1)) ** 4) / (1 + (f / 1500) ** 4), n)
x = hum / np.max(np.abs(hum)) + 0.5 * air / np.max(np.abs(air))
x = x / np.max(np.abs(x)) * 0.7
got, _ = lufs(np.tile(x, 3)[:, None], SR)
x = x * 10 ** ((-18.0 - got) / 20)
path = os.path.join(OUT, "hover.engine.mp3")
write(path, x[:, None], SR, SR, 64, loop=True)
print("hover.engine", 1000, "ms", os.path.getsize(path), "bytes, a loop, peak", round(float(np.max(np.abs(x))), 2))
