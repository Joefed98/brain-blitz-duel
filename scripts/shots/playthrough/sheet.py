"""Contact sheets of a playthrough: one row a run (level, way), one column a picture. sheet.py <root> <size> <out.jpg> <games…>"""
import json, os, sys
from PIL import Image, ImageDraw

COLS = ["intro", "start", "mid", "finish1", "finish2", "finish3", "box", "reveal", "breakdown"]


def sheet(root, size, out, games, levels=("easy", "expert"), ways=("quick", "slow", "timeout"), width=210):
    rows = []
    for g in games:
        for l in levels:
            for w in ways:
                d = os.path.join(root, g)
                stem = f"{size}-{l}-{w}"
                if os.path.exists(os.path.join(d, stem + ".json")):
                    rows.append((g, stem, d, json.load(open(os.path.join(d, stem + ".json")))))
    if not rows:
        return
    ratio = 844 / 390 if size == "390" else 667 / 375
    height = int(width * ratio)
    im = Image.new("RGB", (len(COLS) * (width + 6), len(rows) * (height + 20)), "white")
    draw = ImageDraw.Draw(im)
    for y, (g, stem, d, j) in enumerate(rows):
        st = j.get("stored") or {}
        draw.text((4, y * (height + 20) + 3), f"{g} {stem} stored {st.get('score')} {'win' if st.get('isCorrect') else 'loss'}  {' | '.join(j['faults'])[:200]}", fill="black")
        for x, c in enumerate(COLS):
            p = os.path.join(d, f"{stem}-{c}.jpg")
            if c == "finish1" and not os.path.exists(p):
                p = os.path.join(d, f"{stem}-stuck.jpg")
            if os.path.exists(p):
                im.paste(Image.open(p).resize((width, height), Image.LANCZOS), (x * (width + 6), y * (height + 20) + 18))
    if im.height > 3000: im = im.resize((im.width * 3000 // im.height, 3000), Image.LANCZOS)
    im.save(out, quality=80)


if __name__ == "__main__":
    sheet(sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4:])
