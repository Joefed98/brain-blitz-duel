"""Orbit's craft: a slim, blended-wing ship in bare metal. +y is forward, +z faces us. python art/craft.py glb | look"""
from lib import *
def lerpk(P, y):
    for (y0, *a), (y1, *b) in zip(P, P[1:]):
        if y0 >= y >= y1: t = (y0 - y) / (y0 - y1); t = t * t * (3 - 2 * t) * .35 + t * .65; return [p + (q - p) * t for p, q in zip(a, b)]
    return list(P[-1][1:])
# Stations from the nose back: y, half width, half height, how far the chine is drawn out, how high the spine sits.
ST = [(1.62, .004, .004, 0, -.03), (1.40, .052, .046, .012, -.022), (1.05, .118, .100, .034, -.006), (.62, .172, .142, .060, .006), (.10, .212, .168, .085, .010), (-.40, .238, .176, .070, .004), (-.80, .232, .168, .030, 0), (-.96, .205, .150, .0, 0)]
def ring(y, k=1.0, n=56):
    a, b, c, z0 = lerpk(ST, y); o = []
    for i in range(n): t = math.tau * i / n; cx, s = math.cos(t), math.sin(t); o.append(((a * cx + c * math.copysign(abs(cx) ** 7, cx)) * k, y, z0 + b * (s if s > 0 else s * .62) * k))
    return o
def skin(y0, y1, mat, k=1.0, m=14, n=56, parent=None):
    R = [ring(y0 + (y1 - y0) * j / m, k, n) for j in range(m + 1)]; v = [p for q in R for p in q]; f = [(j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n) for j in range(m) for i in range(n)]; f += [tuple(range(n)), tuple(m * n + i for i in range(n))[::-1]]
    o = mesh(v, f, "skin", mat, True, parent); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); o.data.shade_smooth(); e = o.modifiers.new("es", "EDGE_SPLIT"); e.split_angle = math.radians(40); return o
def slab(P, t0, t1, mat, parent, bev=.006):
    """A flat surface through (x, y) points, thick at the root, thin at the tip."""
    n = len(P); xs = [abs(p[0]) for p in P]; th = lambda x: t0 + (t1 - t0) * (abs(x) - min(xs)) / max(1e-6, max(xs) - min(xs)); o = mesh([(x, y, th(x) / 2) for x, y in P] + [(x, y, -th(x) / 2) for x, y in P], [tuple(range(n)), tuple(range(n, 2 * n))[::-1]] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)], "slab", mat, parent=parent)
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); bevel(o, bev, 2); return o
def craft():
    r = empty(); M1 = Mat("hull", "#d3d9e2", 1, .24); M2 = Mat("hull2", "#98a2b2", 1, .34); DK = Mat("graphite", "#20242d", .7, .42); ED = Mat("edge", "#3b414d", 1, .30); BL = Mat("bell", "#7d828c", 1, .26); CU = Mat("ring", "#b98a5a", 1, .28); GL = Mat("canopy", "#0a0f18", .2, .05, Coat_Weight=1); HOT = Mat("hot", "#d8fbff").emit("#7fe9ff", 9)
    skin(1.40, -.94, DK, .955, 40, parent=r)                                   # the dark frame: every gap in the skin shows it
    for a, b, m in ((1.62, 1.37, ED), (1.355, .93, M1), (.915, .42, M1), (.405, -.10, M2), (-.115, -.56, M1), (-.575, -.80, M2), (-.815, -.955, ED)): skin(a, b, m, parent=r)
    # The spine and its two dark radiator strips; seams along the shoulders.
    for s in (-1, 1):
        for y, l in ((.16, .40), (-.34, .36)): box((.045, l, .012), (s * .105, y, lerpk(ST, y)[1] * .872 + .006), (0, s * .52, 0), DK, .004, parent=r); [box((.043, .006, .014), (s * .105, y - l / 2 + l * (i + .5) / 6, lerpk(ST, y)[1] * .872 + .008), (0, s * .52, 0), M2, 0, parent=r) for i in range(6)]
    box((.050, .92, .030), (0, -.26, .184), mat=M1, bev=.012, parent=r); box((.020, .80, .012), (0, -.26, .201), mat=ED, bev=.003, parent=r)
    # The canopy, long and low, set in a metal frame.
    sphere(1, (0, .80, .108), ED, 5, r, (.088, .245, .062)); sphere(1, (0, .80, .114), GL, 5, r, (.074, .222, .064)); box((.150, .010, .006), (0, .84, .172), mat=ED, bev=.002, parent=r)
    # Wings: cranked deltas, dark along the leading edge, control surfaces parted by a real gap.
    for s in (-1, 1):
        w = empty((0, 0, -.018), (0, s * .05, 0), r); q = lambda P: [(s * x, y) for x, y in P]
        slab(q([(.20, .46), (.30, .22), (.46, -.18), (.80, -.62), (.86, -.80), (.20, -.62)]), .060, .016, M1, w); slab(q([(.20, -.635), (.50, -.715), (.50, -.90), (.20, -.86)]), .052, .032, M2, w); slab(q([(.515, -.72), (.862, -.815), (.862, -.93), (.515, -.905)]), .032, .015, M2, w)
        tube([(s * .205, .50, 0), (s * .305, .235, 0), (s * .465, -.168, 0), (s * .81, -.612, 0), (s * .872, -.80, 0)], .020, ED, 8, w, [1.1, 1.1, 1, .8, .5])
        for x0, y0, x1, y1 in ((.36, .02, .36, -.655), (.56, -.33, .56, -.715)): slab(q([(x0, y0), (x0 + .009, y0 - .01), (x1 + .009, y1), (x1, y1)]), .064 - .05 * (x0 - .2), .064 - .05 * (x0 - .2), DK, w, 0)
        cyl(.020, .30, (s * .868, -.80, 0), (math.pi / 2, 0, 0), ED, 16, .004, parent=w); sphere(.017, (s * .868, -.645, 0), HOT, 3, w)
        # A canted fin over each engine's shoulder.
        f = empty((s * .235, 0, .085), (0, s * (-math.pi / 2 + .42), 0), r); slab([(s * x, y) for x, y in ((0, -.36), (.26, -.74), (.30, -.93), (.02, -.92))], .034, .012, M1, f); tube([(0, -.345, 0), (s * .265, -.735, 0), (s * .305, -.90, 0)], .012, ED, 8, f)
    # One main engine, two small ones beside it.
    X = (-math.pi / 2, 0, 0); lathe([(.150, -.93), (.176, -.945), (.176, -.985), (.140, -1.0)], 56, (0, 0, 0), X, CU, r); bell = [(.105 + .075 * math.sin(i / 12 * 1.45), -.985 - .175 * i / 12) for i in range(13)]; lathe(bell + [(p[0] - .014, p[1]) for p in bell[::-1]], 56, (0, 0, 0), X, BL, r); lathe([(0, -1.05), (.115, -1.05), (.14, -1.09)], 40, (0, 0, 0), X, HOT, r)
    for s in (-1, 1): lathe([(.040, -.90), (.052, -.96), (.058, -1.03), (.048, -1.03), (.040, -.96)], 32, (s * .235, 0, .0), X, BL, r); lathe([(0, -.985), (.044, -.985)], 24, (s * .235, 0, 0), X, HOT, r)
    return r
if __name__ == "__main__":
    if "glb" in sys.argv:
        reset(8); craft(); bpy.ops.export_scene.gltf(filepath=str(ASSETS / "orbit/craft.glb"), export_apply=True, export_yup=False, export_format="GLB"); print("wrote craft.glb", os.path.getsize(ASSETS / "orbit/craft.glb"))
    if "look" in sys.argv: reset(24, "AgX", "AgX - Punchy", .6); world_gradient("#6d8fd8", "#1b2547", "#0a0d1c", .8); sun((.9, 1.2, 1.2), 4.5, "#fff0d8", 3); area((-3, -1, 3), (0, 0, 0), 60, 3, "#7aa8ff"); r = craft(); r.rotation_euler = (-.5, .35, 0); camera((0, 0, 10), (0, 0, 0), ortho=3.1).rotation_quaternion = (1, 0, 0, 0); r.location = (0, -.28, 0); render("orbit/.look.webp", 700, 700)
