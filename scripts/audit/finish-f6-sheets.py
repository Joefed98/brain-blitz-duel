"""Stage 12 F6, the Cards & Board and Sports finishes (5 Dec 2026): review sheets from scripts/audit/finish-audit.ts runs at two sizes and
two themes.

    python3 -I scripts/audit/finish-f6-sheets.py <out dir> <label>=<audit dir> [<label>=<audit dir> ...]

Two sheets (WebP) per size and theme, the strong (bot) runs and the poor (weak) runs: a row per game, the finish
mid-count (1.2 s before the reveal) beside the reveal 5 s in, each scaled to 45 %. Needs ffmpeg and Pillow.
"""
import json
import os
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFont

ROWS = {
    "bot": [
        ("mahjong", "bot", "Mahjong"),
        ("freecell", "bot", "Free Cell"),
        ("tripeaks", "bot", "Summit"),
        ("fivehands", "bot", "Five Hands"),
        ("pyramid", "bot", "Thirteen"),
        ("homerun", "bot", "Home Run"),
        ("freekick", "bot", "Top Bins"),
        ("racing", "bot", "Apex"),
        ("minigolf", "bot", "Crazy Golf"),
        ("pool", "bot", "Cue Ball"),
        ("curling", "bot", "Curl Champ"),
    ],
    "weak": [
        ("mahjong", "weak", "Mahjong"),
        ("freecell", "weak", "Free Cell"),
        ("tripeaks", "weak", "Summit"),
        ("fivehands", "weak", "Five Hands"),
        ("pyramid", "weak", "Thirteen"),
        ("homerun", "weak", "Home Run"),
        ("freekick", "weak", "Top Bins"),
        ("racing", "weak", "Apex"),
        ("minigolf", "weak", "Crazy Golf"),
        ("pool", "weak", "Cue Ball"),
        ("curling", "weak", "Curl Champ"),
    ],
}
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
        for mode, wanted in ROWS.items():
            rows = [r for r in wanted if report.get(r[0], {}).get(r[1])]
            if not rows:
                continue
            probe = Image.open(os.path.join(src, rows[0][0], f"{rows[0][1]}-reveal-late.png"))
            tw, th = int(probe.width * SCALE), int(probe.height * SCALE)
            lw = 200
            sheet = Image.new("RGB", (lw + 2 * (tw + 8) + 8, 50 + len(rows) * (th + 8)), BG)
            draw = ImageDraw.Draw(sheet)
            kind = "strong" if mode == "bot" else "poor"
            draw.text((8, 14), f"F6 Cards & Board and Sports, {label}, {kind} runs", fill=(245, 245, 247), font=font(18))
            for i, (game, m, what) in enumerate(rows):
                e = report[game][m]
                y = 50 + i * (th + 8)
                draw.text((8, y + 8), what, fill=(242, 199, 92), font=font(15))
                draw.text((8, y + 32), f"{m} run: {e.get('score')} pts", fill=(189, 189, 204), font=font(12))
                end = grab(e["video"], e["revealAtS"] - 1.2, os.path.join(src, game, f"{m}-end.png"))
                rev = os.path.join(src, game, f"{m}-reveal-late.png")
                for k, img in enumerate([end, Image.open(rev).convert("RGB") if os.path.exists(rev) else None]):
                    if img is not None:
                        sheet.paste(img.resize((tw, th), Image.LANCZOS), (lw + 8 + k * (tw + 8), y))
            dest = os.path.join(out, f"sheet-{label}-{mode}.webp")
            sheet.save(dest, quality=80)
            print(dest, os.path.getsize(dest))


main()
