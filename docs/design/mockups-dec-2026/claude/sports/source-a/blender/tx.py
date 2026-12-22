import os

"""Painted textures (numpy / PIL), all original."""
import numpy as np, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy.ndimage import gaussian_filter as gf, zoom

OUT = os.environ["WORK"] + "/assets/"


def rgb(h):
    h = h.lstrip("#")
    return np.array([int(h[i : i + 2], 16) for i in (0, 2, 4)], float)


def save(a, n):
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(OUT + n)


def noise(h, w, sy, sx, seed, wrap=True):
    r = np.random.default_rng(seed).standard_normal((h, w))
    n = gf(r, (sy, sx), mode="wrap" if wrap else "reflect")
    return n / (n.std() + 1e-9)


def wood(
    n,
    w,
    h,
    boards,
    light,
    dark,
    seed,
    grain=1.0,
    gap=0.25,
    joints=True,
    vert=True,
    tone=0.06,
    gapw=2,
):
    """Boards run down the picture (v), `boards` across it."""
    R = np.random.default_rng(seed)
    L, Dk = rgb(light), rgb(dark)
    a = np.zeros((h, w, 3))
    bw = w / boards
    fine = noise(h, w, 60, 0.7, seed + 1)
    mid = noise(h, w, 140, 3, seed + 2)
    warp = noise(h, w, 90, 14, seed + 3)
    pore = noise(h, w, 9, 0.5, seed + 4)
    X = np.arange(w)[None, :].repeat(h, 0).astype(float)
    for i in range(boards):
        x0, x1 = int(i * bw), int((i + 1) * bw)
        js = (
            [0]
            + (sorted(R.integers(int(h * 0.2), int(h * 0.8), 1).tolist()) if joints else [])
            + [h]
        )
        for k in range(len(js) - 1):
            y0, y1 = js[k], js[k + 1]
            sl = (slice(y0, y1), slice(x0, x1))
            off = R.random() * 500
            f = 0.10 + R.random() * 0.08
            ring = np.sin((X[sl] + off + warp[sl] * 7 * (1 + R.random())) * f * 2.2)
            t = 0.42 + 0.20 * ring * 0.6 + 0.13 * mid[sl] + 0.10 * fine[sl] * grain
            t = np.clip(t + R.normal(0, tone * 2.2), 0, 1)
            c = L * (1 - t[..., None] * 0.75) + Dk * (t[..., None] * 0.75)
            c *= 1 + R.normal(0, tone * 0.5)
            c -= np.clip(pore[sl] - 1.2, 0, 3)[..., None] * 7 * grain
            a[sl] = c
            if joints and k:
                a[y0 : y0 + gapw, x0:x1] *= 1 - gap
        a[:, x0 : x0 + gapw] *= 1 - gap
    save(a, n)


def cloth(n, s, base, seed, amt=5, weave=True):
    b = rgb(base)
    a = np.ones((s, s, 3)) * b
    m = (
        noise(s, s, 30, 30, seed) * 1.6
        + noise(s, s, 0.6, 0.6, seed + 1) * amt
        + noise(s, s, 3, 0.6, seed + 2) * amt * 0.4
    )
    if weave:
        y, x = np.mgrid[0:s, 0:s]
        m += ((x + y) % 4 < 2) * amt * 0.9
    a += m[..., None] * np.array([0.7, 1, 0.85])
    save(a, n)


def speck(n, s, base, cols, count, seed, rmin=0.6, rmax=2.0):
    im = Image.new("RGB", (s * 2, s * 2), base)
    d = ImageDraw.Draw(im)
    R = np.random.default_rng(seed)
    for i in range(count):
        c = cols[R.integers(len(cols))]
        x, y = R.random(2) * s * 2
        r = (rmin + R.random() * (rmax - rmin)) * 2
        r2 = r * (0.6 + R.random() * 0.8)
        for dx in (0, s * 2, -s * 2):
            for dy in (0, s * 2, -s * 2):
                d.ellipse((x - r + dx, y - r2 + dy, x + r + dx, y + r2 + dy), fill=c)
    im.resize((s, s), Image.LANCZOS).save(OUT + n)


def font(n, sz):
    return ImageFont.truetype(f"{OUT}archivo-{n}.ttf", sz)
