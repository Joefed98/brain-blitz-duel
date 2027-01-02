"""Composite the tier casts with transparent edge light, arcs and glints."""

from PIL import Image, ImageOps, ImageDraw, ImageFilter, ImageChops, ImageEnhance
import numpy as np, math, random
from math import sin, cos, pi
from functools import lru_cache

L = Image.Resampling.LANCZOS

colors = ["ff520c", "117aff", "ffaa04", "00ffa2", "9734ff", "00cfff", "ff1056"]
bg = "#000000"


def rgb(j):
    return tuple(bytes.fromhex(colors[j]))


def tint(m, c):
    return ImageOps.colorize(m, "black", c)


def blur(m, n):
    return m.filter(ImageFilter.GaussianBlur(n))


def gain(m, g):
    return m.point(lambda p: p * g)


def glow(m, c, w):
    return ImageChops.add(
        tint(gain(blur(m, 0.008 * w), 2.3), c), tint(gain(blur(m, 0.036 * w), 3.1), c)
    )


@lru_cache(None)
def base(f, j, w, small=False):
    a = Image.open(
        "raw/H" + f[1] + ".png"
        if f.startswith("H")
        else "raw/" + (f.lower() if small else f) + str(j) + ".png"
    ).convert("RGBA")
    x, y, X, Y = a.getbbox()
    assert min(x, y, a.width - X, a.height - Y) > 8
    a = a.crop((x, y, X, Y))
    if not f.startswith("H"):
        area = np.asarray(a.getchannel("A"), dtype="float32").sum() / (
            255 * max(a.size) ** 2
        )
        target = [0.144, 0.228, 0.268, 0.346, 0.401, 0.423, 0.482][j]
        if small:
            target = [0.268, 0.354, 0.387, 0.404, 0.417, 0.452, 0.491][j]
        amount = min(
            (0.957 if j == 5 else 0.982) if small else (0.963 if j == 6 else 0.942),
            math.sqrt(target / area),
        )
    else:
        amount = {"HA": 0.971, "HM": 0.95, "HT": 0.949}[f]
    a = ImageOps.contain(a, (round(w * amount), round(w * amount)), L)
    im = Image.new("RGBA", (w, w))
    im.paste(a, ((w - a.width) // 2, (w - a.height) // 2))
    alpha = im.getchannel("A")
    c = rgb(j)
    b = Image.new("RGB", im.size, bg)
    halo = blur(alpha, w * (0.016 if f.startswith("H") else 0.056))
    b = ImageChops.add(
        b, tint(gain(halo, [0.136, 0.17, 0.177, 0.227, 0.474, 0.528, 0.67][j]), c)
    )
    if f in ("HT", "HM"):
        b = Image.new("RGB", im.size, bg)
    z = im.convert("RGB")
    z = ImageEnhance.Color(z).enhance(1.24)
    z = ImageEnhance.Contrast(z).enhance(1.055)
    b.paste(z, (0, 0), alpha)
    m = ImageChops.multiply(z.convert("L").point(lambda p: (p - 175) * 2.75), alpha)
    h = ImageChops.screen(
        tint(gain(blur(m, w * 0.032), 0.5), c), tint(gain(blur(m, w * 0.008), 0.35), c)
    )
    if f not in ("HT", "HM"):
        b = ImageChops.screen(b, h)
    return b, alpha, m


def render(f, j, w, p=0, small=False):
    b, mask, shine = base(f, j, w, small)
    if j < 4 or small:
        return b
    c = rgb(j)
    k = w / 2
    phase = p * 2 * pi
    arc = Image.new("L", (w, w))
    glint = arc.copy()
    d = ImageDraw.Draw(arc)
    g = ImageDraw.Draw(glint)

    def xy(r, t):
        return k * (1 + r * sin(t)), k * (1 - r * cos(t))

    def line(P, v, width):
        d.line(P, fill=round(v), width=max(1, round(width * w)), joint="curve")

    def spark(x, y, size, v):
        r = k * size
        g.polygon(
            [
                (x - r * 1.3, y),
                (x - 0.126 * r, y - 0.09 * r),
                (x, y - r),
                (x + 0.126 * r, y - 0.09 * r),
                (x + r * 1.3, y),
                (x + 0.126 * r, y + 0.09 * r),
                (x, y + r),
                (x - 0.126 * r, y + 0.09 * r),
            ],
            round(v),
        )

    count = [2, 4, 6][j - 4]
    for i in range(count):
        center = (i + 0.5) * 2 * pi / count + (0.29 * sin(phase + i * 1.61))
        if j == 4:
            center = 1.05 + i * 3.14
        span = [0.44, 0.87, 0.598][j - 4]
        R = [0.847, 0.833, 0.906][j - 4]
        P = []
        for h in range(46):
            u = h / 45
            t = center + span * (u - 0.5)
            ripple = (
                sin(h * 1.74 + phase * 5 + i)
                + 0.57 * sin(h * 7.55 - phase * 9 + i)
                + 1.39 * sin(h * 0.53 + phase * 3 + i)
            ) * 0.017
            r = R - 0.254 * (u - 0.5) ** 2 * 3 + ripple
            P.append(xy(r, t))
            if h in [13, 32]:
                line(
                    [
                        P[-1],
                        xy(r + 0.058, t + 0.013),
                        xy(r + 0.046, t + 0.046),
                        xy(r + 0.105, t + 0.09),
                    ],
                    151,
                    0.0016,
                )
        line(P, 182 + 71 * sin(3 * phase + i), 0.0037)
        if j == 6:
            line(
                [
                    xy(
                        (0.935 if f == "HA" else 0.867) - 0.056 * u,
                        center - 0.228 + u * 0.39,
                    )
                    for u in np.linspace(0, 1, 36)
                ],
                166,
                0.0026,
            )
    rng = random.Random(j * 132)
    for i in range(3 if j == 4 else j * 5 - 9):
        t = rng.random() * 2 * pi + phase * (-1 if i % 2 else 1)
        u = (p + rng.random()) % 1
        x, y = xy(0.53 + 0.406 * u, t)
        spark(x, y, rng.uniform(0.006, 0.032) * sin(pi * u), 226 * sin(pi * u))
    for i in range(0 if j == 4 else j - 2):
        ang = phase + 2 * pi * i / (j - 2)
        # Place the glint at the nearest polished shoulder.
        x, y = xy(0.52 + 0.093 * cos(2 * ang), [0.91, 4.2, 5.56, 2.019][i])
        R = int(0.127 * w)
        m = shine.crop((x - R, y - R, x + R, y + R)).filter(
            ImageFilter.BoxBlur(max(1, w * 0.006))
        )
        a = np.asarray(m)
        yy, xx = np.unravel_index(a.argmax(), a.shape)
        v = (0.5 + 0.5 * cos(phase * 2 + i * 7.94)) ** 3
        spark(x - R + xx, y - R + yy, 0.015 + 0.087 * v, 64 + 191 * v)
    a = ImageChops.subtract(arc, mask)
    h = ImageChops.add(a, glint)
    light = glow(h, c, w)
    light = ImageChops.add(light, tint(blur(h, w * 0.0028), c))
    light = ImageChops.add(light, tint(a, (225, 247, 255)))
    light = ImageChops.add(light, Image.merge("RGB", (glint,) * 3))
    # Specular sweep across the cast surfaces
    u = np.arange(w, dtype="float32") / w
    ramp = np.exp(
        -(((u[None, :] + 0.34 * u[:, None] - (0.66 - 0.88 * cos(phase))) / 0.095) ** 2)
    )
    m = ImageChops.multiply(Image.fromarray((ramp * 146).astype("uint8")), shine)
    light = ImageChops.add(light, tint(m, (255, 248, 219)))
    return ImageChops.screen(b, light)


def transfer(model, j, compact, key):
    w = 384 if compact else 880
    rgba = np.asarray(render(model, j, w, 0, compact), dtype="f") / 255
    mask = np.asarray(base(model, j, w, compact)[1], dtype="f") / 255
    # Restore coverage for light outside the solid. Keep the central opening transparent.
    alpha = np.maximum(mask, rgba.max(2))
    edge = np.minimum(np.arange(w), np.arange(w)[::-1]) / (
        w * (0.012 if compact else 0.029)
    )
    fade = np.clip(np.minimum(edge[:, None], edge[None, :]), 0, 1)
    image = np.dstack((rgba / np.maximum(0.00001, alpha[:, :, None]), alpha * fade))
    Image.fromarray(np.uint8(np.clip(image * 255, 0, 255))).save("lit/" + key + ".png")


if __name__ == "__main__":
    from pathlib import Path

    Path("lit").mkdir(exist_ok=True)
    for i, f in enumerate(["F", "F", "F", "F", "S", "F", "HA"]):
        transfer(f, i, False, "r0" + str(i))
    for i, f in enumerate(["F", "F", "F", "U", "S", "L", "HT"]):
        transfer(f, i, True, "x0" + str(i))
    transfer("HM", 6, True, "medium")
