"""The felt: a fine woven nap (warp and weft threads with a little loose fibre), written as a tiling grey picture. python3 weave.py"""
import numpy as np
from PIL import Image
n = 512
r = np.random.default_rng(22)
def along(a, k, axis):  # smear noise along the thread, wrapping so the tile repeats
    f = np.fft.fft(a, axis=axis); t = np.zeros(n); t[:k] = 1 / k; s = [1, 1]; s[axis] = n
    return np.real(np.fft.ifft(f * np.fft.fft(t).reshape(s), axis=axis))
def norm(a): return (a - a.mean()) / a.std()
warp = norm(along(r.standard_normal((n, n)), 9, 0)); weft = norm(along(r.standard_normal((n, n)), 9, 1))
y, x = np.mgrid[0:n, 0:n]
over = ((x // 2 + y // 2) % 2) * 2 - 1          # which thread is on top, a 2 px plain weave
fibre = norm(along(along(r.standard_normal((n, n)), 3, 0), 3, 1))
big = np.real(np.fft.ifft2(np.fft.fft2(r.standard_normal((n, n))) * np.exp(-((np.hypot(np.fft.fftfreq(n)[:, None], np.fft.fftfreq(n)[None]) * 46) ** 2))))
v = np.where(over > 0, warp, weft) * 0.62 + over * 0.42 + fibre * 0.42 + norm(big) * 0.34
g = np.clip(128 + v * 21, 0, 255).astype("uint8")
Image.fromarray(g).save("weave.png", optimize=True)
