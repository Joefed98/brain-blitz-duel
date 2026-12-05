"""Polish sheets (5 Dec 2026): the finish plaque before and after (from scripts/audit/finish-audit.ts videos) and Iron
Wall's play screen before and after (capture.ts frames), one sheet a size.

    python3 -I scripts/audit/polish-plaque-sheets.py <out dir> <size> <before audit dir> <after audit dir> <before play png> <after play png> [--shift=<game>@<before|after>=<s>]

Plaque frames are cut with ffmpeg from each game's bot video at 1.2 s (mid-count) and 0.35 s (landed) before the reveal
(the report's revealAtS). Needs ffmpeg and Pillow.
"""
import json
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

GAMES = [("ricochet", "Moon Climb"), ("tilt", "Tilt"), ("matchup", "Gemstone")]
CUTS = [(1.4, "mid-count"), (0.6, "landed")]


def font(size):
    for f in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf"):
        if Path(f).exists():
            return ImageFont.truetype(f, size)
    return ImageFont.load_default()


SHIFT: dict = {}


def frame(audit: Path, game: str, before_s: float, tag: str = "") -> Image.Image:
    report = json.loads((audit / "report.json").read_text())
    at = max(0.0, report[game]["bot"]["revealAtS"] - before_s - SHIFT.get(f"{game}@{tag}", 0.0))
    with tempfile.TemporaryDirectory() as tmp:
        out = Path(tmp) / "f.png"
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", f"{at:.3f}", "-i", str(audit / game / "bot.webm"), "-frames:v", "1", str(out)], check=True)
        return Image.open(out).convert("RGB")


def main():
    out, size, before, after, play_b, play_a = Path(sys.argv[1]), sys.argv[2], Path(sys.argv[3]), Path(sys.argv[4]), sys.argv[5], sys.argv[6]
    # --shift=<game>@<before|after>=<s>: the recorder stamped that run's reveal this much late (seen in its video).
    for a in sys.argv[7:]:
        if a.startswith("--shift="):
            k, v = a[8:].split("=")
            SHIFT[k] = float(v)
    out.mkdir(parents=True, exist_ok=True)
    scale = 0.5
    pad = 10
    cells = []
    for game, name in GAMES:
        ok = all("revealAtS" in json.loads((d / "report.json").read_text()).get(game, {}).get("bot", {}) for d in (before, after))
        if not ok:
            print(f"{game}: no reveal time in a run (left out)")
            continue
        row = []
        for cut, label in CUTS:
            for tag, d in (("before", before), ("after", after)):
                im = frame(d, game, cut, tag)
                row.append((f"{name} {label} {tag}", im.resize((int(im.width * scale), int(im.height * scale)), Image.LANCZOS)))
        cells.append(row)
    b = Image.open(play_b).convert("RGB")
    a = Image.open(play_a).convert("RGB")
    iw = [(f"Iron Wall play {t}", i.resize((int(i.width * scale), int(i.height * scale)), Image.LANCZOS)) for t, i in (("before", b), ("after", a))]
    # Iron Wall's skyline and field again, larger.
    crop = lambda i: i.crop((0, int(i.height * 0.22), i.width, int(i.height * 0.55)))
    iwz = [(f"Iron Wall skyline {t}", crop(i)) for t, i in (("before", b), ("after", a))]
    cw = max(im.width for row in cells for _, im in row)
    ch = max(im.height for row in cells for _, im in row)
    cols = 4
    zoom_h = max(im.height for _, im in iwz)
    W = cols * (cw + pad) + pad
    H = 50 + len(cells) * (ch + 30 + pad) + (ch + 30 + pad) + zoom_h + 40
    sheet = Image.new("RGB", (max(W, 2 * iwz[0][1].width + 3 * pad), H), (12, 12, 16))
    d = ImageDraw.Draw(sheet)
    d.text((pad, 12), f"Polish: the finish plaque bigger and brighter, Iron Wall's skyline readable ({size})", fill=(255, 216, 74), font=font(20))
    y = 50
    for row in cells + [iw]:
        for k, (label, im) in enumerate(row):
            x = pad + k * (cw + pad)
            d.text((x, y), label, fill=(235, 235, 235), font=font(13))
            sheet.paste(im, (x, y + 22))
        y += ch + 30 + pad
    for k, (label, im) in enumerate(iwz):
        x = pad + k * (im.width + pad)
        d.text((x, y), label, fill=(235, 235, 235), font=font(13))
        sheet.paste(im, (x, y + 22))
    path = out / f"polish-{size}.webp"
    sheet.save(path, "WEBP", quality=82)
    print(path, sheet.size)


if __name__ == "__main__":
    main()
