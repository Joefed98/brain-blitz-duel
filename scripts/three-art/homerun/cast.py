"""Home Run's cast: the signed mockup's own figures (people.py) and the poses between them that play needs."""
import os, sys
sys.path.insert(0, os.environ["MOCK_BLENDER"])
import numpy as np
import people as P
from people import v3, n_, grip, ballplayer, CAST, run
import gear as G

mixv = lambda a, b, t: np.asarray(a, float) * (1 - t) + np.asarray(b, float) * t


def between(ka, kb, t, knob, d, wrist_l, wrist_r):
    a, _ = P.batter(ka)
    b, _ = P.batter(kb)
    o = {}
    for k in a:
        if k.startswith(("palm", "hand", "elbow", "curl")):
            continue
        o[k] = tuple(mixv(a[k], b[k], t)) if isinstance(a[k], tuple) else mixv(a[k], b[k], t)
    d = n_(v3(*d))
    kn = v3(*knob)
    wl, pl = grip(kn + d * 0.05, d, v3(*wrist_l), 1)
    wr, pr = grip(kn + d * 0.145, d, v3(*wrist_r), -1)
    o.update(handL=wl, palmL=pl, handR=wr, palmR=pr, curlL=1.05, curlR=1.05)
    o["elbowL"] = mixv(a["elbowL"], b["elbowL"], t)
    o["elbowR"] = mixv(a["elbowR"], b["elbowR"], t)
    return o, G.bat(kn, d)


def bat(name, *a):
    def _mk(o):
        p, b = between(*a)
        ballplayer(name, 0, p, o, "helmet", b, gloves=True)
    CAST[name] = _mk


bat("batter_load", "stance", "swing", 0.0, (-0.24, 1.36, 0.22), (-0.30, 0.84, -0.42), (-0.75, -0.1, 0.55), (0.55, 0.45, 0.55))
bat("batter_drop", "stance", "swing", 0.45, (-0.04, 1.20, 0.34), (-0.80, 0.22, 0.42), (0.35, -0.1, 0.9), (0.45, 0.2, 0.85))
bat("batter_wrap", "swing", "follow", 0.5, (0.33, 1.22, 0.26), (0.84, 0.30, -0.42), (0.5, 0.35, -0.6), (0.6, 0.35, -0.5))


@P.cast("batter_low")
def _(o):  # the same swing with the barrel dropped to a pitch at the knees
    p, _b = P.batter("swing")
    d = n_(v3(0.30, -0.42, 0.88))
    kn = v3(0.17, 0.86, 0.42)
    wl, pl = grip(kn + d * 0.05, d, v3(1, 0.1, 0), 1)
    wr, pr = grip(kn + d * 0.145, d, v3(1, 0.1, 0), -1)
    p.update(pelvis=v3(0.08, 0.80, 0.0), chest=(56, 24, -8), head=(46, 30, 0), handL=wl, palmL=pl, handR=wr, palmR=pr)
    ballplayer("batter_low", 0, p, o, "helmet", G.bat(kn, d), gloves=True)


@P.cast("pitcher_lift")
def _(o):
    ballplayer("pitcher_lift", 2, dict(pelvis=v3(-0.04, 0.965, -0.04), hips=(-62, -2, 0), chest=(-58, 4, 0), head=(20, 4, 0), footL=v3(0.02, 0.62, 0.12), footR=v3(-0.10, 0.078, -0.06), footrotL=(-50, 30, 0), footrotR=(-82, 0, 0), kneeL=v3(0.2, 0.6, 1), kneeR=v3(-1, 0, 0.2), handL=v3(0.02, 1.30, 0.28), handR=v3(-0.08, 1.29, 0.24), elbowL=v3(0.8, -0.7, 0.1), elbowR=v3(-0.8, -0.6, -0.3), palmL=((-0.4, 0.75, 0.3), (-0.6, -0.1, -0.7)), palmR=((0.3, 0.8, 0.3), (0.8, 0, 0.5)), curlL=0.4, curlR=0.6), o, glove="L", height=1.90)


THROW = dict(pelvis=v3(0.0, 0.76, 0.30), hips=(10, 18, 0), chest=(18, 34, 10), head=(0, 10, 0), footL=v3(0.12, 0.078, 0.86), footR=v3(-0.14, 0.17, -0.52), footrotL=(-4, 0, 0), footrotR=(-40, 58, 0), kneeL=v3(0.05, 0.2, 1), kneeR=v3(-0.4, -0.5, 0.7), handR=v3(-0.42, 1.62, 0.74), elbowR=v3(-1, 0.1, -0.2), palmR=((-0.05, 0.75, 0.65), (0.1, -0.5, 0.85)), handL=v3(0.26, 1.02, 0.52), elbowL=v3(0.8, -0.5, -0.8), palmL=((-0.4, 0.5, 0.4), (-0.6, 0.1, -0.7)), curlL=0.5, curlR=0.35)


@P.cast("pitcher_stride")
def _(o):  # the arm cocked behind the head, the front foot reaching out
    k = dict(THROW)
    k.update(pelvis=v3(-0.02, 0.84, 0.10), hips=(-48, 6, 0), chest=(-52, 4, -6), head=(28, 4, 0), footL=v3(0.10, 0.20, 0.62), footR=v3(-0.12, 0.078, -0.36), footrotR=(-74, 6, 0), kneeR=v3(-0.8, 0, 0.6), handR=v3(-0.46, 1.62, -0.34), elbowR=v3(-1, 0.1, -0.5), palmR=((-0.1, 0.9, 0.2), (0.1, -0.2, 1)), handL=v3(0.22, 1.30, 0.62), elbowL=v3(0.9, -0.3, 0.2))
    ballplayer("pitcher_stride", 2, k, o, glove="L", height=1.90)


@P.cast("pitcher_low")
def _(o):  # the low arm slot: the ball let go from out at the side
    k = dict(THROW)
    k.update(chest=(18, 36, -8), handR=v3(-0.72, 1.06, 0.62), elbowR=v3(-1, -0.3, -0.2), palmR=((-0.5, 0.2, 0.8), (0.4, -0.2, 0.8)))
    ballplayer("pitcher_low", 2, k, o, glove="L", height=1.90)


@P.cast("pitcher_after")
def _(o):  # followed through, the throwing hand down past the front knee
    k = dict(THROW)
    k.update(pelvis=v3(0.04, 0.80, 0.46), hips=(34, 30, 0), chest=(46, 48, 0), head=(-14, -12, 0), footR=v3(-0.26, 0.20, 0.10), footrotR=(-10, 40, 0), kneeR=v3(-0.3, 0, 1), handR=v3(0.20, 0.72, 0.98), elbowR=v3(-0.9, 0.2, 0.3), palmR=((0.4, -0.8, 0.3), (0.3, -0.2, -0.9)), handL=v3(0.44, 1.06, 0.30), elbowL=v3(0.8, -0.2, -0.8))
    ballplayer("pitcher_after", 2, k, o, glove="L", height=1.90)


CAST["fielder_run0"] = lambda o: ballplayer("fielder_run0", 1, run(1, 14), o, glove="L", height=1.86)
CAST["fielder_run1"] = lambda o: ballplayer("fielder_run1", 1, run(-1, 14), o, glove="L", height=1.86)
CAST["runner_stand"] = lambda o: ballplayer("runner_stand", 4, dict(pelvis=v3(0, 0.80, -0.10), hips=(0, 26, 0), chest=(0, 32, 0), head=(0, 4, 0), footL=v3(0.34, 0.078, 0.06), footR=v3(-0.34, 0.078, -0.06), footrotL=(18, 0, 0), footrotR=(-18, 0, 0), kneeL=v3(0.4, 0, 1), kneeR=v3(-0.4, 0, 1), handL=v3(0.40, 0.84, 0.30), handR=v3(-0.40, 0.84, 0.30), elbowL=v3(0.8, 0.1, -0.7), elbowR=v3(-0.8, 0.1, -0.7), curlL=0.5, curlR=0.5), o, "helmet", gloves=True)

if __name__ == "__main__":
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    for n in sys.argv[2:]:
        CAST[n](out)
        print("BUILT", n, flush=True)
