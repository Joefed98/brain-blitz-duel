"""Composite Cycles passes using the material IDs. Preserve the app's multiply / screen paint layers."""

from PIL import Image, ImageFilter, ImageChops, ImageColor
from pathlib import Path
import sys, json
import numpy as np

root = Path(sys.argv[1])
proof = "proof" in sys.argv
source = root / ("proof" if proof else "layers")
heads = json.load(open("docs/art/avatars/avatars.json"))["avatars"]
lights = dict(
    zip(
        [
            "amber",
            "rose-quartz",
            "ruby",
            "jade",
            "amethyst",
            "aquamarine",
            "sapphire",
            "pearl",
            "obsidian",
            "diamond",
        ],
        ["FF9A02", "FF4E9A", "FF0013", "00EE75", "A829FF", "00FFED", "2452FF", "FFDFB2", "635EA5", "92E6FF"],
    )
)


def rgb(token):
    return np.array(ImageColor.getrgb("#" + token.strip("#")), dtype=np.float32) / 255


def im(v):
    return Image.fromarray((np.clip(v, 0, 1) * 255 + 0.5).astype("uint8"))


def read(path):
    return np.array(Image.open(path).convert("RGB"), dtype=np.float32) / 255


def mix(a, b, k):
    return a * (1 - k) + b * k


def glow(x, r):
    return np.array(im(x[:, :, 0]).filter(ImageFilter.GaussianBlur(r)), dtype=np.float32)[:, :, None] / 255


def screen(a, b):
    return 1 - (1 - a) * (1 - np.minimum(b, 1))


def compose(head):
    name = head["slug"]
    p = source / name
    dest = root / ("tiny" if proof else "heads") / name
    dest.mkdir(exist_ok=True, parents=True)
    coverage = Image.open(p / "lit.png").getchannel("A")

    def write(a, key):
        img = im(a)
        img.putalpha(coverage)
        img.save(dest / (key + ".png"), compress_level=2)

    lit = read(p / "lit.png")
    shell, ring, lamp = np.split(read(p / "id.png"), 3, axis=2)
    halo = glow(ring, coverage.width * 0.036)
    spill = glow(lamp, coverage.width * 0.033)
    colour = rgb(head["defaultMain"])
    accent = rgb(head["accent"])
    if name in ["cue-ball", "top-bins", "moon-climb"]:
        colour = accent
    if name == "blackout" or name == "swish":
        accent = colour
    if name in ["pinball", "crazy-golf"]:
        colour = accent
    if name == "home-run":
        colour = rgb("FF3434")
    if name == "flightpath":
        colour = rgb("FF1864")
    tinted = colour**1.72
    # Keep contrasting instrument lights. The ring follows each pilot even under solid finishes.
    base = mix(lit, accent * 0.88 + 0.12, lamp)
    base = screen(base, spill * accent * 0.82)
    base = screen(mix(base, tinted, ring), halo * tinted * 1.22)
    highlight = np.clip((lit - 0.927) * 4.3, 0, 1) * shell
    if proof:
        write(screen(mix(base, base * rgb(head["defaultMain"]), shell), highlight), "preview")
        return
    for k in ["tint", "neon"]:
        a = base
        h = highlight
        if k == "neon":
            inner = (
                np.array(im(shell[:, :, 0]).filter(ImageFilter.MinFilter(11)), dtype=np.float32)[:, :, None]
                / 255
            )
            line = np.maximum(0, shell - inner)
            a = mix(base, base * 0.195, shell)
            a = screen(a, line + glow(line, 5) * 1.5)
            h = screen(h, glow(line, 5) * tinted)
        im(shell[:, :, 0]).save(dest / (k + "-mask.png"))
        write(a, k + "-base")
        write(h, k + "-gloss")
    for path in sorted((root / "materials").glob("*.png")):
        token = path.stem
        coat = read(path)
        if token.startswith("gem-"):
            key = token[4:]
            col = rgb(lights[key])
            # Optical pass, including light from the girdle and reflections on the dark visor.
            if key not in ["pearl", "diamond", "obsidian"]:
                coat = coat**2.05 * (0.39 + 0.685 * col)
            if key == "diamond":
                coat = coat**1.43
            if key == "obsidian":
                coat = coat**0.82
            out = mix(lit, coat, shell)
            out = mix(out, col * 0.86 + 0.14, ring)
            out = mix(out, col * 0.65 + 0.35, lamp)
            out = screen(out, (halo * 1.68 + spill * 0.77 + glow(shell, 8) * 0.134) * col)
            out = screen(out, highlight * 0.36)
        else:
            out = mix(base, coat, shell)
        write(out, token)


for h in heads:
    compose(h)
