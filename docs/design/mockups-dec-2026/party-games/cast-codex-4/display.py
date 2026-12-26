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
    "switch": ("Switch", "Ruby carbon", "#ff6457", "Swept brow"),
    "bank": ("Bank", "Struck gold", "#ffbd30", "Heat sinks"),
    "luna": ("Luna", "Pearl ceramic", "#e0f1ff", "Canopy"),
    "relay": ("Relay", "Jade titanium", "#53efbb", "Split brow"),
    "surge": ("Surge", "Sapphire steel", "#5ca8ff", "Delta"),
    "veil": ("Veil", "Dark matter", "#c08aff", "Inset coil"),
}


@lru_cache(None)
def backdrop(w, h, light="#505968", dark="#161c27"):
    y, x = np.ogrid[-1 : 1 : h * 1j, -1 : 1 : w * 1j]
    mask = Image.fromarray(
        (np.clip(1 - y * y * 0.8 - x * x * 0.51, 0, 1) * 255).astype("uint8")
    )
    return ImageOps.colorize(mask, dark, light)


crew = ["switch", "bank", "luna", "relay", "surge", "veil"]


@lru_cache(None)
def raw(tag):
    im = Image.open(work / (tag + ".png")).convert("RGBA")
    l, t, r, b = im.getbbox()
    assert t > 0 and (
        tag.startswith(("head-", "flow")) or min(l, t, im.width - r, im.height - b) > 0
    ), (tag, im.getbbox())
    a = np.array(im.convert("RGB"))
    a = cv2.bilateralFilter(a, 7, 62, 3)
    if im.height >= 480 or tag.startswith("flow"):
        a = cv2.addWeighted(a, 0.29, cv2.medianBlur(a, 3), 0.71, 0)
    m = ImageEnhance.Color(Image.fromarray(a)).enhance(1.14)
    m.putalpha(im.getchannel("A"))
    return m


def reference(tag, who):
    if tag.startswith("flow"):
        return raw("head-captain").resize(raw(tag).size, Image.Resampling.LANCZOS)
    return raw(tag.replace(who, "captain"))


def bloom(rgb, colour, alpha):
    # Gather the brightest powered details, then scatter light onto the
    # surrounding metal. The signed alpha is applied AFTER the optical pass.
    a = rgb.astype(np.float32) / 255
    c = np.array(list(bytes.fromhex(colour[1:])), np.float32) / 255
    energy = np.clip((a.min(2) - 0.62) * 3.7, 0, 1) * alpha / 255
    # Separate the white ceramic from the peak emission in its glass.
    if colour == meta["luna"][2]:
        energy = np.clip((a.min(2) - 0.90) * 7, 0, 1) * alpha / 255
    k = max(1.1, len(a) / 170)
    halo = sum(
        cv2.GaussianBlur(energy, (0, 0), k * s) * w
        for s, w in [(1, 0.72), (4, 1.2), (9, 0.72)]
    )
    tint = c**2
    halo = np.minimum(halo * (0.56 if colour == meta["luna"][2] else 1.28), 0.64)
    a = a * (1 - 0.45 * energy[:, :, None] * (1 - tint))
    a += (1 - a) * np.clip(halo[:, :, None] * tint, 0, 1)
    return np.uint8(np.clip(a * 255, 0, 255))


@lru_cache(None)
def sculpt(tag):
    who = next(n for n in names if n in tag)
    a = raw(tag)
    ref = reference(tag, who)
    alpha = np.array(a.getchannel("A"))
    colour = np.array(a.convert("RGB"))
    if who != "captain":
        # Where a panel ends early the signed shell shows through as a
        # graphite gasket. The shell supplies both normals and edge coverage.
        gap = (np.array(ref.getchannel("A")) > 0) & (alpha < 120)
        if gap.any():
            tint = np.float32(list(bytes.fromhex(meta[who][2][1:]))) / 255
            shell = luma(np.float32(ref.convert("RGB"))[gap])
            colour[gap] = np.clip((shell[:, None] + 18) * (0.35 + 0.55 * tint), 0, 255)
        colour = bloom(colour, meta[who][2], alpha)
    m = Image.fromarray(colour)
    m.putalpha(ref.getchannel("A"))
    return m


def luma(a):
    return a @ np.array([0.299, 0.587, 0.114], np.float32)


def keyed(a, ref, who):
    # Give every skin the same display luma at each covered pixel, including
    # the inner two-tone rim. Only chroma varies. Compress chroma to fit RGB.
    alpha = np.array(ref.getchannel("A"))
    assert np.array_equal(alpha, np.array(a.getchannel("A")))
    edge = cv2.distanceTransform(np.uint8(alpha > 108), cv2.DIST_L2, 5)
    base = luma(np.float32(ref.convert("RGB")))
    target = np.clip(52 + base * 0.84, 52, 224)
    target[edge <= 2.05] = 226
    target[edge <= 1.01] = 22
    colour = np.float32(a.convert("RGB"))
    tint = np.float32(list(bytes.fromhex(meta[who][2][1:])))
    if who == "luna":
        colour = colour + np.float32([0, 46, 65])
    elif who != "captain":
        colour = colour * 1.36 + tint * 0.24
    chroma = colour - luma(colour)[:, :, None]
    gain = np.minimum(
        1,
        np.minimum(
            target / np.maximum(1, -chroma.min(2)),
            (255 - target) / np.maximum(1, chroma.max(2)),
        ),
    )
    out = np.uint8(
        np.clip(np.rint(target[:, :, None] + gain[:, :, None] * chroma), 0, 255)
    )
    assert abs(luma(out) - target).max() < 0.51
    m = Image.fromarray(out)
    m.putalpha(ref.getchannel("A"))
    return m


@lru_cache(None)
def fitted(tag, height, width=None):
    who = next(n for n in names if n in tag)
    ref = reference(tag, who)
    l, t, r, b = ref.getbbox()
    size = (width or round(height * (r - l) / (b - t)), height)

    def resize(a):
        return a.crop((l, t, r, b)).resize(size, Image.Resampling.LANCZOS)

    return keyed(resize(sculpt(tag)), resize(ref), who)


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
        "Powered glass and seams     /     One lighting rig",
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


def sprite(who, j):
    if j == 0:
        return fitted("full-" + who, 80)
    tag = who + "-" + games[j - 1]
    return fitted(tag, *[(77, 52), (104, 52), (80, None)][j - 1])


def action(who, j):
    im = game_backgrounds()[j].copy()
    d = ImageDraw.Draw(im, "RGBA")
    tag = "captain-" + games[j]
    a = sprite(who, j + 1)
    if j < 2:
        l, t, r, b = raw(tag).getbbox()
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
        top = round(y - (v - t) * a.height / (b - t))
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
    assert 0 < left < 480 - a.width and 0 < top < 320 - a.height
    im.paste(a, (left, top), a)
    return im


def field():
    im = header(
        1054, 1396, "In play", "2× composites     /     View at 50% for game size", 3
    )
    for j, (txt, size) in enumerate(
        [
            ("Standing", "40 px"),
            ("Grappler", "26 × 38.64 px"),
            ("Moon Climb", "26 × 52 px"),
            ("Downhill", "40 px test"),
        ]
    ):
        x = [236, 409, 660, 911][j]
        text(im, x, 101, txt, 16, white, 760, "mm")
        text(im, x, 124, size, 13, muted, 610, "mm")
    for j, who in enumerate(["captain"] + crew):
        y = 149 + j * 171
        title, surface, col, key = meta[who]
        text(im, 25, y + 65, title, 18, white, 840, width=147)
        text(im, 25, y + 91, surface, 14, col, 700)
        im.paste(backdrop(190, 320), (377, 2 * y))
        a = sprite(who, 0)
        im.paste(a, (472 - a.width // 2, 2 * y + 120), a)
        for g in range(3):
            im.paste(action(who, g), ((289 + 251 * g) * 2, y * 2))
    im.save("03-in-play.png")


def envelope():
    im = header(
        1450,
        1110,
        "One outline",
        "Gold traces the Captain     /     Red marks extra coverage",
        4,
    )
    for j, who in enumerate(["captain"] + crew):
        x = 223 + j * 188
        text(im, x, 115, meta[who][0], 19, meta[who][2], 780, "mm")
        for k, pose in enumerate(["Standing", "Grappler", "Moon Climb", "Downhill"]):
            y = 144 + k * 211
            if j == 0:
                text(im, 22, y + 85, pose, 15, white, 770)
                text(
                    im,
                    22,
                    y + 109,
                    ["40 px", "Swing", "Vine", "Ski"][k],
                    13,
                    muted,
                    610,
                )
            a = sprite(who, k)
            ref = sprite("captain", k)
            alpha = np.array(a.getchannel("A"))
            mask = np.array(ref.getchannel("A"))
            assert np.array_equal(alpha, mask)
            diff = abs(
                luma(np.float32(a.convert("RGB")))
                - luma(np.float32(ref.convert("RGB")))
            )
            assert diff.max() <= 1.01
            # Compare full-resolution stencilled art too, before reducing it.
            tag = "full-" + who if not k else who + "-" + games[k - 1]
            assert (
                sculpt(tag).getchannel("A").tobytes()
                == reference(tag, who).getchannel("A").tobytes()
            )
            cell = backdrop(358, 402, "#41495a", "#181e29").copy()
            scale = min(335 / a.width, 364 / a.height)
            size = tuple(round(t * scale) for t in a.size)
            outline = (
                ref.getchannel("A")
                .resize(size, Image.Resampling.BILINEAR)
                .point(lambda v: 255 if v >= 128 else 0)
            )
            inside = a.resize(size, Image.Resampling.LANCZOS)
            xx = (358 - size[0]) // 2
            yy = (402 - size[1]) // 2
            cell.paste(inside, (xx, yy), inside)
            rim = cv2.morphologyEx(
                np.array(outline),
                cv2.MORPH_GRADIENT,
                np.ones((3, 3), np.uint8),
                borderType=cv2.BORDER_CONSTANT,
                borderValue=0,
            )
            cell.paste(gold, (xx, yy, xx + size[0], yy + size[1]), Image.fromarray(rim))
            extra = Image.fromarray(np.uint8(alpha > mask) * 255).resize(
                size, Image.Resampling.NEAREST
            )
            cell.paste("#ff3322", (xx, yy, xx + size[0], yy + size[1]), extra)
            im.paste(cell, (x * 2 - 179, 2 * y))
    text(
        im,
        24,
        1017,
        "24 overlays     /     0 extra pixels     /     Identical opacity in every pose",
        21,
        white,
        810,
    )
    text(
        im,
        24,
        1050,
        "Enlarged game sprites. Each uses the Captain’s pose mask and brightness pattern. The outline follows the 50% opacity edge.",
        15,
        muted,
        600,
    )
    im.save("04-envelope.png")


def atlas():
    # Transparent mockup strips. Preserve RGB and alpha separately.
    atlas = Image.new("RGBA", (784, 480))
    for k in range(4):
        reference_sprite = sprite("captain", k)
        for j, who in enumerate(["captain"] + crew):
            a = sprite(who, k)
            assert a.width <= 112 and a.height <= 112
            assert (
                a.getchannel("A").tobytes()
                == reference_sprite.getchannel("A").tobytes()
            )
            atlas.paste(
                a, (112 * j + (112 - a.width) // 2, 120 * k + (120 - a.height) // 2)
            )
    atlas.save("poses-2x.png")


def loop():
    frames = []
    for j in range(24):
        im = Image.new("RGB", (840, 584), bg)
        for i, who in enumerate(crew):
            # The camera is locked. Retain fine detail from the higher-sample
            # beauty pass and integrate the moving light over a short shutter.
            def exposure(index):
                t = index % 24
                n = t if who == "veil" else min(t, 24 - t)
                return np.float32(sculpt("flow-%s-%02d" % (who, n)).convert("RGB"))

            motion = 0.64 * exposure(j) + 0.18 * (exposure(j - 1) + exposure(j + 1))
            base = sculpt("head-" + who).resize((264, 250), Image.Resampling.LANCZOS)
            weight = 0.57 if who == "veil" else 0.38
            a = Image.fromarray(
                np.uint8(
                    np.float32(base.convert("RGB")) * (1 - weight) + motion * weight
                )
            )
            a.putalpha(base.getchannel("A"))
            x = 8 + (i % 3) * 280
            y = 8 + (i // 3) * 292
            im.paste(backdrop(264, 250, "#454955", "#171a21"), (x, y))
            im.paste(a, (x, y), a)
            text(
                im,
                (x + 132) // 2,
                (y + 267) // 2,
                meta[who][0],
                10,
                meta[who][2],
                800,
                "mm",
            )
        frames.append(im)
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
    for f in sys.argv[2:] or [
        "lineup",
        "portraits",
        "field",
        "envelope",
        "atlas",
        "loop",
    ]:
        globals()[f]()
