"""Word Thief gallery (mockups only): converts the frames in shots/ to webp and draws the contact sheet,
shots/wordthief-contact-sheet.webp: each moment's TODAY beside the new frame at 390 × 844 and 375 × 667, then the
finish (today's reveal, then the win's and the loss's four moments). python3 tools/sheet.py"""
import os
from PIL import Image, ImageDraw, ImageFont
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.dirname(here)
shots = os.path.join(root, "shots"); today = os.path.join(root, "assets", "today")
B = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 22)
for f in os.listdir(shots):
    if f.endswith(".png") and f != "page.png":
        p = os.path.join(shots, f); Image.open(p).convert("RGB").save(p[:-4] + ".webp", "WEBP", quality=84); os.remove(p)
def img(path, w, h): return Image.open(path).convert("RGB").resize((w, h), Image.LANCZOS)
MOM = [("early", "stage-early", "First letters"), ("banked", "stage-banked", "A word banked"), ("grow", "stage-grow", "Growing"), ("grown", "stage-grown", "Grown"), ("refused", "stage-refused", "Refused"), ("mid", "stage-mid", "Mid-round"), ("late", "stage-late", "Goal reached")]
S = [(390, 844), (375, 667)]
pad, lab, gap = 24, 34, 8
colw = 2 * 390 + gap
W = pad + len(MOM) * (colw + pad)
fin_cols = 9
W = max(W, pad + fin_cols * (390 + gap) + pad)
H = pad + 40 + sum(lab + h + pad for _, h in S) + 40 + sum(lab + h + pad for _, h in S) + pad
sheet = Image.new("RGB", (W, H), (6, 8, 14)); d = ImageDraw.Draw(sheet)
y = pad; d.text((pad, y), "WORD THIEF · TODAY beside the new look (left: today, right: new)", fill=(242, 199, 92), font=B); y += 40
for w, h in S:
    for i, (k, t, name) in enumerate(MOM):
        x = pad + i * (colw + pad)
        d.text((x, y), f"{name}, {w}×{h}", fill=(200, 210, 230), font=B)
        sheet.paste(img(os.path.join(today, f"{t}-{w}x{h}.webp"), w, h), (x, y + lab))
        sheet.paste(img(os.path.join(shots, f"wordthief-{k}-{w}x{h}.webp"), w, h), (x + 390 + gap, y + lab))
    y += lab + h + pad
d.text((pad, y), "THE FINISH · today's reveal, then the win's 4 moments and the loss's 4 moments", fill=(242, 199, 92), font=B); y += 40
for w, h in S:
    x = pad
    d.text((x, y), f"Today, {w}×{h}", fill=(200, 210, 230), font=B); sheet.paste(img(os.path.join(today, f"reveal-{w}x{h}.webp"), w, h), (x, y + lab)); x += 390 + gap
    for mode in ("win", "loss"):
        for k in range(1, 5):
            d.text((x, y), f"{mode.capitalize()} {k}/4", fill=(200, 210, 230), font=B)
            sheet.paste(img(os.path.join(shots, f"wordthief-{mode}-{k}-{w}x{h}.webp"), w, h), (x, y + lab)); x += 390 + gap
    y += lab + h + pad
sheet.save(os.path.join(shots, "wordthief-contact-sheet.webp"), "WEBP", quality=82)
print(sheet.size)
