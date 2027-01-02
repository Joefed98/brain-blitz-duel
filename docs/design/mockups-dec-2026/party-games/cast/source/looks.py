"""What the cast is made of, and what a player changes on it.
Theirs, always: the black suit, the shape, the helmet, the glass and the light. Yours: the plates and the cloth (your colours), every metal edge (your card frame).
The Captain keeps his gold cape; its hem is yours."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import heroes as HE
from fig import *  # last round's Fig, solid and round 3's Blender kit
import fig, body
A, rot = HE.K.A, HE.K.rot
HOUSE = {  # plates, metal edge, cloth, lining, the colour of the helmet's shell
 "captain": ("#15181e", "gold", "#EBA40A", "#DB9608", "#15181e"), "spark": ("#26301a", "steel", "#A4E61E", "#5f8c0e", "#171b18"), "ohm": ("#0f4a35", "copper", "#0f4a35", "#0b2f23", "#161c1b"), "flux": ("#3a2378", "steel", "#6a3fd6", "#1b1430", "#1a1724"),
 "ember": ("#7a2c10", "brass", "#b84c16", "#4a2010", "#1c1816"), "static": ("#1b1418", "gun", "#17141c", "#c01428", "#dcd7cf"), "coil": ("#1d2f6e", "gun", "#1f3d9e", "#10173a", "#151a26")}
METAL = {"gold": ("#E39A18", .25, .9), "steel": ("#cfd8de", .24, .95), "copper": ("#c97842", .28, .95), "brass": ("#b98a45", .32, .9), "gun": ("#7d8592", .28, .95)}
def worn(c, rough=.32, metal=.42, coat=.55, edge="#8c98a4", wear=.6, scuff=.16, bs=34, key="worn"):
    """His armour: lacquer over metal, rubbed bright on the edges, with fine scuffs."""
    k = (key, c, rough, metal, edge, wear)
    if k in MATS: return MATS[k]
    m = mat(c, rough, metal, coat=coat, bump=.05, bs=bs, rv=scuff, vs=5, var=.22, var2=mix(c, "#000000", .35)).copy(); t, N, L = nodes(m); b = N["Principled BSDF"]; b.inputs["Coat Roughness"].default_value = .16; f = b.inputs["Base Color"].links[0].from_socket; ge = N.new("ShaderNodeNewGeometry"); no = N.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = 38; no.inputs["Detail"].default_value = 7; co = N.new("ShaderNodeTexCoord"); L.new(co.outputs["Object"], no.inputs["Vector"])
    a = N.new("ShaderNodeMath"); a.operation = "MULTIPLY_ADD"; L.new(no.outputs[0], a.inputs[0]); a.inputs[1].default_value = .16; L.new(ge.outputs["Pointiness"], a.inputs[2]); r = N.new("ShaderNodeMapRange"); r.inputs[1].default_value = .612; r.inputs[2].default_value = .70; r.inputs[4].default_value = wear; L.new(a.outputs[0], r.inputs[0]); x = N.new("ShaderNodeMix"); x.data_type = "RGBA"; L.new(r.outputs[0], x.inputs[0]); L.new(f, x.inputs[6]); x.inputs[7].default_value = lin(edge); L.new(x.outputs[2], b.inputs["Base Color"]); MATS[k] = m; return m
def weave(c, rough=.80, n=300, deep=.35, sheen=.55, tint="#56637a", var=.12):
    """Woven cloth: two crossing threads."""
    k = ("weave", c, n, deep)
    if k in MATS: return MATS[k]
    m = mat(c, rough, sheen=sheen, var=var, vs=3).copy(); t, N, L = nodes(m); b = N["Principled BSDF"]; b.inputs["Sheen Tint"].default_value = lin(tint); b.inputs["Specular IOR Level"].default_value = .3; co = N.new("ShaderNodeTexCoord"); hs = []
    for i, d in enumerate(((1, 1, 1), (-1, 1, -1))): w = N.new("ShaderNodeTexWave"); mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = d; L.new(co.outputs["Object"], mp.inputs[0]); w.bands_direction = "DIAGONAL"; w.inputs["Scale"].default_value = n / 20; L.new(mp.outputs[0], w.inputs["Vector"]); hs.append(w.outputs["Fac"])
    a = N.new("ShaderNodeMath"); a.operation = "MULTIPLY"; L.new(hs[0], a.inputs[0]); L.new(hs[1], a.inputs[1]); bu = N.new("ShaderNodeBump"); bu.inputs["Strength"].default_value = deep; bu.inputs["Distance"].default_value = .004; L.new(a.outputs[0], bu.inputs["Height"]); L.new(bu.outputs[0], b.inputs["Normal"]); MATS[k] = m; return m
def glass(e, k=1.0):
    """Lit glass: bright where it faces you, deeper at its edges, with a hard shine over it."""
    kk = ("visorglass", e, k)
    if kk in MATS: return MATS[kk]
    m = mat("#04080c", .06, coat=1).copy(); t, N, L = nodes(m); b = N["Principled BSDF"]; b.inputs["Coat Roughness"].default_value = .02; lw = N.new("ShaderNodeLayerWeight"); lw.inputs[0].default_value = .45; cr = N.new("ShaderNodeValToRGB"); L.new(lw.outputs["Facing"], cr.inputs[0]); E = cr.color_ramp.elements; E[0].color = lin(mix(e, "#ffffff", .12)); E[1].color = lin(mix(e, "#000410", .62)); q = E.new(.45); q.color = lin(e); L.new(cr.outputs[0], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = 1.15 * k; MATS[kk] = m; return m
def lamp(e, k=1.75): return glow(mix(e, "#ffffff", .04), k)
def metal(h): c, r, me = METAL[h]; return worn(c, r, me, .35, mix(c, "#ffffff", .55), .5, .10, key="metal")
def lifted(m, c, k):
    """A little of its own light in the owner's colour, so it holds up in a dark arena."""
    q = ("lift", m.name, k)
    if q not in MATS: n = m.copy(); b = n.node_tree.nodes["Principled BSDF"]; b.inputs["Emission Color"].default_value = lin(c); b.inputs["Emission Strength"].default_value = k; MATS[q] = n
    return MATS[q]
def surfaces(who, own=None):
    """The material for each surface. own: a player (c, c2, frame) or nobody, for the character as sold."""
    pl, me, dr, li, sh = HOUSE[who]; e = HE.CAST[who]["e"]; tr = metal(me)
    if own: pl, li, tr = own["c"], own["c2"], framemat(own["frame"]) if own.get("frame") not in (None, "plain", "gold") else metal(me if own.get("frame") != "gold" else "gold"); dr = dr if who == "captain" else own["c"]
    if who == "captain": li = HOUSE[who][3]
    lac = worn(pl, .30, .15 if own else .42, .75, mix(pl, "#ffffff", .55), .55) if who != "captain" or own else worn(pl); drape = weave(dr, .78, 380, .26, .45, mix(dr, "#ffffff", .5), .26)
    if own and own.get("lift"): lac, drape = lifted(lac, pl, own["lift"]), lifted(drape, dr, own["lift"]) if who != "captain" else drape
    return dict(cloth=weave("#1b1e25"), armour=worn("#14171c"), helm=worn(sh, .26, .35 if who != "static" else .05, .7, "#8c98a4" if who != "static" else "#ffffff"), pale=worn(HOUSE["static"][4], .30, .05, .6, "#ffffff", .5), minecrest=lac if own or who != "static" else worn("#a3111f", .28, .25, .8, "#ff8f8f", .5), heavy=worn("#252a32", .40, .5, .35, "#8d99a6", .4), mine=lac, trim=tr, dark=mat("#0a0c0f", .6, .2), seal=mat("#23282f", .58, sheen=.3), glove=weave("#171a20", .62, 420, .2), boot=worn("#15181d", .44, .05, .25, "#59636e", .5), sole=mat("#0a0c0f", .7), visor=glass(e), light=lamp(e), bolt=glow("#FFBC18", 1.5), print=weave("#0b0a0c", .8, 420, .2, .1), drape=drape, lining=weave(li, .82, 380, .2, .25, mix(li, "#ffffff", .3), .10), seam=mat("#07080a", .7))
ORDER = ["cloth", "armour", "helm", "pale", "heavy", "minecrest", "mine", "trim", "dark", "seal", "glove", "boot", "sole", "visor", "light", "bolt", "print", "drape", "lining", "seam"]
def surface(n): return next((s for s in ORDER if n.startswith(s)), "heavy")
def mesh_of(key, v, f, n):
    if key in MESH: return MESH[key]
    me = D.meshes.new("s"); f = np.asarray(f, np.int32); w = f.shape[1]; me.vertices.add(len(v)); me.vertices.foreach_set("co", np.asarray(v, np.float32).ravel()); me.loops.add(f.size); me.loops.foreach_set("vertex_index", f.ravel()); me.polygons.add(len(f)); me.polygons.foreach_set("loop_start", np.arange(0, f.size, w, dtype=np.int32)); me.update(calc_edges=True); me.polygons.foreach_set("use_smooth", [True] * len(f))
    if n is not None: me.normals_split_custom_set_from_vertices(n)
    MESH[key] = me; return me
def person(who, at=(0, 0, 0), yaw=0, pose="stand", own=None, s=1, up=None, tilt=(0, 0, 0), parent=None, fine=1.0, over=None):
    """One of the cast. over: one material for the whole figure (a ghost, a silhouette)."""
    P, J = HE.parts(who, pose, fine); k = HE.CAST[who]["k"]; F = Fig(at, yaw, s * k, tilt, up, parent); M = surfaces(who, own); F.J, F.kk, F.who = J, k, who
    for n, (v, f, nn) in P.items():
        m = over(n) if callable(over) else over or M[surface(n)]
        if m is None: continue
        if who == "captain" and own and not over and n in ("drape_cape", "lining_capein"):
            c = len(f) * 76 // 100; F.add(mesh_of((who, pose, fine, n, 0), v, f[:c], nn), m); F.add(mesh_of((who, pose, fine, n, 1), v, f[c:], nn), weave(own["c"], .78, 380, .22, .35, "#ffffff", .10)); continue
        F.add(mesh_of((who, pose, fine, n), v, f, nn), m)
    return F
def seen(who, pose, fine): return (who, pose, fine)
