"""Joins the Speed redesign's frames into one sheet per game: a row per scene, TODAY at 375x667 and 390x844 on the left,
AFTER at both sizes on the right (a scene only the redesign has shows AFTER alone).

    python3 -I scripts/shots/speed-redesign-sheet.py <today dir> <after dir> <out dir> [games...]
"""
import os
import sys
from PIL import Image, ImageDraw, ImageFont

today, after, out = sys.argv[1:4]
games = sys.argv[4:]
os.makedirs(out, exist_ok=True)
H = 520  # each frame drawn this tall
SIZES = ["375x667", "390x844"]


def font(px):
    for f in ["/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf"]:
        if os.path.exists(f):
            return ImageFont.truetype(f, px)
    return ImageFont.load_default()


def frames(d, tag):
    found = {}
    for name in os.listdir(d):
        if not name.endswith(f"-{tag}.png"):
            continue
        stem = name[: -len(f"-{tag}.png")]
        game, rest = stem.split("-", 1)
        scene, size = rest.rsplit("-", 1)
        found.setdefault(game, {}).setdefault(scene, {})[size] = os.path.join(d, name)
    return found


t, a = frames(today, "today"), frames(after, "after")
for game in games or sorted(a):
    scenes = list(dict.fromkeys(list(t.get(game, {})) + list(a.get(game, {}))))
    order = ["easy", "normal", "hard", "expert"]
    scenes.sort(key=lambda s: (order.index(s) if s in order else 10, s))
    cell = []
    for scene in scenes:
        row = []
        for src, tag in ((t, "TODAY"), (a, "AFTER")):
            for size in SIZES:
                p = src.get(game, {}).get(scene, {}).get(size)
                row.append((Image.open(p).convert("RGB") if p else None, f"{tag} {size}"))
        cell.append((scene, row))
    w_of = lambda im: int(im.width * H / im.height) if im else int(390 * H / 844)
    col_w = [max(w_of(r[i][0]) for _, r in cell) for i in range(4)] if cell else [0] * 4
    pad, label_h, title_h = 24, 34, 70
    width = pad + sum(c + pad for c in col_w)
    height = title_h + len(cell) * (H + label_h + pad) + pad
    sheet = Image.new("RGB", (width, height), (14, 14, 18))
    d = ImageDraw.Draw(sheet)
    d.text((pad, 18), f"{game}: today (left) beside the redesign (right)", fill=(245, 245, 247), font=font(30))
    y = title_h
    for scene, row in cell:
        x = pad
        for i, (im, tag) in enumerate(row):
            d.text((x, y), f"{scene} · {tag}", fill=(242, 199, 92) if tag.startswith("AFTER") else (189, 189, 204), font=font(18))
            if im:
                sheet.paste(im.resize((w_of(im), H)), (x, y + label_h))
            x += col_w[i] + pad
        y += H + label_h + pad
    path = os.path.join(out, f"sheet-{game}.png")
    sheet.save(path, optimize=True)
    print(path)
