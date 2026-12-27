"""Cycles paint plates for the five signed helmet moulds, then each game's fittings.
Run from the repository root in Blender. The same paint shells are shared between
heads on the same mould. Only the visible paint is composited through its mask.
"""

import json, re, sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path[:0] = [str(here), str(here.parents[1] / "docs/art/blender/dec27/second")]
import avatar_build as av
import identity_art as ia
from render import *
from PIL import Image, ImageChops, ImageFilter

catalogue = json.loads((ia.ROOT / "docs/art/avatars/avatars.json").read_text())
gems = {k.lower().replace(" ", "-"): v for k, v in catalogue["gems"].items()}
# Mould, game motif, visor hue. The five review pieces retain their bolt.
fittings = {
    "gemstone": (0, "matchup", "B081FF"),
    "hover": (3, "hover", "AE53FF"),
    "pinball": (3, "pinball", "FFBF37"),
    "crazy-golf": (4, "minigolf", "27FF8E"),
    "iron-wall": (1, "bastion", "40FFA1"),
    "wavefront": (0, "wavefront", "2285FF"),
    "breaker": (4, "breaker", "FF7534"),
    "fission": (2, "reactor", "EF54FF"),
    "tempo": (0, "beat", "FD337D"),
    "nucleus": (2, "letterwheel", "629BFF"),
    "blackout": (1, "lightup", "FFE521"),
    "hanoi": (3, "tower", "26FFD2"),
    "polypotions": (2, "tubes", "B858FF"),
    "safe-cracker": (1, "safe", "337FFF"),
    "swish": (4, "bintoss", "FF8C00"),
    "flightpath": (0, "landing", "FF394D"),
    "home-run": (3, "homerun", "FF1952"),
    "cue-ball": (2, "pool", "E9F6FF"),
    "blockzone": (4, "blockfall", "BD76FF"),
    "meteor": (1, "storm", "FF7B15"),
    "curl-champ": (4, "curling", "FF385E"),
    "top-bins": (0, "freekick", "27FB78"),
    "lightbender": (3, "laser", "33EAFF"),
    "cryptogrid": (1, "codebreaker", "14ECFF"),
    "high-rise": (4, "skyline", "FFE250"),
    "rainbow-bridge": (2, "bridges", "64FF41"),
    "orbit": (3, "orbit", "FF9835"),
}
root = Path(sys.argv[sys.argv.index("--") + 1])
plates = root / "plates"
s.render.resolution_x = s.render.resolution_y = 280
s.cycles.max_bounces = 4
s.cycles.adaptive_threshold = 0.067
s.render.use_persistent_data = True
s.view_settings.look = "AgX - High Contrast"


def save(path, samples=12):
    path.parent.mkdir(exist_ok=True, parents=True)
    s.cycles.samples = samples
    s.render.filepath = str(path)
    b.ops.render.render(write_still=True)


def model(i, extra=None):
    for obj in list(s.objects):
        if obj.type in ["MESH", "CURVE"]:
            b.data.objects.remove(obj, do_unlink=True)
    pilot((crew[i], False))
    shell = []
    for o in list(s.objects):
        if o.type != "MESH":
            continue
        x, y, z = o.location
        if (
            abs(z - 0.025) < 0.001
            or (i == 3 and abs(z - 0.256) < 0.001)
            or (i == 1 and abs(z - 0.231) < 0.001)
            or (
                o.data.materials[0] in [red, honey, silver, pink]
                and o.type == "MESH"
                and abs(o.data.vertices[0].co.z + 0.043) < 0.001
            )
        ):
            shell.append(o)
    assert shell
    if extra:
        _, motif, hue = extra
        colour = ia.glow("Team light", "#" + hue, 2.55)
        for o in list(s.objects):
            if o.type != "MESH" or o in shell:
                continue
            m = o.data.materials[0]
            if m in [cyan, ray, scarlet, ice, amber, pale] or (m == red and i == 1):
                if (
                    o.location.z == 0
                    and min(v.co.y for v in o.data.vertices) > 0.34
                    and max(v.co.z for v in o.data.vertices) > 0.64
                ):
                    b.data.objects.remove(o, do_unlink=True)
                else:
                    o.data.materials[0] = colour
        # Real extrusions of the game's 24-unit mark on an enamel forehead plate.
        top = [0.513, 0.493, 0.556, 0.515, 0.508][i]
        z = [0.678, 0.7, 0.71, 0.722, 0.682][i]
        disc(0.206, z, 0.125, steel, 0.018, 0, top, 12)
        disc(0.184, z + 0.024, 0.044, black, 0.012, 0, top, 12)
        paths = (ia.ROOT / f"docs/design/game-motifs/svg/{motif}.svg").read_text()
        for d in re.findall(r' d="([^"]+)"', paths):
            ob = ia.slab("Game", d, ia.Frame(12, 12, 0.0137), z + 0.024, 0.025, 0.0006, colour)
            ob.location.y = top
        for k in (-1, 1):
            poly(rect(k * 0.283, 0.484, 0.03, 0.116, 0.3 * k), 0.487, 0.165, colour, 0.014)
    return shell


def assign(obs, m):
    for o in obs:
        o.data.materials[0] = m


def paint(i):
    shell = model(i)
    # No engraving in the reusable material plate.
    for o in list(s.objects):
        if o.type == "MESH" and o not in shell:
            o.hide_render = True
    mats = {
        "chrome": ia.chrome("chrome"),
        "carbon": av.carbon("carbon"),
        "holographic": ia.holographic("foil"),
        "wireframe": av.wire("grid"),
        "lightning-core": ia.lightning_core("core"),
        "comic-ink": av.comic("ink"),
    }
    for key, g in gems.items():
        mats["gem-" + key] = av.cut_material(key, g["stops"])
    for key, m in mats.items():
        path = plates / str(i) / (key + ".png")
        if path.exists():
            continue
        assign(shell, m)
        save(path, 12)


def head(name, i):
    shell = model(i, fittings.get(name))
    folder = plates / name
    assign(shell, mat("Paint", (0.84, 0.9, 1), 0.49, 0.22, 0.11))
    save(folder / "beauty.png", 18)
    assign([o for o in s.objects if o.type in ["MESH", "CURVE"]], av.black())
    assign(shell, av.emit("matte", "#FFFFFF", 1))
    s.use_nodes = False
    s.view_settings.view_transform = "Standard"
    save(folder / "mask.png", 4)
    s.view_settings.view_transform = "AgX"
    s.view_settings.look = "AgX - High Contrast"
    s.use_nodes = True


def composite(name, i):
    # The app multiplies player colour through a luminance mask, then screens the highlights.
    folder = root / "heads" / name
    folder.mkdir(exist_ok=True, parents=True)
    beauty = Image.open(plates / name / "beauty.png").convert("RGBA")
    mask = Image.open(plates / name / "mask.png").convert("L")
    coverage = beauty.getchannel("A")
    mask = ImageChops.multiply(mask, coverage)
    rim = ImageChops.subtract(mask, mask.filter(ImageFilter.MinFilter(7)))
    bloom = rim.filter(ImageFilter.GaussianBlur(4))
    highlights = ImageChops.multiply(beauty.convert("L").point(lambda x: max(0, x - 227) * 2.3), mask)

    def write(image, key):
        image.putalpha(coverage)
        image.save(folder / (key + ".png"))

    for paint in ("tint", "neon"):
        mask.save(folder / (paint + "-mask.png"))
        base = beauty.convert("RGB")
        spec = highlights.convert("RGB")
        if paint == "neon":
            base = Image.composite(base.point(lambda x: x * 0.28), base, mask)
            base = ImageChops.screen(base, ImageChops.add(rim, bloom, scale=0.86).convert("RGB"))
            spec = ImageChops.screen(spec, Image.merge("RGB", (bloom, rim, ImageChops.add(rim, bloom))))
        write(base, paint + "-base")
        write(spec, paint + "-gloss")
    for path in sorted((plates / str(i)).glob("*.png")):
        coat = Image.open(path).convert("RGB")
        if path.stem.startswith("gem-"):
            stops = gems[path.stem[4:]]["stops"]
            shine = Image.new("RGB", beauty.size, stops[0])
            light = ImageChops.multiply(shine, ImageChops.add(rim, bloom).convert("RGB"))
            coat = ImageChops.screen(coat, light)
        write(Image.composite(coat, beauty.convert("RGB"), mask), path.stem)


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 2 :]
    if "plates" in args:
        for i in range(len(crew)):
            paint(i)
    if "heads" in args:
        for name in crew + list(fittings):
            if not (plates / name / "mask.png").exists():
                head(name, crew.index(name) if name in crew else fittings[name][0])
    if "composite" in args:
        for name in crew + list(fittings):
            composite(name, crew.index(name) if name in crew else fittings[name][0])
