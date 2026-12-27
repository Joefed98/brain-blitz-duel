# Print and monitor compositing. Only Cycles' visible pixels feed the glow.
from PIL import Image, ImageFilter, ImageColor
from pathlib import Path
import numpy as np, sys

root = Path("lit")
root.mkdir(exist_ok=True)
colors = ["FF5514", "4697FF", "FFAD06", "00F9AA", "9A32FF", "02CAFF", "FF145D"]


def tint(g, j):
    return dict(
        x=colors,
        s=["34CCFF"],
        r=colors,
        a=["FF3252", "BC4AFF", "07FCA9", "289EFF"],
        t=["FF5A22", "40BFFF", "FFAF0A", "28F3FF"],
        p=["FFB20E", "3FAEFF", "FF5425"],
        m=["FFB20E", "53BCFF", "FF531A"],
        d=["FFBA22", "4DAAFF", "FF5514"],
        v=["12EAFF", "B24CFF", "FFAC11"],
    )[g][j]


def finish(p):
    b = Image.open(p).convert("RGBA")
    x, y, X, Y = b.getbbox()
    assert min(x, y, b.width - X, b.height - Y) > 1, (p, b.getbbox())
    a = b.crop((x, y, X, Y))
    n = max(a.size)
    pad = int(n * (0.036 if p.stem[0] in "psx" else 0.105))
    b = Image.new("RGBA", (a.width + 2 * pad, a.height + 2 * pad))
    b.paste(a, (pad, pad))
    ar = np.asarray(b, dtype="f") / 255
    C = (
        np.array(
            ImageColor.getrgb(
                "#"
                + (
                    ["31CCFF", "AB4FFF", "00EFAC", "FFBC36"][int(p.stem[1])]
                    if p.stem[0] == "s"
                    else tint(p.stem[0], int(p.stem[2]))
                )
            ),
            dtype="f",
        )
        / 255
    )
    alpha = ar[:, :, 3]
    rgb = ar[:, :, :3]
    src = Image.fromarray(
        np.uint8(255 * alpha * np.clip((rgb.max(2) - 0.6) * 2.5, 0, 1))
    )

    def blur(f):
        return (
            np.asarray(src.filter(ImageFilter.GaussianBlur(max(0.5, n * f))), dtype="f")
            / 255
        )

    sp = blur(0.008)
    halo = blur(0.029)
    g = blur(0.052)
    bloom = sp * 0.29 + halo * 0.51 + g * 0.28
    edge = np.minimum(
        1,
        np.minimum(np.arange(b.width), np.arange(b.width)[::-1])[None, :]
        / (pad * 0.69),
    ) * np.minimum(
        1,
        np.minimum(np.arange(b.height), np.arange(b.height)[::-1])[:, None]
        / (pad * 0.69),
    )
    glow = np.clip(bloom * edge, 0, 1)
    lit = rgb + (1 - rgb) * (0.2 * halo + 0.16 * sp)[:, :, None] * (0.13 + C * 0.87)
    outA = alpha + (1 - alpha) * glow
    result = (
        lit * alpha[:, :, None] + C * ((1 - alpha) * glow)[:, :, None]
    ) / np.maximum(0.00001, outA[:, :, None])
    im = Image.fromarray(np.uint8(np.clip(255 * np.dstack((result, outA)), 0, 255)))
    im.save(root / p.name, compress_level=2)


for f in sorted(Path("raw").glob("[rtpdamvsx][0-3][0-6].png")):
    if sys.argv[1:] and f.stem[0] not in sys.argv[1]:
        continue
    if (
        not (root / f.name).exists()
        or (root / f.name).stat().st_mtime < f.stat().st_mtime
    ):
        finish(f)
