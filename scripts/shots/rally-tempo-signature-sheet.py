"""Draws the two signature mechanics for Joe's next gallery (docs/design/retro-signatures/README.md; drawn only, no code
in the game): Rally's set-up shots and Tempo's rhythm variations, each three 390 x 844 frames drawn over a real frame of
the build (a mid-run 3D frame at 2x), joined into one sheet.

    python3 -I scripts/shots/rally-tempo-signature-sheet.py <rally frame.png> <tempo frame.png> <out dir>

A tool, not a check.
"""
import os
import sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

rally_src, tempo_src, out = sys.argv[1:4]
os.makedirs(out, exist_ok=True)
GOLD = (255, 212, 90)
CYAN = (54, 226, 245)
PINK = (226, 59, 208)
WHITE = (244, 255, 248)


def font(px, mono=True):
    names = ["DejaVuSansMono-Bold.ttf", "DejaVuSans-Bold.ttf"] if mono else ["DejaVuSans-Bold.ttf"]
    for n in names:
        for d in ["/usr/share/fonts/truetype/dejavu/", "/usr/share/fonts/dejavu/"]:
            if os.path.exists(d + n):
                return ImageFont.truetype(d + n, px)
    return ImageFont.load_default()


def glow(base, draw_fn, blur=14):
    """Draws a shape on a layer, blurs a copy under it (the neon glow) and lays both over the frame."""
    layer = Image.new("RGBA", base.size, (0, 0, 0, 0))
    draw_fn(ImageDraw.Draw(layer))
    halo = layer.filter(ImageFilter.GaussianBlur(blur))
    base.alpha_composite(halo)
    base.alpha_composite(layer)


def text(d, xy, s, px, fill, anchor="mm", stroke=4):
    d.text(xy, s, font=font(px), fill=fill, anchor=anchor, stroke_width=stroke, stroke_fill=(8, 6, 20))


def chip(d, x, y, label, value, ink):
    f = font(26)
    w = d.textlength(f"{label} {value}", font=f) + 30
    d.rounded_rectangle([x, y, x + w, y + 50], radius=14, fill=(4, 7, 23), outline=(161, 208, 255, 90), width=2)
    d.text((x + 15, y + 25), label, font=f, fill=(218, 227, 247), anchor="lm")
    d.text((x + 15 + d.textlength(label + " ", font=f), y + 25), str(value), font=f, fill=ink, anchor="lm")
    return w


def caption(im, s):
    d = ImageDraw.Draw(im)
    d.rectangle([0, im.height - 120, im.width, im.height], fill=(10, 8, 22, 235))
    d.text((im.width // 2, im.height - 60), s, font=font(30, False), fill=(240, 240, 245), anchor="mm")


# ---------------- Rally: set-up shots ----------------
base = Image.open(rally_src).convert("RGBA")
W, H = base.size  # 780 x 1688 (390 x 844 at 2x)
SET = (330, 238, 450, 300)  # the set-up pad on the far wall's face
PADDLE = (600, 1540)
CORNER = (52, 312, 192, 588)  # the far-left corner pad
TARGET = (122, 470)


def set_pad(d, lit=False):
    d.rectangle(SET, fill=(255, 255, 255) if lit else CYAN, outline=WHITE, width=3)
    text(d, ((SET[0] + SET[2]) // 2, (SET[1] + SET[3]) // 2), "SET", 26, (6, 30, 40) if not lit else (6, 30, 40), stroke=0)


r1 = base.copy()
glow(r1, lambda d: set_pad(d))
d = ImageDraw.Draw(r1)
for i in range(14):
    t = i / 13
    x = PADDLE[0] + (390 - PADDLE[0]) * t
    y = PADDLE[1] + (300 - PADDLE[1]) * t
    d.ellipse([x - 5, y - 5, x + 5, y + 5], fill=(255, 138, 30, int(90 + 120 * t)))
glow(r1, lambda dd: dd.ellipse([378, 330, 414, 366], fill=(255, 138, 30)))
text(d, (390, 700), "HIT THE SET PAD", 30, CYAN)
text(d, (390, 746), "to light an angle for the next return", 22, (200, 236, 255), stroke=3)
caption(r1, "1  The set-up: a return to the cyan SET pad")

r2 = base.copy()
glow(r2, lambda d: set_pad(d, True), blur=20)


def wedge(d):
    d.polygon([(PADDLE[0] - 40, PADDLE[1]), (PADDLE[0] + 40, PADDLE[1]), (CORNER[2], CORNER[3]), (CORNER[0], CORNER[1] + 40)], fill=(255, 212, 90, 70))
    d.line([(PADDLE[0], PADDLE[1]), TARGET], fill=GOLD + (230,), width=5)
    d.ellipse([TARGET[0] - 46, TARGET[1] - 46, TARGET[0] + 46, TARGET[1] + 46], outline=GOLD, width=8)
    d.ellipse([TARGET[0] - 22, TARGET[1] - 22, TARGET[0] + 22, TARGET[1] + 22], fill=GOLD)
    d.arc([TARGET[0] - 64, TARGET[1] - 64, TARGET[0] + 64, TARGET[1] + 64], -90, 150, fill=WHITE, width=5)


glow(r2, wedge, blur=16)
d = ImageDraw.Draw(r2)
text(d, (330, 700), "ANGLE LIT", 40, GOLD)
text(d, (330, 752), "put the next return in the gold wedge", 22, (255, 240, 200), stroke=3)
caption(r2, "2  The angle lit for the next return")

r3 = base.copy()


def payoff(d):
    for i in range(16):
        import math

        a = i / 16 * 2 * math.pi
        d.line([(TARGET[0] + math.cos(a) * 50, TARGET[1] + math.sin(a) * 50), (TARGET[0] + math.cos(a) * 110, TARGET[1] + math.sin(a) * 110)], fill=GOLD, width=5)
    d.ellipse([TARGET[0] - 46, TARGET[1] - 46, TARGET[0] + 46, TARGET[1] + 46], outline=GOLD, width=8)
    d.ellipse([TARGET[0] - 24, TARGET[1] - 24, TARGET[0] + 24, TARGET[1] + 24], fill=(255, 138, 30))
    d.rectangle(CORNER, outline=WHITE, width=5)


glow(r3, payoff, blur=18)
d = ImageDraw.Draw(r3)
text(d, (300, 660), "SET-UP +8", 46, GOLD)
text(d, (300, 716), "corner 3 + set-up shot", 22, (255, 240, 200), stroke=3)
d.rectangle([0, 106, W, 176], fill=(8, 12, 26))
x = 20
x += chip(d, x, 116, "POINTS", 61, CYAN) + 10
chip(d, x, 116, "SET-UPS", "3/6", GOLD)
chip(d, W - 200, 116, "STREAK", 9, GOLD)
caption(r3, "3  Landed in the lit angle: a set-up shot")

# ---------------- Tempo: rhythm variations ----------------
tb = Image.open(tempo_src).convert("RGBA")
TW, TH = tb.size
LANE = TW / 5
HIT = 1446  # the hit line (2x px), from the 390 x 844 frame


def bracket(d, y, label):
    d.rectangle([12, y - 4, TW - 12, y + 4], fill=GOLD)
    d.rectangle([12, y - 30, 20, y + 30], fill=GOLD)
    d.rectangle([TW - 20, y - 30, TW - 12, y + 30], fill=GOLD)
    text(d, (TW // 2, y - 44), label, 28, GOLD)


def head(d, lane, y, gold):
    cx = int(LANE * lane + LANE / 2)
    col = GOLD if gold else WHITE
    d.rounded_rectangle([cx - 62, y - 20, cx + 62, y + 20], radius=8, fill=col)
    d.ellipse([cx - 16, y - 16, cx + 16, y + 16], outline=(20, 10, 30), width=5)


def faint_note(d, lane, y, gold, alpha):
    cx = int(LANE * lane + LANE / 2)
    col = (GOLD if gold else WHITE) + (alpha,)
    d.rounded_rectangle([cx - 56, y - 14, cx + 56, y + 14], radius=6, fill=col)


plain = [(1, 520), (2, 380), (1, 240)]
hard = [(3, 560), (4, 470), (3, 380), (4, 300), (2, 230)]

t1 = tb.copy()
glow(t1, lambda d: bracket(d, 1000, "PHRASE 3:  PLAIN  /  HARD"))
glow(t1, lambda d: (head(d, 1, 900, False), head(d, 3, 900, True)))
glow(t1, lambda d: ([faint_note(d, l, y + 300, False, 90) for l, y in plain], [faint_note(d, l, y + 300, True, 90) for l, y in hard]), blur=6)
d = ImageDraw.Draw(t1)
text(d, (int(LANE * 1.5), 850), "PLAIN", 24, WHITE)
text(d, (int(LANE * 3.5), 850), "HARD", 24, GOLD)
caption(t1, "1  A marked phrase: strike a head to choose")

t2 = tb.copy()
glow(t2, lambda d: [faint_note(d, l, y + 700, False, 40) for l, y in plain], blur=4)
glow(t2, lambda d: [faint_note(d, l, y + 700, True, 255) for l, y in hard], blur=16)
glow(t2, lambda d: bracket(d, 1380, "HARD"))
d = ImageDraw.Draw(t2)
chip(d, TW // 2 - 90, 214, "HARD", "ON", GOLD)
caption(t2, "2  Hard chosen: its notes light, the plain fade")

t3 = tb.copy()


def cleared(d):
    d.rectangle([0, HIT - 3, TW, HIT + 3], fill=GOLD)
    for lane in (2, 3, 4):
        cx = int(LANE * lane + LANE / 2)
        d.ellipse([cx - 70, HIT - 70, cx + 70, HIT + 70], outline=GOLD, width=6)


glow(t3, cleared, blur=18)
d = ImageDraw.Draw(t3)
text(d, (TW // 2, 1180), "HARD PHRASE", 44, GOLD)
text(d, (TW // 2, 1236), "CLEARED", 44, GOLD)
d.rectangle([TW // 2 - 160, 214, TW // 2 + 160, 266], fill=(8, 6, 20))
chip(d, TW // 2 - 150, 214, "HARD PHRASES", "3/6", GOLD)
caption(t3, "3  Every hard note a Good or better: cleared")


def sheet(frames, title, path):
    pad, title_h = 30, 130
    w = pad + sum(f.width // 2 + pad for f in frames)
    h = title_h + frames[0].height // 2 + pad
    s = Image.new("RGB", (w, h), (14, 14, 18))
    dd = ImageDraw.Draw(s)
    head, sub = title.split("\n")
    dd.text((pad, 22), head, font=font(34, False), fill=(245, 245, 247))
    dd.text((pad, 74), sub, font=font(26, False), fill=(255, 212, 90))
    x = pad
    for f in frames:
        s.paste(f.convert("RGB").resize((f.width // 2, f.height // 2), Image.LANCZOS), (x, title_h))
        x += f.width // 2 + pad
    s.save(path)
    print(path)


sheet([r1, r2, r3], "Rally: set-up shots (drawn only)\nPoints 120 + Set-up shots 30 + Best streak 50", os.path.join(out, "signature-rally-setup.png"))
sheet([t1, t2, t3], "Tempo: rhythm variations (drawn only)\nAccuracy 125 + Hard phrases 50 + Perfect streak 25", os.path.join(out, "signature-tempo-variations.png"))
