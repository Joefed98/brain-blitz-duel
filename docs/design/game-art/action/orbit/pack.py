"""Packs Orbit's pieces: sky.webp, sun.webp, glow.webp (light on black), kit.webp, worlds.webp, relief.webp. python pack.py <maps dir> <blasts dir> <dest>"""
import sys, os
from PIL import Image
MAPS, BOOM, O = sys.argv[1:4]; L = Image.LANCZOS; op = lambda n: Image.open(n + ".png").convert("RGBA")
import numpy as np
def sky(n, x0, y0, k, q):                                                                    # graded to the signed picture, where the sun's own light tints it
    a = np.asarray(op(n).convert("RGB")).astype(np.float32); h, w = a.shape[:2]; x = np.arange(w)[None, :, None] / k + x0; y = np.arange(h)[:, None, None] / k + y0
    st = lambda p, r, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - p) / (r - p), 0, 1))
    near = 1 - st(150, 420, y); left = 1 - st(40, 270, x); m = 1 - near * (left * np.array([.42, .6, .62]) + (1 - left) * np.array([.12, .1, .3]))
    a = a * m + st(250, 480, y) * np.array([15, 9, 10]); d = np.random.default_rng(7).uniform(-.8, .8, a.shape)
    Image.fromarray(np.clip(a + d, 0, 255).astype(np.uint8)).save(f"{O}/{n}.webp", quality=q, method=6)
sky("sky", -125, -60, 1.5, 76); sky("wide", -900, -60, .7, 76)
op("disc").save(f"{O}/sun.webp", quality=80, method=6, alpha_quality=90)
g = Image.new("RGB", (768, 512)); g.paste(op("cor").convert("RGB"), (0, 0)); g.paste(op("hole").convert("RGB"), (512, 0)); g.save(f"{O}/glow.webp", quality=82, method=6)
K = Image.new("RGBA", (1776, 888 + 156)); C = op("craft")                                     # craft: 24 headings x 3 banks, 12 to a row
for r in range(3):
    for h in range(2): K.paste(C.crop((h * 1776, r * 148, h * 1776 + 1776, r * 148 + 148)), (0, (r * 2 + h) * 148))
K.paste(op("rocks"), (0, 888)); K.paste(op("bits"), (576, 888))
for i, n in enumerate((1, 3, 5)): b = Image.open(f"{BOOM}/boom{n}.png").convert("RGBA").crop((20, 0, 220, 184)); K.paste(b.resize((130, 120), L), (1024 + i * 132, 888))
b = Image.open(f"{BOOM}/puff0.png").convert("RGBA"); bb = b.getchannel("A").point(lambda a: 255 if a > 12 else 0).getbbox(); K.paste(b.crop(bb).resize((120, 120), L), (1424, 888))
K.save(f"{O}/kit.webp", quality=82, method=6, alpha_quality=80)
N = ["terran", "rose", "ice", "amber", "lava", "violet", "moon"]
W = Image.new("RGB", (512, 256 * 7)); R = Image.new("RGB", (256, 128 * 9))
for i, n in enumerate(N): W.paste(Image.open(f"{MAPS}/{n}-c.webp").convert("RGB").resize((512, 256), L), (0, i * 256)); R.paste(Image.open(f"{MAPS}/{n}-n.webp").convert("RGB").resize((256, 128), L), (0, i * 128))
R.paste(Image.open(f"{MAPS}/terran-k.webp").convert("RGB").resize((256, 128), L), (0, 7 * 128)); R.paste(Image.open(f"{MAPS}/lava-e.webp").convert("RGB").resize((256, 128), L), (0, 8 * 128))
W.save(f"{O}/worlds.webp", quality=78, method=6); R.save(f"{O}/relief.webp", quality=78, method=6)
print({f: os.path.getsize(f"{O}/{f}") for f in sorted(os.listdir(O))})
