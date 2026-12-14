"""Composes three-tilt-shots.ts's pictures (a pair, the contact sheet, the frame strip). Reads a JSON spec on stdin."""
import json
import sys

from PIL import Image, ImageDraw, ImageFont

BG = (7, 7, 9)
INK = (243, 241, 236)


def font(size):
    for path in ("public/fonts/Archivo-SemiBold.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"):
        try:
            return ImageFont.truetype(path, size)
        except OSError:
            continue
    return ImageFont.load_default()


def labelled(img, text, size=28):
    pad = size + 20
    out = Image.new("RGB", (img.width, img.height + pad), BG)
    out.paste(img, (0, pad))
    ImageDraw.Draw(out).text((12, 8), text, fill=INK, font=font(size))
    return out


def row(images, gap=24):
    w = sum(i.width for i in images) + gap * (len(images) - 1)
    h = max(i.height for i in images)
    out = Image.new("RGB", (w, h), BG)
    x = 0
    for i in images:
        out.paste(i, (x, 0))
        x += i.width + gap
    return out


def column(images, gap=24):
    w = max(i.width for i in images)
    h = sum(i.height for i in images) + gap * (len(images) - 1)
    out = Image.new("RGB", (w, h), BG)
    y = 0
    for i in images:
        out.paste(i, (0, y))
        y += i.height + gap
    return out


spec = json.load(sys.stdin)
kind = spec["kind"]
if kind == "pair":
    a, b = Image.open(spec["left"]).convert("RGB"), Image.open(spec["right"]).convert("RGB")
    out = row([labelled(a, spec["labels"][0]), labelled(b, spec["labels"][1])])
elif kind == "sheet":
    rows = []
    for r in spec["rows"]:
        a, b = Image.open(r["left"]).convert("RGB"), Image.open(r["right"]).convert("RGB")
        rows.append(row([labelled(a, f"2D · {r['label']}"), labelled(b, f"3D full · {r['label']}")]))
    # Same height for both rows' pictures: scale each row to the tallest's height.
    h = max(r.height for r in rows)
    rows = [r.resize((round(r.width * h / r.height), h)) for r in rows]
    body = row(rows, gap=48)
    out = labelled(body, spec["title"], size=34)
elif kind == "closeup":
    # Each crop of the full device-pixel frames, enlarged 3x: 2D beside 3D, a pit row then a key row.
    rows = []
    for r in spec["rows"]:
        cells = []
        for path, box, text in ((spec["two"], r["two"], f"2D · {r['label']}"), (spec["three"], r["three"], f"3D full · {r['label']}")):
            c = Image.open(path).convert("RGB").crop(tuple(box))
            cells.append(labelled(c.resize((c.width * 3, c.height * 3), Image.LANCZOS), text, 24))
        rows.append(row(cells))
    out = labelled(column(rows, gap=32), spec["title"], size=28)
else:
    top = [Image.open(p).convert("RGB") for p in spec["top"]]
    bottom = [Image.open(p).convert("RGB") for p in spec["bottom"]]
    scale = 0.5
    top = [labelled(i.resize((round(i.width * scale), round(i.height * scale))), f"3D · tick {t}", 20) for i, t in zip(top, spec["ticks"])]
    bottom = [labelled(i.resize((round(i.width * scale), round(i.height * scale))), f"2D · tick {t}", 20) for i, t in zip(bottom, spec["ticks"])]
    out = labelled(column([row(top, 12), row(bottom, 12)], gap=24), "Tilt frame strip: a turn, the marble rolling, the drop into the pit (3D full tier over 2D)", 26)
out.save(spec["out"], quality=88, optimize=True)
