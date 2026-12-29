"""
The frames on the studio (stage 12 A2, docs/stage12-game-identity/plan.md row A2; Joe approved the direction on
4 Dec 2026): every frame lit by the studio's one rig in its material library (scripts/identity-art/studio.py), built
from the redraws' frame geometry (docs/design/cosmetics-redraws/blender/frames.py; the Season 1 and Championship
builders of frame_set.py and Founding's of frame_founding.py run here with the studio's metals and light). The second
pass's own lighting, aura and sparkles are not used: real light on real materials, no sparkle, star or rainbow.
Joe, 4 Dec 2026 (the colour pass): each frame's own colours pop. Its enamels, gems and neon are pushed in saturation
and brightness, lit softly from within and given a soft glow that stays a few px from the frame (pop()); the metal
stays metal, and a plaque under live words takes the colour but no glow.

Every band runs concentric with the card's own corner (the card's rx is 10 card units): a band's centreline at inset
i has corner radius 10 - i, whatever its width (`card_path`).

Card units: 1 unit = 1 card px, the card's box x 0..300, y 0..112 (y down), rendered straight down at 960 x 396 with
a 10-unit margin, transparent, with the frame's own contact shadow on the card (a shadow catcher), as the second pass,
so a render drops into the same place.

    <bpy venv>/bin/python scripts/identity-art/frame_build.py [frame id …] [--samples=N]
    <bpy venv>/bin/python scripts/identity-art/frame_build.py --check [frame id …]

Writes each frame's master (docs/art/blender/frames/<id>.webp, quality 92) and publishes it as
public/cosmetics/redrawn/frame4.<id>.webp (quality 88, under 78 KB), except Founding Supporter (a master only until A4
adds its catalogue row). --check renders again and compares with the masters as render_all.py --check does. The venv
needs bpy, pillow, numpy, scipy, OpenEXR and fonttools (the plaque's raised words are Archivo 800, cut from the app's
own variable font).
"""
import io
import math
import os
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
BLENDER = ROOT / "docs/design/cosmetics-redraws/blender"
sys.path.insert(0, str(HERE))
sys.path.insert(0, str(BLENDER))

import bpy  # noqa: E402

import frames as F  # noqa: E402 (the geometry)
import lib  # noqa: E402 (stones and pearls build their own glass through it)
import studio  # noqa: E402

# The frames' glow hugs the frame (Joe: a few px, never a haze over the card or under the name): the studio's two
# spreads as a share of the render's 396 px height, about 3 and 8 px here (1 and 3 px on a 358 px card), against the
# Captain's 5 and 18.
studio.GLOW_NEAR = 0.008
studio.GLOW_FAR = 0.02
studio.GLOW_GAIN = 1.3


def card_clip(h, w):
    """The card's own outline (x 0..300, y 0..112, rx 10 card units) in the render's pixels, antialiased: the frames'
    glow is multiplied by it, so no glow draws outside the card's outer edge (Joe, 4 Dec 2026)."""
    import numpy as np
    from PIL import Image, ImageDraw

    k, ux, uy = 4, w / (W + 2 * M), h / (H + 2 * M)
    big = Image.new("L", (w * k, h * k), 0)
    ImageDraw.Draw(big).rounded_rectangle(
        (M * ux * k, M * uy * k, (M + W) * ux * k - 1, (M + H) * uy * k - 1), radius=CARD_R * ux * k, fill=255
    )
    return np.asarray(big.resize((w, h), Image.LANCZOS)).astype(np.float64) / 255.0


studio.GLOW_CLIP = card_clip

MASTERS = ROOT / "docs/art/blender/frames"
PUBLISHED = ROOT / "public/cosmetics/redrawn"
UNPUBLISHED = {"frame.founding-supporter"}  # rendered only: its catalogue row and rule come with A4's migration
SAMPLES = 256
CARD_R = 10.0
W, H, M = F.W, F.H, F.M
CORNERS = ((8, 8), (292, 8), (8, 104), (292, 104))
RUBY = (0.62, 0.01, 0.05)
T5_RUBY = (0.95, 0.04, 0.11)  # Top 500's rubies: a true, saturated red that reads lit
DIAMOND = (0.92, 0.96, 1.0)
ICE = (0.5, 0.82, 1.0)  # the Diamond frame's own colour: ice-blue stones
NAVY = (0.012, 0.022, 0.07)
CROWN = [(-1, -0.55), (1, -0.55), (0.95, -0.2), (1.0, 0.75), (0.65, 0.15), (0.45, 0.85), (0.2, 0.2), (0, 1.0), (-0.2, 0.2), (-0.45, 0.85), (-0.65, 0.15), (-1.0, 0.75), (-0.95, -0.2)]
CROWN_TIPS = [(1.0, 0.75), (0.45, 0.85), (0, 1.0), (-0.45, 0.85), (-1.0, 0.75)]

# ------------------------------------------------------------------ the second pass's geometry on the studio

_path = F.rounded_rect_path


def card_path(inset, radius=None, per_corner=24, per_side=60):
    """A band's centreline concentric with the card's corner (rx 10): radius 10 - inset (at least half a unit)."""
    return _path(inset, max(0.5, CARD_R - inset), per_corner, per_side)


F.rounded_rect_path = card_path
STUDIO_KIND = {"gold": "gold-rich", "dark-gold": "gold-rich", "champagne": "gold-rich", "platinum": "platinum", "silver": "silver", "bronze": "bronze", "black": "black-nickel"}
_metal, _engraved, _stone = F.metal, F.engraved, F.stone


def _kind(colour):
    k = next((k for k, v in F.METALS.items() if tuple(v) == tuple(colour)), None)
    return STUDIO_KIND.get(k) if k else None


def metal(name, colour, roughness):
    """The second pass's metals as the studio's (copper, Spark's, has no studio metal and keeps its own)."""
    kind = _kind(colour)
    return studio.metal(kind, "polished", name=f"fb.{name}", rough=roughness) if kind else _metal(name, colour, roughness)


def recolour(m, kind):
    p = m.node_tree.nodes["Principled BSDF"]
    stops = studio.METALS[kind]
    hi, mid = studio.hexc(stops[0]), studio.hexc(stops[1])
    p.inputs["Base Color"].default_value = tuple((a + b) / 2 for a, b in zip(hi, mid))
    p.inputs["Specular Tint"].default_value = hi
    return m


def engraved(name, colour, pattern="guilloche", roughness=0.3, strength=0.55):
    m = _engraved(name, colour, pattern, roughness, strength)
    kind = _kind(colour)
    return recolour(m, kind) if kind else m


def stone(*a, spark=1400, **k):
    """A set stone; its small light above (real light, so the facets catch it) held to a modest strength."""
    return _stone(*a, spark=min(spark, 1500), **k)


def foiled_diamond(x, y, r, setting, z=3.4):
    """A small brilliant on a mirror foil (as jewellers back small stones): seen from straight above, a plain
    transmissive stone shows only the dark inside of its collet, so its crown's flat facets look through to polished
    platinum that mirrors the studio's overhead light, and the facets themselves catch the side lights."""
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=r * 1.3, depth=z, location=F.card_to_world(x, y, z / 2))
    c = bpy.context.object
    bev = c.modifiers.new("bevel", "BEVEL")
    bev.width = r * 0.18
    bev.segments = 3
    c.data.materials.append(setting)
    bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=r * 1.02, depth=0.08, location=F.card_to_world(x, y, z + 0.04))
    bpy.context.object.data.materials.append(lib.material("t5.foil", base=(0.97, 0.98, 1.0), metallic=1.0, roughness=0.12))
    gem = lib.material("t5.diamond", base=DIAMOND, roughness=0.0, transmission=0.8, ior=2.42, coat=1.0)
    bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=r, radius2=r * 0.55, depth=r * 0.55, location=F.card_to_world(x, y, z + 0.08 + r * 0.27))
    bpy.context.object.data.materials.append(gem)  # flat shaded: eight crisp facets round the table


F.metal, F.engraved, F.stone = metal, engraved, stone
F.studio = lambda *a, **k: None  # the studio's rig instead (stage())


def _exec_upto(path, marker, name):
    src = path.read_text()
    ns = {"__name__": name, "__file__": str(path)}
    exec(compile(src[: src.index(marker)], str(path), "exec"), ns)
    return ns


SET = _exec_upto(BLENDER / "frame_set.py", "\nids = sys.argv", "frame_set_lib")
FOUND = _exec_upto(BLENDER / "frame_founding.py", "\ns = lib.reset(", "frame_founding_lib")
_found_path = FOUND["rounded_rect_path"]
FOUND["rounded_rect_path"] = lambda inset, radius=None, per_corner=24, per_side=60: _found_path(inset, max(0.5, CARD_R - inset), per_corner, per_side)
FOUND["gold_material"] = lambda name, roughness, colour=None: studio.gold("polished", rough=roughness)
_found_engraved = FOUND["engraved_material"]
FOUND["engraved_material"] = lambda *a, **k: recolour(_found_engraved(*a, **k), "gold-rich")
FOUND["studio"] = lambda *a, **k: None


# ------------------------------------------------------------------ the stage


def stage(samples):
    """The studio over the card, looking straight down: the rig's key from the top left (warm white), the rim from
    the right (cool), the fill low from below (warm), a large weak softbox behind the camera (the studio world's front
    spill, so faces turned to the camera read as metal), the navy world in the reflections, a shadow catcher."""
    s = studio.reset(960, 396, samples=samples, transparent=True)
    studio.world(1.0)
    c = F.card_to_world(150, 56, 0)
    studio.area("key", F.card_to_world(-60, -80, 160), c, 260000, 160, "#FFFAF3")
    studio.area("rim", F.card_to_world(380, 40, 120), c, 70000, 120, "#CFE0FF")
    studio.area("fill", F.card_to_world(150, 200, 200), c, 50000, 200, "#FFD9B0")
    studio.area("front", F.card_to_world(150, 56, 520), c, 90000, 420, "#FFF4E2")
    bpy.ops.mesh.primitive_plane_add(size=1, location=c)
    g = bpy.context.object
    g.scale = (W + 2 * M, H + 2 * M, 1)
    g.is_shadow_catcher = True
    cd = bpy.data.cameras.new("cam")
    cd.type = "ORTHO"
    cd.ortho_scale = W + 2 * M
    cd.clip_end = 1000.0
    cam = bpy.data.objects.new("cam", cd)
    bpy.context.scene.collection.objects.link(cam)
    cam.location = F.card_to_world(150, 56, 400)
    bpy.context.scene.camera = cam
    return s


def raised_words(text, cx, cy, size, z, mat):
    """Words raised in metal (Archivo 800, cut from public/fonts/archivo-var-latin.woff2 by fontTools)."""
    from fontTools.ttLib import TTFont
    from fontTools.varLib import instancer

    ttf = Path(tempfile.gettempdir()) / "joulz-archivo-800.ttf"
    if not ttf.exists():
        f = TTFont(str(ROOT / "public/fonts/archivo-var-latin.woff2"))
        i = instancer.instantiateVariableFont(f, {"wght": 800, "wdth": 100})
        i.flavor = None
        i.save(str(ttf))
    cu = bpy.data.curves.new("words", "FONT")
    cu.body = text
    cu.font = bpy.data.fonts.load(str(ttf))
    cu.size = size
    cu.space_character = 1.08
    cu.align_x, cu.align_y = "CENTER", "CENTER"
    cu.extrude = 0.45
    cu.bevel_depth = 0.14
    cu.bevel_resolution = 3
    o = bpy.data.objects.new("words", cu)
    bpy.context.scene.collection.objects.link(o)
    o.location = F.card_to_world(cx, cy, z)
    o.data.materials.append(mat)
    return o


# ------------------------------------------------------------------ the frames


def plain():
    """Plain (free, everyday): a slim band of brushed steel, nothing else."""
    F.band("band", [studio.metal("steel", "brushed")], F.PLAIN_PROFILE, scale=(1.0, 0.9), inset=4.6)


def gold():
    """Gold: a polished yellow-gold band, a finely engraved inner field, gold studs at the corners."""
    g = studio.gold("polished")
    F.band("band", [g, engraved("gold.lines", F.METALS["gold"], "lines", 0.22, 0.35)], F.BASE_PROFILE, scale=(1.35, 1.25), inset=5.0)
    for x, y in CORNERS:
        F.disc(x, y, 3.8, 3.5, g, bevel=1.3, vertices=48)


def diamond():
    """Diamond: a polished platinum band with an engraved field, ice-blue brilliant-cut diamonds in platinum at the
    corners and a pair on each long rail."""
    pt = studio.metal("platinum", "polished", name="pt", rough=0.07)
    F.band("band", [pt, engraved("pt.lines", F.METALS["platinum"], "lines", 0.2, 0.4)], F.BASE_PROFILE, scale=(1.4, 1.3), inset=5.2)
    for x, y in CORNERS:
        F.stone(x, y, 4.0, ICE, pt, ior=2.42, spark=1400)
    for x in (100, 200):
        for y in (5.6, 106.4):
            F.stone(x, y, 1.9, ICE, pt, z=3.4, ior=2.42, claws=0, spark=400)


def neon_circuit():
    """Neon Circuit (its neon lit from within, with a soft glow): a black-nickel band, a cyan enamel inlay between gold lines,
    small gold circuit pads along the rails and square gold pads at the corners."""
    bn = studio.metal("black-nickel", "polished", name="bn", rough=0.12)
    g = studio.gold("polished")
    cyan = studio.enamel("#0AA6C9", 0.03, "circuit.cyan")
    F.band("band", [bn, g, cyan], F.INLAY_PROFILE, scale=(1.4, 1.25), inset=5.4)
    for x in (40, 75, 110, 190, 225, 260):
        for y in (5.4, 106.6):
            F.disc(x, y, 1.3, 3.0, g, z=0.0, bevel=0.4, vertices=24)
    square = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    for x, y in CORNERS:
        F.poly_relief(square, x, y, 4.2, 2.4, 1.2, g, bevel=0.4, name="pad")
        F.disc(x, y, 1.6, 4.0, cyan, z=0.0, bevel=0.3, vertices=24)


def founding():
    """Founding (withdrawn; the second pass's design on the studio): the gold band, diamonds at the corners, the crest
    and laurels, the plaque (its words drawn live by the composer: FOUNDER and the player's number)."""
    FOUND["band"]()
    for x, y in CORNERS:
        FOUND["diamond"](x, y, 5.4)
    FOUND["crest"](150, 8)
    FOUND["laurel"](150, 8, 1)
    FOUND["laurel"](150, 8, -1)
    FOUND["plaque"](150, 104.5)


def founding_supporter():
    """Founding Supporter (new; rendered only until A4): Founding's sibling in platinum with a navy enamel inlay,
    Founding's gold crest and laurels, diamonds at the corners, the navy plaque (its words to come with A4)."""
    pt = studio.metal("platinum", "polished", name="fs.pt", rough=0.08)
    navy = studio.enamel("#0B1430", 0.03, "fs.navy")
    F.band("band", [pt, engraved("fs.field", F.METALS["platinum"], "guilloche", 0.26), navy], F.INLAY_PROFILE, scale=(1.55, 1.35), inset=5.6)
    for x, y in CORNERS:
        FOUND["diamond"](x, y, 4.8)
    FOUND["crest"](150, 8)
    FOUND["laurel"](150, 8, 1)
    FOUND["laurel"](150, 8, -1)
    FOUND["plaque"](150, 104.5)


def top_500():
    """Top 500 (withdrawn; Joe, 4 Dec 2026: rare and extremely special, clearly above Gold): mirror-polished gold with
    deep reflections, engraved filigree rails, a deep crimson enamel inlay under a glossy clear coat, a gold coronet
    set with diamonds on its tips and a ruby at its heart over a crimson cartouche, faceted rubies with diamonds at the
    corners, rubies and diamonds on the rails, and "TOP 500" raised in polished gold on the crimson plaque."""
    # The mirror gold needs something bright to mirror: four long, thin strip lights along the rails (real light),
    # so every rail carries a crisp highlight line rather than the dark room.
    c = F.card_to_world(150, 56, 0)
    for name, (x, y), (tx, ty), (w, h) in (
        ("top", (150, -34), (150, 8), (280, 6)),
        ("bottom", (150, 146), (150, 104), (280, 6)),
        ("left", (-34, 56), (8, 56), (6, 100)),
        ("right", (334, 56), (292, 56), (6, 100)),
    ):
        studio.area(f"t5.strip.{name}", F.card_to_world(x, y, 70), F.card_to_world(tx, ty, 0), 26000, w, "#FFF6E6", size_y=h)
    # A small softbox over the crest from the top left: the crown's diamonds catch it, and its polished face takes a
    # soft graded highlight (a point light there would mirror as a hard white dot).
    studio.area("t5.crest", F.card_to_world(128, -22, 48), F.card_to_world(150, 10, 0), 5200, 26, "#FFF8EC")
    del c
    g = studio.gold("polished", rough=0.04)
    crimson = studio.enamel("#6A0818", 0.02, "t5.crimson")
    F.band("band", [g, engraved("t5.filigree", F.METALS["gold"], "scroll", 0.1, 0.9), crimson], F.INLAY_PROFILE, scale=(1.85, 1.5), inset=6.4)
    F.band("line", [studio.lacquer("t5.line")], [(-0.5, 0.2, 0), (-0.4, 0.7, 0), (0.4, 0.7, 0), (0.5, 0.2, 0)], scale=(1.0, 1.0), inset=13.6)
    for x, y in CORNERS:
        _stone(x, y, 4.6, T5_RUBY, g, ior=1.77, spark=2600)
        dx, dy = (1 if x < 150 else -1), (1 if y < 56 else -1)
        foiled_diamond(x + dx * 9.5, y, 1.5, g)
        foiled_diamond(x, y + dy * 9.5, 1.5, g)
    for x in (70, 230):
        for y in (6.2, 105.8):
            _stone(x, y, 2.3, T5_RUBY, g, z=3.4, ior=1.77, spark=1200)
    for x in (100, 200):
        for y in (6.2, 105.8):
            foiled_diamond(x, y, 1.6, g)
    c = F.disc(150, 9, 19.5, 3.0, engraved("t5.cartouche", F.METALS["gold"], "scroll", 0.1, 0.9), bevel=1.0)
    c.scale = (1.32, 0.86, 1.0)
    c2 = F.disc(150, 9, 16.6, 3.6, crimson, bevel=0.5)
    c2.scale = (1.32, 0.86, 1.0)
    F.ring(150, 9, 17.4, 0.7, g, 3.6)
    bpy.context.object.scale = (1.32, 0.86, 1.0)
    F.poly_relief(CROWN, 150, 9.5, 14.5, 3.6, 2.6, g, bevel=0.45, name="crown")
    for px, py in CROWN_TIPS:
        foiled_diamond(150 + px * 14.5, 9.5 - py * 14.5, 1.6, g, z=6.8)
    # (The crown's stones sit on its surface and carry no light of their own: a point light would mirror in the
    # crown's polished gold as a white dot.)
    _stone(150, 15.0, 2.8, T5_RUBY, g, z=7.4, ior=1.77, claws=0, spark=0)
    for dx in (-7, 7):
        _stone(150 + dx * 1.15, 15.6, 1.5, T5_RUBY, g, z=7.2, ior=1.77, claws=0, spark=0)
    F.plaque(150, 105, 62, 12, g, studio.enamel("#6A0818", 0.02, "t5.plaque"))
    raised_words("TOP 500", 150, 105.2, 6.6, 3.5, g)


BUILDERS = {
    "frame.plain": plain,
    "frame.gold": gold,
    "frame.diamond": diamond,
    "frame.neon-circuit": neon_circuit,
    "frame.founding": founding,
    "frame.top-500": top_500,
    "frame.championship": SET["championship"],
    **{f"frame.s1-{t}": (lambda t=t: SET["season"](t)) for t in SET["SEASON"]},
    "frame.founding-supporter": founding_supporter,
}


NEON = {"circuit.cyan"}  # neon proper: lit brighter than an enamel


def pop():
    """The colour pass (Joe, 4 Dec 2026): every coloured enamel, gem and neon in the scene pushed in saturation and
    brightness (in linear light: saturation x 1.1 + 0.05, a gem's x 1.2 + 0.12; value x 1.4 + 0.02, at most 0.8), lit softly from within, and marked to
    glow (studio.render()'s glow pass, with the frames' tight spreads, clipped to the card's outer edge). Metals (metallic) are left alone, as are
    neutral parts (black lacquer, the shadow catcher); clear diamonds take a faint cool light and glow. A material
    named for a plaque (live words drawn over it) takes the colour but neither light nor glow."""
    import colorsys

    for m in bpy.data.materials:
        if not m.use_nodes or "glow" in m:
            continue
        p = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if p is None or p.inputs["Metallic"].default_value > 0.5 or p.inputs["Base Color"].is_linked:
            continue
        r, g, b, _ = p.inputs["Base Color"].default_value
        h, sat, v = colorsys.rgb_to_hsv(r, g, b)
        gem = p.inputs["Transmission Weight"].default_value > 0.5
        if sat < 0.4:
            if not gem or v < 0.5:
                continue
            # A clear diamond: a faint cool light from within and a faint glow.
            light, glow = (0.78, 0.9, 1.0), 0.45
            p.inputs["Emission Color"].default_value = (*light, 1.0)
            p.inputs["Emission Strength"].default_value = 0.25
            m["glow"] = tuple(c * glow for c in light)
            continue
        sat = min(1.0, sat * 1.2 + 0.12) if gem else min(1.0, sat * 1.1 + 0.05)
        v = min(0.8, v * 1.4 + 0.02)
        col = colorsys.hsv_to_rgb(h, sat, v)
        p.inputs["Base Color"].default_value = (*col, 1.0)
        if "plaque" in m.name:
            continue
        neon = any(m.name.startswith(n) for n in NEON)
        # Little light from within (the view transform turns a bright saturated light pastel); the glow, added after
        # it, carries the colour.
        strength, glow = (0.6, 1.8) if neon else (0.3, 1.5) if gem else (0.18, 0.9)
        p.inputs["Emission Color"].default_value = (*col, 1.0)
        p.inputs["Emission Strength"].default_value = strength
        m["glow"] = tuple(c * glow for c in col)


def render(item, samples):
    from PIL import Image

    stage(samples)
    BUILDERS[item]()
    pop()
    with tempfile.TemporaryDirectory() as tmp:
        out = Path(tmp) / "f.png"
        studio.render(out)
        img = Image.open(out)
        img.load()
        return img.convert("RGBA")


def webp(img, quality):
    buf = io.BytesIO()
    img.save(buf, "WEBP", quality=img.info.get("webp_quality", quality), method=6)
    return buf.getvalue()


def main():
    import render_all
    from PIL import Image

    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    check = "--check" in sys.argv
    samples = next((int(a.split("=", 1)[1]) for a in sys.argv if a.startswith("--samples=")), SAMPLES)
    MASTERS.mkdir(parents=True, exist_ok=True)
    failed = []
    for item in args or list(BUILDERS):
        img = render(item, samples)
        mpath = MASTERS / f"{item}.webp"
        if check:
            ok, why = render_all.same(Image.open(io.BytesIO(webp(img, 92))), Image.open(mpath))
            print(f"{item}: {'ok' if ok else 'DIFFERS'} ({why})", flush=True)
            if not ok:
                failed.append(item)
            continue
        mpath.write_bytes(webp(img, 92))
        if item in UNPUBLISHED:
            print(f"{item} → {mpath.relative_to(ROOT)} (master only)", flush=True)
            continue
        q = 88
        data = webp(img, q)
        while len(data) > 78 * 1024 and q > 60:
            q -= 6
            data = webp(img, q)
        out = PUBLISHED / f"frame4.{item.removeprefix('frame.')}.webp"
        out.write_bytes(data)
        print(f"{item} → {out.relative_to(ROOT)} ({len(data) / 1024:.1f} KB, q{q})", flush=True)
    if check:
        print("frame_build --check: " + ("FAIL " + ", ".join(failed) if failed else "every frame renders as its master"))
        sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
