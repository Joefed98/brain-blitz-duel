"""Iron Wall's one hand-built style: every material and every cut stone comes from here, so the tanks, the gun, the wall and the bridge are made alike.
   Flat colour, a clean cool shade in the corners, one light line along each edge. No noise, no wear, no photographs. Switched on with HAND=1."""
from lib import *
def h2r(h): return [int(h.lstrip("#")[i:i + 2], 16) for i in (0, 2, 4)]
def blend(a, b, t): return "#" + "".join("%02x" % round(p + (q - p) * t) for p, q in zip(h2r(a), h2r(b)))
SHADE = "#2b2440"
PAL = {"gunpaint": "#6f8a94", "gsteel": "#aab4bc", "gdark": "#2c303c", "track": "#474a57", "rubber": "#30323e", "steel": "#9aa3ad", "dark": "#2c2f3a", "canvas": "#c9a368", "wood": "#a06a3c", "shell": "#5a6672"}
def clay(name, col, metal=0.0, rough=.62, ao=.30, line=.50, foot=None, z1=1.2):
    """The one recipe: a colour, a cool corner shade, a light edge, and (on machines) a clean dusty foot."""
    small = name in ("gunpaint", "gsteel", "gdark", "gbrass", "gred", "shell"); ao = .07 if small else ao; col = PAL.get(name, col); m = Mat(name, col, metal, rough); c = col
    if foot:
        s = m.node("SeparateXYZ"); m.l.new(m.node("NewGeometry").outputs["Position"], s.inputs[0]); c = m.mix(m.ramp(m.math("DIVIDE", s.outputs["Z"], z1, True), [(.05, .55), (.62, 0.0)]), c, foot)
    c = m.mix(m.ramp(m.ao(ao, 8), [(.30, 1.0), (.88, 0.0)]), c, m.mix(.62, c, SHADE)); c = m.mix(m.ramp(m.edges(.0045 if small else .030, 16), [(.035, 0.0), (.10, line)]), c, blend(col, "#fff3d6", .72)); m.set("Base Color", c); return m
def paint(name, a, b, dirt="#c79a63", wear="", z1=1.3, metal=.15): return clay(name, a, .0, .52, .34, .62, None if name == "gunpaint" else "#c79a63", z1)
def plain(name, col, metal=0.0, rough=.6, dust="", k=0): return clay(name, col, .25 if metal > .6 else 0.0, .55, .16, .45)
def stone_mat(name="sand", a="", b="", c=""):
    P = {"sand": ("#b99d74", "#cdb287", "#dcc49a", "#c4a67c"), "bridge": ("#b7a68c", "#cabb9f", "#dacdb2", "#beae93"), "grey": ("#8d8792", "#a19ba4", "#b3adb3", "#969099")}.get(name, ("#8d8792", "#a19ba4", "#b3adb3", "#969099"))
    m = Mat(name, P[1], 0, .82); q = m.node("Attribute", attribute_name="tone").outputs["Fac"]; c = m.ramp(q, [(i / 4, P[i]) for i in range(4)], "CONSTANT"); c = m.mix(m.ramp(m.node("Attribute", attribute_name="soot").outputs["Fac"], [(.30, 0.0), (.75, .72)]), c, "#4a3a44")
    c = m.mix(m.ramp(m.ao(.24, 8), [(.28, 1.0), (.88, 0.0)]), c, m.mix(.60, c, SHADE)); c = m.mix(m.ramp(m.edges(.035, 16), [(.04, 0.0), (.12, .60)]), c, "#fbeccb"); m.set("Base Color", c); return m
def chunk(r, s, n=13):
    """A chiselled boulder: a few flat planes with soft-cut edges."""
    bm = bmesh.new()
    for i in range(n): d = Vector((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, 1))).normalized(); bm.verts.new([d[j] * s[j] * .56 * r.uniform(.88, 1.0) for j in range(3)])
    bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS"); bmesh.ops.dissolve_limit(bm, angle_limit=.34, verts=bm.verts, edges=bm.edges); bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(s) * .055, segments=2, profile=.5, affect="EDGES", clamp_overlap=True); return bm
def block(r, s, seg=3):
    """A hand-cut block: true faces, corners a touch off square, a soft-cut edge all round."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); m = min(s)
    for v in bm.verts: v.co = Vector([v.co[i] * s[i] + r.uniform(-1, 1) * m * .035 for i in range(3)])
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=m * .13, segments=seg, profile=.5, affect="EDGES", clamp_overlap=True); return bm
def stones(L, mat, seed=1, cuts=4, rough=.022, soot=None, name="stones"):
    r = random.Random(seed); V, F, TN, SO = [], [], [], []
    for c, s, ro in L:
        M = Matrix.Translation(c) @ (ro if isinstance(ro, Matrix) else Matrix.Rotation(ro, 4, "Z")); bm = chunk(r, s) if name == "rocks" else block(r, s); bm.verts.index_update(); n0 = len(V); tn = r.random(); so = soot(Vector(c)) if soot else 0
        for v in bm.verts: V.append(M @ v.co); TN.append(tn); SO.append(so)
        F += [[n0 + v.index for v in f.verts] for f in bm.faces]; bm.free()
    o = mesh(V, F, name, mat, True)
    for n, d in (("tone", TN), ("soot", SO)): o.data.attributes.new(n, "FLOAT", "POINT").data.foreach_set("value", d)
    w = o.modifiers.new("wn", "WEIGHTED_NORMAL"); w.keep_sharp = False; w.weight = 80; return o
