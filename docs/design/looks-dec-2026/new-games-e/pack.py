"""Packs the baked parts into the game's pictures: python pack.py <blowfirst out> <stampede out>, from the repo's root."""
import sys
from PIL import Image
wb, st = sys.argv[1:3]; A, B = "public/number/blowfirst", "public/action/stampede"
import os; [os.makedirs(d, exist_ok=True) for d in (A, B)]
def save(im, path, q=82): im.save(path + ".webp", quality=q, method=6, alpha_quality=90)
def get(d, n): return Image.open(f"{d}/{n}.png").convert("RGBA")
def fit(im, w): return im.resize((w, round(w * im.height / im.width)), Image.LANCZOS)
for n in ("empty", "out", "drop0", "drop1", "climb0", "climb1", "half0", "half1", "hot0", "hot1", "jam", "safe"):
    if os.path.exists(f"{wb}/blow-{n}.png"): save(fit(get(wb, "blow-" + n), 352), f"{A}/{n}")
for n, w in (("plate", 200), ("lamp-on", 128), ("lamp-off", 128), ("rack", 520), ("blast", 512), ("cut", 400), ("box", 560)):
    if os.path.exists(f"{wb}/blow-{n}.png"): save(fit(get(wb, "blow-" + n), w), f"{A}/{n}")
# the people and the red walkers on one sheet, seven cells of 112 x 144, feet on the same line
crew = Image.new("RGBA", (112 * 7, 144))
for i, n in enumerate(("run0", "run1", "run2", "run3", "win", "wait", "bot")): im = get(st, "st-" + n); crew.alpha_composite(im, (112 * i, 144 - im.height))
save(crew, f"{B}/crew", 88)
wall = get(st, "st-wall"); save(wall, f"{B}/wall"); print("wall", wall.getbbox())
save(fit(get(st, "st-saw"), 256), f"{B}/saw"); save(get(st, "st-post").crop((8, 0, 56, 192)), f"{B}/post"); save(get(st, "st-road"), f"{B}/road", 80)
save(get(st, "st-sky0").convert("RGB"), f"{B}/sky", 72); save(get(st, "st-sky1").convert("RGB"), f"{B}/sky-loss", 72); save(get(st, "st-box"), f"{B}/box", 82)
