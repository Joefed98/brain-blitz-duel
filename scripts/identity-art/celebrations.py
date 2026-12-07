"""
The seven celebrations on the Captain rig (stage 12 A1): the winner's own avatar on the winner's drum, Captain Joulz
cheering beside it, each celebration a stage of its own, lit by the studio's one rig plus the scene's own lights.
720 x 450 (3x the app's 240 x 150 scene). The composer (scripts/cosmetic-redraws/v3/) draws two things live: the place
on the drum's front, and the winner's avatar in the app's avatar box (x 102, y 56, 36 x 36 of the scene; cosmetics.ts
celebrationScene()), which lands on the face of a gold medallion mount standing on the drum (avatar_mount(): its
inner circle solved from the scene's own camera to be exactly that box). Joe, 4 Dec 2026: the redraws first drew the
Captain in the winner's place; the winner is the one on the drum.

Restyled without confetti, sparkles, motes, glitter or rainbow (stage 12's rule): what celebrates is real light on
real materials.

- spotlight        two stage spots through a little haze onto the drum; a glossy black stage
- shockwave        three rings of light set into a black glass floor round the drum, fading outwards
- circuit          gold traces inlaid in a black lacquer floor, a few lit, running to the drum (Circuit Overload)
- confetti-pop     long satin ribbons, navy and gold, falling slowly round him in front of a navy velvet drape
- fireworks        three shells over a dark city as long exposures: clean lines of light, gold, champagne, ice
- gold-rush        minted Joulz coins heaped at the drum's foot and a few in the air; a cast gold crown in his hands
- power-surge      one strike of light landing on the drum's rim behind him, the rim lit where it lands

Each scene is a function taking the scene; render_all.py renders them from the manifest.
"""
import math
import random

import bmesh
import bpy
from mathutils import Vector

import captain_rig
import studio

TOP = 0.59  # the drum's top
CAPTAIN_H = 1.55
UNIT = CAPTAIN_H / ((captain_rig.SOLE_Y - 25.0))
GOLD_LIGHT = (1.0, 0.86, 0.62)


def _link(o):
    bpy.context.scene.collection.objects.link(o)
    return o


def drum(top_light=None):
    """The winner's drum: navy lacquer, gold rims, a polished gold top (the cel3 drum's size, so the place sits on
    its front where the composer draws it)."""
    bpy.ops.mesh.primitive_cylinder_add(vertices=128, radius=1.0, depth=0.55, location=(0, 0, 0.275))
    d = bpy.context.object
    m = d.modifiers.new("b", "BEVEL")
    m.width, m.segments = 0.04, 4
    d.data.materials.append(studio.enamel(studio.NAVY, 0.05, "drum.enamel"))
    bpy.ops.object.shade_smooth()
    for z in (0.04, 0.52):
        bpy.ops.mesh.primitive_torus_add(major_radius=1.0, minor_radius=0.04, location=(0, 0, z), major_segments=128)
        bpy.context.object.data.materials.append(top_light if (top_light is not None and z > 0.5) else studio.gold("polished"))
        bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_cylinder_add(vertices=128, radius=0.98, depth=0.04, location=(0, 0, 0.57))
    # The top: satin gold (Joe, 4 Dec 2026): bright highlights from the key, but no clear reflections of the scene
    # (brushed, it read dull; polished, it mirrored the fireworks and blew out under the spots).
    bpy.context.object.data.materials.append(studio.gold("polished", rough=0.34))


def floor(material, size=40):
    bpy.ops.mesh.primitive_plane_add(size=size, location=(0, 0, 0))
    bpy.context.object.data.materials.append(material)


# The Captain beside the drum, on the floor at its left, a little smaller than on the drum and turned to it, cheering.
CAPTAIN_AT = (-1.72, 0.45, 0.0)
CAPTAIN_UNIT = UNIT * 0.76
# The avatar's box in the 720 x 450 render (the app's x 102, y 56, 36 x 36 of 240 x 150, times 3).
AVATAR_CENTRE = (360.0, 222.0)
AVATAR_R = 54.0


def the_captain(pose="victory", materials=None):
    captain_rig.build(captain_rig.named_pose(pose), unit=CAPTAIN_UNIT, location=CAPTAIN_AT, rotation_z=math.radians(28), materials=materials)


def avatar_mount():
    """The medallion mount the winner's avatar is drawn on: a navy enamel disc facing the camera in a polished gold
    bezel, on a gold stem and foot standing on the drum's top. Solved from the scene's camera (call it after the
    camera): the disc's centre and radius project onto the app's avatar box, so the avatar sits exactly on its face."""
    from bpy_extras.object_utils import world_to_camera_view

    sc = bpy.context.scene
    cam = sc.camera
    bpy.context.view_layer.update()
    w, h = sc.render.resolution_x, sc.render.resolution_y

    def px(p):
        v = world_to_camera_view(sc, cam, Vector(p))
        return v.x * w, (1 - v.y) * h

    lo, hi = TOP, 4.0
    for _ in range(60):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if px((0, 0, mid))[1] > AVATAR_CENTRE[1] else (lo, mid)
    zc = (lo + hi) / 2
    r = AVATAR_R / (px((1, 0, zc))[0] - px((0, 0, zc))[0])
    centre = Vector((0, 0, zc))
    facing = (cam.location - centre).normalized().to_track_quat("Z", "Y").to_euler()
    gold = studio.gold("polished")
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=r, depth=0.03, location=centre, rotation=facing)
    bpy.context.object.data.materials.append(studio.enamel(studio.NAVY, 0.05, "mount.face"))
    bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_torus_add(major_radius=r * 1.06, minor_radius=r * 0.075, location=centre, rotation=facing, major_segments=128, minor_segments=24)
    bpy.context.object.data.materials.append(gold)
    bpy.ops.object.shade_smooth()
    stem_top = zc - r * 1.1
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=0.045, depth=stem_top - TOP, location=(0, 0.04, (stem_top + TOP) / 2))
    bpy.context.object.data.materials.append(gold)
    bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=0.2, depth=0.05, location=(0, 0.04, TOP + 0.025))
    m = bpy.context.object.modifiers.new("b", "BEVEL")
    m.width, m.segments = 0.015, 3
    bpy.context.object.data.materials.append(gold)
    bpy.ops.object.shade_smooth()


def camera():
    studio.scene_camera((0, -8.2, 2.35), (0, 0, 1.22), lens=62)


def stage_rig(key=1.0, rim=1.0, fill=1.0):
    studio.rig(scale=1.6, target=(0, 0, 1.3), key=key, rim=rim, fill=fill)


def spot(location, target, energy, size_deg, colour=GOLD_LIGHT, blend=0.35):
    ld = bpy.data.lights.new("spot", "SPOT")
    ld.energy = energy
    ld.spot_size = math.radians(size_deg)
    ld.spot_blend = blend
    ld.color = colour
    ob = _link(bpy.data.objects.new("spot", ld))
    ob.location = location
    studio._aim(ob, target)
    return ob


def haze_box(density, scale=(14, 10, 7), colour="#FFFFFF"):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 3))
    h = bpy.context.object
    h.scale = scale
    h.data.materials.append(studio.haze(density, colour))


def curve(pts, radius, mat, cyclic=False, taper=None, name="curve"):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = radius
    cu.bevel_resolution = 3
    cu.use_fill_caps = True
    sp = cu.splines.new("POLY")
    sp.points.add(len(pts) - 1)
    for i, q in enumerate(pts):
        sp.points[i].co = (*q, 1)
        if taper:
            sp.points[i].radius = taper(i / max(1, len(pts) - 1))
    sp.use_cyclic_u = cyclic
    o = _link(bpy.data.objects.new(name, cu))
    o.data.materials.append(mat)
    return o


# ------------------------------------------------------------------------------------------------- the scenes


def spotlight(s):
    s.cycles.volume_bounces = 1
    studio.world(0.04)
    floor(studio.enamel("#0A0C14", 0.12, "stage"))
    drum()
    the_captain()
    haze_box(0.008)
    for x in (-3.4, 3.4):
        spot((x, 1.5, 6.0), (0, 0, 1.2), 5200, 20, GOLD_LIGHT)
    stage_rig(key=0.3, rim=0.5, fill=0.25)
    camera()
    avatar_mount()


def shockwave(s):
    studio.world(0.3)
    floor(studio.enamel("#05080F", 0.02, "glassfloor"))
    drum()
    the_captain()
    for i, (r, e) in enumerate(((1.6, 3.0), (2.45, 1.6), (3.4, 0.8))):
        bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=0.025, location=(0, 0, 0.012), major_segments=160)
        bpy.context.object.data.materials.append(studio.pure_light("#9FEFFF", e, f"ring{i}"))
    stage_rig(key=0.9, rim=1.2, fill=0.6)
    camera()
    avatar_mount()


def circuit(s):
    studio.world(0.3)
    rng = random.Random(9)
    floor(studio.enamel("#060B0C", 0.08, "board"))
    trace = studio.gold("polished")
    lit = studio.pure_light("#FFC870", 1.8, "trace.lit")
    for k in range(44):
        x, y = rng.uniform(-6, 6), rng.uniform(-1.5, 6)
        if abs(x) < 1.3 and abs(y) < 1.3:
            continue
        pts = [(x, y, 0.02)]
        for _ in range(3):
            if rng.random() < 0.5:
                x += rng.choice([-1, 1]) * rng.uniform(0.6, 1.8)
            else:
                y += rng.choice([-1, 1]) * rng.uniform(0.6, 1.8)
            pts.append((x, y, 0.02))
        curve(pts, 0.03, lit if k % 4 == 0 else trace, name="trace")
        bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.09, depth=0.04, location=(pts[-1][0], pts[-1][1], 0.03))
        bpy.context.object.data.materials.append(trace)
    drum()
    the_captain()
    stage_rig(key=0.9, rim=1.0, fill=0.6)
    studio.area("warm", (0, 3, 2), (0, 0, 0.6), 80, 3, "#FFD38A")
    studio.scene_camera((0, -7.6, 4.6), (0, 0.4, 1.05), lens=60)
    avatar_mount()


def _ribbon(points, width, mat, twist=0.0):
    """A flat satin ribbon along a path: a strip `width` wide, its face turning slowly along it."""
    bm = bmesh.new()
    rows = []
    for i, p in enumerate(points):
        p = Vector(p)
        a = points[min(i + 1, len(points) - 1)]
        b = points[max(i - 1, 0)]
        t = (Vector(a) - Vector(b)).normalized()
        ang = twist * i / len(points)
        side = Vector((math.cos(ang), math.sin(ang) * 0.6, 0)).cross(t)
        if side.length < 1e-4:
            side = Vector((1, 0, 0))
        side = t.cross(side).normalized() * (width / 2)
        rows.append((bm.verts.new(p - side), bm.verts.new(p + side)))
    for i in range(len(rows) - 1):
        bm.faces.new((rows[i][0], rows[i][1], rows[i + 1][1], rows[i + 1][0]))
    me = bpy.data.meshes.new("ribbon")
    bm.to_mesh(me)
    bm.free()
    for f in me.polygons:
        f.use_smooth = True
    o = _link(bpy.data.objects.new("ribbon", me))
    sol = o.modifiers.new("t", "SOLIDIFY")
    sol.thickness = 0.008
    o.data.materials.append(mat)
    return o


def confetti_pop(s):
    """Restyled: no confetti. A handful of long satin ribbons drifting down round him (Joe's rule: no sparkles)."""
    studio.world(0.3)
    floor(studio.enamel("#0A0C14", 0.1, "stage"))
    # A navy velvet drape behind (soft folds).
    bm = bmesh.new()
    grid = []
    for xi in range(81):
        x = -8 + 16 * xi / 80
        grid.append([bm.verts.new((x, 4.2 + 0.18 * math.sin(x * 3.1), z)) for z in (0.0, 9.0)])
    for i in range(80):
        bm.faces.new((grid[i][0], grid[i + 1][0], grid[i + 1][1], grid[i][1]))
    me = bpy.data.meshes.new("drape")
    bm.to_mesh(me)
    bm.free()
    for f in me.polygons:
        f.use_smooth = True
    o = _link(bpy.data.objects.new("drape", me))
    o.data.materials.append(studio.satin("#101833", "velvet"))
    drum()
    the_captain()
    gold = studio.gold("polished")
    navy = studio.satin("#1C2A5C", "ribbon.navy")
    rng = random.Random(4)
    for k, (x0, y0) in enumerate(((-2.5, 1.9), (-3.1, 0.3), (-1.3, 2.4), (1.45, 1.9), (1.85, 0.4), (2.6, 1.2))):
        top = rng.uniform(2.9, 3.3)
        bottom = rng.uniform(0.9, 1.8)
        pts = []
        for i in range(60):
            t = i / 59
            z = top - (top - bottom) * t
            pts.append((x0 + 0.28 * math.sin(t * 7.0 + k), y0 + 0.2 * math.cos(t * 5.0 + k), z))
        _ribbon(pts, 0.12, gold if k % 2 == 0 else navy, twist=6.0 + k)
    stage_rig(key=1.0, rim=1.0, fill=0.7)
    spot((0, -2.0, 6.0), (0, 0, 1.4), 1200, 32, GOLD_LIGHT, 0.6)
    camera()
    avatar_mount()


def fireworks(s):
    """Restyled: three shells as long exposures over a dark skyline, clean lines of light (no sparkle bursts)."""
    studio.world(0.25)
    floor(studio.enamel("#06080F", 0.04, "terrace"))
    shells = ((-3.0, 5.0, 2.05, "#F2D598", 1.15), (3.1, 5.0, 2.25, "#FFF1D6", 1.05), (-1.25, 8.0, 3.1, "#BFEFFF", 0.8))
    for cx, cy, cz, colour, r in shells:
        mat = studio.pure_light(colour, 3.0, f"shell.{colour}")
        n = 44
        for i in range(n):
            # Directions spread evenly over the sphere (a Fibonacci lattice); each trail droops as it falls.
            zz = 1 - 2 * (i + 0.5) / n
            rad = math.sqrt(1 - zz * zz)
            a = i * math.pi * (3 - math.sqrt(5))
            dx, dy, dz = rad * math.cos(a), rad * math.sin(a), zz
            pts = []
            for j in range(16):
                t = j / 15
                rr = r * (0.15 + 0.85 * t)
                pts.append((cx + rr * dx, cy + rr * dy, cz + rr * dz - 0.35 * r * t * t))
            curve(pts, 0.012, mat, taper=lambda t: 1.0 - 0.85 * t, name="trail")
    drum()
    the_captain()
    stage_rig(key=0.9, rim=1.1, fill=0.6)
    camera()
    avatar_mount()


def _coin(loc, rot, mat, face):
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=0.16, depth=0.035, location=loc, rotation=rot)
    c = bpy.context.object
    m = c.modifiers.new("b", "BEVEL")
    m.width, m.segments = 0.008, 2
    c.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    # The struck bolt on its face (raised).
    bolt = [(66, 34), (44, 74), (58, 74), (52, 104), (78, 60), (63, 60)]
    bm = bmesh.new()
    vs = [bm.verts.new(((x - 61) * 0.0034, -(y - 69) * 0.0034, 0.0)) for x, y in bolt]
    f = bm.faces.new(vs)
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    for e in ext["geom"]:
        if isinstance(e, bmesh.types.BMVert):
            e.co.z += 0.008
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("bolt")
    bm.to_mesh(me)
    bm.free()
    b = _link(bpy.data.objects.new("bolt", me))
    b.data.materials.append(face)
    b.parent = c
    b.location = (0, 0, 0.0175)


def gold_rush(s):
    """Minted coins heaped round the drum's foot and a few falling; a cast crown in the Captain's raised hands beside it."""
    studio.world(0.3)
    floor(studio.enamel("#0A0C14", 0.08, "stage"))
    drum()
    the_captain()
    gold = studio.gold("polished")
    face = studio.gold("brushed")
    rng = random.Random(21)
    # Two low heaps either side of the drum's foot (never in front of its face, where the place is drawn).
    for side in (-1, 1):
        for i in range(34):
            r = 1.08 + abs(rng.gauss(0, 0.22))
            a = math.radians(side * rng.uniform(40, 95))  # from the front-side round to the side
            x, y = r * math.sin(a), -r * math.cos(a)
            z = 0.02 + max(0.0, 0.16 - (r - 1.08) * 0.35) * rng.random()
            _coin((x, y, z), (rng.uniform(-0.3, 0.3), rng.uniform(-0.3, 0.3), rng.uniform(0, 6.3)), gold, face)
    for x, y, z in ((-2.1, 0.6, 2.4), (-1.55, 0.2, 1.6), (1.7, 0.3, 2.2), (2.25, 0.8, 1.35), (-2.45, 1.0, 1.2), (1.45, 1.2, 2.75)):
        _coin((x, y, z), (rng.uniform(0.6, 1.4), rng.uniform(-0.6, 0.6), 0), gold, face)
    # The crown, held between his hands: a gold band, five points, a navy enamel stone at the front.
    cx, cy, cz = CAPTAIN_AT
    zc = cz + (captain_rig.SOLE_Y - 18.0) * CAPTAIN_UNIT
    bm = bmesh.new()
    n = 80
    ring = []
    for i in range(n):
        a = 2 * math.pi * i / n
        h = 0.11 + 0.13 * max(0.0, math.cos(5 * a)) ** 3
        ring.append((bm.verts.new((0.22 * math.cos(a), 0.22 * math.sin(a), 0)), bm.verts.new((0.22 * math.cos(a), 0.22 * math.sin(a), h))))
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((ring[i][0], ring[j][0], ring[j][1], ring[i][1]))
    me = bpy.data.meshes.new("crown")
    bm.to_mesh(me)
    bm.free()
    cr = _link(bpy.data.objects.new("crown", me))
    sol = cr.modifiers.new("t", "SOLIDIFY")
    sol.thickness = 0.02
    bev = cr.modifiers.new("b", "BEVEL")
    bev.width, bev.segments = 0.006, 2
    cr.data.materials.append(gold)
    cr.location = (cx, cy, zc)
    cr.scale = (0.76, 0.76, 0.76)
    cr.rotation_euler = (math.radians(12), 0, 0)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.027, location=(cx, cy - 0.171, zc + 0.046))
    bpy.context.object.data.materials.append(studio.enamel("#1B2D7A", 0.02, "stone"))
    stage_rig(key=1.0, rim=1.0, fill=0.7)
    spot((0, -1.5, 6.0), (0, 0, 1.0), 1500, 28, GOLD_LIGHT, 0.6)
    camera()
    avatar_mount()


def power_surge(s):
    """One strike of light landing on the drum's rim behind the winner's mount; the rim lit where it lands."""
    s.cycles.volume_bounces = 1
    studio.world(0.04)
    floor(studio.enamel("#05070D", 0.04, "stage"))
    drum(top_light=studio.pure_light("#2F7BFF", 2.2, "rim.lit", glow=0.5))
    the_captain()
    haze_box(0.003, colour="#C9DCFF")
    rng = random.Random(5)
    pts = [(0.9, 0.9, 6.5)]
    x, z = 0.9, 6.5
    while z > 0.7:
        z -= rng.uniform(0.12, 0.3)
        x += rng.uniform(-0.12, 0.1)
        pts.append((x, 0.9, max(z, 0.6)))
    pts[-1] = (0.62, 0.8, 0.6)
    # Electric blue round a white-hot core, with a soft glow (the strike is one of the three things that glow).
    core = studio.pure_light("#FFFFFF", 24.0, "strike", glow=1.5, glow_colour="#2A74FF")
    sheath = studio.pure_light("#1C5CFF", 2.2, "strike.sheath", glow=3.2, glow_colour="#1C5CFF", see_through=True)
    curve(pts, 0.006, core, taper=lambda t: 0.55 + 0.45 * t, name="strike")
    curve(pts, 0.026, sheath, taper=lambda t: 0.55 + 0.45 * t, name="strike.sheath")
    # One fork, short, from a third of the way down.
    k = len(pts) // 3
    fx, fz = pts[k][0], pts[k][2]
    fork = [(fx, 0.9, fz)]
    for _ in range(5):
        fz -= rng.uniform(0.1, 0.22)
        fx += rng.uniform(0.04, 0.14)
        fork.append((fx, 0.9, fz))
    curve(fork, 0.0035, core, taper=lambda t: 1.0 - 0.8 * t, name="fork")
    curve(fork, 0.016, sheath, taper=lambda t: 1.0 - 0.8 * t, name="fork.sheath")
    stage_rig(key=0.8, rim=1.4, fill=0.5)
    pl = bpy.data.lights.new("land", "POINT")
    pl.energy = 220
    pl.color = (0.55, 0.74, 1.0)
    pl.shadow_soft_size = 0.2
    lo = _link(bpy.data.objects.new("land", pl))
    lo.location = (0.6, 0.6, 0.9)
    camera()
    avatar_mount()


def neon_captain(s):
    """The Neon Captain Joulz special edition: the helmet (black lacquer, a gold rim, a cyan visor) on a
    medallion in the suit's blue-black with a polished gold rim, the helmet at 70 % of the disc as the rendered avatars have it."""
    studio.world(1.0)
    bpy.ops.mesh.primitive_cylinder_add(vertices=128, radius=1.0, depth=0.12, location=(0, 0.2, 0), rotation=(math.radians(90), 0, 0))
    d = bpy.context.object
    m = d.modifiers.new("b", "BEVEL")
    m.width, m.segments = 0.03, 4
    d.data.materials.append(studio.suit("medallion", coat=0.12, coat_rough=0.3, spec=0.02))  # the suit's blue-black (Joe, 4 Dec 2026)
    bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_torus_add(major_radius=0.985, minor_radius=0.035, location=(0, 0.13, 0), rotation=(math.radians(90), 0, 0), major_segments=128)
    bpy.context.object.data.materials.append(studio.gold("polished"))
    bpy.ops.object.shade_smooth()
    # Only the head: the helmet scaled to 70 % of the disc's width.
    unit = 1.4 / 42.0
    p = captain_rig.pose("ready")
    cap = captain_rig.Captain(p, unit, captain_rig.neon_skin())
    cap.helmet()
    hx, hy = p["head"]
    for o in cap.parts:
        if o.parent is None:
            o.location = o.location - cap.v((hx, hy), 0.0) + Vector((0, -0.2, -0.05))
            o.rotation_euler = (math.radians(-8), 0, math.radians(-16))  # a three-quarter turn, a little from above
    studio.rig(scale=1.2, target=(0, 0, 0))
    studio.ortho_box((-50, -50, 100, 100), 0.0205, origin=(0, 0))


SCENES = {
    "spotlight": spotlight,
    "shockwave": shockwave,
    "circuit": circuit,
    "confetti-pop": confetti_pop,
    "fireworks": fireworks,
    "gold-rush": gold_rush,
    "power-surge": power_surge,
    "neon-captain": neon_captain,
}
