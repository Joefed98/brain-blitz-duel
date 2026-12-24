"""Build sheets for the Pattern part A looks (a tool, not a check): each signed picture beside the build's own frame.

    python3 scripts/shots/pattern-a-sheet.py <game> <frames folder>

Needs the signed pack unpacked at docs/design/signed-dec-2026/ (never committed) and the frames pattern-a-looks.ts wrote:
start/play (easy, expert), win, loss and box scenes (normal), at 375x667 and 390x844. Writes
docs/design/build-sheets-dec-2026/<game>/{look,finish}.jpg.
"""
import os, sys
from PIL import Image, ImageDraw

game, frames = sys.argv[1], sys.argv[2]
pack = f"docs/design/signed-dec-2026/{game}"
out = f"docs/design/build-sheets-dec-2026/{game}"
os.makedirs(out, exist_ok=True)

# Where each phone sits on the signed sheets: (sheet, x, y, w, h). Overridden per game where its sheet is laid out its own way.
LOOK = {
    "default": {"easy390": (24, 166, 390, 844), "expert390": (852, 166, 390, 844), "easy375": (31, 1116, 375, 667), "expert375": (859, 1116, 375, 667)},
    "blueprint": {"easy390": (852, 164, 390, 844), "expert390": (24, 1072, 390, 844), "easy375": (859, 1992, 375, 667), "expert375": (31, 2723, 375, 667)},
    "flow": {"easy390": (438, 141, 390, 844), "expert390": (1266, 141, 390, 844), "easy375": (445, 1075, 375, 667), "expert375": (1273, 1075, 375, 667)},
}
FINISH_X = [28, 431, 834, 1236, 1639]
BOX_X = [2066, 2468, 2871]
WIN_Y, LOSS_Y = 158, 1117

def mine(level, size, scene):
    p = f"{frames}/{game}-{level}-{size}-{scene}.png"
    return Image.open(p).convert("RGB") if os.path.exists(p) else None

def row(items, h):
    items = [(n, i.resize((round(i.width * h / i.height), h), Image.LANCZOS)) for n, i in items if i is not None]
    w = sum(i.width + 10 for _, i in items) - 10
    img = Image.new("RGB", (w, h + 20), "#eef1f6")
    d = ImageDraw.Draw(img)
    x = 0
    for n, i in items:
        d.text((x + 2, 4), n, fill="#16243f")
        img.paste(i, (x, 20))
        x += i.width + 10
    return img

def stack(rows, path):
    img = Image.new("RGB", (max(r.width for r in rows), sum(r.height + 12 for r in rows)), "#eef1f6")
    y = 0
    for r in rows:
        img.paste(r, (0, y))
        y += r.height + 12
    img.save(path, quality=80)
    print(path, img.size)

look = Image.open(f"{pack}/look/sheet.png").convert("RGB")
at = LOOK.get(game, LOOK["default"])
def crop(key):
    x, y, w, h = at[key]
    return look.crop((x, y, x + w, y + h))
stack([
    row([("signed, Easy 390x844", crop("easy390")), ("build", mine("easy", "390x844", "play")), ("signed, Expert 390x844", crop("expert390")), ("build", mine("expert", "390x844", "play"))], 700),
    row([("signed, Easy 375x667", crop("easy375")), ("build", mine("easy", "375x667", "play")), ("signed, Expert 375x667", crop("expert375")), ("build", mine("expert", "375x667", "play"))], 600),
    row([("build, Normal 390x844", mine("normal", "390x844", "play")), ("build, Hard 390x844", mine("hard", "390x844", "play")), ("build, Normal 375x667", mine("normal", "375x667", "play")), ("build, Hard 375x667", mine("hard", "375x667", "play"))], 600),
], f"{out}/look.jpg")
if look and os.path.exists(f"{pack}/finish/sheet.png"):
    f = Image.open(f"{pack}/finish/sheet.png").convert("RGB")
    if f.width == 3291:
        rows = []
        for kind, y in (("win", WIN_Y), ("loss", LOSS_Y)):
            rows.append(row([(f"signed {kind}: {n}", f.crop((x, y, x + 390, y + 844))) for n, x in zip(["last play", "start", "peak", "follow-through", "settle"], FINISH_X)] + [("signed box", f.crop((BOX_X[2], y, BOX_X[2] + 390, y + 844)))], 520))
            rows.append(row([(f"build {kind} {a}%", mine("normal", "390x844", f"{kind}-{a}")) for a in (3, 15, 40, 65, 100)] + [("build box", mine("normal", "390x844", f"box-{kind}"))], 520))
        rows.append(row([(f"build 375x667 {k}", mine("normal", "375x667", k)) for k in ("win-40", "win-100", "box-win", "loss-40", "loss-100", "box-loss")], 480))
        stack(rows, f"{out}/finish.jpg")
    elif game == "blueprint":
        b = Image.open(f"{pack}/box/sheet.png").convert("RGB")
        rows = []
        for kind, y, by in (("win", 164, 148), ("loss", 1122, 1053)):
            rows.append(row([(f"signed {kind}: {n}", f.crop((x, y, x + 390, y + 844))) for n, x in (("last play", 24), ("peak", 430), ("settle", 836))] + [("signed box", b.crop((844, by, 1234, by + 844)))], 560))
            rows.append(row([(f"build {kind} {a}%", mine("normal", "390x844", f"{kind}-{a}")) for a in (3, 40, 100)] + [("build box", mine("normal", "390x844", f"box-{kind}"))], 560))
        rows.append(row([(f"build 375x667 {k}", mine("normal", "375x667", k)) for k in ("win-40", "win-100", "box-win", "loss-40", "loss-100", "box-loss")], 480))
        stack(rows, f"{out}/finish.jpg")
