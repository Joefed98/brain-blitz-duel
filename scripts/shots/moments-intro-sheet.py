"""Contact sheets for moments-intro-shots.ts (a design tool, not a check): one sheet a size and theme, the base's intros on the
top row and this branch's under them, one column a game.

    python3 -I scripts/shots/moments-intro-sheet.py <shots dir> <out dir> [game,game,…]
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

src, out = Path(sys.argv[1]), Path(sys.argv[2])
games = (sys.argv[3] if len(sys.argv) > 3 else "sudoku,wordsmith,swing,bomb,pinball,reaction,freecell,kakuro").split(",")
out.mkdir(parents=True, exist_ok=True)
H = 520


def tile(path: Path):
    if not path.exists():
        return None
    im = Image.open(path).convert("RGB")
    return im.resize((round(im.width * H / im.height), H), Image.LANCZOS)


groups = sorted({p.name.rsplit("-", 1)[0].rsplit("-", 1)[0] if p.name.count("-") >= 2 else p.stem for p in (src / "after").glob("*.png")})
keys = sorted({"-".join(p.stem.split("-")[:2]) + ("-reduced" if "-reduced-" in p.stem else "") for p in (src / "after").glob("*.png")})
for g in keys:
    size_theme = g.replace("-reduced", "")
    rows = []
    for tag in ("before", "after"):
        ts = []
        for game in games:
            name = f"{size_theme}{'-reduced' if g.endswith('-reduced') else ''}-{game}.png"
            t = tile(src / tag / name)
            if t:
                ts.append((game, t))
        if ts:
            rows.append((tag, ts))
    if not rows:
        continue
    gap, label = 10, 22
    width = max(sum(t.width for _, t in ts) + gap * (len(ts) - 1) for _, ts in rows)
    sheet = Image.new("RGB", (width, sum(label + H + gap for _ in rows)), (20, 20, 24))
    d = ImageDraw.Draw(sheet)
    y = 0
    for tag, ts in rows:
        d.text((4, y + 4), f"{g} {tag}: " + "  ".join(n for n, _ in ts), fill=(230, 230, 235))
        y += label
        x = 0
        for _, t in ts:
            sheet.paste(t, (x, y))
            x += t.width + gap
        y += H + gap
    sheet.save(out / f"{g}.webp", quality=78)
    print(out / f"{g}.webp")
