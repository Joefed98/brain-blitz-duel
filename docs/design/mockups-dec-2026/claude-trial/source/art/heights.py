"""The valley's ground as numbers, so the 3D engine can lay shadows on it."""
import json; from valley import *
xs = np.linspace(-16, 16, 65); ys = np.linspace(2, 74, 145); X, Y = np.meshgrid(xs, ys); Z = land(X, Y); br = (np.abs(X - np.interp(Y, MAIN[:120, 1], MAIN[:120, 0])) < 2.6) & (Y > 16.4) & (Y < 26); Z = np.where(br, np.interp(Y, MAIN[:120, 1], MAIN[:120, 2]) + .04, Z)
json.dump(dict(nx=65, ny=145, x0=-16, x1=16, y0=2, y1=74, z=[round(float(v), 3) for v in Z.ravel()], cast=CAST), open(ASSETS / "bastion/ground.json", "w")); print("wrote ground")
