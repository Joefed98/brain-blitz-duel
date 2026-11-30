"""Export the composed before / after pictures as WebP into docs/graphics-mockups/renders/ (phone at full size, computer
screens at 1600 px wide). Mock-up tooling only.   python export.py <workdir> <game: pool|curling> [more games...]"""
import sys, os
from PIL import Image
wd = sys.argv[1]; out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../docs/graphics-mockups/renders")
os.makedirs(out, exist_ok=True)
for g in sys.argv[2:]:
    for dev in ("phone", "desktop"):
        for ba in ("before", "after"):
            src = f"{wd}/{g}/{g}-{dev}-{ba}.png"
            if not os.path.exists(src): continue
            im = Image.open(src).convert("RGB")
            if dev == "desktop": im = im.resize((1600, int(im.height * 1600 / im.width)), Image.LANCZOS)
            dst = f"{out}/{g}-{dev}-{ba}.webp"; im.save(dst, "WEBP", quality=84, method=6)
            print(dst, os.path.getsize(dst) // 1024, "KB", im.size)
