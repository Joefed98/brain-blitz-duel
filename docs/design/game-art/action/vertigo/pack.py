"""Packs Vertigo's pieces (ver.html's pictures) into the play screen's sheets, graded as the signed picture is. python pack.py <raw dir> <dest>"""
import sys, os
import numpy as np
from PIL import Image
RAW, O = sys.argv[1:3]; L = Image.LANCZOS
op = lambda n: Image.open(f"{RAW}/{n}.png").convert("RGBA")
has = lambda n: os.path.exists(f"{RAW}/{n}.png")
def grade(im, lift=1.0, sat=1.24, tint=(1, 1, 1)):                                                       # the mockup's last pass: a little contrast, a little colour
    a = np.asarray(im.convert("RGBA")).astype(np.float32) / 255; c = np.clip(a[..., :3] * lift * np.array(tint, np.float32), 0, 1); c = c * .7 + (c * c * (3 - 2 * c)) * .3
    l = (c @ np.array([.3, .59, .11], np.float32))[..., None]; c = np.clip(l + (c - l) * sat, 0, 1)
    return Image.fromarray((np.concatenate([c, a[..., 3:]], -1) * 255 + .5).astype(np.uint8), "RGBA")
def trees(im):                                                                           # a standing sprite's shade side, lifted: it is lit from above on the play screen
    return grade(im, 1.7)
def soft(im):                                                                            # an island's rock, its cracks lifted out of the black
    a = np.asarray(im).astype(np.float32); c = a[..., :3] / 255; c = c ** .82 * .94 + np.array([.05, .05, .055]); a[..., :3] = np.clip(c, 0, 1) * 255
    return Image.fromarray(a.astype(np.uint8), "RGBA")
def out(im, n, q, alpha=False): (im if alpha else im.convert("RGB")).save(f"{O}/{n}.webp", quality=q, method=6, **({"alpha_quality": 82} if alpha else {}))
if has("sky"): out(grade(op("sky")).resize((1792, 560), L), "sky", 74)
if has("range"): out(grade(op("range")), "range", 78, True)
if has("valley"): out(grade(op("valley")).resize((768, 768), L), "valley", 70)
if has("paving"): out(grade(op("paving"), 1.14, 1.1).resize((384, 768), L), "paving", 78)
if has("gate"): out(grade(op("gate"), 1.45, 1.1, (1.08, 1, .9)).resize((804, 588), L), "gate", 80, True)
if has("grille"): out(grade(op("grille")).resize((528, 432), L), "grille", 78, True)
if all(has(f"isle{i}-{e}") for i in range(4) for e in (0, 1)):
    I = Image.new("RGBA", (1024, 600))
    for i in range(4):
        for e in (0, 1): I.paste(soft(grade(op(f"isle{i}-{e}"), 1.25)).resize((256, 300), L), (i * 256, e * 300))
    out(I, "isles", 80, True)
K = Image.new("RGBA", (1024, 476)); put = lambda im, x, y, w, h: K.paste(im.resize((w, h), L), (x, y))
for i, n in enumerate(("slab", "weak0", "weak1", "plat")):
    if has(n): put(grade(op(n), 1, 1.24, (.86, .62, .48) if n[0] == "w" else (1, 1, 1)), i * 202, 0, 200, 200)
if has("ball"): put(grade(op("ball")), 808, 0, 216, 216)
if has("lawn"): put(grade(op("lawn")), 0, 218, 256, 256)
for i, n in enumerate(("pine0", "pine1", "oak0", "oak1")):
    if has(n): put(trees(op(n)), 258 + i * 142, 218, 140, 140)
if has("bush0"): put(trees(op("bush0")), 826, 218, 100, 100)
if has("bush1"): put(trees(op("bush1")), 926, 218, 98, 98)
if has("tuft0"): put(trees(op("tuft0")), 826, 320, 96, 96)
if has("kerb"): put(grade(op("kerb")).transpose(Image.ROTATE_270), 258, 360, 420, 40)
if has("isle1-0"):                                                                       # the broken face of a road's open end: an island's own rock, cut ragged, turf at its lip
    im = grade(op("isle1-0"), 1.35); w, h = im.size; f = im.crop((int(w * .3), int(h * .35), int(w * .7), int(h * .50))).resize((512, 72), L); a = np.asarray(f).copy(); x = np.arange(512); r = np.random.default_rng(5)
    e = np.interp(x, np.linspace(0, 511, 15), r.uniform(.62, .98, 15)) * np.clip(np.minimum(x, 511 - x) / 60 + .30, 0, 1); y = np.arange(72)[:, None] / 72; a[..., 3] = np.clip((e - y) * 30, 0, 1) * 255
    t = np.clip((.10 + .05 * np.interp(x, np.linspace(0, 511, 40), r.uniform(0, 1, 40)) - y) * 30, 0, 1)[..., None]; a[..., :3] = a[..., :3] * (1 - t) + np.array([92, 142, 44]) * t; put(Image.fromarray(a, "RGBA"), 258, 402, 512, 72)
out(K, "kit", 82, True)
print({f: os.path.getsize(f"{O}/{f}") for f in sorted(os.listdir(O))}, sum(os.path.getsize(f"{O}/{f}") for f in os.listdir(O)))
