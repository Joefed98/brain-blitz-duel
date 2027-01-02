"""Makes the page of sheets: python3 build.py <folder holding out390 and out375 from shots.ts> <out folder>."""
import base64, glob, io, json, os, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
src, out = sys.argv[1:3]
labels = json.load(open(f"{src}/out390/labels.json"))
html = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "index.html")).read().replace("/*LABELS*/{}", json.dumps({k: labels[k] for k in sorted(labels) if k[0] in "pck"}, ensure_ascii=False))
def one(a):
    z, f = a
    b = io.BytesIO(); Image.open(f).convert("RGB").save(b, "WEBP", quality=84, method=5)
    return f"{z}-{os.path.basename(f)[0]}", os.path.basename(f)[:-4], "data:image/webp;base64," + base64.b64encode(b.getvalue()).decode()
jobs = []
for z in (390, 375):
    jobs += [(z, f) for f in sorted(glob.glob(f"{src}/out{z}/[pck]-??.png"))]
with ThreadPoolExecutor(3) as p: made = list(p.map(one, jobs))
for name in sorted({m[0] for m in made}): json.dump({i: u for n, i, u in made if n == name}, open(f"{out}/{name}.json", "w"))
open(f"{out}/index.html", "w").write(html)
print(len(jobs), "pictures")
