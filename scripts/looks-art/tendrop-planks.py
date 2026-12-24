"""Tenfall's four planks (tenRev 9, the looks build of Dec 2026): procedural, seeded, no source art.

  python3 -I scripts/looks-art/tendrop-planks.py public/speed-art/tenfall-planks.webp 60
"""
import sys
import numpy as np
from PIL import Image, ImageFilter

W, H, COLS = 780, 1438, 4
rng = np.random.default_rng(24)


def noise(w, h, cx, cy):
    """Smooth value noise: a cx by cy grid of random values, cubic-resized to w by h, 0 to 1."""
    grid = (rng.random((cy, cx)) * 255).astype(np.uint8)
    return np.asarray(Image.fromarray(grid).resize((w, h), Image.BICUBIC), dtype=np.float32) / 255


def lerp(a, b, t):
    return a + (b - a) * t[..., None]


out = np.zeros((H, W, 3), np.float32)
pw = W // COLS
# Knots per plank: x and y as a share of the plank, size px.
KNOTS = [[(0.72, 0.34, 15)], [(0.36, 0.57, 15)], [(0.58, 0.29, 15)], [(0.52, 0.665, 15)]]
# Cathedral grain (nested V) in the planks that have it: centre x share, strength.
VEE = [0, 1, 0, 1]
for c in range(COLS):
    y, x = np.mgrid[0:H, 0:pw].astype(np.float32)
    # The grain field: across the plank, bent by slow noise, by the V and round the knots.
    u = x + 9 * (noise(pw, H, 3, 6) - 0.5) + 5 * (noise(pw, H, 4, 16) - 0.5)
    mid = pw * (0.62 if c == 1 else 0.36)
    # Cathedral grain: the lines close in a V round the plank's heart, pointing down the board.
    heart = np.sqrt((x - mid) ** 2 + 90) + 0.055 * y + 14 * (noise(pw, H, 3, 6) - 0.5) + 5 * (noise(pw, H, 4, 16) - 0.5)
    u = u * (1 - VEE[c]) + (heart if VEE[c] else 0) * VEE[c]
    rings = np.zeros_like(x)
    core = np.zeros_like(x)
    for kx, ky, r in KNOTS[c]:
        dx, dy = (x - kx * pw), (y - ky * H) / 3.0
        d = np.hypot(dx, dy) + 1e-3
        push = np.exp(-((d / (r * 2.6)) ** 2))
        u = u - np.sign(dx) * push * np.minimum(1, np.abs(dx) / 3) * r * 0.9
        rings += push * (0.62 + 0.38 * np.sin(d * 0.9))
        core = np.maximum(core, np.clip(1.25 - d / (r * 0.6), 0, 1))
    # Line grain: the field through stretched one-dimensional noise at three widths.
    def stripes(n, seed):
        r = np.random.default_rng(seed + c * 17)
        line = np.interp(np.linspace(0, n * 2 - 1, 8192), np.arange(n * 2), r.random(n * 2))
        return line[np.clip(((u + 40) / (2 * (pw + 80)) * 8191).astype(int), 0, 8191)]
    fine = stripes(120, 3)
    mids = stripes(58, 5)
    wide = stripes(12, 7)
    fibre = noise(pw, H, pw // 2, 60)
    v = 0.34 * mids + 0.16 * wide + 0.40 * fine + 0.10 * fibre
    v = np.clip((v - 0.27) / 0.44, 0, 1)
    # Sharp dark lines where the mid grain dips.
    dark = np.clip((0.30 - mids) / 0.30, 0, 1) ** 1.2
    lo, mi, hi = np.array([146, 66, 28.]), np.array([181, 91, 45.]), np.array([207, 121, 66.])
    col = np.where((v < 0.5)[..., None], lerp(lo, mi, v * 2), lerp(mi, hi, v * 2 - 1))
    col = lerp(col, np.array([110, 38, 14.]), dark * 0.5)
    col = lerp(col, np.array([108, 36, 14.]), np.clip(rings, 0, 1) * 0.38)
    col = lerp(col, np.array([76, 20, 7.]), core * 0.95)
    # The plank's own round: darker by its edges, lit left of centre.
    t = x / pw
    edge = np.clip(1 - np.minimum(t, 1 - t) / 0.17, 0, 1) ** 1.5
    col = lerp(col, np.array([112, 34, 12.]), edge * 0.42)
    col = lerp(col, np.array([226, 138, 76.]), np.exp(-(((t - 0.40) / 0.24) ** 2)) * 0.17)
    # Down the board: dark under the strip, bright in the upper third, deeper at the foot.
    s = y / H
    top = np.clip(1 - s / 0.075, 0, 1) ** 1.3
    col = lerp(col, np.array([112, 36, 14.]), top * 0.55)
    col = lerp(col, np.array([232, 142, 76.]), np.exp(-(((s - 0.24) / 0.2) ** 2)) * 0.15)
    col = lerp(col, np.array([120, 46, 20.]), np.clip((s - 0.5) / 0.5, 0, 1) * 0.28)
    # The seam: a dark joint on the right, a thin lit edge on the left.
    px = x
    col = lerp(col, np.array([222, 128, 72.]), ((px >= 1) & (px < 3)).astype(np.float32) * 0.75)
    col = lerp(col, np.array([70, 14, 6.]), np.clip(1 - (pw - 1 - px) / 5, 0, 1) * 0.95)
    col = lerp(col, np.array([60, 12, 6.]), (px < 1).astype(np.float32) * 0.9)
    out[:, c * pw:(c + 1) * pw] = col
img = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))
img.save(sys.argv[1], quality=int(sys.argv[2]) if len(sys.argv) > 2 else 62, method=6)
