"""The presentation layer. Layout in logical px, output at 2x."""

import sys, io
from pathlib import Path
from PIL import Image, ImageFont, ImageDraw, ImageOps, ImageFilter, ImageEnhance
import numpy as np, cv2
from functools import lru_cache
import games

sys.path.insert(0, str(Path("../cast-codex").resolve()))
from sheets import text, light, rect, white, muted, work, face

crew = ["captain", "switch", "bank", "luna", "relay", "surge", "veil"]
col = ["#ffc74c", "#ff626c", "#ffb032", "#f4ebda", "#40e6ac", "#6fbaff", "#d497ff"]
jobs = [
    "Captain Joulz",
    "Roof courier",
    "Grid keeper",
    "Orbital rescue",
    "Signal scout",
    "Storm diver",
    "Night climber",
]
notes = [
    "",
    "Braking charges the cells in her heels.",
    "Carries enough charge to restart a district.",
    "Keeps one reserve for the person coming home.",
    "Finds the last live line when a tower goes dark.",
    "Catches lightning in two banks of fins.",
    "Wraps live contacts in an insulating hood.",
]
gear = [
    "",
    "Ram air helmet",
    "Recessed glass",
    "Copper sunshield",
    "Twin receivers",
    "Cooling fins",
    "Insulated mantle",
]
bg = "#0a0d16"


def colour(i, k):
    return tuple(round(v * k) for v in bytes.fromhex(col[i][1:]))


@lru_cache(None)
def image(tag):
    src = Image.open(work / (tag + ".png")).convert("RGBA")
    if tag.endswith("full"):
        l, t, r, b = src.getbbox()
        assert min(l, t, src.width - r, src.height - b) > 0, (tag, src.getbbox())
        src = src.crop((l, t, r, b))
    rgb = np.array(src.convert("RGB"))
    # Chroma denoise first to retain paint chips and scuffed edge breaks.
    rgb = cv2.bilateralFilter(rgb, 7, 67, 3)
    a = ImageEnhance.Color(Image.fromarray(rgb)).enhance(1.19)
    a = ImageEnhance.Contrast(a).enhance(1.06)
    a.putalpha(src.getchannel("A"))
    return a


def paste(im, a, x, y):
    im.paste(a, (round(x * 2), round(y * 2)), a)


def figure(im, i, x, y, s, ghost=False, small=False):
    a = image(crew[i] + "-full")
    if small:
        s = 80 / a.height
    a = a.resize((round(a.width * s), round(a.height * s)), Image.Resampling.LANCZOS)
    w, h = a.size
    left = x - w / 4
    top = y - h / 2
    assert left >= 0 and top >= 0 and (x + w / 4) * 2 < im.width
    if ghost:
        mask = a.getchannel("A")
        border = mask.filter(ImageFilter.MaxFilter(7))
        edge = np.maximum(0, np.array(border, dtype=int) - np.array(mask)).astype(
            "uint8"
        )
        ice = Image.new("RGBA", a.size, "#92fafc")
        ice.putalpha(Image.fromarray(edge))
        paste(im, ice, left, top)
        a = ImageOps.colorize(a.convert("L"), "#18517a", "#acffff")
        lines = np.array(mask, dtype=float) * 0.72
        lines[::5] *= 0.49
        a.putalpha(Image.fromarray(lines.astype("uint8")))
    else:
        shadow = Image.new("RGBA", (w, round(h * 0.13)))
        ImageDraw.Draw(shadow).ellipse(
            (0.06 * w, h * 0.041, 0.94 * w, h * 0.09), (0, 0, 10, 195)
        )
        paste(
            im, shadow.filter(ImageFilter.GaussianBlur(0.019 * h)), left, y - h * 0.0325
        )
    paste(im, a, left, top)


def portrait(i, w, h):
    im = Image.new("RGB", (w * 2, h * 2), bg)
    light(im, 0, 0, w, h, colour(i, 0.49), "#111724")
    draw = ImageDraw.Draw(im, "RGBA")
    for j in range(3):
        x = w * 1.5 + 56 * j
        draw.line((x, -4, x - h * 0.98, h * 2), (*colour(i, 1), 76), 20)
    a = image(crew[i] + "-portrait")
    assert w / h >= a.width / a.height
    a = a.resize((2 * w, round(a.height * 2 * w / a.width)), Image.Resampling.LANCZOS)
    paste(im, a, 0, h - a.height / 2)
    return im


def card(i):
    w, h = 258, 380
    im = Image.new("RGB", (2 * w, 2 * h), "#161f2d")
    light(im, 0, 0, w, 270, colour(i, 0.57), "#101624")
    d = ImageDraw.Draw(im, "RGBA")
    # Outline of the signed bolt as a die-cut window behind the suit.
    pts = [
        (-0.036, 0.150),
        (0.084, -0.018),
        (0.016, -0.018),
        (0.052, -0.158),
        (-0.086, 0.036),
        (-0.018, 0.036),
        (-0.082, 0.150),
    ]
    d.polygon([(258 + 2410 * x, 270 - 2410 * y) for x, y in pts], (*colour(i, 1), 88))
    figure(im, i, 129, 255, 0.536)
    rect(im, 0, 268, w, 2, col[i])
    text(im, 16, 293, crew[i].title(), 22, white, 870)
    text(im, 16, 318, jobs[i], 13, muted, 610)
    rect(im, 16, 338, 226, 31, "#ffbf26", 9)
    text(im, 129, 353, "Get for 800 Joules", 14, "#171517", 820, "mm")
    return im


def sheet(i):
    name = crew[i]
    im = Image.new("RGB", (2592, 1512), bg)
    rect(im, 28, 23, 5, 40, col[i])
    text(im, 47, 42, name.title(), 33, white, 890)
    text(im, 272, 43, jobs[i], 20, col[i], 770)
    text(im, 1268, 43, notes[i], 16, muted, 580, "rm")
    im.paste(portrait(i, 416, 380), (56, 168))
    light(im, 456, 84, 542, 380, "#465872", "#171e2c")
    figure(im, i, 601, 444, 0.765)
    figure(im, i, 869, 444, 0.675, True)
    im.paste(card(i), (2020, 168))
    for x, label in [
        (28, gear[i]),
        (456, "Arena suit"),
        (769, "Ghost"),
        (1010, "Shop card"),
    ]:
        text(im, x, 486, label, 14, muted, 680)
    rect(im, 28, 511, 1240, 1, "#2a3244")
    for j, (title, height) in enumerate(
        zip(
            ["Grappler", "Moon Climb", "Roofbound", "Spacewalk", "Ring Out"],
            [40, 40, 53, 37, 48],
        )
    ):
        x = 28 + j * 250
        im.paste(games.stage(work, name, j), (2 * x, 1104))
        text(im, x, 535, title, 16, white, 790)
        text(im, x + 240, 535, str(height) + " px", 12, muted, 600, "rm")
    text(im, 28, 734, "Joulz   /   Grid crew     •     Suit 0" + str(i), 12, col[i])
    text(
        im,
        1268,
        734,
        "Game composites   /   View at 50% for play size",
        12,
        muted,
        550,
        "rm",
    )
    im.save(name + ".png")


def lineup():
    im = Image.new("RGB", (3500, 1392), bg)
    text(im, 37, 45, "Joulz   /   Grid crew", 33, white, 860)
    text(
        im,
        1713,
        46,
        "Captain Joulz and the six who keep the city lit",
        18,
        muted,
        640,
        "rm",
    )
    light(im, 0, 93, 1750, 449, "#6a737f", "#202936")
    for j, i in enumerate([1, 2, 4, 0, 3, 5, 6]):
        x = 137 + j * 246
        figure(im, i, x, 514, 0.847)
        text(im, x, 576, crew[i].title() if i else jobs[i], 23, col[i], 840, "mm")
        text(im, x, 604, jobs[i] if i else "Squad lead", 14, muted, 650, "mm")
        figure(im, i, x, 676, 1, small=True)
    im.save("lineup.png")


def helmets():
    im = Image.new("RGB", (2616, 1824), bg)
    text(im, 24, 37, "Joulz   /   Helmet studies", 27, white, 870)
    text(im, 1284, 37, "Six ways to carry a charge", 16, muted, 630, "rm")
    for i in range(1, 7):
        x = 24 + (i - 1) % 3 * 424
        y = 72 + (i - 1) // 3 * 414
        im.paste(portrait(i, 412, 362), (2 * x, 2 * y))
        text(im, x, y + 383, crew[i].title(), 18, col[i], 820)
        text(im, x + 412, y + 383, gear[i], 14, muted, 650, "rm")
    im.save("helmets.png")


def field():
    im = Image.new("RGB", (2736, 2192), bg)
    text(im, 24, 35, "Joulz   /   In play", 27, white, 860)
    text(
        im,
        1344,
        35,
        "Game composites   /   View at 50% for play size",
        15,
        muted,
        630,
        "rm",
    )
    for j, title in enumerate(
        ["Grappler", "Moon Climb", "Roofbound", "Spacewalk", "Ring Out"]
    ):
        text(im, 117 + j * 248, 85, title, 16, white, 780)
    for i in range(1, 7):
        y = 106 + (i - 1) * 164
        text(im, 24, y + 77, crew[i].title(), 18, col[i], 820)
        for j in range(5):
            im.paste(games.stage(work, crew[i], j), ((117 + j * 248) * 2, y * 2))
    im.save("in-play.png")


if __name__ == "__main__":
    field()
    for i in range(1, 7):
        sheet(i)
    lineup()
    helmets()
