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


def bell(v, at, wide):
    return np.exp(-(((v - at) / wide) ** 2))


out = np.zeros((H, W, 3), np.float32)
pw = W // COLS
# A knot per plank: x and y as a share of the plank, half width px.
KNOTS = [(0.72, 0.342, 5.5), (0.36, 0.57, 5.5), (0.58, 0.288, 6), (0.49, 0.665, 5.5)]
# Cathedral grain where a plank has it: the heart's x as a share, then how close the lines crowd to it down the board (y share,
# crowding). Rising crowding draws Vs that point down the board.
CROWD = [None, (0.55, [(0, 1.0), (0.2, 1.15), (0.34, 0.72), (0.56, 1.25), (0.68, 0.62), (0.97, 1.7), (1, 1.7)]), None, (0.44, [(0, 1.0), (0.14, 0.7), (0.34, 1.35), (0.42, 0.62), (0.66, 1.4), (0.75, 0.66), (1, 1.6)])]
LEAN = [16, -6, 13, -8]
for c in range(COLS):
    y, x = np.mgrid[0:H, 0:pw].astype(np.float32)
    t, s = x / pw, y / H
    # The grain field: across the plank with a slow lean and a wander, and only the faintest tremble.
    wander = 20 * (noise(pw, H, 2, 4) - 0.5) + 9 * (noise(pw, H, 3, 11) - 0.5) + 1.8 * (noise(pw, H, 5, 40) - 0.5)
    u = x + wander + LEAN[c] * np.sin(s * 5.2 + c * 1.7)
    if CROWD[c]:
        ax, steps = CROWD[c]
        k = np.interp(np.arange(H), [q * H for q, _ in steps], [f for _, f in steps])
        k = np.convolve(np.pad(k, 60, mode="edge"), np.hanning(121) / np.hanning(121).sum(), mode="valid")[:, None]
        dxh = u - ax * pw
        # Rounded at the heart, so a V has a soft point.
        u = ax * pw + np.sign(dxh) * (np.sqrt(dxh ** 2 + 60) - np.sqrt(60)) * k
    kx, ky, r = KNOTS[c]
    dx, dy = x - kx * pw, (y - ky * H) / 5.2
    d = np.hypot(dx, dy) + 1e-3
    push = np.exp(-((d / (r * 4.2)) ** 2))
    # The lines part round the knot, and rings close on it.
    u = u - np.tanh(dx / 4) * push * r * 2.2
    rings = push * (0.35 + 0.45 * np.sin(d * 1.5 + 1.2 * noise(pw, H, 4, 40)))
    core = np.clip(1.35 - d / (r * 0.95), 0, 1)

    # Line grain: the field through stretched one-dimensional noise at three widths.
    def stripes(n, seed):
        r1 = np.random.default_rng(seed + c * 17)
        line = np.interp(np.linspace(0, n * 2 - 1, 8192), np.arange(n * 2), r1.random(n * 2))
        return line[np.clip(((u + 40) / (2 * (pw + 80)) * 8191).astype(int), 0, 8191)]

    def strokes(across, along, seed):
        """Broken hairs that run with the grain: noise laid along the field, `along` px long and `across` px wide."""
        r2 = np.random.default_rng(seed + c * 31)
        nx, ny = int((pw + 160) / across), int(H / along) + 2
        grid = r2.random((ny, nx)).astype(np.float32)
        gx, gy = np.clip((u + 80) / across, 0, nx - 1.001), y / along
        # Each hair starts at its own height, so they never line up in rows.
        col = gx.astype(int)
        shift = r2.random(nx + 1).astype(np.float32)
        def at(k):
            yy = np.clip(gy + shift[k] * 0.98, 0, ny - 1.001)
            j = yy.astype(int)
            f = yy - j
            f = f * f * (3 - 2 * f)
            return grid[j, k] * (1 - f) + grid[j + 1, k] * f
        fx = gx - col
        return at(col) * (1 - fx) + at(np.minimum(col + 1, nx - 1)) * fx

    fine, mids, wide = stripes(112, 3), stripes(62, 5), stripes(15, 7)
    hair, lock = strokes(2.1, 34, 11), strokes(4.6, 120, 13)
    fibre = noise(pw, H, pw // 2, 330)
    v = 0.15 * mids + 0.12 * wide + 0.17 * fine + 0.33 * hair + 0.19 * lock + 0.06 * fibre
    v = np.clip((v - 0.325) / 0.335, 0, 1)
    dark = np.clip((0.32 - lock) / 0.32, 0, 1) ** 1.2
    pores = np.clip((strokes(2.0, 30, 17) - 0.80) / 0.20, 0, 1) * np.clip(1.3 - v, 0, 1)
    lo, mi, hi = np.array([150, 68, 29.]), np.array([181, 92, 46.]), np.array([204, 119, 65.])
    col = np.where((v < 0.5)[..., None], lerp(lo, mi, v * 2), lerp(mi, hi, v * 2 - 1))
    deep = np.array([110, 38, 14.])
    col = lerp(col, deep, np.clip(dark, 0, 1) * 0.5)
    col = lerp(col, deep, pores * 0.5)
    col = lerp(col, np.array([112, 40, 16.]), np.clip(rings, 0, 1) * 0.6)
    col = lerp(col, np.array([84, 24, 9.]), core * 0.9)
    # The plank's own round: darker by its edges, lit a little left of centre.
    edge = np.clip(1 - np.minimum(t, 1 - t) / 0.24, 0, 1) ** 1.3
    col = lerp(col, np.array([116, 38, 14.]), edge * 0.55)
    col = lerp(col, np.array([222, 134, 74.]), bell(t, 0.42, 0.26) * 0.2)
    # Down the board: dark under the strip, bright in the upper third, deeper at the foot.
    top = np.clip(1 - s / 0.045, 0, 1) ** 1.2
    col = lerp(col, np.array([112, 36, 14.]), top * 0.62)
    glow = [0.34, 0.08, 0.28, 0.0][c]
    col = lerp(col, np.array([236, 148, 82.]), bell(s, 0.20, 0.17) * glow)
    col = lerp(col, np.array([120, 46, 20.]), np.clip((s - 0.5) / 0.5, 0, 1) * [0.16, 0.36, 0.16, 0.42][c])
    # The seam: a dark joint on the right with a soft shade before it, a thin lit edge on the left.
    col = lerp(col, np.array([222, 128, 72.]), ((x >= 1) & (x < 3)).astype(np.float32) * 0.45)
    col = lerp(col, np.array([96, 26, 9.]), np.clip(1 - (pw - 1 - x) / 11, 0, 1) ** 2 * 0.75)
    col = lerp(col, np.array([58, 10, 4.]), np.clip(1 - (pw - 1 - x) / 3.2, 0, 1) * 0.95)
    col = lerp(col, np.array([44, 8, 4.]), (x < (2.4 if c == 0 else 1.2)).astype(np.float32) * 0.92)
    out[:, c * pw:(c + 1) * pw] = col
img = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.4))
img.save(sys.argv[1], quality=int(sys.argv[2]) if len(sys.argv) > 2 else 62, method=6)
