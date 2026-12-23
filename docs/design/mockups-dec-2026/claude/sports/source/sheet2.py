"""Round 2: frames, and one sheet per changed game with round 1 beside round 2.
python sheet2.py <renders> <headers> <out: …/sports/round-2> [game…]   (ARCHIVO = a TTF of the app's Archivo)
Round 1's pictures are read from the committed ../<game>/frames; they are not redrawn."""
import os, sys
from PIL import Image, ImageDraw, ImageFont

R, H, OUT = sys.argv[1:4]
HERE = os.path.dirname(os.path.abspath(__file__))
FONT = os.environ["ARCHIVO"]
# each group: the caption, round 1's frame (or None where the screen is new), round 2's frame
GAMES = {
    "minigolf": ("Crazy Golf", [("Hole start", "start", "start"), ("Aiming a putt at the windmill", "mid", "putt"), ("Aiming a chip to the spring turf", None, "chip"), ("The ball rolling", None, "roll"), ("The map, open", None, "map")]),
    "downhill": ("Downhill", [("Start", "start", "start"), ("First turn", None, "turn1"), ("Linked second turn", None, "turn2"), ("Gate 8 split", "mid", "split"), ("Tuck", "tuck", "tuck")]),
    "racing": ("Apex", [("Sunset Park", "park", "park"), ("Harbour Run", "harbour", "harbour"), ("Ridge Loop", "ridge", "ridge")]),
    "slipstream": ("Slipstream", [("Start", "start", "start"), ("Mid-play, last lap", "mid", "mid")]),
    "freekick": ("Top Bins", [("Drawing the shot", "aim", "aim")]),
}
SIZES = [(390, 844), (375, 667)]
K = 2
Z = float(os.environ.get("SHEET_SCALE", "1.5"))   # 2 keeps every pixel of the frames (used for Downhill and Apex)
BG, PAIR, INK, SOFT, GOLD = "#0d1122", "#171d36", "#ffffff", "#aeb8d6", "#e8b04a"
px = lambda v: round(v * Z)


def font(size, w=700):
    f = ImageFont.truetype(FONT, px(size))
    try:
        ax = f.get_variation_axes()
        f.set_variation_by_axes([w if b"eight" in a["name"] or a["maximum"] > 500 else 100 for a in ax])
    except OSError:
        pass
    return f


def frame(game, shot, w, h):
    im = Image.new("RGB", (w * K, h * K))
    im.paste(Image.open(f"{H}/{game}-{shot}-{w}.png").convert("RGB").resize((w * K, 52 * K)), (0, 0))
    body = Image.open(f"{R}/{game}-{shot}-{w}x{h}.png").convert("RGB")
    assert body.size == (w * K, (h - 52) * K), (game, shot, body.size)
    im.paste(body, (0, 52 * K))
    d = f"{OUT}/{game}/frames"
    os.makedirs(d, exist_ok=True)
    im.save(f"{d}/{shot}-{w}x{h}.webp", quality=93, method=5)
    return im


def sheet(game):
    name, groups = GAMES[game]
    M, G, P, SIDE, CAP = 56, 34, 16, 330, 92   # margin, gap between groups, padding in a pair, side column, captions
    wide = lambda w: sum((2 * w + 3 * P) if a else (w + 2 * P) for _, a, _ in groups) + G * (len(groups) - 1)
    W = 2 * M + SIDE + wide(390)
    T = 2 * M + sum(h + CAP + P for _, h in SIZES) + G
    im = Image.new("RGB", (px(W), px(T)), BG)
    d = ImageDraw.Draw(im)
    y = M
    for i, (w, h) in enumerate(SIZES):
        if not i:
            d.text((px(M - 3), px(y + 8)), name, font=font(58, 800), fill=INK)
        ty = y + (110 if not i else 12)
        d.text((px(M), px(ty)), f"{w} × {h}", font=font(38, 700), fill=INK)
        d.text((px(M), px(ty + 56)), "Play area", font=font(25, 600), fill=SOFT)
        d.text((px(M), px(ty + 88)), f"{w} × {h - 52} px", font=font(38, 700), fill=GOLD)
        x = M + SIDE
        for cap, a, b in groups:
            gw = (2 * w + 3 * P) if a else (w + 2 * P)
            d.rounded_rectangle([px(x), px(y), px(x + gw), px(y + CAP + h + P)], px(20), fill=PAIR)
            d.text((px(x + P), px(y + 12)), cap, font=font(24, 700), fill=INK)
            q = x + P
            cols = ([("Round 1", Image.open(f"{HERE}/../{game}/frames/{a}-{w}x{h}.webp").convert("RGB"), SOFT)] if a else []) + [("Round 2", frame(game, b, w, h), GOLD)]
            for lab, pic, col in cols:
                d.text((px(q), px(y + 52)), lab, font=font(22, 700), fill=col)
                im.paste(pic.resize((px(w), px(h)), Image.LANCZOS), (px(q), px(y + CAP)))
                q += w + P
            x += gw + G
        y += h + CAP + P + G
    im.save(f"{OUT}/{game}/{game}-sheet.jpg", quality=89, optimize=True, subsampling=0)
    print(game, im.size)


if __name__ == "__main__":
    for g in sys.argv[4:] or GAMES:
        sheet(g)
