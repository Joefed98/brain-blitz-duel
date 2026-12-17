"""Round 2 sheets (mockups only). Run from the repo root after shoot.mjs --round=2:

    python3 docs/mockups/speed-galleries/tools/sheets.py [game ...]

Writes into screenshots/speed-galleries/round-2/:
  <game>-compare-<level>-<size>.png   today (from the audit) on the left, round 2 beside it (both versions where a game has two)
  gallery-<game>.png                  one image per game: Easy, Normal and Expert rows with today on the LEFT,
                                      then a row of round 2's moments and finishes
"""
import os, sys
from PIL import Image, ImageDraw, ImageFont

ROOT = os.getcwd()
SG = os.path.join(ROOT, "docs/mockups/speed-galleries")
OUT = os.path.join(ROOT, "screenshots/speed-galleries/round-2")
TODAY = os.path.join(SG, "assets/today/levels")
SIZES = ["390x844", "375x667"]
LEVELS = ["easy", "normal", "expert"]

GAMES = {
    "flash": {"title": "Flash", "versions": [None], "extra": ["win", "loss"]},
    "ascend": {"title": "Ascend", "versions": [None], "extra": ["win", "loss"]},
    "chain": {"title": "Don't Break the Chain", "versions": [("ring", "In today's circles"), ("bare", "Shapes alone, bigger")],
              "extra": ["reverse", "win", "loss"]},
    "bonk": {"title": "Bonk", "versions": [None], "extra": ["flip", "win", "loss"]},
    "tenfall": {"title": "Tenfall", "versions": [None], "extra": ["over", "win", "loss"]},
    "pull": {"title": "Pull!", "versions": [("low", "Low first person"), ("side", "Side-on")], "extra": ["reload", "win", "loss"]},
}
NAMES = {"easy": "Easy", "normal": "Normal", "expert": "Expert", "win": "Win", "loss": "Loss", "reverse": "Reverse",
         "flip": "Rule flip", "over": "Over", "reload": "Reload mid-pair"}


def font(size):
    for f in ["/tmp/archivo-sheet.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"]:
        if os.path.exists(f):
            return ImageFont.truetype(f, size)
    return ImageFont.load_default()


def archivo():
    # Archivo is the app's one font: decode the copied woff2 once for PIL (needs fontTools with brotli)
    try:
        from fontTools.ttLib import TTFont
        t = TTFont(os.path.join(SG, "assets/archivo-var-latin.woff2"))
        t.flavor = None
        try:
            from fontTools.varLib.instancer import instantiateVariableFont
            t = instantiateVariableFont(t, {"wght": 800, "wdth": 100})
        except Exception:
            pass
        t.save("/tmp/archivo-sheet.ttf")
    except Exception:
        pass


BG = (12, 12, 18)
INK = (245, 245, 247)
INK2 = (189, 189, 204)
SPEED = (255, 138, 61)


def shot(game, sid, size):
    return Image.open(os.path.join(OUT, f"{game}-{sid}-{size}.png")).convert("RGB")


def today(game, level, size, h):
    im = Image.open(os.path.join(TODAY, f"{game}-{level}-{size}.jpg")).convert("RGB")
    return im.resize((round(im.width * h / im.height), h), Image.LANCZOS)


def sid(v, x):
    return f"{v[0]}-{x}" if v else x


def compare(game, level, size):
    g = GAMES[game]
    r2 = [shot(game, sid(v, level), size) for v in g["versions"]]
    H = r2[0].height
    t = today(game, level, size, H)
    pad, top = 40, 120
    W = pad + t.width + sum(pad + i.width for i in r2) + pad
    sheet = Image.new("RGB", (W, top + H + pad), BG)
    d = ImageDraw.Draw(sheet)
    d.text((pad, 24), f"{g['title']} · {NAMES[level]} · {size}", font=font(40), fill=INK)
    x = pad
    d.text((x, 76), "Today (from the audit)", font=font(30), fill=INK2)
    sheet.paste(t, (x, top)); x += t.width + pad
    for v, im in zip(g["versions"], r2):
        d.text((x, 76), "Round 2" + (f": {v[1]}" if v else ""), font=font(30), fill=SPEED)
        sheet.paste(im, (x, top)); x += im.width + pad
    sheet.save(os.path.join(OUT, f"{game}-compare-{level}-{size}.png"), compress_level=6)


def gallery(game):
    g = GAMES[game]
    size, H = "390x844", 844          # frames at 1x height for one readable sheet
    pad, label = 28, 44
    rows = []
    for lv in LEVELS:
        cells = [("Today", today(game, lv, size, H))]
        for v in g["versions"]:
            cells.append(("Round 2" + (f": {v[1]}" if v else ""), shot(game, sid(v, lv), size).resize((390, 844), Image.LANCZOS)))
        rows.append((NAMES[lv], cells))
    for v in g["versions"]:
        cells = [(NAMES[x], shot(game, sid(v, x), size).resize((390, 844), Image.LANCZOS)) for x in g["extra"]]
        rows.append(("Round 2 moments and finishes" + (f": {v[1]}" if v else ""), cells))
    title = f"{g['title']}: today on the left, round 2 beside it"
    W = max(max(pad + sum(c.width + pad for _, c in cells) for _, cells in rows), pad * 2 + int(font(44).getlength(title)))
    Ht = 110 + sum(label * 2 + H + pad for _ in rows)
    sheet = Image.new("RGB", (W, Ht), BG)
    d = ImageDraw.Draw(sheet)
    d.text((pad, 28), title, font=font(44), fill=INK)
    y = 110
    for name, cells in rows:
        d.text((pad, y), name, font=font(32), fill=INK)
        y += label
        x = pad
        for cap, im in cells:
            d.text((x, y), cap, font=font(24), fill=INK2 if cap == "Today" else SPEED)
            sheet.paste(im, (x, y + label))
            x += im.width + pad
        y += label + H + pad
    sheet.save(os.path.join(OUT, f"gallery-{game}.png"), compress_level=6)


if __name__ == "__main__":
    archivo()
    games = sys.argv[1:] or list(GAMES)
    for game in games:
        for lv in LEVELS:
            for size in SIZES:
                compare(game, lv, size)
        gallery(game)
        print("sheets:", game)
