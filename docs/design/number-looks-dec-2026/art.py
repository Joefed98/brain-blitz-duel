"""The Number looks' code-made textures (December 2026): `python3 docs/design/number-looks-dec-2026/art.py` writes
public/number/<game>/*.webp. Nothing here is painted by hand; every value is noise from a fixed seed."""
import sys
import numpy as np
from PIL import Image, ImageFilter

OUT = "public/number/"


def smooth(rng, h, w, cells_y, cells_x):
    """Smooth noise, -1 to 1: a small random grid blown up."""
    g = rng.random((cells_y + 1, cells_x + 1)).astype("float32")
    im = Image.fromarray((g * 255).astype("uint8")).resize((w, h), Image.BICUBIC)
    return np.asarray(im).astype("float32") / 127.5 - 1


def ramp(stops, h):
    ys = np.linspace(0, 1, h)
    return np.stack([np.interp(ys, [s[0] for s in stops], [s[1][c] for s in stops]) for c in range(3)], axis=1)


def oak():
    """Checkout's wall: four red-brown planks, lit from above, dark at the foot."""
    w, h = 480, 975
    rng = np.random.default_rng(24)
    base = ramp([(0, (88, 47, 29)), (0.02, (104, 56, 34)), (0.11, (140, 77, 48)), (0.2, (148, 83, 52)), (0.27, (152, 87, 54)),
                 (0.5, (124, 62, 38)), (0.72, (92, 37, 22)), (0.8, (98, 39, 24)), (0.9, (72, 29, 18)), (1, (46, 19, 11))], h)
    img = np.repeat(base[:, None, :], w, axis=1)
    light = np.ones((h, w), "float32")
    x = np.arange(w)
    plank = 84 * w / 390
    first = 68 * w / 390
    warp = smooth(rng, h, w, 9, 14) * 2.6 + smooth(rng, h, w, 3, 5) * 5
    n = 9000
    for i in range(-1, 6):
        lo, hi = first + i * plank, first + (i + 1) * plank
        inside = (x >= lo) & (x < hi)
        line = rng.random(n).astype("float32")
        fine = np.convolve(line, np.ones(4) / 4, "same")
        broad = np.convolve(line, np.ones(17) / 17, "same")
        at = np.clip(((x[None, :] + warp) * 1.9 + 1500 + i * 1100).astype(int), 0, n - 1)
        grain = (fine[at] - 0.5) * 0.34 + (broad[at] - 0.5) * 0.42
        light[:, inside] *= (1 + grain + rng.uniform(-0.025, 0.025))[:, inside]
        near = np.abs(x - lo)
        light *= np.where(near < 0.9, 0.62, np.where((x - lo > 0) & (x - lo < 2.2), 1.1, 1))[None, :]
    side = 1 - 0.34 * np.clip((x / w - 0.62) / 0.38, 0, 1) - 0.1 * np.clip((0.2 - x / w) / 0.2, 0, 1)
    img = img * (light * side[None, :])[..., None]
    Image.fromarray(np.clip(img, 0, 255).astype("uint8")).save(OUT + "checkout/oak.webp", quality=74, method=6)


def felt():
    """Sisal and felt: a tile of fine light and dark specks on nothing."""
    s = 96
    rng = np.random.default_rng(7)
    n = rng.normal(0, 1, (s, s))
    soft = np.asarray(Image.fromarray(((n - n.min()) / np.ptp(n) * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(0.6))).astype("float32")
    v = (soft - soft.mean()) / soft.std()
    out = np.zeros((s, s, 4), "uint8")
    out[..., :3] = np.where(v[..., None] > 0, 255, 0)
    out[..., 3] = np.clip(np.abs(v) * 13, 0, 46)
    Image.fromarray(out).save(OUT + "checkout/felt.webp", quality=40, method=6, alpha_quality=60)


MAKERS = {"oak": oak, "felt": felt}
for name in sys.argv[1:] or MAKERS:
    MAKERS[name]()
