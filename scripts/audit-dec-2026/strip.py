"""Audit tool (rooms and TV, Dec 2026; not a check). Draws one room's timed strip: the server's phases on the top row,
then what each phone and the TV showed, moment by moment, from the probe's log (room-run.ts's run.json and
server-log.json). Black marks are frames over 100 ms; red marks are blank, spinner or unknown screens.

  python3 -I scripts/audit-dec-2026/strip.py <run dir> <out.webp> [title]
"""
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

run_dir = Path(sys.argv[1])
out = Path(sys.argv[2])
title = sys.argv[3] if len(sys.argv) > 3 else run_dir.name
run = json.loads((run_dir / "run.json").read_text())
log = json.loads((run_dir / "server-log.json").read_text())
start = run["notes"]["startClick"]
end = run["notes"].get("finishedAt", start + 600_000)

COL = {
    "lobby": (70, 70, 90),
    "prepare": (200, 160, 40),
    "starting": (200, 160, 40),
    "title": (230, 120, 40),
    "round_title": (230, 120, 40),
    "intro": (90, 140, 220),
    "play": (40, 170, 110),
    "puzzle": (40, 170, 110),
    "live": (40, 170, 110),
    "reveal": (170, 80, 200),
    "scoresin": (200, 110, 200),
    "result": (220, 70, 120),
    "round": (220, 70, 120),
    "standings": (120, 200, 230),
    "winner": (255, 215, 0),
    "winner_reveal": (255, 215, 0),
    "podium": (250, 240, 160),
    "finished": (250, 240, 160),
    "format": (150, 150, 150),
    "veto": (150, 150, 150),
    "draft": (150, 150, 150),
    "underdog": (150, 150, 150),
    "mystery": (150, 150, 150),
    "bad": (230, 30, 30),
    "other": (110, 110, 110),
}


def colour(label: str):
    l = label.replace("tv:", "").rstrip("~")
    if l.startswith(("blank", "spinner", "other", "err", "entry")):
        return COL["bad"]
    for k in COL:
        if l.startswith(k):
            return COL[k]
    if l.startswith("reveal"):
        return COL["reveal"]
    return COL["other"]


# Server phases.
segs = []
for e in log:
    if e.get("table") != "duels" or e["t"] < start - 1000:
        continue
    if e.get("status") == "waiting":
        continue
    ph = "finished" if e.get("status") == "finished" else (e.get("phase") or "?")
    key = (ph, e.get("round"))
    t = e["t"]
    if e.get("startedAt") and ph != "finished":
        from datetime import datetime

        t = int(datetime.fromisoformat(e["startedAt"].replace("Z", "+00:00")).timestamp() * 1000)
    if segs and segs[-1][0] == key:
        continue
    segs.append([key, t])

rows = [("Server", [(t, f"{k[0]}") for k, t in segs])]
for d in run["devices"]:
    logs = [x for x in d["logs"] if x]
    ev = []
    gaps = []
    for l in logs:
        ev += l["ev"]
        gaps += l["gaps"]
    ev.sort()
    tag = d["name"] + (" (slow)" if d.get("slow") else "") + f" {d.get('size', '')}"
    rows.append((tag, [(t, lab) for t, lab in ev], gaps))

W, LEFT, ROWH = 2400, 260, 22 if len(rows) < 12 else 14
H = 70 + ROWH * len(rows) + 40
img = Image.new("RGB", (W, H), (12, 12, 18))
dr = ImageDraw.Draw(img)
font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 13)
big = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 18)
span = max(1, end - start)


def x(t):
    return LEFT + (W - LEFT - 20) * (t - start) / span


dr.text((12, 10), title, fill=(240, 240, 240), font=big)
for s in range(0, int(span / 1000) + 1, 30):
    xx = x(start + s * 1000)
    dr.line([(xx, 44), (xx, H - 30)], fill=(40, 40, 52))
    dr.text((xx + 2, H - 26), f"{s}s", fill=(150, 150, 160), font=font)
for i, row in enumerate(rows):
    y = 50 + i * ROWH
    dr.text((10, y + 1), row[0][:34], fill=(220, 220, 230), font=font)
    evs = row[1]
    for j, (t, lab) in enumerate(evs):
        t2 = evs[j + 1][0] if j + 1 < len(evs) else end
        if t2 < start:
            continue
        a, b = max(x(max(t, start)), LEFT), min(x(t2), W - 20)
        if b > a:
            dr.rectangle([a, y + 2, b, y + ROWH - 3], fill=colour(lab))
    if len(row) > 2:
        for t, gap, _ in row[2]:
            if t >= start:
                xx = x(t)
                dr.line([(xx, y + 1), (xx, y + ROWH - 2)], fill=(0, 0, 0), width=2)
# Legend.
lx = LEFT
for name in ["prepare", "title", "intro", "play", "reveal", "result", "standings", "winner", "podium", "format", "bad"]:
    dr.rectangle([lx, 28, lx + 12, 40], fill=COL[name])
    dr.text((lx + 16, 27), "blank/spinner" if name == "bad" else name, fill=(200, 200, 210), font=font)
    lx += 130
img.save(out, "WEBP", quality=82)
print(out, img.size)
