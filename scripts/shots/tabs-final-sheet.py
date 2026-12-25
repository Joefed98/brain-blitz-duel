"""Puts the tab pages' frames (tabs-final-shots.ts) beside their Final mockups.

  python3 -I scripts/shots/tabs-final-sheet.py <frames dir> <mockup screens dir> <out dir> [tab ...] [--before=<dir>]

One sheet a tab: a row a size, each Today (with --before), Final mockup, then Built; first view, then the whole page.
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFont

args = [a for a in sys.argv[1:] if not a.startswith("--")]
before = next((a.split("=", 1)[1] for a in sys.argv if a.startswith("--before=")), None)
frames, mocks, out = args[:3]
tabs = args[3:] or ["home", "games", "compete", "shop", "you", "guest", "return", "invite"]
os.makedirs(out, exist_ok=True)
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
font = ImageFont.truetype(FONT, 26) if os.path.exists(FONT) else ImageFont.load_default()
INK, PAPER = (238, 242, 255), (44, 50, 66)


def load(path, w):
    if not os.path.exists(path):
        return None
    im = Image.open(path).convert("RGB")
    return im if im.width == w else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)


for tab in tabs:
    for kind in ("", "-full"):
        rows = []
        for size in (390, 375):
            w = size * 2
            cells = []
            if before:
                cells.append(("Today", load(f"{before}/{tab}-{size}{kind}.png", w)))
            cells.append(("Final mockup", load(f"{mocks}/{tab}-{size}{kind}.png", w)))
            cells.append(("Built", load(f"{frames}/{tab}-{size}{kind}.png", w)))
            cells = [(n, im) for n, im in cells if im]
            if cells:
                rows.append((size, cells))
        if not rows:
            continue
        gap, head = 40, 60
        width = max(sum(im.width + gap for _, im in c) for _, c in rows) + gap
        height = sum(max(im.height for _, im in c) + head + gap for _, c in rows) + gap
        sheet = Image.new("RGB", (width, height), PAPER)
        pen = ImageDraw.Draw(sheet)
        y = gap
        for size, cells in rows:
            x = gap
            for name, im in cells:
                pen.text((x, y), f"{tab}  {size}  {name}", fill=INK, font=font)
                sheet.paste(im, (x, y + head))
                x += im.width + gap
            y += max(im.height for _, im in cells) + head + gap
        path = f"{out}/{tab}{kind}.png"
        sheet.save(path, optimize=True)
        print(path, sheet.size)
