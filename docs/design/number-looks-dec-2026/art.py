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
    wall = Image.fromarray(np.clip(img, 0, 255).astype("uint8")).resize((780, 1240), Image.BICUBIC)
    fine_grain(np.asarray(wall).astype("float32")).save(OUT + "checkout/oak.webp", quality=60, method=6)


def fine_grain(wall):
    """The oak's fine dark streaks (polish pass, Dec 2026), drawn at two pixels to one; plainer in the lower half, away from the lamp."""
    h, w = wall.shape[:2]
    rng = np.random.default_rng(41)

    def soft(cols, rows):
        im = Image.fromarray(rng.standard_normal((rows + 1, cols + 1)).astype("float32"))
        return np.asarray(im.resize((w, h), Image.BICUBIC))

    x = np.arange(w)[None, :].repeat(h, 0).astype("float32")
    plank = np.floor((x - 135) / 168).astype(int) + 1
    grain = np.zeros((h, w), "float32")
    sway = soft(7, 5) * 9 + soft(16, 9) * 3
    for p in np.unique(plank):
        line = rng.standard_normal(4096)
        broad = np.convolve(line, np.ones(9) / 3, "same")
        u = np.clip(x + sway * (0.6 + 0.8 * rng.random()) + 300, 0, 4000)
        here = np.interp(u * 0.5, np.arange(4096), line) + 0.55 * np.interp(u * 0.16 + 900, np.arange(4096), broad)
        grain = np.where(plank == p, here, grain)
    dark = np.clip(grain - 0.15, 0, 2.2)
    light = np.clip(-grain - 0.7, 0, 2)
    pores = soft(390, 30)
    deep = 0.8 + 0.95 * np.clip((np.arange(h)[:, None] / h - 0.35) / 0.35, 0, 1)
    gain = np.clip(1 - deep * (0.15 * dark * (0.75 + 0.3 * soft(9, 12)) - 0.045 * light + 0.035 * pores), 0.35, 1.4)
    return Image.fromarray(np.clip(wall * gain[..., None], 0, 255).astype("uint8"))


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


def steel():
    """Ballpark's ruler: brushed steel, bright a third of the way across, with fine streaks from side to side."""
    w, h = 300, 780
    rng = np.random.default_rng(11)
    xs = [0, .05, .1, .15, .2, .25, .3, .345, .4, .45, .5, .55, .6, .65, .7, .75, .8, .85, .9, .95, 1]
    cols = [(150, 168, 179), (158, 175, 185), (180, 195, 203), (201, 212, 220), (217, 226, 232), (225, 232, 237), (228, 234, 238), (243, 247, 249), (223, 232, 236),
            (205, 217, 224), (186, 202, 211), (178, 194, 203), (172, 188, 197), (165, 181, 191), (164, 180, 189), (178, 191, 201), (193, 205, 213), (198, 209, 218), (181, 195, 204), (163, 180, 192), (150, 168, 180)]
    base = ramp(list(zip(xs, cols)), w)[None, :, :].repeat(h, axis=0)
    rows = rng.normal(0, 1, (h, 1)) * 1.8
    streak = np.zeros((h, w), "float32")
    for _ in range(5200):
        y, x, n = rng.integers(0, h), rng.integers(-40, w), rng.integers(8, 74)
        streak[y, max(0, x):max(0, x + n)] += rng.normal(0, 8.5)
    img = base + rows[..., None] + np.clip(streak, -26, 26)[..., None]
    Image.fromarray(np.clip(img, 0, 255).astype("uint8")).save(OUT + "numline/steel.webp", quality=52, method=6)


def grain():
    """Integer Pyramid's stone: fine specks and a few short scratches, light and dark on nothing, for a stone of any colour."""
    w, h = 176, 144
    rng = np.random.default_rng(31)
    def noise(blur):
        im = Image.fromarray((rng.random((h, w)) * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(blur))
        a = np.asarray(im).astype("float32")
        return (a - a.mean()) / a.std()

    # Specks drawn out a little from side to side, on a slope, as the painted stone's are.
    long = np.asarray(Image.fromarray((rng.random((h * 2, w)) * 255).astype("uint8")).resize((w * 3, h * 2)).rotate(8, Image.BICUBIC).crop((w, h // 2, w * 2, h // 2 + h)).filter(ImageFilter.GaussianBlur(0.5))).astype("float32")
    v = noise(0.6) * 0.75 + (long - long.mean()) / long.std() * 0.8 + smooth(rng, h, w, 5, 6) * 0.35
    for _ in range(16):
        y, x, n = rng.uniform(4, h - 4), rng.integers(0, w - 40), rng.integers(12, 46)
        for i in range(n):
            v[int(y + 1.6 * np.sin(i / 9)), x + i] -= 1.8
    out = np.zeros((h, w, 4), "uint8")
    out[..., :3] = np.where(v[..., None] > 0, (255, 246, 220), (60, 30, 10))
    out[..., 3] = np.clip(np.abs(v) * 9.5, 0, 52)
    Image.fromarray(out).save(OUT + "numpyramid/grain.webp", quality=20, alpha_quality=20, method=6)


def brush():
    """Exact's metal: fine streaks from side to side, light and dark on nothing; it repeats both ways."""
    w, h = 200, 100
    rng = np.random.default_rng(17)
    v = np.zeros((h, w), "float32")
    for _ in range(620):
        y, x, n = rng.integers(0, h), rng.integers(0, w), rng.integers(30, 150)
        v[y, np.arange(x, x + n) % w] += rng.normal(0, 1) * np.sin(np.linspace(0, np.pi, n))
    v += rng.normal(0, 1, (h, 1)) * 0.5
    out = np.zeros((h, w, 4), "uint8")
    out[..., :3] = np.where(v[..., None] > 0, 255, 0)
    out[..., 3] = np.clip(np.abs(v) * 10, 0, 36)
    Image.fromarray(out).save(OUT + "target/brush.webp", quality=20, alpha_quality=30, method=6)


MAKERS = {"brush": brush, "grain": grain, "oak": oak, "felt": felt, "steel": steel}
for name in sys.argv[1:] or MAKERS:
    MAKERS[name]()
