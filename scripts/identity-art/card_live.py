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
from card_arts import P, hexc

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

BEAT = [(-8, 98), (180, 98), (188, 94), (194, 92), (200, 98), (214, 98), (219, 103), (228, 8), (239, 108), (246, 98),
        (258, 98), (265, 88), (274, 86), (281, 98), (308, 98)]
PEAK = (228.0, 56.0)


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
    m = studio.emissive(core, 0.6, glass_colour=core, name="beat.on", glow=1.8) if lit else studio.emissive(core, 0.1, glass_colour="#1A2C5A", name="beat.off")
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

SUN_DEG = (3.1, 0.0)  # degrees right and up of the camera's aim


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
    sun_dir = (math.sin(math.radians(SUN_DEG[0])), math.cos(math.radians(SUN_DEG[0])), math.sin(math.radians(0.6)))
    w = C.sky_world([(-2.0, "#E8743A"), (0.0, "#F08A44"), (0.3, "#D2504A"), (0.9, "#8A2258"), (1.7, "#3E1048"), (2.6, "#12061E")], strength=1.0)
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
    sun = C.graded_light("sun", "#FFA030", "#FF2A3A", 1.0)
    at = (d * tan(math.radians(SUN_DEG[0])), d + 30, hz + d * tan(math.radians(0.05)))
    C.disc(at, d * tan(math.radians(1.25)), sun)
    # Its road: the same sun, brighter, seen only in the water (the disc itself stays the colour above).
    glint = C.disc((at[0], at[1] + 1, at[2]), d * tan(math.radians(1.25)), studio.pure_light("#FFB050", 7.0, name="sun.glint"))
    glint.visible_camera = glint.visible_diffuse = glint.visible_shadow = glint.visible_transmission = False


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


LIVE_ARTS = {
    "card-art.neon-wave": (neon_wave, ["cyan", "vio", "mag"]),
    "card-art.neon-pulse": (neon_pulse, ["beat"]),
    "card-art.sunset": (sunset, ["a", "b", "c"]),
    "card-art.grid-runner": (grid_runner, ["grid", "trail"]),
}
