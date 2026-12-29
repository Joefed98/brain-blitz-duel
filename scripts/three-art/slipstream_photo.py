"""
Slipstream's photo-finish strips (the performance box; display only): the line and the wheels, cropped from the game's own
finishes as looks-stills.ts takes them.

    bun scripts/shots/looks-stills.ts slipstream --out=<dir> --sizes=390x844 --only=photowin,photoout,photoclock --scale=3
    python scripts/three-art/slipstream_photo.py <dir>

Writes public/3d/slipstream/photo.webp: won, outsprinted and out of time, one above the other.
"""
import sys
from pathlib import Path

from PIL import Image

W, H = 576, 132
out = Image.new("RGB", (W, H * 3))
for i, (name, x, y) in enumerate((("photowin", 128, 614), ("photoout", 126, 622), ("photoclock", 0, 420))):
    im = Image.open(Path(sys.argv[1]) / f"{name}-390x844.png").convert("RGB")
    out.paste(im.crop((x * 3, y * 3, x * 3 + 780, y * 3 + 179)).resize((W, H), Image.LANCZOS), (0, H * i))
to = Path(__file__).resolve().parents[2] / "public/3d/slipstream/photo.webp"
out.save(to, "WEBP", quality=72, method=6)
print(to.stat().st_size, "bytes")
