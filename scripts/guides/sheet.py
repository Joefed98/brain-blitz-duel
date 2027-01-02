"""One film of a guide (shots.ts) as a sheet: a row a step, its moments across; --joins' second sheet has each change."""
import json
import sys

from PIL import Image, ImageDraw, ImageFont

meta = json.load(open(sys.argv[1]))
frames = meta["frames"]
changes = meta["changes"]
w, h = meta["size"]
SCALE = 0.62
fw, fh = round(w * SCALE), round(h * SCALE)
font = ImageFont.load_default(size=15)


def at(t):
    """The picture on screen at t: the last one drawn by then."""
    shown = [f for f in frames if f["t"] <= t] or frames[:1]
    return Image.open(shown[-1]["file"]).convert("RGB").resize((fw, fh), Image.LANCZOS)


def sheet(rows, path, columns):
    """rows: (name, [(t, label)])"""
    top = 34
    img = Image.new("RGB", (columns * (fw + 8) + 8, top + len(rows) * (fh + 28)), (24, 28, 40))
    d = ImageDraw.Draw(img)
    d.text((8, 9), f"{meta['name']}  {w}x{h}{'  Reduce Motion' if meta['calm'] else ''}", fill=(238, 242, 255), font=font)
    for r, (name, times) in enumerate(rows):
        y = top + r * (fh + 28)
        d.text((8, y), name, fill=(181, 198, 221), font=font)
        for c, (t, label) in enumerate(times):
            x = 8 + c * (fw + 8)
            img.paste(at(t), (x, y + 20))
            tw = d.textlength(label, font=font)
            d.text((x + fw - tw - 2, y), label, fill=(143, 155, 191), font=font)
    img.save(path, quality=88)


ends = [c["t"] for c in changes[1:]] + [meta["ended"]]
n = meta["columns"]
rows = []
for c, end in zip(changes, ends):
    span = end - c["t"]
    marks = [180] + [span * (i + 1) / n for i in range(n - 1)] if not meta["calm"] else [span * 0.7]
    marks[-1] = min(marks[-1], span - 60) if len(marks) > 1 else marks[0]
    rows.append((f"{c['step'] + 1}. {c['title']}  ({span / 1000:.1f} s)", [(c["t"] + m, f"{m / 1000:.1f}") for m in marks]))
if meta["calm"]:
    sheet([(meta["name"], [t for _, ts in rows for t in ts])], meta["out"] + ".jpg", len(rows))
else:
    sheet(rows, meta["out"] + ".jpg", n)
if meta["joins"]:
    rows = [(f"into {c['step'] + 1}. {c['title']}", [(c["t"] + m, f"{m}") for m in range(-90, 811, 100)]) for c in changes[1:]]
    SCALE = 0.42
    fw, fh = round(w * SCALE), round(h * SCALE)
    sheet(rows, meta["out"] + "-joins.jpg", 10)
