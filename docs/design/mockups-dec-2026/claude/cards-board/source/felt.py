"""The one table: a fine twill felt under a single lamp, drawn at 2x for each phone size.   python3 felt.py"""
import os
import numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__))
def norm(a): return (a - a.mean()) / a.std()
def smear(a, k, axis):
    c = np.cumsum(np.concatenate([a, np.take(a, range(k), axis)], axis), axis)
    return (np.take(c, range(k, a.shape[axis] + k), axis) - np.take(c, range(0, a.shape[axis]), axis)) / k
def blur(a, s):
    f = np.exp(-2 * (np.pi * s) ** 2 * (np.fft.fftfreq(a.shape[0])[:, None] ** 2 + np.fft.fftfreq(a.shape[1])[None] ** 2))
    return np.real(np.fft.ifft2(np.fft.fft2(a) * f))
# Pool of light, middle to rim (Codex's Rummy Rush table, measured, with a darker rim).
STOPS = [(0, (43, 110, 75)), (.22, (37, 98, 68)), (.45, (24, 74, 53)), (.68, (13, 50, 38)), (.9, (7, 34, 27)), (1.15, (4, 21, 17)), (1.5, (2, 13, 11))]
for W, H in ((390, 844), (375, 667)):
    w, h = W * 2, H * 2
    r = np.random.default_rng(22)
    y, x = np.mgrid[0:h, 0:w]
    warp, weft = norm(smear(r.standard_normal((h, w)), 11, 0)), norm(smear(r.standard_normal((h, w)), 11, 1))
    twill = np.where((x + y) % 6 < 3, warp, weft) * .55 + np.sin((x + y) * np.pi / 3) * .34
    nap = norm(blur(r.standard_normal((h, w)), .9)) * .5 + norm(blur(r.standard_normal((h, w)), 26)) * .32
    top = 104
    d = np.hypot((x - w / 2) / (w * .72), (y - (top + (h - top) * .47)) / ((h - top) * .60))
    base = np.stack([np.interp(d, [s for s, _ in STOPS], [c[i] for _, c in STOPS]) for i in range(3)], -1)
    # The header stands a little proud of the table.
    base *= (1 - .5 * np.exp(-np.clip(y - top, 0, None) / 12.))[..., None]
    img = base * (1 + (twill + nap)[..., None] * .062) + r.uniform(-.7, .7, (h, w, 1))
    Image.fromarray(np.clip(img, 0, 255).astype("uint8")).save(os.path.join(here, f"felt-{W}.jpg"), quality=93, subsampling=0)
