"""Puts finished renders where the app serves them, as WebP: python publish.py <render dir>.

It takes every <kit>-{side,jamb,rail-t,rail-b}.png (kit.py's and families.py's output) and every w-<world>.png at 1920 x 1200
(places.py's, or grade.py's, renamed), and writes only those: nothing already served is removed.
"""
import glob, os, sys
from PIL import Image
src = sys.argv[1]; out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "public", "desk-frame")
for part in ("side", "jamb", "rail-t", "rail-b"):
    for f in glob.glob(f"{src}/*-{part}.png"):
        Image.open(f).convert("RGBA").save(f"{out}/kit/{os.path.basename(f)[:-4]}.webp", quality=86, method=6)
for f in glob.glob(f"{src}/w-*.png"):
    if Image.open(f).size == (1920, 1200): Image.open(f).convert("RGB").save(f"{out}/worlds/{os.path.basename(f)[2:-4]}.webp", quality=80, method=6)
