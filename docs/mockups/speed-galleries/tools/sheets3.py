"""Round 3 sheets (mockups only). Run from the repo root after shoot.mjs --round=3:

    python3 docs/mockups/speed-galleries/tools/sheets3.py [--round=4] [game ...]

Writes screenshots/speed-galleries/round-<N>/sheet-<game>.png (round 3 by default): today's Normal frame (from the audit) on the LEFT, then
every round 3 frame at 390x844, then the 375x667 shot, each captioned.
"""
import os, sys, re
from PIL import Image, ImageDraw, ImageFont

ROOT = os.getcwd()
SG = os.path.join(ROOT, "docs/mockups/speed-galleries")
ROUND = next((int(a[8:]) for a in sys.argv[1:] if a.startswith("--round=")), 3)
OUT = os.path.join(ROOT, f"screenshots/speed-galleries/round-{ROUND}")
F = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
BG, INK, INK2, SPEED = (12, 12, 18), (245, 245, 247), (189, 189, 204), (255, 138, 61)


def font(n): return ImageFont.truetype(F, n)


def games():
    src = open(os.path.join(SG, f"assets/screens{ROUND}.js"), encoding="utf8").read()
    out = {}
    for g, body in re.findall(r"\n  (\w+): \{\n(.*?)\n  \},", src, re.S):
        title = re.search(r'title: "(.*?)"', body).group(1)
        screens = re.findall(r'\{ id: "(.*?)", q: ".*?", cap: "(.*?)"(, small: true)? \}', body)
        out[g] = (title, screens)
    return out


def wrap(d, text, fnt, width):
    words, lines, cur = text.split(), [], ""
    for wd in words:
        t = (cur + " " + wd).strip()
        if d.textlength(t, font=fnt) <= width: cur = t
        else: lines.append(cur); cur = wd
    return lines + [cur]


def sheet(g, title, screens):
    H, W, pad, cap_h = 844, 390, 28, 96
    today = Image.open(os.path.join(SG, f"assets/today/levels/{g}-normal-390x844.jpg")).convert("RGB")
    today = today.resize((round(today.width * H / today.height), H), Image.LANCZOS)
    cells = [("Today, Normal (from the audit)", today, INK2)]
    for sid, cap, small in screens:
        cells.append((cap, Image.open(os.path.join(OUT, f"{g}-{sid}-390x844.png")).convert("RGB").resize((W, H), Image.LANCZOS), SPEED))
    sm = [(sid, cap) for sid, cap, small in screens if small][0]
    im = Image.open(os.path.join(OUT, f"{g}-{sm[0]}-375x667.png")).convert("RGB").resize((375, 667), Image.LANCZOS)
    cells.append(("375x667: " + sm[1], im, SPEED))
    total = pad + sum(c[1].width + pad for c in cells)
    s = Image.new("RGB", (total, 100 + cap_h + H + pad), BG)
    d = ImageDraw.Draw(s)
    d.text((pad, 26), f"{title}: today on the left, round {ROUND} beside it (390x844, then one 375x667)", font=font(40), fill=INK)
    x = pad
    for cap, im, col in cells:
        for k, line in enumerate(wrap(d, cap, font(19), im.width)[:4]):
            d.text((x, 100 + k * 23), line, font=font(19), fill=col)
        s.paste(im, (x, 100 + cap_h))
        x += im.width + pad
    s.save(os.path.join(OUT, f"sheet-{g}.png"), compress_level=6)


if __name__ == "__main__":
    G = games()
    for g in [a for a in sys.argv[1:] if not a.startswith("--")] or list(G):
        sheet(g, *G[g]); print("sheet:", g)
