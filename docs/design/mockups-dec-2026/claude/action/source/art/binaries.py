"""Packs the valley's ground and plants as raw floats for the 3D look (three.js axes: x, up, -y)."""
import numpy as np
from pathlib import Path
O = Path(__file__).resolve().parent.parent / "assets" / "bastion"; Z = np.load(O / "valley.npz"); F = np.load(O / "foliage.npz")
yup = lambda a: np.stack([a[..., 0], a[..., 2], -a[..., 1]], -1)
g = np.concatenate([yup(np.stack([Z["x"], Z["y"], Z["z"]], -1)), np.stack([Z["u"], Z["v"]], -1)], -1).astype(np.float32); g.tofile(O / "ground.bin"); print(g.shape)
for n in ("grass", "reed", "bush", "pine", "oak"): a = np.concatenate([yup(F[n + "_v"]), yup(F[n + "_n"]), F[n + "_u"], F[n + "_k"][:, None]], -1).astype(np.float32); a.tofile(O / f"{n}.bin"); print(n, a.shape)
t = np.concatenate([np.c_[Z["pine"][:200], np.zeros(200)], np.c_[Z["oak"], np.ones(len(Z["oak"]))]]).astype(np.float32); t.tofile(O / "trunks.bin"); print(t.shape)
