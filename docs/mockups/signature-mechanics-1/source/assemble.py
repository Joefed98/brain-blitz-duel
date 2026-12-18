"""Turns a clip's PNG frames into an animated WebP (15 fps, loops). python3 assemble.py <frames dir> <out.webp>"""
import sys, glob
from PIL import Image
frames = [Image.open(p).convert("RGB") for p in sorted(glob.glob(sys.argv[1] + "/f*.png"))]
frames[0].save(sys.argv[2], save_all=True, append_images=frames[1:], duration=int(1000 / 15), loop=0, quality=72, method=4)
print(sys.argv[2], len(frames), "frames")
