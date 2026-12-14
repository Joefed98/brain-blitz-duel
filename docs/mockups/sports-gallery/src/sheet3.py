"""Round 3's picture sheets: per game, TODAY on the left and the round-3 frames beside it at 390x844, on dark,
then one shot at 375x667 (bottom-aligned, labelled).

    python3 docs/mockups/sports-gallery/src/sheet3.py
Reads screenshots/sports-gallery/<game>-0-today-390x844.png (today, from main) and round-3/<name>-<size>.png (2x,
drawn here at 1x), writes round-3/<game>-sheet.png.
"""
import os
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
SHOTS = os.path.abspath(os.path.join(HERE, "../../../../screenshots/sports-gallery"))
BIG = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 17)
SMALL = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 13)
GREY, GOLD, BG = (189, 189, 204), (242, 199, 92), (7, 7, 9)

SHEETS = {
    "apex": ("Apex", [("loss", "LOSS · RAIN LIGHT ON THE RUN-OFF")], "loss"),
    "cue": ("Cue Ball", [("upgrade", "AIM · 30° TILT, BALLS +15 %"), ("win", "WIN · THE LAST SHOT READS"), ("loss", "LOSS · BALLS LEFT DIM")], "upgrade"),
    "curl": ("Curl Champ", [("upgrade", "AIM · POWER BAR, IN / OUT / THROW"), ("slide", "THROW · CAPE HANGS AND FLOWS"), ("win", "WIN · HOUSE LIGHTS GOLD"), ("loss", "LOSS · RED HOLDS SHOT")], "upgrade"),
    "golf": (
        "Crazy Golf",
        [("hole-start", "HOLE START · THE PLAN, 2 S"), ("shrink", "SHRINKS INTO THE MAP BUTTON"), ("aim", "LOW VIEW AIMING"), ("map", "MAP OPENED MID-HOLE"), ("win", "WIN · IN, FLAG WAVES"), ("loss", "LOSS · STROKE LIMIT")],
        "aim",
    ),
}
W, H, GAP, BAND, PAD = 390, 844, 20, 56, 24

for key, (name, frames, small) in SHEETS.items():
    cols = [("TODAY", "TODAY · LIVE GAME", os.path.join(SHOTS, f"{key}-0-today-390x844.png"), (W, H), GREY)]
    for n, cap in frames:
        cols.append(("ROUND 3", cap, os.path.join(SHOTS, "round-3", f"{key}-{n}-390x844.png"), (W, H), GOLD))
    cols.append(("375×667", "ROUND 3 · 375×667", os.path.join(SHOTS, "round-3", f"{key}-{small}-375x667.png"), (375, 667), GOLD))
    total = PAD * 2 + sum(c[3][0] for c in cols) + GAP * (len(cols) - 1)
    out = Image.new("RGB", (total, H + BAND + PAD * 2 + 36), BG)
    d = ImageDraw.Draw(out)
    d.text((PAD, PAD - 4), f"{name.upper()} · ROUND 3", font=BIG, fill=GOLD)
    x = PAD
    for i, (head, cap, path, (w, h), col) in enumerate(cols):
        im = Image.open(path).convert("RGB").resize((w, h), Image.LANCZOS)
        y = PAD + 36 + BAND - 8 + (H - h)
        out.paste(im, (x, y))
        d.text((x, y - 44), head, font=BIG, fill=col)
        d.text((x, y - 22), cap, font=SMALL, fill=(245, 245, 247) if col == GOLD else GREY)
        if i == 0:
            # a thin divider after TODAY
            d.line([(x + w + GAP // 2, PAD + 36), (x + w + GAP // 2, out.height - PAD)], fill=(60, 60, 70), width=2)
        x += w + GAP
    out.save(os.path.join(SHOTS, "round-3", f"{key}-sheet.png"), optimize=True)
    print(key, out.size)
