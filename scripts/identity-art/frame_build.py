"""
The frames on the studio (stage 12 A2, docs/stage12-game-identity/plan.md row A2): every frame lit by the studio's one
rig in its material library (scripts/identity-art/studio.py), built from the redraws' frame geometry
(docs/design/cosmetics-redraws/blender/frames.py: the band swept round the card, discs, set stones, reliefs, plaques).
frames.py's own studio, finish and radiance (the sparkles and aura of the second pass) are not used: real light on
real materials only, no sparkle (stage 12's rule).

Card units: 1 unit = 1 card px, the card's box x 0..300, y 0..112 (y down), rendered straight down at 960 x 396 with
a 10-unit margin, transparent, with the frame's own contact shadow on the card (a shadow catcher), as the second pass,
so a render drops into the same place.

    <bpy venv>/bin/python scripts/identity-art/frame_build.py <out dir> [frame id …]   (SAMPLES=n for a quick look)

This first cut renders the direction set for Joe (Plain, Gold, Top 500); the runner and render-manifest.json take the
frames once he approves the direction.
"""
import math
import os
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
sys.path.insert(0, str(HERE))
sys.path.insert(0, str(ROOT / "docs/design/cosmetics-redraws/blender"))

import bpy  # noqa: E402

import frames as F  # noqa: E402 (the geometry only)
import lib  # noqa: E402 (frames.py's stones and pearls build their own materials through it)
import studio  # noqa: E402

W, H, M = F.W, F.H, F.M
CORNERS = ((8, 8), (292, 8), (8, 104), (292, 104))
RUBY = (0.75, 0.02, 0.08)
PEARL = (0.95, 0.92, 0.86)
CROWN = [(-1, -0.55), (1, -0.55), (0.95, -0.2), (1.0, 0.75), (0.65, 0.15), (0.45, 0.85), (0.2, 0.2), (0, 1.0), (-0.2, 0.2), (-0.45, 0.85), (-0.65, 0.15), (-1.0, 0.75), (-0.95, -0.2)]
CROWN_TIPS = [(1.0, 0.75), (0.45, 0.85), (0, 1.0), (-0.45, 0.85), (-1.0, 0.75)]


def stage(samples):
    """The studio over the card, looking straight down: the rig's key from the top left (warm white), the rim from
    the right (cool), the fill low from below (warm), a large weak softbox behind the camera, the navy world in the
    reflections, a shadow catcher."""
    s = studio.reset(960, 396, samples=samples, transparent=True)
    studio.world(1.0)
    c = F.card_to_world(150, 56, 0)
    studio.area("key", F.card_to_world(-60, -80, 160), c, 260000, 160, "#FFFAF3")
    studio.area("rim", F.card_to_world(380, 40, 120), c, 70000, 120, "#CFE0FF")
    studio.area("fill", F.card_to_world(150, 200, 200), c, 50000, 200, "#FFD9B0")
    # The front spill (the studio world's soft light from the camera's side, here straight above): a large, weak
    # softbox behind the camera, so faces turned to the camera (a crest, a stud's top) read as metal, not the sky.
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


def engraved(kind, pattern, rough, strength, name):
    """A studio metal cut with frames.py's engraving (guilloche, scroll or lines): frames.py's bump on the studio's
    colour."""
    m = F.engraved(name, (1, 1, 1), pattern, rough, strength)
    p = m.node_tree.nodes["Principled BSDF"]
    stops = studio.METALS[kind]
    hi, mid = studio.hexc(stops[0]), studio.hexc(stops[1])
    p.inputs["Base Color"].default_value = tuple((a + b) / 2 for a, b in zip(hi, mid))
    p.inputs["Specular Tint"].default_value = hi
    return m


# ------------------------------------------------------------------ the direction set


def plain():
    """Plain (free, everyday): a slim band of brushed steel, nothing else."""
    F.band("band", [studio.metal("steel", "brushed")], F.PLAIN_PROFILE, scale=(1.0, 0.9), inset=4.6, radius=6.0)


def gold():
    """Gold: a polished yellow-gold band, a finely engraved inner field, gold studs at the corners."""
    g = studio.gold("polished")
    F.band("band", [g, engraved("gold-rich", "lines", 0.22, 0.35, "gold.lines")], F.BASE_PROFILE, scale=(1.35, 1.25), inset=5.0, radius=5.4)
    for x, y in CORNERS:
        F.disc(x, y, 3.8, 3.5, g, bevel=1.3, vertices=48)


def top_500():
    """Top 500 (withdrawn; Joe: drawn inside the card's box, plaque "TOP 500"): a heavy gold band with filigree and a
    crimson enamel inlay, a gold coronet with pearls and a ruby over a filigree cartouche, ruby cabochons at the
    corners, rubies on the band, the plaque at the foot (its words drawn live by the composer)."""
    g = studio.gold("polished")
    crimson = studio.enamel("#5A0712", 0.06, "crimson")
    F.band("band", [g, engraved("gold-rich", "scroll", 0.26, 0.8, "filigree"), crimson], F.INLAY_PROFILE, scale=(1.85, 1.5), inset=6.4, radius=5.0)
    F.band("line", [studio.lacquer("line")], [(-0.5, 0.2, 0), (-0.4, 0.7, 0), (0.4, 0.7, 0), (0.5, 0.2, 0)], scale=(1.0, 1.0), inset=13.6, radius=2.5)
    for x, y in CORNERS:
        F.stone(x, y, 5.2, RUBY, g, cut="cabochon", ior=1.76, spark=0)
    for x in (70, 230):
        for y in (6.2, 105.8):
            F.stone(x, y, 2.4, RUBY, g, z=3.4, spark=0)
    c = F.disc(150, 9, 19.5, 3.0, engraved("gold-rich", "scroll", 0.24, 0.9, "cartouche"), bevel=1.0)
    c.scale = (1.32, 0.86, 1.0)
    c2 = F.disc(150, 9, 16.6, 3.6, crimson, bevel=0.5)
    c2.scale = (1.32, 0.86, 1.0)
    F.ring(150, 9, 17.4, 0.7, g, 3.6)
    bpy.context.object.scale = (1.32, 0.86, 1.0)
    F.poly_relief(CROWN, 150, 9.5, 14.5, 3.6, 2.6, g, bevel=0.45, name="crown")
    pearl = lib.material("pearl", base=PEARL, roughness=0.18, coat=1.0)
    for px, py in CROWN_TIPS:
        bpy.ops.mesh.primitive_uv_sphere_add(radius=1.9, location=F.card_to_world(150 + px * 14.5, 9.5 - py * 14.5, 6.6))
        bpy.context.object.data.materials.append(pearl)
        bpy.ops.object.shade_smooth()
    F.stone(150, 15.0, 3.0, RUBY, g, z=6.2, cut="cabochon", claws=0, spark=0)
    for dx in (-7, 7):
        F.stone(150 + dx * 1.15, 15.6, 1.7, RUBY, g, z=6.2, claws=0, spark=0)
    F.plaque(150, 105, 62, 12, g, crimson)


BUILDERS = {"frame.plain": plain, "frame.gold": gold, "frame.top-500": top_500}


def main():
    out = Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    samples = int(os.environ.get("SAMPLES", 256))
    for item in sys.argv[2:] or list(BUILDERS):
        stage(samples)
        BUILDERS[item]()
        studio.render(out / f"{item}.png")
        print(f"{item} → {out / (item + '.png')}", flush=True)


if __name__ == "__main__":
    main()
