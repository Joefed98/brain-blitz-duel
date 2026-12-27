"""python pack.py <pictures from shoot.cjs> <renders>: WebP for the page, one sheet of everything, and what the sofa check measured."""
import sys, json; from pathlib import Path; from PIL import Image; from concurrent.futures import ThreadPoolExecutor
src, raw = Path(sys.argv[1]), Path(sys.argv[2]); here = Path(__file__).parent; out = here.parent / "frames"; out.mkdir(exist_ok=True); G = "storm decoys jump up brink gold bluff potato still sky floor maze ring deflect".split()
def pack(p, q=84): Image.open(p).convert("RGB").save(out / (p.stem + ".webp"), quality=q, method=5); return p.stem
files = [p for p in sorted(src.glob("*.png"))] + [raw / "night-podium.png"]; print(len(list(ThreadPoolExecutor(3).map(pack, [f for f in files if f.exists()]))), "pictures")
w, h, g = 640, 360, 8; s = Image.new("RGB", (3 * w + 4 * g, 15 * (h + g) + g), "#06080f")
for j, k in enumerate([*G, "score"]):
    for i, v in enumerate(("4", "16", "win") if k != "score" else ("4", "16", "podium")):
        p = out / (f"{k}-{v}.webp" if v != "podium" else "night-podium.webp")
        if p.exists(): s.paste(Image.open(p).resize((w, h), Image.LANCZOS), (g + i * (w + g), g + j * (h + g)))
s.save(out.parent / "sheet.webp", quality=82); Image.open(raw / "brink-win.png").convert("RGB").save(out / "hero.webp", quality=84, method=5)
J = {}
for k in G:
    d = json.loads((raw / f"{k}-16-sofa.json").read_text()); a, b, c = (min(d, key=lambda n: d[n][q]) for q in ("h", "seen", "de")); J[k] = dict(n=len(d), h=d[a]["h"], hWho=a, seen=d[b]["seen"], seenWho=b, de=d[c]["de"], deWho=c); print(k, J[k])
(here / "sofa.json").write_text(json.dumps(J, indent=1) + "\n"); print("frames", round(sum(p.stat().st_size for p in out.iterdir()) / 1e6, 1), "MB")
