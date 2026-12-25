"""Puts the event feed's frames (event-feed-shots.ts) beside their signed mockups.

  python3 -I scripts/shots/event-feed-sheet.py <frames dir> <mockup pictures dir (1A-*.webp)> <out dir>

One sheet a frame: 390x844 then 375x667, the mockup on the left, the build on the right.
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFont

frames, mocks, out = sys.argv[1:4]
os.makedirs(out, exist_ok=True)
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
font = ImageFont.truetype(FONT, 26) if os.path.exists(FONT) else ImageFont.load_default()
PAIRS = {
    "home": "1A-1-home", "compete": "1A-2-compete", "page": "1A-4-page", "tap": "1A-4-tap", "solo-home": "1A-5-solo-home",
    "solo-compete": "1A-6-solo-compete", "long-compete": "1A-7-long", "solo-page": "1A-8-solo-page", "long-page": "1A-9-long-page",
}
for name, mock in PAIRS.items():
    cells = []
    for w, h in ((390, 844), (375, 667)):
        for label, path in (("Mockup", f"{mocks}/{mock}-{w}x{h}.webp"), ("Built", f"{frames}/{name}-{w}.png")):
            cells.append((f"{label} {w}x{h}", Image.open(path).convert("RGB")))
    sheet = Image.new("RGB", (sum(im.width + 24 for _, im in cells) + 24, max(im.height for _, im in cells) + 80), (44, 50, 66))
    pen, x = ImageDraw.Draw(sheet), 24
    for label, im in cells:
        pen.text((x, 20), label, font=font, fill=(238, 242, 255))
        sheet.paste(im, (x, 60))
        x += im.width + 24
    sheet.resize((sheet.width // 2, sheet.height // 2), Image.LANCZOS).save(f"{out}/{name}.webp", quality=88)
    print(f"{out}/{name}.webp")
