"""Cue Ball's table as a rendered layer (the Sports overhaul, concept C): lacquered walnut rails with real grain, brass
corner castings, middle plates and sights, the cushions' rubber, the deep green felt with nap under a soft lamp pool,
and leather-lined pockets, rendered from straight above in Blender (Cycles) at 3× the world's 390 × 740 px, transparent
outside the rails. Every rail, cushion and pocket is built from the sim's own geometry (src/lib/arcade/pool.ts), passed
in as JSON, so the image sits exactly on the painted table it replaces (pool.renderer.ts draws it once loaded, its
painted table until then).

    bun -e 'import * as P from "./src/lib/arcade/pool"; console.log(JSON.stringify({W:P.POOL_W,H:P.POOL_H,CL:P.POOL_CL,
      CR:P.POOL_CR,CT:P.POOL_CT,CB:P.POOL_CB,RAIL:P.POOL_RAIL,MID:P.POOL_MID_Y,BAULK:P.POOL_BAULK_Y,pockets:P.POOL_POCKETS
      .map(p=>({x:p.x/256,y:p.y/256,r:p.r/256,corner:!!p.corner}))}))' > geom.json
    python render_pool_table.py geom.json [--samples=96] [--scale=3]   → public/sports/pool/table.webp
    python render_pool_table.py geom.json --theme=neon --out=public/cosmetics/redrawn/pool.neon-table.webp
        the Neon Table world theme (stage 12 A4): violet-black lacquer rails, night cloth
        with a faint printed cyan grid, a cyan neon frame round the rails, a pink tube in the channel, satin-black
        castings, lit cyan sights and pink neon rings round the pockets, a soft bloom of the neon on the lacquer
        (Standard view, so the neon keeps its hue; Joe, 6 Dec 2026)
"""
import json
import math
import os
import sys

import bpy
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "../../../.."))
sys.path.insert(0, os.path.abspath(os.path.join(HERE, "../../cosmetics-redraws/blender")))
import lib  # noqa: E402

ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
OPT = dict(a[2:].split("=", 1) for a in sys.argv[1:] if a.startswith("--") and "=" in a)
G = json.load(open(ARGS[0]))
SAMPLES = int(OPT.get("samples", 96))
SCALE = float(OPT.get("scale", 3))
OUT = OPT.get("out", os.path.join(REPO, "public/sports/pool/table.webp"))
TMP = os.environ.get("RENDER_TMP", "/tmp")
NEON = OPT.get("theme") == "neon"

W, H = G["W"], G["H"]
# The Neon Table's tubes (Joe, 6 Dec 2026: the rails glow pink and blue, bold and saturated).
NEON_CYAN = (0.0, 0.72, 1.0)
NEON_PINK = (1.0, 0.06, 0.62)
NEON_GLOW = {"cyan": 3.0, "pink": 3.0, "ring": 3.5, "sight": 2.0}
BLOOM = float(OPT.get("bloom", 0.75))
CL, CR, CT, CB, RAIL = G["CL"], G["CR"], G["CT"], G["CB"], G["RAIL"]


def P(x, y, z=0.0):
    """World px (x right, y down) → Blender (x, -y, z)."""
    return (x, -y, z)


def box(name, x0, y0, x1, y1, z0, z1, mat, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=P((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
    o = bpy.context.object
    o.name = name
    o.scale = (x1 - x0, y1 - y0, z1 - z0)
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        b = o.modifiers.new("b", "BEVEL")
        b.width = bevel
        b.segments = 5
        b.limit_method = "ANGLE"
    if mat:
        o.data.materials.append(mat)
    return o


def cyl(name, x, y, r, z0, z1, mat=None, verts=96):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=z1 - z0, location=P(x, y, (z0 + z1) / 2), vertices=verts)
    o = bpy.context.object
    o.name = name
    if mat:
        o.data.materials.append(mat)
    return o


def cut(target, cutter, apply=True):
    m = target.modifiers.new("cut", "BOOLEAN")
    m.operation = "DIFFERENCE"
    m.object = cutter
    m.solver = "EXACT"
    if apply:
        bpy.context.view_layer.objects.active = target
        bpy.ops.object.modifier_apply(modifier=m.name)


def hide(o):
    o.hide_render = True
    o.hide_viewport = True


def node_mat(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    return m, m.node_tree, m.node_tree.nodes["Principled BSDF"]


def walnut():
    """Lacquered walnut: grain bands along each rail (x on the ends, y down the sides), distorted, under a clear coat."""
    m, nt, b = node_mat("walnut")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sep.inputs[0])
    waves = []
    for axis in ("X", "Y"):
        w = nt.nodes.new("ShaderNodeTexWave")
        w.wave_type = "BANDS"
        w.bands_direction = axis
        w.inputs["Scale"].default_value = 0.022
        w.inputs["Distortion"].default_value = 9.0
        w.inputs["Detail"].default_value = 6.0
        w.inputs["Detail Scale"].default_value = 1.6
        nt.links.new(tc.outputs["Object"], w.inputs["Vector"])
        waves.append(w)
    # Side rails (x beyond the cloth) run their grain down the table; the ends across it.
    lt = nt.nodes.new("ShaderNodeMath")
    lt.operation = "LESS_THAN"
    lt.inputs[1].default_value = CL
    gt = nt.nodes.new("ShaderNodeMath")
    gt.operation = "GREATER_THAN"
    gt.inputs[1].default_value = CR
    nt.links.new(sep.outputs["X"], lt.inputs[0])
    nt.links.new(sep.outputs["X"], gt.inputs[0])
    side = nt.nodes.new("ShaderNodeMath")
    side.operation = "MAXIMUM"
    nt.links.new(lt.outputs[0], side.inputs[0])
    nt.links.new(gt.outputs[0], side.inputs[1])
    # Not within the end rails' y bands (corners read as the sides').
    ymask_lo = nt.nodes.new("ShaderNodeMath")
    ymask_lo.operation = "GREATER_THAN"
    ymask_lo.inputs[1].default_value = -(CT)
    ymask_hi = nt.nodes.new("ShaderNodeMath")
    ymask_hi.operation = "LESS_THAN"
    ymask_hi.inputs[1].default_value = -(CB)
    nt.links.new(sep.outputs["Y"], ymask_lo.inputs[0])
    nt.links.new(sep.outputs["Y"], ymask_hi.inputs[0])
    ends = nt.nodes.new("ShaderNodeMath")
    ends.operation = "MAXIMUM"
    nt.links.new(ymask_lo.outputs[0], ends.inputs[0])
    nt.links.new(ymask_hi.outputs[0], ends.inputs[1])
    notend = nt.nodes.new("ShaderNodeMath")
    notend.operation = "SUBTRACT"
    notend.inputs[0].default_value = 1.0
    nt.links.new(ends.outputs[0], notend.inputs[1])
    mask = nt.nodes.new("ShaderNodeMath")
    mask.operation = "MULTIPLY"
    nt.links.new(side.outputs[0], mask.inputs[0])
    nt.links.new(notend.outputs[0], mask.inputs[1])
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "FLOAT"
    nt.links.new(mask.outputs[0], mix.inputs["Factor"])
    nt.links.new(waves[0].outputs["Fac"], mix.inputs["A"])
    nt.links.new(waves[1].outputs["Fac"], mix.inputs["B"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.0, (0.035, 0.012, 0.004, 1)
    el[1].position, el[1].color = 1.0, (0.2, 0.085, 0.032, 1)
    el.new(0.55).color = (0.11, 0.045, 0.016, 1)
    nt.links.new(mix.outputs["Result"], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], b.inputs["Base Color"])
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.08
    nt.links.new(mix.outputs["Result"], bump.inputs["Height"])
    nt.links.new(bump.outputs[0], b.inputs["Normal"])
    b.inputs["Roughness"].default_value = 0.42
    b.inputs["Coat Weight"].default_value = 0.35
    b.inputs["Specular IOR Level"].default_value = 0.25
    b.inputs["Coat Roughness"].default_value = 0.22
    return m


def felt():
    """Deep green baize: a fine nap (noise bump and colour), sheen, no gloss."""
    m, nt, b = node_mat("felt")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    n = nt.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = 0.9
    n.inputs["Detail"].default_value = 12.0
    nt.links.new(tc.outputs["Object"], n.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    el = ramp.color_ramp.elements
    # The polish plan (Joe, 20 Nov 2026): a brighter baize, about a quarter lighter on screen (was (0.006, 0.05, 0.022)
    # to (0.012, 0.075, 0.036) linear).
    el[0].position, el[0].color = 0.35, (0.010, 0.08, 0.036, 1)
    el[1].position, el[1].color = 0.65, (0.019, 0.118, 0.057, 1)
    nt.links.new(n.outputs["Fac"], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], b.inputs["Base Color"])
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.25
    bump.inputs["Distance"].default_value = 0.3
    nt.links.new(n.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs[0], b.inputs["Normal"])
    b.inputs["Roughness"].default_value = 0.95
    b.inputs["Sheen Weight"].default_value = 0.8
    b.inputs["Sheen Tint"].default_value = (0.3, 0.8, 0.5, 1)
    return m


def lacquer():
    """The Neon Table's rails: violet-black lacquer, deep and glossy, mirroring the neon round it."""
    m = lib.material("lacquer", base=(0.01, 0.004, 0.026), roughness=0.22, coat=1.0)
    m.node_tree.nodes["Principled BSDF"].inputs["Coat Roughness"].default_value = 0.05
    return m


def night_cloth():
    """Night cloth: a deep blue-teal baize with its nap, a faint cyan grid printed every 24 px and the baulk line."""
    m, nt, b = node_mat("nightcloth")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    n = nt.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = 0.9
    n.inputs["Detail"].default_value = 12.0
    nt.links.new(tc.outputs["Object"], n.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.35, (0.0016, 0.014, 0.02, 1)
    el[1].position, el[1].color = 0.65, (0.003, 0.026, 0.036, 1)
    nt.links.new(n.outputs["Fac"], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], b.inputs["Base Color"])
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.25
    bump.inputs["Distance"].default_value = 0.3
    nt.links.new(n.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs[0], b.inputs["Normal"])
    b.inputs["Roughness"].default_value = 0.95
    b.inputs["Sheen Weight"].default_value = 0.6
    b.inputs["Sheen Tint"].default_value = (0.3, 0.8, 0.9, 1)
    # The printed grid (world px: x right, Blender y = -px y), lit faintly: a thin line every 24 px from the cushions.
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(geo.outputs["Position"], sep.inputs[0])
    lines = []
    for axis, origin in (("X", CL), ("Y", -CT)):
        sub = nt.nodes.new("ShaderNodeMath")
        sub.operation = "SUBTRACT"
        nt.links.new(sep.outputs[axis], sub.inputs[0])
        sub.inputs[1].default_value = origin
        wrap = nt.nodes.new("ShaderNodeMath")
        wrap.operation = "PINGPONG"
        wrap.inputs[1].default_value = 12.0
        nt.links.new(sub.outputs[0], wrap.inputs[0])
        near = nt.nodes.new("ShaderNodeMapRange")
        near.inputs["From Min"].default_value = 0.35
        near.inputs["From Max"].default_value = 0.0
        nt.links.new(wrap.outputs[0], near.inputs["Value"])
        lines.append(near)
    grid = nt.nodes.new("ShaderNodeMath")
    grid.operation = "MAXIMUM"
    nt.links.new(lines[0].outputs["Result"], grid.inputs[0])
    nt.links.new(lines[1].outputs["Result"], grid.inputs[1])
    g = nt.nodes.new("ShaderNodeMath")
    g.operation = "MULTIPLY"
    g.inputs[1].default_value = 0.16
    nt.links.new(grid.outputs[0], g.inputs[0])
    b.inputs["Emission Color"].default_value = (0.08, 0.75, 1.0, 1)
    nt.links.new(g.outputs[0], b.inputs["Emission Strength"])
    return m


def tube(name, colour, strength=6.0):
    return lib.emission_material(name, colour, strength)


def build():
    lib.reset(int(W * SCALE), int(H * SCALE), samples=SAMPLES, transparent=True)
    s = bpy.context.scene
    s.view_settings.look = "AgX - Base Contrast"
    if NEON:
        # Bold colour (Joe's rule, 6 Dec 2026): AgX would wash the neon towards white; Standard keeps cyan cyan.
        s.view_settings.view_transform = "Standard"
        s.view_settings.look = "None"
    lib.world((0.02, 0.018, 0.016), 0.5)
    m_wood = lacquer() if NEON else walnut()
    m_felt = night_cloth() if NEON else felt()
    m_cush = lib.material("cushion", base=(0.004, 0.02, 0.028) if NEON else (0.008, 0.06, 0.028), roughness=0.85)
    m_brass = lib.material("satin-black", base=(0.015, 0.006, 0.035), roughness=0.5) if NEON else lib.material("brass", base=(0.78, 0.45, 0.12), metallic=1.0, roughness=0.28)
    m_leather = lib.material("leather", base=(0.025, 0.011, 0.005), roughness=0.6)
    m_hole = lib.material("hole", base=(0.0, 0.0, 0.0), roughness=1.0)
    # The rails: a rounded walnut slab with its lacquered edge, the cloth's well cut out of it.
    rails = box("rails", CL - RAIL, CT - RAIL, CR + RAIL, CB + RAIL, 0, 14, m_wood, bevel=5)
    rb = rails.modifiers["b"]
    rb.limit_method = "NONE"
    bpy.context.view_layer.objects.active = rails
    bpy.ops.object.modifier_apply(modifier="b")
    well = box("well", CL - 6, CT - 6, CR + 6, CB + 6, -5, 30, None)
    cut(rails, well)
    hide(well)
    # The carved channel: a shallow groove part way across the rail.
    groove_o = box("groove_o", CL - RAIL + 9, CT - RAIL + 9, CR + RAIL - 9, CB + RAIL - 9, 13.4, 20, None)
    groove_i = box("groove_i", CL - RAIL + 11, CT - RAIL + 11, CR + RAIL - 11, CB + RAIL - 11, 10, 25, None)
    cut(groove_o, groove_i)
    cut(rails, groove_o)
    hide(groove_o)
    hide(groove_i)
    neon_tube = None
    if NEON:
        # The pink tube laid in the carved channel round the rails.
        t_o = box("tube_o", CL - RAIL + 9.2, CT - RAIL + 9.2, CR + RAIL - 9.2, CB + RAIL - 9.2, 13.0, 14.8, tube("pink", NEON_PINK, NEON_GLOW["pink"]), bevel=0.7)
        t_i = box("tube_i", CL - RAIL + 10.8, CT - RAIL + 10.8, CR + RAIL - 10.8, CB + RAIL - 10.8, 5, 25, None)
        cut(t_o, t_i)
        hide(t_i)
        neon_tube = t_o
        # The cyan neon frame round the rails' outside edge, as today's painted table draws it.
        f_o = box("frame_o", CL - RAIL + 0.4, CT - RAIL + 0.4, CR + RAIL - 0.4, CB + RAIL - 0.4, 12.0, 15.6, tube("cyan", NEON_CYAN, NEON_GLOW["cyan"]), bevel=1.2)
        f_i = box("frame_i", CL - RAIL + 3.4, CT - RAIL + 3.4, CR + RAIL - 3.4, CB + RAIL - 3.4, 5, 25, None)
        cut(f_o, f_i)
        hide(f_i)
        # Its corners follow the rails' rounded corners: each outer corner trimmed by the region outside a round of
        # the rails' radius, so the layer's outline is the rails' own.
        R5 = 5.6
        for cx, cy, sx, sy in ((CL - RAIL, CT - RAIL, 1, 1), (CR + RAIL, CT - RAIL, -1, 1), (CL - RAIL, CB + RAIL, 1, -1), (CR + RAIL, CB + RAIL, -1, -1)):
            x0, x1 = sorted((cx, cx + sx * R5))
            y0, y1 = sorted((cy, cy + sy * R5))
            sq = box("corner", x0 - 0.01, y0 - 0.01, x1 + 0.01, y1 + 0.01, -5, 30, None)
            rnd = cyl("corner_round", cx + sx * R5, cy + sy * R5, R5, -10, 40, None, verts=64)
            cut(sq, rnd)
            hide(rnd)
            cut(f_o, sq)
            hide(sq)
    # The cushions: a dark green rubber band round the cloth, its nose a touch lower than the rail.
    cush = box("cushion", CL - 6, CT - 6, CR + 6, CB + 6, 0, 10, m_cush, bevel=0)
    bed_cut = box("bedcut", CL, CT, CR, CB, -5, 30, None)
    cut(cush, bed_cut)
    hide(bed_cut)
    bed = box("bed", CL, CT, CR, CB, 0, 4, m_felt)
    # The pockets: holes through everything (corners round, the middles a half disc on the outer side).
    cups = []
    for i, p in enumerate(G["pockets"]):
        x, y, r = p["x"], p["y"], p["r"]
        c = cyl(f"hole{i}", x, y, r, -20, 40, None)
        if not p["corner"]:
            sx = -1 if x < W / 2 else 1
            inner = box(f"half{i}", x if sx < 0 else x - r - 2, y - r - 2, x + r + 2 if sx < 0 else x, y + r + 2, -30, 50, None)
            cut(c, inner)
            hide(inner)
        for o in (rails, cush, bed) + ((neon_tube,) if neon_tube else ()):
            cut(o, c)
        if NEON:
            # A pink neon ring just inside each pocket's lip.
            bpy.ops.mesh.primitive_torus_add(major_radius=r - 0.9, minor_radius=0.85, location=P(x, y, 3.4), major_segments=96, minor_segments=12)
            ring = bpy.context.object
            ring.data.materials.append(tube("pink", NEON_PINK, NEON_GLOW["ring"]))
            if not p["corner"]:
                sx = -1 if x < W / 2 else 1
                keep = box(f"rk{i}", x if sx > 0 else x - r - 3, y - r - 3, x + r + 3 if sx > 0 else x, y + r + 3, -30, 50, None)
                cut(ring, keep)
                hide(keep)
        # The leather cup below each hole, black at the bottom.
        bpy.ops.mesh.primitive_uv_sphere_add(radius=r + 1, location=P(x, y, -2), segments=48, ring_count=24)
        cup = bpy.context.object
        cup.scale = (1, 1, 0.55)
        cup.data.materials.append(m_leather)
        bpy.ops.mesh.primitive_cylinder_add(radius=r * 0.8, depth=1, location=P(x, y, -5), vertices=48)
        bpy.context.object.data.materials.append(m_hole)
        cups.append(c)
        # Brass: a corner casting round the outside of the corner, on the rails only; a plate at the middles.
        if p["corner"]:
            sx = -1 if x < W / 2 else 1
            sy = -1 if y < G["MID"] else 1
            cast = cyl(f"cast{i}", x + sx * 2, y + sy * 2, r + 7, 0, 16, m_brass)
            bev = cast.modifiers.new("b", "BEVEL")
            bev.width = 2.5
            bev.segments = 4
            bpy.context.view_layer.objects.active = cast
            bpy.ops.object.modifier_apply(modifier="b")
            cut(cast, c)
            wcut = box(f"wc{i}", CL - 6, CT - 6, CR + 6, CB + 6, -5, 30, None)
            cut(cast, wcut)
            hide(wcut)
            # An engraved ring.
            ring_o = cyl(f"ro{i}", x + sx * 2, y + sy * 2, r + 4.7, 15.2, 20, None)
            ring_i = cyl(f"ri{i}", x + sx * 2, y + sy * 2, r + 3.7, 10, 25, None)
            cut(ring_o, ring_i)
            cut(cast, ring_o)
            hide(ring_o)
            hide(ring_i)
        else:
            sx = -1 if x < W / 2 else 1
            px0 = x + sx * 2 - (0 if sx > 0 else 12)
            plate = box(f"plate{i}", px0, y - 21, px0 + 12, y + 21, 0, 15.5, m_brass, bevel=2)
            pb = plate.modifiers["b"]
            pb.limit_method = "NONE"
            bpy.context.view_layer.objects.active = plate
            bpy.ops.object.modifier_apply(modifier="b")
            cut(plate, c)
    for c in cups:
        hide(c)
    m_sight = tube("sight", NEON_CYAN, NEON_GLOW["sight"]) if NEON else m_brass
    # Brass sights on the rails: three between pockets on each long rail half, three on each end.
    half = (CB - CT) / 2
    for k in (1, 2, 3):
        for yy in (CT + half * k / 4, G["MID"] + half * k / 4):
            for xx in (CL - RAIL / 2 - 2, CR + RAIL / 2 + 2):
                cyl("sight", xx, yy, 2.2, 13, 14.6, m_sight, verts=24)
        xx = CL + (CR - CL) * k / 4
        for yy in (CT - RAIL / 2 - 2, CB + RAIL / 2 + 2):
            cyl("sight", xx, yy, 2.2, 13, 14.6, m_sight, verts=24)
    # Light: the lamp's soft pool over the cloth's middle, a warm window key from the top left, a cool fill.
    # The lamp over the table: a soft spot whose pool fades towards the cushions (off the camera's axis, so the
    # lacquer never mirrors it as a sheet of glare).
    sp = bpy.data.lights.new("lamp", "SPOT")
    sp.energy = 1.1e7 if NEON else 2.2e7
    sp.spot_size = math.radians(70)
    sp.spot_blend = 1.0
    sp.shadow_soft_size = 120
    sp.color = (0.75, 0.88, 1.0) if NEON else (1.0, 0.9, 0.72)
    so = bpy.data.objects.new("lamp", sp)
    bpy.context.scene.collection.objects.link(so)
    so.location = P(W / 2 - 40, H * 0.42, 700)
    lib.look_at(so, P(W / 2, H * 0.46, 0))
    if NEON:
        # A cool night key and a faint pink fill, so the lacquer's edges catch light without a sheet of glare.
        lib.area_light(P(-600, -500, 700), P(W / 2, H / 2, 0), 0.22e6, 600, (0.6, 0.75, 1.0))
        lib.area_light(P(W + 700, H + 400, 600), P(W / 2, H / 2, 0), 0.5e6, 800, (1.0, 0.45, 0.85))
    else:
        lib.area_light(P(-600, -500, 700), P(W / 2, H / 2, 0), 5.5e6, 600, (1.0, 0.8, 0.56))
        lib.area_light(P(W + 700, H + 400, 600), P(W / 2, H / 2, 0), 1.0e6, 800, (0.6, 0.72, 1.0))
    # Straight down, orthographic, exactly the world's box.
    cam = lib.camera(P(W / 2, H / 2, 2000), P(W / 2, H / 2, 0), ortho_scale=max(W, H))
    cam.rotation_euler = (0, 0, 0)
    cam.data.clip_end = 5000
    s.render.film_transparent = True


build()
png = os.path.join(TMP, "pool-table.png")
lib.render(png)
img = Image.open(png).convert("RGBA")
if NEON:
    # The neon's light on the lacquer round it: a soft bloom of the lit tubes (the brightest, most saturated pixels),
    # added inside the table's own outline only, so the layer's extent is unchanged.
    import numpy as np
    from PIL import ImageFilter

    a = np.asarray(img).astype(np.float32) / 255.0
    rgb, alpha = a[..., :3], a[..., 3:]
    mx, mn = rgb.max(-1, keepdims=True), rgb.min(-1, keepdims=True)
    lit = np.clip((mx - 0.6) / 0.35, 0, 1) * np.clip((mx - mn) / 0.5, 0, 1)
    src = Image.fromarray((np.clip(rgb * lit, 0, 1) * 255).astype(np.uint8))
    bloom = np.zeros_like(rgb)
    for radius, k in ((3 * SCALE, 0.6), (9 * SCALE, 0.5)):
        bloom += k * np.asarray(src.filter(ImageFilter.GaussianBlur(radius))).astype(np.float32) / 255.0
    rgb = 1 - (1 - rgb) * (1 - np.clip(BLOOM * bloom, 0, 1))
    img = Image.fromarray((np.concatenate([rgb, alpha], -1) * 255).round().astype(np.uint8), "RGBA")
img.save(OUT, "WEBP", quality=int(OPT.get("quality", 82)), method=6)
print(f"{os.path.basename(OUT)}: {img.size[0]}x{img.size[1]}, {os.path.getsize(OUT) / 1024:.1f} KB")
