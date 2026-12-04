"""
Step 2 of A3 (Joe, 4 Dec 2026): every other card art to the Galaxy standard, as rich in detail, as bold and glowing in
colour and as complete a design filling the card, and alive. Each is rendered as the showpieces are
(card_showpieces.py): an unlit base and light layers, each layer what one light adds, which the app adds over the base
and animates (scripts/cosmetic-redraws/v3/liveArts.ts). Under Reduce Motion and Battery saver every light is on and
still.

Batch 1, the neon and synthwave four:
  - Neon Wave: three neon tubes (cyan, violet, magenta) bent as waves the card's width, over perforated gunmetal
    that takes their light; the tubes flicker on and hum, and current runs along them.
  - Neon Pulse: a heartbeat in one electric-blue tube across an oscilloscope's graticule, over machined rings; the
    tube beats and the trace sweeps.
  - Sunset: a great sun half sunk in a calm sea under lit cloud bands, a sailboat and gulls against it; its road on
    the water shimmers.
  - Grid Runner: a neon grid to a striped synthwave sun between neon-edged mountains under stars; the grid breathes
    and a light-cycle's ribbon streaks towards the sun.

Bright things keep out of the text column (x 66..178, y 18..84 card units) or sit under the card's shade there.
"""
import math

import bpy
import numpy as np

import card_arts as C
import card_showpieces as S
import studio
from card_arts import H, P, W, hexc, tower, water, windows

# ================================================================================================= Neon Wave

WAVE_COLOURS = {"cyan": ("#2EE8FF", "#18505E"), "vio": ("#9A5CFF", "#3A2470"), "mag": ("#FF2EC4", "#5E1A4E")}


def _smooth(a, b, x):
    t = min(1.0, max(0.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def wave_path(colour):
    """A tube's centre line in card units: a small ripple along its band on the left (clear of the name), rising or
    falling into a big wave on the right. The phase is the integral of the wave number, so the change of wavelength
    is smooth."""
    pts = []
    if colour in ("cyan", "mag"):
        top = colour == "cyan"
        ph = 0.0 if top else math.pi * 0.5
        xs = np.linspace(-8, 308, 320)
        for i, x in enumerate(xs):
            k = _smooth(140, 215, x)
            if i:
                ph += (xs[1] - xs[0]) * ((1 - k) / 9.0 + k / 19.0)
            base = (8 if top else 104) + ((52 if top else 60) - (8 if top else 104)) * k
            amp = 2.2 + (36 - 2.2) * k
            pts.append((float(x), base + amp * math.sin(ph + (0 if top else math.pi * k))))
    else:
        for x in np.linspace(184, 308, 120):
            k = _smooth(184, 214, x)
            pts.append((float(x), 56 + 22 * k * math.sin((x - 184) / 13.0)))
    return pts


def perforated(colour="#2A2E3A"):
    """Perforated gunmetal: a square grid of round holes (dark, deep) in a satin plate with fine brushing."""
    m, nt, p = C.principled("perforated")
    tc = C.node(nt, "ShaderNodeTexCoord")
    # Object coordinates in card units (U Blender units a card unit), holes every 4 units, every other row offset.
    sc = nt.nodes.new("ShaderNodeVectorMath")
    sc.operation = "SCALE"
    sc.inputs["Scale"].default_value = 1.0 / (C.U * 4.0)
    nt.links.new(tc.outputs["Object"], sc.inputs[0])
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(sc.outputs[0], sep.inputs[0])
    row = nt.nodes.new("ShaderNodeMath")
    row.operation = "FLOOR"
    nt.links.new(sep.outputs["Z"], row.inputs[0])
    half = nt.nodes.new("ShaderNodeMath")
    half.operation = "MULTIPLY"
    half.inputs[1].default_value = 0.5
    nt.links.new(row.outputs[0], half.inputs[0])
    off = nt.nodes.new("ShaderNodeMath")
    off.operation = "ADD"
    nt.links.new(sep.outputs["X"], off.inputs[0])
    nt.links.new(half.outputs[0], off.inputs[1])

    def frac_centre(sock):
        f = nt.nodes.new("ShaderNodeMath")
        f.operation = "FRACT"
        nt.links.new(sock, f.inputs[0])
        s = nt.nodes.new("ShaderNodeMath")
        s.operation = "SUBTRACT"
        s.inputs[1].default_value = 0.5
        nt.links.new(f.outputs[0], s.inputs[0])
        return s.outputs[0]

    comb = nt.nodes.new("ShaderNodeCombineXYZ")
    nt.links.new(frac_centre(off.outputs[0]), comb.inputs["X"])
    nt.links.new(frac_centre(sep.outputs["Z"]), comb.inputs["Y"])
    ln = nt.nodes.new("ShaderNodeVectorMath")
    ln.operation = "LENGTH"
    nt.links.new(comb.outputs[0], ln.inputs[0])
    hole = C.node(nt, "ShaderNodeMapRange", **{"From Min": 0.30, "From Max": 0.24})
    hole.interpolation_type = "SMOOTHSTEP"
    nt.links.new(ln.outputs["Value"], hole.inputs["Value"])
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.inputs["A"].default_value = hexc(colour)
    mix.inputs["B"].default_value = hexc("#010103")
    nt.links.new(hole.outputs["Result"], mix.inputs["Factor"])
    nt.links.new(mix.outputs["Result"], p.inputs["Base Color"])
    # Painted, not bare: diffuse, so the tubes' coloured light lands on it.
    p.inputs["Metallic"].default_value = 0.0
    rough = nt.nodes.new("ShaderNodeMapRange")
    rough.inputs["To Min"].default_value = 0.42
    rough.inputs["To Max"].default_value = 1.0
    nt.links.new(hole.outputs["Result"], rough.inputs["Value"])
    nt.links.new(rough.outputs["Result"], p.inputs["Roughness"])
    inv = nt.nodes.new("ShaderNodeMath")
    inv.operation = "SUBTRACT"
    inv.inputs[0].default_value = 1.0
    nt.links.new(hole.outputs["Result"], inv.inputs[1])
    C.bump_from(nt, p, inv.outputs[0], 0.6, 0.004)
    return m


def neon_wave(layer=None):
    """Three neon tubes bent as waves across the whole card over perforated gunmetal. layer None: every tube unlit
    (tinted glass); "cyan" / "vio" / "mag": that tube lit, with its light on the plate."""
    studio.world(0.3)
    C.camera_flat()
    rx = S._receivers(C.plate(perforated()))
    steel = studio.metal("steel", "polished", name="clip")
    clips = []
    for colour, (core, glass) in WAVE_COLOURS.items():
        lit = layer == colour
        m = studio.emissive(core, 0.5, glass_colour=core, name=f"wave.{colour}.on", glow=1.4) if lit else studio.emissive(core, 0.1, glass_colour=glass, name=f"wave.{colour}.off")
        pts = wave_path(colour)
        C.tube([(x, y, 3.0) for x, y in pts], 1.7, m, "wave")
        # Steel clips every so often, holding the tube off the plate.
        step = 46 if colour != "vio" else 38
        for x in np.arange(pts[0][0] + 20, pts[-1][0] - 6, step):
            y = float(np.interp(x, [p[0] for p in pts], [p[1] for p in pts]))
            clips.append(C.slab(x - 1.4, y - 3.2, x + 1.4, y + 3.2, 0.0, 4.4, steel, bevel=0.6, name="clip"))
        if lit:
            for (xa, ya), (xb, yb) in zip(pts[::6], pts[6::6]):
                L = math.hypot(xb - xa, yb - ya)
                cx, cy = (xa + xb) / 2, (ya + yb) / 2
                ob = studio.area(f"spill.{colour}", P(cx, cy, 6), P(cx, cy, 0), 0.8 * L, L * C.U, core, size_y=4 * C.U)
                ob.rotation_euler.rotate_axis("Z", -math.atan2(yb - ya, xb - xa))
                ob.visible_glossy = False
                ob.light_linking.receiver_collection = rx
    for ob in clips:
        rx.objects.link(ob)
    S.metal_softbox(clips, strength=1.2)
    C.rig(key=0.5, rim=0.7, fill=0.3)


# ================================================================================================= Neon Pulse

# The peak at x 236: inside the mini card's view, left of its badges (Joe, 4 Dec 2026: the beat must read there).
BEAT = [(-8, 98), (188, 98), (196, 94), (202, 92), (208, 98), (222, 98), (227, 103), (236, 8), (247, 108), (254, 98),
        (264, 98), (270, 88), (278, 86), (285, 98), (308, 98)]
PEAK = (236.0, 56.0)


def rings_plate():
    """Black nickel machined in concentric rings round the beat's peak (the old Neon Pulse plate, deeper black)."""
    m, nt, p = C.principled("rings")
    p.inputs["Base Color"].default_value = hexc("#141A2E")
    p.inputs["Metallic"].default_value = 0.0
    p.inputs["Roughness"].default_value = 0.4
    p.inputs["Coat Weight"].default_value = 0.6
    p.inputs["Coat Roughness"].default_value = 0.05
    tc = C.node(nt, "ShaderNodeTexCoord")
    mp = C.node(nt, "ShaderNodeMapping")
    mp.inputs["Location"].default_value = (-((PEAK[0] - 150) * C.U), 0.0, -((56 - PEAK[1]) * C.U))
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    ln = nt.nodes.new("ShaderNodeVectorMath")
    ln.operation = "LENGTH"
    nt.links.new(mp.outputs["Vector"], ln.inputs[0])
    mul = nt.nodes.new("ShaderNodeMath")
    mul.operation = "MULTIPLY"
    mul.inputs[1].default_value = 2 * math.pi / 0.11
    nt.links.new(ln.outputs["Value"], mul.inputs[0])
    sn = nt.nodes.new("ShaderNodeMath")
    sn.operation = "SINE"
    nt.links.new(mul.outputs[0], sn.inputs[0])
    ab = nt.nodes.new("ShaderNodeMath")
    ab.operation = "ABSOLUTE"
    nt.links.new(sn.outputs[0], ab.inputs[0])
    sh = nt.nodes.new("ShaderNodeMath")
    sh.operation = "POWER"
    sh.inputs[1].default_value = 6.0
    nt.links.new(ab.outputs[0], sh.inputs[0])
    C.bump_from(nt, p, sh.outputs[0], 0.4, 0.006)
    return m


def neon_pulse(layer=None):
    """A heartbeat in one electric-blue neon tube across an oscilloscope: a fine steel graticule over black nickel
    machined in rings round the peak, behind a glass screen. layer None: the tube unlit; "beat": lit, with its light
    on the plate and the graticule."""
    studio.world(0.3)
    C.camera_flat()
    rx = S._receivers(C.plate(rings_plate()))
    steel = studio.metal("steel", "polished", rough=0.25, name="graticule")
    grat = []
    for x in range(10, 310, 20):
        major = x % 60 == 50
        grat.append(C.tube([(x, -4, 0.3), (x, 116, 0.3)], 0.32 if major else 0.18, steel, "grat"))
    for y in range(6, 112, 20):
        grat.append(C.tube([(-4, y, 0.3), (304, y, 0.3)], 0.32 if y == 46 else 0.18, steel, "grat"))
    # Minor ticks along the centre lines.
    for x in range(10, 300, 4):
        grat.append(C.tube([(x, 44.5, 0.3), (x, 47.5, 0.3)], 0.16, steel, "tick"))
    for y in range(6, 112, 4):
        grat.append(C.tube([(228.5, y, 0.3), (231.5, y, 0.3)], 0.16, steel, "tick"))
    for ob in grat:
        rx.objects.link(ob)
    lit = layer == "beat"
    core = "#3D8BFF"
    m = studio.emissive(core, 0.75, glass_colour=core, name="beat.on", glow=2.3) if lit else studio.emissive(core, 0.1, glass_colour="#1A2C5A", name="beat.off")
    pts = C.rounded([(x, y, 2.6) for x, y in BEAT], 2.2, steps=5)
    C.tube(pts, 1.4, m, "beat")
    if lit:
        for (xa, ya, _), (xb, yb, _) in zip(pts, pts[1:]):
            L = math.hypot(xb - xa, yb - ya)
            if L < 6:
                continue
            cx, cy = (xa + xb) / 2, (ya + yb) / 2
            ob = studio.area("spill.beat", P(cx, cy, 6), P(cx, cy, 0), 0.7 * L, L * C.U, "#4A90FF", size_y=4 * C.U)
            ob.rotation_euler.rotate_axis("Z", -math.atan2(yb - ya, xb - xa))
            ob.visible_glossy = False
            ob.light_linking.receiver_collection = rx
    # A glass screen over it all: one faint reflection across the top.
    C.rig(key=0.35, rim=0.6, fill=0.2)


# ================================================================================================= Sunset

SUN_DEG = (2.95, 0.0)  # degrees right and up of the camera's aim: card x 228, bright on the mini card and left of its badges


def cloud_sky(w, sun_dir):
    """Lit cloud bands in a sky_world: long horizontal streaks of noise, coral and gold where they face the sun and
    near the horizon, violet and dusk-dark higher up, with their sunward edges lit."""
    nt = w.node_tree
    bg = nt.nodes["Background"]
    sky = bg.inputs["Color"].links[0].from_socket
    tc = nt.nodes.new("ShaderNodeTexCoord")
    nrm = nt.nodes.new("ShaderNodeVectorMath")
    nrm.operation = "NORMALIZE"
    nt.links.new(tc.outputs["Generated"], nrm.inputs[0])
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(nrm.outputs[0], sep.inputs[0])
    acc = sky
    for i, (scale, lo, hi, amount, low_band) in enumerate(((5.0, 0.5, 0.66, 0.95, (0.005, 0.05)), (9.0, 0.52, 0.7, 0.85, (0.03, 0.11)),
                                                          (14.0, 0.55, 0.72, 0.7, (0.08, 0.2)))):
        mp = C.node(nt, "ShaderNodeMapping")
        mp.inputs["Scale"].default_value = (scale, scale * 0.6, scale * 26.0)
        mp.inputs["Location"].default_value = (i * 3.1, 0.0, 0.0)
        nt.links.new(nrm.outputs[0], mp.inputs["Vector"])
        nz = C.node(nt, "ShaderNodeTexNoise", Scale=1.0, Detail=8.0, Roughness=0.6)
        nt.links.new(mp.outputs["Vector"], nz.inputs["Vector"])
        dens = C.node(nt, "ShaderNodeMapRange", **{"From Min": lo, "From Max": hi, "To Max": amount})
        dens.interpolation_type = "SMOOTHSTEP"
        nt.links.new(nz.outputs["Fac"], dens.inputs["Value"])
        # Each layer of cloud lives in its own band of height above the horizon.
        band_in = C.node(nt, "ShaderNodeMapRange", **{"From Min": low_band[0] - 0.01, "From Max": low_band[0] + 0.01})
        nt.links.new(sep.outputs["Z"], band_in.inputs["Value"])
        band_out = C.node(nt, "ShaderNodeMapRange", **{"From Min": low_band[1] + 0.03, "From Max": low_band[1] - 0.01})
        nt.links.new(sep.outputs["Z"], band_out.inputs["Value"])
        d = dens.outputs["Result"]
        for f in (band_in.outputs["Result"], band_out.outputs["Result"]):
            mm = nt.nodes.new("ShaderNodeMath")
            mm.operation = "MULTIPLY"
            nt.links.new(d, mm.inputs[0])
            nt.links.new(f, mm.inputs[1])
            d = mm.outputs[0]
        # The cloud's colour: lit by the sun (closeness to its direction), else the dusk.
        dot = nt.nodes.new("ShaderNodeVectorMath")
        dot.operation = "DOT_PRODUCT"
        dot.inputs[1].default_value = sun_dir
        nt.links.new(nrm.outputs[0], dot.inputs[0])
        near = C.node(nt, "ShaderNodeMapRange", **{"From Min": 0.975, "From Max": 0.9995})
        nt.links.new(dot.outputs["Value"], near.inputs["Value"])
        lit = nt.nodes.new("ShaderNodeMix")
        lit.data_type = "RGBA"
        lit.inputs["A"].default_value = hexc(["#B23A52", "#6A2058", "#3A1446"][i])
        lit.inputs["B"].default_value = hexc(["#FFB050", "#FF8A4A", "#FF6A5A"][i])
        nt.links.new(near.outputs["Result"], lit.inputs["Factor"])
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        nt.links.new(d, mix.inputs["Factor"])
        nt.links.new(acc, mix.inputs["A"])
        nt.links.new(lit.outputs["Result"], mix.inputs["B"])
        acc = mix.outputs["Result"]
    nt.links.new(acc, bg.inputs["Color"])


def sea(phase):
    """A calm sea: dark, glossy, swell in long bands across the view (the sun's road breaks on it); `phase` shifts
    the swell (the road's shimmer)."""
    m, nt, p = C.principled(f"sea.{phase}")
    p.inputs["Base Color"].default_value = hexc("#07040C")
    p.inputs["Roughness"].default_value = 0.05
    p.inputs["Specular IOR Level"].default_value = 0.7
    geo = C.node(nt, "ShaderNodeNewGeometry")
    acc = None
    # Swell and chop on the world position, long across the view and short in depth, so the sun's road breaks into
    # glints; `phase` moves them (the road's shimmer).
    for scale, amt, w in ((1.0, 1.0, 0.0), (3.2, 0.55, 3.0), (9.0, 0.3, 6.0)):
        mp = C.node(nt, "ShaderNodeMapping")
        mp.inputs["Scale"].default_value = (scale * 0.03, scale * 0.22, scale * 0.1)
        nt.links.new(geo.outputs["Position"], mp.inputs["Vector"])
        nz = C.node(nt, "ShaderNodeTexNoise", Scale=1.0, Detail=3.0, Roughness=0.55)
        nz.noise_dimensions = "4D"
        nz.inputs["W"].default_value = phase * 0.37 + w
        nt.links.new(mp.outputs["Vector"], nz.inputs["Vector"])
        if acc is None:
            acc = nz.outputs["Fac"]
        else:
            add = nt.nodes.new("ShaderNodeMath")
            add.operation = "MULTIPLY_ADD"
            add.inputs[1].default_value = amt
            nt.links.new(nz.outputs["Fac"], add.inputs[0])
            nt.links.new(acc, add.inputs[2])
            acc = add.outputs[0]
    # Gentle slopes (a degree or two): seen this low, steeper waves would turn every reflection into the water.
    C.bump_from(nt, p, acc, 1.0, 0.016)
    return m


def silhouette(points, y, mat, name):
    """A flat dark shape standing at distance y (x, z points, closed)."""
    verts = [(x, y, z) for x, z in points]
    return C.mesh(name, [C.Vector(v) for v in verts], [tuple(range(len(verts)))], mat)


def sunset(layer=None):
    """A great sun half sunk in a calm sea on the card's right, under long cloud bands lit coral and gold, a sailboat
    and three gulls against it, headlands on the horizon. layer None: the dusk without the sun; "a" / "b" / "c": the
    sun with its road on the swell in three phases (the app cross-fades them: the road shimmers)."""
    # AgX's Punchy look (as Aurora): it keeps the sun orange where the plain look turns its top pale.
    bpy.context.scene.view_settings.look = "AgX - Punchy"
    sun_dir = (math.sin(math.radians(SUN_DEG[0])), math.cos(math.radians(SUN_DEG[0])), math.sin(math.radians(0.6)))
    w = C.sky_world([(-2.0, "#E8743A"), (0.0, "#F08A44"), (0.3, "#D2504A"), (0.9, "#8A2258"), (1.7, "#3E1048"), (2.6, "#12061E")], strength=0.9)
    cloud_sky(w, sun_dir)
    C.scene_cam(lens=180.0, height=0.05, tilt=0.12)
    phase = {"a": 0.0, "b": 1.0, "c": 2.0}.get(layer, 0.0)
    C.ground(sea(phase), z_world=-0.55, depth=6000)
    ink = studio.enamel("#06030A", 0.5, "silhouette")
    d = 1500.0
    hz = -0.55
    # Headlands: a long low one on the left, a taller one off the right edge, both far out on the horizon.
    tan = math.tan
    xl = [(-0.9 + t) * d * tan(math.radians(1.0)) for t in np.linspace(-6, 0.5, 40)]
    prof_l = [hz + d * tan(math.radians(0.18 + 0.22 * math.exp(-((t + 3.2) / 1.6) ** 2) + 0.05 * math.sin(t * 2.3))) for t in np.linspace(-6, 0.5, 40)]
    silhouette([(xl[0], hz - 1)] + list(zip(xl, prof_l)) + [(xl[-1], hz - 1)], d, ink, "headland.l")
    xr = [t * d * tan(math.radians(1.0)) for t in np.linspace(4.4, 8.0, 30)]
    prof_r = [hz + d * tan(math.radians(0.12 + 0.5 * _smooth(4.4, 5.4, t) + 0.06 * math.sin(t * 3.0))) for t in np.linspace(4.4, 8.0, 30)]
    silhouette([(xr[0], hz - 1)] + list(zip(xr, prof_r)) + [(xr[-1], hz - 1)], d, ink, "headland.r")
    # A sailboat on the horizon, just left of the sun (its sails dark against the light).
    bx = d * tan(math.radians(SUN_DEG[0] - 1.45))
    s = d * tan(math.radians(0.022))
    hull = [(bx - 3.2 * s, hz + 0.05 * s), (bx + 3.4 * s, hz + 0.05 * s), (bx + 2.6 * s, hz + 0.9 * s), (bx - 2.6 * s, hz + 0.9 * s)]
    silhouette(hull, d - 1, ink, "hull")
    silhouette([(bx - 0.1 * s, hz + 0.9 * s), (bx + 0.1 * s, hz + 0.9 * s), (bx + 0.1 * s, hz + 7.2 * s), (bx - 0.1 * s, hz + 7.2 * s)], d - 1, ink, "mast")
    silhouette([(bx + 0.25 * s, hz + 1.3 * s), (bx + 2.9 * s, hz + 1.3 * s), (bx + 0.25 * s, hz + 6.9 * s)], d - 1, ink, "sail")
    silhouette([(bx - 0.25 * s, hz + 1.6 * s), (bx - 2.0 * s, hz + 1.6 * s), (bx - 0.25 * s, hz + 5.6 * s)], d - 1, ink, "jib")
    # Three gulls high on the right, far off.
    for gx, gz, g in ((4.6, 2.2, 1.0), (5.3, 2.6, 0.8), (3.9, 2.9, 0.65)):
        cx, cz, r = d * tan(math.radians(gx)), hz + d * tan(math.radians(gz)), d * tan(math.radians(0.05 * g))
        wing = [(cx - 2.0 * r, cz + 0.5 * r), (cx - 1.0 * r, cz + 0.9 * r), (cx, cz), (cx + 1.0 * r, cz + 0.9 * r), (cx + 2.0 * r, cz + 0.5 * r),
                (cx + 1.0 * r, cz + 0.6 * r), (cx, cz - 0.3 * r), (cx - 1.0 * r, cz + 0.6 * r)]
        silhouette(wing, d - 2, ink, "gull")
    if layer is None:
        return
    sun = C.graded_light("sun", "#FF9A22", "#FF3414", 1.5)
    at = (d * tan(math.radians(SUN_DEG[0])), d + 30, hz + d * tan(math.radians(0.05)))
    R = d * tan(math.radians(0.95))
    C.disc(at, R, sun)
    # Its road: the same sun, brighter, seen only in the water (the disc itself stays the colour above).
    glint = C.disc((at[0], at[1] + 1, at[2]), R, studio.pure_light("#FFB050", 7.0, name="sun.glint"))
    glint.visible_camera = glint.visible_diffuse = glint.visible_shadow = glint.visible_transmission = False
    # Its glow: a wide soft halo behind it in the haze, warm gold falling to nothing.
    halo_r = R * 3.2
    m = bpy.data.materials.new("sun.halo")
    m.use_nodes = True
    nt = m.node_tree
    for nd in list(nt.nodes):
        nt.nodes.remove(nd)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    ln = nt.nodes.new("ShaderNodeVectorMath")
    ln.operation = "LENGTH"
    nt.links.new(tc.outputs["Object"], ln.inputs[0])
    fall = C.node(nt, "ShaderNodeMapRange", **{"From Min": halo_r, "From Max": 0.0})
    nt.links.new(ln.outputs["Value"], fall.inputs["Value"])
    pw = nt.nodes.new("ShaderNodeMath")
    pw.operation = "POWER"
    pw.inputs[1].default_value = 2.6
    nt.links.new(fall.outputs["Result"], pw.inputs[0])
    k = nt.nodes.new("ShaderNodeMath")
    k.operation = "MULTIPLY"
    k.inputs[1].default_value = 1.5
    nt.links.new(pw.outputs[0], k.inputs[0])
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs[0].default_value = hexc("#FF8A2E")
    nt.links.new(k.outputs[0], em.inputs[1])
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    add = nt.nodes.new("ShaderNodeAddShader")
    nt.links.new(em.outputs[0], add.inputs[0])
    nt.links.new(tr.outputs[0], add.inputs[1])
    nt.links.new(add.outputs[0], out.inputs[0])
    halo = C.disc((at[0], at[1] + 40, at[2]), halo_r, m)
    halo.visible_glossy = False


# ================================================================================================= Grid Runner


def striped_sun(centre, r, mat, gaps=7):
    """A synthwave sun: a disc cut by horizontal gaps that widen towards its foot (a vertical disc facing the
    camera, at distance y)."""
    cx, y, cz = centre
    for i in range(gaps + 1):
        # Slices from the top; the gaps start below the middle.
        t0 = -1.0 + i * 2.0 / (gaps + 1)
        t1 = t0 + 2.0 / (gaps + 1)
        g = 0.0 if t1 > 0.15 else (0.05 + 0.22 * (0.15 - t1) / 1.15) * 2.0 / (gaps + 1)
        z1, z0 = cz - t0 * r, cz - (t1 - g) * r
        pts = []
        steps = 24
        for k in range(steps + 1):
            z = z1 + (z0 - z1) * k / steps
            h = math.sqrt(max(0.0, r * r - (z - cz) ** 2))
            pts.append((cx + h, z))
        for k in range(steps, -1, -1):
            z = z1 + (z0 - z1) * k / steps
            h = math.sqrt(max(0.0, r * r - (z - cz) ** 2))
            pts.append((cx - h, z))
        C.mesh("sun", [C.Vector((x, y, z)) for x, z in pts], [tuple(range(len(pts)))], mat)


def grid_runner(layer=None):
    """A neon grid running to a striped synthwave sun between neon-edged mountains, under stars, on a mirror-black
    floor. layer None: the night, sun and mountains, the grid unlit; "grid": the grid lit; "trail": a light-cycle's
    ribbon streaking along the grid towards the sun."""
    w = C.sky_world([(-2.0, "#FF5A8A"), (0.0, "#E23A88"), (0.6, "#7A1A78"), (2.0, "#2A0B50"), (5.0, "#06031A")])
    S.star_sky(w, layers=((380.0, 0.08, 2.4), (140.0, 0.06, 7.0)), nebula=(("#4A1A7A", 0.12), ("#1A3A8A", 0.06)))
    C.scene_cam(lens=90.0, height=0.6, tilt=0.15)
    floor = studio.enamel("#030208", 0.03, "floor")
    floor.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.08
    C.ground(floor, z_world=-0.9, depth=4000)
    d = 1500.0
    tan = math.tan
    sun = C.graded_light("sun", "#FFC23A", "#FF1E7A", 1.3)
    striped_sun((d * tan(math.radians(6.2)), d, -0.9 + d * tan(math.radians(1.05))), d * tan(math.radians(1.45)), sun)
    # Mountains: two ranges either side of the sun, dark faces with a violet neon ridge line.
    rock = studio.enamel("#0A0418", 0.4, "mount")
    ridge = studio.pure_light("#B04AFF", 2.6, name="ridge", glow=0.6)
    # Ranges behind the avatar and right of the name, never behind the name itself (card x 66..185 is about -6.3° to
    # 2.6° here): a low dark one between, with no neon.
    for x0, x1, peaks, seed in ((-14.0, -6.6, (-12.0, -8.6), 3), (3.0, 5.2, (4.1,), 5), (8.2, 16.0, (9.4, 12.0, 14.6), 7)):
        rng = np.random.default_rng(seed)
        xs = np.linspace(x0, x1, 60)
        hs = np.zeros_like(xs)
        for pk in peaks:
            hs = np.maximum(hs, float(rng.uniform(0.9, 1.6)) - np.abs(xs - pk) * float(rng.uniform(0.55, 0.85)))
        hs = np.maximum(hs, 0.05) + 0.06 * np.sin(xs * 7.0)
        dd = 900.0
        X = [x * dd * tan(math.radians(1.0)) for x in xs]
        Z = [-0.9 + h * dd * tan(math.radians(1.0)) for h in hs]
        verts = [(X[0], dd, -0.9 - 1)] + list(zip(X, [dd] * len(X), Z)) + [(X[-1], dd, -0.9 - 1)]
        C.mesh("mount", [C.Vector(v) for v in verts], [tuple(range(len(verts)))], rock)
        # The ridge's neon only where the range stands up (no line along the horizon itself).
        run = []
        for x, z, h in zip(X, Z, hs):
            if h > 0.14:
                run.append((x, dd - 1, z))
            elif len(run) > 1:
                C._line(run, 0.0018 * dd, ridge)
                run = []
            else:
                run = []
        if len(run) > 1:
            C._line(run, 0.0018 * dd, ridge)
        # A few contour lines on the faces (the wireframe look), dimmer.
        for k in (0.35, 0.65):
            C._line([(x, dd - 1, -0.9 + (z + 0.9) * k) for x, z in zip(X, Z)], 0.0011 * dd, studio.pure_light("#6A2AB0", 1.0, name="contour"))
    # The low range behind the name: a dark silhouette only.
    xs = np.linspace(-7.0, 3.4, 50)
    hs = 0.12 + 0.18 * np.abs(np.sin(xs * 0.9)) + 0.04 * np.sin(xs * 5.0)
    X = [x * 900.0 * tan(math.radians(1.0)) for x in xs]
    Z = [-0.9 + h * 900.0 * tan(math.radians(1.0)) for h in hs]
    verts = [(X[0], 901.0, -1.9)] + list(zip(X, [901.0] * len(X), Z)) + [(X[-1], 901.0, -1.9)]
    C.mesh("hills", [C.Vector(v) for v in verts], [tuple(range(len(verts)))], rock)
    if layer == "grid":
        line = studio.pure_light("#FF3AC0", 1.6, name="grid", glow=0.6)
        for k in range(-30, 60):
            x = k * 0.9
            C._line([(x, -29, -0.899), (x, 400, -0.899)], 0.008, line)
        for k in range(0, 30):
            y = -29 + (k ** 1.8) * 0.3
            C._line([(-60, y, -0.899), (80, y, -0.899)], 0.008, line)
    if layer == "trail":
        # The ribbon: a low wall of light along the runner's line (from far left, curving to run towards the sun),
        # brightest at its head, fading behind.
        pts = []
        # Across the foreground from the left, bending away towards the sun (never edge-on to the camera).
        for t in np.linspace(0, 1, 90):
            pts.append((-3.5 + 9.0 * t, -12.0 + 26.0 * t ** 1.6))
        m = bpy.data.materials.new("ribbon")
        m.use_nodes = True
        nt = m.node_tree
        for nd in list(nt.nodes):
            nt.nodes.remove(nd)
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        tc = nt.nodes.new("ShaderNodeTexCoord")
        sep = nt.nodes.new("ShaderNodeSeparateXYZ")
        nt.links.new(tc.outputs["UV"], sep.inputs[0])
        pw = nt.nodes.new("ShaderNodeMath")
        pw.operation = "POWER"
        pw.inputs[1].default_value = 2.2
        nt.links.new(sep.outputs["X"], pw.inputs[0])
        vfade = C.node(nt, "ShaderNodeMapRange", **{"From Min": 1.0, "From Max": 0.2})
        nt.links.new(sep.outputs["Y"], vfade.inputs["Value"])
        mm = nt.nodes.new("ShaderNodeMath")
        mm.operation = "MULTIPLY"
        nt.links.new(pw.outputs[0], mm.inputs[0])
        nt.links.new(vfade.outputs["Result"], mm.inputs[1])
        s = nt.nodes.new("ShaderNodeMath")
        s.operation = "MULTIPLY"
        s.inputs[1].default_value = 1.1
        nt.links.new(mm.outputs[0], s.inputs[0])
        em = nt.nodes.new("ShaderNodeEmission")
        em.inputs[0].default_value = hexc("#1EE0FF")
        nt.links.new(s.outputs[0], em.inputs[1])
        tr = nt.nodes.new("ShaderNodeBsdfTransparent")
        add = nt.nodes.new("ShaderNodeAddShader")
        nt.links.new(em.outputs[0], add.inputs[0])
        nt.links.new(tr.outputs[0], add.inputs[1])
        nt.links.new(add.outputs[0], out.inputs[0])
        studio._glow(m, "#1EE0FF", 0.9)
        verts, faces, uvs = [], [], []
        n = len(pts)
        for i, (x, y) in enumerate(pts):
            verts += [(x, y, -0.898), (x, y, -0.898 + 0.11)]
            uvs += [(i / (n - 1), 0.0), (i / (n - 1), 1.0)]
        for i in range(n - 1):
            faces.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
        me = bpy.data.meshes.new("ribbon")
        me.from_pydata(verts, [], faces)
        uvl = me.uv_layers.new()
        for poly in me.polygons:
            for li in poly.loop_indices:
                uvl.data[li].uv = uvs[me.loops[li].vertex_index]
        me.materials.append(m)
        C.link(bpy.data.objects.new("ribbon", me))
        head = studio.pure_light("#9AF4FF", 4.0, name="runner", glow=1.4)
        hx, hy = pts[-1]
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.045, location=(hx, hy, -0.85))
        bpy.context.object.data.materials.append(head)


# ================================================================================================= Neon Skyline


def _tower_x(card_x, dist=34.0, lens=180.0):
    """A card x (0..300) as world x at `dist` from the camera through a `lens` mm lens (36 mm wide sensor)."""
    half = dist * 18.0 / lens
    return (card_x - 150.0) / 150.0 * half


def neon_skyline(layer=None):
    """A night skyline across the card's right over still black water under a full moon: dark glass towers with
    dense lit windows, a hazier far skyline behind, spires and masts; magenta and cyan neon along roof lines and
    edges; red beacons on the masts; everything held again in the water. layer None: the city with its windows,
    the neon dark; "neon": the roof and edge neon lit; "beacons": the masts' red lamps."""
    # The city's glow on the haze: magenta low on the horizon, deep violet above.
    w = C.sky_world([(-3.0, "#5A1A6A"), (0.0, "#7A2272"), (0.35, "#4A1660"), (1.0, "#1E0C40"), (2.5, "#04061A")])
    S.star_sky(w, layers=((420.0, 0.08, 1.8), (160.0, 0.06, 5.0)), nebula=(("#5A1A6E", 0.08), ("#1A2A6E", 0.06)))
    C.scene_cam(lens=180.0, height=0.2, tilt=0.15)
    base = -0.75
    C.ground(sea(0.0), z_world=base, depth=4000)
    rng = np.random.default_rng(5)
    glassy = studio.enamel("#0A0C1A", 0.08, "tower")
    far = studio.enamel("#141A3A", 0.3, "tower.far")
    warm = studio.pure_light("#FFC27A", 2.0, name="win.warm", glow=0.35)
    cool = studio.pure_light("#9FD8FF", 1.8, name="win.cool", glow=0.3)
    dim = studio.pure_light("#6A7AB8", 1.0, name="win.far")
    on = layer == "neon"
    cyan = studio.emissive("#38E8FF", 6.0, glass_colour="#C8F8FF", name="neon.cyan", glow=1.4) if on else studio.enamel("#0E2A33", 0.2, "neon.off.c")
    mag = studio.emissive("#FF46C8", 6.0, glass_colour="#FFC8EE", name="neon.mag", glow=1.4) if on else studio.enamel("#2E0F26", 0.2, "neon.off.m")
    red = studio.pure_light("#FF2A2A", 6.0, name="beacon", glow=1.6) if layer == "beacons" else studio.enamel("#2A0A0A", 0.3, "beacon.off")
    steel = studio.metal("steel", "polished", name="mast")
    # The far skyline: low and hazy, the whole right half and a little behind the name (no neon there).
    for cx in np.arange(70, 312, 9):
        x = _tower_x(cx, 42.0)
        wd = float(rng.uniform(0.12, 0.24))
        h = float(rng.uniform(0.35, 1.0)) * (0.5 + 0.5 * _smooth(110, 200, cx))
        tower(x, wd, h, 0.3, far, y=12.0, base=base)
        C.windows(x, wd, h, base, dim, rng, y=12.0 - 0.001, rate=0.12)
    # The near towers, card x 160..305, a few with spires and masts.
    xs = [168, 186, 203, 222, 238, 254, 270, 288, 304]
    tops = []
    for i, cx in enumerate(xs):
        x = _tower_x(cx)
        wd = float(rng.uniform(0.2, 0.32))
        h = float(rng.uniform(1.1, 2.0)) * (0.6 + 0.4 * min(1.0, (cx - 150) / 90))
        tower(x, wd, h, 0.4, glassy, base=base)
        C.windows(x, wd, h, base, warm if i % 2 else cool, rng, rate=0.34)
        tops.append((x, wd, h))
        if i in (1, 3, 6, 8):
            # Neon round the crown: the roof line and down both edges for the top third.
            z1, z0 = base + h, base + h * 0.66
            C._line([(x - wd / 2, 3.99, z0), (x - wd / 2, 3.99, z1), (x + wd / 2, 3.99, z1), (x + wd / 2, 3.99, z0)], 0.014, mag if i in (3, 8) else cyan)
            C._line([(x - wd / 2 + 0.04, 3.99, z1 - 0.06), (x + wd / 2 - 0.04, 3.99, z1 - 0.06)], 0.008, cyan if i in (3, 8) else mag)
        if i in (4, 7):
            # A neon edge down the tower's corner.
            C._line([(x + wd / 2, 3.99, base + 0.1), (x + wd / 2, 3.99, base + h)], 0.012, cyan if i == 4 else mag)
        if i in (2, 5, 8):
            mh = float(rng.uniform(0.25, 0.45))
            bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.008, depth=mh, location=(x, 4.2, base + h + mh / 2))
            bpy.context.object.data.materials.append(steel)
            bpy.ops.mesh.primitive_uv_sphere_add(radius=0.022, location=(x, 4.18, base + h + mh))
            bpy.context.object.data.materials.append(red)
    # The full moon, high on the right, with its halo.
    moon = studio.pure_light("#FFE9C8", 1.8, name="moon", glow=0.8)
    dm = 600.0
    mx, mz = dm * math.tan(math.radians(4.4)), 0.2 + dm * math.tan(math.radians(1.6))
    C.disc((mx, dm, mz), dm * math.tan(math.radians(0.3)), moon)
    studio.area("street", (1.5, -4.0, 1.5), (1.5, 4.0, 0.0), 24, 6.0, "#B8C8FF")


# ================================================================================================= Neon City


def blade_sign(x, y, z0, h, colour, on, w=0.05, d=0.12):
    """A vertical blade sign standing off a tower's face: a dark box with a lit face."""
    body = studio.enamel("#0A0810", 0.2, "sign.body")
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y - d / 2, z0 + h / 2))
    ob = bpy.context.object
    ob.scale = (w, d, h)
    ob.data.materials.append(body)
    face = studio.emissive(colour, 3.2, glass_colour=colour, name=f"sign.{colour}", glow=1.1) if on else studio.enamel(colour, 0.3, f"sign.off.{colour}")
    if not on:
        face.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = tuple(c * 0.12 for c in hexc(colour)[:3]) + (1.0,)
    # Segments down its front (the letters' places, never a word), facing the street.
    n = max(3, int(h / 0.09))
    for k in range(n):
        zz = z0 + h * (k + 0.5) / n
        bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y - d - 0.003, zz))
        o = bpy.context.object
        o.scale = (w * 0.72, 0.004, h / n * 0.72)
        o.data.materials.append(face)


def neon_city(layer=None):
    """Neon City (Elite): towers close up from street level in the violet dusk, window grids lit in rows of magenta,
    cyan and warm white, blade signs down their faces and a glowing billboard, over a wet black street that carries
    every light and the long red and white trails of traffic. layer None: the towers and windows; "signs": the
    blade signs and billboard lit; "traffic": the trails on the street."""
    w = C.sky_world([(-4.0, "#5A1870"), (0.0, "#7A2286"), (2.5, "#36105E"), (6.0, "#0A0420")])
    S.star_sky(w, layers=((360.0, 0.07, 1.2),), nebula=(("#7A2A8A", 0.08),))
    C.scene_cam(lens=120.0, height=-0.4, tilt=0.35)
    street = water("#05050B", 0.1)
    C.ground(street, z_world=-1.05, depth=4000)
    body = studio.enamel("#0B0A18", 0.1, "tower")
    mag = studio.pure_light("#FF4FD0", 2.6, name="win.mag", glow=0.5)
    cyan = studio.pure_light("#3FE6FF", 2.6, name="win.cyan", glow=0.5)
    warm = studio.pure_light("#FFC27A", 1.8, name="win.warm", glow=0.3)
    rng = np.random.default_rng(9)
    on = layer == "signs"
    for x, wd, h, dy, m in ((0.55, 0.42, 1.9, 1.2, warm), (1.05, 0.5, 2.7, 0.2, mag), (1.62, 0.44, 2.2, 0.8, cyan), (2.15, 0.6, 3.2, 0.0, mag),
                            (2.78, 0.48, 2.4, 0.6, cyan), (3.3, 0.5, 2.9, 0.3, mag), (-0.1, 0.4, 1.4, 1.6, warm), (3.8, 0.5, 3.4, 1.0, warm)):
        tower(x, wd, h, 0.6, body, y=4.0 + dy, base=-1.05)
        windows(x, wd, h, -1.05, m, rng, y=4.0 + dy, rate=0.46, size=(0.06, 0.045))
    # The far city behind the name: dim towers in the haze, a few windows.
    hazy = studio.enamel("#1E1438", 0.3, "tower.far")
    faint = studio.pure_light("#B07AD8", 0.8, name="win.faint")
    for x in np.arange(-3.2, 0.6, 0.34):
        h = float(rng.uniform(0.8, 2.2))
        tower(float(x), 0.3, h, 0.4, hazy, y=9.0, base=-1.05)
        windows(float(x), 0.3, h, -1.05, faint, rng, y=9.0, rate=0.08, size=(0.05, 0.04))
    # Blade signs on the near faces (magenta, cyan, amber), and a billboard high on the tall tower.
    for x, y, z0, h, col in ((1.32, 4.15, -0.55, 1.1, "#FF3AC8"), (1.87, 4.75, -0.7, 0.9, "#2EE8FF"), (2.47, 3.95, -0.4, 1.3, "#FFB02E"), (3.02, 4.55, -0.6, 1.0, "#FF3AC8"), (3.55, 4.25, -0.3, 1.4, "#2EE8FF")):
        blade_sign(x, y, z0, h, col, on, w=0.1, d=0.16)
    bb = C.mesh("billboard", [C.Vector(v) for v in ((1.88, 3.98, 1.0), (2.42, 3.98, 1.0), (2.42, 3.98, 1.45), (1.88, 3.98, 1.45))], [(0, 1, 2, 3)])
    if on:
        m = bpy.data.materials.new("billboard")
        m.use_nodes = True
        nt = m.node_tree
        for nd in list(nt.nodes):
            nt.nodes.remove(nd)
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        tc = nt.nodes.new("ShaderNodeTexCoord")
        sep = nt.nodes.new("ShaderNodeSeparateXYZ")
        nt.links.new(tc.outputs["Generated"], sep.inputs[0])
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].color = hexc("#FF2EC4")
        ramp.color_ramp.elements[1].color = hexc("#1EC8FF")
        e = ramp.color_ramp.elements.new(0.5)
        e.color = hexc("#7A2AFF")
        nt.links.new(sep.outputs["X"], ramp.inputs[0])
        em = nt.nodes.new("ShaderNodeEmission")
        # Bands across it, a screen's graphic (no words).
        bands = C.node(nt, "ShaderNodeTexWave", Scale=4.0, Distortion=0.0)
        bands.wave_type = "BANDS"
        bands.bands_direction = "Y"
        nt.links.new(tc.outputs["Generated"], bands.inputs["Vector"])
        bm = C.node(nt, "ShaderNodeMapRange", **{"From Min": 0.0, "From Max": 1.0, "To Min": 0.35, "To Max": 0.9})
        nt.links.new(bands.outputs["Fac"], bm.inputs["Value"])
        nt.links.new(bm.outputs["Result"], em.inputs[1])
        nt.links.new(ramp.outputs[0], em.inputs[0])
        nt.links.new(em.outputs[0], out.inputs[0])
        studio._glow(m, "#6A6AFF", 0.6)
    else:
        m = studio.enamel("#0C0A1C", 0.15, "billboard.off")
    bb.data.materials.append(m)
    if layer == "traffic":
        # Sky traffic: long exposures of flying cars curving between the towers (red tails and white heads).
        red = studio.pure_light("#FF3A5A", 2.6, name="tail", glow=0.9)
        white = studio.pure_light("#E8F6FF", 2.6, name="head", glow=0.9)
        for z, m, sag in ((1.9, white, 0.18), (1.96, red, 0.18), (0.75, red, -0.12), (0.81, white, -0.12)):
            pts = [(0.4 + 4.0 * t, 3.3, z - sag * 4 * t * (1 - t)) for t in np.linspace(0, 1, 40)]
            C._line(pts, 0.008, m)
    studio.area("street", (1.5, -4.0, 1.2), (1.5, 4.0, -0.8), 20, 6.0, "#C8B8FF")


# ================================================================================================= Static


def static_snow(phase):
    """Colour television static: white noise on a fine grid of phosphor stripes (red, green, blue), soft scanlines,
    brightest on the card's right and falling to black under the name, in a cool cyan cast; `phase` is the frame."""
    m = bpy.data.materials.new(f"snow.{phase}")
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = C.node(nt, "ShaderNodeMapping")
    # Cells two card units square (about 2.4 px on a phone's card): fine snow, and a frame that compresses to ~25 KB.
    mp.inputs["Scale"].default_value = (150.0, 1.0, 56.0)
    mp.inputs["Location"].default_value = (0.0, 0.0, 0.0)
    nt.links.new(tc.outputs["Generated"], mp.inputs["Vector"])
    snap = nt.nodes.new("ShaderNodeVectorMath")
    snap.operation = "FLOOR"
    nt.links.new(mp.outputs["Vector"], snap.inputs[0])
    wn = nt.nodes.new("ShaderNodeTexWhiteNoise")
    wn.noise_dimensions = "4D"
    wn.inputs["W"].default_value = 11.0 + phase * 7.0
    nt.links.new(snap.outputs[0], wn.inputs["Vector"])
    pw = nt.nodes.new("ShaderNodeMath")
    pw.operation = "POWER"
    pw.inputs[1].default_value = 1.8
    nt.links.new(wn.outputs["Value"], pw.inputs[0])
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    ramp = C.node(nt, "ShaderNodeMapRange", **{"From Min": 0.3, "From Max": 0.92})
    ramp.interpolation_type = "SMOOTHSTEP"
    nt.links.new(sep.outputs["X"], ramp.inputs["Value"])
    # Phosphor stripes: x in thirds of a stripe (600 stripes across) → red, green, blue.
    ph = nt.nodes.new("ShaderNodeMath")
    ph.operation = "MULTIPLY"
    ph.inputs[1].default_value = 600.0
    nt.links.new(sep.outputs["X"], ph.inputs[0])
    fr = nt.nodes.new("ShaderNodeMath")
    fr.operation = "FRACT"
    nt.links.new(ph.outputs[0], fr.inputs[0])
    rg = nt.nodes.new("ShaderNodeValToRGB")
    rg.color_ramp.interpolation = "CONSTANT"
    el = rg.color_ramp.elements
    el[0].position, el[0].color = 0.0, (1.0, 0.25, 0.45, 1.0)
    el[1].position, el[1].color = 0.667, (0.35, 0.55, 1.0, 1.0)
    e = el.new(0.333)
    e.color = (0.3, 1.0, 0.75, 1.0)
    nt.links.new(fr.outputs[0], rg.inputs[0])
    lines = nt.nodes.new("ShaderNodeMath")
    lines.operation = "MULTIPLY"
    lines.inputs[1].default_value = 112 * math.pi
    nt.links.new(sep.outputs["Y"], lines.inputs[0])
    ls = nt.nodes.new("ShaderNodeMath")
    ls.operation = "SINE"
    nt.links.new(lines.outputs[0], ls.inputs[0])
    lm = nt.nodes.new("ShaderNodeMath")
    lm.operation = "MULTIPLY_ADD"
    lm.inputs[1].default_value = 0.3
    lm.inputs[2].default_value = 0.7
    nt.links.new(ls.outputs[0], lm.inputs[0])
    a = nt.nodes.new("ShaderNodeMath")
    a.operation = "MULTIPLY"
    nt.links.new(pw.outputs[0], a.inputs[0])
    nt.links.new(ramp.outputs["Result"], a.inputs[1])
    b = nt.nodes.new("ShaderNodeMath")
    b.operation = "MULTIPLY"
    nt.links.new(a.outputs[0], b.inputs[0])
    nt.links.new(lm.outputs[0], b.inputs[1])
    k = nt.nodes.new("ShaderNodeMath")
    k.operation = "MULTIPLY"
    k.inputs[1].default_value = 3.4
    nt.links.new(b.outputs[0], k.inputs[0])
    # Each cell's own colour: mostly ice-white, the rest neon cyan or magenta (the cell's second random number).
    cs = nt.nodes.new("ShaderNodeSeparateColor")
    nt.links.new(wn.outputs["Color"], cs.inputs[0])
    hue = nt.nodes.new("ShaderNodeValToRGB")
    hue.color_ramp.interpolation = "CONSTANT"
    he = hue.color_ramp.elements
    he[0].position, he[0].color = 0.0, hexc("#2EE8FF")
    he[1].position, he[1].color = 0.62, hexc("#FF3AC8")
    e2 = hue.color_ramp.elements.new(0.3)
    e2.color = hexc("#DFF4FF")
    e3 = hue.color_ramp.elements.new(0.8)
    e3.color = hexc("#8A7AFF")
    nt.links.new(cs.outputs["Green"], hue.inputs[0])
    tint = nt.nodes.new("ShaderNodeMix")
    tint.data_type = "RGBA"
    tint.blend_type = "MULTIPLY"
    tint.inputs["Factor"].default_value = 0.35
    nt.links.new(hue.outputs[0], tint.inputs["A"])
    nt.links.new(rg.outputs[0], tint.inputs["B"])
    em = nt.nodes.new("ShaderNodeEmission")
    nt.links.new(tint.outputs["Result"], em.inputs[0])
    nt.links.new(k.outputs[0], em.inputs[1])
    nt.links.new(em.outputs[0], out.inputs[0])
    studio._glow(m, "#7FE0FF", 0.25)
    return m


def static(layer=None):
    """Colour static on a curved CRT (Rare): phosphor-striped snow and scanlines in a cool cyan cast, brightest on the
    card's right, behind bulged dark glass that holds the room's light; a deep blue-black screen when off. layer
    None: the tube dark; "a" / "b" / "c": three frames of snow (the app cycles them: the static boils)."""
    studio.world(0.18)
    C.camera_flat()
    # The tube's own phosphor glow: deep violet at the edges, cyan towards the bright side.
    C.emit_plane("tube.glow", [(0.0, "#0E4466"), (0.5, "#0C1C46"), (1.0, "#1A0A34")], z=-2.4, strength=0.8, axis="x")  # 0 = the right edge
    if layer is not None:
        C.plate(static_snow({"a": 0, "b": 1, "c": 2}[layer]), z=-2.0)
    nx, ny = 64, 24
    verts, faces = [], []
    for j in range(ny + 1):
        for i in range(nx + 1):
            x = -12 + (W + 24) * i / nx
            y = -12 + (H + 24) * j / ny
            dx, dy = (x - 150) / 190, (y - 56) / 110
            verts.append(P(x, y, 3.0 * (1 - dx * dx) * (1 - dy * dy)))
    for j in range(ny):
        for i in range(nx):
            a0 = j * (nx + 1) + i
            faces.append((a0, a0 + nx + 1, a0 + nx + 2, a0 + 1))
    g = studio.glass("#A8C8E8", 0.04, "crt")
    C.mesh("crt", verts, faces, g, smooth=True)
    C.rig(key=0.25, rim=0.5, fill=0.15)


# ================================================================================================= Frost


def frost(layer=None):
    """Frost (Epic): a night window frozen over, ice ferns grown in from the right edge and the corners across a dark
    pane, the sapphire night behind it and a cold moon blurred by the frost. layer None: the pane, its ice and the
    dark night; "light": the cold moonlight behind the glass and its light through the ice (it breathes, a glint
    runs across the ferns)."""
    studio.world(0.15)
    C.camera_flat()
    lit = layer == "light"
    C.emit_plane("night", [(0.0, "#2A6AD8"), (0.45, "#0E2E86"), (1.0, "#030A2A")], z=-6.0, strength=0.85, axis="x")
    if lit:
        # The moon behind the frost: a soft bright disc of cold light high on the right, and its wash.
        mm = bpy.data.materials.new("moonwash")
        mm.use_nodes = True
        nt = mm.node_tree
        for nd in list(nt.nodes):
            nt.nodes.remove(nd)
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        tc = nt.nodes.new("ShaderNodeTexCoord")
        ln = nt.nodes.new("ShaderNodeVectorMath")
        ln.operation = "LENGTH"
        nt.links.new(tc.outputs["Object"], ln.inputs[0])
        fall = C.node(nt, "ShaderNodeMapRange", **{"From Min": 70 * C.U, "From Max": 6 * C.U})
        nt.links.new(ln.outputs["Value"], fall.inputs["Value"])
        pw = nt.nodes.new("ShaderNodeMath")
        pw.operation = "POWER"
        pw.inputs[1].default_value = 2.2
        nt.links.new(fall.outputs["Result"], pw.inputs[0])
        k = nt.nodes.new("ShaderNodeMath")
        k.operation = "MULTIPLY"
        k.inputs[1].default_value = 0.6
        nt.links.new(pw.outputs[0], k.inputs[0])
        em = nt.nodes.new("ShaderNodeEmission")
        em.inputs[0].default_value = hexc("#A8FFF0")  # cyan-white: added over the sapphire, bright blue turns violet in AgX
        nt.links.new(k.outputs[0], em.inputs[1])
        tr = nt.nodes.new("ShaderNodeBsdfTransparent")
        add = nt.nodes.new("ShaderNodeAddShader")
        nt.links.new(em.outputs[0], add.inputs[0])
        nt.links.new(tr.outputs[0], add.inputs[1])
        nt.links.new(add.outputs[0], out.inputs[0])
        bpy.ops.mesh.primitive_plane_add(size=160 * C.U, location=P(244, 30, -4.0), rotation=(math.pi / 2, 0, 0))
        bpy.context.object.data.materials.append(mm)
        studio.area("moon.back", P(244, 30, -30), P(244, 30, 0), 120.0, 30 * C.U, "#BFFFF4")
    pane = studio.glass("#DDEBFF", 0.3, "pane")
    C.slab(-12, -12, W + 12, H + 12, -1.2, 0.0, pane, name="pane")
    m, nt, p = C.principled("ice.frost")
    p.inputs["Base Color"].default_value = hexc("#B8D8F8")
    p.inputs["Roughness"].default_value = 0.5
    p.inputs["Subsurface Weight"].default_value = 0.7
    p.inputs["Subsurface Radius"].default_value = (0.02, 0.04, 0.07)
    p.inputs["Coat Weight"].default_value = 0.4
    p.inputs["Transmission Weight"].default_value = 0.35
    nz = C.node(nt, "ShaderNodeTexNoise", Scale=400.0, Detail=6.0)
    tc = C.node(nt, "ShaderNodeTexCoord")
    nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
    C.bump_from(nt, p, nz.outputs["Fac"], 0.6, 0.01)
    rng = np.random.default_rng(31)

    def frond(x, y, ang, length, width, depth, curl):
        pts = []
        a = ang
        for k in range(16):
            pts.append((x, y, 0.3))
            step = length / 15
            a += curl
            x += math.cos(a) * step
            y += math.sin(a) * step
        C.tube(pts, width, m, "frond", res=2)
        bpy.context.scene.collection.objects[-1].scale = (1.0, 0.35, 1.0)
        if depth == 0:
            return
        for k in range(2, 15):
            px, py, _ = pts[k]
            dirn = math.atan2(pts[k][1] - pts[k - 1][1], pts[k][0] - pts[k - 1][0])
            ln = length * 0.42 * (1 - k / 16) ** 0.7
            for side in (-1, 1):
                frond(px, py, dirn + side * math.radians(55) + rng.normal(0, 0.05), ln, width * 0.62, depth - 1, curl * 0.5)

    # The ferns: two great ones from the right edge, smaller ones from the corners and the top and bottom edges; the
    # name's column (x 66..178, y 18..84) keeps clear glass.
    frond(306, 112, math.radians(-150), 124, 0.65, 2, 0.035)
    frond(306, 20, math.radians(-200), 86, 0.55, 2, -0.03)
    frond(236, 120, math.radians(-100), 52, 0.5, 2, 0.05)
    frond(208, -6, math.radians(95), 40, 0.45, 2, -0.04)
    frond(-6, 118, math.radians(-40), 52, 0.5, 2, 0.03)
    frond(-6, -4, math.radians(30), 40, 0.42, 1, -0.03)
    frond(120, 118, math.radians(-75), 22, 0.4, 1, 0.06)
    frond(150, -6, math.radians(80), 16, 0.38, 1, -0.05)
    # The cool rim: a strip from the right, grazing across the pane (faint in the dark; the moonlight's own in "light",
    # where the app's glint runs through it across the ferns).
    studio.area("rim.cool", P(W + 90, 40, 14), P(230, 60, 0), 900 if lit else 250, 0.5, "#B8E6FF", size_y=5.0)
    C.rig(key=0.12, rim=0.5, fill=0.1)


LIVE_ARTS = {
    "card-art.neon-wave": (neon_wave, ["cyan", "vio", "mag"]),
    "card-art.neon-pulse": (neon_pulse, ["beat"]),
    "card-art.sunset": (sunset, ["a", "b", "c"]),
    "card-art.grid-runner": (grid_runner, ["grid", "trail"]),
    "card-art.neon-skyline": (neon_skyline, ["neon", "beacons"]),
    "card-art.neon-city": (neon_city, ["signs", "traffic"]),
    "card-art.static": (static, ["a", "b", "c"]),
    "card-art.frost": (frost, ["light"]),
}
