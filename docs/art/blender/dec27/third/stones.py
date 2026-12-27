"""Cycles material masters for the crew. Cut the crown and pavilion as staggered triangle courses."""

import sys
from pathlib import Path

sys.path[:0] = [
    str(Path(__file__).resolve().parents[1] / "second"),
    str(Path("scripts/identity-art").resolve()),
]
from render import *
import avatar_build as av
import identity_art as ia

folder = Path(sys.argv[sys.argv.index("--") + 1]) / "materials"
folder.mkdir(exist_ok=True, parents=True)
s.render.resolution_x = s.render.resolution_y = 280
s.cycles.samples = 20
s.view_settings.look = "AgX - High Contrast"
s.cycles.max_bounces = 6
s.cycles.sample_clamp_indirect = 5
s.render.use_persistent_data = True


def clear():
    for o in list(s.objects):
        if o.type == "MESH":
            b.data.objects.remove(o, do_unlink=True)


def save(k):
    s.render.filepath = str(folder / (k + ".png"))
    b.ops.render.render(write_still=True)


def brilliant(n, mats):
    points = []
    faces = []
    for j, (r, h) in enumerate(
        [(0, -0.54), (1.08, -0.12), (1.09, 0.02), (0.815, 0.389), (0.605, 0.561), (0.313, 0.712), (0, 0.763)]
    ):
        for i in range(n):
            a = (i + 0.5 * (j % 2)) * 2 * pi / n + 0.085
            points.append((r * sin(a), r * cos(a) + 0.055, h))
            if j:
                u = (j - 1) * n + i
                v = (j - 1) * n + (i + 1) % n
                faces.extend(
                    [(u, u + n, v), (v, u + n, v + n)] if j % 2 else [(u, u + n, v + n), (u, v + n, v)]
                )
    ob = mesh(points, faces, mats[0])
    for m in mats[1:]:
        ob.data.materials.append(m)
    for i, f in enumerate(ob.data.polygons):
        f.material_index = (i * 7 + i // 5 + i // n) % len(mats)


stones = {
    "ruby": (1, 0.001, 0.012),
    "jade": (0.002, 0.82, 0.123),
    "sapphire": (0.004, 0.092, 1),
    "rose-quartz": (1, 0.08, 0.43),
    "amber": (1, 0.305, 0.006),
    "amethyst": (0.391, 0.007, 1),
    "aquamarine": (0.002, 0.82, 1),
    "obsidian": (0.012, 0.012, 0.038),
    "diamond": (0.39, 0.806, 1),
    "pearl": (1, 0.854, 0.664),
}
if __name__ == "__main__":
    for key, c in stones.items():
        clear()
        if key == "pearl":
            m = av.cut_material(key, ["#FFFDF7", "#FFEFDE", "#F5AACD"])
            ball(0, 0.05, 0, 1.09, 1.09, 0.95, m)
        else:
            dark = key == "obsidian"
            diamond = key == "diamond"
            mats = []
            for i, t in enumerate([0.052, 0.41, 0.127, 0.91, 0.24, 0.038]):
                col = tuple(v * t for v in c)
                if diamond and i == 3:
                    col = (0.98, 0.99, 1)
                if dark and i == 4:
                    col = (0.059, 0.051, 0.109)
                m = mat(
                    key,
                    col,
                    0.94 if dark else 0.28,
                    0.08 if dark else 0.123,
                    0 if dark else 0.79,
                    0.0 if dark else 0.56,
                )
                m.node_tree.nodes.get("Principled BSDF").inputs["IOR"].default_value = (
                    2.42 if diamond else 1.69
                )
                mats.append(m)
            brilliant(19 if diamond else 9 if dark else 13, mats)
            if not dark:
                ball(0, -0.15, 0.04, 0.68, 0.65, 0.26, mat("Inner light", c, 0, 0.14, 2.8))
                ring(0.77, 0.135, 0.041, mat("Girdle", c, 0, 0.15, 5))
        save("gem-" + key)
    for key, m in {
        "chrome": ia.chrome("Chrome"),
        "wireframe": av.wire("Grid"),
        "carbon": av.carbon("Carbon"),
        "holographic": ia.holographic("Foil"),
        "comic-ink": av.comic("Ink"),
        "lightning-core": ia.lightning_core("Core"),
    }.items():
        clear()
        ball(0, 0.06, 0, 1.09, 1.09, 0.908, m)
        save(key)
