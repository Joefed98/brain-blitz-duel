"""Builds the frames and the one sheet per game: python sheet.py <renders> <headers> <today> <out> [game…]
Each frame is the app's own photographed header (52 px) above the render of the play area."""
import os, sys
from PIL import Image, ImageDraw, ImageFont

R, H, TODAY, OUT = sys.argv[1:5]
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "../../../../../.."))
FONT = os.environ["ARCHIVO"]  # a TTF of the app's Archivo, from public/fonts
GAMES = {
    "freekick": ("Top Bins", ["start", "aim", "flight"], ["Start", "Drawing the shot", "Mid-play"], "Win: the last kick, top corner", "Loss: the last kick, saved"),
    "homerun": ("Home Run", ["start", "mid", "hit"], ["Start", "Mid-play", "Contact"], "Win: walk-off home run", "Loss: the last out, at the wall"),
    "minigolf": ("Crazy Golf", ["start", "mid"], ["Start", "Mid-play"], "Win: the last putt drops", "Loss: the clock ends the round"),
    "racing": ("Apex", ["start", "park", "harbour", "ridge"], ["Start", "Sunset Park", "Harbour Run", "Ridge Loop"], "Win: the line, in time", "Loss: the clock ends short of the line"),
    "slipstream": ("Slipstream", ["start", "mid"], ["Start", "Mid-play, last lap"], "Win: first over the line", "Loss: beaten in the sprint"),
    "downhill": ("Downhill", ["start", "push", "mid", "tuck"], ["Start", "Pole-push", "Mid-play, gate 8 split", "Tuck"], "Win: all the way to the village", "Loss: the clock ends on the course"),
}
SIZES = [(390, 844), (375, 667)]
K = 2            # frames are kept at 2x
Z = 1.5          # sheets are drawn at 1.5x
BG, INK, SOFT = "#0d1122", "#ffffff", "#aeb8d6"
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
    im.save(f"{d}/{shot}-{w}x{h}.webp", quality=84, method=5)
    return im


def sheet(game):
    name, play, caps, win, loss = GAMES[game]
    G, M, C = 26, 56, 46                       # gap, margin, caption height
    W = M * 2 + 390 * 6 + G * 6
    rows = [SIZES[0][1], SIZES[0][1], SIZES[1][1], SIZES[1][1]]
    T = M + sum(rows) + C * 4 + 40 * 3 + M
    im = Image.new("RGB", (px(W), px(T)), BG)
    d = ImageDraw.Draw(im)

    def put(pic, x, y, w, h, cap, soft=False):
        d.text((px(x), px(y + 10)), cap, font=font(22, 700), fill=SOFT if soft else INK)
        im.paste(pic.resize((px(w), px(h)), Image.LANCZOS), (px(x), px(y + C)))

    y = M
    for i, (w, h) in enumerate(SIZES):
        n = len(play)
        x0 = M + (390 + G) * (1 if n > 2 else 2) + (390 + G) + G
        if i:
            x0 -= 390 + 2 * G
        for k, s in enumerate(play):
            put(frame(game, s, w, h), x0 + k * (w + G), y, w, h, caps[k])
        if i == 0:
            t = Image.open(f"{TODAY}/{game}-390x844-play-after.png").convert("RGB")
            put(t, x0 - G * 2 - w, y, w, h, "Today, on main", True)
            d.text((px(M - 4), px(y + C - 14)), name, font=font(84 if n < 3 or len(name) < 8 else 72, 800), fill=INK, spacing=px(4))
            ty = y + C + 104
        else:
            ty = y + C + 6
        d.text((px(M), px(ty)), f"{w} × {h}", font=font(40, 700), fill=INK)
        d.text((px(M), px(ty + 56)), "Play area", font=font(26, 600), fill=SOFT)
        d.text((px(M), px(ty + 90)), f"{w} × {h - 52} px", font=font(40, 700), fill="#e8b04a")
        d.text((px(M), px(ty + 146)), "edge to edge, under\nthe app's own header", font=font(24, 500), fill=SOFT, spacing=px(8))
        y += h + C + 40
        gap = (W - 2 * M - 6 * w - 4 * G)
        for j, (kind, cap) in enumerate((("win", win), ("loss", loss))):
            for k in range(3):
                x = M + k * (w + G) + (j * (3 * w + 2 * G + gap))
                put(frame(game, f"{kind}{k + 1}", w, h), x, y, w, h, [cap, "Peak", "End"][k])
        y += h + C + 40
    im.save(f"{OUT}/{game}/{game}-sheet.jpg", quality=88, optimize=True, subsampling=0)
    print(game, im.size)


for g in sys.argv[5:] or GAMES:
    sheet(g)
