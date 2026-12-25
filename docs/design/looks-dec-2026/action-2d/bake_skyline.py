"""Bakes High Rise's signed pictures (skylineRev 15's look, December 2026) into public/action/skyline/.

The parts are Cycles renders of models built in code: docs/design/mockups-dec-2026/claude/action/source/art/skyline.py on
branch claude/action-mockups-a-dec22 (no downloaded or generated art), one part a picture (skyparts.py beside this file).
This file only prepares them for the phone: the far city takes the evening air the signed page laid over it, the fourteen
rooms go on one sheet (lit above, dark below), and every picture is sized for the screen.

  python bake_skyline.py <assets dir with sky/ and skyline/> <public/action/skyline>
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

SRC, OUT = Path(sys.argv[1]), Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)


def load(name):
    return np.asarray(Image.open(SRC / f"{name}.webp").convert("RGBA")).astype(np.float32) / 255


def resize(a, w, h):
    pm = a.copy(); pm[..., :3] *= pm[..., 3:]
    p = np.dstack([np.asarray(Image.fromarray(pm[..., i]).resize((w, h), Image.LANCZOS)) for i in range(4)])
    al = np.clip(p[..., 3:], 0, 1)
    return np.dstack([np.clip(np.where(al > 0.004, p[..., :3] / np.maximum(al, 0.004), 0), 0, 1), al])


def save(name, a, q=82, opaque=False):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8), "RGBA")
    if opaque:
        im = im.convert("RGB")
    im.save(OUT / f"{name}.webp", quality=q, method=6, alpha_quality=85)
    print(name, im.size, (OUT / f"{name}.webp").stat().st_size)


def hexed(h):
    return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)


def evening(a, gain, sat=1.0):
    """The signed page's bloom, as a lift: brighter lights, a little more colour, the darks left alone."""
    rgb = a[..., :3]
    g = rgb.mean(axis=2, keepdims=True)
    rgb = np.clip(g + (rgb - g) * sat, 0, 1)
    k = np.clip(rgb.max(axis=2, keepdims=True) * 1.6, 0, 1)
    return np.dstack([np.clip(rgb * (1 + (gain - 1) * k), 0, 1), a[..., 3:]])


def rooms():
    W, H = 75, 108
    sheet = np.zeros((H * 2, W * 14, 4), np.float32)
    for r, n in enumerate(("on", "off")):
        for i in range(14):
            sheet[r * H:(r + 1) * H, i * W:(i + 1) * W] = resize(load(f"sky/bay-{n}-{i}"), W, H)
    sheet = evening(sheet, 1.1, 1.28)
    for r in (0, 1):
        # The slab under each floor stands out white under the crane's lamp.
        sheet[r * H + round(H * 0.885):(r + 1) * H, :, :3] = np.clip(sheet[r * H + round(H * 0.885):(r + 1) * H, :, :3] * 1.2, 0, 1)
    sheet[..., 3] = 1
    save("rooms", sheet, 84, True)


def city(n, w, col, a, dx, warm, px=1.55):
    """One sheet of the far city `w` units wide on the page, cut to what the screen can show (430 units), tinted."""
    im = load(f"skyline/city{n}")
    h = w * im.shape[0] / im.shape[1]
    im = resize(im, round(w * px), round(h * px))
    x0 = round((w / 2 - dx - 215) * px)
    im = im[:, x0:x0 + round(430 * px)]
    im[..., :3] = im[..., :3] * (1 - a) + hexed(col) * a
    k = np.clip((np.arange(im.shape[0]) / px - (h - 320)) / 320, 0, 1)[:, None, None] * 0.62
    im[..., :3] = im[..., :3] * (1 - k) + hexed(warm) * k
    top = np.nonzero(im[..., 3].max(axis=1) > 0.02)[0][0]
    im = im[top:]
    save(f"city{n}", im, 70)
    print("  units", im.shape[1] / px, im.shape[0] / px)


def moon(size=150):
    rng = np.random.default_rng(3)

    def noise(shape, cell):
        g = rng.random((shape[0] // cell + 3, shape[1] // cell + 3)).astype(np.float32)
        y, x = np.mgrid[0:shape[0], 0:shape[1]] / cell
        i, j = y.astype(int), x.astype(int); u, v = x - j, y - i; u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
        return (g[i, j] * (1 - u) + g[i, j + 1] * u) * (1 - v) + (g[i + 1, j] * (1 - u) + g[i + 1, j + 1] * u) * v

    n = sum(noise((size, size), max(2, round(size / f))) * 0.5 ** (k + 1) for k, f in enumerate((2.6, 5.2, 10.4, 20.8)))
    y, x = (np.mgrid[0:size, 0:size] - (size - 1) / 2) / (size / 2 - 1)
    d = np.hypot(x, y)
    s = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
    k = np.clip(1.06 - 0.30 * s(0.1, 1, np.hypot(x + 0.25, y + 0.3)), 0, 1)
    m = s(0.46, 0.66, n) * 0.17
    rgb = np.dstack([k - m, (238 * k - 238 * m) / 255, (214 * k - 200 * m) / 255])
    save("moon", np.dstack([rgb, np.clip((1 - d) * size / 2 + 0.5, 0, 1)]), 80)


def plain(name, w, q=82, gain=1.0):
    a = evening(load(f"sky/{name}"), gain, 1.0)
    save(name, resize(a, w, round(w * a.shape[0] / a.shape[1])), q)


def shaded(name, w, q=74, gain=1.38):
    a = evening(load(f"sky/{name}"), gain, 1.08)
    save(name, resize(a, w, round(w * a.shape[0] / a.shape[1])), q)


if __name__ == "__main__":
    rooms(); moon()
    # city2 (the far sheet) is far_city.py's since the second pass: run that after this.
    city(1, 760, "#45307c", 0.30, -60, "#b05a8c"); city(0, 900, "#231d58", 0.16, 30, "#6e3f80")
    plain("brace", 75); plain("fold", 45); plain("jib", 345, gain=1.16); plain("lamps3", 210); plain("lamps0", 210); plain("mast", 64); plain("trolley", 102)
    for w in (240, 200, 160, 140):
        plain(f"lobby{w}", round((w + 20) * 2.6), gain=1.22)
    for n, w in (("street", 858), ("streetfront", 858), ("wide", 1120), ("widefront", 1120)):
        if (SRC / f"sky/{n}.webp").exists():
            shaded(n, w)
