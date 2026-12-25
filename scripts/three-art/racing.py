"""
Apex's single-seater (racingRev 6's look, December 2026; display only, never read by a sim).

    python scripts/three-art/racing.py [--check]

The signed mockup's own car (sports_c/car.py, copied from docs/design/mockups-dec-2026/claude/sports/source/blender on
claude/sports-mockups-b-dec22), cut down for a phone by rigged.py. No outside data: every part is lofted in code. Writes
public/3d/racing/racing.glb and src/lib/three/games/racingCar3d.data.ts. +z forward, metres.

COLOR_0 is not a colour: r is the baked occlusion, g the part's index in KIT (racing6Car.ts holds the materials' colours).
"""
import hashlib
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE / "sports_c")]

import rigged as R  # noqa: E402  (first: it brings bpy)
import bmesh  # noqa: E402
import bpy  # noqa: E402
import numpy as np  # noqa: E402

import car  # noqa: E402
import common as C  # noqa: E402
import dress as D  # noqa: E402

KIT = ["carbon", "hole", "wing", "paintw", "halo", "jz_shell", "jz_visor", "jz_gold", "glass", "metal", "rubber", "band", "rim", "nut", "disc"]
BUDGET = dict(paint=3000, pod=1900, hole=260, wing=700, carbon=5600, paintw=1500, halo=520, jz_shell=360, jz_visor=120, jz_gold=300, lamp=40, metal=300, glass=4,
              rubber=560, band=160, rim=620, nut=80, disc=80)
glb = R.Glb()


def build(ms):
    """car.py's own build, stopped before its export: one object a material, hard edges split, occlusion baked. → [Part]"""
    D.reset()
    by = {}
    for m in ms:
        by.setdefault(m.mat, []).append(m)
    objs, W = [], []
    for k, g in by.items():
        m = car.merge(g)
        o = D.to_object(k, m)
        if k in ("carbon", "paintw", "wing"):
            bm = bmesh.new()
            bm.from_mesh(o.data)
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            bm.to_mesh(o.data)
            bm.free()
        o.data.materials.append(D.material(k, car.COL[k], 0.4, 0.0))
        o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons))
        for q in bpy.context.selected_objects:
            q.select_set(False)
        bpy.context.view_layer.objects.active = o
        o.select_set(True)
        bpy.ops.object.shade_smooth_by_angle(angle=np.radians(38))
        objs.append(o)
        W.append((np.asarray(m.v), np.zeros((len(m.v), 1))))
    D.bake_ao(objs, 48, 0.45)
    return R.cut(objs, W, BUDGET, ao=False)


def props(name, parts):
    """`<name>_paint` and `<name>_pod` keep their uv for the livery; the lamp stands alone; the rest is one kit by index."""
    groups = {}
    for q in parts:
        groups.setdefault(q.mat if q.mat in ("paint", "pod", "lamp") else "kit", []).append(q)
    for g, ps in groups.items():
        v, n, uv, _, ao, ix, f = R.join(ps, lambda m: KIT.index(m) if m in KIT else 0)
        col = np.stack([np.floor(ao * 255 + 0.5), ix, np.zeros(len(ix)), np.full(len(ix), 255)], 1)
        glb.prop(f"{name}_{g}", v, n, f, uv=uv if g in ("paint", "pod") else None, colour=col)


props("body", build(car.body()))
props("wheel", build(car.wheel()))
data = glb.bytes()
tag = hashlib.sha256(data).hexdigest()[:10]
ts = f"""/** Apex's car (built in Blender by scripts/three-art/racing.py; display only, never read by a sim). */
export const RACING_CAR_URL = "/3d/racing/racing.glb?v={tag}";
/** The .glb's size in bytes. */
export const RACING_CAR_BYTES = {len(data)};
/** The kit's parts, by the index in COLOR_0's green. */
export const RACING_CAR_KIT = {json.dumps(KIT)} as const;
/** Each prop's bounds (metres, y up, +z forward), read from the exported file. */
export const RACING_CAR_BOUNDS: Readonly<Record<string, {{ min: readonly number[]; max: readonly number[] }}>> = {json.dumps(glb.bounds)};
"""
out = {C.ROOT / "public/3d/racing/racing.glb": data, C.ROOT / "src/lib/three/games/racingCar3d.data.ts": ts.encode()}
if "--check" in sys.argv:
    bad = [str(p) for p, b in out.items() if not p.exists() or p.read_bytes() != b]
    print("FAIL: stale " + ", ".join(bad) if bad else "PASS: Apex's car rebuilds byte for byte")
    sys.exit(1 if bad else 0)
for p, b in out.items():
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_bytes(b)
print(f"racing.glb {len(data)} bytes")
