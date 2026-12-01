"""Tile format 2 (Joe, 28 Nov): one hero object per game, in the upper 3/4 of the tile, the bottom quarter left clear for the
live name. Four tiles: Box Six (puzzle), Breaker (arcade), Cue Ball (sports), Free Cell (cards). Same primitives as tiles.py."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tiles import rr, cyl, poly, ball, mix, GOLD, SLATE, PLATE
ORDER2 = ["sudoku", "breaker", "pool", "freecell"]
NAMES2 = {"sudoku": "Box Six", "breaker": "Breaker", "pool": "Cue Ball", "freecell": "Free Cell"}
CAT2 = {"sudoku": "#2ED3B7", "breaker": "#36E2F5", "pool": "#4CC24A", "freecell": "#FF5C93"}  # logic, Retro, Sports, Cards groups
GROUP2 = {"sudoku": "Logic", "breaker": "Arcade, Retro", "pool": "Arcade, Sports", "freecell": "Arcade, Cards"}
ATLAS_CELL = (1632 / 8, 2086 / 7)

SUDOKU_DIGITS = {(0, 0): 1, (0, 1): 2, (0, 2): 3, (0, 3): 4, (0, 4): 5, (0, 5): 6, (1, 0): 4, (1, 1): 5, (1, 2): 6, (1, 3): 1, (1, 4): 2, (1, 5): 3,
                 (2, 0): 2, (2, 4): 3, (3, 1): 6, (3, 3): 2, (4, 0): 3, (4, 2): 1, (4, 5): 5, (5, 3): 5, (5, 4): 1}
SEL = (1, 1)
def sudoku_geom():
    cell, gap, bgap = 9.0, 1.0, 2.3
    pos = lambda i, per: i * (cell + gap) + (i // per) * (bgap - gap)
    tw, th = pos(5, 3) + cell, pos(5, 2) + cell
    return cell, pos, 50 - tw / 2, 9, tw, th

def layout2(game):
    L = []
    if game == "sudoku":
        cell, pos, x0, y0, tw, th = sudoku_geom()
        L.append(rr(x0 - 4, y0 - 4, tw + 8, th + 8, 5, 0, 1.6, "slate"))
        for r in range(6):
            for c in range(6):
                L.append(rr(x0 + pos(c, 3), y0 + pos(r, 2), cell, cell, 1.5, 1.6, 1.0, "gold" if (r, c) == SEL else "cell"))
        L.append(dict(k="digits", x0=x0, y0=y0, tw=tw, th=th, z0=2.7, role="ink"))
    elif game == "breaker":
        bw, bh, g = 19.0, 8.6, 2.3
        x0 = 50 - (4 * bw + 3 * g) / 2
        shades = ["cat_dark", "cat_mid", "cat", "cat_hi"]
        for r in range(4):
            for c in range(4):
                if (r, c) == (3, 1): continue
                L.append(rr(x0 + c * (bw + g), 9 + r * (bh + g), bw, bh, 2.0, 0, 3.4, shades[r]))
        L.append(ball(46, 62.5, 4.8, 0.0, "ball"))
        L.append(rr(31, 70.5, 38, 5.2, 2.6, 0, 3.0, "gold"))
    elif game == "pool":
        L.append(rr(3, 4, 94, 74, 9, 0, 4.0, "walnut"))
        L.append(rr(8.5, 9.5, 83, 63, 5, 0, 4.4, "felt"))
        for px, py in ((13.5, 14.5), (86.5, 14.5)):
            L.append(cyl(px, py, 4.8, 0, 4.6, "ink"))
        rr_ = 6.2
        rack = [(50, 16, "b_yellow"), (43.8, 26.8, "b_blue"), (56.2, 26.8, "ink8"), (37.6, 37.6, "b_red"), (50, 37.6, "b_orange"), (62.4, 37.6, "b_purple")]
        for x, y, role in rack:
            L.append(dict(k="pball", cx=x, cy=y, r=rr_, z0=4.4, role=role, spot=True))
        L.append(dict(k="pball", cx=50, cy=60, r=rr_, z0=4.4, role="b_white", spot=False))
    elif game == "freecell":
        L.append(rr(8, 6, 84, 70, 6, 0, 1.4, "felt_blue"))
        cw = 26.0; ch = cw * ATLAS_CELL[1] / ATLAS_CELL[0]
        for i, idx in enumerate((25, 11, 36)):   # K of hearts, Q of spades, J of diamonds (court faces)
            L.append(dict(k="card", x=27 + i * 9.5, y=8 + i * 11.5, w=cw, h=ch, idx=idx, z0=1.4 + i * 0.9, t=0.8, role="card", rot=(-3 + i * 3)))
    return L
