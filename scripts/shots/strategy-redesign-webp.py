"""Strategy redesign gallery: turns the shot script's PNG frames into WebP stills and animated WebP clips.

    python3 -I scripts/shots/strategy-redesign-webp.py <frames dir> <out dir>
    python3 -I scripts/shots/strategy-redesign-webp.py --art <png dir> <out dir>

<frames dir>/stills/*.png become <out>/<name>.webp (quality 88); each <frames dir>/clips/<name>/ becomes
<out>/<name>.webp, animated at its frames' rate (10 or 12 a second, read from the name), quality 70, looping.
Needs Pillow. Deterministic for the same frames.
"""
import os
import sys
from PIL import Image

if sys.argv[1] == "--art":
    # Round 2's exported art: every PNG to a WebP of the same name, transparency kept, lossless for the small sprites.
    src, out = sys.argv[2], sys.argv[3]
    os.makedirs(out, exist_ok=True)
    for name in sorted(os.listdir(src)):
        if name.endswith(".png"):
            im = Image.open(os.path.join(src, name))
            big = im.size[0] * im.size[1] > 600_000
            im.save(os.path.join(out, name[:-4] + ".webp"), "WEBP", quality=90 if big else 100, lossless=not big, method=6)
    print(f"wrote art to {out}")
    sys.exit(0)

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
FPS = {"tilt-a-lean": 12, "tilt-b-lean": 12}

stills = os.path.join(src, "stills")
for name in sorted(os.listdir(stills)):
    if name.endswith(".png"):
        Image.open(os.path.join(stills, name)).convert("RGB").save(
            os.path.join(out, name[:-4] + ".webp"), "WEBP", quality=88, method=6)

clips = os.path.join(src, "clips")
if os.path.isdir(clips):
    for clip in sorted(os.listdir(clips)):
        files = sorted(f for f in os.listdir(os.path.join(clips, clip)) if f.endswith(".png"))
        frames = [Image.open(os.path.join(clips, clip, f)).convert("RGB") for f in files]
        ms = round(1000 / FPS.get(clip, 10))
        durations = [ms] * len(frames)
        durations[-1] = 1500  # hold the last frame (RUN BANKED) before the loop
        frames[0].save(os.path.join(out, clip + "-anim.webp"), "WEBP", save_all=True, append_images=frames[1:],
                       duration=durations, loop=0, quality=70, method=4)
print(f"wrote {len(os.listdir(out))} files to {out}")
