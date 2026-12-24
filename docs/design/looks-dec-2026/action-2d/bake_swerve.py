"""Bakes Swerve's signed sprites (swerveRev 4's look, December 2026) into public/action/swerve/.

The sprites are Cycles renders of models built in code: docs/design/mockups-dec-2026/claude/action/source/art/swerve.py and
fx.py on branch claude/action-mockups-a-dec22 (no downloaded or generated art). This file only prepares them for the phone:

  - the signed page's CSS filters, baked in (a phone's canvas has no reliable `filter`);
  - the asteroids' outlines pulled out to a near circle (within 1.2 % of it), so a rock drawn at its sim radius never
    stands more than 2 px off its collision circle; their faces are untouched;
  - the nebula behind the field, painted from the signed page's own noise.

  python bake_swerve.py <assets dir with swerve/ and fx/> <public/action/swerve>
"""
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter1d, map_coordinates

SRC, OUT = Path(sys.argv[1]), Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)


def load(name):
    return np.asarray(Image.open(SRC / name).convert("RGBA")).astype(np.float32) / 255


def css(a, brightness=1.0, contrast=1.0, saturate=1.0, order="bcs"):
    rgb = a[..., :3]
    for o in order:
        if o == "b":
            rgb = np.clip(rgb * brightness, 0, 1)
        elif o == "c":
            rgb = np.clip((rgb - 0.5) * contrast + 0.5, 0, 1)
        else:
            s = saturate
            m = np.array([[0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s], [0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s], [0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s]])
            rgb = np.clip(rgb @ m.T, 0, 1)
    return np.dstack([rgb, a[..., 3:]])


def save(name, a, w, q=82):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8), "RGBA")
    h = max(1, round(im.height * w / im.width))
    # Premultiplied, so a sprite's edge keeps no dark fringe.
    pm = np.asarray(im).astype(np.float32); pm[..., :3] *= pm[..., 3:] / 255
    chans = [Image.fromarray(pm[..., i]).resize((w, h), Image.LANCZOS) for i in range(4)]
    p = np.dstack([np.asarray(c) for c in chans]); al = np.clip(p[..., 3:], 0, 255); rgb = np.where(al > 0.5, p[..., :3] * 255 / np.maximum(al, 0.5), 0)
    im = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), al]).astype(np.uint8), "RGBA")
    im.save(OUT / f"{name}.webp", quality=q, method=6, alpha_quality=88)
    print(name, im.size, (OUT / f"{name}.webp").stat().st_size)


def round_rock(a, size=384, dev=0.012):
    """The rock with its silhouette moved out to within `dev` of a circle that fills the image."""
    al = a[..., 3]
    ys, xs = np.nonzero(al > 0.5)
    cx, cy = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2
    n = 720
    ang = np.arange(n) * 2 * math.pi / n
    far = math.hypot(*al.shape)
    rad = np.zeros(n)
    rr = np.arange(0, far, 0.5)
    for i, t in enumerate(ang):
        v = map_coordinates(al, [cy + rr * math.sin(t), cx + rr * math.cos(t)], order=1, cval=0)
        rad[i] = rr[np.nonzero(v > 0.5)[0].max()]
    smooth = gaussian_filter1d(rad, 2, mode="wrap")
    big = smooth.max()
    # The rock's own profile, kept as the small unevenness that is left.
    target = 1 - dev * (1 - smooth / big) / max(1e-6, (1 - smooth / big).max())
    c = size / 2
    R = c - 1.5
    y, x = np.mgrid[0:size, 0:size]
    dx, dy = x + 0.5 - c, y + 0.5 - c
    r = np.hypot(dx, dy) / R
    t = (np.arctan2(dy, dx) % (2 * math.pi)) * n / (2 * math.pi)
    edge = np.interp(t, np.arange(n + 1), np.append(target, target[0]))
    src = np.interp(t, np.arange(n + 1), np.append(rad, rad[0]))
    f = r / edge  # 0 centre, 1 the outline
    # The middle keeps its shape (scaled by the mean radius); the pull grows to the outline.
    mean = src.mean()
    w = np.clip(f, 0, 1) ** 1.6
    rs = f * ((1 - w) * mean + w * src) * np.where(f > 1, 1, 1)
    rs = np.minimum(rs, src - 2.5)  # inside the anti-aliased rim
    ph = np.arctan2(dy, dx)
    out = np.dstack([map_coordinates(a[..., k], [cy + rs * np.sin(ph), cx + rs * np.cos(ph)], order=1, mode="nearest") for k in range(3)])
    alpha = np.clip((edge - r) * R + 0.5, 0, 1)
    return np.dstack([out, alpha])


# The ship: four banks (0 level, 3 hard over to the right); the renderer mirrors them for the left.
for i in range(4):
    a = css(load(f"swerve/bank{i}.webp"), 1.14, 1.04, 1.3, "bsc")
    save(f"ship{i}", a, 440, 84)
for n in ("wing-l", "wing-r", "core"):
    save(n, css(load(f"swerve/{n}.webp"), 1.06, 1.07, 1.27, "bsc"), {"core": 200}.get(n, 220), 80)
save("pod", css(load("swerve/pod.webp"), 1.2, 1, 1.3), 120)

def lift(a, g):
    """The stone's shadow side opened up: at play size the signed pictures' rocks read grey, not black."""
    a = a.copy()
    a[..., :3] = np.power(np.clip(a[..., :3], 0, 1), g)
    return a


for n in ("teal0", "teal1", "teal2", "orange0"):
    save(n, lift(css(round_rock(load(f"swerve/{n}.webp")), 1.12, 1.06, 1.25), 1 if n == "orange0" else 0.78), 384, 74)
for n in ("iron0", "iron1"):
    save(n, lift(css(round_rock(load(f"swerve/{n}.webp")), 0.84, 1.18, 0.62), 0.84), 384, 74)
for i in range(4):
    save(f"frag{i}", css(load(f"swerve/frag{i}.webp"), 1.19, 1.06, 1.25), 150, 78)
    g = css(load(f"swerve/gem{i}.webp"), 0.98, 1.35, 1.9, "scb")
    save(f"gem{i}", g, max(36, round(g.shape[1] * 100 / g.shape[0])), 80)

# The planet: the signed page's grade, then its haze.
p = css(load("swerve/planet.webp"), 0.74, 1.1, 1.5, "scb")
haze = np.array([0x4B, 0x25, 0x9C]) / 255
p[..., :3] = p[..., :3] * (1 - 0.24) + haze * 0.24
save("planet", p, 540, 70)

for n in ("fire0", "burn0"):
    a = load(f"fx/{n}.webp")
    save(n, a, 260, 70)


# The nebula: the page's `sky` without its stars (the renderer draws those), 390 x 792 at half scale with room above.
def rng(s):
    a = s & 0xFFFFFFFF
    def f():
        nonlocal a
        a = (a + 0x6D2B79F5) & 0xFFFFFFFF
        t = a
        t = ((t ^ (t >> 15)) * (t | 1)) & 0xFFFFFFFF
        t = (t ^ ((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF)) & 0xFFFFFFFF
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296
    return f


r = rng(5)
P, GX, GY = list(range(256)), np.zeros(256), np.zeros(256)
for i in range(256):
    q = r() * 2 * math.pi
    GX[i], GY[i] = math.cos(q), math.sin(q)
for i in range(255, 0, -1):
    j = int(r() * (i + 1))
    P[i], P[j] = P[j], P[i]
P = np.array(P + P)


def noise(x, y):
    X, Y = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = x - X, y - Y
    u, v = fx**3 * (fx * (fx * 6 - 15) + 10), fy**3 * (fy * (fy * 6 - 15) + 10)
    d = lambda i, j: (lambda h: GX[h] * (fx - i) + GY[h] * (fy - j))(P[(P[(X + i) & 255] + ((Y + j) & 255)) & 511])
    L = lambda a, b, t: a + (b - a) * t
    return 0.5 + 0.95 * L(L(d(0, 0), d(1, 0), u), L(d(0, 1), d(1, 1), u), v)


def fbm(x, y, o):
    s, a, t = 0, 0.5, 0
    for _ in range(o):
        s = s + a * noise(x, y); t += a; x = x * 2.03 + 17.3; y = y * 2.03 + 9.1; a *= 0.5
    return s / t


sm = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
W, H, K = 390, 900, 0.8
yy, xx = np.mgrid[0:int(H * K), 0:int(W * K)]
x, y = (xx + 0.5) / K, (yy + 0.5) / K - 60  # 60 px of sky above the signed frame, for a taller phone
u, v = x / 190, y / 190
w1, w2 = fbm(u * 1.1 + 3, v * 1.1 + 1, 4), fbm(u * 1.1 + 9.2, v * 1.1 + 7.7, 4)
n, m = fbm(u + w1 * 1.9, v + w2 * 1.9, 6), fbm(u * 2.1 + w2 * 1.5 + 20, v * 2.1 + w1 * 1.5, 5)
d = np.hypot(x - 205, (y - 262) * 0.8) / 520
base = 1 - sm(0, 1.1, d)
c = sm(0.40, 0.78, n)
f = sm(0.48, 0.80, m) * c
L = lambda a, b: a + (b - a) * base
rgb = np.dstack([L(13, 40) + c * 44 * (0.35 + base) + f * 20, L(9, 17) + c * 20 * (0.35 + base) + f * 14, L(34, 82) + c * 72 * (0.35 + base) + f * 30])
rgb *= np.array([1.22, 1.1, 1.24])
rgb *= (1 - 0.45 * sm(0.62, 1, y / 792))[..., None]
rgb += np.random.default_rng(7).random(rgb.shape[:2])[..., None] - 0.5
Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8), "RGB").save(OUT / "nebula.webp", quality=80, method=6)
print("nebula", (OUT / "nebula.webp").stat().st_size)
