"""In-game studies. Source coordinates refer to the checked-in gallery boards."""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageOps, ImageEnhance
import json
from functools import lru_cache

design = Path("../../../")


@lru_cache(None)
def backgrounds():
    def crop(name, x, y, w=384, h=256):
        return (
            Image.open(design / name)
            .convert("RGB")
            .crop((x, y, x + w, y + h))
            .resize((480, 320), Image.Resampling.LANCZOS)
        )

    return [
        crop("action-redesign/grappler.webp", 52, 349, 372, 248),
        crop("action-redesign/moon-climb.webp", 448, 467),
        crop("action-redesign/roofbound.webp", 448, 408),
        crop("build-sheets-dec-2026/cross/look-easy.jpg", 22, 195, 372, 248),
        crop(
            "mockups-dec-2026/party-games/cast-3/frames/ring-tv-4.webp",
            408,
            216,
            1080,
            720,
        ),
    ]


def stage(work, who, j):
    im = backgrounds()[j].copy()
    tag = who + "-" + ["swing", "climb", "run", "float", "full"][j]
    sprite = Image.open(work / (tag + ".png")).convert("RGBA")
    l, t, r, b = sprite.getbbox()
    assert min(l, t, sprite.width - r, sprite.height - b) > 0, (tag, sprite.getbbox())
    height = [80, 80, 106, 74, 96][j]
    s = height / (b - t)
    a = sprite.crop((l, t, r, b)).resize(
        (round(s * (r - l)), height), Image.Resampling.LANCZOS
    )
    alpha = a.getchannel("A")
    a = ImageEnhance.Color(
        ImageEnhance.Brightness(a.convert("RGB")).enhance(1.05 if j == 2 else 1.17)
    ).enhance(1.16)
    a.putalpha(alpha)
    d = ImageDraw.Draw(im)
    if j < 2:
        u, v = json.loads((work / (tag + ".json")).read_text())["L"]
        x, y = [(163, 118), (98, 170)][j]
        if j == 1:
            # Extend the existing vine up the masonry to the upper grip.
            d.line(
                [(96, 151), (98, 184), (96, 234), (97, 269), (93, 319)], "#4f7e23", 5
            )
            for k in range(11):
                z = 161 + k * 15
                sgn = (-1) ** k
                d.polygon(
                    [(96, z), (96 + 12 * sgn, z - 6), (96 + 16 * sgn, z + 4)], "#7faf33"
                )
        px = round(x - (u - l) * s)
        py = round(y - (v - t) * s)
    else:
        x, y = [(242, 302), (86, 158), (215, 287)][j - 2]
        px = x - a.width // 2
        py = y - height
        if j != 3:
            d.ellipse((x - 27, y - 6, x + 27, y + 5), "#26171b")
            if j == 4:
                d.ellipse((x - 37, y - 13, x + 37, y + 11), outline="#7ffaff", width=3)
    assert px >= 0 and py >= 0 and px + a.width <= 480 and py + a.height <= 320
    mask = Image.new("L", im.size)
    mask.paste(alpha, (px, py))
    im.paste("#121323", (0, 0, 480, 320), mask.filter(ImageFilter.MaxFilter(5)))
    im.paste(a, (px, py), alpha)
    return im
