"""Speed audit (Dec 2026), report only: bar charts for the report, drawn with Pillow from the measuring logs.
   python3 -I scripts/audit-dec-2026/speed-charts.py <logs dir> <out dir>
"""
import os, re, sys
from PIL import Image, ImageDraw, ImageFont

logs, outd = sys.argv[1], sys.argv[2]
F = lambda n, b=False: ImageFont.truetype(f"/usr/share/fonts/truetype/dejavu/DejaVuSans{'-Bold' if b else ''}.ttf", n)
BG, TXT, DIM, GOLD, RED, OK = (7, 7, 10), (245, 245, 247), (150, 150, 165), (242, 199, 92), (235, 92, 92), (92, 200, 140)


def bars(title, rows, unit, lines, path, maxv=None, good_low=False):
    """rows: [(label, value, colour)]; lines: [(value, label)] reference lines."""
    rh, lw, w = 26, 380 if "switch" in path else 210, 1100
    h = 90 + rh * len(rows) + 40
    im = Image.new("RGB", (w, h), BG)
    d = ImageDraw.Draw(im)
    d.text((20, 18), title, fill=TXT, font=F(20, True))
    top, right = 70, w - 90
    mv = maxv or max(v for _, v, _ in rows) * 1.08
    X = lambda v: lw + (right - lw) * min(v, mv) / mv
    for v, lab in lines:
        d.line([(X(v), top - 8), (X(v), top + rh * len(rows))], fill=DIM, width=1)
        d.text((X(v) + 4, top - 26), lab, fill=DIM, font=F(14))
    for i, (lab, v, c) in enumerate(rows):
        y = top + i * rh
        d.text((20, y + 3), lab, fill=TXT, font=F(15))
        d.rectangle([lw, y + 4, X(v), y + rh - 4], fill=c)
        d.text((X(v) + 6, y + 3), f"{v:g}{unit}", fill=TXT, font=F(14))
    im.save(path, "WEBP", quality=85)
    print(path, im.size, os.path.getsize(path) // 1024, "KB")


# 1. Arcade games at 4× CPU, pixel ratio 2 (arcade-perf.ts).
rows = []
for line in open(os.path.join(logs, "arcade-dpr2.log")):
    m = re.match(r"(\S+)\s+4×\s+[\d.]+ ms\s+([\d.]+) fps", line)
    if m:
        rows.append((m.group(1), float(m.group(2))))
rows.sort(key=lambda r: r[1])
bars("Arcade games at 4× CPU slowdown (390×844 @2, headless Chromium): frames a second",
     [(n, v, RED if v < 30 else GOLD if v < 50 else OK) for n, v in rows], " fps",
     [(30, "30 fps floor"), (60, "60")], os.path.join(outd, "arcade-fps-4x.webp"), maxv=64)

# 2. The slowest starts (speed-start.ts at 4×).
import json
starts = json.load(open(os.path.join(logs, "start-4x.json")))
names = {}
cat = open("src/lib/duel/catalogue.data.ts").read()
for m in re.finditer(r'^  (\w+): \{ name: "([^"]+)"', cat, re.M):
    names[m.group(1)] = m.group(2).replace("’", "'")
rows = [(names.get(k, k), round(v["stageMs"] / 1000, 1)) for k, v in starts.items() if v.get("stageMs")]
rows.sort(key=lambda r: -r[1])
rows = rows[:20]
bars("Play to playable at 4× CPU, the 20 slowest of 83 games (seconds; the 3-2-1 itself is 3 s)",
     [(n, v, RED if v >= 5 else GOLD) for n, v in rows], " s", [(3, "3-2-1"), (4, "4 s")],
     os.path.join(outd, "slowest-starts-4x.webp"), maxv=7)

# 3. First open on joulz.uk (speed-first-open.ts, medians of the "usable" ranges in the report's section 1 table).
bars("First open on joulz.uk until usable, in a browser (seconds; yardstick 3 s at 4× on Fast 3G)",
     [("Home, normal CPU, fast", 3.9, GOLD), ("Home, 4×, Fast 3G", 10.9, RED), ("Room link, 4×, Fast 3G", 20.5, RED),
      ("Games, 4×, Fast 3G", 21.0, RED), ("Home, 6×, poor link", 32.2, RED), ("Games, 6×, poor link", 62.6, RED)],
     " s", [(3, "3 s yardstick")], os.path.join(outd, "first-open-live.webp"), maxv=66)

# 4. Page switches at 4× CPU (speed-switch.ts, 390×844 @3, fast link; median ms to the new page's content).
rows = []
for line in open(os.path.join(logs, "switch.log")):
    if line.startswith("== "):
        sect = line.strip()
    m = re.match(r"p([12]) (.+?)\s{2,}first ([\d.]+)/", line)
    if m and sect == "== 390@3 4x fast":
        rows.append((("first visit · " if m.group(1) == "1" else "again · ") + m.group(2).strip(), float(m.group(3))))
rows = [r for r in rows if r[1] == r[1]]
rows.sort(key=lambda r: -r[1])
rows = rows[:14]
bars("Page switches at 4× CPU: tap to the first change on screen (ms; yardstick 300 ms)",
     [(n[:44], v, RED if v > 300 else OK) for n, v in rows], " ms", [(300, "300 ms")],
     os.path.join(outd, "page-switches-4x.webp"), maxv=2700)
