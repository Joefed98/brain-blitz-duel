"""High Rise's farthest sheet of city, drawn to the signed start picture's own shapes (look/start.jpg): flat towers in the
evening's violet, a helipad low at the left, warm windows a size larger than the nearer sheets'. The other two sheets are
the signed renders (bake_skyline.py).

  python far_city.py <public/action/skyline>
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

PX = 1.55
W, TOP, FOOT = 430, 140, 808
OFF = 20  # the sheet starts 20 units left of the frame

# x0, x1, top (frame units), tone (0 the sheet's own violet, minus darker, plus paler)
TOWERS = [
    (-20, 9, 286, 0.0), (107, 130, 441, 0.3), (57, 100, 153, -0.02), (45, 112, 158, 0.0), (9, 45, 211, 0.0), (45, 86, 217, -0.32),
    (156, 192, 208, 0.12), (145, 207, 274, 0.10), (232, 262, 398, 0.08), (258, 325, 222, 0.02), (249, 325, 285, 0.02), (325, 362, 237, 0.0),
    (375, 410, 261, 0.0), (382, 410, 213, 0.0), (318, 340, 322, -0.28),
]


def main(out: Path):
    s = PX * 2
    im = Image.new("RGBA", (round(W * s), round((FOOT - TOP) * s)), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    rng = np.random.default_rng(11)

    def box(x0, y0, x1, y1, c):
        d.rectangle([(x0 + OFF) * s, (y0 - TOP) * s, (x1 + OFF) * s - 1, (y1 - TOP) * s - 1], fill=c + (255,))

    base = np.array([70, 41, 105], float)
    for x0, x1, top, tone in TOWERS:
        c = base * (1 + tone) if tone < 0 else base + (np.array([150, 104, 172]) - base) * tone
        box(x0, top, x1, FOOT, tuple(int(v) for v in np.clip(c, 0, 255)))
        for y in np.arange(top + 10, FOOT - 6, 11.2):
            for x in np.arange(x0 + 6, x1 - 6, 7.4):
                if rng.random() < 0.13:
                    w = (184, 128, 146) if rng.random() < 0.72 else (128, 134, 198)
                    k = 0.62 + rng.random() * 0.34
                    box(x, y, x + 3.6, y + 4.2, tuple(int(a * k + b * (1 - k)) for a, b in zip(w, c)))
    box(9, 216, 86, 220, (92, 116, 184))
    box(-20, 285, 9, 289, (176, 104, 96))
    for x, y0, y1 in ((118.5, 394, 441), (57.4, 216, 262)):
        box(x, y0, x + 1.8, y1, (52, 27, 84))
    d.ellipse([(117 + OFF) * s, (401 - TOP) * s, (121.6 + OFF) * s, (405.6 - TOP) * s], fill=(214, 138, 170, 255))
    im = im.resize((round(W * PX), round((FOOT - TOP) * PX)), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32)
    # The evening's haze: nothing over the first 150 units, then warm toward the street.
    y = np.arange(a.shape[0]) / PX + TOP
    k = (np.clip((y - 330) / 430, 0, 1) ** 1.15 * 0.62)[:, None, None]
    a[..., :3] = a[..., :3] * (1 - k) + np.array([217, 112, 142], np.float32) * k
    im = Image.fromarray(np.clip(a + 0.5, 0, 255).astype(np.uint8), "RGBA")
    im.save(out / "city2.webp", quality=74, method=6, alpha_quality=90)
    print(im.size, (out / "city2.webp").stat().st_size)


main(Path(sys.argv[1]))
