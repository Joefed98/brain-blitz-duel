"""Poses the signed Captain for the party games. Every suit is fitted over these same bodies.
Run from cast-codex-4 (branch codex/joulz-cast-dec26): python poses.py <out> [pose ...]"""
import sys, os
from pathlib import Path
import numpy as np
CAST = Path(os.environ["CAST"])
sys.path.insert(0, str(CAST / "cast/source"))
import heroes as h
K, F, H, P_ = h.K, h.Ft, h.Hd, h.P_
POSES = dict(K.POSES)
POSES.pop("fist", None)
POSES.update(
    captain=h.pose_of("captain", "stand"),
    # feet drawn up over the arm, arms thrown wide
    jump=P_((0, 0, 1.30), (0, 16, 0), (0, 10, 0), (0, 6, 0), H(.16, .70, .42, (-.5, .5, -.6), "open", dir=(.2, .7, .7), up=(-.6, 0, .8)), H(.10, .74, .34, (-.5, .5, -.6), "open", dir=(.2, .7, .7), up=(-.6, 0, .8)), F(.10, .16, .62, (.72, .1, -.68), pole=(1, .4, .5)), F(-.12, .14, .50, (.60, .1, -.80), pole=(1, .4, .4))),
    leap=P_((0, 0, 1.24), (0, 18, 0), (-10, 16, 0), (4, 0, 0), H(.60, .22, .52, (0, .9, -.4), "open", dir=(.7, .2, .7), up=(-.7, 0, .7)), H(-.46, .56, .30, (-.6, .4, -.2), "open", dir=(-.6, .7, .3), up=(0, 0, 1)), F(.52, .04, .56, (.92, .1, .2), pole=(1, .2, .7)), F(-.72, .08, .46, (-.1, 0, -1), pole=(1, .1, -.4))),
    # walking in step: the one everybody does in Decoys
    march=P_((0, 0, .985), (5, 3, 0), (-8, 2, 0), (3, 0, 0), H(.36, .10, -.80, (-.8, .3, 0), "fist", dir=(.35, 0, -.9)), H(-.34, .14, -.80, (-.8, .3, 0), "fist", dir=(-.2, 0, -1)), F(-.30, .10, .06, (.84, .1, -.5), pole=(1, .1, .1)), F(.30, .10, .02, (.95, .1, .2), pole=(1, .1, .2))),
    # caught mid-stride, one foot off the floor and trying not to breathe
    freeze=P_((0, 0, .97), (0, 6, 4), (-10, 8, 4), (6, -4, 0), H(.46, .42, -.16, (-.4, .8, -.4), "open", dir=(.7, .5, .4), up=(-.4, 0, .9)), H(-.30, .62, -.10, (-.6, .5, -.4), "open", dir=(-.2, .8, .4), up=(-.3, 0, .9)), F(.34, .06, .40, (.90, .1, -.3), pole=(1, .1, .6)), F(-.02, .04, 0, (1, .2, 0))),
    # one arm out: that one
    point=P_((0, 0, .97), (-10, 4, 0), (-20, 6, 0), (18, 6, 0), H(-.02, .22, -.64, (-.35, 1, 0), "fist", dir=(.45, -.75, -.45), up=(.3, .6, .6)), H(.95, -.02, -.12, (0, .6, -.8), "open", dir=(1, 0, -.15), up=(0, 0, 1)), F(-.12, .22, 0, (.8, .55, 0)), F(.26, .12, 0, (1, .1, 0))),
    # aiming a strike down from a disc in the air
    aim=P_((-.04, 0, .74), (0, 26, 0), (-14, 34, 0), (12, 10, 0), H(.34, .14, -.52, (-.4, .9, 0), "fist"), H(.86, .04, -.34, (0, .7, -.7), "open", dir=(.85, 0, -.55), up=(.5, 0, .85)), F(.34, .22, 0, (.95, .3, 0), pole=(1, .4, .5)), F(-.40, .18, .06, (.8, .3, -.4), pole=(1, .4, .2))),
    # behind a shield, sliding sideways
    guard=P_((-.04, 0, .80), (0, 16, 0), (0, 20, 0), (0, -8, 0), H(.72, .06, -.10, (-.2, .9, -.5), "fist", dir=(.3, 0, .95), up=(1, 0, 0)), H(.72, .06, -.10, (-.2, .9, -.5), "fist", dir=(.3, 0, .95), up=(1, 0, 0)), F(.16, .44, 0, (.85, .5, 0), pole=(1, .7, .3)), F(-.20, .40, 0, (.85, .5, 0), pole=(1, .7, .3))),
    # something held out at arm's length, wanted by nobody
    hold=P_((-.02, 0, .95), (0, -4, 0), (0, -8, 0), (0, 10, 0), H(.80, -.12, .10, (0, .8, -.7), "open", dir=(.9, -.1, .4), up=(-.3, 0, 1)), H(.80, -.12, .10, (0, .8, -.7), "open", dir=(.9, -.1, .4), up=(-.3, 0, 1)), F(.24, .22, 0, (.95, .3, 0)), F(-.24, .22, 0, (.9, .4, 0))),
    # held high over the head
    lift=P_((0, 0, .985), (0, -4, 0), (0, -8, 0), (0, -14, 0), H(.12, .02, .96, (.2, 1, 0), "open", dir=(0, .1, 1), up=(-1, .1, 0)), H(.12, .02, .96, (.2, 1, 0), "open", dir=(0, .1, 1), up=(-1, .1, 0)), F(.08, .30, 0, (.9, .45, 0)), F(-.06, .30, 0, (.9, .45, 0))),
    # running with both arms wrapped round a load
    haul=P_((0, 0, .95), (6, 10, 0), (-8, 2, 0), (2, 4, 0), H(.50, -.26, -.44, (-.4, .9, -.3), "fist", dir=(.6, -.7, .1), up=(.2, 0, 1)), H(.50, -.26, -.50, (-.4, .9, -.3), "fist", dir=(.6, -.7, .1), up=(.2, 0, 1)), F(-.62, .06, .28, (.40, 0, -.92), pole=(1, .1, 0)), F(.46, .08, .22, (.95, 0, .24), pole=(1, .1, .6))),
    # diving full length
    dive=P_((0, 0, .74), (0, 72, 0), (0, 64, 0), (0, 20, 0), H(.42, .02, .88, (.3, .9, 0), "open", dir=(.5, 0, .85), up=(-.8, 0, .5)), H(.38, .06, .90, (.3, .9, 0), "open", dir=(.5, 0, .85), up=(-.8, 0, .5)), F(-.96, .10, .66, (-.7, 0, -.7), pole=(.4, .1, -1)), F(-.90, .12, .48, (-.6, 0, -.8), pole=(.4, .1, -1))),
    # down on one knee setting a bomb
    plant=P_((-.06, 0, .52), (0, 26, 0), (0, 40, 0), (0, -8, 0), H(.62, -.06, -.66, (-.2, .9, .2), "open", dir=(.5, -.1, -.8), up=(.8, 0, .5)), H(.10, .26, -.60, (-.6, .8, .1), "fist"), F(.36, .16, 0, (.98, .1, 0), pole=(1, .3, .9)), F(-.46, .10, .10, (.6, .1, -.78), pole=(1, .2, -.4))),
    # the winner: weight set, fist straight up
    champ=P_((0, 0, .985), (0, -2, 3), (10, -8, 4), (-4, -12, -2), H(-.02, .22, -.64, (-.35, 1, 0), "fist", dir=(.45, -.75, -.45), up=(.3, .6, .6)), H(.10, .12, .98, (.3, 1, .1), "fist", dir=(.05, 0, 1), up=(-1, .2, 0)), F(.04, .28, 0, (.92, .40, 0)), F(-.02, .24, 0, (.92, .40, 0))),
)
h.FLOW.update(jump=((-.6, .1, .2), (-.6, .2, .9)), leap=((-1, .1, .1), (-1, .1, .35)), march=((-.35, 0, -1), (-.40, .05, -1)), freeze=((-.8, .1, -.4), (-1, .2, -.2)), point=((-.4, .1, -1), (-.5, .3, -.8)), aim=((-.7, .1, -.4), (-.8, .4, -.2)), guard=((-.6, .3, -.7), (-.6, .7, -.4)), hold=((-.35, 0, -1), (-.3, .1, -1)), lift=((-.45, 0, -1), (-.5, .1, -.9)), haul=((-1, .05, -.2), (-1, .1, .1)), dive=((-1, 0, .3), (-1, .1, .5)), plant=((-.8, .1, -.4), (-.9, .2, -.4)), champ=((-.6, .1, -.8), (-1, .3, -.3)))
def build(tag):
    f = Path(sys.argv[1]) / (tag + ".npz")
    if f.exists(): return
    p = dict(POSES[tag], name="captain-stand" if tag == "captain" else tag)
    parts, j = h.captain(h.build_of(), p, p["name"], 1.22)
    data = {k: v for k, v in j.items() if isinstance(v, np.ndarray)}
    for k, (v, q) in parts.items(): data["v_" + k] = v.astype("f"); data["f_" + k] = q.astype("i")
    np.savez(f, **data); print(tag, flush=True)
if __name__ == "__main__":
    from multiprocessing import Pool
    with Pool(4) as pool: pool.map(build, sys.argv[2:] or list(POSES), chunksize=1)
