"""
The shop art build's kit (24 Dec 2026, docs/design/shop-art-dec24/build/README.md): what the scenes of shop_arts.py,
shop_frames.py and shop_objects.py share on top of the studio (studio.py). A scene here is a real place seen through a
lens, so the camera is a perspective one that puts a chosen world point on a chosen card point (`cam`), and the world
is a few soft lobes of coloured light (`lobes`) that polished things reflect.
"""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

import bpy  # noqa: E402
import numpy as np  # noqa: E402
from mathutils import Vector  # noqa: E402

import studio  # noqa: E402
from studio import hexc  # noqa: E402

W, H = 300.0, 112.0


def link(ob):
    bpy.context.scene.collection.objects.link(ob)
    return ob


def cam(loc, aim, lens=50.0, at=(150.0, 56.0), size=(W, H), fstop=None):
    """A perspective camera at `loc` looking at `aim`, which lands on the picture point `at` (picture units, y down)."""
    cd = bpy.data.cameras.new("cam")
    cd.lens = lens
    cd.clip_end = 2000.0
    big = max(size)
    cd.shift_x = (size[0] / 2 - at[0]) / big
    cd.shift_y = (at[1] - size[1] / 2) / big
    ob = link(bpy.data.objects.new("cam", cd))
    ob.location = loc
    studio._aim(ob, aim)
    if fstop:
        cd.dof.use_dof = True
        cd.dof.focus_distance = (Vector(aim) - Vector(loc)).length
        cd.dof.aperture_fstop = fstop
    bpy.context.scene.camera = ob
    return ob


def lobes(base="#04060E", lights=(), strength=1.0):
    """A world of soft coloured lobes on a dark base: `lights` as (direction, power, colour, gain)."""
    w = bpy.data.worlds.new("lobes")
    bpy.context.scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    bg = nt.nodes["Background"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    nrm = nt.nodes.new("ShaderNodeVectorMath")
    nrm.operation = "NORMALIZE"
    nt.links.new(tc.outputs["Generated"], nrm.inputs[0])
    acc = nt.nodes.new("ShaderNodeRGB")
    acc.outputs[0].default_value = hexc(base)
    acc = acc.outputs[0]
    for direction, power, colour, gain in lights:
        dot = nt.nodes.new("ShaderNodeVectorMath")
        dot.operation = "DOT_PRODUCT"
        dot.inputs[1].default_value = Vector(direction).normalized()
        nt.links.new(nrm.outputs[0], dot.inputs[0])
        k = mth(nt, "MULTIPLY", mth(nt, "POWER", mth(nt, "MAXIMUM", dot.outputs["Value"], 0.0), power), gain)
        sc = nt.nodes.new("ShaderNodeVectorMath")
        sc.operation = "SCALE"
        sc.inputs[0].default_value = hexc(colour)[:3]
        nt.links.new(k, sc.inputs["Scale"])
        add = nt.nodes.new("ShaderNodeVectorMath")
        add.operation = "ADD"
        nt.links.new(acc, add.inputs[0])
        nt.links.new(sc.outputs[0], add.inputs[1])
        acc = add.outputs[0]
    nt.links.new(acc, bg.inputs["Color"])
    bg.inputs["Strength"].default_value = strength
    return w


def mth(nt, op, a=None, b=None, c=None):
    n = nt.nodes.new("ShaderNodeMath")
    n.operation = op
    for i, v in enumerate((a, b, c)):
        if v is None:
            continue
        if isinstance(v, (int, float)):
            n.inputs[i].default_value = v
        else:
            nt.links.new(v, n.inputs[i])
    return n.outputs[0]


def ramp(nt, stops, fac, interp="LINEAR"):
    r = nt.nodes.new("ShaderNodeValToRGB")
    r.color_ramp.interpolation = interp
    el = r.color_ramp.elements
    el[0].position, el[0].color = stops[0][0], hexc(stops[0][1])
    el[1].position, el[1].color = stops[-1][0], hexc(stops[-1][1])
    for pos, col in stops[1:-1]:
        e = el.new(pos)
        e.color = hexc(col)
    nt.links.new(fac, r.inputs[0])
    return r.outputs[0]


def pos_sep(nt):
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(geo.outputs["Position"], sep.inputs[0])
    return geo.outputs["Position"], sep


def noise(nt, vec, scale, detail=6.0, rough=0.55, dist=0.0, kind="Noise"):
    n = nt.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = scale
    n.inputs["Detail"].default_value = detail
    n.inputs["Roughness"].default_value = rough
    n.inputs["Distortion"].default_value = dist
    if vec is not None:
        nt.links.new(vec, n.inputs["Vector"])
    return n.outputs[0]


def voronoi(nt, vec, scale, feature="F1", out="Distance"):
    n = nt.nodes.new("ShaderNodeTexVoronoi")
    n.feature = feature
    n.inputs["Scale"].default_value = scale
    if vec is not None:
        nt.links.new(vec, n.inputs["Vector"])
    return n.outputs[out]


def bsdf(name, colour="#808080", metallic=0.0, rough=0.4, coat=0.0, coat_rough=0.03, spec=0.5, transmission=0.0, ior=1.45, emit=None, emit_k=0.0, glow=0.0, sheen=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = hexc(colour)
    p.inputs["Metallic"].default_value = metallic
    p.inputs["Roughness"].default_value = rough
    p.inputs["Coat Weight"].default_value = coat
    p.inputs["Coat Roughness"].default_value = coat_rough
    p.inputs["Specular IOR Level"].default_value = spec
    p.inputs["Transmission Weight"].default_value = transmission
    p.inputs["IOR"].default_value = ior
    p.inputs["Sheen Weight"].default_value = sheen
    if emit:
        p.inputs["Emission Color"].default_value = hexc(emit)
        p.inputs["Emission Strength"].default_value = emit_k
        if glow:
            studio._glow(m, emit, glow)
    return m, nt, p


def bump(nt, p, h, strength=0.3, dist=0.05):
    b = nt.nodes.new("ShaderNodeBump")
    b.inputs["Strength"].default_value = strength
    b.inputs["Distance"].default_value = dist
    nt.links.new(h, b.inputs["Height"])
    nt.links.new(b.outputs["Normal"], p.inputs["Normal"])


def lamp(name, colour, k, glow=1.2, glass="#FFFFFF"):
    """A lit glass (a tube, a bead, an ember): a bright face with a soft glow round it. k 0 is the same glass off."""
    m, _, _ = bsdf(name, glass if k > 0.3 else colour, rough=0.08, coat=1.0, emit=colour, emit_k=k, glow=glow if k > 0.3 else 0.0)
    return m


def off(name, colour):
    """The same glass with its light out: dark, tinted, still catching the room."""
    c = colour.lstrip("#")
    dim = "#" + "".join(f"{int(int(c[i:i + 2], 16) * 0.16):02X}" for i in (0, 2, 4))
    m, _, _ = bsdf(name, dim, rough=0.12, coat=1.0)
    return m


def meshw(name, verts, faces, mat=None, smooth=False, mats=None, fmat=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(map(float, v)) for v in verts], [], faces)
    if smooth:
        me.shade_smooth()
    ob = link(bpy.data.objects.new(name, me))
    for m in mats or ([mat] if mat else []):
        me.materials.append(m)
    if fmat is not None:
        me.polygons.foreach_set("material_index", fmat)
    return ob


def grid_mesh(name, X, Y, Z, mat, smooth=True, wrap_u=False):
    """A surface from three (rows, cols) arrays; wrap_u closes the columns."""
    ny, nx = X.shape
    verts = np.stack([X.ravel(), Y.ravel(), Z.ravel()], -1)
    faces = []
    for j in range(ny - 1):
        for i in range(nx if wrap_u else nx - 1):
            k = (i + 1) % nx
            faces.append((j * nx + i, j * nx + k, (j + 1) * nx + k, (j + 1) * nx + i))
    return meshw(name, verts, faces, mat, smooth)


def wire(points, r, mat, closed=False, radii=None, res=3, name="wire"):
    """A round tube along world points, `radii` scaling it point by point."""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = r
    cu.bevel_resolution = res
    cu.use_fill_caps = True
    sp = cu.splines.new("POLY")
    sp.points.add(len(points) - 1)
    for i, q in enumerate(points):
        sp.points[i].co = (float(q[0]), float(q[1]), float(q[2]), 1.0)
        if radii is not None:
            sp.points[i].radius = float(radii[i])
    sp.use_cyclic_u = closed
    sp.use_smooth = True
    ob = link(bpy.data.objects.new(name, cu))
    cu.materials.append(mat)
    return ob


def ball(loc, r, mat, seg=32, name="ball"):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=max(8, seg // 2), radius=r, location=loc)
    ob = bpy.context.object
    ob.name = name
    ob.data.shade_smooth()
    ob.data.materials.append(mat)
    return ob


def box(loc, size, mat, bevel=0.0, rot=(0, 0, 0), name="box", seg=3):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0))
    ob = bpy.context.object
    ob.name = name
    ob.scale = size
    bpy.ops.object.transform_apply(scale=True)
    ob.location, ob.rotation_euler = loc, rot
    if bevel:
        b = ob.modifiers.new("bevel", "BEVEL")
        b.width, b.segments = bevel, seg
        b.harden_normals = False
    ob.data.materials.append(mat)
    return ob


def cyl(loc, r, h, mat, rot=(0, 0, 0), seg=48, bevel=0.0, r2=None, name="cyl", smooth=True):
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=seg, radius=r, depth=h, location=loc, rotation=rot)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r, radius2=r2, depth=h, location=loc, rotation=rot)
    ob = bpy.context.object
    ob.name = name
    if smooth:
        ob.data.shade_smooth()
        ob.data.set_sharp_from_angle(angle=math.radians(35))
    if bevel:
        b = ob.modifiers.new("bevel", "BEVEL")
        b.width, b.segments = bevel, 3
    ob.data.materials.append(mat)
    return ob


def lathe(profile, mat, seg=96, loc=(0, 0, 0), smooth=True, name="lathe", sharp=40):
    """A surface of revolution about z from (radius, height) points."""
    t = np.linspace(0, math.tau, seg, endpoint=False)
    pr = np.array(profile, float)
    X = pr[:, :1] * np.cos(t)[None]
    Y = pr[:, :1] * np.sin(t)[None]
    Z = np.repeat(pr[:, 1:2], seg, 1)
    ob = grid_mesh(name, X, Y, Z, mat, smooth, wrap_u=True)
    ob.location = loc
    if smooth:
        ob.data.set_sharp_from_angle(angle=math.radians(sharp))
    return ob


def prism(outline, z0, z1, mat, bevel=0.0, loc=(0, 0, 0), rot=(0, 0, 0), name="prism", seg=3):
    """A flat outline (x, y) raised from z0 to z1."""
    n = len(outline)
    a = sum(outline[i][0] * outline[(i + 1) % n][1] - outline[(i + 1) % n][0] * outline[i][1] for i in range(n))
    pts = outline if a > 0 else outline[::-1]
    v = [(x, y, z0) for x, y in pts] + [(x, y, z1) for x, y in pts]
    f = [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    ob = meshw(name, v, f, mat)
    ob.location, ob.rotation_euler = loc, rot
    if bevel:
        b = ob.modifiers.new("bevel", "BEVEL")
        b.width, b.segments = bevel, seg
        b.limit_method = "ANGLE"
    return ob


def rock_mesh(seed, r=1.0, rough=0.35, sub=3):
    """A lump of stone: an icosphere pushed about by noise and cut by planes."""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=1.0)
    ob = bpy.context.object
    rng = np.random.default_rng(seed)
    v = np.array([p.co[:] for p in ob.data.vertices])
    for _ in range(14):
        d = rng.normal(size=3)
        d /= np.linalg.norm(d)
        h = rng.uniform(0.6, 0.95)
        s = v @ d
        v -= np.where(s > h, s - h, 0)[:, None] * d
    v += rng.normal(scale=0.02 * rough / 0.35, size=v.shape)
    ob.data.vertices.foreach_set("co", (v * r).ravel())
    me = ob.data
    bpy.data.objects.remove(ob)
    return me


def put(me, loc, scale=1.0, rot=(0, 0, 0), mat=None, name="put"):
    ob = link(bpy.data.objects.new(name, me))
    ob.location, ob.rotation_euler = loc, rot
    ob.scale = (scale,) * 3 if isinstance(scale, (int, float)) else scale
    if mat is not None:
        if not me.materials:
            me.materials.append(mat)
        ob.material_slots[0].link = "OBJECT"
        ob.material_slots[0].material = mat
    return ob


def point(loc, energy, colour, r=0.1, seen=False):
    ld = bpy.data.lights.new("point", "POINT")
    ld.energy, ld.shadow_soft_size = energy, r
    ld.color = hexc(colour)[:3]
    ob = link(bpy.data.objects.new("point", ld))
    ob.location = loc
    ob.visible_camera = seen
    return ob


def area(loc, aim, energy, size, colour="#FFFFFF", size_y=None, glossy=True):
    ob = studio.area("area", loc, aim, energy, size, colour, size_y)
    ob.visible_camera = False
    ob.visible_glossy = glossy
    return ob


def spot(loc, aim, energy, colour, deg=20.0, blend=0.5, r=0.1):
    ld = bpy.data.lights.new("spot", "SPOT")
    ld.energy, ld.spot_size, ld.spot_blend, ld.shadow_soft_size = energy, math.radians(deg), blend, r
    ld.color = hexc(colour)[:3]
    ob = link(bpy.data.objects.new("spot", ld))
    ob.location = loc
    studio._aim(ob, aim)
    ob.visible_camera = False
    return ob


def haze_box(loc, size, density, colour="#FFFFFF", aniso=0.3):
    m = studio.haze(density, colour, name="haze.box")
    for n in m.node_tree.nodes:
        if n.type == "PRINCIPLED_VOLUME":
            n.inputs["Anisotropy"].default_value = aniso
    return box(loc, size, m, name="haze.box")


# The Joulz bolt's outline (card_arts.BOLT), y up, centred, about 88 tall.
BOLT = [(6, 44), (-22, -6), (-3, -6), (-10, -44), (22, 10), (3, 10), (12, 44)]


def bolt_outline(s):
    return [(x * s, y * s) for x, y in BOLT]


def grade(img, sat=1.0, black=0.0):
    """The colour the film look takes out of a bright light, given back: saturation about each pixel's own luminance
    (sRGB values), after an optional small lift of the contrast's foot (`black`). Alpha is kept."""
    from PIL import Image

    a = np.asarray(img).astype(np.float32) / 255
    rgb = a[..., :3]
    if black:
        rgb = np.clip((rgb - black) / (1 - black), 0, 1)
    y = (rgb @ np.array([0.2126, 0.7152, 0.0722], np.float32))[..., None]
    out = y + (rgb - y) * sat
    # A colour pushed past full keeps its hue: mixed back towards its luminance just enough to fit.
    hi, lo = out.max(-1, keepdims=True), out.min(-1, keepdims=True)
    k = np.minimum(np.where(hi > 1, (1 - y) / np.maximum(hi - y, 1e-6), 1), np.where(lo < 0, y / np.maximum(y - lo, 1e-6), 1))
    out = np.clip(y + (out - y) * k, 0, 1)
    if a.shape[-1] == 4:
        out = np.concatenate([out, a[..., 3:]], -1)
    return Image.fromarray((out * 255 + 0.5).astype(np.uint8), img.mode)
