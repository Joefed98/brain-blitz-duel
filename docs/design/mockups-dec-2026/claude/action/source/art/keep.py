"""The old keep on the ridge, laid course by course from the same hand-cut blocks as the wall and the bridge. Writes ../assets/bastion-hand/keep.bin."""
import os; os.environ["HAND"] = "1"
from hand import *
import numpy as np
r0 = random.Random(4); L = []; dark = []
def ring(x, y, z, R, n, hh, t, a0=0.0, gap=()):
    for i in range(n):
        if i in gap: continue
        a = a0 + math.tau * i / n; L.append((Vector((x + math.cos(a) * (R - t / 2), y + math.sin(a) * (R - t / 2), z + hh / 2)), (t, math.tau * R / n * .985, hh * .97), a))
def tower(x, y, R, h, broken=False):
    n = max(10, int(R * 6.4)); c = int(h / .86)
    for j in range(c): ring(x, y, j * .86, R * (1.0 if j else 1.08), n, .86, .5, (j % 2) * math.pi / n)
    ring(x, y, c * .86, R * 1.16, n, .5, .7); m = max(7, int(R * 4)); ring(x, y, c * .86 + .5, R * 1.16, m * 2, .8, .42, 0, [i for i in range(m * 2) if i % 2] + ([2, 4, 6] if broken else []))
    dark.append((x, y, 0, R * .93, c * .86 + .3)); s = .16 * R
    for j, a in ((c * .62, -1.75), (c * .34, -1.25)): L.append((Vector((x + math.cos(a) * R, y + math.sin(a) * R, j * .86)), (.12, s * 1.3, 1.5), a)); SL.add(len(L) - 1)
SL = set()
for a in ((-6, 0, 1.7, 9), (6.5, 1, 1.9, 8), (0, 3, 2.6, 13), (2.6, 1.5, 1.2, 15.5), (-3.2, 2, 1.3, 10.5), (9.6, 2, 1.4, 6.4, True)): tower(*a)
for j in range(6):
    for i in range(11): L.append((Vector((-6.2 + i * 1.5 + (j % 2) * .75, 0, j * .86 + .43)), (1.47, .9, .84), 0))
for i in range(11): L.append((Vector((-6.2 + i * 1.5, -.1, 5.75)), (.8, .8, .8), 0))
V, N, C = [], [], []; P = [[lin(v) for v in h2r(h)] for h in ("#b9a08c", "#c9b19a", "#d8c1a8", "#c1a893")]; dk = [lin(v) for v in h2r("#3b2f45")]
for k, (c, s, ro) in enumerate(L):
    bm = block(r0, s, 1); M = Matrix.Translation(c) @ Matrix.Rotation(ro, 4, "Z"); col = dk if k in SL else P[r0.randrange(4)]; bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    big = {v: sum((f.normal * f.calc_area() ** 2 for f in v.link_faces), Vector()).normalized() for v in bm.verts}; bmesh.ops.triangulate(bm, faces=bm.faces)
    for f in bm.faces:
        for v in f.verts: V.append(M @ v.co); N.append(M.to_3x3() @ big[v]); C.append(col)
    bm.free()
for x, y, z, R, h in dark:
    for i in range(24):
        a, b = math.tau * i / 24, math.tau * (i + 1) / 24; q = [Vector((x + math.cos(t) * R, y + math.sin(t) * R, w)) for t, w in ((a, 0), (b, 0), (b, h), (a, h))]; n = Vector((math.cos((a + b) / 2), math.sin((a + b) / 2), 0)); top = Vector((x, y, h))
        for t, nn in (((0, 1, 2), n), ((0, 2, 3), n)): [(V.append(q[j]), N.append(nn), C.append([lin(v) for v in h2r("#7d6a68")])) for j in t]
        [(V.append(p), N.append(Vector((0, 0, 1))), C.append([lin(v) for v in h2r("#8a7670")])) for p in (q[3], q[2], top)]
y = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1); V, N, C = [np.array([tuple(q) for q in a], np.float32) for a in (V, N, C)]; np.concatenate([y(V), y(N), C], 1).tofile(ASSETS / "bastion-hand" / "keep.bin"); print("keep", len(V) // 3, "tris")
