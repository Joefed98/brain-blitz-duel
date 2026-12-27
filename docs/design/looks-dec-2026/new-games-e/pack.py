"""Packs the baked parts into the game's pictures: python pack.py <blowfirst out> <stampede out>, from the repo's root."""
import sys
from PIL import Image, ImageEnhance
wb, st = sys.argv[1:3]; A, B = "public/number/blowfirst", "public/action/stampede"
import os; [os.makedirs(d, exist_ok=True) for d in (A, B)]
def save(im, path, q=82): im.save(path + ".webp", quality=q, method=6, alpha_quality=90)
def get(d, n): return Image.open(f"{d}/{n}.png").convert("RGBA")
def fit(im, w): return im.resize((w, round(w * im.height / im.width)), Image.LANCZOS)
for n in ("empty", "out", "drop0", "drop1", "climb0", "climb1", "half0", "half1", "hot0", "hot1", "jam", "safe"):
    # The charge's colour says which way a bomb goes, so it is pushed well apart from the others.
    if os.path.exists(f"{wb}/blow-{n}.png"): im = fit(get(wb, "blow-" + n), 352); save(ImageEnhance.Color(im).enhance(1.75) if n[-1] in "01" else im, f"{A}/{n}")
def fire(im):
    """The blast in the crate's own yellow and orange: the pink of the bake's light taken out, its white heart kept."""
    r, g, b, a = im.split()
    return Image.merge("RGBA", (r.point(lambda v: min(255, int(v * 1.06))), Image.blend(g, r, 0.1), b.point(lambda v: int(255 * (v / 255) ** 2.1)), a))


for n, w in (("plate", 200), ("lamp-on", 128), ("lamp-off", 128), ("rack", 520), ("blast", 512), ("cut", 400), ("box", 560)):
    if os.path.exists(f"{wb}/blow-{n}.png"): im = fit(get(wb, "blow-" + n), w); save(fire(im) if n == "blast" else im, f"{A}/{n}")
# the people and the red walkers on one sheet, seven cells of 112 x 144, feet on the same line
crew = Image.new("RGBA", (112 * 7, 144))
for i, n in enumerate(("run0", "run1", "run2", "run3", "win", "wait", "bot")): im = get(st, "st-" + n); crew.alpha_composite(im, (112 * i, 144 - im.height))
save(crew, f"{B}/crew", 88)
wall = get(st, "st-wall"); save(wall, f"{B}/wall"); print("wall", wall.getbbox())
save(fit(get(st, "st-saw"), 256), f"{B}/saw"); save(get(st, "st-post").crop((8, 0, 56, 192)), f"{B}/post"); save(get(st, "st-road"), f"{B}/road", 80)
save(get(st, "st-sky0").convert("RGB"), f"{B}/sky", 72); save(get(st, "st-sky1").convert("RGB"), f"{B}/sky-loss", 72); [save(fit(get(st, f"st-rock{i}"), 416), f"{B}/rock{i}", 80) for i in range(4)]; save(get(st, "st-box"), f"{B}/box", 82)
