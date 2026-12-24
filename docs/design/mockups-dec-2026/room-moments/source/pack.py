"""Packs the join stills (first and last frames of today's screens) and the Captain's renders as WebP: python3 pack.py <stills dir> <captain dir> <source dir>"""
import json, os, sys, glob
from PIL import Image
st, cap, src = sys.argv[1:]
keep = ["lobby-last", "r1-title-last", "r1-intro-first", "r1-end-last", "r1-reveal-first", *[f"r{r}-{x}" for r in range(2, 7) for x in ("end-last", "reveal-first")], "r3-result-last", "r3-standings-first", "r2-standings-last", "r3-standings-last", "r6-scores-in-first", "winner-first"]
rects = {}
for d in sorted(os.listdir(st)):
    os.makedirs(f"{src}/stills/{d}", exist_ok=True)
    for k in keep:
        p = f"{st}/{d}/{k}.png"
        if not os.path.exists(p): continue
        Image.open(p).convert("RGB").save(f"{src}/stills/{d}/{k}.webp", quality=84, method=5)
        rects[f"{d}/{k}"] = json.load(open(p[:-4] + ".json"))
json.dump(rects, open(f"{src}/stills/rects.json", "w"), separators=(",", ":"))
os.makedirs(f"{src}/captain", exist_ok=True)
for p in glob.glob(f"{cap}/*.png"):
    n = os.path.basename(p)[:-4]
    Image.open(p).resize((800, 800), Image.LANCZOS).save(f"{src}/captain/{n}.webp", quality=82, method=5)
