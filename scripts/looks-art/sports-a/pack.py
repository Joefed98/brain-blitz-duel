"""Packs a game's cut layers (cut.ts) into one sheet: public/sports/<folder>/<sheet>.webp and its rectangles, as TypeScript.

    python pack.py <spec.json> <layers folder> <repo root>

The spec lists each piece: its picture, how much to shrink it, and the point it hangs from. Pure Pillow; the same layers
always give the same bytes.
"""
import json
import os
import sys

from PIL import Image


def additive(im):
    """A light on black as straight alpha, for drawing with "lighter"."""
    im = im.convert("RGB")
    px = im.load()
    out = Image.new("RGBA", im.size)
    o = out.load()
    for y in range(im.size[1]):
        for x in range(im.size[0]):
            r, g, b = px[x, y]
            a = max(r, g, b)
            o[x, y] = (r * 255 // a, g * 255 // a, b * 255 // a, a) if a > 3 else (0, 0, 0, 0)
    return out


def steady(im, n):
    """The middle value of a square picture and itself turned n times round."""
    import numpy as np

    pre = im.convert("RGBa")
    a = np.stack([np.asarray(pre.rotate(360 * i / n, Image.BICUBIC)) for i in range(n)])
    return Image.fromarray(np.median(a, axis=0).round().astype(np.uint8), "RGBa").convert("RGBA")


def main():
    spec = json.load(open(sys.argv[1]))
    src, repo = sys.argv[2], sys.argv[3]
    dpr = spec["dpr"]
    pieces = []
    for p in spec["pieces"]:
        im = Image.open(f"{src}/{p.get('src', p['name'])}.png")
        im = additive(im) if p.get("light") else im.convert("RGBA")
        if p.get("turns"):  # a wheel's face that repeats: the shade baked on one side taken out by its own other turns
            im = steady(im, p["turns"])
        if p.get("clip"):  # css px of the picture to keep
            x0, y0, x1, y1 = (round(v * dpr) for v in p["clip"])
            keep = Image.new("RGBA", im.size)
            keep.paste(im.crop((x0, y0, x1, y1)), (x0, y0))
            im = keep
        box = im.getchannel("A").point(lambda v: 255 if v > 5 else 0).getbbox()
        if not box:
            raise SystemExit(f"{p['name']} is empty")
        pad = 2
        box = (max(0, box[0] - pad), max(0, box[1] - pad), min(im.size[0], box[2] + pad), min(im.size[1], box[3] + pad))
        im = im.crop(box)
        k = p.get("scale", 1)
        w, h = max(1, round(im.size[0] * k)), max(1, round(im.size[1] * k))
        if k != 1:
            im = im.convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA")
        ax, ay = p.get("at", spec.get("at", [0, 0]))
        # where the piece's top left lies from its anchor, and its size, all in css px of the signed 390 px screen
        pieces.append((p["name"], im, [round(box[0] / dpr - ax, 2), round(box[1] / dpr - ay, 2), round((box[2] - box[0]) / dpr, 2), round((box[3] - box[1]) / dpr, 2)]))
    width = spec.get("width", 1024)
    x = y = row = 0
    place = {}
    for name, im, at in sorted(pieces, key=lambda q: (-q[1].size[1], q[0])):
        if x + im.size[0] > width:
            x, y, row = 0, y + row + 2, 0
        place[name] = (x, y)
        x += im.size[0] + 2
        row = max(row, im.size[1])
    sheet = Image.new("RGBA", (width, y + row))
    for name, im, at in pieces:
        sheet.paste(im, place[name])
    out = f"{repo}/public/sports/{spec['folder']}"
    os.makedirs(out, exist_ok=True)
    sheet.save(f"{out}/{spec['sheet']}.webp", quality=spec.get("quality", 82), alpha_quality=spec.get("alpha", 80), method=6)
    total = {spec["sheet"]: os.path.getsize(f"{out}/{spec['sheet']}.webp")}
    for pl in spec.get("plates", []):
        im = Image.open(f"{src}/{pl['src']}.png").convert("RGB")
        if pl.get("clip"):
            im = im.crop([round(v * dpr) for v in pl["clip"]])
        if pl.get("width"):
            im = im.resize((pl["width"], round(im.size[1] * pl["width"] / im.size[0])), Image.LANCZOS)
        im.save(f"{out}/{pl['name']}.webp", quality=pl.get("quality", 72), method=6)
        total[pl["name"]] = os.path.getsize(f"{out}/{pl['name']}.webp")
    rows = "\n".join(f'  "{n}": [{place[n][0]}, {place[n][1]}, {im.size[0]}, {im.size[1]}, {", ".join(f"{v:g}" for v in at)}],' for n, im, at in pieces)
    ts = f"""// Written by scripts/looks-art/sports-a/pack.py from {os.path.basename(sys.argv[1])}: do not edit.
/** Each piece of public/sports/{spec['folder']}/{spec['sheet']}.webp: x, y, w, h on the sheet; then where its corner lies from its anchor and its size, in px of the signed 390 px screen. */
export const {spec['const']} = {{
{rows}
}} as const satisfies Record<string, readonly [number, number, number, number, number, number, number, number]>;
"""
    open(f"{repo}/src/lib/arcade/{spec['data']}", "w").write(ts)
    print(sheet.size, {k: f"{v / 1024:.0f} KB" for k, v in total.items()}, f"{sum(total.values())} bytes")


main()
