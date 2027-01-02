"""Joulz game motifs (stage 12, PR 1): one solid silhouette a game, set B (filled shapes, no outline) on a 24 px grid.

    python3 -I docs/design/game-motifs/motifs.py      writes docs/design/game-motifs/svg/<type>.svg (one file a game)
    bun scripts/game-motifs-build.ts                  turns the SVGs into src/design/game-motifs/motifs.data.ts

Rules (docs/design/game-motifs/README.md): fills only (no stroke, so the share card can draw every part with Path2D), every part
a <path d> in absolute 0-24 coordinates (no transform), drawn inside 1.5-22.5, read at 16 px, no letters or digits. A part may be
even-odd (holes). Lines are drawn as capsules (`cap`), rotated ellipses with the arc's own rotation (`ellipse`). Twelve come from
the motif mock-ups (branch claude/game-icon-mockups, set B), their stroked parts redrawn as fills; Mixed Signals is retired.
"""
import math
import os

HERE = os.path.dirname(os.path.abspath(__file__))


def f(v):
    s = f"{v:.2f}".rstrip("0").rstrip(".")
    return "0" if s in ("-0", "") else s


def pt(x, y):
    return f"{f(x)} {f(y)}"


def rr(x, y, w, h, r=0.0):
    """A rounded rectangle."""
    r = min(r, w / 2, h / 2)
    if r <= 0:
        return f"M{pt(x, y)}H{f(x + w)}V{f(y + h)}H{f(x)}Z"
    return (f"M{pt(x + r, y)}H{f(x + w - r)}A{f(r)} {f(r)} 0 0 1 {pt(x + w, y + r)}V{f(y + h - r)}"
            f"A{f(r)} {f(r)} 0 0 1 {pt(x + w - r, y + h)}H{f(x + r)}A{f(r)} {f(r)} 0 0 1 {pt(x, y + h - r)}"
            f"V{f(y + r)}A{f(r)} {f(r)} 0 0 1 {pt(x + r, y)}Z")


def circ(cx, cy, r):
    return f"M{pt(cx - r, cy)}A{f(r)} {f(r)} 0 1 0 {pt(cx + r, cy)}A{f(r)} {f(r)} 0 1 0 {pt(cx - r, cy)}Z"


def ellipse(cx, cy, rx, ry, deg=0.0):
    a = math.radians(deg)
    dx, dy = rx * math.cos(a), rx * math.sin(a)
    return (f"M{pt(cx - dx, cy - dy)}A{f(rx)} {f(ry)} {f(deg)} 1 0 {pt(cx + dx, cy + dy)}"
            f"A{f(rx)} {f(ry)} {f(deg)} 1 0 {pt(cx - dx, cy - dy)}Z")


def poly(*pts):
    return "M" + "L".join(pt(x, y) for x, y in pts) + "Z"


def cap(x1, y1, x2, y2, r):
    """A capsule: a line from (x1, y1) to (x2, y2), r wide each side, with round ends."""
    L = math.hypot(x2 - x1, y2 - y1)
    nx, ny = -(y2 - y1) / L * r, (x2 - x1) / L * r
    return (f"M{pt(x1 + nx, y1 + ny)}L{pt(x2 + nx, y2 + ny)}A{f(r)} {f(r)} 0 0 0 {pt(x2 - nx, y2 - ny)}"
            f"L{pt(x1 - nx, y1 - ny)}A{f(r)} {f(r)} 0 0 0 {pt(x1 + nx, y1 + ny)}Z")


def bar(x1, y1, x2, y2, r):
    """A straight-ended thick line."""
    L = math.hypot(x2 - x1, y2 - y1)
    nx, ny = -(y2 - y1) / L * r, (x2 - x1) / L * r
    return poly((x1 + nx, y1 + ny), (x2 + nx, y2 + ny), (x2 - nx, y2 - ny), (x1 - nx, y1 - ny))


def rot(points, cx, cy, deg):
    a = math.radians(deg)
    c, s = math.cos(a), math.sin(a)
    return [(cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c) for x, y in points]


def rbox(cx, cy, w, h, deg):
    """A rectangle turned by deg about its centre."""
    return poly(*rot([(cx - w / 2, cy - h / 2), (cx + w / 2, cy - h / 2), (cx + w / 2, cy + h / 2), (cx - w / 2, cy + h / 2)], cx, cy, deg))


def ring(cx, cy, ro, ri):
    return (circ(cx, cy, ro) + circ(cx, cy, ri), True)


def eo(*ds):
    """One even-odd part: the later shapes cut holes in the first."""
    return ("".join(ds), True)


def arcband(cx, cy, R, a0, a1, w, n=24):
    """A band w wide along a circle's arc from a0 to a1 degrees (screen angles, y down)."""
    ang = [math.radians(a0 + (a1 - a0) * i / n) for i in range(n + 1)]
    outer = [(cx + (R + w / 2) * math.cos(a), cy + (R + w / 2) * math.sin(a)) for a in ang]
    inner = [(cx + (R - w / 2) * math.cos(a), cy + (R - w / 2) * math.sin(a)) for a in reversed(ang)]
    return poly(*(outer + inner))


def heart(cx, cy, s):
    """A heart about s wide, centred on (cx, cy)."""
    r = s / 4
    return (f"M{pt(cx, cy + s * .42)}L{pt(cx - s / 2, cy - s * .02)}A{f(r)} {f(r)} 0 0 1 {pt(cx, cy - s * .28)}"
            f"A{f(r)} {f(r)} 0 0 1 {pt(cx + s / 2, cy - s * .02)}Z")


def cog(cx, cy, R, n, deg=0.0):
    """A gear of n square-ish teeth round R (Turntable's gear train)."""
    ro, ri, pts = R + 1.3, R - 0.2, []
    for k in range(n):
        a = math.radians(deg) + k * 2 * math.pi / n
        p = 2 * math.pi / n
        for r, da in ((ri, -0.5), (ri, -0.28), (ro, -0.18), (ro, 0.18), (ri, 0.28)):
            pts.append((cx + r * math.cos(a + da * p), cy + r * math.sin(a + da * p)))
    return poly(*pts)


HEX = "M12 2.5 20.2 7.25v9.5L12 21.5 3.8 16.75v-9.5Z"

# id -> list of parts; a part is a path d (non-zero) or (d, True) for even-odd.
M = {
    # ------------------------------------------------------------------ Word
    "wordsmith": [eo(HEX, circ(12, 12, 4.4)), circ(12, 12, 1.9)],
    "tilegrid": ["M9 3h6v5.5H9Zm0 12.5h6V21H9ZM3 9h5.5v6H3Zm12.5 0H21v6h-5.5ZM9.5 9.5h5v5h-5Z"],
    "wordslide": [rr(2.5, 3.5, 13, 4.6, 1.2), rr(8.5, 9.7, 13, 4.6, 1.2), rr(2.5, 15.9, 13, 4.6, 1.2), poly((3, 12), (6.6, 9.4), (6.6, 14.6))],
    "wordhunt": [circ(5, 5, 2.3), circ(12, 5, 1.5), circ(19, 5, 1.5), circ(5, 12, 1.5), circ(12, 12, 2.3), circ(19, 12, 1.5),
                 circ(5, 19, 1.5), circ(12, 19, 1.5), circ(19, 19, 2.3), cap(5, 5, 12, 12, 1.2), cap(12, 12, 19, 19, 1.2)],
    "wordsearch": [ring(10, 10, 7, 4.6), cap(15.2, 15.2, 20.5, 20.5, 2)],
    "letterwheel": [ring(12, 12, 9.2, 7.2)] + [circ(12 + 8.2 * math.cos(math.radians(a)), 12 + 8.2 * math.sin(math.radians(a)), 2.4)
                                               for a in (-90, -18, 54, 126, 198)] + [circ(12, 12, 2.4)],
    "swapword": [rr(2.5, 2.5, 8.5, 8.5, 1.6), rr(13, 13, 8.5, 8.5, 1.6), cap(13.5, 5.5, 17, 5.5, 1.1), cap(17.8, 6.5, 17.8, 9.5, 1.1),
                 poly((14.5, 9), (21, 9), (17.75, 12.2)), cap(10.5, 18.5, 7, 18.5, 1.1), cap(6.2, 17.5, 6.2, 14.5, 1.1),
                 poly((3, 15), (9.5, 15), (6.25, 11.8))],
    # Word Thief (Dec 2026): a letter tile dropping into the pool, three tiles waiting below it.
    "wordthief": [rr(8.6, 1.5, 6.8, 7.4, 1.4), cap(12, 10.6, 12, 12.2, 1), rr(1.5, 14, 6.4, 7, 1.3), rr(8.8, 14, 6.4, 7, 1.3), rr(16.1, 14, 6.4, 7, 1.3)],
    # ------------------------------------------------------------------ Number
    "target": [eo(circ(12, 12, 10), circ(12, 12, 6.4)), circ(12, 12, 3.4)],
    "numpyramid": [rr(8.8, 3, 6.4, 5, 1), rr(5.4, 9.5, 6.4, 5, 1), rr(12.2, 9.5, 6.4, 5, 1), rr(2, 16, 6.4, 5, 1), rr(8.8, 16, 6.4, 5, 1), rr(15.6, 16, 6.4, 5, 1)],
    "kakuro": [eo(rr(2.5, 2.5, 19, 19, 2.5), poly((4.5, 5.6), (4.5, 10.8), (9.7, 10.8)), poly((5.6, 4.5), (10.8, 4.5), (10.8, 9.7)),
                  rr(13.2, 4.5, 6.3, 6.3, .8), rr(4.5, 13.2, 6.3, 6.3, .8), rr(13.2, 13.2, 6.3, 6.3, .8))],
    # Who Blows First (27 Dec 2026): four round bombs on their rack, one of them going off.
    "blowfirst": [circ(6.6, 7, 4.4), circ(6.6, 17.4, 4.4), circ(17.2, 17.4, 4.4), poly(*[(17.2 + (5.4 if k % 2 == 0 else 2.5) * math.sin(k * math.pi / 8), 7 - (5.4 if k % 2 == 0 else 2.5) * math.cos(k * math.pi / 8)) for k in range(16)])],
    # ------------------------------------------------------------------ Speed
    "reaction": [poly((14.5, 1.8), (5, 13.5), (11, 13.5), (9, 22.2), (19, 10), (13, 10))],
    "chain": [eo(cap(5.4, 15.4, 10.4, 10.4, 3.6), cap(5.4, 15.4, 10.4, 10.4, 1.6)), eo(cap(13.6, 13.6, 18.6, 8.6, 3.6), cap(13.6, 13.6, 18.6, 8.6, 1.6)),
              cap(9.6, 13.4, 14.4, 10.6, 1.5)],
    "whack": [rbox(9.5, 7.5, 13, 6.6, -40), cap(12.5, 11, 19.5, 19.5, 1.5), "M3 20.5a4.5 2 0 0 1 9 0Z"],
    "tendrop": [rr(3, 15, 5.6, 5.6, 1), rr(9.2, 15, 5.6, 5.6, 1), rr(15.4, 15, 5.6, 5.6, 1), rr(9.2, 8.8, 5.6, 5.6, 1), rr(15.4, 2.5, 5.6, 5.6, 1),
                cap(4.5, 3.5, 4.5, 9, .9), cap(8, 2.5, 8, 6, .9)],
    # Snap (Dec 2026): two cards on the pile, the new one landing over the last.
    "snap": [eo(rbox(8, 12.5, 9.6, 14, -12), rbox(8, 12.5, 6.4, 10.8, -12)), rr(11, 4.5, 10, 15, 1.6)],
    # Trio (Dec 2026): three cards side by side, each with a wedge cut through it: one set of three.
    "trio": [eo(rr(1, 6, 6.6, 12, 1.2), poly((4.3, 9), (6.3, 15), (2.3, 15))),
             eo(rr(8.7, 4, 6.6, 12, 1.2), poly((12, 7), (14, 13), (10, 13))),
             eo(rr(16.4, 6, 6.6, 12, 1.2), poly((19.7, 9), (21.7, 15), (17.7, 15)))],
    "clayshoot": [eo(ellipse(14.5, 9.5, 8, 4.5, -24), ellipse(14.5, 9.5, 3.4, 1.8, -24)), rr(3, 15.4, 5.6, 2.2, 1.1), rr(5.5, 19.4, 6, 2.2, 1.1)],
    # ------------------------------------------------------------------ Attention
    "symscan": [eo("M1.6 12C4.5 6.9 8 4.5 12 4.5s7.5 2.4 10.4 7.5c-2.9 5.1-6.4 7.5-10.4 7.5S4.5 17.1 1.6 12Z", circ(12, 12, 3.4)), circ(12, 12, 1.7)],
    "countup": [rr(3, 4, 2.4, 16, 1.2), rr(7.4, 4, 2.4, 16, 1.2), rr(11.8, 4, 2.4, 16, 1.2), rr(16.2, 4, 2.4, 16, 1.2), cap(3, 17.2, 21, 6.8, 1.3)],
    "maze": [rr(2.5, 2.5, 19, 2.4, 1), rr(2.5, 2.5, 2.4, 13, 1), rr(2.5, 19.1, 19, 2.4, 1), rr(19.1, 8.5, 2.4, 13, 1),
             rr(7, 7, 2.4, 10, 1), rr(7, 7, 9, 2.4, 1), rr(11.4, 11.4, 2.4, 8, 1), rr(14.6, 7, 2.4, 8.6, 1)],
    "bomb": [circ(10.5, 14, 7.5), rbox(15.4, 7.4, 4.2, 3.6, 45), "M16.8 5.2c1-2 2.6-2.8 4.6-2.2l-.5 1.5c-1.2-.4-2.1.1-2.7 1.4Z",
             circ(21.2, 3.2, 1.3), eo(circ(8, 11.5, 2.2), circ(8, 11.5, 1.2))],
    # ------------------------------------------------------------------ Pattern
    "pipes": [rr(2.5, 14.8, 9.5, 4.4, .4), rr(9.4, 6.5, 4.4, 12.7, .4), rr(9.4, 6.5, 11, 4.4, .4), rr(1.8, 13.3, 2.4, 7.4, .8), rr(19.8, 5, 2.4, 7.4, .8)],
    "flow": [circ(5, 5.5, 3), circ(19, 18.5, 3), cap(5, 5.5, 5, 12, 1.4), cap(5, 12, 19, 12, 1.4), cap(19, 12, 19, 18.5, 1.4),
             circ(19, 5.5, 2.4), circ(13.5, 5.5, 2.4), cap(13.5, 5.5, 19, 5.5, 1.1), circ(5, 18.5, 2.4), circ(10.5, 18.5, 2.4), cap(5, 18.5, 10.5, 18.5, 1.1)],
    "iceslide": [rr(19.5, 3, 2.5, 18, 1.2), circ(13.5, 12, 4.8), cap(2.5, 8.5, 6.5, 8.5, .9), cap(1.8, 12, 6.2, 12, .9), cap(2.5, 15.5, 6.5, 15.5, .9)],
    "push": [eo(rr(9, 6, 13, 13, 1.6), rr(11.2, 8.2, 8.6, 8.6, .6)), bar(11.4, 16.6, 19.6, 8.4, 1.1), rr(1.8, 10.8, 5, 3.4, 1), poly((6.3, 8.6), (8.6, 12.5), (6.3, 16.4))],
    "laser": [cap(3.5, 15, 12.5, 15, 1.3), cap(12.5, 15, 12.5, 4.5, 1.3), rbox(13.5, 16, 9, 2.6, 45), poly((12.5, 1.5), (15.8, 4.8), (12.5, 8.1), (9.2, 4.8)),
              circ(3.4, 15, 1.8)],
    "rings": [eo(cog(8.6, 9, 5.6, 9), circ(8.6, 9, 2.2)), eo(cog(17.4, 17, 3.4, 6, 30), circ(17.4, 17, 1.2))],
    "gravity": [eo(poly((12, 1.5), (22.5, 12), (12, 22.5), (1.5, 12)), poly((12, 5), (19, 12), (12, 19), (5, 12))), circ(12, 15.5, 2.4)],
    # ------------------------------------------------------------------ Logic
    "tower": [rr(10.9, 3, 2.2, 15, 1), rr(1.8, 19, 20.4, 2.4, 1), rr(4, 15, 16, 3.3, 1.4), rr(6, 11, 12, 3.3, 1.4), rr(8.2, 7, 7.6, 3.3, 1.4)],
    "tubes": [eo(cap(7.5, 4.5, 7.5, 18.5, 3.5), rr(4, 10.4, 7, .9)), rr(3, 2.5, 9, 2, 1), eo(cap(16.5, 4.5, 16.5, 18.5, 3.5), rr(13, 13.2, 7, .9), rr(13, 4.5, 7, 3.8)), rr(12, 2.5, 9, 2, 1)],
    "nonogram": [rr(x * 2.9 + 2.1, y * 2.9 + 3.6, 2.4, 2.4, .35) for y, row in enumerate(["0110110", "1111111", "1111111", "0111110", "0011100", "0001000"]) for x, c in enumerate(row) if c == "1"],
    "flood": [rr(2.5, 13, 5.6, 5.6, .9), rr(2.5, 6.4, 5.6, 5.6, .9), rr(9.1, 13, 5.6, 5.6, .9), "M17.5 2.5c2.6 3.3 4.2 5.6 4.2 7.5a4.2 4.2 0 0 1-8.4 0c0-1.9 1.6-4.2 4.2-7.5Z",
              rr(15.7, 15.5, 5.6, 5.6, .9)],
    "minesweeper": [eo(circ(12, 12, 5.8), circ(10, 10, 1.4))] + [cap(12 + 5 * math.cos(math.radians(a)), 12 + 5 * math.sin(math.radians(a)),
                                                                   12 + 9.5 * math.cos(math.radians(a)), 12 + 9.5 * math.sin(math.radians(a)), 1.2) for a in range(0, 360, 45)],
    "tents": [eo(poly((9, 4), (16.5, 20), (1.5, 20)), poly((9, 13), (11.6, 20), (6.4, 20))), circ(18.5, 8.5, 4), rr(17.6, 11, 1.8, 9, .6), rr(1, 20, 22, 1.8, .9)],
    "lightup": [circ(12, 9.5, 6.8), rr(8.8, 15, 6.4, 2.6, .8), rr(9.2, 18.4, 5.6, 2, .8), rr(10.4, 20.8, 3.2, 1.6, .8)],
    "trail": [circ(5, 19, 2.8), cap(5, 19, 5, 5, 1.3), cap(5, 5, 12, 5, 1.3), cap(12, 5, 12, 19, 1.3), cap(12, 19, 19, 19, 1.3), cap(19, 19, 19, 6.5, 1.3), poly((19, 2.3), (22.4, 7.6), (15.6, 7.6))],
    "fences": [eo(poly((2.5, 2.5), (14, 2.5), (14, 8), (21.5, 8), (21.5, 21.5), (8, 21.5), (8, 14), (2.5, 14)), poly((4.8, 4.8), (11.7, 4.8), (11.7, 10.3), (19.2, 10.3), (19.2, 19.2), (10.3, 19.2), (10.3, 11.7), (4.8, 11.7))),
               circ(8.2, 8.2, 1.4), circ(14.8, 14.8, 1.4)],
    "fillomino": [poly((2.5, 2.5), (14.2, 2.5), (14.2, 8.2), (8.2, 8.2), (8.2, 14.2), (2.5, 14.2)), poly((15.8, 2.5), (21.5, 2.5), (21.5, 14.2), (15.8, 14.2)),
                  poly((9.8, 9.8), (14.2, 9.8), (14.2, 15.8), (21.5, 15.8), (21.5, 21.5), (9.8, 21.5)), rr(2.5, 15.8, 5.7, 5.7, 0)],
    "bridges": [circ(5.5, 5.5, 3.5), circ(18.5, 5.5, 3.5), circ(5.5, 18.5, 3.5), rr(8, 3.8, 8, 1.2, .3), rr(8, 6, 8, 1.2, .3), rr(4.9, 8, 1.2, 8, .3)],
    # ------------------------------------------------------------------ Retro
    "breaker": [rr(2, 2.5, 6, 3, .5), rr(9, 2.5, 6, 3, .5), rr(16, 2.5, 6, 3, .5), rr(5.5, 6.5, 6, 3, .5), rr(12.5, 6.5, 6, 3, .5), circ(14, 14, 2.1), rr(5.5, 18.8, 11, 2.6, 1.3)],
    "pinball": [poly((2.5, 15.5), (4, 13.5), (15.5, 18.5), (14.5, 20.5)), circ(3.3, 14.5, 1.9), circ(16.5, 8, 4.5), circ(7, 6, 2)],
    "blockfall": [rr(7.4, 2.2, 4.6, 4.6, .5), rr(2.6, 7, 4.6, 4.6, .5), rr(7.4, 7, 4.6, 4.6, .5), rr(12.2, 7, 4.6, 4.6, .5),
                  rr(2.6, 16.8, 4.6, 4.6, .5), rr(7.4, 16.8, 4.6, 4.6, .5), rr(16.9, 12, 4.6, 4.6, .5), rr(16.9, 16.8, 4.6, 4.6, .5), rr(12.2, 16.8, 4.6, 4.6, .5)],
    "beat": [circ(7, 18, 3.6), rr(9.2, 3, 2.2, 15.5, .8), "M11.4 3c2.8 1.2 6.8 2.6 6.8 6.2 0 1.5-.6 2.6-1.4 3.4.3-3.1-2.4-4.4-5.4-5.2Z"],
    "snake": [circ(16.5, 7.5, 5), poly((12.4, 10.2), (2, 21.5), (19.2, 11.5)), circ(6.5, 4.5, 1), circ(4, 9, .8), circ(21, 17, .9)],
    "cross": [eo(circ(12, 10, 8), rr(6.8, 6.6, 10.4, 6, 3)), rr(7, 17, 10, 5, 2), rr(18.6, 9.5, 3, 7, 1)],
    "wavefront": [poly((12, 6), (20, 19), (15, 16.5), (12, 20.5), (9, 16.5), (4, 19)), rr(11, 1.5, 2, 3.2, 1)],
    "burst": [circ(9.5, 13.5, 6), circ(18.5, 6, 2.8), circ(19.5, 17, 2), cap(15.2, 9.6, 16.7, 8.1, .7), cap(16, 15.3, 17.6, 16, .6)],
    # ------------------------------------------------------------------ Action
    "skyline": [rr(4, 16.5, 14, 5, .8), rr(6, 11, 12, 5, .8), rr(8.5, 5.5, 11, 5, .8), rr(13, 1.5, 1.5, 3.5, .4), rr(10, 1.5, 7.5, 1.4, .5)],
    "ricochet": ["M14 2.5a9.5 9.5 0 1 0 7.6 15.2A8 8 0 0 1 14 2.5Z", rr(1.5, 18.5, 3, 4, .5)],
    "bastion": [rr(2, 15, 20, 5.5, 2.75), rr(4.5, 10, 13, 5.6, 1.5), rr(7.5, 6.5, 7, 4, 1.5), rr(14, 7.4, 8.5, 1.8, .8)],
    # The Divide (Joulz, 19 Dec 2026): a field's frame, your land in its corner and the trail looping out to the spark.
    "divide": [eo(rr(2, 2, 20, 20, 2), rr(4.2, 4.2, 15.6, 15.6, 1)), rr(4.2, 12, 8, 7.8, .6), rr(11.2, 6.4, 1.8, 11.4, .9), rr(11.2, 6.4, 6, 1.8, .9), circ(17.4, 7.3, 2.6)],
    # One Bolt (Action, 27 Dec 2026): one bolt struck from robot to robot.
    "onebolt": [poly((15.6, 1.8), (5, 13.4), (11, 13.4), (8.2, 22.2), (19, 10.4), (13, 10.4)), circ(4.7, 5.2, 3), circ(19.4, 18.4, 3)],
    "orbit": [circ(11, 13, 5.2), eo(ellipse(12, 12, 10.5, 4, -25), ellipse(12, 12, 8.6, 2.5, -25)), poly((19.5, 2), (22.5, 5), (18.5, 6.2))],
    # The Storm (Joulz, 18 Dec 2026): a storm cloud with a bolt striking down from it.
    "storm": [circ(8, 8.5, 4.2), circ(14, 6.8, 5.2), circ(18.4, 9.6, 3.4), rr(4, 9, 17.8, 4, 2), poly((12.6, 13.6), (9, 18.4), (11.8, 18.4), (9.6, 22.5), (15.4, 16.6), (12.6, 16.6), (14.6, 13.6))],
    # Charge & Bank (Joulz, 18 Dec 2026): a battery being charged, a bolt on its face.
    "chargebank": [eo(rr(2.5, 6, 17, 12, 2), rr(4.6, 8.1, 12.8, 7.8, .8)), rr(19.8, 9.5, 2.2, 5, .8), poly((11.6, 8.6), (7.2, 12.6), (10.4, 12.6), (8.8, 15.4), (13.6, 11.2), (10.6, 11.2), (12.2, 8.6))],
    # Circuit Duel (Joulz, 18 Dec 2026): a wire tile, a corner and a straight joined, the pulse at the joint.
    "circuit": [eo(rr(2, 2, 20, 20, 3), rr(3.8, 3.8, 16.4, 16.4, 2)), rr(10.6, 2, 2.8, 11.4, 1.2), rr(10.6, 10.6, 11.4, 2.8, 1.2), rr(2, 15.6, 9.6, 2.8, 1.2), circ(12, 12, 3)],
    "swing": [rr(2, 1.5, 20, 2, 1), circ(7, 4, 1.8), cap(7, 4, 16, 15, .9), circ(17, 16.5, 3.6), cap(15.5, 20, 14, 22.2, .9), cap(18.6, 20, 20.4, 22, .9)],
    # Stampede (27 Dec 2026): two gates side by side over the road, and the squad running at the line between them.
    "stampede": [eo(rr(1.8, 2.4, 9.6, 8, 1), rr(3.6, 4.2, 6, 6.2, .3)), eo(rr(12.6, 2.4, 9.6, 8, 1), rr(14.4, 4.2, 6, 6.2, .3)),
                 *[circ(x, y, 1.75) for x, y in ((12, 13), (8.2, 15), (15.8, 15), (4.6, 18), (12, 17.4), (19.4, 18), (8.4, 20.4), (15.6, 20.4))]],
    # ------------------------------------------------------------------ Strategy
    "matchup": [eo(poly((6.5, 3.5), (17.5, 3.5), (22, 9), (12, 21.5), (2, 9)), poly((8, 9.6), (16, 9.6), (12, 17.4)), poly((7.6, 5), (9.2, 5), (6.6, 8.2), (4.6, 8.2)))],
    "bubble": [circ(5.5, 5.5, 3.2), circ(12, 5.5, 3.2), circ(18.5, 5.5, 3.2), circ(8.75, 11, 3.2), circ(15.25, 11, 3.2), circ(12, 19.8, 2.6), poly((12, 15.6), (9.6, 18), (14.4, 18))],
    "inkbridge": [eo("M1.5 18a10.5 10.5 0 0 1 21 0Z", "M5.5 18a6.5 6.5 0 0 1 13 0Z"), circ(12, 17.5, 2.2), rr(1.5, 19.5, 21, 2, 1)],
    # ------------------------------------------------------------------ Cards & Board
    "freecell": [rr(4.5, 2, 15, 4.6, 1.4), rr(4.5, 7.4, 15, 4.6, 1.4), eo(rr(4.5, 12.8, 15, 9.2, 1.6), poly((12, 14.6), (14.6, 17.4), (12, 20.2), (9.4, 17.4)))],
    # Hit Me (Cards & Board, 27 Dec 2026): a card with its shot going up at a ship.
    "hitme": [eo(rr(7, 10.6, 10, 11.9, 1.6), poly((12, 12.6), (14.6, 16.5), (12, 20.4), (9.4, 16.5))), rr(11, 6.6, 2, 3.2, .8), poly((12, 1.6), (15, 3.4), (21, 2.4), (18.6, 6), (13.6, 6), (12, 5.2), (10.4, 6), (5.4, 6), (3, 2.4), (9, 3.4))],
    "tripeaks": [poly((1.5, 21), (8, 6), (12, 13.5), (16, 6), (22.5, 21)), rr(5.5, 2, 5, 6.5, 1)],
    "fivehands": [eo(rbox(12 + 10 * math.sin(math.radians(a)), 23 - 10 * math.cos(math.radians(a)), 6, 11, a), poly((12, 9), (13.8, 13), (12, 17), (10.2, 13))) if a == 0 else rbox(12 + 10 * math.sin(math.radians(a)), 23 - 10 * math.cos(math.radians(a)), 6, 11, a) for a in (-30, -15, 0, 15, 30)],
    # ------------------------------------------------------------------ Sports
    "racing": [eo(rr(5, 3, 16, 11, 1), rr(5, 3, 4, 3.67), rr(13, 3, 4, 3.67), rr(9, 6.67, 4, 3.67), rr(17, 6.67, 4, 3.67), rr(5, 10.34, 4, 3.66), rr(13, 10.34, 4, 3.66)),
               rr(3, 3, 2, 18.5, 1)],
    "minigolf": [rr(11, 2, 1.8, 16.5, .6), poly((12.8, 2.2), (20.5, 5.4), (12.8, 8.6)), ellipse(11.9, 19.5, 5.5, 1.6), circ(5, 16.5, 2.3)],
    "curling": ["M3 15a9 5.2 0 0 1 18 0v2a9 3.3 0 0 1-18 0Z", rr(10.5, 4.5, 3, 6.5, 1), cap(11.5, 5, 18.5, 5, 1.5)],
    # Downhill: a gate (two poles and its panel) and the skier's two tracks curving through it.
    "downhill": [rr(4, 2, 1.6, 13, .6), rr(12.4, 2, 1.6, 13, .6), rr(5.6, 3, 6.8, 5, .8), arcband(1.5, 22, 14, -62, -8, .9), arcband(4.5, 22, 14, -62, -8, .9)],
    # Slipstream: a track bike from the side (two wheels, the frame and the rider crouched on it) with the slipstream's
    # three streaks of air trailing behind.
    "slipstream": [ring(10.2, 17.2, 3.6, 2.3), ring(19.2, 17.2, 3.6, 2.3), bar(10.2, 17.2, 14.2, 11.6, .7), bar(14.2, 11.6, 19.2, 17.2, .7),
                   cap(12.4, 10.6, 18.6, 8.6, 1.5), circ(20.4, 7.6, 1.7), cap(1.8, 8.6, 7.4, 8.6, .75), cap(1.8, 12.6, 8.4, 12.6, .75), cap(2.6, 16.6, 5.4, 16.6, .75)],
    # Puck Rush (Dec 2026): the goal mouth at the top, the puck flying at it, your mallet (a ring round its knob) below.
    # All-Rounder (2 Jan 2027): the signed mark of the December drawings, five events as five bars, the vault the tallest but one.
    "allrounder": ["M2 14.5h3V22H2zM6.6 10h3v12h-3zM11.1 3.5h3V22h-3zM15.7 8h3v14h-3zM20.2 12.5h2.3V22h-2.3z"],
    "puckrush": [rr(6, 1.8, 12, 2.2, 1.1), circ(15.5, 10, 3), eo(circ(8.5, 17, 5), circ(8.5, 17, 2.7)), circ(8.5, 17, 1.5)],
    # Vertigo (24 Dec 2026): the big ball and its two tilted bands, rolling over the stone path's slabs.
    "vertigo": [eo(circ(12, 9.4, 7.4), cap(7.9, 5.9, 13.7, 14.3, .6), cap(10.3, 4.5, 16.1, 12.9, .6)),
                poly((1.6, 22.4), (7.6, 22.4), (8.6, 18), (4, 18)), poly((9, 22.4), (15, 22.4), (14, 18), (10, 18)), poly((16.4, 22.4), (22.4, 22.4), (20, 18), (15.4, 18))],
}

# ---------------------------------------------------------------- Redrawn on Joe's review of #579 (4 Dec 2026): each must read as
# its game at a glance, and none may look like another at 16 px.

# Cue Ball: the rack (ten balls in four rows) and the cue ball below it.
M["pool"] = [circ(12 + (i - r / 2) * 4.3, 3.6 + r * 3.75, 2.05) for r in range(4) for i in range(r + 1)] + [circ(12, 20.6, 2.05)]
# Home Run: the bat mid-swing meeting the baseball, its two seams cut.
M["homerun"] = [poly(*rot([(2.4, 10.9), (8, 10.7), (17.2, 9.7), (17.2, 14.3), (8, 13.3), (2.4, 13.1)], 10, 12, -38)),
                circ(*rot([(1.9, 12)], 10, 12, -38)[0], 1.7),
                eo(circ(18, 6, 4), arcband(12.6, 6, 4.4, -40, 40, .8), arcband(23.4, 6, 4.4, 140, 220, .8))]
# Roofbound: the runner upside down mid-flip over a spike pit between two roofs, the flip's arc over him.
def _runner(x, y):
    return rot([(x, y)], 12, 9, 35)[0]
M["flip"] = [rr(1.5, 17, 6.5, 5.5, .6), rr(16, 17, 6.5, 5.5, .6), poly((8.3, 22.5), (9.8, 18.6), (11.3, 22.5)),
             poly((11.3, 22.5), (12.8, 18.6), (14.3, 22.5)), poly((14.3, 22.5), (15.6, 19.2), (15.6, 22.5)),
             circ(*_runner(12, 13.7), 1.9), cap(*_runner(12, 11.4), *_runner(12, 7.6), 1.45),
             cap(*_runner(12, 7.6), *_runner(9.6, 4.2), 1.1), cap(*_runner(12, 7.6), *_runner(14.6, 4.6), 1.1),
             cap(*_runner(12, 10.6), *_runner(9.2, 12.4), .95), cap(*_runner(12, 10.6), *_runner(14.8, 12.4), .95),
             arcband(12, 11.2, 9, 205, 290, 1.1), poly((14.8, 1.4), (17.8, 3), (14.6, 4.4))]
# Double Take: the same picture twice, the second's difference circled.
def _picture(x):
    return [rr(x, 5, 9.6, 12.5, 1.6), poly((x + 1.4, 16), (x + 4.4, 10.6), (x + 6.4, 13.4), (x + 7.4, 12.2), (x + 8.4, 16))]
M["spotdiff"] = [eo(*_picture(1.6), circ(7.8, 8.4, 1.4)), eo(*_picture(12.8), circ(19, 8.4, 3.3), circ(19, 8.4, 2.2))]
# Matchmaker: two cards fanned, the same heart on both.
M["pairmatch"] = [eo(rbox(8, 12.6, 9, 13, -12), heart(8.1, 12.6, 4.8)), eo(rbox(16, 11.4, 9, 13, 12), heart(15.9, 11.4, 4.8))]
# Codebreaker: a try of three glass pegs over its marks, a bead (right place) and a ring (wrong place).
M["codebreaker"] = [circ(4.6, 8, 3.4), circ(12, 8, 3.4), circ(19.4, 8, 3.4), circ(7.6, 17.6, 2.9), ring(16.4, 17.6, 3.1, 1.6)]
# Blueprint: one isometric cube, its lit top and two sides (the build's ice cube; the mockup's motif).
M["blueprint"] = [poly((12, 2.2), (21.6, 7.4), (12, 12.6), (2.4, 7.4)), poly((2.4, 9.6), (11, 14.4), (11, 23.2), (2.4, 18.4)), poly((21.6, 9.6), (13, 14.4), (13, 23.2), (21.6, 18.4))]
# Untangle: four beads on threads, two of them crossing (the tangle the player undoes), under one straight thread.
M["untangle"] = [cap(5, 5.6, 19, 5.6, 1.05), cap(5, 5.6, 19, 18.6, 1.05), cap(19, 5.6, 5, 18.6, 1.05), circ(5, 5.6, 3), circ(19, 5.6, 3), circ(5, 18.6, 3), circ(19, 18.6, 3)]
# Thirteen: a pyramid of playing cards, each with its pip (portrait cards, so never Integer Pyramid's stones).
def _card(x, y, pip):
    w, h = 5.2, 6.7
    cx, cy = x + w / 2, y + h / 2
    pips = {"d": poly((cx, cy - 1.9), (cx + 1.4, cy), (cx, cy + 1.9), (cx - 1.4, cy)), "h": heart(cx, cy, 2.9), "c": circ(cx, cy, 1.3)}
    return eo(rr(x, y, w, h, .9), pips[pip])
M["pyramid"] = [_card(9.4, 1.5, "h"), _card(6.4, 8.6, "d"), _card(12.4, 8.6, "c"), _card(3.4, 15.7, "d"), _card(9.4, 15.7, "h"), _card(15.4, 15.7, "c")]
# Mahjong Solitaire: a stack of tiles, one raised on a row of three, each face over its edge, dots and bamboo cut.
def _tile(x, y, sym, w=5.7, h=6.6):
    cx = x + w / 2
    syms = {"dot": [circ(cx, y + h / 2, 1.3)], "bam": [cap(cx - 1.1, y + 1.7, cx - 1.1, y + h - 1.7, .45), cap(cx + 1.1, y + 1.7, cx + 1.1, y + h - 1.7, .45)]}
    return [eo(rr(x, y, w, h, 1), *syms[sym]), rr(x, y + h + .6, w, 1.7, .6)]
M["mahjong"] = _tile(9.15, 2, "bam") + _tile(2.6, 12.3, "dot") + _tile(9.15, 12.3, "bam") + _tile(15.7, 12.3, "dot")
# Strikeout: a word's letter tiles over its blanks, one tile struck out.
M["strikeout"] = ([rr(2, 4, 5.8, 6.2, 1.1), rr(9.1, 4, 5.8, 6.2, 1.1), eo(rr(16.2, 4, 5.8, 6.2, 1.1), bar(17.5, 5.3, 20.7, 8.9, .55), bar(20.7, 5.3, 17.5, 8.9, .55))]
                  + [rr(2 + i * 5.1, y, 3.9, 1.6, .6) for y in (13.6, 18.6) for i in range(4)])
# Top Bins: the goal, its net, and the ball in the top corner.
_net = []
for b in range(12):
    for a in range(8):
        cx, cy = 5.3 + 2.4 * a + (b % 2) * 1.2, 7.4 + 1.2 * b
        if cx + .88 < 19.4 and cy + .88 < 20.3 and cx - .88 > 4.6 and cy - .88 > 6.6 and math.hypot(cx - 16, cy - 9.9) > 4.1:
            _net.append(poly((cx, cy - .88), (cx + .88, cy), (cx, cy + .88), (cx - .88, cy)))
M["freekick"] = [eo(rr(2, 4, 20, 16.5, .8), rr(3.6, 5.6, 16.8, 14.9, .3)), eo(rr(4.4, 6.4, 15.2, 14.1, .2), *_net, circ(16, 9.9, 3.7)),
                 circ(16, 9.9, 2.8), rr(1, 20.5, 22, 1.5, .7)]
# Rally: a rally across the court, two paddles either side of the dashed centre line and the ball between them
# (redrawn 4 Dec 2026, Joe's polish list: the paddle and trail didn't read as Rally at 16 px; Breaker has the bricks).
M["rally"] = [rr(3, 18.6, 11, 3, 1.5), rr(10, 2.4, 11, 3, 1.5),
              rr(2, 11.2, 3.4, 1.6, .8), rr(7.6, 11.2, 3.4, 1.6, .8), rr(13.2, 11.2, 3.4, 1.6, .8), rr(18.8, 11.2, 3.4, 1.6, .8),
              circ(16.2, 16.2, 2.4)]
# Gridlock: sliding blocks on the board, the key block's row open to the way out.
M["unblock"] = ["M3 1.5h14.5a1.5 1.5 0 0 1 1.5 1.5V8.6h-2V3.5H4.5v17h12.5V15.4h2V21a1.5 1.5 0 0 1-1.5 1.5H3A1.5 1.5 0 0 1 1.5 21V3A1.5 1.5 0 0 1 3 1.5Z",
                rr(5.8, 9.6, 9.6, 4.8, 1), rr(5.8, 4.6, 4.4, 4.4, .7), rr(10.9, 15.6, 4.6, 4.4, .7), poly((17.4, 9.2), (22.6, 12), (17.4, 14.8))]
# Tessellate: pieces fitted in a square, the last one lifted out over its gap.
M["blockparty"] = [rr(2, 15.8, 13.1, 6.2, .8), rr(15.8, 9.2, 6.2, 12.8, .8), rr(2, 9.2, 6.2, 5.9, .8), eo(rr(8.9, 9.2, 6.2, 5.9, .8), rr(9.9, 10.2, 4.2, 3.9, .3)),
                   poly((9.6, 1.4), (19.6, 1.4), (19.6, 4.6), (16.2, 4.6), (16.2, 7.6), (13, 7.6), (13, 4.6), (9.6, 4.6))]
# Shikaku: the square cut into rectangles, one clue dot in each.
M["shikaku"] = [eo(rr(2.5, 2.5, 8.5, 11, 1.4), circ(6.75, 8, 1.4)), eo(rr(12.5, 2.5, 9, 5.5, 1.4), circ(17, 5.25, 1.4)),
                eo(rr(12.5, 9.5, 9, 12, 1.4), circ(17, 15.5, 1.4)), eo(rr(2.5, 15, 8.5, 6.5, 1.4), circ(6.75, 18.25, 1.4))]
# Box Six: the board's frame and box lines (two by three boxes), a few cells filled in.
M["sudoku"] = [eo(rr(2, 2, 20, 20, 2), rr(4, 4, 16, 16, .6)), rr(11.2, 3, 1.6, 18, 0), rr(3, 8.6, 18, 1.4, 0), rr(3, 14, 18, 1.4, 0),
               rr(5.4, 5.4, 2.4, 2.2, .3), rr(14.6, 10.6, 2.4, 2.4, .3), rr(8, 16.6, 2.4, 2.2, .3), rr(16.2, 16.6, 2.4, 2.2, .3)]
# Cryptogrid: a crossword's grid, white cells cut from black, a few black squares.
M["codeword"] = [eo(rr(2.2, 2.2, 19.6, 19.6, 1.6), *[rr(3.2 + x * 3.6, 3.2 + y * 3.6, 2.9, 2.9, .3)
                  for y, row in enumerate(["....#", ".#.#.", ".....", ".#.#.", "#...."]) for x, c in enumerate(row) if c == "."])]

# Crowns (17 Dec 2026): a crown over a band, a gem cut in the band, on a corner of the board.
M["queens"] = [poly((3, 17), (3, 6.5), (7.6, 11), (12, 3.5), (16.4, 11), (21, 6.5), (21, 17)), circ(3, 5.6, 1.6), circ(12, 2.6, 1.6),
               circ(21, 5.6, 1.6), eo(rr(3, 18.4, 18, 3.6, .8), poly((12, 18.9), (13.4, 20.2), (12, 21.5), (10.6, 20.2)))]
# Common Ground (17 Dec 2026): two round cards overlapping a little, the same star cut in each.
def _star(cx, cy, ro, ri):
    return poly(*[(cx + (ro if i % 2 == 0 else ri) * math.cos(math.radians(-90 + 36 * i)),
                   cy + (ro if i % 2 == 0 else ri) * math.sin(math.radians(-90 + 36 * i))) for i in range(10)])
M["commonground"] = [eo(circ(7.6, 9.2, 6.1), _star(7.6, 9.4, 3.4, 1.4)), eo(circ(16.4, 14.8, 6.1), _star(16.4, 15, 3.4, 1.4))]
# Rummy Rush (Dec 2026): a meld laid as a tagged spread, three cards of a run side by side on the felt, a pip on each,
# the tag bar over them (upright cards in a row, so never Five Hands' fan or Matchmaker's pair).
def _meldcard(x):
    w, h = 6.2, 12.6
    cx, cy = x + w / 2, 12.3
    return eo(rr(x, 6, w, h, 1.1), poly((cx, cy - 2.3), (cx + 1.7, cy), (cx, cy + 2.3), (cx - 1.7, cy)))
M["rummy"] = [rr(2, 2, 20, 2.2, 1.1), _meldcard(2), _meldcard(8.9), _meldcard(15.8), rr(4, 20.4, 16, 1.6, .8)]
# Night Shift: a guard's torch, its beam widening across the floor, the battery cut out of the light.
M["nightshift"] = [rr(1.5, 9.4, 5.2, 5.2, .9), eo(poly((7.4, 10.4), (22, 3.6), (22, 20.4), (7.4, 13.6)), rr(13.2, 9.2, 4.6, 6.8, .7),
                                                                                                    rr(14.6, 8.2, 1.8, 1.0, .2))]
# Round Trip (Dec 2026, the gallery's round-3 motif): one loop through five towns, the towns as dots.
_RT = [(5.1, 8.6), (12, 3.9), (20.1, 8.1), (18.4, 18.9), (7.7, 19.7)]
M["roundtrip"] = [cap(*_RT[i], *_RT[(i + 1) % 5], 0.95) for i in range(5)] + [circ(x, y, 2.4) for x, y in _RT]
# True Colours (Dec 2026, the gallery's round-3 motif): a card with a diamond and a dot on it.
M["truecolours"] = [eo(rr(2.5, 5.5, 19, 13, 2.6), rr(4.3, 7.3, 15.4, 9.4, 1.2)), poly((8.6, 8), (11.8, 12), (8.6, 16), (5.4, 12)), circ(16.1, 12, 2.3)]
# Landing Lights (Dec 2026, the gallery's round-3 motif): a plane banking in over its dotted path.
_LL_PLANE = [(21.5, 4.5), (22.6, 4.0), (23.1, 5.1), (21, 9.6), (24.2, 15.0), (22.9, 15.9), (18.5, 11.9), (15.6, 14.7), (16.2, 17.3), (15.1, 18.1),
             (13.3, 15.4), (10.6, 13.6), (11.4, 12.5), (14.0, 13.1), (16.8, 10.2), (12.8, 5.8), (13.7, 4.5), (19.1, 7.7)]
M["landing"] = [poly(*[(x - 1.6, y + .4) for x, y in _LL_PLANE])] + \
    [circ(2.6 + 7.4 * t, 21.4 - 2.6 * t - 3 * t * (1 - t), 1.4) for t in (0, 1 / 3, 2 / 3, 1)]




# Hundred Metres (Dec 2026): a hurdler mid-clearance, lead leg out over the hurdle's bar, trail leg tucked, on the track.
M["sprint"] = [rr(1.5, 20.6, 21, 1.9, .9), rr(9.4, 14.6, 11.4, 1.8, .5), bar(11.2, 15.6, 11.2, 20.6, .6), bar(19, 15.6, 19, 20.6, .6),
               circ(10.6, 3.6, 2.1), cap(9.9, 6.4, 8.2, 11.6, 1.5), cap(9.6, 7.4, 14.4, 6.2, .95), cap(9.6, 7.4, 5.2, 9.6, .95),
               cap(8.2, 11.6, 15.8, 11.4, 1.05), cap(15.8, 11.4, 19.6, 12.6, .9), cap(8.2, 11.6, 4.4, 9.4, 1.05), cap(4.4, 9.4, 2.6, 13, .9)]
# One Match (Dec 2026): a match, its flame standing on its head.
M["onematch"] = [rr(10.75, 16, 2.5, 6.6, .5),
                 poly((12, 1.4), (13.6, 4.2), (15.6, 6.8), (16.9, 9.4), (16.8, 12), (15.2, 14.2), (12, 15.2), (8.8, 14.2), (7.2, 12), (7.1, 9.4), (8.4, 6.8), (10.4, 4.2))]
# Tight Fit (Dec 2026): a block with a cross cut out of it.
M["tightfit"] = [eo(rr(2, 2, 20, 20, 2.4), poly((9.4, 5.6), (14.6, 5.6), (14.6, 9.4), (18.4, 9.4), (18.4, 14.6), (14.6, 14.6), (14.6, 18.4), (9.4, 18.4), (9.4, 14.6), (5.6, 14.6), (5.6, 9.4), (9.4, 9.4)))]


def svg(parts):
    out = []
    for p in parts:
        d, even = (p if isinstance(p, tuple) else (p, False))
        out.append(f'<path fill-rule="evenodd" d="{d}"/>' if even else f'<path d="{d}"/>')
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">' + "".join(out) + "</svg>\n"


# The Reactor (19 Dec 2026): the core's bezel ring, its three glowing rods and a conduit either side.
M["reactor"] = [ring(12, 12, 8.6, 6.8), rr(8.4, 7.6, 1.9, 8.8, .95), rr(11.05, 6.2, 1.9, 11.6, .95), rr(13.7, 7.6, 1.9, 8.8, .95),
                rr(1.2, 11, 2.2, 2, .6), rr(20.6, 11, 2.2, 2, .6)]

# Ringer (24 Dec 2026): the turning wheel of cups, and the ball rolling up to it.
M["alleyroll"] = [eo(circ(12, 9.4, 7.9), circ(12, 9.4, 1.2), *(circ(12 + 4.9 * math.sin(math.radians(a)), 9.4 - 4.9 * math.cos(math.radians(a)), 1.75) for a in range(0, 360, 60))),
                  circ(12, 20.4, 2.1)]

# Swish (Bin Toss, back 19 Dec 2026): the ball arcing over from the top left, dropping into the bin (its rim and tapering body).
M["bintoss"] = [circ(5.6, 11.4, 3.1), arcband(13.6, 19.6, 12.6, -128, -52, 1.7), rr(11.4, 13.4, 11.2, 2.2, 1.1), poly((12.6, 16.6), (21.4, 16.6), (19.6, 22.4), (14.4, 22.4))]

# Flightpath (Bullseye, back 19 Dec 2026): the target's two rings and an arrow buried in its middle, fletching at the tail.
M["bullseye"] = [ring(11.2, 12.8, 8.9, 7.2), ring(11.2, 12.8, 4.4, 2.7), cap(11.2, 12.8, 20.2, 3.8, 1), poly((16.6, 4.4), (21.8, 2.2), (19.6, 7.4), (18.6, 5.4)), poly((19.4, 7.6), (21.8, 2.2), (16.6, 4.4), (17.6, 6.4))]

# Swerve (back 19 Dec 2026): the ship's arrowhead threading the gap between a rock on each side.
M["swerve"] = [poly((12, 3.6), (15.4, 17.2), (12, 14.8), (8.6, 17.2)), poly((2, 3.4), (6.6, 4.4), (7.4, 9.4), (5.2, 12.8), (1.8, 11)),
               poly((22, 11.2), (17.8, 12.6), (16.8, 17.4), (18.8, 21.6), (22, 20.4)), poly((2, 16), (5.6, 15.4), (7, 19.6), (4.6, 22.2), (2, 20.6))]

# ---------------------------------------------------------------------------------------------------------------------
# Redrawn 24 Dec 2026 to match the games' new looks (the game tiles session): the first drawing of each showed the old game.

# Counterweight: the beam on its post, a round weight hooked under each arm.
M["balance"] = [cap(2.6, 6.4, 21.4, 3.6, 1.1), rr(10.9, 4, 2.2, 16, .4), rr(7, 19.2, 10, 2.6, 1), rr(4.3, 6, 1.4, 5, .3), circ(5, 14, 3.4),
                rr(18.3, 4.4, 1.4, 4.6, .3), circ(19, 11.4, 2.9)]
# Checkout: a dartboard face on, its wire ring, eight wedges and the bull (no dart: Flightpath has the arrow).
M["checkout"] = [ring(12, 12, 10.2, 8.5), circ(12, 12, 1.9)] + [
    poly(*[(12 + r * math.cos(math.radians(a)), 12 + r * math.sin(math.radians(a))) for r, a in ((3.2, m - 10), (7.3, m - 13), (7.3, m + 13), (3.2, m + 10))])
    for m in range(0, 360, 45)]
# Ballpark: the upright steel rule with its marks, the slider's handle on it.
M["numline"] = [eo(rr(3, 1.8, 10, 20.4, 1.6), rr(5, 4.6, 5.4, 1.7, .4), rr(5, 8.4, 3.6, 1.7, .4), rr(5, 15, 3.6, 1.7, .4), rr(5, 18.4, 5.4, 1.7, .4)),
                poly((9.6, 12), (14.6, 8.6), (14.6, 15.4)), rr(14.6, 8.6, 7.6, 6.8, 1.4)]
# Ascend: coins tapped in rising order, each a step up.
M["numhunt"] = [circ(4.7, 18.6, 2.9), ring(11, 12.4, 4.1, 2.2), circ(11, 12.4, .9), ring(17, 6.6, 5.2, 3.2), circ(17, 6.6, 1.5)]
# Three Cups: steel tumblers standing on their rims, the middle one lifted off the ball.
M["cups"] = [poly((2.6, 9.4), (6.6, 9.4), (8, 21.8), (1.2, 21.8)), poly((17.4, 9.4), (21.4, 9.4), (22.8, 21.8), (16, 21.8)),
             poly((9.9, 1.6), (14.1, 1.6), (15.4, 13.4), (8.6, 13.4)), circ(12, 18.8, 2.9)]
# Ball Tracker: a ball at the top of a forked run, a bucket under each branch.
M["balltrack"] = [circ(12, 4, 2.8), cap(12, 8.4, 12, 10, 1.2), cap(12, 10, 5.6, 14, 1.2), cap(12, 10, 18.4, 14, 1.2),
                  poly((1.8, 16.4), (9.4, 16.4), (8.4, 22.2), (2.8, 22.2)), poly((14.6, 16.4), (22.2, 16.4), (21.2, 22.2), (15.6, 22.2))]
# Safe Cracker: a combination lock, three number wheels in its case.
M["safe"] = ["M6.6 10V7.4A5.4 5.4 0 0 1 17.4 7.4V10H14.8V7.4A2.8 2.8 0 0 0 9.2 7.4V10Z",
             eo(rr(2, 9.6, 20, 12.4, 2.2), rr(4.4, 12, 4.2, 7.6, 1), rr(9.9, 12, 4.2, 7.6, 1), rr(15.4, 12, 4.2, 7.6, 1)),
             rr(5.4, 14.7, 2.2, 2.2, .3), rr(10.9, 14.7, 2.2, 2.2, .3), rr(16.4, 14.7, 2.2, 2.2, .3)]
# Hover: the saucer at the gap between the two posts of a gate.
M["hover"] = [ellipse(8, 13, 6.4, 2.4), "M4.6 11.6A3.4 3.4 0 0 1 11.4 11.6Z", rr(7, 16.2, 2, 3.4, .8), rr(16.6, 1.8, 5, 6.6, .8), rr(16.6, 16.2, 5, 6, .8)]
# Touchdown: the saucer coming down on its legs, the burn under it, over the pad.
M["touchdown"] = [ellipse(12, 9.4, 9, 2.9), "M7.4 7.6A4.6 4.6 0 0 1 16.6 7.6Z", cap(6.6, 12, 4.8, 16, .9), cap(17.4, 12, 19.2, 16, .9),
                  poly((10.2, 13), (13.8, 13), (12, 17.6)), rr(1.8, 19, 20.4, 2.8, .7)]
# Fragile: a glass globe cracked by a bolt, up over the spikes.
M["fragile"] = [eo(circ(12, 8.9, 7.3), poly((13.6, 3.4), (8.6, 9.6), (11.6, 9.6), (10.2, 14.4), (15.6, 7.9), (12.5, 7.9))),
                poly((1.8, 22.2), (4.3, 17.4), (6.8, 22.2)), poly((6.9, 22.2), (9.4, 18.4), (11.9, 22.2)), poly((12.1, 22.2), (14.6, 18.4), (17.1, 22.2)), poly((17.2, 22.2), (19.7, 17.4), (22.2, 22.2))]
# Bring It Down: three towers, each leaning on the next, the last one flat over its rubble.
M["bringdown"] = [rbox(5, 12.4, 4.6, 17.6, 0), rbox(12.3, 13.6, 4.6, 15.6, 24), rbox(18.2, 18.2, 3.8, 9, 62), rr(1.6, 21, 20.8, 1.5, .5)]
# Gold Rush: the drill rig nose down, its bit's turns, a nugget either side.
M["goldrush"] = [rr(6.4, 1.8, 11.2, 7.4, 1.4), poly((7.4, 10.2), (16.6, 10.2), (15.6, 12.8), (8.4, 12.8)), poly((8.9, 13.8), (15.1, 13.8), (14.1, 16.4), (9.9, 16.4)),
                 poly((10.4, 17.4), (13.6, 17.4), (12, 22.4)), poly((2.2, 18.6), (4.2, 16.2), (7, 17.4), (6.8, 20.6), (3.6, 21.4)),
                 poly((17.4, 18), (19.8, 16.4), (22, 18.6), (20.6, 21.4), (17.6, 21))]
# Swallow the Sun: the sun with a bite out of it, and the black hole's ring in the bite.
M["swallow"] = ["M17.40 9.26A7.9 7.9 0 1 0 9.26 17.40A7.3 7.3 0 0 1 17.40 9.26Z", ring(16.5, 16.5, 5.6, 2.9)]
# Flail: the spiked ball at the end of its chain.
M["flail"] = [eo(poly(*[(9 + (7.4 if i % 2 == 0 else 5.2) * math.cos(math.pi * i / 8 + .39), 15 + (7.4 if i % 2 == 0 else 5.2) * math.sin(math.pi * i / 8 + .39)) for i in range(16)]), circ(7.4, 13.4, 1.2)),
              circ(15.7, 8.3, 1.5), circ(18.2, 5.8, 1.5), circ(20.7, 3.3, 1.7)]
# Outpost: the crystal over the fort's battlements.
M["outpost"] = [poly((12, 1.6), (15.8, 6.4), (12, 11.6), (8.2, 6.4)),
                eo(poly((2, 11), (5.4, 11), (5.4, 13.6), (8, 13.6), (8, 11), (9, 11), (12, 14.4), (15, 11), (16, 11), (16, 13.6), (18.6, 13.6), (18.6, 11), (22, 11), (22, 22), (2, 22)),
                   rr(10, 17, 4, 5, 1.8))]
# Tilt: the wooden tray, two walls across it, the marble and the hole it must miss.
M["tilt"] = [eo(rr(3.4, 1.8, 17.2, 20.4, 1.6), rr(5.4, 3.8, 13.2, 16.4, .6)), rr(5, 8, 8.4, 1.9, .3), rr(10.6, 14, 8.4, 1.9, .3), circ(15.6, 7, 2.3), ring(8.6, 16.8, 2.2, 1.1)]

# Past Lives: the runner, and two of its own past runs fading behind it, over a power cell.
M["pastlives"] = [circ(16.6, 5.2, 3.2), "M11.4 22V15.2A5.2 5.2 0 0 1 21.8 15.2V22Z",
                  eo("M6.6 22V13.4A4 4 0 0 1 10.4 9.4L9.4 15.2V22Z", "M7.9 20.8V13.8A3 3 0 0 1 8.9 11.8L8.2 15.1V20.8Z"), ring(8.6, 6.2, 2.7, 1.3),
                  "M2 22V13.6A3.6 3.6 0 0 1 4.6 10.2V22Z", circ(3.9, 7.4, 1.9)]
# Return to Sender: a missile swinging round the well and back up at the ship it came from.
M["sender"] = [ring(10.6, 15.4, 7, 4.9), circ(10.6, 15.4, 2.2), "M6.6 6.2L9 2.6H19L21.4 6.2L18.4 8.6H9.6Z",
               poly((19.4, 10), (22.4, 14.6), (20.5, 14.6), (20.5, 19), (18.3, 19), (18.3, 14.6), (16.4, 14.6))]

if __name__ == "__main__":
    out = os.path.join(HERE, "svg")
    os.makedirs(out, exist_ok=True)
    for name in os.listdir(out):
        if name.endswith(".svg"):
            os.remove(os.path.join(out, name))
    # Archive retired sources for historical art and future adaptations. Only live SVGs feed the app.
    archive = os.path.join(HERE, "retired")
    os.makedirs(archive, exist_ok=True)
    retired = {'measure', 'pyramid', 'equation', 'countup', 'symscan', 'codeword', 'reaction', 'wordslide', 'rummy', 'touchdown', 'swallow', 'bintoss', 'freekick', 'homerun', 'alleyroll', 'stampede', 'bringdown', 'reactor'}
    for key, parts in sorted(M.items()):
        with open(os.path.join(archive if key in retired else out, f"{key}.svg"), "w") as fh:
            fh.write(svg(parts))
    print(f"{len(M.keys() - retired)} live motifs")
