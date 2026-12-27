"""python pack.py <pictures from shoot.cjs> <renders>: WebP for the page, and one sheet of everything."""
import sys, os; from pathlib import Path; from PIL import Image; from concurrent.futures import ThreadPoolExecutor
src, raw = Path(sys.argv[1]), Path(sys.argv[2]); out = Path(__file__).parent.parent / "frames"; out.mkdir(exist_ok=True); G = "decoys storm jump up gold potato still power floor maze ring deflect".split()
def pack(p, q=84): Image.open(p).convert("RGB").save(out / (p.stem + ".webp"), quality=q, method=5); return p.stem
files = [p for p in sorted(src.glob("*.png"))] + [raw / "night-podium.png"]; print(len(list(ThreadPoolExecutor(3).map(pack, [f for f in files if f.exists()]))), "pictures")
w, h, g = 640, 360, 8; s = Image.new("RGB", (3 * w + 4 * g, 12 * (h + g) + g), "#06080f")
for j, k in enumerate(G):
    for i, v in enumerate(("4", "16", "win")):
        p = out / f"{k}-{v}.webp"
        if p.exists(): s.paste(Image.open(p).resize((w, h), Image.LANCZOS), (g + i * (w + g), g + j * (h + g)))
s.save(out.parent / "sheet.webp", quality=82); print("frames", round(sum(p.stat().st_size for p in out.iterdir()) / 1e6, 1), "MB")
