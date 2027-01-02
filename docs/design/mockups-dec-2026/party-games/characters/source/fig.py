"""Puts sculpted solids into Blender as one posed figure, with the materials and the things a player owns."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.path.insert(1, os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "round-3", "source", "blender"))
from bk import *
import bk, sculpt as K
FINE = float(os.environ.get("FINE", "1"))  # 1 is scene detail, smaller is finer
def solid(key, part, paint=None, uv=None, sharp=None):
    """(verts, faces, normals) to a mesh, once a key. paint: a colour (r, g, b, mask) a corner; uv: a place on the card art a corner."""
    if key is not None and key in MESH: return MESH[key]
    v, f, n = part; me = D.meshes.new("s"); f = np.asarray(f, np.int32); me.vertices.add(len(v)); me.vertices.foreach_set("co", np.asarray(v, np.float32).ravel()); me.loops.add(f.size); me.loops.foreach_set("vertex_index", f.ravel()); me.polygons.add(len(f)); me.polygons.foreach_set("loop_start", np.arange(0, f.size, 3, dtype=np.int32)); me.update(calc_edges=True); me.polygons.foreach_set("use_smooth", [True] * len(f))
    if n is not None: me.normals_split_custom_set_from_vertices(np.asarray(n, np.float32))
    if paint is not None: a = me.color_attributes.new("paint", "FLOAT_COLOR", "POINT"); a.data.foreach_set("color", np.asarray(paint, np.float32).ravel())
    if uv is not None: l = me.uv_layers.new(); l.data.foreach_set("uv", np.asarray(uv, np.float32)[f.ravel()].ravel())
    if key is not None: MESH[key] = me
    return me
class Fig:
    """One figure. at: where its feet are; yaw 0 faces the camera (-y), up to the right is positive."""
    def __init__(s, at, yaw, scale=1, tilt=(0, 0, 0), up=None, parent=None):
        s.g = empty(at, tilt, parent=parent); s.g2 = empty(rot=(0, 0, yaw - math.pi / 2), s=scale, parent=s.g); s.k = scale; s.at = V(at)
        if up is not None: s.g.rotation_mode = "QUATERNION"; s.g.rotation_quaternion = V((0, 0, 1)).rotation_difference(V(up))
    def add(s, me, m, R=None, t=(0, 0, 0), k=1, flip=False):
        o = D.objects.new("p", me); C.scene.collection.objects.link(o); M = Matrix.Identity(4) if R is None else Matrix([list(r) + [0] for r in R] + [[0, 0, 0, 1]]); M.translation = V(t); S = Matrix.Diagonal(((k,) * 3 if np.isscalar(k) else tuple(k)) + (1,))
        if flip: S = S @ Matrix.Diagonal((1, -1, 1, 1))
        o.parent = s.g2; o.matrix_basis = M @ S
        if len(me.materials) == 0: me.materials.append(None)
        o.material_slots[0].link = "OBJECT"; o.material_slots[0].material = m; return o
def painted(c, rough=.45, sss=.12, coat=0, sheen=0, bump=.12, bs=70, key="skin", var=.0, var2=None):
    """A material whose colour is mixed with the corner paint: paint's alpha says how much."""
    k = (key, c, rough, sss, coat, var)
    if k in MATS: return MATS[k]
    m = mat(c, rough, sss=sss, coat=coat, sheen=sheen, bump=bump, bs=bs, var=var or .001, vs=5, var2=var2 or mix(c, "#7a2a1a", .5)).copy(); t, N, L = nodes(m); b = N["Principled BSDF"]; f = b.inputs["Base Color"].links[0].from_socket; a = N.new("ShaderNodeVertexColor"); a.layer_name = "paint"; x = N.new("ShaderNodeMix"); x.data_type = "RGBA"
    L.new(a.outputs["Alpha"], x.inputs[0]); L.new(f, x.inputs[6]); L.new(a.outputs["Color"], x.inputs[7]); L.new(x.outputs[2], b.inputs["Base Color"]); b.inputs["Subsurface Radius"].default_value = (1, .35, .2); b.inputs["Subsurface Scale"].default_value = .03; MATS[k] = m; return m
def cloth(c, rough=.72, bump=.5, bs=190, var=.10): return mat(c, rough, sheen=.35, bump=bump, bs=bs, var=var, vs=2.4, detail=3)
def leather(c, rough=.42): return mat(c, rough, coat=.25, bump=.35, bs=60, var=.12, vs=6)
def artmat(name, base, rough=.4, coat=.35, off=0, lift=0):
    """A player's card art, printed on a panel by its uv."""
    k = ("art", name, base, rough, lift)
    if k in MATS: return MATS[k]
    m = mat(base, rough, coat=coat, bump=.15, bs=120).copy(); t, N, L = nodes(m); b = N["Principled BSDF"]
    if name: u = N.new("ShaderNodeUVMap"); i = N.new("ShaderNodeTexImage"); i.image = image(os.path.join(ART, name + ".webp")); i.extension = "MIRROR"; mp = N.new('ShaderNodeMapping'); mp.inputs['Location'].default_value = (off, 0, 0); L.new(u.outputs[0], mp.inputs[0]); L.new(mp.outputs[0], i.inputs[0]); L.new(i.outputs[0], b.inputs["Base Color"])
    if name and lift: L.new(i.outputs[0], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = lift
    MATS[k] = m; return m
FR = {"obsidian": ("#241f33", .14, .75), "neon-circuit": ("#39F3FF", .3, 0), "diamond": ("#D9F3FF", .05, .85), "silver": ("#D5DBE6", .2, 1), "bronze": ("#B9692F", .24, 1), "plain": ("#F1F3FA", .3, 0), None: ("#F1F3FA", .3, 0)}
def framemat(f): c, r, m = FR[f]; return mat(c, r, m, coat=.6, emit=c, ek=2.2) if f == "neon-circuit" else mat(c, r, m, coat=.6, bump=.12, bs=40)
