"""python -I picture2d.py <drawn dir> <skeleton.json> <repo>/src/lib/arcade/captain2d: the drawn Captain as shared art. Takes drawn2d.py's
outlines and skeleton.py's joints and writes a file a pose: his layers as Canvas paths (half pixels, 200 to the unit: he stands 400
tall) and the places a scene holds him by. `<pose>.data.ts` is the phone's drawing, `<pose>Large.data.ts` the large picture's."""
import json, os, sys
import numpy as np

drawn, skeleton, out = sys.argv[1:4]
K = json.load(open(skeleton))
os.makedirs(out, exist_ok=True)


def simple(p, tol):
    """Douglas-Peucker on a closed outline."""
    p = np.asarray(p, float)
    if len(p) < 5:
        return p
    far = int(np.argmax(((p - p[0]) ** 2).sum(1)))
    keep = np.zeros(len(p) + 1, bool)
    q = np.vstack([p, p[:1]])
    keep[[0, far, len(p)]] = True
    todo = [(0, far), (far, len(p))]
    while todo:
        a, b = todo.pop()
        if b - a < 2:
            continue
        d, w = q[b] - q[a], q[a + 1:b] - q[a]
        n = np.hypot(*d)
        h = np.abs(d[0] * w[:, 1] - d[1] * w[:, 0]) / n if n > 1e-9 else np.hypot(w[:, 0], w[:, 1])
        i = int(np.argmax(h))
        if h[i] > tol:
            i += a + 1
            keep[i] = True
            todo += [(a, i), (i, b)]
    return q[keep][:-1]


def path(outlines, tol):
    """Relative whole steps of half a pixel: `m x y l dx dy … z` an outline."""
    s = ""
    for o in outlines:
        p = np.rint(simple(o, tol) * 2).astype(int)
        p = p[np.r_[True, (np.diff(p, axis=0) != 0).any(1)]]
        if len(p) < 3:
            continue
        d = np.diff(p, axis=0).ravel()
        s += f"M{p[0][0]} {p[0][1]}l" + "".join(str(v) if v < 0 or not i else f" {v}" for i, v in enumerate(d)) + "z"
    return s


r1 = lambda v: [round(float(x), 1) for x in v]


def places(name, layers):
    if name in K:
        k = K[name]
        grip = lambda s: [k["wr" + s][i] + k["Rhand" + s][0][i] * 0.066 for i in (0, 1)]
        sole = lambda s: [k["an" + s][i] - k["Rfoot" + s][2][i] * 0.10 for i in (0, 1)]
        return dict(handL=r1(grip("L")), handR=r1(grip("R")), soleL=r1(sole("L")), soleR=r1(sole("R")), head=r1(k["hed"][:2]), chest=r1(k["chs"][:2]), hip=r1(k["pel"][:2]))
    return dict(chest=r1(next(l["chs"] for l in layers if "chs" in l)), **{"sack": r1(l["sack"]) for l in layers if "sack" in l})


total = 0
for name in sorted(f[:-5] for f in os.listdir(drawn) if f.endswith(".json") and not f.startswith("small-")):
    parts = name.split("-")
    ident = parts[0] + "".join(p.capitalize() for p in parts[1:])
    for small in (True, False):
        layers = json.load(open(f"{drawn}/{'small-' if small else ''}{name}.json"))
        rows = []
        for l in layers:
            d = path(l["p"], 0.8 if small else 0.5) if l.get("p") else ""
            if d:
                rows.append([l["c"], d] + ([l["glow"], l["blur"]] if l.get("glow") else []))
        pts = np.array([q for l in layers for o in l.get("p") or [] for q in o])
        box = [int(np.floor(pts[:, 0].min())), int(np.floor(pts[:, 1].min())), int(np.ceil(pts[:, 0].max())), int(np.ceil(pts[:, 1].max()))]
        const = ident + ("" if small else "Large")
        body = ",\n".join("    " + json.dumps(r, separators=(",", ":")) + (" /* design-lint-ignore: game art */" ) for r in rows)
        text = f'''/** Captain Joulz drawn in 2D: {name}{"" if small else ", for a large picture"} (written by scripts/three-art/captain/picture2d.py; display only). */
import type {{ CaptainDrawing }} from "../captain2d.renderer";

export const {const}: CaptainDrawing = {{
  name: "{const}",
  box: {json.dumps(box)},
  at: {json.dumps(places(name, layers))},
  layers: [
{body},
  ],
}};
'''
        open(f"{out}/{const}.data.ts", "w").write(text)
        total += len(text)
        print(const, len(rows), "layers", len(text) // 1024, "KB")
print("total", total // 1024, "KB")
