"""
One runner for the studio's pieces (stage 12 A1): reads render-manifest.json, renders a group with its builder, keeps
the masters (WebP, quality 92) and publishes the shipped files.

    <bpy venv>/bin/python scripts/identity-art/render_all.py [--only=<group>[,<group>]] [--piece=<id>] [--samples=N]
    <bpy venv>/bin/python scripts/identity-art/render_all.py --check [--only=…]

Blender as a Python module (bpy 5.3 from PyPI, in a venv outside the repo). Renders run in a session, never in CI:
CI runs captain-rig-check, which proves the published files against the data file and the manifest.

Publishing:
- a group's masters go to its "masters" folder as <id>.webp;
- a piece with "out" is published there (the group's quality);
- a sheet joins frames, each scaled into its "frame" box (the figure's own aspect), side by side, into "out";
- then src/design/art/captainRig.data.ts: each published file's content hash (the URL's ?v=), size and the sheets'
  frame geometry. The app reads only that file; until a piece is approved nothing draws it.

--check renders the group again in memory and compares it with the masters on disk: Cycles on the CPU with a fixed
seed, samples and threads is repeatable to within one level of 255 (the denoiser and thread scheduling move about
0.3 % of channel values by 1), but WebP's blocks turn that into local ripples of up to ~17 levels, so it compares 4 x 4
block averages: a block more than 10 levels off, or the blocks 0.5 levels off on average, fails. Measured 4 Dec 2026:
OpenImageDenoise lands each render on one of a few slightly different results (raw Cycles barely moves; no thread,
sample or denoiser setting removes it), which reaches 6.3 levels on a piece's worst block and 0.41 on average
(Circuit, Confetti Pop, Fireworks); a barely visible change (the polished gold's roughness 0.14 → 0.17) moves its
worst block 24 levels, so the worst-block limit is what catches a real change.
"""
import hashlib
import io
import json
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
ROOT = HERE.parent.parent
MANIFEST = json.loads((HERE / "render-manifest.json").read_text())
DATA = ROOT / "src/design/art/captainRig.data.ts"
MASTER_QUALITY = 92


def args():
    a = sys.argv[1:]
    only = next((x.split("=", 1)[1].split(",") for x in a if x.startswith("--only=")), list(MANIFEST["groups"]))
    piece = next((x.split("=", 1)[1] for x in a if x.startswith("--piece=")), None)
    samples = next((int(x.split("=", 1)[1]) for x in a if x.startswith("--samples=")), None)
    return only, piece, samples, "--check" in a


def render_piece(group, piece, samples):
    # The approved stills use the 3D game rig. Keep the run and dance sheets on their own rig.
    if group["builder"] == "captain" and piece["pose"] in ("ready", "win"):
        from PIL import Image

        frame, stem = {"ready": (1, "ready-b"), "win": (2, "win-a")}[piece["pose"]]
        with tempfile.TemporaryDirectory() as tmp:
            subprocess.run([sys.executable, HERE.parent / "three-art/captain/studio_take.py",
                            tmp, "--portraits", "--png", f"--frames={frame}"], check=True)
            with Image.open(Path(tmp) / f"{stem}.png") as portrait:
                return portrait.convert("RGBA")

    import studio  # noqa: E402 (bpy only once rendering)

    if piece.get("scene", "").startswith("cel5."):  # the shop art build's celebrations (24 Dec 2026)
        import shop_objects

        return shop_objects.render(piece["scene"], samples or shop_objects.samples_of(piece["scene"]))
    w, h = group["size"]
    s = studio.reset(w, h, samples=samples or group["samples"], transparent=group["transparent"])
    if group["builder"] == "captain":
        import captain_rig

        studio.world()
        studio.rig(scale=1.7, target=(0, 0, 0.9))
        captain_rig.build(captain_rig.named_pose(piece["pose"]), unit=0.01)
        studio.ortho_box(captain_rig.BOX, 0.01, origin=(80.0, captain_rig.SOLE_Y))
    else:
        import celebrations

        celebrations.SCENES[piece["scene"]](s)
    from PIL import Image

    with tempfile.TemporaryDirectory() as tmp:
        out = Path(tmp) / "r.png"
        studio.render(out)
        img = Image.open(out)
        img.load()
        return img.convert("RGBA" if group["transparent"] else "RGB")


def webp(img, quality):
    buf = io.BytesIO()
    img.save(buf, "WEBP", quality=quality, method=6)
    return buf.getvalue()


def sheet(frames, box):
    """Frames side by side, each scaled into `box` keeping its aspect, centred."""
    from PIL import Image

    fw, fh = box
    out = Image.new("RGBA", (fw * len(frames), fh), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        sc = min(fw / f.width, fh / f.height)
        g = f.resize((round(f.width * sc), round(f.height * sc)), Image.LANCZOS)
        out.alpha_composite(g, (i * fw + (fw - g.width) // 2, (fh - g.height) // 2))
    return out


BLOCK = 4  # px: compare 4 x 4 block averages (WebP's own blocks turn a 1-level render jitter into local ripples)
BLOCK_MAX = 10.0  # levels of 255: the most any block's average may move (the render's own noise reaches ~6)
# Changed with Joe's approval, 4 Dec 2026 (stage 12 A1: the denoiser's own noise): 0.25 → 0.5.
BLOCK_MEAN = 0.5  # levels: the most the blocks may move on average (the denoiser's own wobble reaches ~0.41)


def same(a, b):
    import numpy as np

    x = np.asarray(a).astype(float)
    y = np.asarray(b.convert(a.mode)).astype(float)
    if x.shape != y.shape:
        return False, "size differs"
    h, w = (x.shape[0] // BLOCK) * BLOCK, (x.shape[1] // BLOCK) * BLOCK

    def blocks(v):
        v = v[:h, :w]
        return v.reshape(h // BLOCK, BLOCK, w // BLOCK, BLOCK, -1).mean(axis=(1, 3))

    d = abs(blocks(x) - blocks(y))
    return d.max() <= BLOCK_MAX and d.mean() <= BLOCK_MEAN, f"worst block {d.max():.2f}, mean {d.mean():.3f} levels"


def write_data():
    """captainRig.data.ts from what is on disk (every published file of the manifest)."""
    lines = []
    files = {}
    sheets = {}
    for g in MANIFEST["groups"].values():
        for p in g["pieces"]:
            if "out" in p:
                files[p["out"]] = p["item"]
        for sh in g.get("sheets", []):
            files[sh["out"]] = Path(sh["out"]).stem
            sheets[Path(sh["out"]).stem] = (sh["frame"], len(sh["frames"]))
    hashes, total = {}, 0
    for path in sorted(files):
        b = (ROOT / path).read_bytes()
        hashes["/" + path.removeprefix("public/")] = hashlib.sha256(b).hexdigest()[:10]
        total += len(b)
    lines.append("// Generated by scripts/identity-art/render_all.py (stage 12 A1): the studio's published renders, each with its")
    lines.append("// content hash (the URL's ?v=). Do not edit.")
    lines.append("export const CAPTAIN_RIG_FILES: Readonly<Record<string, string>> = " + json.dumps(hashes, indent=1) + ";")
    lines.append("/** Each sheet's frame box (width, height in px) and frame count, frames side by side. */")
    lines.append("export const CAPTAIN_RIG_SHEETS: Readonly<Record<string, { frame: readonly [number, number]; frames: number }>> = " + json.dumps({k: {"frame": v[0], "frames": v[1]} for k, v in sheets.items()}) + ";")
    lines.append(f"/** The published files' total size in bytes ({len(hashes)} files). */")
    lines.append(f"export const CAPTAIN_RIG_BYTES = {total};")
    DATA.write_text("\n".join(lines) + "\n")


def main():
    from PIL import Image

    only, one, samples, check = args()
    failed = []
    for name in only:
        g = MANIFEST["groups"][name]
        masters = ROOT / g["masters"]
        masters.mkdir(parents=True, exist_ok=True)
        rendered = {}
        for p in g["pieces"]:
            if one and p["id"] != one:
                continue
            img = render_piece(g, p, samples)
            rendered[p["id"]] = img
            mpath = masters / f"{p['id']}.webp"
            if check:
                ok, why = same(Image.open(io.BytesIO(webp(img, MASTER_QUALITY))), Image.open(mpath))
                print(f"{name}/{p['id']}: {'ok' if ok else 'DIFFERS'} ({why})")
                if not ok:
                    failed.append(f"{name}/{p['id']}")
                continue
            mpath.write_bytes(webp(img, MASTER_QUALITY))
            if "out" in p:
                (ROOT / p["out"]).parent.mkdir(parents=True, exist_ok=True)
                data = webp(img, g.get("quality", 88))
                (ROOT / p["out"]).write_bytes(data)
                print(f"{name}/{p['id']} → {p['out']} ({len(data) / 1024:.1f} KB)")
            else:
                print(f"{name}/{p['id']} → {mpath.relative_to(ROOT)}")
        if check:
            continue
        for sh in g.get("sheets", []):
            frames = [rendered.get(f) or Image.open(masters / f"{f}.webp").convert("RGBA") for f in sh["frames"]]
            data = webp(sheet(frames, sh["frame"]), sh["quality"])
            (ROOT / sh["out"]).parent.mkdir(parents=True, exist_ok=True)
            (ROOT / sh["out"]).write_bytes(data)
            print(f"{name} sheet → {sh['out']} ({len(data) / 1024:.1f} KB)")
    if check:
        print("render_all --check: " + ("FAIL " + ", ".join(failed) if failed else "every piece renders as its master"))
        sys.exit(1 if failed else 0)
    write_data()
    print(f"wrote {DATA.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
