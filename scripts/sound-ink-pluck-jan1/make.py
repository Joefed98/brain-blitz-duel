"""Rainbow Bridge inkRev 22's own sounds (1 Jan 2027), made here from numbers: no samples, nobody else's recording.
  inkbridge.snap       the thumb lets go: the cord whips free, a dry crack with a short whip before it
  inkbridge.pluck      the bridge throws the coin: a plucked string that starts sharp and settles, with a wooden body
  inkbridge.pluckDull  let go at the wrong time: the same string, slack and damped
  inkbridge.strain     the bridge held down: a low taut hum, looped; the game raises its pitch with the pull
Usage: python3 scripts/sound-ink-pluck-jan1/make.py   (writes public/sounds/, prints each file's length, loudness and peak)
Levels are the library's own targets (docs/sound-cues/levels-nov-2026.md), measured as its audit does; no file passes -1 dBFS."""
import os, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "sound-audit-nov-2026"))
from fix import limit, load, target_for, write  # noqa: E402
from measure import lufs  # noqa: E402

SR = 44100
OUT = os.path.join(HERE, "..", "..", "public", "sounds")
rng = np.random.default_rng(220101)
t_of = lambda sec: np.arange(int(sec * SR)) / SR


def lowpass(x, hz):
    k = 1 - np.exp(-2 * np.pi * hz / SR)
    y, out = 0.0, np.empty_like(x)
    for i, v in enumerate(x):
        y += k * (v - y)
        out[i] = y
    return out


def string(f, sec, bright, damp, bend=0.0):
    """A plucked string (Karplus and Strong's loop, read at a moving place so its pitch can fall as it settles)."""
    n = int(sec * SR)
    period = SR / f
    size = int(period * 1.3) + 4
    burst = lowpass(rng.uniform(-1, 1, size), bright)
    buf = list(burst - burst.mean())
    out = np.empty(n)
    for i in range(n):
        want = period / (1 + bend * np.exp(-i / (0.035 * SR)))
        at = len(buf) - want
        a = int(at)
        v = buf[a] * (1 - (at - a)) + buf[a + 1] * (at - a)
        w = buf[a - 1] if a > 0 else v
        buf.append(damp * (0.72 * v + 0.28 * w))
        out[i] = v
    return out


def crack(sec, hz, fall):
    t = t_of(sec)
    x = rng.uniform(-1, 1, len(t))
    return (x - lowpass(x, hz)) * np.exp(-t / fall)


def edges(x, out_ms=14):
    n = int(out_ms * SR / 1000)
    x[:24] *= np.linspace(0, 1, 24)
    x[-n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2
    return x


def body(t, f, fall, a):
    return a * np.sin(2 * np.pi * f * t) * np.exp(-t / fall)


def snap():
    t = t_of(0.15)
    whip = np.sin(2 * np.pi * np.cumsum(2600 * np.exp(-t / 0.016) + 240) / SR) * np.exp(-t / 0.02) * 0.5
    x = crack(0.15, 2200, 0.007) * 0.9 + whip + body(t, 190, 0.03, 0.55)
    return edges(x)


def pluck():
    t = t_of(0.62)
    x = 1.0 * string(223, 0.62, 5200, 0.9965, 0.38) + 0.34 * string(446, 0.62, 7000, 0.993, 0.2)
    x /= np.abs(x).max()
    x += body(t, 223, 0.16, 0.5) + body(t, 112, 0.07, 0.42) + body(t, 671, 0.1, 0.12)
    x[: int(0.03 * SR)] += crack(0.03, 2600, 0.004) * 0.55
    return edges(x * np.exp(-t / 0.42), 40)


def dull():
    t = t_of(0.22)
    x = string(168, 0.22, 900, 0.962, 0.1)
    x /= np.abs(x).max()
    x += body(t, 168, 0.035, 0.6) + body(t, 92, 0.05, 0.5)
    return edges(x * np.exp(-t / 0.07), 30)


def strain():
    # Every partial completes whole turns in the loop, so it joins itself.
    sec = 1.5
    t = t_of(sec)
    x = sum(a * np.sin(2 * np.pi * f * t + p) for f, a, p in [(200, 1, 0), (202, 0.55, 1), (400, 0.3, 2), (602, 0.16, 0.5), (1000, 0.05, 1.5)])
    return x * (0.86 + 0.14 * np.sin(2 * np.pi * 12 * t))


for name, make, loop in [("snap", snap, False), ("pluck", pluck, False), ("pluckDull", dull, False), ("strain", strain, True)]:
    x = np.asarray(make())[:, None]
    x = x / np.abs(x).max() * 0.7
    want, _ = target_for(f"inkbridge.{name}", "loop" if loop else "effect", len(x) / SR)
    path = os.path.join(OUT, f"inkbridge.{name}.mp3")
    for _ in range(5):
        y = x
        if np.abs(y).max() > 0.77:
            y = limit(y, SR)
        write(path, y, SR, SR, 64, loop)
        z, sr, *_rest = load(path)
        got, peak = lufs(z, sr)
        if abs(got - want) < 0.1:
            break
        x = x * 10 ** ((want - got) / 20)
    print(f"{name}: {len(z) / sr * 1000:.0f} ms, {got:.1f} LUFS (wants {want}), true peak {peak:.1f} dBFS, {os.path.getsize(path)} bytes")
