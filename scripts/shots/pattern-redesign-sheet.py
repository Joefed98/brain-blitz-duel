"""Contact sheets for the Pattern redesign (14 Dec 2026): one sheet per game, TODAY beside AFTER at 375x667 and
390x844, Easy and Expert, then the win and the loss on the board (today's default finish beside the game's own).
Frames from scripts/shots/puzzle-frame-shots.ts (TODAY drawn in a worktree at the base, AFTER on the branch).

    python3 -I scripts/shots/pattern-redesign-sheet.py <today dir> <after dir> <out dir> [game ...]
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFont

TODAY, AFTER, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
NAMES = {
    "unblock": "Gridlock",
    "blockparty": "Tessellate",
    "pipes": "Pipeline",
    "flow": "Chroma Lines",
    "iceslide": "Skid",
    "push": "Heave",
    "laser": "Lightbender",
    "gravity": "Topsy-Turvy",
}
GAMES = sys.argv[4:] or list(NAMES)
SCALE = 0.5  # frames are drawn at 2x
PAD = 16
LABEL = 30
BG = (7, 7, 10)
INK = (238, 242, 255)
DIM = (143, 155, 191)


def font(size):
    for path in (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    ):
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


F_TITLE, F_LABEL = font(26), font(15)


def frame(path):
    if not os.path.exists(path):
        return None
    im = Image.open(path).convert("RGB")
    return im.resize((int(im.width * SCALE), int(im.height * SCALE)), Image.LANCZOS)


def pair(name, size):
    """TODAY then AFTER for one frame name and size."""
    return [
        (f"{name} {size} {tag.upper()}", frame(f"{where}/{game}-{name.lower()}-{size}-{tag}.png"))
        for tag, where in (("today", TODAY), ("after", AFTER))
    ]


os.makedirs(OUT, exist_ok=True)
for game in GAMES:
    rows = []
    for size in ("375x667", "390x844"):
        rows.append(pair("Easy", size) + pair("Expert", size))
    rows.append(pair("Win", "375x667") + pair("Win", "390x844"))
    rows.append(pair("Loss", "390x844"))
    cw = max((im.width for r in rows for _, im in r if im), default=195)
    widths = [len(r) * (cw + PAD) + PAD for r in rows]
    heights = [max((im.height for _, im in r if im), default=40) + LABEL + PAD for r in rows]
    sheet = Image.new("RGB", (max(widths), 60 + sum(heights)), BG)
    d = ImageDraw.Draw(sheet)
    d.text((PAD, 16), f"Pattern: {NAMES.get(game, game)} (redesign, TODAY vs AFTER)", font=F_TITLE, fill=INK)
    y = 60
    for r, h in zip(rows, heights):
        x = PAD
        for label, im in r:
            d.text((x, y + 6), label, font=F_LABEL, fill=DIM)
            if im:
                sheet.paste(im, (x, y + LABEL))
            else:
                d.text((x, y + LABEL + 10), "(not drawn)", font=F_LABEL, fill=DIM)
            x += cw + PAD
        y += h
    sheet.save(f"{OUT}/{game}.png", optimize=True)
    print(f"{OUT}/{game}.png")
