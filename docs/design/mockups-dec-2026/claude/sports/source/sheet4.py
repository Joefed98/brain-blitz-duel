"""The second design review's direction changes: frames, and one sheet per game.
python sheet4.py <renders> <headers> <out: …/sports/direction-fix> [game…]   (ARCHIVO = a TTF of the app's Archivo)
Crazy Golf is two four-frame strips; the three camera changes stand beside the current screen, read from its committed frames."""
import os, sys
import sheet2 as s2
from PIL import Image, ImageDraw

HERE = s2.HERE
PAIRS = {
    "racing": ("Apex", "round-2/racing", [("Sunset Park", "park"), ("Harbour Run", "harbour"), ("Ridge Loop", "ridge")]),
    "slipstream": ("Slipstream", "review-fix/slipstream", [("Mid-play, last lap", "mid")]),
    "downhill": ("Downhill", "round-2/downhill", [("First turn", "turn1"), ("Linked second turn", "turn2"), ("Gate 8 split", "split"), ("Tuck", "tuck")]),
}
TIMES = ["0.0 s", "1.0 s", "1.3 s", "1.6 s"]
STRIPS = [("Hole 1", "sweep1", "putt"), ("Hole 3", "sweep3", "chip")]   # the caption, the shots, the header they wear
M, G, P, CAP, HEAD = 48, 32, 16, 88, 72
px, font, K = s2.px, s2.font, s2.K


def frame(game, shot, w, h, head=None):
    im = Image.new("RGB", (w * K, h * K))
    im.paste(Image.open(f"{s2.H}/{game}-{head or shot}-{w}.png").convert("RGB").resize((w * K, 52 * K)), (0, 0))
    body = Image.open(f"{s2.R}/{game}-{shot}-{w}x{h}.png").convert("RGB")
    assert body.size == (w * K, (h - 52) * K), (game, shot, body.size)
    im.paste(body, (0, 52 * K))
    d = f"{s2.OUT}/{game}/frames"
    os.makedirs(d, exist_ok=True)
    im.save(f"{d}/{shot}-{w}x{h}.webp", quality=93, method=5)
    return im


def groups(game, w, h):
    """[(caption, [(label, picture, colour)])]"""
    if game == "minigolf":
        return [(cap, [(TIMES[i], frame(game, f"{s}-{i + 1}", w, h, head), s2.GOLD) for i in range(4)]) for cap, s, head in STRIPS]
    _, was, shots = PAIRS[game]
    old = lambda a: Image.open(f"{HERE}/../{was}/frames/{a}-{w}x{h}.webp").convert("RGB")
    return [(cap, [("Current", old(a), s2.SOFT), ("New", frame(game, a, w, h), s2.GOLD)]) for cap, a in shots]


def sheet(game):
    name = "Crazy Golf" if game == "minigolf" else PAIRS[game][0]
    rows = [(w, h, groups(game, w, h)) for w, h in s2.SIZES]
    wide = lambda w, gs: sum(len(f) * (w + P) + P for _, f in gs) + G * (len(gs) - 1)
    W = 2 * M + max(wide(w, gs) for w, _, gs in rows)
    T = 2 * M + 74 + sum(HEAD + CAP + h + P for _, h, _ in rows) + G
    im = Image.new("RGB", (px(W), px(T)), s2.BG)
    d = ImageDraw.Draw(im)
    d.text((px(M), px(M - 6)), name, font=font(48, 800), fill=s2.INK)
    y = M + 74
    for w, h, gs in rows:
        d.text((px(M), px(y)), f"{w} × {h}", font=font(30, 700), fill=s2.INK)
        d.text((px(M + 180), px(y)), f"Play area {w} × {h - 52} px", font=font(30, 700), fill=s2.GOLD)
        y += HEAD
        x = M
        for cap, fs in gs:
            gw = len(fs) * (w + P) + P
            d.rounded_rectangle([px(x), px(y), px(x + gw), px(y + CAP + h + P)], px(20), fill=s2.PAIR)
            d.text((px(x + P), px(y + 12)), cap, font=font(24, 700), fill=s2.INK)
            q = x + P
            for lab, pic, col in fs:
                d.text((px(q), px(y + 50)), lab, font=font(22, 700), fill=col)
                im.paste(pic.resize((px(w), px(h)), Image.LANCZOS), (px(q), px(y + CAP)))
                q += w + P
            x += gw + G
        y += CAP + h + P + G
    im.save(f"{s2.OUT}/{game}/{game}-sheet.jpg", quality=90, optimize=True, subsampling=0)
    print(game, im.size)


for g in sys.argv[4:] or ["minigolf", *PAIRS]:
    sheet(g)
