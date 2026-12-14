"""Night Shift gallery (mockups only): converts the frames in shots/ to webp and draws the contact sheet,
shots/nightshift-contact-sheet.webp: each moment's TODAY beside the new frame at 390 x 844 and 375 x 667, then the
finishes (today's finish, the win's or the loss's four moments, today's reveal). python3 tools/sheet.py"""
import os
from PIL import Image, ImageDraw, ImageFont
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.dirname(here)
shots = os.path.join(root, "shots"); today = os.path.join(root, "assets", "today")
B = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 22)
for f in os.listdir(shots):
    if f.endswith(".png"):
        p = os.path.join(shots, f)
        if f == "page.png" or f.startswith("today-"): os.remove(p); continue
        Image.open(p).convert("RGB").save(p[:-4] + ".webp", "WEBP", quality=84); os.remove(p)
def img(path, w, h): return Image.open(path).convert("RGB").resize((w, h), Image.LANCZOS)
MOM = [("start", "The start"), ("sneak", "Sneaking past a torch"), ("spotted", "Spotted"), ("battery", "Battery in hand"), ("floor3", "Floor 3"), ("floor3-mid", "Floor 3, mid-floor")]
S = [(390, 844), (375, 667)]
pad, lab, gap = 24, 34, 8
colw = 2 * 390 + gap
W = max(pad + len(MOM) * (colw + pad), pad + 6 * (390 + gap) + pad)
H = pad + 40 + sum(lab + h + pad for _, h in S) + 40 + 2 * sum(lab + h + pad for _, h in S) + pad
sheet = Image.new("RGB", (W, H), (6, 8, 14)); d = ImageDraw.Draw(sheet)
y = pad; d.text((pad, y), "NIGHT SHIFT · ROUND 2 · TODAY beside the new look (left: today, right: round 2)", fill=(242, 199, 92), font=B); y += 40
for w, h in S:
    for i, (k, name) in enumerate(MOM):
        x = pad + i * (colw + pad)
        d.text((x, y), f"{name}, {w}×{h}", fill=(200, 210, 230), font=B)
        sheet.paste(img(os.path.join(today, f"{k}-{w}x{h}.webp"), w, h), (x, y + lab))
        sheet.paste(img(os.path.join(shots, f"ns-{k}-{w}x{h}.webp"), w, h), (x + 390 + gap, y + lab))
    y += lab + h + pad
d.text((pad, y), "THE FINISH · today's finish, the new finish's 4 moments, today's reveal", fill=(242, 199, 92), font=B); y += 40
for mode, tname in (("win", "clear"), ("loss", "timeup")):
    for w, h in S:
        x = pad
        d.text((x, y), f"Today, {w}×{h}", fill=(200, 210, 230), font=B); sheet.paste(img(os.path.join(today, f"{tname}-{w}x{h}.webp"), w, h), (x, y + lab)); x += 390 + gap
        for k in range(1, 5):
            d.text((x, y), f"{mode.capitalize()} {k}/4", fill=(200, 210, 230), font=B)
            sheet.paste(img(os.path.join(shots, f"ns-{mode}-{k}-{w}x{h}.webp"), w, h), (x, y + lab)); x += 390 + gap
        d.text((x, y), "Today, the reveal", fill=(200, 210, 230), font=B); sheet.paste(img(os.path.join(today, f"reveal-{w}x{h}.webp"), w, h), (x, y + lab))
        y += lab + h + pad
sheet.save(os.path.join(shots, "nightshift-contact-sheet.webp"), "WEBP", quality=82)
print(sheet.size)
