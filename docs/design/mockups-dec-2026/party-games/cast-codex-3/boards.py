"""Joulz pick sheets, 2x. Numbers identify independent decisions."""

from pathlib import Path
import sys, io
from functools import lru_cache
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFilter, ImageOps, ImageEnhance, ImageFont
from fontTools.ttLib import TTFont

cv2.setNumThreads(1)
work = Path(sys.argv[1])
font = TTFont("../assets/fonts/archivo-var-latin.woff2")
font.flavor = None
buf = io.BytesIO()
font.save(buf)
bg = "#090c11"
gold = "#ffbd2b"
white = "#f5f7ff"
muted = "#afbacd"
titles = {
    "H": [
        "Slipstream",
        "Guard rail",
        "Canopy",
        "Sun peak",
        "Swept vents",
        "Arch",
        "Receiver",
        "Heat sink",
        "Keel",
        "Blast gate",
        "Twin drums",
        "Delta",
    ],
    "F": [
        "Bronze",
        "Brushed silver",
        "Gunmetal",
        "Obsidian black",
        "Gold",
        "Diamond plate",
        "Rose copper",
        "Mirror chrome",
    ],
    "L": ["Cyan", "Gold", "Red", "White"],
    "K": [
        "Twin cells",
        "Half cape",
        "Blast shield",
        "Induction cuff",
        "Aerial array",
        "Hip reserves",
        "Discharge fins",
        "Field ring",
    ],
    "B": ["Scout", "Standard", "Heavy", "Siege"],
}


@lru_cache(None)
def face(size, weight):
    f = ImageFont.truetype(io.BytesIO(buf.getvalue()), size * 2)
    f.set_variation_by_axes([weight, 102])
    return f


def text(im, x, y, msg, size=16, colour=white, weight=720, align="lm", width=None):
    d = ImageDraw.Draw(im)
    f = face(size, weight)
    if width:
        assert f.getlength(msg) <= width * 2, (msg, f.getlength(msg), width)
    box = d.textbbox((x * 2, y * 2), msg, font=f, anchor=align)
    assert box[0] >= 0 and box[2] <= im.width and box[1] >= 0 and box[3] <= im.height, (
        msg,
        box,
    )
    d.text((x * 2, y * 2), msg, colour, font=f, anchor=align)


def bar(im, x, y, w, h, col):
    im.paste(col, (2 * x, 2 * y, 2 * (x + w), 2 * (y + h)))


def page(w, h, num, title, note):
    im = Image.new("RGB", (w * 2, h * 2), bg)
    text(im, 24, 38, title, 31, white, 890)
    text(im, w - 25, 39, note, 15, muted, 620, "rm")
    bar(im, 24, 74, w - 48, 1, "#3f4859")
    bar(im, 24, 74, (w - 48) * num // 7, 1, gold)
    text(im, 24, h - 23, "Joulz    /    Armoury", 14, white, 820)
    text(im, w - 24, h - 23, f"0{num}   /   07", 14, muted, 720, "rm")
    return im


def label(im, x, y, code, w):
    bar(im, x, y - 12, 3, 24, gold)
    text(im, x + 12, y, code, 25, white, 890, width=61)
    text(
        im,
        x + w - 5,
        y,
        titles[code[0]][int(code[1:]) - 1],
        16,
        muted,
        670,
        "rm",
        w - 80,
    )


@lru_cache(None)
def stage(w, h, tone=0):
    u, v = np.ogrid[-1 : 1 : h * 2j, -1 : 1 : w * 2j]
    m = Image.fromarray(
        (255 * np.clip(1 - 0.64 * v * v - 0.59 * u * u, 0, 1)).astype("uint8")
    )
    return ImageOps.colorize(
        m,
        *[("#1a202a", "#596577"), ("#06090d", "#182032"), ("#b3bdcc", "#fcfcfa")][tone],
    )


@lru_cache(None)
def art(tag):
    src = Image.open(work / (tag + ".png")).convert("RGBA")
    l, t, r, b = src.getbbox()
    if tag[0] in "BP" or tag.endswith("s"):
        assert min(l, t, src.width - r, src.height - b) > 0, (tag, src.getbbox())
    if tag[0] == "H":
        assert t > 0, (tag, t)
    a = np.array(src.convert("RGB"))
    a = cv2.bilateralFilter(a, 7, 58, 3.5)
    im = ImageEnhance.Color(Image.fromarray(a)).enhance(1.1)
    im.putalpha(src.getchannel("A"))
    return im


def put(im, tag, x, y, w, h, tone=0):
    a = art(tag).resize((w * 2, h * 2), Image.Resampling.LANCZOS)
    im.paste(stage(w, h, tone), (x * 2, y * 2))
    im.paste(a, (x * 2, y * 2), a)


def save(im, key):
    im.save(key + ".png", compress_level=4)


def helmets():
    im = page(
        1296,
        1178,
        1,
        "Helmet shapes",
        "Front and three-quarter    /    F3 gunmetal    /    L1 cyan",
    )
    for j in range(12):
        x = 24 + j % 3 * 420
        y = 94 + j // 3 * 262
        tag = f"H{j+1}"
        for v in range(2):
            put(im, tag + str(v), x + v * 205, y, 203, 203)
        label(im, x, y + 227, tag, 408)
    save(im, "01-helmets")


def samples(k):
    finish = k == "F"
    w, h = (305, 283) if finish else (239, 290)
    im = page(
        48 + 4 * w + 36,
        143 + 2 * (h + 60),
        2 if finish else 4,
        "Armour finishes" if finish else "Signature kit",
        (
            "H1    /    B2    /    L1 cyan    /    Fixed studio light"
            if finish
            else "H1    /    F3    /    L1    /    B2    /    View turns to show the kit"
        ),
    )
    for j in range(8):
        x = 24 + j % 4 * (w + 12)
        y = 94 + j // 4 * (h + 60)
        tag = k + str(j + 1)
        put(im, tag, x, y, w, h)
        label(im, x, y + h + 25, tag, w)
    save(im, "02-finishes" if finish else "04-kit")


def energy():
    im = page(
        1156,
        794,
        3,
        "Energy colour",
        "H1    /    F3    /    B2    /    Constant output from visor, bolt and seams",
    )
    for j in range(4):
        x = 24 + j * 280
        tag = f"L{j+1}"
        label(im, x, 110, tag, 268)
        for v in range(2):
            y = 139 + v * 306
            put(im, tag + str(v), x, y, 268, 248, v + 1)
            text(
                im,
                x + 10,
                y + 16,
                ["Dark scene", "Bright scene"][v],
                13,
                white if v == 0 else bg,
                730,
                "lm",
            )
    save(im, "03-light")


def lineup(body):
    count = 5 if body else 4
    w = 266 if body else 328
    im = page(
        48 + count * w,
        659,
        5 if body else 7,
        "Armour weight" if body else "Three combinations",
        (
            "Signed skeleton    /    Fixed height and reach    /    H1    F3    L1"
            if body
            else "Helmet    /    Finish    /    Light    /    Kit    /    Body"
        ),
    )
    a = stage(w * count, 422)
    im.paste(a, (48, 192))
    for j in range(count):
        x = 24 + j * w
        cx = x + w // 2
        tag = "B0" if not j else ("B" if body else "P") + str(j)
        src = art(tag)
        s = 822 / src.height
        a = src.resize((round(src.width * s), 822), Image.Resampling.LANCZOS)
        assert a.width <= w * 2
        shadow = Image.new("L", (456, 72))
        ImageDraw.Draw(shadow).ellipse((32, 25, 424, 53), 190)
        im.paste(
            "#060810",
            (cx * 2 - 228, 947, cx * 2 + 228, 1019),
            shadow.filter(ImageFilter.GaussianBlur(10)),
        )
        im.paste(a, (cx * 2 - a.width // 2, 199), a)
        if j == 0:
            text(im, cx, 555, "Captain Joulz", 21, white, 840, "mm")
            text(im, cx, 584, "Signed reference", 14, muted, 620, "mm")
        elif body:
            text(im, cx, 554, tag, 27, gold, 890, "mm")
            text(im, cx, 584, titles["B"][j - 1], 17, white, 730, "mm")
        else:
            text(im, cx, 553, ["", "A", "B", "C"][j], 24, gold, 890, "mm")
            text(
                im,
                cx,
                585,
                [
                    "",
                    "H1   F1   L2   K2   B1",
                    "H8   F6   L1   K4   B4",
                    "H6   F4   L3   K8   B2",
                ][j],
                20,
                white,
                820,
                "mm",
                w - 10,
            )
    save(im, "05-body" if body else "07-combinations")


def small():
    folder = Path("../../../action-redesign")
    game = [
        Image.open(folder / (name + ".webp"))
        .convert("RGB")
        .crop(box)
        .resize((256, 186), Image.Resampling.LANCZOS)
        for name, box in [
            ("grappler", (454, 413, 624, 537)),
            ("moon-climb", (526, 465, 754, 631)),
        ]
    ]
    im = page(
        1176,
        723,
        6,
        "40 px test",
        "Grappler and Moon Climb    /    View the 2× PNG at 50%",
    )
    for j in range(12):
        x = 24 + (j % 3) * 380
        y = 100 + (j // 3) * 143
        code = "H" + str(j + 1)
        text(im, x + 2, y + 14, code, 24, white, 880)
        text(im, x + 171, y + 14, "Dark", 14, muted, 640, "mm")
        text(im, x + 304, y + 14, "Light", 14, muted, 640, "mm")
        put(im, code + "0", x, y + 36, 93, 93)
        a = art(code + "s")
        a = a.crop(a.getbbox())
        a = a.resize((round(a.width * 80 / a.height), 80), Image.Resampling.LANCZOS)
        for v in range(2):
            px = (x + 107 + 133 * v) * 2
            py = (y + 36) * 2
            im.paste(game[v], (px, py))
            im.paste(a, (px + 128 - a.width // 2, py + 53), a)
    save(im, "06-small")


if __name__ == "__main__":
    helmets()
    small()
    samples("F")
    energy()
    samples("K")
    lineup(True)
    lineup(False)
