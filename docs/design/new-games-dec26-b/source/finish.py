"""Grade every rendered scene for the screens. python finish.py FULL ART"""
import sys, os, shutil
from concurrent.futures import ProcessPoolExecutor
from grade import grade
a, b = sys.argv[1:3]; os.makedirs(b, exist_ok=True)
def one(f):
    i, o = os.path.join(a, f), os.path.join(b, f[:-4] + ".webp")
    if f.startswith("box-"): shutil.copy(i, os.path.join(b, f)); return
    if not os.path.exists(o) or os.path.getmtime(o) < os.path.getmtime(i): grade(i, o, {"flip": .9, "bombs": .8, "surf": .55, "match": .7, "words": .9}[f.split("-")[0]], q=93)
if __name__ == "__main__":
    with ProcessPoolExecutor(3) as p: list(p.map(one, [f for f in os.listdir(a) if f.endswith(".png")]))
