"""The Joulz arena kit: black metal, glass, jewels, light and electricity, with the signed cast standing in it.
x to the right of the TV, y into the picture, z up. A figure is 2 units tall and faces +x at yaw 0."""
import os, sys, json, math, random
from math import sin, cos, pi, radians as rad
from pathlib import Path
os.environ["OPENCV_IO_ENABLE_OPENEXR"] = "1"
import bpy, bmesh
import numpy as np
from mathutils import Vector as V, Matrix, Euler
from bpy_extras.object_utils import world_to_camera_view

FIG, OUT = Path(os.environ["FIG"]), Path(os.environ["OUT"])
DRAFT = os.environ.get("DRAFT")
FONT = os.environ.get("FONT")
# who sits where: seven signed characters, each in its own colour. The second in a suit stands on a diamond, the third on a triangle
SUIT = dict(captain="ffc21a", switch="ff3326", relay="19e07c", surge="2b86ff", luna="f4f8ff", veil="a855ff", bank="ff7416")
SEATS = [(n, w, SUIT[w]) for n, w in (("Sam", "captain"), ("Priya", "switch"), ("Jo", "relay"), ("Kit", "surge"), ("Nkechi", "luna"), ("Rowan", "veil"), ("Dev", "bank"), ("Hana", "luna"), ("Bilal", "switch"), ("Freya", "veil"), ("Lu", "relay"), ("Oskar", "captain"), ("Ali", "surge"), ("Tamsin", "bank"), ("Marcus", "switch"), ("Bart", "relay"))]
NAMES = [s[0] for s in SEATS]
WHO = {n: w for n, w, _ in SEATS}
COL = {n: c for n, _, c in SEATS}
RND = random.Random(7)
def lin(h): return tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4))

class Stage:
    def __init__(s, seed=7):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        s.sc = bpy.context.scene; s.mats = {}; s.figs = {}; s.tags = []; s.pts = {}; s.cast = []; s.lit = 1.; s.who = {}; s.keep = []; s.fog = None; s.sat = .90; RND.seed(seed)
        w = bpy.data.worlds.new("w"); s.sc.world = w; w.use_nodes = True; s.bg = w.node_tree.nodes["Background"]; s.world("05070d", 1)
    def world(s, col, k=1): s.bg.inputs[0].default_value = (*lin(col), 1); s.bg.inputs[1].default_value = k
    # ------------------------------------------------------------------ surfaces
    def sky(s, stops, k=1.):
        """A sky you can see: (height from -1 below to 1 above, colour)."""
        nt = s.sc.world.node_tree; tc = nt.nodes.new("ShaderNodeTexCoord"); sp = nt.nodes.new("ShaderNodeSeparateXYZ"); mr = nt.nodes.new("ShaderNodeMapRange"); mr.inputs[1].default_value = -1; r = nt.nodes.new("ShaderNodeValToRGB"); L = nt.links.new; L(tc.outputs["Generated"], sp.inputs[0]); L(sp.outputs[2], mr.inputs[0]); L(mr.outputs[0], r.inputs[0]); L(r.outputs[0], s.bg.inputs[0]); s.bg.inputs[1].default_value = k; e = r.color_ramp.elements
        while len(e) < len(stops): e.new(.5)
        for q, (h, c) in zip(e, sorted(stops)): q.position = (h + 1) / 2; q.color = (*lin(c), 1)
    def heavens(s, stops, k=1., tilt=0., sun=None, high=None, low=None, stars=0., aurora=None):
        """A sky worth looking at. stops: (sine of the height, colour). tilt: lean the whole world back, in degrees, so a camera that looks down still sees the horizon.
        sun: (bearing from straight ahead, height, colour, strength). high: broken cloud overhead (cover, lit, shade). low: banks along the horizon (top, lit, shade). aurora: (height, strength)."""
        nt = s.sc.world.node_tree; N = lambda t: nt.nodes.new("ShaderNode" + t); L = nt.links.new
        class Q:  # sums on sockets
            def __init__(q, o): q.o = o
            def op(q, n, *a, clamp=False):
                m = N("Math"); m.operation = n; m.use_clamp = clamp
                for i, v in enumerate((q, *a)): L(v.o, m.inputs[i]) if isinstance(v, Q) else setattr(m.inputs[i], "default_value", v)
                return Q(m.outputs[0])
            def __add__(q, b): return q.op("ADD", b)
            def __sub__(q, b): return q.op("SUBTRACT", b)
            def __mul__(q, b): return q.op("MULTIPLY", b)
            def __truediv__(q, b): return q.op("DIVIDE", b)
            def __pow__(q, b): return q.op("MAXIMUM", 0).op("POWER", b)
            def step(q, a, b): m = N("MapRange"); m.interpolation_type = "SMOOTHSTEP"; L(q.o, m.inputs[0]); m.inputs[1].default_value, m.inputs[2].default_value = a, b; return Q(m.outputs[0])
        def vec(*a): c = N("CombineXYZ"); [L(v.o, c.inputs[i]) if isinstance(v, Q) else setattr(c.inputs[i], "default_value", v) for i, v in enumerate(a)]; return c.outputs[0]
        def noise(v, sc, d=10, r=.58, dist=0.): n = N("TexNoise"); L(v, n.inputs["Vector"]); n.inputs["Scale"].default_value = sc; n.inputs["Detail"].default_value = d; n.inputs["Roughness"].default_value = r; n.inputs["Distortion"].default_value = dist; return Q(n.outputs[0])
        def rgb(c, m=1.): n = N("RGB"); n.outputs[0].default_value = (*(v * m for v in lin(c)), 1); return n.outputs[0]
        def mix(f, a, b, how="MIX"): m = N("MixRGB"); m.blend_type = how; L(f.o, m.inputs[0]) if isinstance(f, Q) else setattr(m.inputs[0], "default_value", f); L(a, m.inputs[1]); L(b, m.inputs[2]); return m.outputs[0]
        tc = N("TexCoord"); a = rad(tilt); dot = lambda v: (lambda m: (setattr(m, "operation", "DOT_PRODUCT"), L(tc.outputs["Generated"], m.inputs[0]), setattr(m.inputs[1], "default_value", v), Q(m.outputs["Value"]))[-1])(N("VectorMath"))
        X, F, U = dot((1, 0, 0)), dot((0, cos(a), -sin(a))), dot((0, sin(a), cos(a))); s.up = V((0, sin(a), cos(a))); r = N("ValToRGB"); L((U * .5 + .5).o, r.inputs[0]); e = r.color_ramp.elements
        while len(e) < len(stops): e.new(.5)
        for q, (h, c) in zip(e, sorted(stops)): q.position = (h + 1) / 2; q.color = (*lin(c), 1)
        C = r.outputs[0]; sx = sy = 0.; near = None
        if sun:
            b, h, c, g = sun; sx, sy = sin(rad(b)), sin(rad(h)); d = V((sx * cos(rad(h)), 0, 0)) + V((0, cos(a), -sin(a))) * cos(rad(b)) * cos(rad(h)) + s.up * sy; s.sunat = d; D = dot(tuple(d)); near = D ** 7
            C = mix(1., C, mix((D ** 70) * .55 + (D ** 90) * .8, rgb("000000"), rgb(c)), "ADD"); disc = D.step(cos(rad(1.5)), cos(rad(1.25))); C = mix(disc, C, rgb("fff0c0", g))
        if stars:
            v = N("TexVoronoi"); v.inputs["Scale"].default_value = 190; L(tc.outputs["Generated"], v.inputs["Vector"]); w = N("SeparateXYZ"); L(v.outputs["Color"], w.inputs[0]); C = mix(1., C, mix(Q(v.outputs["Distance"]).step(.16, .02) * (Q(w.outputs[0]) ** 9) * U.step(0, .12) * stars, rgb("000000"), rgb("dfe8ff", 4)), "ADD")
        if aurora:
            z0, g, tall = aurora
            for i, (c0, c1, f, h) in enumerate((("1effa0", "2a62ff", 1.4, 0.), ("28e8d0", "a040ff", 2.1, .07))):
                w = (noise(vec(X / F.op("MAXIMUM", .05), i * 7.3, 0), f, 3, .5) - .5) * 1.3 * tall + z0 + h * tall * 4; q = U - w; up = q / tall; ray = noise(vec(X / F.op("MAXIMUM", .05) * 16 + w * 40, U * .7, i * 3.), 1.6, 4, .6).step(.28, .74); m = q.step(-.012, .02) * (up * -1.9).op("EXPONENT") * (ray * .75 + .25) * g; C = mix(1., C, mix(m.op("MINIMUM", 1), rgb("000000"), mix(up.step(.1, 1.1), rgb(c0), rgb(c1))), "ADD")
        if high:
            cover, lit, shade = high; q = U.op("MAXIMUM", 0) + .07; P = lambda ox, oy: vec((X / q + ox) * .85, F / q * .5 + oy, 3.1); d0 = noise(P(0, 0), 1.05, 13, .60, .55); d1 = noise(P(.16 * (1 if sx >= 0 else -1), .05), 1.05, 13, .60, .55); m = d0.step(.62 - cover * .3, .80 - cover * .3) * U.step(.005, .06); li = ((d0 - d1) * 4.2 + .42).op("ADD", 0, clamp=True); li = (li + near * .5).op("MINIMUM", 1) if near else li; C = mix(m * .92, C, mix(li, rgb(shade), rgb(lit)))
        if low:
            top, lit, shade = low; A = X / F.op("MAXIMUM", .05)
            for i, (f, h, g) in enumerate(((3.2, top, .75), (5.2, top * .55, 1.))):  # far bank, then a nearer one
                P = lambda ox, oy: vec(A * f + ox + i * 11, (U + oy) * f * 2.3, i * 5.); n0 = noise(P(0, 0), 1., 13, .56, .25); n1 = noise(P(.10 * (1 if sx >= 0 else -1), .035), 1., 13, .56, .25); hill = noise(vec(A * f * .5 + i * 4, 0, 0), 1., 2, .5); d = n0 * .62 + hill * .62 - U.op("ABSOLUTE") / h * .42 - .44; m = d.step(0, .035) * U.step(-.03, .03); li = ((n0 - n1) * 4.6 + .34 + U / h * .22).op("ADD", 0, clamp=True); li = (li + near * .30).op("MINIMUM", 1) if near else li; C = mix(m * g, C, mix(li, rgb(shade), rgb(lit)))
        s.skycol = C; L(C, s.bg.inputs[0]); s.bg.inputs[1].default_value = k
    def stuff(s, key, a, b, scale=1., rough=.7, bump=.3, metal=0., coat=0., squash=(1, 1, 1), sharp=.18, dist=.05, kind="NOISE", fine=.5, lit=0.):
        """Stone, sand, wood, cloth, ice: two colours run together, with a surface you could feel."""
        if key in s.mats: return s.mats[key]
        m = bpy.data.materials.new(key); m.use_nodes = True; nt = m.node_tree; N = lambda t: nt.nodes.new("ShaderNode" + t); L = nt.links.new; q = nt.nodes["Principled BSDF"].inputs; g = N("NewGeometry"); mp = N("Mapping"); mp.inputs["Scale"].default_value = squash; L(g.outputs["Position"], mp.inputs[0])
        if kind == "VORONOI": n = N("TexVoronoi"); n.feature = "DISTANCE_TO_EDGE"; n.inputs["Scale"].default_value = scale; h = n.outputs[0]
        else: n = N("TexNoise"); n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = 9; n.inputs["Roughness"].default_value = .6; h = n.outputs[0]
        L(mp.outputs[0], n.inputs["Vector"]); r = N("ValToRGB"); L(h, r.inputs[0]); e = r.color_ramp.elements; c = .06 if kind == "VORONOI" else .5; e[0].position, e[1].position = max(0, c - sharp), c + sharp; e[0].color, e[1].color = (*lin(a), 1), (*lin(b), 1); L(r.outputs[0], q["Base Color"])
        f = N("TexNoise"); f.inputs["Scale"].default_value = scale * 14; f.inputs["Detail"].default_value = 4; L(mp.outputs[0], f.inputs["Vector"]); mx = N("Math"); mx.operation = "MULTIPLY_ADD"; L(f.outputs[0], mx.inputs[0]); mx.inputs[1].default_value = fine; L(h, mx.inputs[2]); bp = N("Bump"); bp.inputs["Strength"].default_value = bump; bp.inputs["Distance"].default_value = dist; L(mx.outputs[0], bp.inputs["Height"]); L(bp.outputs[0], q["Normal"])
        q["Roughness"].default_value = rough; q["Metallic"].default_value = metal; q["Coat Weight"].default_value = coat; q["Coat Roughness"].default_value = .08
        if lit: L(r.outputs[0], q["Emission Color"]); q["Emission Strength"].default_value = lit
        s.mats[key] = m; return m
    def mat(s, key, col="10141d", metal=.9, rough=.32, coat=0., lit=0., litcol=None, noise=.10, scale=6., bump=0., trans=0., ior=1.45, alpha=1.):
        if key in s.mats: return s.mats[key]
        m = bpy.data.materials.new(key); m.use_nodes = True; nt = m.node_tree; q = nt.nodes["Principled BSDF"].inputs
        q["Base Color"].default_value = (*lin(col), 1); q["Metallic"].default_value = metal; q["Roughness"].default_value = rough; q["Coat Weight"].default_value = coat; q["Coat Roughness"].default_value = .06
        q["Emission Color"].default_value = (*lin(litcol or col), 1); q["Emission Strength"].default_value = lit; q["Transmission Weight"].default_value = trans; q["IOR"].default_value = ior; q["Alpha"].default_value = alpha
        if noise and not trans:
            tc = nt.nodes.new("ShaderNodeNewGeometry"); n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = 6; n.inputs["Roughness"].default_value = .65; nt.links.new(tc.outputs["Position"], n.inputs["Vector"])
            r = nt.nodes.new("ShaderNodeMapRange"); r.inputs[1].default_value = .3; r.inputs[2].default_value = .7; r.inputs[3].default_value = max(.03, rough - noise); r.inputs[4].default_value = rough + noise; nt.links.new(n.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], q["Roughness"])
            if bump: b = nt.nodes.new("ShaderNodeBump"); b.inputs["Strength"].default_value = bump; b.inputs["Distance"].default_value = .02; nt.links.new(n.outputs[0], b.inputs["Height"]); nt.links.new(b.outputs[0], q["Normal"])
        s.mats[key] = m; return m
    def glow(s, col, k=8.):
        key = f"glow{col}{k}"
        if key in s.mats: return s.mats[key]
        m = bpy.data.materials.new(key); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); e = nt.nodes.new("ShaderNodeEmission"); o = nt.nodes.new("ShaderNodeOutputMaterial"); e.inputs[0].default_value = (*lin(col), 1); e.inputs[1].default_value = k; nt.links.new(e.outputs[0], o.inputs[0]); s.mats[key] = m; return m
    def beam(s, col, k=1., power=1.6, axis=2):
        """Light you can see in the air: brightest at the source, gone at the far end. Object space 0..1 along the axis."""
        key = f"beam{col}{k}{power}{axis}"
        if key in s.mats: return s.mats[key]
        m = bpy.data.materials.new(key); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N = lambda t: nt.nodes.new("ShaderNode" + t); L = nt.links.new
        tc = N("TexCoord"); sp = N("SeparateXYZ"); L(tc.outputs["Object"], sp.inputs[0]); p = N("Math"); p.operation = "POWER"; p.use_clamp = True; L(sp.outputs[axis], p.inputs[0]); p.inputs[1].default_value = power
        lw = N("LayerWeight"); lw.inputs[0].default_value = .35; inv = N("Math"); inv.operation = "SUBTRACT"; inv.inputs[0].default_value = 1; L(lw.outputs["Facing"], inv.inputs[1]); f2 = N("Math"); f2.operation = "POWER"; L(inv.outputs[0], f2.inputs[0]); f2.inputs[1].default_value = 1.5
        mu = N("Math"); mu.operation = "MULTIPLY"; L(p.outputs[0], mu.inputs[0]); L(f2.outputs[0], mu.inputs[1]); mk = N("Math"); mk.operation = "MULTIPLY"; L(mu.outputs[0], mk.inputs[0]); mk.inputs[1].default_value = k
        e = N("Emission"); e.inputs[0].default_value = (*lin(col), 1); L(mk.outputs[0], e.inputs[1]); t = N("BsdfTransparent"); a = N("AddShader"); L(e.outputs[0], a.inputs[0]); L(t.outputs[0], a.inputs[1]); o = N("OutputMaterial"); L(a.outputs[0], o.inputs[0]); s.mats[key] = m; return m
    def veil(s, col, k=.5, thin=.35):
        """A see-through sheet of light: shields, holograms, glass with a charge in it."""
        key = f"veil{col}{k}{thin}"
        if key in s.mats: return s.mats[key]
        m = bpy.data.materials.new(key); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N = lambda t: nt.nodes.new("ShaderNode" + t); L = nt.links.new
        lw = N("LayerWeight"); lw.inputs[0].default_value = thin; r = N("MapRange"); L(lw.outputs["Facing"], r.inputs[0]); r.inputs[3].default_value = k * .35; r.inputs[4].default_value = k * 3
        e = N("Emission"); e.inputs[0].default_value = (*lin(col), 1); L(r.outputs[0], e.inputs[1]); t = N("BsdfTransparent"); g = N("BsdfGlossy"); g.inputs["Roughness"].default_value = .08; mx = N("MixShader"); mx.inputs[0].default_value = .10; L(t.outputs[0], mx.inputs[1]); L(g.outputs[0], mx.inputs[2])
        a = N("AddShader"); L(e.outputs[0], a.inputs[0]); L(mx.outputs[0], a.inputs[1]); o = N("OutputMaterial"); L(a.outputs[0], o.inputs[0]); s.mats[key] = m; return m
    # the house set
    @property
    def black(s): return s.mat("black", "0b0e15", .85, .28, .5, noise=.06, scale=2.5)
    @property
    def gun(s): return s.mat("gun", "232a36", .95, .34, .2, noise=.07, scale=2.5)
    @property
    def steel(s): return s.mat("steel", "7d8794", 1, .30, 0, noise=.07, scale=2)
    @property
    def gold(s): return s.mat("gold", "f0a020", 1, .20, .4, noise=.08)
    @property
    def copper(s): return s.mat("copper", "b8562a", 1, .26, .2, noise=.10)
    @property
    def wet(s): return s.mat("wet", "0a0d16", .2, .10, 1, noise=.09, scale=.8, bump=.10)
    @property
    def glass(s): return s.mat("glass", "cfe6ff", 0, .02, 0, trans=1, noise=0)
    def jewel(s, col, lit=.6): return s.mat(f"jewel{col}{lit}", col, 0, .03, .6, lit=lit, trans=.75, ior=1.9, noise=0)
    # ------------------------------------------------------------------ shapes
    def obj(s, me, mat, at=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), bevel=0, smooth=False, seg=2):
        o = bpy.data.objects.new("o", me); s.sc.collection.objects.link(o); o.location = at; o.rotation_euler = rot; o.scale = scale
        if mat: o.data.materials.append(mat) if not len(o.data.materials) else None
        if smooth: me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
        if bevel: m = o.modifiers.new("b", "BEVEL"); m.width = bevel; m.segments = seg; m.limit_method = "ANGLE"
        return o
    def bm(s, fn):
        b = bmesh.new(); fn(b); me = bpy.data.meshes.new("m"); b.to_mesh(me); b.free(); return me
    def box(s, at, size, mat, rot=(0, 0, 0), bevel=.03):
        me = s.bm(lambda b: bmesh.ops.create_cube(b, size=1)); x, y, z = size
        for v in me.vertices: v.co = (v.co.x * x, v.co.y * y, v.co.z * z)
        return s.obj(me, mat, at, rot, bevel=min(bevel, min(size) * .3))
    def cyl(s, at, r, h, mat, r2=None, n=64, rot=(0, 0, 0), bevel=.03, smooth=True):
        me = s.bm(lambda b: bmesh.ops.create_cone(b, cap_ends=True, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=h)); o = s.obj(me, mat, at, rot, bevel=bevel, smooth=False)
        if smooth and n > 12:
            for p in me.polygons: p.use_smooth = len(p.vertices) == 4
        return o
    def ball(s, at, r, mat, n=3): return s.obj(s.bm(lambda b: bmesh.ops.create_icosphere(b, subdivisions=n, radius=r)), mat, at, smooth=n > 1)
    def poly(s, pts, h, mat, at=(0, 0, 0), rot=(0, 0, 0), bevel=.03):
        """A flat shape cut from plate: pts (x, y), h thick, its top at z = 0."""
        n = len(pts); vs = [(x, y, z) for z in (-h, 0) for x, y in pts]; fs = [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
        me = bpy.data.meshes.new("p"); me.from_pydata(vs, [], fs); me.update(); return s.obj(me, mat, at, rot, bevel=bevel)
    def ringseg(s, r0, r1, a0, a1, h, mat, at=(0, 0, 0), rot=(0, 0, 0), bevel=.03, n=None):
        n = n or max(2, int(abs(a1 - a0) / .06)); A = np.linspace(a0, a1, n + 1); return s.poly([(r1 * cos(a), r1 * sin(a)) for a in A] + [(r0 * cos(a), r0 * sin(a)) for a in A[::-1]], h, mat, at, rot, bevel)
    def tube(s, pts, r, mat, closed=False, radii=None):
        c = bpy.data.curves.new("c", "CURVE"); c.dimensions = "3D"; c.bevel_depth = r; c.bevel_resolution = 2; c.use_fill_caps = True; sp = c.splines.new("POLY"); sp.points.add(len(pts) - 1); sp.use_cyclic_u = closed
        for i, (p, q) in enumerate(zip(sp.points, pts)): p.co = (*q, 1); p.radius = radii[i] if radii else 1
        o = bpy.data.objects.new("t", c); s.sc.collection.objects.link(o); c.materials.append(mat); return o
    def ring(s, at, r, t, mat, n=72, a0=0, a1=2 * pi, tilt=None):
        full = bool(abs(a1 - a0) > 6.28); P = [V((r * cos(a), r * sin(a), 0)) for a in np.linspace(a0, a1, n, endpoint=not full)]
        if tilt: M = Euler(tilt).to_matrix(); P = [M @ p for p in P]
        return s.tube([tuple(V(at) + p) for p in P], t, mat, full)
    def gem(s, at, r, mat, h=1.25, n=8, rot=(0, 0, 0), flat=.55):
        """A cut stone: table, crown, girdle, point."""
        a = lambda k, o=0: [(k * cos(2 * pi * (i + o) / n), k * sin(2 * pi * (i + o) / n)) for i in range(n)]
        vs = [(x, y, r * .42) for x, y in a(r * flat)] + [(x, y, r * .22) for x, y in a(r * .86, .5)] + [(x, y, 0) for x, y in a(r)] + [(x, y, -r * .45 * h) for x, y in a(r * .60, .5)] + [(0, 0, -r * h)]
        fs = [tuple(range(n))]
        for k in range(3):
            for i in range(n):
                p, q = k * n, (k + 1) * n; j = (i + 1) % n
                if k % 2 == 0: fs += [(p + i, q + i, p + j), (p + j, q + i, q + j)]
                else: fs += [(p + i, q + i, q + j), (p + i, q + j, p + j)]
        fs += [(3 * n + i, 4 * n, 3 * n + (i + 1) % n) for i in range(n)]
        me = bpy.data.meshes.new("g"); me.from_pydata(vs, [], fs); me.update(); b = bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free(); return s.obj(me, mat, at, rot)
    def cone(s, a, b, r0, r1, mat, n=48):
        """A shaft of light from a to b (r0 at a, r1 at b), for beam()."""
        a, b = V(a), V(b); d = b - a; me = s.bm(lambda q: bmesh.ops.create_cone(q, cap_ends=False, segments=n, radius1=r1, radius2=r0, depth=1)); 
        for v in me.vertices: v.co.z += .5
        o = s.obj(me, mat, b, smooth=True); o.rotation_mode = "QUATERNION"; o.rotation_quaternion = (-d).to_track_quat("Z", "Y"); o.scale = (1, 1, d.length); o.visible_shadow = False; return o
    def bolt(s, a, b, col="9fd8ff", r=.035, k=40, jag=.10, forks=3, n=None, seed=None, core=True):
        """Lightning. A white core inside a coloured sheath, with forks."""
        R = random.Random(seed if seed is not None else RND.random()); a, b = V(a), V(b); L = (b - a).length; n = n or max(6, int(L * 3.2)); d = (b - a).normalized(); u = d.orthogonal().normalized(); w = d.cross(u); pts = []; ox = oy = 0
        for i in range(n + 1):
            t = i / n; e = min(1, 4 * t * (1 - t) * 1.6); ox = ox * .55 + R.gauss(0, 1) * jag * L * .30; oy = oy * .55 + R.gauss(0, 1) * jag * L * .30; pts.append(tuple(a.lerp(b, t) + (u * ox + w * oy) * e))
        if core: s.tube(pts, r * .55, s.glow("ffffff", k * 1.4))
        o = s.tube(pts, r, s.glow(col, k * (.5 if core else 1)))
        if core: o.data.materials[0] = s.veil(col, k * .28, .5); s.tube(pts, r * .8, s.veil(col, k * .4, .5))
        for _ in range(forks):
            i = R.randrange(1, n); p = V(pts[i]); q = p + (d * R.uniform(.12, .3) + u * R.uniform(-.25, .25) + w * R.uniform(-.25, .25)) * L; s.bolt(p, q, col, r * .5, k * .7, jag * 1.2, 0, seed=R.random(), core=core)
        return pts
    def text(s, t, at, size, mat, rot=(pi / 2, 0, 0), ext=.02):
        c = bpy.data.curves.new("t", "FONT"); c.body = t; c.size = size; c.extrude = ext; c.align_x = "CENTER"; c.align_y = "CENTER"
        if FONT: c.font = bpy.data.fonts.load(FONT, check_existing=True)
        o = bpy.data.objects.new("t", c); s.sc.collection.objects.link(o); o.location = at; o.rotation_euler = rot; c.materials.append(mat); return o
    def sparks(s, at, n, reach, col="ffd27a", k=30, up=.5, r=.009, seed=None):
        R = random.Random(seed or RND.random())
        for _ in range(n):
            d = V((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1) + up)).normalized(); a = V(at) + d * R.uniform(.1, .6) * reach; l = R.uniform(.05, .28) * reach; m = a + d * l * .5 - V((0, 0, l * .06)); s.tube([tuple(a), tuple(m), tuple(a + d * l - V((0, 0, l * .25)))], r * R.uniform(.5, 1.3), s.glow(col, k * .36))
    # ------------------------------------------------------------------ light
    def area(s, at, look, power, col="ffffff", w=2., h=None):
        d = bpy.data.lights.new("a", "AREA"); d.energy = power; d.color = lin(col); d.shape = "RECTANGLE"; d.size = w; d.size_y = h or w; o = bpy.data.objects.new("a", d); s.sc.collection.objects.link(o); o.location = at; o.rotation_euler = (V(look) - V(at)).to_track_quat("-Z", "Y").to_euler(); o.visible_camera = False; return o
    def point(s, at, power, col="ffffff", r=.2): d = bpy.data.lights.new("p", "POINT"); d.energy = power; d.color = lin(col); d.shadow_soft_size = r; o = bpy.data.objects.new("p", d); s.sc.collection.objects.link(o); o.location = at; o.visible_camera = False; return o
    def sun(s, d, k, col="ffffff", soft=1.5): l = bpy.data.lights.new("sun", "SUN"); l.color = lin(col); l.energy = k; l.angle = rad(soft); o = bpy.data.objects.new("sun", l); s.sc.collection.objects.link(o); o.rotation_euler = V(d).to_track_quat("-Z", "Y").to_euler(); return o
    def spot(s, at, look, power, col="ffffff", ang=40, blend=.5, r=.2):
        d = bpy.data.lights.new("s", "SPOT"); d.energy = power; d.color = lin(col); d.spot_size = rad(ang); d.spot_blend = blend; d.shadow_soft_size = r; o = bpy.data.objects.new("s", d); s.sc.collection.objects.link(o); o.location = at; o.rotation_euler = (V(look) - V(at)).to_track_quat("-Z", "Y").to_euler(); return o
    # ------------------------------------------------------------------ people
    def fig(s, who, pose, at, yaw=0, scale=1., tilt=(0, 0), z=0):
        """A signed figure. yaw in degrees: 0 faces right, -90 faces us."""
        key = f"{who}-{pose}"
        if key not in s.figs:
            with bpy.data.libraries.load(str(FIG / (key + ".blend"))) as (a, b): b.objects = [key]
            s.figs[key] = b.objects[0].data
        o = bpy.data.objects.new(key, s.figs[key]); s.sc.collection.objects.link(o); x, y, *q = at; o.location = (x, y, q[0] if q else z); o.scale = (scale,) * 3; o.rotation_mode = "XYZ"
        o.matrix_world = Matrix.Translation(o.location) @ Matrix.Rotation(rad(yaw), 4, "Z") @ Matrix.Rotation(rad(tilt[0]), 4, "Y") @ Matrix.Rotation(rad(tilt[1]), 4, "X") @ Matrix.Scale(scale, 4); s.cast.append(o); return o
    def footlights(s):
        """A key and two rims that fall on the players and nothing else, so the room can stay dark."""
        if not s.cast or not s.lit: return
        col = bpy.data.collections.new("cast"); s.sc.collection.children.link(col); [col.objects.link(o) for o in s.cast]
        c = sum((o.matrix_world.translation for o in s.cast), V()) / len(s.cast) + V((0, 0, 1)); R = max(4, max((o.matrix_world.translation - c).length for o in s.cast)); e = s.sc.camera.matrix_world.translation; f = (c - e); f.z = 0; f.normalize(); side = V((f.y, -f.x, 0))
        for d, k, cc in ((-f * 1.5 + side * -1.0 + V((0, 0, 1.3)), 34, "fff4e6"), (-f * 1.4 + side * 1.3 + V((0, 0, .5)), 13, "cfe0ff"), (f * 1.3 + side * 1.2 + V((0, 0, 1.2)), 50, "d6e8ff"), (f * 1.3 - side * 1.3 + V((0, 0, 1.0)), 40, "ffe2c0")):
            D = R * 1.5; o = s.area(tuple(c + d * D), tuple(c), k * D * D * s.lit, cc, R * .7, R * .7); o.light_linking.receiver_collection = col; o.visible_glossy = True
    def ngon(s, at, r0, r1, n, mat, z=.05, a=0.):
        """A flat frame: circle, diamond or triangle."""
        A = [a + 2 * pi * i / n for i in range(n)]; vs = [(r * cos(t), r * sin(t), h) for r, h in ((r0, 0), (r0, z), (r1, z), (r1, 0)) for t in A]; me = bpy.data.meshes.new("n"); me.from_pydata(vs, [], [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(3) for i in range(n)]); me.update(); return s.obj(me, mat, at)
    def pad(s, name, at, r=1., lives=None, k=2.3, a=None, fill=.035):
        """Where you stand: a dark plate, your colour on it, and your shape. Lives are lamps on the front edge."""
        i = NAMES.index(name); c = COL[name]; x, y, z = at; n, t, q = ((56, 0, 1) if i < 7 else (4, -pi / 2, 1.20) if i < 14 else (3, -pi / 2, 1.42)); t = t if a is None else a; r *= q; d = s.mat("padbase", "090c12", .3, .22, .6, noise=0)
        s.cyl((x, y, z + .02), r * 1.12, .04, d, n=n, rot=(0, 0, t), bevel=0, smooth=False); s.cyl((x, y, z + .045), r * .98, .02, s.mat("padfill" + c, "0b0e14", .2, .15, 1, lit=fill, litcol=c, noise=0), n=n, rot=(0, 0, t), bevel=0, smooth=False); s.ngon((x, y, z + .05), r * (.84 if n > 4 else .78 if n == 4 else .71), r, n, s.glow(c, k), .05, t)
        if lives:
            up, of = lives; e = V(s.eye) - V(at); b = math.atan2(e.y, e.x); w = .40
            for j in range(of): o = (j - (of - 1) / 2) * w; p = V((x, y, z)) + V((cos(b), sin(b), 0)) * (r / q * 1.28) + V((-sin(b), cos(b), 0)) * o; s.box((p.x, p.y, z + .07), (.17, w * .80, .14), s.glow(c, k * 1.3) if j < up else s.mat("dead", "14181f", .3, .5, noise=0), (0, 0, b), .03)
    def badge(s, name, at, r=.22, k=4., mat=None):
        """Your colour and shape on something upright, facing the room."""
        i = NAMES.index(name); n, a, q = ((40, 0, 1) if i < 7 else (4, pi / 4, 1.22) if i < 14 else (3, pi / 2, 1.36)); a = 0 if n == 4 else a
        return s.poly([(r * q * cos(a + 2 * pi * j / n), r * q * sin(a + 2 * pi * j / n)) for j in range(n)], .05, mat or s.glow(COL[name], k), at, (pi / 2, 0, 0), 0)
    eye = (0, -20, 12)
    def player(s, name, pose, at, yaw=-90, scale=1., tilt=(0, 0), ring=True, floor=0., top=2.25, tag=True, r=.80, k=2.3, lives=None):
        """Somebody in the room: their character, their colour and shape on the floor."""
        o = s.fig(WHO[name], pose, at, yaw, scale, tilt); s.who[o.name] = name; o.pass_index = 100 + NAMES.index(name)
        if ring: s.pad(name, (*at[:2], floor), r * scale, lives, k)
        if tag: s.tags.append((name, (at[0], at[1], (at[2] if len(at) > 2 else 0) + top * scale)))
        return o
    # ------------------------------------------------------------------ the room behind it all
    def greeble(s, x0, x1, y, z0, z1, n=60, depth=1., cols=("2fb8ff",), seed=1, k=6, mat=None, lit=.35):
        """A wall of machinery: plates, ribs and a few small lights."""
        R = random.Random(seed); s.box(((x0 + x1) / 2, y + depth, (z0 + z1) / 2), (x1 - x0, .3, z1 - z0), s.black)
        for _ in range(n):
            w, h, d = R.uniform(.3, 2.2), R.uniform(.3, 2.6), R.uniform(.1, depth); x, z = R.uniform(x0, x1), R.uniform(z0, z1); s.box((x, y + depth - d / 2, z), (w, d, h), mat or R.choice([s.black, s.gun, s.gun]), bevel=.04)
            if R.random() < lit: c = R.choice(cols); v = R.random() < .5; s.box((x, y + depth - d - .02, z), (.035 if v else w * .6, .03, h * .6 if v else .035), s.glow(c, k * R.uniform(.4, 1.2)), bevel=0)
    def hexes(s, R_, size, gap=.06):
        """Hexagon centres that fit in a circle of radius R_."""
        o = []; w = size * math.sqrt(3); m = int(R_ / size) + 2
        for q in range(-m, m + 1):
            for r in range(-m, m + 1):
                x, y = w * (q + r / 2), size * 1.5 * r
                if math.hypot(x, y) < R_: o.append((x, y))
        return o
    def hexpts(s, size): return [(size * sin(pi / 3 * i), size * cos(pi / 3 * i)) for i in range(6)]
    # ------------------------------------------------------------------ the picture
    def cam(s, at, look, lens=35, dof=None, fstop=2.8, roll=0):
        c = bpy.data.cameras.new("c"); o = bpy.data.objects.new("c", c); s.sc.collection.objects.link(o); o.location = at; q = (V(look) - V(at)).to_track_quat("-Z", "Y"); o.rotation_euler = (q.to_matrix() @ Matrix.Rotation(rad(roll), 3, "Z")).to_euler(); c.lens = lens; c.clip_end = 9000; s.sc.camera = o
        if dof is not None: c.dof.use_dof = True; c.dof.focus_distance = (V(dof) - V(at)).length; c.dof.aperture_fstop = fstop
        return o
    def mark(s, key, p): s.pts[key] = p
    def shoot(s, name, size=(1920, 1080), samples=22, exposure=1., bloom=.26, thresh=1.7, sat=None, vig=.22, film=False, check=True):
        if check and s.who and not film: s.frame(size)
        sc = s.sc; r = sc.render; f = .5 if DRAFT else 1; r.engine = "CYCLES"; r.resolution_x, r.resolution_y = int(size[0] * f), int(size[1] * f); r.resolution_percentage = 100; c = sc.cycles; c.samples = 20 if DRAFT else samples; c.use_adaptive_sampling = True; c.adaptive_threshold = .06 if DRAFT else .04; c.use_denoising = True; c.denoiser = "OPENIMAGEDENOISE"
        c.max_bounces = 7; c.diffuse_bounces = 2; c.glossy_bounces = 4; c.transmission_bounces = 6; c.transparent_max_bounces = 24; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 6; r.film_transparent = film; r.threads_mode = "FIXED"; r.threads = int(os.environ.get("THREADS", 4)); r.use_persistent_data = False
        r.image_settings.file_format = "OPEN_EXR"; r.image_settings.color_mode = "RGBA" if film else "RGB"; r.image_settings.color_depth = "16"; sc.view_settings.view_transform = "Raw"; p = str(OUT / (name + ".exr")); r.filepath = p; bpy.context.view_layer.update(); s.footlights()
        J = {k: [round(q.x * size[0], 1), round((1 - q.y) * size[1], 1), round(q.z, 2)] for k, q in [(k, world_to_camera_view(sc, sc.camera, V(v))) for k, v in [*s.tags, *s.pts.items()]]}; (OUT / (name + ".json")).write_text(json.dumps(J)); bpy.ops.render.render(write_still=True); D = s.flat(name, size, check and not film) if (s.fog or check) and not film else None; im = grade(p, str(OUT / (name + ".png")), exposure, bloom, thresh, sat or s.sat, vig, film, s.fog, D, 4.5 if s.sat > .95 else 2.2); os.remove(p)
        if D is not None and check and s.who: judge(name, im, D, s.alone)
    def frame(s, size, edge=.028):
        """Nobody off the screen: open the lens and move the picture until every player is inside a safe edge."""
        c = s.sc.camera; bpy.context.view_layer.update(); s.sc.render.resolution_x, s.sc.render.resolution_y = size; P = [s.sc.objects[k].matrix_world @ V(v) for k in s.who for v in s.sc.objects[k].bound_box] + [V(p) for p in s.keep]
        for _ in range(14):
            q = [world_to_camera_view(s.sc, c, p) for p in P]; x0, x1, y0, y1 = min(a.x for a in q), max(a.x for a in q), min(a.y for a in q), max(a.y for a in q); k = max((x1 - x0) / (1 - 2 * edge), (y1 - y0) / (1 - 2 * edge))
            if k > 1.001: c.data.lens /= k; bpy.context.view_layer.update(); continue
            dx = min(0, x0 - edge) or max(0, x1 - 1 + edge); dy = min(0, y0 - edge) or max(0, y1 - 1 + edge)
            if not dx and not dy: break
            c.data.shift_x += dx; c.data.shift_y += dy * size[1] / size[0]; bpy.context.view_layer.update()
        print("FRAME lens", round(c.data.lens, 1), "shift", round(c.data.shift_x, 3), round(c.data.shift_y, 3))
    def flat(s, name, size, alone):
        """The same picture as plain numbers: who is in each pixel, and how far away. Fog and the sofa check read it."""
        import cv2
        sc = s.sc; r = sc.render; c = sc.cycles; m = bpy.data.materials.new("flat"); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N = lambda t: nt.nodes.new("ShaderNode" + t); oi, cd, cx, e, o = N("ObjectInfo"), N("CameraData"), N("CombineXYZ"), N("Emission"), N("OutputMaterial"); L = nt.links.new; L(oi.outputs["Object Index"], cx.inputs[0]); L(cd.outputs["View Z Depth"], cx.inputs[1]); cx.inputs[2].default_value = 1; L(cx.outputs[0], e.inputs[0]); L(e.outputs[0], o.inputs[0])
        for q in sc.objects:
            if q.type in ("MESH", "CURVE", "FONT") and q.pass_index < 100 and any(x and x.name.startswith(("veil", "beam", "glass", "jewel", "rain")) for x in q.data.materials): q.hide_render = True
        s.bg.inputs[1].default_value = 0; bpy.context.view_layer.material_override = m; c.samples = 1; c.use_adaptive_sampling = c.use_denoising = False; r.filter_size = .01; c.pixel_filter_type = "BOX"; r.image_settings.color_mode = "RGB"; r.image_settings.color_depth = "32"
        def go(w):
            r.resolution_x, r.resolution_y = w, int(w * size[1] / size[0]); f = str(OUT / (name + "-flat.exr")); r.filepath = f; bpy.ops.render.render(write_still=True); g = bpy.data.images.load(f); a, b = g.size; g.colorspace_settings.name = "Non-Color"; q = np.empty(a * b * g.channels, np.float32); g.pixels.foreach_get(q); q = q.reshape(b, a, -1)[::-1, :, :3].copy(); bpy.data.images.remove(g); os.remove(f); return q
        out = go(int(size[0] * (.5 if DRAFT else 1))); s.alone = {}
        if alone and s.who:  # how much of each person there would be with nobody and nothing in front
            for q in sc.objects: q.hide_render = q.hide_render or (q.type not in ("CAMERA",) and q.name not in s.who)
            for k, v in s.who.items():
                for j in s.who: sc.objects[j].hide_render = j != k
                s.alone[v] = float((go(480)[..., 0] > 99.5).sum()) * 16
        return out

def grade(src, dst, exposure=1., bloom=.5, thresh=1.2, sat=1.0, vig=.22, film=False, fog=None, D=None, hold=2.2):
    """Bloom in linear light, a filmic curve that keeps colour in the bright parts, then a vignette."""
    import cv2
    g = bpy.data.images.load(src); w, h = g.size; g.colorspace_settings.name = "Non-Color"; im = np.empty(w * h * g.channels, np.float32); g.pixels.foreach_get(im); im = im.reshape(h, w, -1)[::-1]; bpy.data.images.remove(g); im = np.concatenate([im[..., 2::-1], im[..., 3:]], -1); a = im[..., 3:] if film else None; im = np.clip(np.nan_to_num(im[..., :3]), 0, 60) * exposure; h, w = im.shape[:2]
    if fog and D is not None:  # air between here and there: (colour, near, far, most)
        c, n0, n1, mx = fog; z = np.where(D[..., 2:3] > .5, D[..., 1:2], 0); q = np.where(D[..., 2:3] > .5, np.clip((z - n0) / (n1 - n0), 0, 1), 0) * mx; q = cv2.GaussianBlur(q.astype(np.float32), (0, 0), 1.2)[..., None]; im = im * (1 - q) + np.array(lin(c)[2::-1], np.float32) * q
    lum = im.max(-1, keepdims=True); hot = im * np.clip((lum - thresh) / (lum + 1e-4), 0, 1); hot = np.minimum(hot, 12); acc = np.zeros_like(im)
    for i, (k, g) in enumerate([(.0025, .50), (.007, .30), (.020, .16), (.055, .07)]):
        q = 2 ** min(i + 1, 3); sm = cv2.resize(hot, (w // q, h // q), interpolation=cv2.INTER_AREA); sm = cv2.GaussianBlur(sm, (0, 0), k * w / q); acc += g * cv2.resize(sm, (w, h), interpolation=cv2.INTER_CUBIC)
    x = im + acc * bloom * 1.6
    m = x.max(-1, keepdims=True); f = lambda v: v * (2.51 * v + .03) / (v * (2.43 * v + .59) + .14); t = f(np.maximum(m, 1e-5) * .72); ratio = x / np.maximum(m, 1e-5); white = np.clip((m - hold) / 16, 0, 1) ** .8; y = t * (ratio * (1 - white) + white); y = .65 * y + .35 * f(x * .72); g = y.mean(-1, keepdims=True); y = g + (y - g) * sat
    if vig and not film: yy, xx = np.mgrid[0:h, 0:w]; d = np.hypot((xx - w / 2) / (w / 2), (yy - h / 2) / (h / 2)); y *= (1 - vig * np.clip(d - .55, 0, 1) ** 1.6)[..., None]
    y = np.clip(y, 0, 1) ** (1 / 2.2)
    if a is not None: y = np.concatenate([y, np.clip(np.maximum(a, (acc.max(-1, keepdims=True) * bloom)), 0, 1)], -1)
    cv2.imwrite(dst, (y * 255 + .5).astype(np.uint8)); return (y[..., 2::-1] * 255 + .5).astype(np.uint8)

def judge(name, im, D, alone):
    """The sofa check. Each player: height on a 1920 screen, share you can see, and how far their colour is from what is behind them (CIE Lab; 20 is a clear step)."""
    import cv2
    k = 1920 / im.shape[1]; lab = cv2.cvtColor(im.astype(np.float32) / 255, cv2.COLOR_RGB2LAB); ids = np.rint(D[..., 0]).astype(int); body = ids > 99; J = {}
    for i, n in enumerate(NAMES):
        m = ids == 100 + i
        if n not in alone: continue
        px = m.sum() * k * k; ys = np.where(m.any(1))[0]
        if px < 60: J[n] = dict(h=0, seen=0, de=0); continue
        q = int(round(16 / k)); near = cv2.dilate(m.astype(np.uint8), np.ones((2 * q + 1,) * 2, np.uint8)) > 0; gap = cv2.dilate(m.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0; back = near & ~gap & ~body; a, b = np.median(lab[m], 0), (np.median(lab[back], 0) if back.sum() > 20 else np.zeros(3)); spread = np.linalg.norm(lab[m] - b, axis=1); J[n] = dict(h=int((ys[-1] - ys[0] + 1) * k), seen=round(min(1, px / max(1, alone[n])), 2), de=int(np.percentile(spread, 60)))
    (OUT / (name + "-sofa.json")).write_text(json.dumps(J)); print("SOFA", name, "smallest", min(v["h"] for v in J.values()), "least seen", min((v["seen"], k) for k, v in J.items()), "least contrast", min((v["de"], k) for k, v in J.items()))
