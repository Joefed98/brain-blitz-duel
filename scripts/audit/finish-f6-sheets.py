"""Stage 12 F6, the Cards & Board and Sports finishes (5 Dec 2026): review sheets from scripts/audit/finish-audit.ts runs at two sizes and
two themes.

    python3 -I scripts/audit/finish-f6-sheets.py <out dir> <label>=<audit dir> [<label>=<audit dir> ...]

Two sheets (WebP) per size and theme, the strong (bot) runs and the poor (weak) runs: a row per game, the finish
fully stamped in (0.6 s before the reveal's first frame in the video, `reveal_start`) beside the reveal 5 s in, each scaled to 45 %. Needs ffmpeg and Pillow.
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


def reveal_start(video, reveal_at, reveal_png, cache):
    """When the reveal first shows in the video (s). The report's revealAtS is on the audit's clock, which starts before
    the video does (about 1.3 s under load), so the frame "1.2 s before the reveal" by it can already be the reveal: the
    reveal's header row (its name, Practice and the speaker, the same from its first frame) is matched against the
    reveal's own screenshot over the 6 s before revealAtS, 10 frames a second, and the first frame of the last run of
    matching frames is the reveal's first."""
    os.makedirs(cache, exist_ok=True)
    start = max(0, reveal_at - 6)
    if not os.listdir(cache):
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", f"{start:.2f}", "-i", video, "-t", "6", "-vf", "fps=10", os.path.join(cache, "f%03d.png")], check=False)
    names = sorted(os.listdir(cache))
    ref = Image.open(reveal_png).convert("L")
    band = (0, 0, ref.width, 44)
    ref_band = ref.crop(band)
    def like(name):
        im = Image.open(os.path.join(cache, name)).convert("L").resize(ref.size).crop(band)
        diff = sum(abs(a - b) for a, b in zip(im.getdata(), ref_band.getdata())) / (band[2] * band[3])
        return diff < 12
    first = None
    for i in range(len(names) - 1, -1, -1):
        if like(names[i]):
            first = i
        else:
            break
    return start + (first if first is not None else len(names)) / 10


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
                rev = os.path.join(src, game, f"{m}-reveal-late.png")
                # The finish 0.6 s before the reveal's first frame in the video (reveal_start): fully stamped in.
                shown = reveal_start(e["video"], e["revealAtS"], rev, os.path.join(src, game, f"{m}-tail"))
                e["revealShownS"] = shown
                end = grab(e["video"], shown - 0.6, os.path.join(src, game, f"{m}-end.png"))
                for k, img in enumerate([end, Image.open(rev).convert("RGB") if os.path.exists(rev) else None]):
                    if img is not None:
                        sheet.paste(img.resize((tw, th), Image.LANCZOS), (lw + 8 + k * (tw + 8), y))
            json.dump(report, open(os.path.join(src, "report-shown.json"), "w"))
            dest = os.path.join(out, f"sheet-{label}-{mode}.webp")
            sheet.save(dest, quality=80)
            print(dest, os.path.getsize(dest))


main()
