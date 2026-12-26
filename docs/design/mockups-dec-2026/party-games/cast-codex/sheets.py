"""2x review boards. All layout units below are logical pixels."""

import sys, io
from pathlib import Path
from functools import lru_cache
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageOps, ImageEnhance
from fontTools.ttLib import TTFont
import numpy as np
import cv2

cv2.setNumThreads(1)
work = Path(sys.argv[1])
font = TTFont("../assets/fonts/archivo-var-latin.woff2")
font.flavor = None
buf = io.BytesIO()
font.save(buf)
names = ["Captain Joulz", "Spark", "Ohm", "Flux", "Ember", "Static", "Coil"]
kits = [
    ("Standard issue", ""),
    ("Slipstream", "Afterburn"),
    ("Breakwater", "Pile driver"),
    ("Orbit", "Polarity"),
    ("Hotshot", "Kiln"),
    ("Red flag", "Crosscut"),
    ("Grapnel", "Reel"),
]
gear = [
    "Gold cape",
    "Racing scarf and heel jets",
    "Grounding shield",
    "Field ring",
    "Thermal axe",
    "Discharge baton",
    "Line launcher",
]
accent = ["#ffc63c", "#ffdb38", "#4ce5ae", "#c198ff", "#ff8656", "#ff6681", "#64c8ff"]
pick = ["0a1", "1a1", "2a0", "3a0", "4a0", "5a0", "6a1"]
white = "#f6f8ff"
muted = "#b4bfd6"
bg = "#090c15"


@lru_cache(None)
def face(size, weight):
    f = ImageFont.truetype(io.BytesIO(buf.getvalue()), size * 2)
    f.set_variation_by_axes([weight, 104])
    return f


def text(im, x, y, t, size=15, col=white, w=720, anchor="lm", limit=None):
    f = face(size, w)
    while limit and f.getlength(t) > limit * 2:
        size -= 1
        assert size >= 10
        f = face(size, w)
    d = ImageDraw.Draw(im)
    box = d.textbbox((x * 2, y * 2), t, font=f, anchor=anchor)
    assert box[0] >= 0 and box[2] <= im.width and box[1] >= 0 and box[3] <= im.height, (
        t,
        box,
    )
    d.text((x * 2, y * 2), t, col, font=f, anchor=anchor)


def rect(im, x, y, w, h, col, r=0):
    ImageDraw.Draw(im).rounded_rectangle(
        (x * 2, y * 2, (x + w) * 2 - 1, (y + h) * 2 - 1), r * 2, col
    )


def light(im, x, y, w, h, col="#495679", base="#151b2b"):
    u, v = np.ogrid[-1 : 1 : h * 2j, -1 : 1 : w * 2j]
    m = Image.fromarray(
        (np.maximum(0, 1 - 0.66 * v * v - 0.57 * u * u) * 255).astype("uint8")
    )
    im.paste(ImageOps.colorize(m, base, col), (2 * x, 2 * y))


def board(w, h, title, sub):
    im = Image.new("RGB", (2 * w, 2 * h), bg)
    text(im, 32, 35, title, 30, white, 880)
    text(im, w - 32, 36, sub, 14, muted, 610, "rm")
    return im


@lru_cache(None)
def art(tag):
    a = Image.open(work / (tag + ".png")).convert("RGBA")
    l, t, r, b = a.getbbox()
    assert l > 0 and t > 0 and r < a.width and b < a.height, (tag, a.getbbox())
    a = a.crop((l, t, r, b))
    rgb = cv2.bilateralFilter(np.array(a.convert("RGB")), 7, 48, 3)
    p = ImageEnhance.Color(Image.fromarray(rgb)).enhance(1.16)
    p.putalpha(a.getchannel("A"))
    return p


def figure(im, tag, x, y, scale=None, height=None, mode="", width=None):
    a = art(tag)
    s = height * 2 / a.height if height else scale * 2 / 355
    w, h = round(a.width * s), round(a.height * s)
    if width:
        assert w <= width * 2, (tag, w, width)
    a = a.resize((w, h), Image.Resampling.LANCZOS)
    px, py = round(x * 2 - w / 2), round(y * 2 - h)
    assert px >= 0 and py >= 0 and px + w <= im.width
    if mode == "ghost":
        alpha = a.getchannel("A")
        glow = alpha.filter(ImageFilter.MaxFilter(5))
        im.paste(
            "#9bf8ff",
            (px, py, px + w, py + h),
            Image.fromarray(
                np.maximum(0, np.array(glow, dtype=int) - np.array(alpha)).astype(
                    "uint8"
                )
            ),
        )
        a = ImageOps.colorize(a.convert("L"), "#164667", "#c3fbff")
        a.putalpha(alpha.point(lambda v: v * 0.59))
    elif mode == "ink":
        alpha = a.getchannel("A")
        a = Image.new("RGBA", a.size, "#070a13")
        a.putalpha(alpha)
    else:
        m = Image.new("L", (w, round(h * 0.14)))
        ImageDraw.Draw(m).ellipse((0.15 * w, 0.04 * h, 0.85 * w, 0.098 * h), 170)
        im.paste(
            "#060917",
            (px, round(y * 2 - h * 0.07), px + w, round(y * 2 - h * 0.07) + m.height),
            m.filter(ImageFilter.GaussianBlur(0.022 * h)),
        )
    im.paste(a, (px, py), a)


def arena(im, x, y, tag, style):
    pale = style == 1
    light(
        im,
        x,
        y,
        192,
        126,
        "#f7fdff" if pale else "#203850",
        "#99c2d4" if pale else "#0b1120",
    )
    d = ImageDraw.Draw(im)
    for j in range(5):
        for pts in [
            ((x + 48 * j, y), (x + 72 * j - 48, y + 125)),
            ((x, y + 29 * j), (x + 191, y + 29 * j)),
        ]:
            d.line(
                (
                    [(u * 2, v * 2) for u, v in pts]
                    if pts[1][0] >= x and pts[1][0] < x + 192
                    else [(2 * x, 2 * y), (2 * x, 2 * y)]
                ),
                "#90b3c5" if pale else "#31485c",
                2,
            )
    d.ellipse(
        ((x + 51) * 2, (y + 72) * 2, (x + 141) * 2, (y + 94) * 2),
        outline="#5490a7" if pale else "#67dcea",
        width=3,
    )
    figure(im, tag, x + 96, y + 84, height=40, mode="ghost" if style == 2 else "")


def card(i, tag):
    im = Image.new("RGB", (600, 620), "#171d2b")
    light(im, 0, 0, 300, 212, accent[i], "#141828")
    a = art(tag)
    a = a.resize((round(a.width * 705 / a.height), 705), Image.Resampling.LANCZOS)
    im.paste(a, (300 - a.width // 2, 26), a)
    rect(im, 0, 210, 300, 100, "#171d2b")
    rect(im, 0, 209, 300, 2, accent[i])
    text(im, 17, 237, names[i], 23, white, 860)
    text(im, 17, 268, kits[i][0], 14, muted)
    rect(im, 169, 237, 114, 41, "#ffbf22", 12)
    text(im, 226, 257, "Get for 800", 14, "#151115", 830, "mm")
    return im


def page(i):
    tag = pick[i]
    im = board(
        1280, 932, names[i], f"Joulz   /   Party games      •      {i:02}   /   06"
    )
    for j, key in enumerate(["0a", str(i) + "a", str(i) + "b"]):
        x = 28 + j * 412
        light(im, x, 78, 400, 385, "#495671" if j != 1 else "#566787")
        for v in range(2):
            figure(im, key + str(v), x + 100 + 200 * v, 438, 110, width=198)
            text(
                im,
                x + 100 + 200 * v,
                103,
                ["Front", "Three-quarter"][v],
                12,
                muted,
                600,
                "mm",
            )
        text(
            im,
            x + 4,
            490,
            ["Captain Joulz", "A   /   " + kits[i][0], "B   /   " + kits[i][1]][j],
            18,
            accent[i] if j == 1 else white,
            800,
        )
        if j == 1:
            text(im, x + 393, 490, "Pick", 14, muted, 710, "rm")
    rect(im, 28, 522, 1224, 1, "#30384d")
    text(im, 30, 564, gear[i], 22, white, 810)
    text(im, 629, 565, "40 px at 50% zoom", 13, muted, 600, "rm")
    for j, label in enumerate(["Dark arena", "Light arena", "Ghost"]):
        x = 30 + j * 204
        arena(im, x, 596, tag, j)
        text(im, x + 96, 745, label, 14, muted, 660, "mm")
    rect(im, 30, 779, 600, 110, "#c8d4e6", 10)
    for j, key in enumerate(pick):
        figure(im, key, 73 + j * 85, 854, height=40, mode="ink")
        text(im, 73 + j * 85, 869, names[j].split()[0], 11, "#151929", 750, "mm")
    light(im, 652, 580, 266, 309, "#273f57", "#0c1423")
    figure(im, tag, 785, 874, height=246, mode="ghost")
    text(im, 785, 605, "Ghost", 14, white, 680, "mm")
    text(im, 1102, 555, "Shop card", 14, muted, 680, "mm")
    im.paste(card(i, tag), (1904, 1160))
    im.save(names[i].lower() + ".png")


def lineup():
    im = board(1750, 630, "The Joulz cast", "Party games    /    Recommended squad")
    light(im, 0, 76, 1750, 408, "#536482", "#192338")
    for j, i in enumerate([1, 4, 2, 0, 3, 5, 6]):
        x = 125 + j * 250
        figure(im, pick[i], x, 457, 149, width=248)
        rect(im, x - 18, 498, 36, 3, accent[i])
        text(im, x, 529, names[i], 22, white, 840, "mm")
        text(im, x, 553, kits[i][0], 13, muted, 650, "mm")
        figure(im, pick[i], x, 614, height=40)
    im.save("lineup.png")


def overview():
    im = board(
        1344,
        70 + 6 * 344 + 26,
        "The armoury",
        "Captain Joulz    /    Front and three-quarter    /    One scale",
    )
    for i in range(1, 7):
        y = 70 + (i - 1) * 344
        for j, key in enumerate(["0a", str(i) + "a", str(i) + "b"]):
            x = 24 + j * 436
            light(im, x, y + 39, 424, 296, "#4e607e", "#172034")
            text(
                im,
                x + 8,
                y + 18,
                [
                    "Captain Joulz",
                    names[i] + "   /   A   " + kits[i][0],
                    names[i] + "   /   B   " + kits[i][1],
                ][j],
                16,
                accent[i] if j == 1 else white,
                810,
            )
            if j == 1:
                text(im, x + 415, y + 18, "Pick", 13, muted, 660, "rm")
            for v in (0, 1):
                figure(im, key + str(v), x + 106 + 212 * v, y + 319, 110, width=205)
    im.save("comparison.png")


if __name__ == "__main__":
    for i in range(1, 7):
        page(i)
    lineup()
    overview()
