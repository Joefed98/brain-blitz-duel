"""
Captain Joulz on one rig (stage 12 A1, docs/stage12-game-identity/plan.md row A1).

One model, built from code, posed from joints. Every Captain picture rendered from stage 12 on comes from here: the
app's ready and win (re-matched to the approved renders, public/identity/captain/), the run cycle Roofbound's runner
takes (N3), the dance and the victory the celebrations play, the seven celebration scenes and the Neon Captain special
edition. It replaces the two Captains drawn before it (the relief extruded from the SVG in trophy_build.py, and the
slimmer 3D figure in docs/design/cosmetics-redraws/blender/captain/captain.py) with one figure, so the Captain is the
same man on every screen.

The model is the approved art (docs/art/svg/captain-joulz-{ready,win,run}.svg, docs/art/source/hero2.py) made solid,
at the art's own proportions, so a straight-on orthographic render in the art's box covers the approved drawing:

- every limb is the art's three strokes as three layers: navy satin in front (11 wide), the gold piping behind it
  (15), a black-nickel welt behind that (18); straight on it reads exactly as the drawing, turned it reads as a satin
  sleeve with gold piping down its seams;
- the helmet is black-navy lacquer, its V-notched visor lit cyan glass projected onto the shell, a gold chin guard,
  three faint cyan crown lines; a polished gold chest bolt, a gold belt with a navy buckle, gold gauntlets, navy
  fists with gold edges, gold shins and boots, a bronze knee band; a brushed-gold cape with the art's pointed hem.

Poses (art units: x 0..160, y down, soles at 189). `POSES` holds ready, win and run from
docs/art/source/captain-poses.json (the same joints hero.renderer.ts reads); `pose_run(phase)`, `pose_dance(t)` and
`pose_victory(t)` are hero.renderer.ts's heroRunPose, heroDancePose and heroVictoryPose, line for line, so the
rendered cycle is the cycle the canvas draws. A pose also carries its cape (the art's polygon) and its head.

    import captain_rig
    captain_rig.build(captain_rig.pose("win"), unit=0.01)       # soles at the origin, 1 art unit = 0.01
"""
import json
import math
import re
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector

import studio

ROOT = Path(__file__).resolve().parent.parent.parent
JOINTS = json.loads((ROOT / "docs/art/source/captain-poses.json").read_text())
SOLE_Y = 189.0
CELEBRATION_UNITS = 170.0  # hero.renderer.ts
BOX = (-10.0, -40.0, 180.0, 240.0)  # the approved art's box (captain-joulz-*.svg viewBox)

# ------------------------------------------------------------------------------------------------- poses


def _svg_pose_extras(name):
    """The cape polygon and the helmet's centre from the approved SVG."""
    s = (ROOT / f"docs/art/svg/captain-joulz-{name}.svg").read_text().split("</defs>", 1)[1]
    pts = [float(v) for v in re.split(r"[\s,]+", re.search(r"<polygon\s+points='([^']+)'", s).group(1).strip())]
    cape = [(pts[i], pts[i + 1]) for i in range(0, len(pts), 2)]
    visor = re.search(r"d='M([\d.]+) 41 L([\d.]+) 41", s)
    hx = (float(visor.group(1)) + float(visor.group(2))) / 2
    return cape, hx


def _base(name):
    j = JOINTS[name]
    cape, hx = _svg_pose_extras(name)
    p = {k: ([list(v) for v in j[k]] if k in ("sh", "el", "ha", "hp", "kn", "ft") else (list(j[k]) if isinstance(j[k], list) else j[k])) for k in j}
    p["cape"] = [list(c) for c in cape]
    p["head"] = [hx, 46.0]
    p["lean"] = float(j.get("lean", 0))
    p["depth"] = {"arm": [0.0, 0.0], "leg": [0.0, 0.0]}
    p["toe"] = [-1, 1]  # each boot's toe: -1 points to the picture's left, 1 to the right
    p["plant"] = [True, True]
    return p


def _copy(p):
    return json.loads(json.dumps(p))


POSES = {n: _base(n) for n in ("ready", "win", "run")}


def pose(name):
    return _copy(POSES[name])


def _lerp(a, b, t, dx=0.0, dy=0.0):
    return [a[0] + (b[0] - a[0]) * t + dx, a[1] + (b[1] - a[1]) * t + dy]


def _lerp_cape(a, b, t):
    return [[x0 + (x1 - x0) * t, y0 + (y1 - y0) * t] for (x0, y0), (x1, y1) in zip(a, b)]


def pose_run(phase):
    """heroRunPose: the run pose, its legs and arms trading places over each stride (phase counts strides)."""
    R = POSES["run"]
    p = _copy(R)
    s = math.sin(phase * math.pi * 2)
    u = (1 + s) / 2
    drop = (1 - abs(s)) * 14
    p["neck"] = [R["neck"][0], R["neck"][1] + drop]
    for k in (0, 1):
        p["sh"][k] = [R["sh"][k][0], R["sh"][k][1] + drop]
        p["hp"][k] = [R["hp"][k][0], R["hp"][k][1] + drop]
    for key in ("kn", "ft", "el", "ha"):
        a, b = R[key][0], R[key][1]
        p[key][0] = _lerp(a, b, u, 0, drop)
        p[key][1] = _lerp(b, a, u, 0, drop)
    p["head"] = [R["head"][0], R["head"][1] + drop]
    lead = 1 if p["ft"][1][0] >= p["ft"][0][0] else 0
    # The leg whose foot is ahead in front of the body, its toe forward (to the right); the other's toe back.
    p["depth"]["leg"] = [-7.0 if lead == 0 else 7.0, -7.0 if lead == 1 else 7.0]
    p["toe"] = [1 if lead == 0 else -1, 1 if lead == 1 else -1]
    p["depth"]["arm"] = [8.0, -6.0]  # the near arm (slot 1) in front, as the art draws it
    cape = [[x, y + drop] for x, y in R["cape"]]
    for i in range(2, len(cape)):
        cape[i][1] += math.sin(phase * math.pi * 4 + i) * 1.5
    p["cape"] = cape
    plant = abs(s) < 1e-9
    p["plant"] = [plant, plant]
    return p


def pose_dance(t):
    """heroDancePose: the ready pose swaying and bouncing on the beat, the arms pumping in turn (t in ms)."""
    A, B = POSES["ready"], POSES["win"]
    p = _copy(A)
    s = math.sin((t / 300.0) * math.pi)
    a = (1 + s) / 2
    b = 1 - a
    U = CELEBRATION_UNITS
    sway = s * 0.05 * U
    bounce = abs(s) * 0.04 * U
    lift0 = max(0.0, s) * 0.06 * U
    lift1 = max(0.0, -s) * 0.06 * U
    p["neck"] = [A["neck"][0] + sway * 1.3, A["neck"][1] + bounce]
    p["sh"][0] = _lerp(A["sh"][0], B["sh"][0], a, sway * 1.3, bounce)
    p["sh"][1] = _lerp(A["sh"][1], B["sh"][1], b, sway * 1.3, bounce)
    p["el"][0] = _lerp(A["el"][0], B["el"][0], a, sway * 1.3, bounce)
    p["el"][1] = _lerp(A["el"][1], B["el"][1], b, sway * 1.3, bounce)
    p["ha"][0] = _lerp(A["ha"][0], B["ha"][0], a, sway * 1.3, bounce)
    p["ha"][1] = _lerp(A["ha"][1], B["ha"][1], b, sway * 1.3, bounce)
    p["hp"][0] = _lerp(A["hp"][0], A["hp"][0], 0, sway, bounce)
    p["hp"][1] = _lerp(A["hp"][1], A["hp"][1], 0, sway, bounce)
    p["kn"][0] = _lerp(A["kn"][0], A["kn"][0], 0, sway / 2, bounce / 2 - lift0 / 2)
    p["kn"][1] = _lerp(A["kn"][1], A["kn"][1], 0, sway / 2, bounce / 2 - lift1 / 2)
    p["ft"][0] = _lerp(A["ft"][0], A["ft"][0], 0, 0, -lift0)
    p["ft"][1] = _lerp(A["ft"][1], A["ft"][1], 0, 0, -lift1)
    p["head"] = [A["neck"][0] + sway * 1.6, A["neck"][1] - 17 + bounce]
    p["lean"] = s * 4
    cape = _lerp_cape(A["cape"], B["cape"], 0.3 + 0.25 * abs(s))
    p["cape"] = [[x + sway * 1.3, y + bounce] for x, y in cape]
    p["plant"] = [lift0 == 0, lift1 == 0]
    return p


def pose_victory(t):
    """heroVictoryPose: the win pose, the body bobbing over planted feet, the cape billowing (t in ms)."""
    W = POSES["win"]
    p = _copy(W)
    bob = math.sin((t / 1200.0) * math.pi * 2) * 0.022 * CELEBRATION_UNITS
    p["neck"][1] -= bob
    for key in ("sh", "el", "ha", "hp"):
        for k in (0, 1):
            p[key][k][1] -= bob
    for k in (0, 1):
        p["kn"][k][1] -= bob / 2
    p["head"][1] -= bob
    billow = 0.14 * (0.5 + 0.5 * math.sin((t / 1200.0) * math.pi * 4))
    cape = _lerp_cape(W["cape"], POSES["ready"]["cape"], billow)
    p["cape"] = [[x, y - bob] for x, y in cape]
    return p


RUN_FRAMES = 8
DANCE_FRAMES = 4


def named_pose(name):
    """ready, win, run (the art's run pose), run-<k> (frame k of RUN_FRAMES), dance-<k>, victory."""
    if name in POSES:
        return pose(name)
    if name.startswith("run-"):
        return pose_run(int(name[4:]) / RUN_FRAMES)
    if name.startswith("dance-"):
        return pose_dance(int(name[6:]) * 300.0 / 2)  # four frames a beat pair: rest, one arm up, rest, the other
    if name == "victory":
        return pose_victory(300.0)  # the top of the bob, the cape at its fullest
    raise KeyError(name)


# ------------------------------------------------------------------------------------------------- the skin

MATERIALS = {
    "suit": lambda: studio.suit("cap.suit"),
    "piping": lambda: studio.gold("polished"),
    "welt": lambda: studio.metal("black-nickel", "polished"),
    "gold": lambda: studio.gold("polished"),
    "cape": lambda: studio.gold("brushed"),
    # The chest bolt: polished gold with a warm light in it, and a soft glow (glow only on the visor, the bolt and a
    # lightning strike).
    "bolt": lambda: studio.emissive("#FFB02E", 0.5, None, "cap.bolt", glow=1.4, base="gold-rich"),
    "bronze": lambda: studio.metal("bronze", "matte"),
    "helmet": lambda: studio.suit("cap.helmet"),
    # A bright cyan face lit from inside with a soft glow (not the pale, chalky glass before).
    "visor": lambda: studio.emissive("#00C8FF", 0.75, "#007FB0", "cap.visor", glow=1.1, coat=0.35),
    "crown": lambda: studio.emissive(studio.CYAN, 0.22, "#0B3040", "cap.crown"),
}


def neon_skin():
    """The Neon Captain Joulz special edition: the helmet in black lacquer with a polished gold tube for its rim
    (gold to match the brand, Joe 4 Dec 2026; the magenta neon is gone) and the cyan visor."""
    return {
        **MATERIALS,
        "helmet": lambda: studio.lacquer("cap.neon.helmet"),
        "neon": lambda: studio.gold("polished"),
    }


# ------------------------------------------------------------------------------------------------- the builder


class Captain:
    def __init__(self, p, unit, materials):
        self.p = p
        self.u = unit
        self.mats = {k: f() for k, f in materials.items()}
        self.parts = []

    # Art (x, y) and a depth (towards the camera negative) → Blender, soles at z 0, the art's x 80 at x 0.
    def v(self, xy, depth=0.0):
        return Vector(((xy[0] - 80.0) * self.u, depth * self.u, (SOLE_Y - xy[1]) * self.u))

    def keep(self, o, mat):
        if o.data is not None and hasattr(o.data, "materials"):
            o.data.materials.clear()
            o.data.materials.append(self.mats[mat])
        self.parts.append(o)
        return o

    def _mesh(self, name, bm, smooth=True):
        me = bpy.data.meshes.new(name)
        bm.to_mesh(me)
        bm.free()
        if smooth:
            for f in me.polygons:
                f.use_smooth = True
        o = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(o)
        return o

    # --------------------------------------------------------------------------------------- primitives
    def capsule(self, a, b, r0, r1, mat, segs=28, name="capsule", flat=1.0):
        """A tapered capsule from a to b (Blender points), radii r0 and r1 (Blender units); `flat` squashes its
        section towards the camera (a ribbon whose face looks forward, so a metal edge catches the key)."""
        a, b = Vector(a), Vector(b)
        axis = b - a
        L = max(axis.length, 1e-6)
        bm = bmesh.new()
        rings = 10
        prof = [(-r0 * math.cos(math.pi / 2 * i / rings), r0 * math.sin(math.pi / 2 * i / rings)) for i in range(rings + 1)]
        prof += [(L + r1 * math.sin(math.pi / 2 * i / rings), r1 * math.cos(math.pi / 2 * i / rings)) for i in range(rings + 1)]
        rows = []
        for z, rad in prof:
            rows.append([bm.verts.new((max(rad, 1e-6) * math.cos(2 * math.pi * j / segs), max(rad, 1e-6) * flat * math.sin(2 * math.pi * j / segs), z)) for j in range(segs)])
        for i in range(len(rows) - 1):
            for j in range(segs):
                bm.faces.new((rows[i][j], rows[i][(j + 1) % segs], rows[i + 1][(j + 1) % segs], rows[i + 1][j]))
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
        o = self._mesh(name, bm)
        ax = axis.normalized()
        dep = Vector((0, 1, 0)) - ax * ax.y
        dep = dep.normalized() if dep.length > 1e-6 else Vector((1, 0, 0)).cross(ax).normalized()
        side = dep.cross(ax)
        basis = Matrix((side, dep, ax)).transposed().to_4x4()
        o.matrix_world = Matrix.Translation(a) @ basis
        return self.keep(o, mat)

    def tube(self, pts, radius, mat, name="tube", closed=False):
        cu = bpy.data.curves.new(name, "CURVE")
        cu.dimensions = "3D"
        cu.bevel_depth = radius
        cu.bevel_resolution = 4
        cu.use_fill_caps = True
        sp = cu.splines.new("POLY")
        sp.points.add(len(pts) - 1)
        for i, q in enumerate(pts):
            sp.points[i].co = (*q, 1)
        sp.use_cyclic_u = closed
        o = bpy.data.objects.new(name, cu)
        bpy.context.scene.collection.objects.link(o)
        return self.keep(o, mat)

    def ellipsoid(self, c, r, mat, rot=None, name="ellipsoid"):
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=24, radius=1.0)
        o = self._mesh(name, bm)
        o.location = c
        o.scale = r
        if rot is not None:
            o.rotation_euler = rot
        return self.keep(o, mat)

    def slab(self, poly, depth_front, thickness, mat, bevel=0.0, name="slab"):
        """A flat shape (art points) facing the camera, its front at depth_front (art units), `thickness` deep."""
        bm = bmesh.new()
        vs = [bm.verts.new(self.v(q, depth_front)) for q in poly]
        f = bm.faces.new(vs)
        ext = bmesh.ops.extrude_face_region(bm, geom=[f])
        for e in ext["geom"]:
            if isinstance(e, bmesh.types.BMVert):
                e.co.y += thickness * self.u
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if bevel:
            bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel * self.u, segments=3, affect="EDGES", clamp_overlap=True)
        return self.keep(self._mesh(name, bm, smooth=False), mat)

    def limb(self, a, b, da, db, widths=(11, 15, 18), radii_end=None):
        """The art's three strokes as three layers: navy in front, gold piping behind, the black welt behind that."""
        rn, rg, rw = (w / 2 for w in widths)
        re_ = radii_end or (rn, rg, rw)
        for r0, r1, back, mat, flat in ((rn, re_[0], 0.0, "suit", 1.0), (rg, re_[1], 3.0, "piping", 0.45), (rw, re_[2], 5.0, "welt", 0.4)):
            self.capsule(self.v(a, da + back), self.v(b, db + back), r0 * self.u, r1 * self.u, mat, flat=flat)

    # --------------------------------------------------------------------------------------- the figure
    def build(self):
        p = self.p
        self.cape(p["cape"])
        self.torso()
        for k in (0, 1):
            self.arm(k)
            self.leg(k)
        self.helmet()
        return self.parts

    def axis(self):
        """The torso's frame in art units: hip, the up and side unit vectors, its length."""
        hip, neck = Vector(self.p["hip"]), Vector(self.p["neck"])
        up = neck - hip
        L = up.length
        up = up / L
        side = Vector((-up.y, up.x)) * -1  # art x to the right when upright
        return hip, up, side, L

    def tp(self, u, v):
        """Torso-local (u across, v up from the hip, ready's 50-unit torso) → art (x, y)."""
        hip, up, side, L = self.axis()
        q = hip + side * u + up * (v * L / 50.0)
        return (q.x, q.y)

    # The torso's sections: (v up from the hip, half-width, half-depth) — the art's trapezoid 59..101 at y 71,
    # 69..91 at y 116, made a chest: squarer than an ellipse (superellipse 2.6).
    SECTIONS = [(-6, 10.0, 8.0), (-2, 11.0, 8.6), (2, 11.2, 8.8), (10, 12.6, 9.0), (22, 15.6, 10.2), (34, 19.0, 11.4), (42, 20.6, 11.6), (45, 20.6, 11.0), (48, 18.6, 9.8), (50.5, 12.0, 7.0), (52, 6.0, 5.0)]
    EXP = 2.6

    def _section(self, v):
        S = self.SECTIONS
        if v <= S[0][0]:
            return S[0][1], S[0][2]
        for (v0, w0, d0), (v1, w1, d1) in zip(S, S[1:]):
            if v <= v1:
                t = (v - v0) / (v1 - v0)
                return w0 + (w1 - w0) * t, d0 + (d1 - d0) * t
        return S[-1][1], S[-1][2]

    def front(self, u, v, lift=0.4):
        """The torso's front surface at (u, v): its art (x, y) and depth (negative, towards the camera)."""
        hw, hd = self._section(v)
        c = min(1.0, abs(u) / hw)
        # The superellipse |x/hw|^p + |y/hd|^p = 1 → the front depth at this x.
        y = hd * (max(0.0, 1 - c ** self.EXP)) ** (1 / self.EXP)
        return self.tp(u, v), -(y + lift)

    def torso(self):
        n = 40
        bm = bmesh.new()
        rows = []
        for v, hw, hd in self.SECTIONS:
            ring = []
            for j in range(n):
                a = 2 * math.pi * j / n
                c, s = math.cos(a), math.sin(a)
                ex = 2 / self.EXP
                x = hw * math.copysign(abs(c) ** ex, c)
                d = hd * math.copysign(abs(s) ** ex, s)
                ring.append(bm.verts.new(self.v(self.tp(x, v), d)))
            rows.append(ring)
        for i in range(len(rows) - 1):
            for j in range(n):
                bm.faces.new((rows[i][j], rows[i][(j + 1) % n], rows[i + 1][(j + 1) % n], rows[i + 1][j]))
        bm.faces.new(list(reversed(rows[0])))
        bm.faces.new(rows[-1])
        o = self._mesh("torso", bm)
        sub = o.modifiers.new("s", "SUBSURF")
        sub.levels = sub.render_levels = 2
        self.keep(o, "suit")
        # The neck.
        hip, up, side, L = self.axis()
        nk = Vector(self.p["neck"])
        self.capsule(self.v(tuple(nk + up * 2)), self.v(tuple(nk - up * 8)), 5.5 * self.u, 6.0 * self.u, "suit")
        # Gold piping: the neckline and the V to the belt, laid on the chest.
        self.on_front([(-14 + 28 * t, 38 - 7 * (1 - (2 * t - 1) ** 2)) for t in (i / 24 for i in range(25))], 0.8, "piping")
        for sgn in (-1, 1):
            self.on_front([(sgn * (16 - 11 * t), 32 - 22 * t) for t in (i / 12 for i in range(13))], 0.45, "piping")
        # The belt: a gold band round the waist; the navy buckle edged in gold on its front.
        bm = bmesh.new()
        rows = []
        for vv in (-1.0, 0.0, 6.0, 7.0):
            hw, hd = self._section(vv)
            grow = 1.0 if vv in (0.0, 6.0) else 0.4
            ring = []
            for j in range(n):
                a = 2 * math.pi * j / n
                c, s = math.cos(a), math.sin(a)
                ex = 2 / self.EXP
                x = (hw + grow) * math.copysign(abs(c) ** ex, c)
                d = (hd + grow) * math.copysign(abs(s) ** ex, s)
                ring.append(bm.verts.new(self.v(self.tp(x, vv), d)))
            rows.append(ring)
        for i in range(len(rows) - 1):
            for j in range(n):
                bm.faces.new((rows[i][j], rows[i][(j + 1) % n], rows[i + 1][(j + 1) % n], rows[i + 1][j]))
        o = self._mesh("belt", bm)
        sub = o.modifiers.new("s", "SUBSURF")
        sub.levels = sub.render_levels = 1
        self.keep(o, "gold")
        _, bd = self.front(0, 3)
        quad = [self.tp(-5, -3), self.tp(5, -3), self.tp(5, 9), self.tp(-5, 9)]
        self.slab(quad, bd - 1.6, 3.0, "suit", bevel=0.8, name="buckle")
        self.tube([self.v(q, bd - 1.7) for q in quad], 0.9 * self.u, "piping", closed=True)
        # The chest bolt (the approved bolt, half size, its black edge behind it).
        bolt = [(66, 34), (44, 74), (58, 74), (52, 104), (78, 60), (63, 60)]
        cx, cy = 61.0, 69.0
        _, depth = self.front(0, 26)
        pts = [self.tp((x - cx) * 0.5, 26 - (y - cy) * 0.5) for x, y in bolt]
        self.slab(pts, depth - 2.4, 2.6, "bolt", bevel=0.5, name="chestbolt")
        self.tube([self.v(q, depth - 1.4) for q in pts], 1.1 * self.u, "welt", closed=True)

    def on_front(self, uvs, radius, mat):
        pts = []
        for u, v in uvs:
            xy, d = self.front(u, v, 0.3)
            pts.append(self.v(xy, d))
        self.tube(pts, radius * self.u, mat)

    def arm(self, k):
        p = self.p
        sh, el, ha = p["sh"][k], p["el"][k], p["ha"][k]
        d = p["depth"]["arm"][k]
        self.limb(sh, el, d, d)
        self.limb(el, ha, d, d)
        # The gauntlet: a gold cuff round the forearm near the wrist, a bronze line round it.
        a, b = Vector(el), Vector(ha)
        g0, g1 = a.lerp(b, 0.66), a.lerp(b, 0.79)
        self.capsule(self.v(tuple(g0), d + 0.5), self.v(tuple(g1), d + 0.5), 8.4 * self.u, 8.4 * self.u, "gold", name="gauntlet", flat=0.8)
        self.capsule(self.v(tuple(g0), d + 2.5), self.v(tuple(g1), d + 2.5), 9.6 * self.u, 9.6 * self.u, "welt", name="gauntlet.welt", flat=0.8)
        self.fist(k, a, b, d)

    def fist(self, k, el, ha, d):
        """A navy fist edged in gold, five fingers curled down the arm's line, a small gold bolt on its back."""
        along = (ha - el).normalized()
        across = Vector((-along.y, along.x))
        c = ha + along * 1.5

        def P(a, b):
            q = c + along * a + across * b
            return (q.x, q.y)

        corners = []
        for ang in range(0, 360, 15):
            t = math.radians(ang)
            # A rounded rectangle, 15 across and 11 along (rx 4).
            x = 7.5 * math.copysign(abs(math.cos(t)) ** 0.5, math.cos(t))
            y = 5.5 * math.copysign(abs(math.sin(t)) ** 0.5, math.sin(t))
            corners.append(P(y, x))
        self.slab(corners, d - 8.0, 12.0, "suit", bevel=2.2, name="fist")
        self.tube([self.v(q, d - 7.4) for q in corners], 1.0 * self.u, "piping", closed=True)
        self.slab(corners, d - 2.0, 9.0, "welt", bevel=2.0, name="fist.welt")
        for i, off in enumerate((-6.0, -4.5, -1.5, 1.5, 4.5)):
            start, end = (P(1.0, off), P(7.5, off - 2.2)) if i == 0 else (P(3.5, off), P(12.5 - abs(off) * 0.3, off * 1.08))
            for r, back, mat, flat in ((1.4, -4.0, "suit", 1.0), (2.2, -2.5, "piping", 0.5), (3.1, -1.0, "welt", 0.5)):
                self.capsule(self.v(start, d + back), self.v(end, d + back), r * self.u, r * self.u, mat, segs=16, name="finger", flat=flat)
        bolt = [(66, 34), (44, 74), (58, 74), (52, 104), (78, 60), (63, 60)]
        self.slab([P(-(y - 69) * 0.09, (x - 61) * 0.09) for x, y in bolt], d - 8.7, 0.8, "gold", name="fist.bolt")

    def leg(self, k):
        p = self.p
        hp, kn, ft = p["hp"][k], p["kn"][k], p["ft"][k]
        d = p["depth"]["leg"][k]
        self.limb(hp, kn, d, d, (12, 16, 19))
        self.limb(kn, ft, d, d, (12, 16, 19))
        a, b = Vector(kn), Vector(ft)
        s0 = a.lerp(b, 0.42)
        # The gold shin and its welt, the bronze knee band at its top.
        self.capsule(self.v(tuple(s0), d - 1.5), self.v(tuple(b), d - 1.5), 7.0 * self.u, 7.2 * self.u, "gold", name="shin", flat=0.8)
        self.capsule(self.v(tuple(s0), d + 2.5), self.v(tuple(b), d + 2.5), 8.6 * self.u, 8.8 * self.u, "welt", name="shin.welt", flat=0.6)
        band = s0 + (b - a).normalized() * 1.5
        axis = (b - a).normalized()
        pts = []
        for j in range(33):
            t = 2 * math.pi * j / 32
            off = Vector((-axis.y, axis.x)) * math.cos(t) * 7.6
            pts.append(self.v(tuple(band + off), d - 1.5 - math.sin(t) * 7.6))
        self.tube(pts, 1.2 * self.u, "bronze", closed=True)
        # The boot: gold, its toe out to the side (or along the stride), a black sole.
        toe = p["toe"][k]
        bc = (b.x + 2.0 * toe, b.y + 1.5)
        self.ellipsoid(self.v(bc, d - 3.0), (11.0 * self.u, 9.0 * self.u, 4.8 * self.u), "gold", name="boot")
        self.ellipsoid(self.v((bc[0] - 0.5 * toe, bc[1] + 0.6), d + 0.5), (12.0 * self.u, 10.0 * self.u, 4.6 * self.u), "welt", name="boot.welt")

    def helmet(self):
        p = self.p
        hx, hy = p["head"]
        c = self.v((hx, hy), 0.0)
        rx, ry, rz = 20.0, 17.0, 21.0
        u = self.u
        par = bpy.data.objects.new("helmet.pivot", None)
        bpy.context.scene.collection.objects.link(par)
        par.location = c
        par.rotation_euler = (0, math.radians(p["lean"]), 0)
        start = len(self.parts)
        self.ellipsoid(Vector((0, 0, 0)), (rx * u, ry * u, rz * u), "helmet", name="helmet")
        self.ellipsoid(Vector((0, 3.4 * u, 0)), ((rx + 1.3) * u, (ry + 1.0) * u, (rz + 1.3) * u), "welt", name="helmet.welt")

        def surf(x, y, out=0.25):
            """The shell's front at art offset (x, y) from the head's centre (y down): a local point."""
            nx, nz = x / rx, -y / rz
            k = max(0.0, 1 - nx * nx - nz * nz)
            return Vector((x * u, -(ry * math.sqrt(k) + out) * u, -y * u))

        # The visor: the art's V-notched mask (x ±15, top y -5; bottom -6 at the sides, rising to the notches).
        def bottom(x):
            ax = abs(x)
            if ax >= 12:
                return 6.0
            if ax >= 3:
                return 3.0 + (ax - 3) / 9 * 3.0
            return 7.0 - ax / 3 * 4.0

        cols, rows = 48, 10
        bm = bmesh.new()
        grid = []
        for ci in range(cols + 1):
            x = -15 + 30 * ci / cols
            top = -5.0
            col = []
            for ri in range(rows + 1):
                y = top + (bottom(x) - top) * ri / rows
                col.append(bm.verts.new(surf(x, y, 0.4)))
            grid.append(col)
        for ci in range(cols):
            for ri in range(rows):
                bm.faces.new((grid[ci][ri], grid[ci + 1][ri], grid[ci + 1][ri + 1], grid[ci][ri + 1]))
        o = self._mesh("visor", bm)
        sol = o.modifiers.new("t", "SOLIDIFY")
        sol.thickness = 0.8 * u
        self.keep(o, "visor")
        outline = [(-15 + 30 * i / 30, -5.0) for i in range(31)] + [(15, -5), (15, 6)] + [(x, bottom(x)) for x in [15 - 30 * i / 60 for i in range(61)]] + [(-15, 6), (-15, -5)]
        self.tube([surf(x, y, 0.9) for x, y in outline], 0.75 * u, "neon" if "neon" in self.mats else "welt", closed=False)
        # The gold chin guard: two curves from the cheeks to the chin.
        for sgn in (-1, 1):
            pts = []
            for i in range(17):
                t = i / 16
                x = (1 - t) ** 2 * (-17) + 2 * (1 - t) * t * (-12) + t * t * (-3)
                y = (1 - t) ** 2 * 7 + 2 * (1 - t) * t * 19 + t * t * 20
                pts.append(surf(x * sgn, min(y, 19.6), 1.4))
            self.tube(pts, 1.5 * u, "gold")
        # Three faint cyan lines over the crown (or, on the Neon Captain, the neon rim round the whole shell).
        for x0, x1 in (() if "neon" in self.mats else ((-9, -7), (0, 0), (9, 7))):
            pts = [surf(x0 + (x1 - x0) * t, -15 + 9 * t, 0.5) for t in (i / 10 for i in range(11))]
            self.tube(pts, 0.5 * u, "crown")
        if "neon" in self.mats:
            ring = []
            for j in range(73):
                t = 2 * math.pi * j / 72
                ring.append(Vector(((rx + 0.6) * math.cos(t) * u, -1.5 * u, (rz + 0.6) * math.sin(t) * u)))
            self.tube(ring, 1.1 * u, "neon", closed=True)
        for o in self.parts[start:]:
            o.parent = par
        self.parts.append(par)

    def cape(self, poly):
        """The art's cape polygon made cloth: hung behind the body, the pointed hem's tips a little forward."""
        tl, tr = Vector(poly[0]), Vector(poly[1])
        hem = [Vector(q) for q in poly[2:]]  # right to left
        cols_per = 6
        hem_pts = []
        for i in range(len(hem) - 1):
            for j in range(cols_per):
                hem_pts.append((hem[i].lerp(hem[i + 1], j / cols_per), i % 2 == 0 and j == 0))
        hem_pts.append((hem[-1], True))
        n = len(hem_pts)
        V = 24
        bm = bmesh.new()
        grid = []
        for vi in range(V + 1):
            v = vi / V
            row = []
            for ui, (h, tip) in enumerate(hem_pts):
                top = tr.lerp(tl, ui / (n - 1))
                q = top.lerp(h, v)
                uu = ui / (n - 1) * 2 - 1
                fold = 1.8 * math.sin(uu * 9.0 + 0.6) * v ** 1.1
                depth = 13.0 + 6.0 * v + 2.0 * (1 - abs(uu)) + fold
                row.append(bm.verts.new(self.v((q.x, q.y), depth)))
            grid.append(row)
        for vi in range(V):
            for ui in range(n - 1):
                bm.faces.new((grid[vi][ui], grid[vi][ui + 1], grid[vi + 1][ui + 1], grid[vi + 1][ui]))
        o = self._mesh("cape", bm)
        sol = o.modifiers.new("t", "SOLIDIFY")
        sol.thickness = 1.0 * self.u
        sub = o.modifiers.new("s", "SUBSURF")
        sub.levels = sub.render_levels = 1
        self.keep(o, "cape")
        # Its black edge (the art's 2.5 stroke), round the outline, just behind the cloth.
        outline = []
        for vi in range(V + 1):
            v = vi / V
            q = tr.lerp(hem_pts[0][0], v)
            outline.append(self.v((q.x, q.y), 13.0 + 6.0 * v + 1.4))
        for ui in range(n):
            h = hem_pts[ui][0]
            uu = ui / (n - 1) * 2 - 1
            outline.append(self.v((h.x, h.y), 19.0 + 2.0 * (1 - abs(uu)) + 1.8 * math.sin(uu * 9.0 + 0.6) + 1.4))
        for vi in range(V, -1, -1):
            v = vi / V
            q = tl.lerp(hem_pts[-1][0], v)
            outline.append(self.v((q.x, q.y), 13.0 + 6.0 * v + 1.4))
        self.tube(outline, 1.3 * self.u, "welt")


def build(p, unit=0.01, location=(0, 0, 0), rotation_z=0.0, materials=None):
    """Builds the Captain in pose `p`, his soles at `location`, the art's x 80 over it; returns the parent empty."""
    cap = Captain(p, unit, materials or MATERIALS)
    parts = cap.build()
    parent = bpy.data.objects.new("captain", None)
    bpy.context.scene.collection.objects.link(parent)
    for o in parts:
        if o.parent is None:
            o.parent = parent
    parent.location = location
    parent.rotation_euler = (0, 0, rotation_z)
    return parent


def height(unit=0.01):
    """The figure's height (helmet top to soles) in Blender units."""
    return (SOLE_Y - 25.0) * unit
