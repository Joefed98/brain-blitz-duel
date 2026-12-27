"""
The trophy, medal, podium, award and Captain Joulz renders into the app (S5 lane E, PR C).

    python scripts/identity-art/publish_trophies.py <renders dir> [--close=bolts|gauge] [--check] [--awards-only | --captain-only]

Reads <renders>/trophy/trophy-<kind>.png, medal/medal-<metal>.png, podium/podium-<place>.png, award/award-*.png and
the signed Cycles portraits in docs/design/captain-shop-dec26/joe. Copies those WebPs
without a second lossy encode and writes the other renders as WebP (quality 88):

    public/identity/trophies/<bronze|silver|gold|championship>.webp   the approved boxes (TROPHY_BOX), 2x the draw width
    public/identity/medals/<gold|silver|bronze>.webp                   MEDAL_BOX, 128 px wide (2x the largest, 64)
    public/identity/podium/<1|2|3>.webp                                the wide block, 640 px wide (2x the widest draw, 320)
    public/identity/awards/<fastest|perfect|comeback|close>.webp       the round medallions, 96 px
    public/identity/captain/<ready|win>.webp                           300 x 400, 2x the largest draw (150 px wide)

and src/design/art/trophyArt.data.ts: each file's content hash (the URL's ?v=), the podium blocks' pixel sizes and the
files' total size. --check rebuilds everything in memory and fails if anything on disk differs. The So Close award is
published only when --close is given (Joe picks it from two options). --awards-only (stage 12 A4, 6 Dec 2026: the
medallions to the badges' standard, trophy_build.py --award=colour, Joe's pick B) publishes only <renders>/award/ and
takes every other piece's bytes from its published file, unchanged.
"""
import hashlib
import io
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent.parent
OUT = ROOT / "public/identity"
DATA = ROOT / "src/design/art/trophyArt.data.ts"
PODIUM_W = 640
# award id (podiumAwards.ts) -> the approved option's render
AWARD_FILES = {"fastest": "award-fastest-a", "perfect": "award-perfectionist-a", "comeback": "award-comeback-b"}
QUALITY = 75 if "--competition" in sys.argv else 88
PORTRAITS = ROOT / "docs/design/captain-shop-dec26/joe"
CAPTAIN_FILES = {"ready": "ready-b.webp", "win": "win-a.webp"}


def encode(img):
    buf = io.BytesIO()
    img.convert("RGBA").save(buf, "WEBP", quality=QUALITY, method=6)
    return buf.getvalue()


def main():
    args = sys.argv[1:]
    src = Path(next(a for a in args if not a.startswith("--")))
    check = "--check" in args
    close = next((a.split("=", 1)[1] for a in args if a.startswith("--close=")), None)
    awards = dict(AWARD_FILES)
    if close:
        awards["close"] = f"award-close-{close}"
    files, tables, sizes = {}, {k: {} for k in ("trophies", "medals", "podium", "awards", "captain")}, {}

    def put(kind, name, img):
        put_bytes(kind, name, encode(img))

    def put_bytes(kind, name, data):
        files[OUT / kind / f"{name}.webp"] = data
        tables[kind][name] = hashlib.sha256(data).hexdigest()[:10]

    captain_only = "--captain-only" in args
    if captain_only or "--awards-only" in args:
        def put_published(kind, name):
            data = (OUT / kind / f"{name}.webp").read_bytes()
            files[OUT / kind / f"{name}.webp"] = data
            tables[kind][name] = hashlib.sha256(data).hexdigest()[:10]
            return data

        for k in ("bronze", "silver", "gold", "championship"):
            put_published("trophies", k)
        for m in ("gold", "silver", "bronze"):
            put_published("medals", m)
        for p in (1, 2, 3):
            im = Image.open(io.BytesIO(put_published("podium", str(p))))
            sizes[str(p)] = im.size
        for pose in ("ready", "win"):
            if captain_only:
                put_bytes("captain", pose, (PORTRAITS / CAPTAIN_FILES[pose]).read_bytes())
            else:
                put_published("captain", pose)
        if captain_only and not close:
            put_published("awards", "close")
        for aid, stem in awards.items():
            if captain_only:
                put_published("awards", aid)
            else:
                put("awards", aid, Image.open(src / "award" / f"{stem}.png"))
        return write(files, tables, sizes, check)
    for k in ("bronze", "silver", "gold", "championship"):
        put("trophies", k, Image.open(src / "trophy" / f"trophy-{k}.png"))
    for m in ("gold", "silver", "bronze"):
        put("medals", m, Image.open(src / "medal" / f"medal-{m}.png"))
    for p in (1, 2, 3):
        im = Image.open(src / "podium" / f"podium-{p}.png").convert("RGBA")
        h = round(im.height * PODIUM_W / im.width)
        im = im.resize((PODIUM_W, h), Image.LANCZOS)
        sizes[str(p)] = (PODIUM_W, h)
        put("podium", str(p), im)
    for aid, stem in awards.items():
        put("awards", aid, Image.open(src / "award" / f"{stem}.png"))
    for pose in ("ready", "win"):
        put_bytes("captain", pose, (PORTRAITS / CAPTAIN_FILES[pose]).read_bytes())
    write(files, tables, sizes, check)


def write(files, tables, sizes, check):
    lines = [
        "// Generated by scripts/identity-art/publish_trophies.py (S5 lane E, PR C): the trophy, medal, podium, award and",
        "// Captain Joulz renders in public/identity/<folder>/<name>.webp, each with its content hash (the URL's ?v=). Do not edit.",
    ]
    for kind, name in (("trophies", "TROPHY_ART"), ("medals", "MEDAL_ART"), ("podium", "PODIUM_ART"), ("awards", "AWARD_ART"), ("captain", "CAPTAIN_RENDER_ART")):
        body = ", ".join(f'"{k}": "{h}"' for k, h in sorted(tables[kind].items()))
        lines.append(f"export const {name}: Readonly<Record<string, string>> = {{ {body} }};")
    body = ", ".join(f'"{k}": [{w}, {h}]' for k, (w, h) in sorted(sizes.items()))
    lines.append(f"/** The podium blocks' pixel sizes (width, height), so the app can keep each one's proportions. */")
    lines.append(f"export const PODIUM_ART_SIZE: Readonly<Record<string, readonly [number, number]>> = {{ {body} }};")
    total = sum(len(b) for b in files.values())
    lines.append(f"/** The files' total size in bytes ({len(files)} files). */")
    lines.append(f"export const TROPHY_ART_BYTES = {total};")
    text = "\n".join(lines) + "\n"
    if check:
        bad = [str(p) for p, b in files.items() if not p.exists() or p.read_bytes() != b]
        if DATA.read_text() != text:
            bad.append(str(DATA))
        if bad:
            print("FAIL publish_trophies --check:", len(bad), "differ, e.g.", bad[:3])
            sys.exit(1)
        print(f"PASS publish_trophies --check: {len(files)} files and the data file match")
        return
    for p, b in files.items():
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_bytes(b)
    DATA.write_text(text)
    for p, b in sorted(files.items()):
        print(f"{p.relative_to(ROOT)}  {len(b) / 1024:.1f} KB")
    print(f"{len(files)} files, {total / 1024:.0f} KB, {DATA.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
