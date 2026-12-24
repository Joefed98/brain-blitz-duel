"""Speed audit (Dec 2026), report only: draws the "first five minutes" strip from speed-first-five.ts's frames.
   python3 -I scripts/audit-dec-2026/speed-strip.py <frames dir> <out.webp>
"""
import os, sys
from PIL import Image, ImageDraw, ImageFont

src, dst = sys.argv[1], sys.argv[2]
frames = [
    ("1-home.png", "1. Home opens", "usable 0.6 s · 4×: 1.4 s", "live site, 4× and Fast 3G: 10–12 s"),
    ("3-countdown.png", "2. Tap Play → 3-2-1", "1.5 s · 4×: 3.7 s", "the Games code loads first"),
    ("4-live.png", "3. Board playable", "4.4 s · 4×: 6.7–8 s", "sounds at 4×: first 1.2 s, all 4.9 s"),
    ("5-reveal.png", "4. The reveal", "on screen within 0.25 s of the buzzer", "4×: 57–58 fps, nothing moves"),
]
W, pad, cap = 360, 16, 96
ims = [Image.open(os.path.join(src, f)).convert("RGB") for f, *_ in frames]
ims = [i.resize((W, int(i.height * W / i.width)), Image.LANCZOS) for i in ims]
H = max(i.height for i in ims)
out = Image.new("RGB", (pad + len(ims) * (W + pad), pad + 48 + H + cap), (7, 7, 10))
d = ImageDraw.Draw(out)
F = lambda n, b=False: ImageFont.truetype(f"/usr/share/fonts/truetype/dejavu/DejaVuSans{'-Bold' if b else ''}.ttf", n)
d.text((pad, pad), "Joulz: a stranger's first five minutes (local production build, 390×844 @3, normal CPU and 4× slowdown, in a browser)", fill=(245, 245, 247), font=F(18))
for k, (im, (_, t, a, b)) in enumerate(zip(ims, frames)):
    x, y = pad + k * (W + pad), pad + 48
    out.paste(im, (x, y))
    d.text((x, y + H + 10), t, fill=(242, 199, 92), font=F(24, True))
    d.text((x, y + H + 44), a, fill=(245, 245, 247), font=F(16))
    d.text((x, y + H + 68), b, fill=(189, 189, 204), font=F(16))
out.save(dst, "WEBP", quality=80)
print(out.size, os.path.getsize(dst) // 1024, "KB")
