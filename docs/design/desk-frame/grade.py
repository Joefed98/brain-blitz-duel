"""Round 3: gives a family picture a game's colours (a mockup tool; pictures only).

The picture is grey by design. Its shadows, middles and lights are moved towards three colours of the game, and its lamps keep
their own warmth, so one render serves every game in the category and the colouring is a second's work.

  python grade.py <folder of family pictures> <out folder> [game ...]
"""
import sys
import numpy as np
from PIL import Image

# game: (family picture, shadow, middle, light, lamp or None, strength, gain)
R = {
    "tilegrid": ("word", "#1c0f08", "#7a4a28", "#f2cf9e", None, .86, 1.0),
    "balance": ("number", "#24102a", "#8a4458", "#ffc98a", None, .84, 1.05),
    "kakuro": ("number", "#04140f", "#1f6b50", "#d8f2d8", None, .86, 1.0),
    "bridges": ("logic", "#03161b", "#1d6d78", "#cdf4f2", None, .86, 1.0),
    "iceslide": ("pattern", "#0b1a2c", "#4f86b4", "#f2fbff", "#eaf6ff", .88, 1.05),
    "rings": ("pattern", "#160b06", "#7a4a2c", "#ffd9a6", None, .88, .95),
    "sprint": ("speed", "#1a0a06", "#93482c", "#ffe0c0", None, .86, .9),
    "landing": ("attention", "#04121a", "#2c6474", "#cfeef4", None, .84, 1.25),
    "spotdiff": ("attention", "#0c0a22", "#3f3f86", "#e8dcff", "#ffc070", .84, 1.25),
    "breaker": ("retro", "#050a24", "#2a4cae", "#9ff0ff", None, .84, .8),
    "reactor": ("action", "#060c10", "#3d5a68", "#d4eef6", None, .82, .95),
    "mahjong": ("cards", "#04140f", "#1f5a44", "#f0dcae", None, .82, 1.05),
    "tripeaks": ("cards", "#160610", "#742a42", "#f6d3b4", None, .84, 1.05),
    "outpost": ("strategy", "#12140a", "#77774a", "#f6eec6", None, .84, 1.0),
}
for f in "word number logic pattern speed attention retro action sports cards strategy".split():
    R["plain-" + f] = (f, "#0b101d", "#3a4a70", "#d5dff6", None, .86, .9 if f != "attention" else 1.15)      # no art yet: the app's slate

c = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float) / 255


def grade(src, out, sh, md, hi, lamp, k, gain):
    a = np.asarray(Image.open(src).convert("RGB"), float) / 255 * gain
    t = np.clip(a @ [.2126, .7152, .0722], 0, 1)[..., None]
    s, m, h = c(sh), c(md), c(hi)
    g = np.where(t < .5, s * .4 + (m - s * .4) * np.clip(t / .5, 0, 1) ** .9, m + (h - m) * np.clip((t - .5) / .5, 0, 1))
    warm = np.clip((a[..., 0] - a[..., 2]) * 3.2 - .12, 0, 1)[..., None] * np.clip((t - .22) / .3, 0, 1)      # lamps and what they light
    light = a if lamp is None else t * c(lamp) * 1.25
    o = g * k + a * (1 - k)
    o = o * (1 - warm * .75) + light * warm * .75
    Image.fromarray((np.clip(o, 0, 1) * 255).astype("uint8")).save(out)


if __name__ == "__main__":
    src, out = sys.argv[1:3]
    for n in sys.argv[3:] or R:
        f, *rest = R[n]
        grade(f"{src}/{f}.png", f"{out}/{n}.png", *rest)
