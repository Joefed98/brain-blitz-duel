"""The design review's three fixes: frames, and one sheet per game with the current screen beside the new one.
python sheet3.py <renders> <headers> <out: …/sports/review-fix> [game…]   (ARCHIVO = a TTF of the app's Archivo)
The current pictures are read from the committed round-2/ and homerun/ frames; they are not redrawn."""
import sys
import sheet2 as s2
from PIL import Image, ImageDraw

HERE = s2.HERE
# the caption, the current frame, the new render, the header it wears
GAMES = {
    "minigolf": ("Crazy Golf", "round-2/minigolf", [("Aiming a putt", "putt", "putt"), ("Aiming a chip", "chip", "chip")]),
    "slipstream": ("Slipstream", "round-2/slipstream", [("Mid-play, last lap", "mid", "mid")]),
    "homerun": ("Home Run", "homerun", [("The pitch", "mid", "mid"), ("The swing", "hit", "hit")]),
}
M, G, P, CAP, HEAD = 48, 32, 16, 88, 120
px, font = s2.px, s2.font


def sheet(game):
    name, was, groups = GAMES[game]
    W = 2 * M + sum((2 * 390 + 3 * P) for _ in groups) + G * (len(groups) - 1)
    T = 2 * M + sum(HEAD + CAP + h + P for _, h in s2.SIZES) + G
    im = Image.new("RGB", (px(W), px(T)), s2.BG)
    d = ImageDraw.Draw(im)
    y = M
    for i, (w, h) in enumerate(s2.SIZES):
        f = font(48, 800)
        t = name if not i else f"{w} × {h}"
        d.text((px(M), px(y)), t, font=f if not i else font(34, 700), fill=s2.INK)
        if not i:
            d.text((px(M), px(y + 64)), f"{w} × {h}", font=font(30, 700), fill=s2.INK)
        x0 = M + (170 if not i else 0)
        d.text((px(x0), px(y + (64 if not i else 50))), f"Play area {w} × {h - 52} px", font=font(30, 700), fill=s2.GOLD)
        y += HEAD
        x = M
        for cap, a, b in groups:
            gw = 2 * w + 3 * P
            d.rounded_rectangle([px(x), px(y), px(x + gw), px(y + CAP + h + P)], px(20), fill=s2.PAIR)
            d.text((px(x + P), px(y + 12)), cap, font=font(24, 700), fill=s2.INK)
            q = x + P
            old = Image.open(f"{HERE}/../{was}/frames/{a}-{w}x{h}.webp").convert("RGB")
            for lab, pic, col in (("Current", old, s2.SOFT), ("New", s2.frame(game, b, w, h), s2.GOLD)):
                d.text((px(q), px(y + 50)), lab, font=font(22, 700), fill=col)
                im.paste(pic.resize((px(w), px(h)), Image.LANCZOS), (px(q), px(y + CAP)))
                q += w + P
            x += gw + G
        y += CAP + h + P + G
    im.save(f"{s2.OUT}/{game}/{game}-sheet.jpg", quality=91, optimize=True, subsampling=0)
    print(game, im.size)


for g in sys.argv[4:] or GAMES:
    sheet(g)
