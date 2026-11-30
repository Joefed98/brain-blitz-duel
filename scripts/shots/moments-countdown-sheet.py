"""Contact sheets for moments-countdown-shots.ts (a design tool, not a check): one sheet a size and theme, the base's
3-2-1 on the top row and the branch's 3-2-1 and GO frames under it.

    python3 -I scripts/shots/moments-countdown-sheet.py <shots dir> <out dir>
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

src, out = Path(sys.argv[1]), Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
H = 520
FRAMES = ["count-3", "count-2", "count-1", "go-100ms", "go-120ms", "go-300ms", "go-700ms", "go-1000ms"]


def tile(path: Path):
    if not path.exists():
        return None
    im = Image.open(path).convert("RGB")
    return im.resize((round(im.width * H / im.height), H), Image.LANCZOS)


groups = sorted({p.name.rsplit("-count-", 1)[0] for p in (src / "after").glob("*-count-3.png")})
for g in groups:
    rows = [("before", [tile(src / "before" / f"{g}-{f}.png") for f in FRAMES[:3]]),
            ("after", [tile(src / "after" / f"{g}-{f}.png") for f in FRAMES])]
    frames = FRAMES
    rows = [(n, [t for t in ts if t]) for n, ts in rows]
    rows = [(n, ts) for n, ts in rows if ts]
    gap, label = 12, 22
    width = max(sum(t.width for t in ts) + gap * (len(ts) - 1) for _, ts in rows)
    sheet = Image.new("RGB", (width, sum(label + H + gap for _ in rows)), (20, 20, 24))
    d = ImageDraw.Draw(sheet)
    y = 0
    for name, ts in rows:
        d.text((4, y + 4), f"{g} {name}: " + "  ".join(f for f in FRAMES if (src / name / f"{g}-{f}.png").exists()), fill=(230, 230, 235))
        y += label
        x = 0
        for t in ts:
            sheet.paste(t, (x, y))
            x += t.width + gap
        y += H + gap
    sheet.save(out / f"{g}.webp", quality=80)
    print(out / f"{g}.webp")
