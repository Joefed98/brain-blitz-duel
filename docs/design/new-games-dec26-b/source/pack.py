"""Shrink the finished phone screens into ../frames. python pack.py SHOTS"""
import sys, os
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
a = sys.argv[1]; b = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../frames"); os.makedirs(b, exist_ok=True)
def one(f): Image.open(os.path.join(a, f)).convert("RGB").save(os.path.join(b, f[:-4] + ".webp"), quality=84, method=5)
with ThreadPoolExecutor(3) as p: list(p.map(one, [f for f in os.listdir(a) if f.endswith(".png")]))
