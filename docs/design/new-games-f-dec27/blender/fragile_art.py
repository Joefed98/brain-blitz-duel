"""Fragile's baked pictures, from the signed mockup's own scene (new-games-dec26 stage 2c, source/scenes/fragile.py) laid out
for the game's 390 by 700 world. Run: python fragile_art.py <hall|rail|ring64|ring54|ring48|ring44|box> <out.png>
1 unit = 10 px; y up; the world's middle (195, 350) is the origin."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from lib import *
def Q(x, y, z=0): return Vector(((x - 195) / 10, (350 - y) / 10, z))
def studio():
    """bright, cold daylight through ice, with one warm lamp low on the right so the glass has colour in its shadows"""
    world((.62, .80, .95), 1.0, (.55, .74, .92)); sun((.45, -.7, -.62), 2.6, (1, .97, .92), .12); area((-26, 26, 22), (0, 6, 0), 20, 5200, (.72, .9, 1)); area((26, -20, 18), (0, -10, 0), 16, 2600, (.62, .82, 1))
def frost(name, lo, hi, scale=.5, rough=.42, glow=0.0, at=(.42, .62), bump=.25):
    """frosted glass: two pale tones in cloudy patches, softly lit from behind"""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]; tc = nt.nodes.new("ShaderNodeTexCoord"); n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = 9; n.inputs["Roughness"].default_value = .68; nt.links.new(tc.outputs["Object"], n.inputs["Vector"])
    r = nt.nodes.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = at; r.color_ramp.elements[0].color = (*hexc(lo), 1); r.color_ramp.elements[1].color = (*hexc(hi), 1); nt.links.new(n.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs["Base Color"]); nt.links.new(r.outputs[0], b.inputs["Emission Color"])
    b.inputs["Emission Strength"].default_value = glow; b.inputs["Metallic"].default_value = 0; b.inputs["Roughness"].default_value = rough; b.inputs["Coat Weight"].default_value = .6; b.inputs["Coat Roughness"].default_value = .12
    n2 = nt.nodes.new("ShaderNodeTexNoise"); n2.inputs["Scale"].default_value = 6; n2.inputs["Detail"].default_value = 8; nt.links.new(tc.outputs["Object"], n2.inputs["Vector"]); bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = bump; nt.links.new(n2.outputs[0], bp.inputs["Height"]); nt.links.new(bp.outputs[0], b.inputs["Normal"]); return m
def flake(R, m, c, z=0, t=.16, turn=0.0):
    """a six-armed snowflake, R wide each way"""
    for k in range(6):
        a = k * math.pi / 3 + turn; u = Vector((math.cos(a), math.sin(a), 0)); w = Vector((-u.y, u.x, 0)); c0 = Vector((c[0], c[1], z)); cyl(c0, c0 + u * R, t, m, n=8)
        for f, l in ((.42, .30), (.68, .22)): [cyl(c0 + u * R * f, c0 + u * R * (f + l * .7) + w * (q * R * l * .8), t * .8, m, n=8) for q in (-1, 1)]
def frame(x0, y0, x1, y1, scale=2, samples=28, clear=True):
    """an orthographic picture of a part of the world (px)"""
    reset(samples, scale, clear, x1 - x0, y1 - y0); c = cam_ortho(max(x1 - x0, y1 - y0)); m = Q((x0 + x1) / 2, (y0 + y1) / 2); c.location = (m.x, m.y, 100); return c
def hall():
    r = random.Random(6); A = [frost("ice%d" % q, lo, hi, .16 + .05 * q, .4, .10) for q, (lo, hi) in enumerate((("#6ea9cd", "#d6edf9"), ("#86bbd8", "#eaf7fe"), ("#5f9cc6", "#c4e3f4")))]; wh = mat("wh", "#f6fbff", .1, .3, coat=.5, wear=.1); sv = mat("sv", "#c3d8e6", .9, .24, wear=.08); em = mat("hl", "#000000", 0, .4, "#c8f0ff", 3.2); ic = mat("icicle", "#cfeaf8", 0, .08, "#9fdcff", .18, coat=1)
    box((0, 0, -9.4), (80, 130, .4), mat("bk", "#dff3ff", 0, .6, "#d4f0ff", .9), 0)
    # the panes, some set further back, in white frames
    # tall panes under pointed tops, like a glasshouse
    for i in range(-3, 4):
        x = i * 8.4
        for j in range(-3, 4):
            y = j * 21 + (10.5 if i % 2 else 0) - 3; d = -7.6 - r.random() * .9; pts = [(x - 3.8, y - 10), (x + 3.8, y - 10), (x + 3.8, y + 7.4), (x + 1.9, y + 9.4), (x, y + 10.2), (x - 1.9, y + 9.4), (x - 3.8, y + 7.4)]; plate(pts, d - .6, d, A[(i * 2 + j) % 3], .3, seg=3)
            n = len(pts); [cyl((*pts[k], -6.9), (*pts[(k + 1) % n], -6.9), .26, wh, n=10) for k in range(n)]; cyl((x, y - 10, -7), (x, y + 10.2, -7), .1, sv, n=8)
            # hoar frost creeping in from two corners
            for a, b, t0 in ((x - 3.6, y - 9.8, 0), (x + 3.6, y - 9.8, math.pi / 2)):
                for q in range(7): t = t0 + (q + .5) / 7 * math.pi / 2; l = r.uniform(1.0, 3.1); e = (a + math.cos(t) * l, b + math.sin(t) * l); cyl((a, b, -6.95), (*e, -6.95), .07, wh, n=6, r2=.015); [cyl((a + (e[0] - a) * f, b + (e[1] - b) * f, -6.95), (a + (e[0] - a) * f + math.cos(t + v) * l * .22, b + (e[1] - b) * f + math.sin(t + v) * l * .22, -6.95), .045, wh, n=5, r2=.01) for f in (.45, .7) for v in (-.9, .9)]
    # round windows with a flake in each
    for q, y in ((-1, 13), (1, -1.5), (-1, -15.5), (1, 27)):
        c = Vector((q * 8.6, y, -6.3)); torus(3.5, .42, sv, c, n=72); lathe([(3.3, 0), (3.3, .18), (.05, .3)], frost("wn%d%d" % (q, y), "#5f9cc4", "#a9d4ec", .5, .3, .06), 64, None, c - Vector((0, 0, .1))); flake(2.7, wh, c, c.z + .4, .13, .26 * q)
    # arches of white iron hung with ice
    for q in range(5):
        y = -24 + q * 13; n = 44; pt = lambda k, R=14, h=5: (math.cos(math.pi * k / n) * R, y + math.sin(math.pi * k / n) * h, -5.9); [cyl(pt(k), pt(k + 1), .3, wh, n=10) for k in range(n)]
        for k in range(3, n - 2, 1):
            if r.random() < .55: a = pt(k); l = r.uniform(.5, 1.9); cyl(a, (a[0], a[1] - l, a[2]), .17, ic, n=8, r2=.015)
    for x in (-16.8, 16.8): cyl((x, -60, -5.4), (x, 60, -5.4), 1.0, frost("pil%d" % x, "#a9cfe4", "#f6fcff", .9, .2, .1), n=28); box((x, 0, -4.3), (.2, 110, .1), em, 0); [torus(1.15, .22, sv, (x, -54 + q * 9, -5.4), (math.pi / 2, 0, 0)) for q in range(13)]
def deck():
    """the spikes' tips are at y 652; the rack holds the next globe at (195, 660); the machine's front runs on below"""
    sn = frost("snow", "#dcebf5", "#ffffff", 1.6, .8, .06, bump=.5); dk = mat("dk", "#3f6f92", .5, .34, wear=.1); hot = mat("fl", "#000000", 0, .5, "#ff2448", 5); gd = mat("gd", "#d9952a", 1, .2, wear=.06); em = mat("hl", "#000000", 0, .4, "#a8e6ff", 3); wh = mat("wh", "#eaf3f9", .15, .3, coat=.5, wear=.1); pn = mat("pan", "#bcd8e8", .3, .3, coat=.4, wear=.1); sp = mat("spike", "#0b4a80", .2, .16, "#0e6cb4", .25, coat=.4); r = random.Random(9)
    y = Q(0, 652).y - 1.15; box((0, y - 1.9, 0), (60, 3.4, 5), dk, .3); box((0, y - .2, 2.2), (60, .5, 1.2), wh, .12); [box((x, y - .2, 2.9), (4.0, .2, .1), hot, 0) for x in (-26, -21.4, -16.6, -11.8, -7.2, 7.2, 11.8, 16.6, 21.4, 26)]
    for k in range(-15, 16):
        if abs(k * 1.9) > 4.6: cyl((k * 1.9, y, 1.4), (k * 1.9, y + 1.15, 1.4), .52, sp, n=6, r2=.02); [cyl((k * 1.9 + a, y - .1, 1.1), (k * 1.9 + a * 1.25, y + r.uniform(.35, .7), 1.1), .24, sp, n=6, r2=.02) for a in (-.62, .62)]
    [ball(r.uniform(.5, 1.0), sn, (r.uniform(-26, 26), y - 1.0 - r.random() * .5, 2.3), None, 3, (2.2, .5, .8)) for q in range(34)]
    plate([(-5.0, y - 3.6), (5.0, y - 3.6), (4.4, y + .1), (3.1, y + .6), (-3.1, y + .6), (-4.4, y + .1)], 1.6, 3.6, wh, .25); torus(2.9, .3, gd, (0, y - .1, 3.4), (1.25, 0, 0)); flake(1.15, em, (0, y - 1.9), 3.75, .09)
    for k in range(-4, 5): box((k * 7.2, y - 9.6, .2), (6.7, 11.4, 4.6), pn if k % 2 else wh, .4, seg=3); [box((k * 7.2, y - 6.2 - q * 1.5, 2.55), (4.6, .55, .3), dk, .12) for q in range(5)]
    box((0, y - 3.95, 2.0), (60, .22, 1.2), em, 0); box((0, y - 15.8, 1), (60, .8, 5), wh, .15); box((0, y - 20, 0), (60, 7, 4), dk, .3)
def rail():
    wh = mat("wh", "#f2f8fc", .15, .3, coat=.5, wear=.1); dk = mat("dk", "#35678c", .6, .3, wear=.1); ic = mat("icicle", "#cfeaf8", 0, .08, "#9fdcff", .18, coat=1); y = Q(0, 78).y; r = random.Random(3)
    for d, m, h in ((1.0, wh, .55), (-1.0, wh, .55), (0, dk, 1.3)): box((0, y + d * .8, -.8), (70, h, .8), m, .12)
    for q in range(-16, 17): ball(.17, wh, (q * 2.1, y, -.3), None, 2)
    for q in range(60): x = r.uniform(-25, 25); cyl((x, y - .95, -.4), (x, y - .95 - r.uniform(.25, .95), -.4), .13, ic, n=8, r2=.015)
def ring(w):
    """W is the ring's half width: a globe whose middle is inside it goes in"""
    gd = mat("gd", "#d08a18", 1, .2, wear=.06); dk = mat("dk", "#1f5277", .7, .28, wear=.1); em = mat("rg", "#000000", 0, .4, "#ffb52a", 7); c = Q(195, 78); W_ = w / 10
    g = grp(c, (1.22, 0, 0)); torus(W_ + .1, .46, gd, par=g, n=96, k=20); torus(W_ - .30, .13, em, (0, 0, .12), par=g, n=96); torus(W_ + .1, .1, em, (0, 0, .48), par=g, n=96)
    for q in range(12): t = q * math.pi / 6; box((math.cos(t) * (W_ + .6), math.sin(t) * (W_ + .6), 0), (.6, .5, .55), dk, .08, g, (0, 0, t))
    for a in (-1, 1): box((c.x + a * (W_ + .9), c.y, 0), (1.0, 2.8, 1.6), dk, .2); box((c.x + a * (W_ + .9), c.y, .85), (.3, 1.6, .1), em, .03)
def boxart():
    """the performance box: one great globe of frosted glass under a white cap hung with ice"""
    wh = mat("wh", "#f6fbff", .1, .3, coat=.5, wear=.1); sv = mat("sv", "#c3d8e6", .9, .22, wear=.08); gd = mat("gd", "#d9952a", 1, .2, wear=.06); em = mat("em", "#000000", 0, .4, "#ffc24a", 6); ic = mat("icicle", "#cfeaf8", 0, .08, "#9fdcff", .3, coat=1); sn = frost("snow", "#dcebf5", "#ffffff", 1.6, .8, .1, bump=.5); c = Vector((0, -2.6, 0)); r = random.Random(5)
    g = frost("glass", "#d3e9f5", "#f6fcff", .10, .42, .55, at=(.35, .65), bump=.05); nt = g.node_tree; bs = nt.nodes["Principled BSDF"]
    # deeper blue towards its edge, as thick glass is
    lw = nt.nodes.new("ShaderNodeLayerWeight"); lw.inputs["Blend"].default_value = .5; rp = nt.nodes.new("ShaderNodeValToRGB"); rp.color_ramp.elements[0].position, rp.color_ramp.elements[1].position = .52, .93; rp.color_ramp.elements[0].color = (1, 1, 1, 1); rp.color_ramp.elements[1].color = (*hexc("#2f7fb8"), 1); nt.links.new(lw.outputs["Facing"], rp.inputs[0]); mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs[0].default_value = 1; src = bs.inputs["Base Color"].links[0].from_socket; nt.links.new(src, mx.inputs[6]); nt.links.new(rp.outputs[0], mx.inputs[7]); nt.links.new(mx.outputs[2], bs.inputs["Base Color"]); nt.links.new(mx.outputs[2], bs.inputs["Emission Color"])
    ball(18.0, g, (0, c.y, -18), None, 6); torus(18.0, .46, mat("rim", "#eaf8ff", .2, .1, "#bfeaff", 1.1, coat=1), (0, c.y, -16), n=160); blue = mat("etch", "#3f8fc4", .2, .3, "#4aa6e0", .3)
    lathe([(5.4, 0), (5.7, 1.6), (4.6, 2.4), (4.6, 4.4), (5.2, 5.0), (5.2, 6.4), (3.0, 7.4)], wh, 64, None, (0, c.y + 16.2, -10), (-math.pi / 2, 0, 0)); torus(2.6, .62, gd, (0, c.y + 25.6, -10)); [torus(4.75, .16, em, (0, c.y + 16.2 + q, -10), (math.pi / 2, 0, 0)) for q in (3.0, 3.8)]
    # a snowflake pressed into the glass at each side, frost creeping up from the foot, snow on the shoulders
    for q in (-1, 1): flake(2.7, blue, (q * 13.0, c.y + 7.0), -2.0, .13, .2 * q); flake(1.5, blue, (q * 14.6, c.y - 5.8), -2.0, .09, .5)
    for k in range(58):
        t = -math.pi / 2 + (k / 57 - .5) * 2.5; l = r.uniform(1.2, 3.6) * (1 - abs(k / 57 - .5)); a = (math.cos(t) * 17.6, c.y + math.sin(t) * 17.6); b = (math.cos(t) * (17.6 - l), c.y + math.sin(t) * (17.6 - l)); cyl((*a, -2), (*b, -2), .1, wh, n=6, r2=.02); [cyl((a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, -2), (a[0] + (b[0] - a[0]) * f + math.cos(t + math.pi + v) * l * .28, a[1] + (b[1] - a[1]) * f + math.sin(t + math.pi + v) * l * .28, -2), .06, wh, n=5, r2=.015) for f in (.4, .68) for v in (-.9, .9)]
    # snow lying over its shoulders, in one soft bank
    for k in range(120): t = math.pi / 2 + (k / 119 - .5) * 1.25; e = 1 - abs(k / 119 - .5) * 2; ball(.35 + 1.05 * e ** .5 + .22 * math.sin(k * .9), sn, (math.cos(t) * 17.7, c.y + math.sin(t) * 17.7, -5), None, 3)
    for k in range(17):
        x = -5.4 + k * .675
        if abs(x) < 5.6: cyl((x, c.y + 16.3, -5.0), (x, c.y + 16.3 - r.uniform(.6, 2.3), -5.0), .2, ic, n=8, r2=.015)
what, out = sys.argv[-2:]
if what == "hall": frame(-55, -30, 445, 870, clear=False); studio(); hall(); deck()
elif what == "rail": frame(-55, 56, 445, 100); studio(); rail()
elif what.startswith("ring"): w = int(what[4:]); frame(195 - w - 24, 38, 195 + w + 24, 118, 3, 48); studio(); ring(w)
elif what == "box":
    frame(5, 56, 385, 566, 2, 40); world((.55, .74, .9), .55); area((-22, 26, 34), (0, 0, 0), 16, 5200, (1, .97, .92)); area((26, 8, 26), (0, 0, 0), 14, 2400, (.6, .82, 1)); bpy.context.scene.view_settings.exposure = .55; boxart()
render(out)
