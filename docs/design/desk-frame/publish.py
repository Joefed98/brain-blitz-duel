"""Puts finished renders where the app serves them, as WebP: python publish.py <render dir> (kit.py's and worlds.py's output)."""
import glob, os, sys
from PIL import Image
src = sys.argv[1]; out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "public", "desk-frame")
for n in ("study", "cabinet", "club"):
    for part in ("side", "jamb", "rail-t", "rail-b"):
        f = f"{src}/{n}-{part}.png"
        if os.path.exists(f): Image.open(f).convert("RGBA").save(f"{out}/kit/{n}-{part}.webp", quality=86, method=6)
    f = f"{src}/w-{n}.png"
    if os.path.exists(f) and Image.open(f).size == (1920, 1200): Image.open(f).convert("RGB").save(f"{out}/worlds/{n}.webp", quality=80, method=6)
