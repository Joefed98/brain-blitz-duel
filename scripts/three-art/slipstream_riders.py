"""
Slipstream's riders, bike, bell judge and supporters (slipstreamRev 2's look, December 2026; display only, never read by
a sim).

    MH_DATA=<makehuman/data> TEXDIR=<scratch dir> python scripts/three-art/slipstream_riders.py [--check]

Every model is the signed mockup's own (sports_c/riders.py, gear.py, players.py), rigged and cut down by rigged.py: one
rider the five rivals share, their five painted skinsuits, one track bike in the pieces that turn, the judge, and the four
supporters the crowd's cards are drawn from. The body data is MakeHuman's (github.com/makehumancommunity/makehuman),
whose assets are CC0 1.0. Writes public/3d/slipstream/riders.glb, the five suits' .webp and
src/lib/three/games/slipstreamRiders3d.data.ts.

COLOR_0 is not a colour: r is the baked occlusion, g the part's index in KIT.
"""
import hashlib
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

import common as C  # noqa: E402
import dress as D  # noqa: E402
import gear as G  # noqa: E402
import players as P  # noqa: E402
import riders as S  # noqa: E402

KIT = ["skin", "glove", "sock", "trim", "shoe", "sole", "helmet", "visor", "shirt", "pants", "belt", "hair", "frame", "carbon", "tape", "tyre", "disc", "chrome"]
glb = R.Glb()


def dressed(p, pose, parts, budget):
    D.reset()
    objs, W = [], []
    for i, m in enumerate(parts):
        v = p.skin(pose, m.v, m.w)
        o = D.to_object(f"{m.mat}_{i}", D.M(v, m.f, m.uv, m.w, m.mat))
        o.data.materials.append(D.material(m.mat))
        o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons))
        objs.append(o)
        W.append((np.asarray(v), np.asarray(m.w)))
    return R.cut(objs, W, budget)


def person(name, p, pose, parts, budget, own):
    """`own`: the part that keeps its uv for a painted texture; the rest is one kit by index."""
    cut = dressed(p, pose, parts, budget)
    for g, ps in ((own, [q for q in cut if q.mat == own]), ("kit", [q for q in cut if q.mat != own])):
        if not ps:
            continue
        v, n, uv, W, ao, ix, f = R.join(ps, lambda m: KIT.index(m) if m in KIT else 0)
        j, w = R.fold(W)
        v, n = R.unpose(p, pose, v, n, j, w)
        c = np.zeros((len(v), 4), np.uint8)
        c[:, 0] = np.round(ao.clip(0, 1) * 31) * 255 // 31
        c[:, 1], c[:, 3] = ix, 255
        glb.prop(f"{name}_{g}", v, n, f, uv if g == own else None, c, j, w)


def bike():
    """gear.py's bike in the pieces that turn, each in the bike's own frame at a crank angle of 0."""
    ms, _ = G.bike(0)
    b = {k: np.array(v, float) for k, v in G.BIKE.items() if not np.isscalar(v)}
    groups = dict(frame=[], rear=[], front=[], crank=[])
    for m in ms:
        # Whole connected pieces, by where they sit: round an axle, round the bottom bracket, or fixed.
        parent = list(range(len(m.v)))

        def find(i):
            while parent[i] != i:
                parent[i] = parent[parent[i]]
                i = parent[i]
            return i

        for f in m.f:
            for a in f[1:]:
                parent[find(a)] = find(f[0])
        root = np.array([find(i) for i in range(len(m.v))])
        for r in np.unique(root):
            sel = root == r
            v = m.v[sel]
            mid = (v.min(0) + v.max(0)) / 2
            far = lambda c, v=v: np.hypot(v[:, 1] - c[1], v[:, 2] - c[2]).max()
            g = "frame"
            if m.mat in ("tyre", "disc") or (m.mat == "carbon" and np.allclose(mid[1:], b["front"][1:], atol=0.02)):
                g = "rear" if mid[2] < 0 else "front"
            elif far(b["bb"]) < 0.21 and m.mat in ("carbon", "chrome"):
                g = "crank"
            ix = {int(k): i for i, k in enumerate(np.flatnonzero(sel))}
            fs = [[ix[i] for i in f] for f in m.f if root[f[0]] == r]
            groups[g].append(D.M(v, fs, None, np.zeros((len(v), 1)), m.mat))
    # The rear disc is turned again with fewer sides: thinning the mockup's fine one pulls it off its round rim.
    groups["rear"] = [m for m in groups["rear"] if m.mat != "disc"] + [
        G.lathe([(0.0, 0.034 * k), (0.05, 0.026 * k), (0.335 - 0.018, 0.010 * k)], b["rear"], np.array([1.0, 0, 0]), "disc", 30) for k in (1, -1)
    ]
    budget = dict(frame=dict(frame=900, carbon=520, tape=80, chrome=60), rear=dict(tyre=280, disc=200), front=dict(tyre=280, disc=700, carbon=60), crank=dict(chrome=220, carbon=360))
    for g, parts in groups.items():
        by = {}
        for m in parts:
            by.setdefault(m.mat, []).append(m)
        D.reset()
        objs, W = [], []
        for k, q in by.items():
            m = G.join(q)
            o = D.to_object(f"{k}_0", m)
            o.data.materials.append(D.material(k))
            o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons))
            objs.append(o)
            W.append((np.asarray(m.v), np.zeros((len(m.v), 1))))
        cut = R.cut(objs, W, budget[g], ao=False)
        v, n, _, _, _, ix, f = R.join(cut, lambda m: KIT.index(m))
        c = np.zeros((len(v), 4), np.uint8)
        c[:, 0], c[:, 1], c[:, 3] = 255, ix, 255
        glb.prop(f"bike_{g}", v, n, f, colour=c)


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
            me = o.evaluated_get(R.bpy.context.evaluated_depsgraph_get()).to_mesh()
            me.calc_loop_triangles()
            co, lv = np.array([x.co[:] for x in me.vertices]), np.array([x.vertex_index for x in me.loops])
            v.append(co[lv]), n.append(np.array([x.vector[:] for x in me.corner_normals]))
            f.append(np.array([t.loops[:] for t in me.loop_triangles]) + k)
            col = np.zeros((len(lv), 4), np.uint8)
            col[:, 0], col[:, 1], col[:, 3] = 255, ["shirt", "pants", "skin", "hair"].index(o.name.split(".")[0]), 255
            c.append(col)
            k += len(lv)
        glb.prop(f"fan{i}", np.concatenate(v), np.concatenate(n), np.concatenate(f), colour=np.concatenate(c))


rp, rparts = S.rider()
S.back_patch(next(m for m in rparts if m.mat == "suit"))
person("rider", rp, S.ride(20), rparts, dict(suit=1700, skin=620, glove=420, sock=160, trim=200, shoe=300, sole=70, helmet=520, visor=140), "suit")
jp, jparts = S.judge()
person("judge", jp, S.JUDGE, jparts, dict(shirt=700, pants=520, skin=900, trim=90, belt=60, shoe=200, sole=50, hair=260), "suit")
bike()
fans()
suits = {}
for k in S.RIVALS:
    b = io.BytesIO()
    Image.open(S.suit_rival(rp, k)).convert("RGB").resize((512, 512), Image.LANCZOS).save(b, "WEBP", quality=74, method=6)
    suits[k] = b.getvalue()
    print(f"suit-{k}.webp {len(suits[k])} bytes")

data = glb.bytes()
tag, st = hashlib.sha256(data).hexdigest()[:10], hashlib.sha256(b"".join(suits.values())).hexdigest()[:10]
rig = {"rider": R.rig_data(rp), "judge": R.rig_data(jp)}
ts = f"""/** Slipstream's riders, bike, judge and supporters (built in Blender by scripts/three-art/slipstream_riders.py; display only, never read by a sim). */
export const SLIPSTREAM_RIDERS_URL = "/3d/slipstream/riders.glb?v={tag}";
/** The .glb's size in bytes. */
export const SLIPSTREAM_RIDERS_BYTES = {len(data)};
/** The rivals' painted skinsuits, in the sim's order (1 to 5). */
export const SLIPSTREAM_SUITS: readonly string[] = {json.dumps([f"/3d/slipstream/suit-{k}.webp?v={st}" for k in suits])};
/** What a kit prop's part index (COLOR_0's green) means. */
export const SLIPSTREAM_KIT: readonly string[] = {json.dumps(KIT)};
/** Each prop's bounds (metres, y up, +z forward), read from the exported file. */
export const SLIPSTREAM_RIDERS_BOUNDS: Readonly<Record<string, {{ min: readonly number[]; max: readonly number[] }}>> = {json.dumps(glb.bounds)};
/** The skeletons, for athleteRig.ts: each bone's rest head (metres), each hand's finger and palm directions. */
export const SLIPSTREAM_RIG = {json.dumps(rig, sort_keys=True)};
"""
out = {C.ROOT / "public/3d/slipstream/riders.glb": data, C.ROOT / "src/lib/three/games/slipstreamRiders3d.data.ts": ts.encode()}
out.update({C.ROOT / f"public/3d/slipstream/suit-{k}.webp": b for k, b in suits.items()})
if "--check" in sys.argv:
    bad = [p.name for p, b in out.items() if not p.exists() or p.read_bytes() != b]
    print("FAIL: stale " + ", ".join(bad) if bad else "PASS: Slipstream's riders rebuild byte for byte")
    sys.exit(1 if bad else 0)
for p, b in out.items():
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_bytes(b)
print(f"riders.glb {len(data)} bytes")
