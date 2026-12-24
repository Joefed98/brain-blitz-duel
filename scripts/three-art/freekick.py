"""
Top Bins' players (freekickRev 10's look, December 2026): the outfield body the kicker and the wall share, one head a
look, the keeper, and the four supporters the crowd's atlas is drawn from.

    MH_DATA=<makehuman/data> TEXDIR=<scratch dir> python scripts/three-art/freekick.py [--check]

Every model is the signed mockup's own (sports_c/players.py), rigged and cut down by rigged.py. The body data is
MakeHuman's (github.com/makehumancommunity/makehuman), whose assets are CC0 1.0. Writes public/3d/freekick/freekick.glb,
the five faces' .webp and src/lib/three/games/freekick3d.data.ts.
"""
import io
import json
import os
import sys
from pathlib import Path

# The source's ties fall on the order of a set of names, so the build runs on one fixed order.
if os.environ.get("PYTHONHASHSEED") != "0":
    os.execve(sys.executable, [sys.executable, *sys.argv], {**os.environ, "PYTHONHASHSEED": "0"})

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE / "sports_c")]

import rigged as R  # noqa: E402  (first: it brings bpy)
import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402

import body as B  # noqa: E402
import common as C  # noqa: E402
import dress as D  # noqa: E402
import players as P  # noqa: E402

KIT = ["skin", "band", "shorts", "sock", "shoe", "sole", "hair", "eye", "iris", "glove"]
FACE = (192, 384)
glb = R.Glb()
faces = {}
rigs = {}


def capture(name, build):
    """Runs one of the mockup's own builders, but takes the posed parts instead of its export. → (objects, weights, pose, person)"""
    got = {}

    def assemble(_n, p, pose, fixed, hard=(), textures=None, out="."):
        parts = list(hard) + [(m, p.skin(pose, m.v, m.w)) for m in fixed]
        objs, W = [], []
        for i, (m, v) in enumerate(parts):
            o = D.to_object(f"{m.mat}_{i}", D.M(v, m.f, m.uv, m.w, m.mat))
            o.data.materials.append(D.material(m.mat))
            o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons))
            objs.append(o)
            W.append((np.asarray(v), np.asarray(m.w)))
        got.update(objs=objs, W=W, p=p, pose=pose, tex=(textures or {}).get("skin"))

    keep, P.assemble = P.assemble, assemble
    try:
        build(".")
    finally:
        P.assemble = keep
    print("built", name, flush=True)
    return got


def split_head(parts, p):
    """The skin's own neck-and-face piece and everything on it, apart from the arms and legs."""
    head, rest = [], []
    for q in parts:
        if q.mat in ("hair", "eye", "iris"):
            head.append(q)
        elif q.mat == "skin":
            top = R.fold(q.W)[0][:, 0] < R.BI["upperleg01.L"]
            t = top[q.f].sum(1) >= 2
            for keep, to in ((t, head), (~t, rest)):
                to.append(sub(q, keep))
        else:
            rest.append(q)
    return head, rest


def sub(q, keep):
    s = R.Part(q.mat, q.v, q.f[keep], q.uv, q.W, q.ao)
    s.n = q.n
    return s


# MakeHuman's body texture: where the face and scalp lie (u, v up), and the two patches nobody sees: eye sockets, mouth
FACE_AT = ((0.625, 0.985), (0.145, 0.845))


def face_uv(parts, flat=(0.01, 0.99)):
    """Moves the face's uv into its own small texture; the neck, elsewhere on the body's, takes a plain corner of it."""
    q = next(x for x in parts if x.mat == "skin")
    (u0, u1), (v0, v1) = FACE_AT
    c = q.uv[q.f].mean(1)
    gone = (c[:, 0] < 0.16) & (c[:, 1] > 0.5) & (c[:, 1] < 0.7) | (c[:, 0] > 0.74) & (c[:, 1] < 0.15)
    inside = (c[:, 0] > u0) & (c[:, 0] < u1) & (c[:, 1] > v0) & (c[:, 1] < v1)
    f = q.f[~gone]
    uv = np.clip((q.uv - [u0, v0]) / [u1 - u0, v1 - v0], 0, 1)
    plain = np.setdiff1d(np.unique(f), np.unique(q.f[inside & ~gone]))
    uv[plain] = flat
    q.uv, q.f = uv, f


def face_image(path, look):
    im = Image.open(path).convert("RGB")
    w, h = im.size
    (u0, u1), (v0, v1) = FACE_AT
    im = im.transform(FACE, Image.EXTENT, (u0 * w, (1 - v1) * h, u1 * w, (1 - v0) * h), Image.BICUBIC)
    b = io.BytesIO()
    im.save(b, "WEBP", quality=82, method=6)
    faces[look] = b.getvalue()


def outfield():
    g = capture("hero", lambda o: P.CAST["hero_ready"](o))
    parts = R.cut(g["objs"], g["W"], dict(shirt=1300, shorts=560, skin=1700, sock=320, shoe=320, sole=90, hair=380, eye=40, iris=20, band=120))
    head, rest = split_head(parts, g["p"])
    R.figure_props(glb, "out", g["p"], g["pose"], rest, KIT, bare=("skin",))
    face_uv(head)
    face_image(g["tex"], 4)
    R.figure_props(glb, "head4", g["p"], g["pose"], head, KIT)
    rigs["out"] = g["p"]


def other_head(look):
    """Another face for the wall: the same person as the mockup's, only the head, on the shared body's neck."""
    g = capture(f"head{look}", lambda o: quick(lambda: P.CAST[f"wall{look}"](o)))
    keep = [i for i, o in enumerate(g["objs"]) if o.name.rsplit("_", 1)[0] in ("skin", "hair", "eye", "iris")]
    parts = R.cut([g["objs"][i] for i in keep], [g["W"][i] for i in keep], dict(skin=1000, hair=200, eye=24, iris=12))
    head, _ = split_head(parts, g["p"])
    face_uv(head)
    face_image(g["tex"], look)
    R.figure_props(glb, f"head{look}", g["p"], g["pose"], head, KIT, shift=rigs["out"].head["neck01"] - g["p"].head["neck01"])


def quick(fn):
    P.QUICK, was = True, P.QUICK
    try:
        fn()
    finally:
        P.QUICK = was


def keeper():
    g = capture("keeper", lambda o: P.CAST["keeper_ready"](o))
    parts = R.cut(g["objs"], g["W"], dict(shirt=1100, shorts=440, skin=1000, sock=240, shoe=220, sole=70, hair=220, eye=24, iris=12, glove=440, band=90))
    head, rest = split_head(parts, g["p"])
    face_uv(head)
    face_image(g["tex"], 5)
    R.figure_props(glb, "keep", g["p"], g["pose"], rest, KIT, bare=("skin",))
    R.figure_props(glb, "head5", g["p"], g["pose"], head, KIT)
    rigs["keep"] = g["p"]


def fans():
    """Posed, in one flat-shaded piece each: the part index picks the shirt, trousers, skin or hair colour."""
    for i in range(4):
        got = []
        keep, D.export = D.export, lambda objs, path, draco=False: got.extend(objs)
        try:
            P.CAST[f"fan{i}"](".")
        finally:
            D.export = keep
        v, n, f, c, k = [], [], [], [], 0
        for o in got:
            o.modifiers["thin"].ratio *= 0.6
            dg = R.bpy.context.evaluated_depsgraph_get()
            me = o.evaluated_get(dg).to_mesh()
            me.calc_loop_triangles()
            co = np.array([x.co[:] for x in me.vertices])
            no = np.array([x.vector[:] for x in me.corner_normals])
            lv = np.array([x.vertex_index for x in me.loops])
            v.append(co[lv]), n.append(no)
            f.append(np.array([t.loops[:] for t in me.loop_triangles]) + k)
            col = np.zeros((len(lv), 4), np.uint8)
            col[:, 0] = 255
            col[:, 1] = ["shirt", "pants", "skin", "hair"].index(o.name.split(".")[0])
            col[:, 3] = 255
            c.append(col)
            k += len(lv)
        glb.prop(f"fan{i}", np.concatenate(v), np.concatenate(n), np.concatenate(f), colour=np.concatenate(c))


outfield()
for i in (0, 1, 2, 3):
    other_head(i)
keeper()
fans()

data = glb.bytes()
rig = {k: R.rig_data(p) for k, p in rigs.items()}
out = C.ROOT / "public" / "3d" / "freekick"
bad = []
for look, b in sorted(faces.items()):
    f = out / f"face{look}.webp"
    if "--check" in sys.argv:
        if not f.exists() or f.read_bytes() != b:
            bad.append(f.name)
    else:
        out.mkdir(parents=True, exist_ok=True)
        f.write_bytes(b)
    print(f"face{look}.webp {len(b)} bytes")
import hashlib  # noqa: E402

h = hashlib.sha256(b"".join(faces[k] for k in sorted(faces))).hexdigest()[:10]
C.write_outputs(
    "freekick",
    data,
    f'/** The six faces, by look (4 the kicker, 5 the keeper). */\nexport const FREEKICK_3D_FACES: readonly string[] = {json.dumps([f"/3d/freekick/face{k}.webp?v={h}" for k in sorted(faces)])};\n'
    f"/** What the `kit` props' part index (COLOR_0's green) means. */\nexport const FREEKICK_3D_KIT: readonly string[] = {json.dumps(KIT)};\n"
    "/** The skeletons, for athleteRig.ts: each bone's rest head (metres), each hand's finger and palm directions. */\n"
    f"export const FREEKICK_3D_RIG = {json.dumps(rig, sort_keys=True)};\n",
)
if bad:
    print(f"FAIL three-art freekick: differs {bad}")
    sys.exit(1)
