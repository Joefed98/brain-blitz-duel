"""Packs Roofbound's pieces (bake.mjs's pictures) into the play screen's sheets. python pack.py <raw dir> <dest>"""
import os, sys
import numpy as np
from PIL import Image
RAW, O = sys.argv[1:3]; L = Image.LANCZOS; os.makedirs(O, exist_ok=True)
op = lambda n: Image.open(f"{RAW}/{n}.png").convert("RGB")
def cut(n):                                                                    # a cut-out: its colour, its own edge
    a = np.asarray(op(n)).astype(np.float32); m = np.asarray(Image.open(f"{RAW}/{n}-a.png").convert("L")).astype(np.float32)
    return Image.fromarray(np.dstack([a, m]).astype(np.uint8), "RGBA")
def small(im, w, h):                                                           # shrunk with its colour weighed by its cover, so no dark rim
    a = np.asarray(im).astype(np.float32); k = a[..., 3:] / 255; p = np.dstack([a[..., :3] * k, a[..., 3:]])
    c = [np.asarray(Image.fromarray(p[..., i]).resize((w, h), L)) for i in range(4)]; al = np.clip(c[3], 0, 255); q = np.maximum(al / 255, 1e-3)
    return Image.fromarray(np.dstack([np.clip(v / q, 0, 255) for v in c[:3]] + [al]).astype(np.uint8), "RGBA")
def calm(im, top=96, k=.35):                                                   # the wet glints on the stone, held down so they don't repeat along the cave
    a = np.asarray(im).astype(np.float32); y = a.mean(2, keepdims=True); return Image.fromarray(np.clip(a * np.where(y > top, (top + (y - top) * k) / np.maximum(y, 1), 1), 0, 255).astype(np.uint8))
def warm(im, k):                                                               # his lamps' warm light on the near stone
    return Image.fromarray(np.clip(np.asarray(im).astype(np.float32) * np.array([k * 1.1, k * .92, k * .74]), 0, 255).astype(np.uint8))
def hot(im): return Image.fromarray(((1 - (1 - np.asarray(im).astype(np.float32) / 255) ** np.array([1.5, 1.45, 1.6])) * 255).astype(np.uint8))   # the melt as bright as the signed picture's
def suit(im):                                                                  # his black suit under the cold light: the warm cast off it, the cape left alone
    a = np.asarray(im).astype(np.float32); c = a[..., :3]; m = c.max(2, keepdims=True); y = c.mean(2, keepdims=True); k = np.clip((150 - m) / 50, 0, 1)
    return Image.fromarray(np.dstack([np.clip(c * (1 - k) + (y * np.array([1.1, 1.18, 1.45]) + np.array([4, 6, 11])) * k, 0, 255), a[..., 3:]]).astype(np.uint8), "RGBA")
def out(im, n, q, alpha=False): im.save(f"{O}/{n}.webp", quality=q, method=6, **({"alpha_quality": 85} if alpha else {}))
R = Image.new("RGB", (768 * 3, 1100))                                         # the rock near him: floor, wall, roof, 22 units of each
for i in range(3): R.paste(warm(calm(op(f"face{i}"), (96, 96, 60)[i]), (1.3, 1.12, 1)[i]).resize((768, 1100), L), (i * 768, 0))
out(R, "rock", 72)
F = Image.new("RGB", (448 * 2, 640))                                          # and far off, where the cold crystals light the wall and the roof
for i in (1, 2): F.paste(op(f"face{i}far").resize((448, 640), L), ((i - 1) * 448, 0))
out(F, "rockfar", 70)
P = Image.new("RGB", (416 * 4 + 256, 880))                                    # crystal, rough, crumbling, gold; the open melt
for i in range(4): P.paste(op(f"pad{i + 1}").resize((416, 880), L), (i * 416, 0))
P.paste(hot(op("lava")).resize((256, 256), L), (416 * 4, 0)); out(P, "pads", 74)
K = Image.new("RGBA", (900, 257 * 6 + 80 + 260))                             # six rows of spikes, the black lip at their feet, three crystals
for i in range(6): K.paste(small(cut(f"row{i}"), 900, 257), (0, i * 257))
K.paste(small(cut("sill"), 900, 80), (0, 1542))
for i, n in enumerate((5, 6, 7)): K.paste(small(cut(f"cluster{n}"), 260, 260), (i * 270, 1622))
out(K, "kit", 80, True)
if os.path.exists(f"{RAW}/him-SPENT-a.png"):
    N = ["ROOFKEY"] + [f"ROOF{i}" for i in range(8)] + ["PUSH", "TUCK", "LANDED", "READY", "TUMBLE", "SKID", "SPENT"]
    M = Image.new("RGBA", (400 * 4, 400 * 4))
    for i, n in enumerate(N): M.paste(suit(small(cut(f"him-{n}"), 400, 400)), (i % 4 * 400, i // 4 * 400))
    out(M, "captain", 82, True)
out(op("day").resize((640, 640), L), "day", 74); out(op("door").resize((512, 512), L), "door", 70)
print({f: os.path.getsize(f"{O}/{f}") for f in sorted(os.listdir(O))}, sum(os.path.getsize(f"{O}/{f}") for f in os.listdir(O)))
