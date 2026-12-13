"""Round 2's side-by-side pictures: today's game beside the upgrade, at each phone size.

    python3 docs/mockups/sports-gallery/src/compare.py
Reads screenshots/sports-gallery/<game>-0-today-<size>.png (today, captured from main at 1x) and
round-2/<game>-upgrade-<size>.png (2x), writes round-2/<game>-compare-<size>.png.
"""
import os
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
SHOTS = os.path.abspath(os.path.join(HERE, "../../../../screenshots/sports-gallery"))
FONT = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 28)
GAMES = {"apex": "Apex", "curl": "Curl Champ", "golf": "Crazy Golf", "cue": "Cue Ball"}

for key, name in GAMES.items():
    for size in ("375x667", "390x844"):
        w, h = (int(v) * 2 for v in size.split("x"))
        today = Image.open(os.path.join(SHOTS, f"{key}-0-today-{size}.png")).convert("RGB").resize((w, h), Image.LANCZOS)
        up = Image.open(os.path.join(SHOTS, "round-2", f"{key}-upgrade-{size}.png")).convert("RGB").resize((w, h), Image.LANCZOS)
        gap, band = 24, 64
        out = Image.new("RGB", (w * 2 + gap, h + band), (7, 7, 9))
        out.paste(today, (0, band))
        out.paste(up, (w + gap, band))
        d = ImageDraw.Draw(out)
        d.text((8, 16), f"{name.upper()} · TODAY", font=FONT, fill=(189, 189, 204))
        d.text((w + gap + 8, 16), f"{name.upper()} · ROUND 2", font=FONT, fill=(242, 199, 92))
        out.save(os.path.join(SHOTS, "round-2", f"{key}-compare-{size}.png"), optimize=True)
        print(key, size)
