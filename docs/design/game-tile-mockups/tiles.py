"""Tile mock-ups, shared layout. Six games on a 100 x 100 unit tile (y down). Version A (flat, Design System) is drawn
from these shapes by render_a.py, version B (Blender, rendered) extrudes the same shapes in render_b.py, so the
compositions match. Roles map to colours (A) and materials (B)."""
import math

GOLD = "#E2C07A"
PLATE = "#070B16"
SLATE = "#1C2A52"      # --jz-surface-2
SURFACE = "#101A33"    # --jz-surface
CAT = {"sudoku": "#2ED3B7", "unblock": "#B26BFF", "symscan": "#FF6BD6",
       "minesweeper": "#2ED3B7", "clayshoot": "#FF8A3D", "breaker": "#36E2F5"}  # --category-*, Breaker = --group-retro
NAMES = {"sudoku": "Box Six", "unblock": "Gridlock", "symscan": "Eagle Eye", "minesweeper": "Minefield",
         "clayshoot": "Pull!", "breaker": "Breaker"}
ORDER = ["sudoku", "unblock", "symscan", "minesweeper", "clayshoot", "breaker"]

def mix(a, b, t):
    pa = [int(a[i:i+2], 16) for i in (1, 3, 5)]; pb = [int(b[i:i+2], 16) for i in (1, 3, 5)]
    return "#%02X%02X%02X" % tuple(round(pa[k] + (pb[k] - pa[k]) * t) for k in range(3))

def rr(x, y, w, h, r, z0, h3, role, **kw):  # rounded rectangle, z0 base height, h3 thickness
    return dict(k="rrect", x=x, y=y, w=w, h=h, r=r, z0=z0, t=h3, role=role, **kw)
def cyl(cx, cy, r, z0, h3, role, **kw):
    return dict(k="circle", cx=cx, cy=cy, r=r, z0=z0, t=h3, role=role, **kw)
def poly(pts, z0, h3, role, **kw):
    return dict(k="poly", pts=pts, z0=z0, t=h3, role=role, **kw)
def ball(cx, cy, r, z0, role, **kw):
    return dict(k="sphere", cx=cx, cy=cy, r=r, z0=z0, role=role, **kw)

def chaikin(pts, n=1):
    for _ in range(n):
        out = []
        for i in range(len(pts)):
            a, b = pts[i], pts[(i + 1) % len(pts)]
            out += [(a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25), (a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75)]
        pts = out
    return pts

def layout(game):
    L = []
    if game == "sudoku":  # a 6 x 6 board in 3 x 2 boxes, one gold selected cell, a few filled cells
        cell, gap, bgap = 10.6, 1.3, 3.0
        def pos(i, per):  # per = cells per box
            return i * (cell + gap) + (i // per) * (bgap - gap)
        total = pos(5, 3) + cell  # columns in boxes of 3
        x0 = 50 - total / 2
        totalr = pos(5, 2) + cell  # rows in boxes of 2
        y0 = 50 - totalr / 2
        L.append(rr(x0 - 4, y0 - 4, total + 8, totalr + 8, 5, 0, 1.6, "slate"))
        given = {(0, 1), (0, 4), (1, 2), (2, 0), (2, 5), (3, 3), (4, 1), (4, 4), (5, 2)}
        for r in range(6):
            for c in range(6):
                x, y = x0 + pos(c, 3), y0 + pos(r, 2)
                sel = (r, c) == (2, 3)
                L.append(rr(x, y, cell, cell, 1.6, 1.6, 1.0, "gold" if sel else "cell"))
                if (r, c) in given:
                    L.append(cyl(x + cell / 2, y + cell / 2, 2.5, 2.6, .7, "cat"))
    elif game == "unblock":  # sliding blocks, the gold one needs the exit on the right
        s, x0, y0 = 12.0, 14.0, 14.0
        L.append(rr(10, 10, 80, 80, 6, 0, 1.8, "slate"))
        L.append(rr(x0, y0, 6 * s, 6 * s, 3, 1.8, .5, "well"))
        L.append(rr(86.5, y0 + 2 * s + 1.2, 5, s - 2.4, 1, 1.8, .6, "gold"))   # the exit
        def blk(c, r, w, h, role):
            x, y = x0 + c * s + 1.0, y0 + r * s + 1.0
            L.append(rr(x, y, w * s - 2.0, h * s - 2.0, 2.6, 2.3, 2.2, role))
            L.append(rr(x + 1.8, y + 1.8, w * s - 5.6, h * s - 5.6, 1.6, 4.5, .5, role + "_hi"))
        blk(0, 2, 2, 1, "gold")
        blk(3, 1, 1, 3, "cat"); blk(4, 0, 2, 1, "cat"); blk(5, 3, 1, 2, "cat"); blk(0, 5, 3, 1, "cat"); blk(2, 3, 1, 2, "cat")
    elif game == "symscan":  # an eagle's head on a medallion
        L.append(cyl(50, 50, 38, 0, 2.2, "gold"))
        L.append(cyl(50, 50, 34, 0, 2.7, "slate"))
        head = [(29, 77), (30, 62), (33, 48), (40, 37), (49, 31), (58, 30), (65, 33), (66, 40), (64, 47), (63, 53),
                (62, 60), (66, 68), (61, 72), (57, 79), (52, 73), (47, 80), (42, 73), (37, 79), (33, 74)]
        L.append(poly(chaikin(head, 1), 2.7, 3.2, "cat"))
        beak = [(63, 33), (70, 34), (76, 38), (79, 45), (78, 53), (75, 57), (74, 51), (71, 48), (68, 50), (63, 51), (62, 42)]
        L.append(poly(chaikin(beak, 1), 5.9, 1.4, "gold"))
        L.append(poly([(46, 38), (56, 34), (64, 35), (63, 39), (55, 40)], 5.9, .9, "cat_dark"))
        L.append(cyl(56.5, 43.2, 3.6, 5.9, 1.0, "gold"))
        L.append(cyl(57.2, 43.2, 1.7, 6.9, .6, "ink"))
        for fx, fy in ((40, 62), (50, 66), (58, 62)):
            L.append(poly([(fx - 4, fy), (fx, fy + 6), (fx + 4, fy)], 5.9, .7, "cat_mid"))
    elif game == "minesweeper":  # a mine on a raised cell
        L.append(rr(14, 14, 72, 72, 7, 0, 3.0, "cell"))
        for k in range(8):
            a = math.radians(k * 45 + 22.5)
            L.append(dict(k="spike", cx=50, cy=50, a=a, r0=14, r1=27, w=7.4, z0=7.6, role="gun", tip="cat"))
        L.append(ball(50, 50, 16.5, 7.6, "gun"))
        L.append(dict(k="band", cx=50, cy=50, r=16.6, z0=7.6, role="gold"))
    elif game == "clayshoot":  # a clay target in a gold reticle
        L.append(dict(k="ring", cx=50, cy=50, r=38, w=1.6, z0=0, role="gold"))
        for a in (0, 90, 180, 270):
            ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
            L.append(dict(k="tick", cx=50 + ca * 38, cy=50 + sa * 38, a=a, len=8.5, w=1.8, z0=0, role="gold"))
        L.append(dict(k="clay", cx=50, cy=50, R=24, tilt=58, rot=-24, z0=3.5, role="cat"))
    elif game == "breaker":  # a cyan wall, the ball through the gap, the gold paddle
        bw, bh, g = 19.0, 8.4, 2.4
        x0 = 50 - (4 * bw + 3 * g) / 2
        shades = ["cat_dark", "cat_mid", "cat"]
        for r in range(3):
            for c in range(4):
                if (r, c) == (2, 1):
                    continue
                L.append(rr(x0 + c * (bw + g), 13 + r * (bh + g), bw, bh, 2.0, 0, 3.2, shades[r]))
        L.append(dict(k="trail", pts=[(40, 40), (46, 49)], z0=0, role="cat"))
        L.append(ball(50, 58, 5.2, 0.0, "ball"))
        L.append(rr(31, 82, 38, 5.6, 2.8, 0, 3.0, "gold"))
    return L
