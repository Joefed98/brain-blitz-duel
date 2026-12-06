"""Stage 12 N1 review sheets: the ten Retro play screens before and after, at one size a sheet.

    python3 -I scripts/audit/n1-edges-sheets.py <before dir> <after dir> <out dir> <suffix> <label>

Each dir holds `<game>-<suffix>.png` (arcade-fill-check --shots gives `-app` and `-390`; capture.ts frames are copied in
as `-375`). A sheet is the ten games in two rows, before on the left of each pair, after on the right, with the bottom
third of each frame (where the old fill sat) shown again larger under the pair.
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

GAMES = [
    ("hover", "Hover"), ("breaker", "Breaker"), ("rally", "Rally"), ("beat", "Tempo"), ("snake", "Meteor"),
    ("cross", "Spacewalk"), ("wavefront", "Wavefront"), ("burst", "Fission"), ("pinball", "Pinball"), ("blockfall", "Blockzone"),
]


def font(size):
    for f in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf"):
        if Path(f).exists():
            return ImageFont.truetype(f, size)
    return ImageFont.load_default()


def main():
    before, after, out, suffix, label = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3]), sys.argv[4], sys.argv[5]
    out.mkdir(parents=True, exist_ok=True)
    scale = 0.5
    tiles = []
    for game, name in GAMES:
        b = Image.open(before / f"{game}-{suffix}.png").convert("RGB")
        a = Image.open(after / f"{game}-{suffix}.png").convert("RGB")
        w, h = b.size
        small = [i.resize((int(w * scale), int(h * scale))) for i in (b, a)]
        crop_top = int(h * 0.7)
        crops = [i.crop((0, crop_top, w, h)) for i in (b, a)]
        crops = [c.resize((int(c.width * scale * 1.0), int(c.height * scale * 1.0))) for c in crops]
        tw = small[0].width * 2 + 6
        th = 28 + small[0].height + 6 + crops[0].height * 2 + 6
        tile = Image.new("RGB", (tw, th), (24, 24, 30))
        d = ImageDraw.Draw(tile)
        d.text((4, 4), f"{name}: before | after", fill=(240, 240, 240), font=font(15))
        tile.paste(small[0], (0, 28))
        tile.paste(small[1], (small[0].width + 6, 28))
        y = 28 + small[0].height + 6
        big = [c.resize((tw // 2 - 3, int(c.height * (tw // 2 - 3) / c.width))) for c in crops]
        tile.paste(big[0], (0, y))
        tile.paste(big[1], (tw // 2 + 3, y))
        tiles.append(tile.crop((0, 0, tw, y + big[0].height)))
    cols = 5
    tw = max(t.width for t in tiles)
    th = max(t.height for t in tiles)
    sheet = Image.new("RGB", (cols * tw + (cols + 1) * 12, 2 * th + 3 * 12 + 40), (12, 12, 16))
    ImageDraw.Draw(sheet).text((12, 10), f"Stage 12 N1: the Retro games' world continued past the board, {label}", fill=(255, 216, 74), font=font(22))
    for k, t in enumerate(tiles):
        sheet.paste(t, (12 + (k % cols) * (tw + 12), 40 + 12 + (k // cols) * (th + 12)))
    path = out / f"n1-retro-edges-{suffix}.webp"
    sheet.save(path, "WEBP", quality=82)
    print(path, sheet.size)


if __name__ == "__main__":
    main()
