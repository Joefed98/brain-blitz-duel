"""Stage 12's arcade finish audit: contact sheets and clips from scripts/audit/finish-audit.ts's videos (4 Dec 2026).

    python3 -I scripts/audit/finish-sheets.py <audit dir> <out dir> [--clips=game:mode,game:mode,...]

Per family, one sheet (WebP): a row a game, six frames at 390x844 scaled to 45 %, dark: the near-perfect run 1.8 s and
0.9 s before its reveal and its reveal 5 s in, then the same for the weak run. Clips: MP4 (H.264, no sound; the
videos have none) from 4.5 s before the reveal to 3.5 s into it. Needs ffmpeg and Pillow.
"""
import json
import os
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFont

FAMILIES = [
    ("retro", "Retro", ["hover", "breaker", "rally", "wavefront", "burst", "beat", "snake", "cross", "pinball", "blockfall"]),
    ("action", "Action", ["flip", "swing", "ricochet", "bastion", "skyline", "orbit"]),
    ("strategy", "Strategy", ["tilt", "matchup", "bubble", "inkbridge", "balltrack"]),
    ("cards", "Cards & Board", ["freecell", "mahjong", "tripeaks", "fivehands", "pyramid"]),
    ("sports", "Sports", ["minigolf", "pool", "curling", "homerun", "freekick", "racing"]),
]
NAMES = {
    "hover": "Hover", "breaker": "Breaker", "rally": "Rally", "wavefront": "Wavefront", "burst": "Fission", "beat": "Tempo",
    "snake": "Meteor", "cross": "Spacewalk", "pinball": "Pinball", "blockfall": "Blockzone", "flip": "Roofbound",
    "swing": "Grappler", "ricochet": "Moon Climb", "bastion": "Iron Wall", "skyline": "High Rise", "orbit": "Orbit",
    "tilt": "Tilt", "matchup": "Gemstone", "bubble": "Coral Pop", "inkbridge": "Rainbow Bridge", "balltrack": "Ball Tracker",
    "freecell": "Free Cell", "mahjong": "Mahjong", "tripeaks": "Summit", "fivehands": "Five Hands", "pyramid": "Thirteen",
    "minigolf": "Crazy Golf", "pool": "Cue Ball", "curling": "Curl Champ", "homerun": "Home Run", "freekick": "Top Bins",
    "racing": "Apex",
}
SCALE = 0.45
TW, TH = int(390 * SCALE), int(844 * SCALE)
LABEL = 150
GAP = 6
BG = (7, 7, 9)
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"


def font(size):
    try:
        return ImageFont.truetype(FONT, size)
    except OSError:
        return ImageFont.load_default()


def frame(video, at, path):
    if not os.path.exists(path):
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", f"{max(0, at):.2f}", "-i", video, "-frames:v", "1", path], check=False)
    return Image.open(path).convert("RGB") if os.path.exists(path) else None


def tile(img):
    if img is None:
        return Image.new("RGB", (TW, TH), (40, 20, 20))
    return img.resize((TW, TH), Image.LANCZOS)


def main():
    src, out = sys.argv[1], sys.argv[2]
    clips = next((a.split("=", 1)[1] for a in sys.argv[3:] if a.startswith("--clips=")), "")
    os.makedirs(out, exist_ok=True)
    report = json.load(open(os.path.join(src, "report.json")))
    heads = ["bot −1.8 s", "bot −0.9 s", "bot reveal +5 s", "weak −1.8 s", "weak −0.9 s", "weak reveal +5 s"]
    for fid, title, games in FAMILIES:
        width = LABEL + 6 * (TW + GAP) + GAP
        height = 60 + len(games) * (TH + GAP) + GAP
        sheet = Image.new("RGB", (width, height), BG)
        draw = ImageDraw.Draw(sheet)
        draw.text((GAP, 14), f"{title}: the finish (near-perfect bot, then weak bot), 390x844 dark", fill=(245, 245, 247), font=font(20))
        for c, h in enumerate(heads):
            draw.text((LABEL + GAP + c * (TW + GAP), 40), h, fill=(189, 189, 204), font=font(13))
        for r, game in enumerate(games):
            y = 60 + r * (TH + GAP)
            entry = report.get(game, {})
            draw.text((GAP, y + 8), NAMES[game], fill=(242, 199, 92), font=font(16))
            for k, mode in enumerate(["bot", "weak"]):
                e = entry.get(mode, {})
                draw.text((GAP, y + 34 + k * 44), f"{mode}: {e.get('score', '?')} pts", fill=(245, 245, 247), font=font(13))
                draw.text((GAP, y + 52 + k * 44), f"{e.get('playedS', '?')} s played", fill=(189, 189, 204), font=font(12))
                video, at = e.get("video"), e.get("revealAtS")
                frames = []
                for off in (-1.8, -0.9):
                    p = os.path.join(src, game, f"{mode}{off:+.1f}.png")
                    frames.append(frame(video, at + off, p) if video and at else None)
                rev = os.path.join(src, game, f"{mode}-reveal-late.png")
                frames.append(Image.open(rev).convert("RGB") if os.path.exists(rev) else None)
                for j, img in enumerate(frames):
                    sheet.paste(tile(img), (LABEL + GAP + (k * 3 + j) * (TW + GAP), y))
        sheet.save(os.path.join(out, f"sheet-{fid}.webp"), quality=82)
        print("sheet", fid)
    for spec in filter(None, clips.split(",")):
        game, mode = spec.split(":")
        e = report[game][mode]
        start = max(0, e["revealAtS"] - 4.5)
        dest = os.path.join(out, "clips", f"{game}-{mode}.mp4")
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", f"{start:.2f}", "-t", "8", "-i", e["video"], "-an", "-c:v", "libx264",
                        "-crf", "30", "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart", dest], check=True)
        print("clip", dest, os.path.getsize(dest))


main()
