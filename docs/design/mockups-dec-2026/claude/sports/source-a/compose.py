"""compose.py <out folder>: the app's header above each finished play area, as <id>/<w>x<h>-<frame>.jpg."""

import glob, os, re, sys
from PIL import Image

W = os.environ["WORK"]
ID = dict(
    ringer="alleyroll",
    puck="puckrush",
    swish="bintoss",
    flight="bullseye",
    curl="curling",
    freekick="freekick",
)
SHARED = dict(
    recap="mid",
    sweep="mid",
    aim="mid",
    near="mid",
    middle="mid",
    far="mid",
    m1="mid",
    m2="mid",
    m3="mid",
    m4="in",
)  # frames that show the mid-play score; "in" is the score once the throw or kick has landed
SHARED_IN = {("curling", "m4"): "mid"}
for path in sorted(glob.glob(f"{W}/out/*.png")):
    m = re.fullmatch(r"(\w+)-(390|375)-(\w+)\.png", os.path.basename(path))
    if not m or m[1] not in ID:
        continue
    game, w, frame = ID[m[1]], int(m[2]), m[3]
    h = 844 if w == 390 else 667
    play = Image.open(path).convert("RGB")
    head = Image.open(
        f"{W}/headers/{game}-{w}-{SHARED_IN.get((game, frame), SHARED.get(frame, frame))}.png"
    ).convert("RGB")
    if play.size != (w * 2, (h - 52) * 2):
        continue  # a test frame, not a finished one
    im = Image.new("RGB", (w * 2, h * 2))
    im.paste(head, (0, 0))
    im.paste(play, (0, 104))
    os.makedirs(f"{sys.argv[1]}/{game}", exist_ok=True)
    im.save(f"{sys.argv[1]}/{game}/{w}x{h}-{frame}.jpg", quality=88, subsampling=0)
