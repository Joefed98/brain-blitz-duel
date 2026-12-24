"""Packs strips, thumbnails and their times: python3 assets.py <strips dir>"""
import json, glob, os, re, sys
from PIL import Image
from content import MOMENTS
S = sys.argv[1]; here = os.path.dirname(os.path.abspath(__file__)); A = here + "/../assets/strips"; os.makedirs(A, exist_ok=True)
info = {"names": dict(re.findall(r'id: "([a-z]+-[A-Z])", name: "([^"]+)"', "".join(open(f).read() for f in glob.glob(here + "/s-*.tsx"))))}
PICK = {"start": 3, "prepare": 3, "title": 2, "final": 4, "hand": 2, "lead": 4, "seal": 2, "found": 3, "rank": 4}
for f in glob.glob(S + "/*.json"): info[os.path.basename(f)[:-5]] = json.load(open(f))
for f in glob.glob(S + "/*.png"): Image.open(f).convert("RGB").save(f"{A}/{os.path.basename(f)[:-4]}.webp", quality=86, method=5)
for m in MOMENTS:
    i = f'{m["id"]}-{m["rec"]}'; im = Image.open(f"{S}/{i}-390x844.png").convert("RGB"); n = len(info[i]["keys"]); w = im.width / n; k = PICK[m["id"]]
    im.crop((round(k * w), 0, round((k + 1) * w) - 6, im.height)).save(f'{A}/{m["id"]}-thumb.webp', quality=86)
json.dump(info, open(A + "/info.json", "w")); print(len(info) - 1, info["names"])
