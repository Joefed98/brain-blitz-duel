"""Stage 12's shared finish fixes (4 Dec 2026): review sheets from scripts/audit/finish-audit.ts runs at two sizes and
two themes.

    python3 -I scripts/audit/finish-fix-sheets.py <out dir> <label>=<audit dir> [<label>=<audit dir> ...]

One sheet (WebP) per size and theme: a row per game run, its last play frame (1.2 s before the reveal) beside the
reveal 5 s in, each scaled to 45 %. Needs ffmpeg and Pillow.
"""
import json
import os
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFont

ROWS = [
    ("skyline", "bot", "High Rise: the end count, no LAST LIFE LOST"),
    ("swing", "weak", "Grappler: STRETCHES SWUNG at the buzzer"),
    ("orbit", "weak", "Orbit: n PLANETS at the buzzer"),
    ("tripeaks", "bot", "Summit: the clear held, the dealt table"),
    ("pyramid", "bot", "Thirteen: the clear held, the dealt table"),
    ("pyramid", "weak", "Thirteen: n / 28 REMOVED at the buzzer"),
    ("tilt", "bot", "Tilt: three mazes on the reveal"),
    ("bubble", "weak", "Coral Pop: % of the reef agrees with bubbles cleared"),
]
SCALE = 0.45
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
BG = (7, 7, 9)


def font(size):
    try:
        return ImageFont.truetype(FONT, size)
    except OSError:
        return ImageFont.load_default()


def grab(video, at, path):
    if not os.path.exists(path):
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", f"{max(0, at):.2f}", "-i", video, "-frames:v", "1", path], check=False)
    return Image.open(path).convert("RGB") if os.path.exists(path) else None


def main():
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    for spec in sys.argv[2:]:
        label, src = spec.split("=", 1)
        report = json.load(open(os.path.join(src, "report.json")))
        rows = [r for r in ROWS if report.get(r[0], {}).get(r[1])]
        first = report[rows[0][0]][rows[0][1]]
        probe = Image.open(os.path.join(src, rows[0][0], f"{rows[0][1]}-reveal-late.png"))
        tw, th = int(probe.width * SCALE), int(probe.height * SCALE)
        lw = 340
        sheet = Image.new("RGB", (lw + 2 * (tw + 8) + 8, 50 + len(rows) * (th + 8)), BG)
        draw = ImageDraw.Draw(sheet)
        draw.text((8, 14), f"Shared finish fixes, {label}: last play frame, reveal +5 s", fill=(245, 245, 247), font=font(18))
        for i, (game, mode, what) in enumerate(rows):
            e = report[game][mode]
            y = 50 + i * (th + 8)
            draw.text((8, y + 8), what, fill=(242, 199, 92), font=font(13))
            draw.text((8, y + 30), f"{mode} run: {e.get('score')} pts", fill=(189, 189, 204), font=font(12))
            end = grab(e["video"], e["revealAtS"] - 1.2, os.path.join(src, game, f"{mode}-end.png"))
            rev = os.path.join(src, game, f"{mode}-reveal-late.png")
            for k, img in enumerate([end, Image.open(rev).convert("RGB") if os.path.exists(rev) else None]):
                if img is not None:
                    sheet.paste(img.resize((tw, th), Image.LANCZOS), (lw + 8 + k * (tw + 8), y))
        dest = os.path.join(out, f"sheet-{label}.webp")
        sheet.save(dest, quality=82)
        print(dest, os.path.getsize(dest))


main()
