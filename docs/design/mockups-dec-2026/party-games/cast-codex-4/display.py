"""Presentation at 2x. All three action cameras come from forge.py."""

from pathlib import Path
from functools import lru_cache
from PIL import Image, ImageDraw, ImageFilter, ImageOps, ImageEnhance
import sys, json
import cv2, numpy as np

sys.path.insert(0, str(Path("../cast-codex-3").resolve()))
from boards import text, bar, work, white, muted, gold, bg

cv2.setNumThreads(1)
names = ["switch", "luna", "bank", "captain", "veil", "relay", "surge"]
games = ["swing", "climb", "ski"]
meta = {
    "captain": ("Captain Joulz", "Black and gold", "#ffbd26", "Signed reference"),
    "switch": ("Switch", "Ruby carbon", "#ff6457", "H1   K2   B1"),
    "bank": ("Bank", "Struck gold", "#ffbd30", "H8   K4   B4"),
    "luna": ("Luna", "Pearl ceramic", "#e0f1ff", "H3   K1   B2"),
    "relay": ("Relay", "Jade titanium", "#53efbb", "H7   K5   B2"),
    "surge": ("Surge", "Sapphire steel", "#5ca8ff", "H12   K7   B3"),
    "veil": ("Veil", "Dark matter", "#c08aff", "H6   K8   B2"),
}


@lru_cache(None)
def backdrop(w, h, light="#505968", dark="#161c27"):
    y, x = np.ogrid[-1 : 1 : h * 1j, -1 : 1 : w * 1j]
    mask = Image.fromarray(
        (np.clip(1 - y * y * 0.8 - x * x * 0.51, 0, 1) * 255).astype("uint8")
    )
    return ImageOps.colorize(mask, dark, light)


@lru_cache(None)
def sculpt(tag):
    im = Image.open(work / (tag + ".png")).convert("RGBA")
    l, t, r, b = im.getbbox()
    assert t > 0 and (
        tag.startswith(("head-", "flow")) or min(l, t, im.width - r, im.height - b) > 0
    ), (tag, im.getbbox())
    a = np.array(im.convert("RGB"))
    a = cv2.bilateralFilter(a, 7, 62, 3)
    if im.height >= 480:
        a = cv2.addWeighted(a, 0.29, cv2.medianBlur(a, 3), 0.71, 0)
    m = ImageEnhance.Color(Image.fromarray(a)).enhance(1.115)
    m.putalpha(im.getchannel("A"))
    return m


def fitted(tag, height):
    a = sculpt(tag)
    a = a.crop(a.getbbox())
    return a.resize(
        (round(height * a.width / a.height), height), Image.Resampling.LANCZOS
    )


def header(w, h, title, sub, n):
    im = Image.new("RGB", (w * 2, h * 2), bg)
    text(im, 26, 40, title, 32, white, 880)
    text(im, w - 26, 42, sub, 15, muted, 610, "rm")
    bar(im, 26, 77, w - 52, 1, "#303846")
    bar(im, 26, 77, 80, 2, gold)
    text(im, 26, h - 22, "Joulz    /    Armoury", 14, white, 790)
    text(im, w - 26, h - 22, "Squad study     /     0" + str(n), 14, muted, 650, "rm")
    return im


def lineup():
    w = 1776
    im = header(
        w,
        755,
        "The Joulz squad",
        "One scale     /     Six finishes beside Captain Joulz",
        1,
    )
    im.paste(backdrop(3456, 912, "#606979", "#222733"), (48, 192))
    for j, who in enumerate(names):
        x = 150 + j * 246
        title, surface, col, key = meta[who]
        a = sculpt("full-" + who)
        a = a.crop(a.getbbox())
        assert a.width < 493, (who, a.width)
        shadow = Image.new("L", (460, 64))
        ImageDraw.Draw(shadow).ellipse((44, 15, 416, 51), 205)
        im.paste(
            "#050709",
            (2 * x - 230, 1000, 2 * x + 230, 1064),
            shadow.filter(ImageFilter.GaussianBlur(13)),
        )
        im.paste(a, (2 * x - a.width // 2, 1030 - a.height), a)
        bar(im, x - 16, 571, 32, 3, col)
        text(im, x, 599, title, 23, white, 840, "mm")
        text(im, x, 627, surface, 16, col, 690, "mm")
        a = fitted("full-" + who, 80)
        im.paste(a, (2 * x - a.width // 2, 1310), a)
    text(im, w // 2, 710, "40 px at 50% zoom", 12, muted, 660, "mm")
    im.save("01-squad.png")


def portraits():
    im = header(
        1296,
        1068,
        "The finishes",
        "Same light and lens     /     Numbers refer to the pick sheets",
        2,
    )
    for j, who in enumerate(["switch", "bank", "luna", "relay", "surge", "veil"]):
        x = 24 + (j % 3) * 420
        y = 96 + 463 * (j // 3)
        title, surface, col, key = meta[who]
        a = sculpt("head-" + who)
        a = a.resize((816, 772), Image.Resampling.LANCZOS)
        im.paste(backdrop(816, 772, "#565e69", "#1d232e"), (2 * x, 2 * y))
        im.paste(a, (2 * x, 2 * y), a)
        bar(im, x, y + 396, 4, 43, col)
        text(im, x + 14, y + 405, surface, 22, white, 840)
        text(im, x + 14, y + 432, title, 14, col, 700)
        text(im, x + 405, y + 419, key, 15, muted, 710, "rm")
    im.save("02-finishes.png")


@lru_cache(None)
def game_backgrounds():
    sys.path.insert(0, str(Path("../cast-codex-2").resolve()))
    from games import backgrounds

    source = Path(
        "../../../../../screenshots/downhill-build-dec-2026/downhill-sheet-390x844.png"
    )
    snow = (
        Image.open(source)
        .convert("RGB")
        .crop((26, 342, 413, 600))
        .resize((480, 320), Image.Resampling.LANCZOS)
    )
    return [*backgrounds()[:2], snow]


def action(who, j):
    im = game_backgrounds()[j].copy()
    d = ImageDraw.Draw(im, "RGBA")
    tag = who + "-" + games[j]
    sprite = sculpt(tag)
    l, t, r, b = sprite.getbbox()
    a = fitted(tag, 80)
    if j < 2:
        u, v = json.loads((work / (tag + ".json")).read_text())["L"]
        x, y = [(163, 125), (99, 171)][j]
        if j == 1:
            d.line(
                [(96, 151), (98, 184), (96, 234), (97, 269), (93, 319)], "#4f7e23", 5
            )
            for k in range(11):
                z = 161 + k * 15
                s = (-1) ** k
                d.polygon(
                    [(96, z), (96 + 12 * s, z - 6), (96 + 16 * s, z + 4)], "#7faf33"
                )
        left = round(x - (u - l) * a.width / (r - l))
        top = round(y - (v - t) * 80 / (b - t))
    else:
        x, y = 246, 285
        left = x - a.width // 2
        top = y - 80
        d.ellipse((x - 37, y - 11, x + 29, y + 1), (24, 42, 84, 89))
        for s in (-1, 1):
            d.line((x + 8 * s, y - 6, x + 14 * s - 14, 320), (255, 255, 255, 136), 2)
        for k in range(38):
            u = x + 18 + (k * 17 % 41)
            v = y - 11 + ((k * 19) % 23)
            d.ellipse((u, v, u + 2, v + 2), (247, 248, 255, 148))
    assert 0 < left < 480 - a.width and 0 < top < 240 and a.height == 80
    alpha = a.getchannel("A")
    mask = Image.new("L", im.size)
    mask.paste(alpha, (left, top))
    im.paste("#070a12", (0, 0, 480, 320), mask.filter(ImageFilter.MaxFilter(3)))
    if j < 2:
        # A rim on the upper left, half a logical pixel at play size.
        im.paste(
            meta[who][2], (-1, -1, 479, 319), mask.point(lambda v: round(v * 0.86))
        )
        a = ImageEnhance.Brightness(a).enhance(1.17)
    im.paste(a, (left, top), alpha)
    return im


def field():
    im = header(
        1054, 1375, "At 40 px", "Game composites     /     View at 50% for play size", 3
    )
    order = ["captain", "switch", "bank", "luna", "relay", "surge", "veil"]
    for j, txt in enumerate(["Standing", "Grappler", "Moon Climb", "Downhill"]):
        text(im, [236, 409, 660, 911][j], 105, txt, 16, white, 760, "mm")
    for j, who in enumerate(order):
        y = 128 + j * 171
        title, surface, col, key = meta[who]
        text(im, 25, y + 65, title, 18, white, 840, width=147)
        text(im, 25, y + 91, surface, 14, col, 700)
        im.paste(backdrop(190, 320), (377, 2 * y))
        a = fitted("full-" + who, 80)
        im.paste(a, (472 - a.width // 2, 2 * y + 120), a)
        for g in range(3):
            im.paste(action(who, g), ((289 + 251 * g) * 2, y * 2))
    im.save("03-in-play.png")


def loop():
    frames = []
    for i in range(40):
        a = sculpt("flow%02d" % i)
        img = backdrop(480, 480, "#3a3451", "#0d0e19").copy()
        img.paste(a, (0, 0), a)
        frames.append(img)
    frames[0].save(
        "04-dark-matter.webp",
        save_all=True,
        append_images=frames[1:],
        duration=100,
        loop=0,
        quality=91,
        method=4,
    )


if __name__ == "__main__":
    for f in sys.argv[2:] or ["lineup", "portraits", "field", "loop"]:
        globals()[f]()
