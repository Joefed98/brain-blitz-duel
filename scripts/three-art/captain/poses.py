"""The poses: hips (place, yaw/pitch/roll), chest, head, hands, feet and the cape's centre line, x forward, z up."""
import numpy as np

H = lambda x, y, z, pole=(-0.6, 0, -0.8), shape="fist", **k: dict(at=(x, y, z), pole=pole, shape=shape, **k)
F = lambda x, y, z, dir=(1, 0, 0), **k: dict(at=(x, y, z), dir=dir, **k)

STAND = dict(
    pelvis=((0, 0, 0.80), (0, 0, 0)), chest=(0, -3, 0), head=(0, 2, 0),
    handL=H(0.06, 0.38, 0.80, (-0.5, 0.7, 0), up=(0, 1, 0)), handR=H(0.06, -0.38, 0.80, (-0.5, -0.7, 0), up=(0, -1, 0)),
    footL=F(0.0, 0.150, 0.108, (0.95, 0.28, 0)), footR=F(0.0, -0.150, 0.108, (0.95, -0.28, 0)),
    cape=dict(pts=[(-0.20, 0, 0.80), (-0.24, 0, 0.30)], width=0.37, folds=5, amp=0.050, phase=0.4, twist=0.3, points=4),
)

# Speed ---------------------------------------------------------------------------------------------------------
RUN = dict(
    pelvis=((0, 0, 0.84), (8, 14, 0)), chest=(-22, 26, 0), head=(6, 6, 0),
    handL=H(0.44, 0.12, 1.20, (-0.1, 0.5, -0.9)), handR=H(-0.32, -0.30, 0.98, (-0.8, -0.2, 0.7), dir=(0.45, 0, -0.9)),
    footL=F(-0.56, 0.09, 0.40, (0.30, 0, -0.95), pole=(1, 0, -0.1)), footR=F(0.36, -0.09, 0.40, (0.92, 0, 0.36)),
    cape=dict(pts=[(-0.44, 0.03, 1.15), (-0.80, 0.03, 1.05), (-1.12, 0.03, 1.18)], width=0.36, folds=3, amp=0.042, phase=0.6, twist=2.2, across=(0, 0.72, 0.70)),
)
SPRINT = dict(  # full stretch, driving off the back toe
    pelvis=((0, 0, 0.86), (10, 20, 0)), chest=(-26, 34, 0), head=(4, 8, 0),
    handL=H(0.52, 0.10, 1.30, (0.1, 0.5, -0.9), shape="flat", dir=(0.55, 0, 0.83), up=(0, 1, 0)),
    handR=H(-0.36, -0.30, 1.04, (-0.8, -0.2, 0.7), shape="flat", dir=(-0.1, 0, -1), up=(0, -1, 0)),
    footL=F(-0.60, 0.09, 0.30, (0.62, 0, -0.78), pole=(1, 0, 0.1)), footR=F(0.40, -0.09, 0.52, (0.90, 0, 0.44), pole=(0.8, 0, 1)),
    cape=dict(pts=[(-0.46, 0.03, 1.22), (-0.86, 0.03, 1.20), (-1.28, 0.03, 1.10)], width=0.31, folds=3, amp=0.045, phase=2.4, twist=3.0, across=(0, 0.75, 0.66)),
)
DIP = dict(  # chest thrown at the tape, arms flung back
    pelvis=((-0.10, 0, 0.78), (4, 34, 0)), chest=(-14, 62, 0), head=(0, 26, 0),
    handL=H(-0.18, 0.52, 1.20, (-0.4, 0.2, 0.9), shape="open", dir=(-0.88, 0.3, 0.34), up=(0.2, 0.2, 1)),
    handR=H(-0.24, -0.42, 1.14, (-0.4, -0.2, 0.9), shape="open", dir=(-0.88, -0.3, 0.30), up=(0.2, -0.2, 1)),
    footL=F(-0.70, 0.09, 0.26, (0.42, 0, -0.90), pole=(1, 0, -0.2)), footR=F(0.24, -0.09, 0.115, (1, 0, 0)),
    cape=dict(pts=[(-0.32, 0.03, 1.30), (-0.70, 0.03, 1.42), (-1.10, 0.03, 1.36)], width=0.33, folds=3, amp=0.05, phase=0.2, twist=2.6, across=(0, 0.75, 0.66)),
)

# Moon Climb ----------------------------------------------------------------------------------------------------
CROUCH = dict(  # fully compressed, a coil about to go
    pelvis=((-0.10, 0, 0.34), (0, 42, 0)), chest=(-20, 48, 0), head=(4, -14, 0),
    handL=H(0.44, 0.24, 0.20, (0.2, 0.9, 0.5), shape="open", dir=(0.7, 0.1, -0.70), up=(0.7, 0, 0.7)),
    handR=H(-0.34, -0.34, 0.60, (-0.3, -0.3, 0.9), dir=(-0.9, -0.1, -0.2)),
    footL=F(-0.24, 0.13, 0.17, (0.86, 0.1, -0.50), pole=(1, 0.35, 0.4)), footR=F(0.12, -0.15, 0.108, (0.98, -0.2, 0), pole=(1, -0.5, 0.9)),
    cape=dict(pts=[(-0.42, 0.02, 0.74), (-0.72, 0.02, 0.50), (-1.04, 0.02, 0.40)], width=0.38, folds=3, amp=0.05, phase=1.0, twist=1.6, across=(0, 0.74, 0.67)),
)
SPRING = dict(  # straight up through the fist
    pelvis=((0, 0, 0.98), (0, -4, 4)), chest=(-22, -10, -4), head=(0, -30, 0),
    handL=H(0.24, 0.24, 1.86, (0.4, 0.8, 0.1), dir=(0.12, 0.0, 1), up=(-1, 0, 0)),
    handR=H(-0.22, -0.36, 0.98, (-0.8, -0.4, 0.2), dir=(-0.1, -0.1, -1), up=(0, -1, 0)),
    footL=F(-0.24, 0.09, 0.33, (0.25, 0, -0.97), pole=(1, 0, 0)), footR=F(0.10, -0.10, 0.62, (0.55, 0, -0.83), pole=(1, 0, 0.3)),
    cape=dict(pts=[(-0.24, 0.03, 0.86), (-0.32, 0.03, 0.44), (-0.56, 0.03, 0.10)], width=0.29, folds=3, amp=0.05, phase=0.3, twist=2.0, across=(0.18, 0.95, 0.1)),
)
WALL = dict(  # both feet and a hand on the wall ahead (x = 0.62), looking up over his shoulder
    pelvis=((0.02, 0, 0.62), (0, -14, 0)), chest=(-24, 4, 0), head=(-14, -22, 0),
    handL=H(0.50, 0.17, 1.24, (-0.2, 0.7, -0.7), shape="open", dir=(0.25, 0.05, 1), up=(-1, 0, 0.2)),
    handR=H(-0.30, -0.42, 0.98, (-0.6, -0.4, -0.3), shape="open", dir=(-0.9, -0.3, 0.1), up=(0, -0.2, 1)),
    footL=F(0.49, 0.11, 0.74, (0.08, 0, 1), up=(-1, 0, 0), pole=(0.3, 0.4, 1)), footR=F(0.49, -0.11, 0.36, (0.08, 0, 1), up=(-1, 0, 0), pole=(0.5, -0.4, 1)),
    cape=dict(pts=[(-0.36, 0.0, 0.98), (-0.55, -0.04, 0.70), (-0.74, -0.06, 0.40)], phase=1.2, twist=0.9, across=(0.62, 0.78, 0.10)),  # off both shoulders, still flying from the leap
    wall=0.605,
)
CLIMB = dict(  # hand over hand up a vine
    pelvis=((0, 0, 0.78), (-6, 4, -4)), chest=(-26, -4, 6), head=(0, -30, 0),
    handL=H(0.30, 0.03, 1.66, (-0.3, 0.9, 0), dir=(0.45, -0.75, 0.5), up=(-0.4, 0, 1)),
    handR=H(0.31, -0.03, 1.18, (-0.3, -0.9, -0.5), dir=(0.5, 0.80, 0.1), up=(-0.2, 0, 1)),
    footL=F(0.24, 0.06, 0.24, (0.75, -0.3, -0.5), pole=(1, 0.8, 0.1)), footR=F(0.24, -0.06, 0.56, (0.75, 0.3, -0.45), pole=(0.8, -0.9, 0.4)),
    cape=dict(pts=[(-0.28, 0, 0.82), (-0.38, 0, 0.42), (-0.56, 0, 0.16)], width=0.33, folds=4, amp=0.045, phase=0.2, twist=1.0, across=(-0.12, 0.98, 0)),
    vine=[(0.40, 0, 2.0), (0.385, 0, 1.5), (0.38, 0, 1.0), (0.36, 0, 0.55), (0.38, 0, 0.1), (0.42, 0, -0.1)],
)

# Grappler ------------------------------------------------------------------------------------------------------
SWING = dict(  # one hand on the vine at the bottom of the arc: legs thrown ahead, the free arm trailing
    pelvis=((0.26, 0, 0.78), (0, -40, 0)), chest=(-30, -22, 6), head=(-4, 4, 0),
    handL=H(0.10, 0.06, 1.70, (-0.4, 0.9, 0), dir=(0.08, -0.35, 1), up=(-1, 0, 0)),
    handR=H(-0.36, -0.40, 1.02, (-0.5, -0.4, -0.7), shape="open", dir=(-0.85, -0.3, -0.10), up=(-0.1, -0.3, 1)),
    footL=F(0.80, 0.09, 0.50, (0.86, 0, 0.50), pole=(0.6, 0, 1)), footR=F(0.56, -0.10, 0.32, (0.76, 0, -0.62), pole=(1, 0, 0.8)),
    cape=dict(pts=[(-0.24, 0.03, 0.92), (-0.60, 0.03, 0.70), (-1.00, 0.03, 0.70)], width=0.34, folds=3, amp=0.05, phase=0.6, twist=2.2, across=(0.10, 0.76, 0.62)),
    vine=[(0.44, 0, 2.6), (0.26, 0, 2.15), (0.14, 0, 1.74), (0.10, 0, 1.50), (-0.02, 0, 1.10), (-0.20, 0, 0.80), (-0.26, 0, 0.56)],
)
FLY = dict(  # let go, reaching for the next one
    pelvis=((-0.06, 0, 0.96), (4, 52, 0)), chest=(-24, 46, 0), head=(4, 2, 0),
    handL=H(0.74, 0.12, 1.50, (0.0, 0.8, -0.5), shape="open", dir=(0.80, 0, 0.6), up=(-0.6, 0, 0.8)),
    handR=H(-0.10, -0.46, 1.36, (-0.6, -0.5, 0.4), shape="open", dir=(-0.7, -0.6, 0.35), up=(0, 0, 1)),
    footL=F(-0.66, 0.09, 0.78, (-0.55, 0, -0.83), pole=(0.6, 0, -1)), footR=F(-0.24, -0.10, 0.44, (0.10, 0, -1), pole=(1, 0, -0.2)),
    cape=dict(pts=[(-0.34, 0.03, 1.36), (-0.70, 0.03, 1.50), (-1.10, 0.03, 1.42)], width=0.36, folds=3, amp=0.05, phase=1.8, twist=2.4, across=(0, 0.72, 0.70)),
)
TUMBLE = dict(  # head over heels, tucked
    pelvis=((-0.12, 0, 1.12), (0, 138, 0)), chest=(-14, 170, 0), head=(62, 190, 0),
    handL=H(0.38, 0.30, 0.98, (0.7, 0.6, -0.3), shape="open", dir=(0.75, 0.3, 0.6), up=(0, 0, 1)),
    handR=H(0.36, -0.42, 0.80, (0.3, -0.7, -0.6), shape="open", dir=(0.88, -0.2, 0.32), up=(0, 0, 1)),
    footL=F(0.10, 0.13, 1.58, (0.80, 0.1, 0.60), up=(-0.6, 0, 0.8), pole=(1, 0.2, 0.4)), footR=F(0.40, -0.13, 1.34, (0.9, -0.1, 0.1), up=(0, 0, 1), pole=(0.5, -0.2, 0.6)),
    cape=dict(pts=[(-0.42, 0.02, 0.94), (-0.66, 0.02, 1.20), (-0.76, 0.02, 1.56)], width=0.33, folds=3, amp=0.055, phase=0.9, twist=2.4, across=(0.35, 0.86, 0.2)),
)

# Night Shift ---------------------------------------------------------------------------------------------------
SNEAK = dict(  # up on the toes, low, a finger's breadth from the wall
    pelvis=((0, 0, 0.66), (4, 22, 0)), chest=(-22, 34, 0), head=(-6, -2, 0),
    handL=H(0.44, 0.20, 0.98, (-0.1, 0.8, -0.5), shape="claw", dir=(0.8, -0.1, 0.10), up=(0.2, 0, 1)),
    handR=H(0.16, -0.34, 0.86, (-0.8, -0.5, 0.1), shape="claw", dir=(0.75, 0.0, 0.15), up=(0.2, 0, 1)),
    footL=F(-0.34, 0.10, 0.20, (0.78, 0, -0.62), pole=(1, 0.1, 0.2)), footR=F(0.34, -0.10, 0.24, (0.86, 0, -0.50), pole=(1, -0.1, 0.8)),
    cape=dict(pts=[(-0.34, 0.02, 0.84), (-0.44, 0.02, 0.50), (-0.58, 0.02, 0.18)], width=0.33, folds=4, amp=0.045, phase=0.8, twist=1.0, across=(0, 0.95, 0.25)),
    mask=1,
)


def LOOT(n):
    """One, two, three bars in the bag: heavier each time, and he shows it."""
    lean = (12, 20, 28)[n - 1]
    hip = (0.79, 0.76, 0.70)[n - 1]
    return dict(
        pelvis=((0, 0, hip), (2, lean * 0.5, 0)), chest=(-14, lean, 0), head=(-6, -2 + n, 0),
        handR=H(0.17 + 0.02 * n, -0.20, hip + 0.44, (0.3, -0.9, -0.5), dir=(-0.35, 0.35, 0.87), up=(0.9, -0.2, 0.3)),
        handL=H(0.40, 0.24, hip + 0.10, (-0.6, 0.7, -0.3), dir=(0.8, 0, -0.5)),
        footL=F(-0.36, 0.10, 0.19, (0.80, 0, -0.60), pole=(1, 0.1, 0.1)), footR=F(0.32, -0.10, 0.12, (0.98, 0, 0.18), pole=(1, -0.1, 0.4)),
        mask=1, sack=n,
        cape=dict(pts=[(-0.27, 0.07 + 0.08 * (n == 3), hip + 0.10), (-0.40, 0.08, hip - 0.20), (-0.62, 0.08, 0.20)], width=0.30 - 0.05 * (n == 3), folds=3, amp=0.045, phase=0.8, twist=1.0, across=(0.05, 0.95, 0.25)),
    )


LOOT1, LOOT2, LOOT3 = LOOT(1), LOOT(2), LOOT(3)
LOOT3 = dict(LOOT3, sackback=0.22, cape=dict(LOOT3["cape"], pts=[(-0.27, 0.05, 0.88), (-0.33, 0.06, 0.56), (-0.40, 0.07, 0.22)]))  # the full bag rides clear of his cape

# Every game ----------------------------------------------------------------------------------------------------
CELEBRATE = dict(  # off the ground, fist to the sky
    pelvis=((0, 0, 1.02), (-4, -6, 0)), chest=(-22, -14, 6), head=(-10, -16, 8),
    handL=H(0.16, 0.30, 1.97, (0.3, 0.9, 0), dir=(0.05, 0.02, 1), up=(-1, 0, 0)),
    handR=H(0.06, -0.52, 1.10, (-0.7, -0.6, -0.1), dir=(0.75, 0.35, 0.40), up=(0, -0.6, 0.8)),
    footL=F(-0.40, 0.11, 0.52, (0.05, 0, -1), pole=(1, 0.2, -0.3)), footR=F(0.24, -0.13, 0.66, (0.62, -0.05, -0.78), pole=(1, -0.25, 0.7)),
    cape=dict(pts=[(-0.34, 0.02, 1.02), (-0.62, 0.02, 0.78), (-0.98, 0.02, 0.80)], width=0.40, folds=4, amp=0.055, phase=0.3, twist=1.8, across=(0.05, 0.80, 0.60)),
)


def _cr(keys, t):
    """A closed smooth curve through (time, values) keys."""
    n = len(keys)
    ts = [k[0] for k in keys]
    i = max(j for j in range(n) if ts[j] <= t + 1e-9)
    g = lambda j: np.array(keys[j % n][1], float)
    t0, t1 = ts[i], ts[(i + 1) % n] + (1 if i == n - 1 else 0)
    f = (t - t0) / (t1 - t0)
    a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2)
    return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f**3)


# The ankle through one stride: x, z, the toe's direction (x, z)
_FOOT = [
    (0.00, (0.36, 0.15, 0.97, 0.24)), (0.12, (0.12, 0.108, 1.0, 0.0)), (0.26, (-0.24, 0.12, 0.97, -0.25)), (0.38, (-0.50, 0.24, 0.62, -0.78)),
    (0.52, (-0.52, 0.52, -0.10, -1.0)), (0.66, (-0.14, 0.58, 0.20, -0.97)), (0.80, (0.24, 0.52, 0.75, -0.55)), (0.91, (0.42, 0.34, 0.95, 0.30)),
]


def run_at(t, speed=1.0):
    """The run cycle at t in 0–1 (0: the right heel strikes)."""
    t %= 1.0
    s2 = np.cos(4 * np.pi * (t - 0.40))
    sw = np.cos(2 * np.pi * (t - 0.02))  # +1: right foot ahead, left hand ahead
    f = {}
    for s, ph, y in (("R", 0.0, -0.09), ("L", 0.5, 0.09)):
        x, z, dx, dz = _cr(_FOOT, (t + ph) % 1.0)
        f[s] = F(x, y, z, (dx, 0, dz), pole=(1, 0, 0.15))
    # The shoulders roll into contact. Wrists and cloth drag behind the turn.
    drive = np.cos(2 * np.pi * (t - 0.0625))
    roll = np.sin(2 * np.pi * (t - 0.04))
    z = 0.80 + 0.035 * s2
    a = lambda k: (0.44 * k if k > 0 else 0.34 * k)
    hand = lambda k, y: H(a(k), y * (0.12 + 0.18 * (0.5 - k / 2)), z + 0.26 + 0.12 * max(k, 0) - 0.06 * max(-k, 0), (-0.45 - 0.3 * -k, y * 0.4, -0.9 * max(k, 0) + 0.7 * max(-k, 0)))
    w = np.sin(2 * np.pi * t * 2)
    return dict(
        pelvis=((0, 0, z), (8 * sw, 14, -2 * roll)), chest=(-22 * sw, 25 + 3 * s2, 3 * roll), head=(-2 * drive, 6 - 1.4 * s2, -roll),
        handL=hand(drive, 1), handR=hand(-drive, -1), footL=f["L"], footR=f["R"],
        cape=dict(pts=[(-0.42, 0.03, z + 0.32), (-0.80, 0.03, z + 0.22 + 0.05 * w), (-1.12, 0.03, z + 0.32 - 0.07 * w)], width=0.36, folds=3, amp=0.042, phase=0.6 + 2 * np.pi * t, twist=2.2, across=(0, 0.72, 0.70)),
    )


for _i in range(8):
    globals()[f"CYCLE{_i}"] = run_at(_i / 8)


def roof(t):
    """The run seen from behind (Roofbound): the cape lifts off his back and shows the bolt."""
    p = run_at(t)
    # The chase camera sees the shoulders and fists edge-on. Let the wrists trail
    # mostly in height, keeping the reach and side travel of the signed contact.
    sw = np.cos(2 * np.pi * (t - 0.02))
    for side, swing in (("handL", sw), ("handR", -sw)):
        hand = p[side]
        sign = 1 if side == "handL" else -1
        hand["at"] = ((0.44 if swing > 0 else 0.34) * swing, sign * (0.21 - 0.09 * swing), hand["at"][2])
        hand["pole"] = (-0.45 + 0.3 * swing, sign * 0.4, -0.9 * max(swing, 0) + 0.7 * max(-swing, 0))
    z = p["pelvis"][0][2]
    w = np.sin(2 * np.pi * t * 2)
    roll_tail = np.sin(2 * np.pi * t - 0.8)
    p["cape"] = dict(pts=[(-0.36, 0.08, z + 0.29), (-0.64, 0.28 + 0.03 * w, z + 0.13), (-0.86, 0.56 + 0.036 * w + 0.004 * roll_tail, z + 0.12 - 0.036 * w)], behind=True, phase=0.5 + 2 * np.pi * t, twist=1.4, across=(0.22, 0.90, 0.38 + 0.08 * w))
    return p


for _i in range(8):
    globals()[f"ROOF{_i}"] = roof(_i / 8)


ROOFKEY = dict(  # Roofbound's sprint, for the camera behind him: the left boot flat under him, the right heel kicked up at us, the arms driving hard against the legs
    pelvis=((0.02, 0.0, 0.80), (-10, 16, -6)), chest=(22, 31, 6), head=(-2, -2, -3),
    handR=H(0.42, -0.20, 1.24, (-0.30, -0.8, -0.8), dir=(0.45, 0.30, 0.85), up=(-0.8, 0, 0.5)),
    handL=H(-0.34, 0.40, 1.00, (-0.75, 0.75, 0.55), dir=(0.35, -0.2, -0.95), up=(0, 1, 0)),
    footL=F(0.10, 0.07, 0.108, (0.99, 0.06, 0), pole=(1, 0.15, 0.1)),
    footR=F(-0.56, -0.13, 0.60, (-0.32, -0.10, -0.95), pole=(1, -0.2, -0.25)),
    cape=dict(pts=[(-0.36, 0.08, 1.10), (-0.64, 0.30, 0.94), (-0.86, 0.60, 0.92)], behind=True, phase=1.4, twist=1.4, across=(0.22, 0.90, 0.38)),
)


# Roofbound's own moments, seen from behind ------------------------------------------------------------------------
BEHIND = dict(behind=True, pts=[(-0.34, 0.02, 1.08), (-0.58, 0.12, 0.88), (-0.80, 0.30, 0.82)], width=0.26, folds=3, amp=0.05, phase=1.4, twist=1.8, across=(0.10, 0.94, 0.30), points=4, bolt=1.0, boltz=1.25, boltup=-0.06, calm=1.5, rise=0)
READY = dict(  # low at the start, coiled
    pelvis=((-0.06, 0, 0.58), (0, 34, 0)), chest=(10, 40, 0), head=(0, -4, 0),
    handL=H(0.42, 0.30, 0.52, (0.1, 0.9, 0.2), shape="open", dir=(0.7, 0.2, -0.6), up=(0.5, 0, 0.8)), handR=H(-0.30, -0.44, 0.84, (-0.5, -0.7, 0.4), dir=(-0.4, -0.1, -0.9)),
    footL=F(0.24, 0.16, 0.108, (0.98, 0.1, 0), pole=(1, 0.4, 0.5)), footR=F(-0.44, -0.16, 0.20, (0.80, -0.1, -0.58), pole=(1, -0.4, 0)),
    cape=dict(BEHIND, pts=[(-0.40, 0.02, 0.84), (-0.56, 0.05, 0.60), (-0.68, 0.12, 0.42)]),
)
PUSH = dict(  # driving off one boot, both arms thrown up
    pelvis=((0.02, 0, 0.92), (0, 6, -8)), chest=(10, 2, -10), head=(0, -10, -6),
    handL=H(0.20, 0.34, 1.78, (0.2, 0.9, 0), dir=(0.1, 0.1, 1), up=(-1, 0, 0)), handR=H(0.06, -0.52, 1.52, (-0.4, -0.8, -0.3), shape="open", dir=(0.1, -0.5, 0.85), up=(-1, 0, 0)),
    footL=F(-0.16, 0.12, 0.13, (0.62, 0.05, -0.78), pole=(1, 0.2, 0)), footR=F(0.16, -0.14, 0.56, (0.7, 0, -0.7), pole=(1, -0.3, 0.6)),
    cape=dict(BEHIND, pts=[(-0.30, 0.02, 0.86), (-0.44, 0.10, 0.52), (-0.62, 0.24, 0.30)]),
)
TUCK = dict(  # the middle of the turn: knees up, arms wide for balance
    pelvis=((-0.04, 0, 0.98), (0, 30, 0)), chest=(6, 52, 4), head=(0, 34, 0),
    handL=H(0.26, 0.56, 1.24, (-0.3, 0.8, 0.4), shape="open", dir=(0.4, 0.85, 0.2), up=(0, 0, 1)), handR=H(0.10, -0.58, 1.30, (-0.4, -0.8, 0.4), shape="open", dir=(0.1, -0.95, 0.3), up=(0, 0, 1)),
    footL=F(-0.14, 0.14, 0.62, (0.30, 0.05, -0.95), pole=(1, 0.35, 0.5)), footR=F(-0.26, -0.15, 0.74, (0.05, 0, -1), pole=(1, -0.35, 0.6)),
    cape=dict(BEHIND, pts=[(-0.36, 0.06, 1.18), (-0.62, 0.20, 1.10), (-0.88, 0.42, 1.16)], across=(0.15, 0.90, 0.42)),
)
LANDED = dict(  # the knees take it, already moving on
    pelvis=((-0.04, 0, 0.62), (0, 26, 0)), chest=(8, 30, 0), head=(0, -4, 0),
    handL=H(0.10, 0.60, 0.98, (-0.5, 0.7, 0.3), shape="open", dir=(0.2, 0.95, -0.1), up=(0, 0, 1)), handR=H(-0.18, -0.58, 1.04, (-0.6, -0.6, 0.4), shape="open", dir=(-0.3, -0.9, 0.1), up=(0, 0, 1)),
    footL=F(0.18, 0.20, 0.108, (0.97, 0.2, 0), pole=(1, 0.5, 0.4)), footR=F(-0.22, -0.20, 0.115, (0.95, -0.2, -0.1), pole=(1, -0.5, 0.3)),
    cape=dict(BEHIND, pts=[(-0.36, 0.05, 1.00), (-0.60, 0.18, 0.90), (-0.84, 0.36, 0.98)], across=(0.15, 0.90, 0.42)),
)
SKID = dict(  # brought up short, boots dug in, arms out
    pelvis=((-0.16, 0, 0.64), (0, -10, 0)), chest=(8, 2, 0), head=(0, -8, 0),
    handL=H(0.12, 0.66, 1.16, (-0.4, 0.8, 0.2), shape="open", dir=(0.4, 0.85, 0.35), up=(-0.6, 0, 0.8)), handR=H(0.04, -0.66, 1.10, (-0.4, -0.8, 0.2), shape="open", dir=(0.3, -0.9, 0.3), up=(-0.6, 0, 0.8)),
    footL=F(0.40, 0.18, 0.12, (0.94, 0.12, 0.30), pole=(1, 0.4, 0.7)), footR=F(0.10, -0.22, 0.108, (0.95, -0.25, 0), pole=(1, -0.5, 0.4)),
    cape=dict(BEHIND, pts=[(-0.28, 0.02, 0.92), (-0.30, 0.06, 0.60), (-0.20, 0.16, 0.34)]),
)
SPENT = dict(  # hands on his knees, looking up at the shut stone
    pelvis=((-0.12, 0, 0.72), (0, 26, 0)), chest=(3, 40, 0), head=(0, 6, 0),
    handL=H(0.22, 0.24, 0.60, (-0.3, 0.9, 0.2), dir=(0.4, -0.1, -0.9), up=(0, 1, 0)), handR=H(0.22, -0.24, 0.60, (-0.3, -0.9, 0.2), dir=(0.4, 0.1, -0.9), up=(0, -1, 0)),
    footL=F(0.04, 0.20, 0.108, (0.95, 0.28, 0), pole=(1, 0.3, 0.2)), footR=F(0.0, -0.20, 0.108, (0.95, -0.28, 0), pole=(1, -0.3, 0.2)),
    cape=dict(BEHIND, pts=[(-0.38, 0, 0.88), (-0.46, 0.02, 0.52), (-0.50, 0.03, 0.20)], width=0.30, folds=5),
)
VICTOR = dict(  # on the crag, fist to the sky, the wind in his cape
    pelvis=((0, 0, 0.79), (0, -2, -3)), chest=(-4, -8, -5), head=(4, -10, -3),
    handL=H(0.02, 0.42, 1.92, (0.0, 1, 0), dir=(0.02, 0.10, 1), up=(-1, 0, 0)), handR=H(0.02, -0.42, 0.80, (-0.5, -0.8, 0), dir=(0.1, -0.1, -1), up=(0, -1, 0)),
    footL=F(0.10, 0.19, 0.108, (0.94, 0.30, 0)), footR=F(-0.08, -0.19, 0.108, (0.94, -0.30, 0)),
    cape=dict(BEHIND, pts=[(-0.32, 0.04, 0.96), (-0.56, 0.20, 0.72), (-0.84, 0.42, 0.70)], across=(0.30, 0.86, 0.40)),
)

# The 2D games' own moments ----------------------------------------------------------------------------------------
COIL = dict(  # Moon Climb: fully compressed against the wall ahead, a spring about to go
    pelvis=((0.10, 0, 0.44), (0, -6, 0)), chest=(-34, 26, 0), head=(-34, -30, 0),
    handL=H(0.50, 0.24, 0.98, (-0.2, 0.8, -0.5), shape="open", dir=(0.25, 0.05, 1), up=(-1, 0, 0.2)),
    handR=H(-0.28, -0.36, 0.66, (-0.5, -0.5, 0.5), shape="open", dir=(-0.7, -0.3, -0.5), up=(0, -0.2, 1)),
    footL=F(0.49, 0.12, 0.52, (0.08, 0, 1), up=(-1, 0, 0), pole=(0.1, 0.5, 1)), footR=F(0.49, -0.12, 0.24, (0.08, 0, 1), up=(-1, 0, 0), pole=(0.1, -0.5, 1)),
    cape=dict(pts=[(-0.36, 0.0, 0.76), (-0.56, -0.04, 0.48), (-0.70, -0.06, 0.16)], phase=1.2, twist=0.9, across=(0.62, 0.78, 0.0)),  # off both shoulders, falling free of the wall
)
RIDE = dict(  # hanging from a lantern as it climbs
    pelvis=((0.02, 0, 0.86), (0, 4, 2)), chest=(-22, 0, 4), head=(0, -24, 0),
    handL=H(0.08, 0.05, 1.88, (0.1, 0.9, 0), dir=(0.05, -0.1, 1), up=(-1, 0, 0)),
    handR=H(0.02, -0.42, 0.98, (-0.6, -0.6, 0), dir=(0.1, -0.2, -1), up=(0, -1, 0)),
    footL=F(-0.18, 0.09, 0.20, (0.45, 0, -0.90), pole=(1, 0.1, 0)), footR=F(0.12, -0.10, 0.34, (0.5, 0, -0.86), pole=(1, -0.1, 0.2)),
    cape=dict(pts=[(-0.26, 0.03, 0.88), (-0.36, 0.03, 0.46), (-0.50, 0.03, 0.10)], width=0.32, folds=4, amp=0.05, phase=0.9, twist=1.2, across=(0.05, 0.95, 0.1)),
)
HANG = dict(  # out of time: by one hand on the wall ahead, looking up at what is left
    pelvis=((0.10, 0, 0.72), (0, 2, -4)), chest=(-26, 8, 6), head=(4, -38, 0),
    handL=H(0.52, 0.14, 1.70, (-0.3, 0.8, -0.2), shape="open", dir=(0.2, 0.0, 1), up=(-1, 0, 0.1)),
    handR=H(0.02, -0.36, 0.72, (-0.6, -0.5, 0), dir=(0.1, -0.1, -1), up=(0, -1, 0)),
    footL=F(0.44, 0.11, 0.42, (0.35, 0, 0.94), up=(-1, 0, 0.3), pole=(0.6, 0.4, 0.8)), footR=F(0.18, -0.10, 0.12, (0.6, 0, -0.80), pole=(1, -0.2, 0)),
    cape=dict(pts=[(-0.22, 0.03, 0.84), (-0.28, 0.03, 0.44), (-0.34, 0.03, 0.12)], width=0.33, folds=4, amp=0.045, phase=0.2, twist=0.8, across=(-0.05, 0.96, 0)),
)
BACKSWING = dict(  # Grappler: at the back of the arc, the body trailing, eyes on the next catch
    pelvis=((-0.26, 0, 0.88), (0, 40, 0)), chest=(-24, 26, 6), head=(0, -6, 0),
    handL=H(0.16, 0.06, 1.74, (-0.2, 0.9, 0), dir=(0.2, -0.3, 1), up=(-1, 0, 0)),
    handR=H(0.44, -0.30, 1.30, (0.2, -0.7, -0.6), shape="open", dir=(0.95, -0.1, 0.25), up=(0, -0.2, 1)),
    footL=F(-0.80, 0.09, 0.44, (0.30, 0, -0.95), pole=(1, 0.1, -0.3)), footR=F(-0.52, -0.10, 0.28, (0.55, 0, -0.83), pole=(1, 0, 0)),
    cape=dict(pts=[(-0.44, 0.03, 1.10), (-0.78, 0.03, 0.96), (-1.12, 0.03, 1.08)], width=0.33, folds=3, amp=0.05, phase=0.6, twist=2.2, across=(0.10, 0.76, 0.62)),
)
TUNNEL = dict(  # legs drawn up flat under a trunk
    pelvis=((0.28, 0, 0.92), (0, -58, 0)), chest=(-26, -34, 4), head=(-4, 16, 0),
    handL=H(0.12, 0.08, 1.56, (-0.6, 0.8, 0), dir=(0.05, -0.3, 1), up=(-1, 0, 0)),
    handR=H(0.10, -0.08, 1.40, (-0.6, -0.8, 0), dir=(0.05, 0.3, 1), up=(-1, 0, 0)),
    footL=F(0.86, 0.09, 1.00, (0.60, 0, 0.80), pole=(0.3, 0.2, 1)), footR=F(0.72, -0.10, 0.80, (0.70, 0, 0.70), pole=(0.3, -0.2, 1)),
    cape=dict(pts=[(-0.26, 0.03, 0.86), (-0.62, 0.03, 0.72), (-1.00, 0.03, 0.80)], width=0.31, folds=3, amp=0.05, phase=1.6, twist=2.4, across=(0.10, 0.76, 0.62)),
)
SOAR = dict(  # out into the light, arms wide, chest to the sun
    pelvis=((0, 0, 0.98), (0, 34, 0)), chest=(-34, 14, -6), head=(0, -20, 0),
    handL=H(0.42, 0.46, 1.62, (0, 0.8, -0.4), shape="open", dir=(0.6, 0.5, 0.62), up=(-0.6, 0, 0.8)),
    handR=H(-0.14, -0.62, 1.46, (-0.4, -0.7, -0.4), shape="open", dir=(-0.4, -0.86, 0.30), up=(-0.2, 0, 1)),
    footL=F(-0.66, 0.10, 0.62, (-0.40, 0, -0.92), pole=(0.6, 0.1, -1)), footR=F(-0.42, -0.10, 0.40, (0.0, 0, -1), pole=(1, 0, -0.4)),
    cape=dict(pts=[(-0.44, 0.03, 1.24), (-0.82, 0.03, 1.36), (-1.22, 0.03, 1.24)], width=0.34, folds=3, amp=0.05, phase=0.2, twist=2.4, across=(0, 0.75, 0.66)),
)
DANGLE = dict(  # out of time on the vine: the swing has died, one hand still held out to the finish
    pelvis=((0.02, 0, 0.80), (0, 2, 0)), chest=(-24, 6, 6), head=(0, 2, 0),
    handL=H(0.14, 0.05, 1.72, (-0.2, 0.9, 0), dir=(0.08, -0.35, 1), up=(-1, 0, 0)),
    handR=H(0.52, -0.22, 1.14, (0, -0.6, -0.8), shape="open", dir=(0.95, 0, 0.1), up=(0, 0, 1)),
    footL=F(-0.10, 0.09, 0.14, (0.55, 0, -0.83), pole=(1, 0.1, 0)), footR=F(0.16, -0.10, 0.24, (0.6, 0, -0.80), pole=(1, -0.1, 0.1)),
    cape=dict(pts=[(-0.24, 0.03, 0.86), (-0.30, 0.03, 0.46), (-0.38, 0.03, 0.12)], width=0.33, folds=4, amp=0.045, phase=0.2, twist=0.8, across=(0.05, 0.96, 0)),
)
CAUGHT = dict(  # Night Shift: the beam is on him, both hands up, the bag gone
    pelvis=((-0.04, 0, 0.76), (0, -8, 0)), chest=(0, -10, 0), head=(0, -14, 0),
    handL=H(0.16, 0.42, 1.72, (-0.1, 1, -0.4), shape="open", dir=(-0.05, 0.15, 1), up=(-1, 0, 0)), handR=H(0.16, -0.42, 1.72, (-0.1, -1, -0.4), shape="open", dir=(-0.05, -0.15, 1), up=(-1, 0, 0)),
    footL=F(0.10, 0.20, 0.108, (0.95, 0.28, 0)), footR=F(-0.20, -0.20, 0.108, (0.95, -0.28, 0)),
    cape=dict(pts=[(-0.28, 0, 0.84), (-0.44, 0.02, 0.46), (-0.60, 0.06, 0.20)], width=0.36, folds=5, amp=0.05, phase=0.4, twist=0.3), mask=1,
)
SPENT3 = dict(SPENT, mask=1)
GUARDWALK = dict(
    pelvis=((0, 0, 0.80), (0, 2, 0)), chest=(-4, 2, 0), head=(0, 0, 0),
    handL=H(-0.18, 0.30, 0.82, (-0.8, 0.4, 0), dir=(0, 0, -1)), handR=H(0.40, -0.22, 1.10, (-0.4, -0.7, -0.6), dir=(1, 0.1, -0.05), up=(0, 0, 1)),
    footL=F(0.26, 0.10, 0.12, (0.96, 0, 0.20)), footR=F(-0.28, -0.10, 0.17, (0.82, 0, -0.55)),
)
GUARDSTAND = dict(GUARDWALK, footL=F(0.04, 0.15, 0.108, (0.95, 0.25, 0)), footR=F(-0.02, -0.15, 0.108, (0.95, -0.25, 0)), handL=H(0.02, 0.30, 0.84, (-0.7, 0.6, 0), dir=(0, 0, -1)))
GUARDPOINT = dict(GUARDSTAND, handL=H(0.56, 0.14, 1.36, (-0.2, 0.8, -0.6), dir=(1, 0, 0.05)), chest=(10, 6, 0), footL=F(0.26, 0.16, 0.108, (0.95, 0.2, 0)), footR=F(-0.20, -0.16, 0.115, (0.9, -0.2, -0.2)))
HANGLOW = dict(HANG, head=(4, 30, 0), chest=(-26, 16, 6), handR=H(0.06, -0.30, 0.66, (-0.6, -0.5, 0), dir=(0.15, 0, -1), up=(0, -1, 0)))  # the summit is dark: his head goes down
DANGLELOW = dict(DANGLE, head=(4, 32, 0), handR=H(0.10, -0.28, 0.62, (-0.6, -0.5, 0), dir=(0.12, 0, -1), up=(0, -1, 0)))  # the finish has gone dark: he hangs still


# The man in armour (human.py), in his own full-size units: at ease, his weight on one leg --------------------------
EASE = dict(
    adult=True,
    pelvis=((0, 0.018, 1.005), (-6, 1, -3)), chest=(4, -3, 3), head=(8, 1, 0),
    handL=H(0.085, 0.385, 0.925, (-0.75, 0.55, 0), shape="rest", dir=(0.22, 0.02, -1), up=(0.25, 1, 0)),
    handR=H(0.060, -0.365, 0.935, (-0.75, -0.55, 0), dir=(0.16, 0.02, -1), up=(0.25, -1, 0)),
    footL=F(-0.02, 0.150, 0.108, (0.93, 0.34, 0)), footR=F(0.10, -0.215, 0.108, (0.86, -0.50, 0), pole=(1, -0.35, 0.1)),
    cape=dict(pts=[(-0.25, 0, 1.02), (-0.29, 0, 0.42)], width=0.43, folds=5, amp=0.055, phase=0.4, twist=0.3, points=4),
)
CHEER = dict(CELEBRATE, smile=1)  # the same leap, and he is enjoying it
TILT = dict(EASE, head=(-2, 3, 7))  # the same stance, the head turned a little to you and leaning

# From straight above (Night Shift as it is today): everything close to him, so he keeps to his tile ------------------
TOPLOOT = dict(LOOT1, head=(0, -26, 0), chest=(-6, 12, 0), handL=H(0.24, 0.33, 0.98, (-0.6, 0.7, -0.3), dir=(0.8, 0, -0.3)), footL=F(-0.24, 0.12, 0.17, (0.86, 0, -0.5), pole=(1, 0.1, 0.1)), footR=F(0.26, -0.11, 0.12, (0.98, 0, 0.18), pole=(1, -0.1, 0.4)),
               cape=dict(LOOT1["cape"], pts=[(-0.25, 0.05, 0.89), (-0.31, 0.05, 0.59), (-0.36, 0.05, 0.24)], width=0.36, folds=4, amp=0.05))
TOPGUARD = dict(GUARDWALK, handL=H(0.10, 0.30, 0.84, (-0.8, 0.4, 0), dir=(0.3, 0, -1)), handR=H(0.34, -0.12, 1.10, (-0.5, -0.8, -0.3), dir=(1, 0.05, -0.05), up=(0, 0, 1)), footL=F(0.20, 0.11, 0.12, (0.96, 0, 0.20)), footR=F(-0.20, -0.10, 0.15, (0.86, 0, -0.45)))
TOPLOOT2, TOPLOOT3 = dict(TOPLOOT, sack=2), dict(TOPLOOT, sack=3)
TOPWALK = dict({k: v for k, v in TOPLOOT.items() if k != "sack"}, handR=H(-0.14, -0.34, 0.92, (-0.7, -0.6, 0.2), dir=(0.1, 0, -1), up=(0, -1, 0)))
TOPSPENT = dict(SPENT, pelvis=((-0.10, 0, 0.62), (0, 26, 0)), chest=(0, 30, 0), head=(0, 0, 0), cape=dict(TOPLOOT["cape"], pts=[(-0.30, 0, 0.80), (-0.40, 0, 0.50), (-0.52, 0, 0.18)]))

# Second keys for held poses. Hip and boot contacts remain those of the signed poses.
INHALE = dict(EASE, chest=(6, -5, 2), head=(12, -2, 1), shrugL=(0, 0.013), shrugR=(0, 0.010))
SET = dict(READY, chest=(8, 38, 1), head=(4, -7, 0), shrugL=(0, 0.009))
BRACE = dict(SKID, chest=(9, 0, -1), head=(-2, -4, 2),
             handL=dict(SKID["handL"], at=(0.13, 0.66, 1.18)),
             handR=dict(SKID["handR"], at=(0.05, -0.66, 1.09)),
             cape=dict(SKID["cape"], pts=[(-0.34, 0.03, 1.02), (-0.44, 0.09, 0.79), (-0.38, 0.16, 0.52)]))
FLAIL = dict(TUMBLE, chest=(-18, 165, 4), head=(48, 177, -4),
             handL=dict(TUMBLE["handL"], at=(0.36, 0.30, 1.06)),
             handR=dict(TUMBLE["handR"], at=(0.36, -0.42, 0.75)),
             cape=dict(TUMBLE["cape"], twist=3.1, phase=1.9))
ABSORB = dict(LANDED, chest=(10, 34, 2), head=(0, 2, 0), shrugR=(0, 0.026))
EXHALE = dict(SPENT, chest=(2, 44, 0), head=(-5, 15, -3))
PUMP = dict(VICTOR, chest=(-12, -5, -7), head=(10, -16, -5),
            handL=dict(VICTOR["handL"], at=(0.16, 0.49, 1.61)),
            cape=dict(VICTOR["cape"], phase=1.6, twist=1.7))
