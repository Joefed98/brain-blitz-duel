"""Packs the baked PNGs into the app's pictures: python pack.py <folder of PNGs> (Pillow). Then `bun scripts/action-art.ts`."""
import sys, os
import numpy as np
from PIL import Image
src = sys.argv[1]; root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../../public/action")
Q = {"hall": 80, "city": 78, "box": 84}
# The walls are drawn a hand's width across: half the baked size is still over two pixels to one.
HALF = {"wall0": .6, "wall1": .6, "wall2": .6, "wall3": .6}
def daylight(im):
    """Fragile's hall: light falling through the roof in soft slanting shafts, and the corners a little deeper"""
    im = np.asarray(im).astype(float) / 255; h, w = im.shape[:2]; y, x = np.mgrid[0:h, 0:w]; x = x / w; y = y / h; k = np.zeros((h, w))
    for c, d, a in ((.16, .05, .34), (.36, .09, .42), (.62, .045, .26), (.80, .07, .22)): u = x - c - (y - .1) * .30; k += a * np.exp(-(u / d) ** 2) * np.clip(1.05 - y * 1.15, 0, 1) ** .8
    v = 1 - .30 * np.clip(((x - .5) / .5) ** 2 * .7 + ((y - .42) / .58) ** 2 * .5, 0, 1); floor = np.clip((y - .755) / .01, 0, 1); k *= 1 - floor; v = v * (1 - floor) + floor
    im = im * v[..., None] ** np.array([1.5, .95, .6]); im = 1 - (1 - im) * (1 - k[..., None] * np.array([1, .99, .94])); return Image.fromarray((np.clip(im, 0, 1) * 255).astype("uint8"))
def dusk(im):
    """Bring It Down's city: teal shade at the top of the plan turning to the last peach light at its foot, and the edges deeper"""
    im = np.asarray(im).astype(float) / 255; h, w = im.shape[:2]; y, x = np.mgrid[0:h, 0:w]; x = x / w; y = np.clip((y / h - .08) / .88, 0, 1); t = (y * y * (3 - 2 * y))[..., None]
    shade = np.array([.34, .74, .86]) * (1 - t) + np.array([1.08, .80, .66]) * t; im = im * shade; g = im.mean(-1, keepdims=True); im = np.clip(g + (im - g) * 1.28, 0, 1) * 1.1; im = 1 - (1 - im) * (1 - t * np.exp(-((x - .12) / .75) ** 2)[..., None] * np.array([.20, .085, .02])); v = 1 - .20 * np.clip(np.abs(x - .5) * 2, 0, 1) ** 2.5; return Image.fromarray((np.clip(im * v[..., None], 0, 1) * 255).astype("uint8"))
def skyline(im):
    """the box: the middle floors open on the dusk, teal turning peach over three rows of rooftops"""
    a = np.asarray(im).astype(float); h, w = a.shape[:2]; k = w / 380; X0, X1, Y0, Y1 = [round(v * k) for v in (53.6, 326.4, 166.5, 484.5)]; W, H = X1 - X0, Y1 - Y0; v = np.linspace(0, 1, H)[:, None]; u = np.linspace(0, 1, W)[None, :]
    stops = [(0, (6, 50, 58)), (.42, (12, 80, 86)), (.66, (70, 104, 98)), (.82, (196, 118, 82)), (1, (240, 150, 96))]; sky = np.stack([np.interp(v[:, 0], [q for q, _ in stops], [c[i] for _, c in stops]) for i in range(3)], 1)[:, None, :].repeat(W, 1); sun = np.exp(-(((u - .24) / .22) ** 2 + ((v - .97) / .12) ** 2))[..., None]; sky = sky + sun * np.array([50, 70, 60]); r = np.random.default_rng(7)
    for q, (base, tall, col, n) in enumerate(((.80, .13, (122, 92, 80), 17), (.86, .13, (62, 72, 72), 13), (.93, .10, (14, 48, 54), 11))):
        for i in range(-1, n + 1):
            x0 = int((i + r.uniform(-.1, .1)) * W / n); x1 = int(x0 + W / n * r.uniform(.72, 1.1)); top = int((base - tall * r.random() ** 1.6 * r.uniform(.6, 1)) * H); x0c, x1c = max(0, x0), min(W, x1)
            if x1c <= x0c: continue
            sky[top:, x0c:x1c] = np.array(col) + (0 if q else 8); m = (x0 + x1) // 2
            if r.random() < .3 and 0 <= m < W: sky[max(0, top - int(12 * k)):top, m:m + max(1, int(k))] = col
            if q: 
                for wy in range(top + int(5 * k), H, int(7 * k)):
                    for wx in range(x0c + int(3 * k), x1c - int(4 * k), int(6 * k)):
                        if r.random() < .22: sky[wy:wy + int(3 * k), wx:wx + int(2.4 * k)] = (255, 196, 120)
    edge = np.clip(np.minimum(np.minimum(u * W, (1 - u) * W), np.minimum(v * H, (1 - v) * H)) / (9 * k), 0, 1)[..., None]; a[Y0:Y1, X0:X1, :3] = np.clip(sky * (.62 + .38 * edge), 0, 255); return Image.fromarray(a.astype("uint8"), "RGBA")
total = 0
for f in sorted(os.listdir(src)):
    if not f.endswith(".png") or f.startswith("q-"): continue
    game, _, name = f[:-4].partition("-")
    if game not in ("fragile", "bringdown"): continue
    im = Image.open(os.path.join(src, f)); im = im.convert("RGB") if name in ("hall", "city") else im.convert("RGBA")
    if name == "hall": im = daylight(im)
    if name == "city": im = dusk(im)
    if game == "bringdown" and name == "box": im = skyline(im)
    if name in HALF: im = im.resize((round(im.width * HALF[name]), round(im.height * HALF[name])), Image.LANCZOS)
    os.makedirs(os.path.join(root, game), exist_ok=True); out = os.path.join(root, game, name + ".webp"); im.save(out, "WEBP", quality=Q.get(name, 86), method=6); total += os.path.getsize(out); print(game, name, im.size, os.path.getsize(out))
print("total", total)
