"""The Captain's poses for the second five: on the rocket bike and on the board. The signed figure and its rig are untouched.
RIG is a checkout of docs/design/mockups-dec-2026/party-games from claude/party-games-mockups-dec24."""
import os, sys
RIG = os.environ["RIG"]; sys.path.insert(0, os.path.join(RIG, "cast-4", "source"))
from crew import *
import body
S = HE.K; P_, H, F = S.P_, S.H, S.F; S.CACHE = os.environ.get("SCULPT_CACHE", S.CACHE)
fist = lambda x, y, z, pole=(-.4, .8, -.4), **k: H(x, y, z, pole, "fist", **k)
opn = lambda x, y, z, pole=(-.5, .8, 0), **k: H(x, y, z, pole, "open", **k)
MOVES = {
 # up off the seat, arms on the bars, looking down the track
 "ride": P_((-.16, 0, .92), (0, 34, 0), (0, 46, 0), (0, -20, 0), fist(.50, .10, -.30, (-.3, .9, .3), dir=(.6, -.3, -.7)), fist(.50, .10, -.30, (-.3, .9, .3), dir=(.6, -.3, -.7)), F(.10, .20, .36, (.95, .1, -.15), pole=(1, .5, .5)), F(.10, .20, .36, (.95, .1, -.15), pole=(1, .5, .5))),
 # flat along the tank: the spin
 "tuck": P_((-.42, 0, .84), (0, 62, 0), (0, 78, 0), (0, -30, 0), fist(.42, .12, -.26, (-.5, .9, .1), dir=(.6, -.3, -.7)), fist(.42, .12, -.26, (-.5, .9, .1), dir=(.6, -.3, -.7)), F(-.06, .20, .36, (.95, .1, -.15), pole=(1, .5, .7)), F(-.06, .20, .36, (.95, .1, -.15), pole=(1, .5, .7))),
 # one fist off the bars, sat tall
 "salute": P_((-.24, 0, .86), (0, 6, 0), (-10, 2, 0), (-16, -10, 0), fist(.56, .02, -.36, (-.3, .9, .1), dir=(.6, -.3, -.7)), fist(.14, .18, .66, (-.4, .9, 0), dir=(.1, .1, 1), up=(-1, 0, 0)), F(.10, .22, .36, (.95, .1, -.15), pole=(1, .5, .5)), F(.10, .22, .36, (.95, .1, -.15), pole=(1, .5, .5))),
 # on the board: x is out of the wave towards us, y is the way he travels
 "crouch": P_((-.08, 0, .60), (22, 30, 0), (26, 44, 6), (30, -18, 0), opn(.22, .60, -.12, dir=(.3, 1, .1), up=(0, 0, 1)), opn(-.04, .62, .12, dir=(-.3, 1, .2), up=(0, 0, 1)), F(.10, .40, 0, (.75, .66, 0), pole=(1, .6, .5)), F(.04, .40, 0, (.95, -.2, 0), pole=(1, .5, .5))),
 "climb": P_((-.04, -.02, .78), (20, 12, 0), (30, 18, 0), (34, -10, 0), opn(.18, .62, .22, dir=(.2, 1, .4), up=(0, 0, 1)), opn(-.20, .56, -.22, dir=(-.4, 1, -.2), up=(0, 0, 1)), F(.08, .38, 0, (.75, .66, 0), pole=(1, .6, .4)), F(.0, .36, 0, (.95, -.2, 0), pole=(1, .5, .4))),
 # low in the tube, a hand in the fire behind him
 "tube": P_((-.10, 0, .52), (24, 34, 0), (30, 50, 0), (36, -26, 0), opn(.34, .50, .02, dir=(.4, 1, .1), up=(0, 0, 1)), opn(-.30, .52, .10, dir=(-.6, 1, .1), up=(0, 0, 1)), F(.12, .40, 0, (.75, .66, 0), pole=(1, .7, .6)), F(.06, .42, 0, (.95, -.2, 0), pole=(1, .6, .6))),
 # stood up with both arms thrown high
 "soul": P_((0, 0, .93), (18, -4, 0), (22, -12, 0), (22, -16, 0), opn(.06, .36, .62, (-.5, .9, 0), dir=(.1, .5, 1), up=(-1, 0, 0)), opn(.02, .34, .64, (-.5, .9, 0), dir=(0, .5, 1), up=(-1, 0, 0)), F(.06, .30, 0, (.75, .66, 0), pole=(1, .5, .3)), F(.0, .28, 0, (.95, .1, 0), pole=(1, .4, .3))),
 # off it: thrown, arms and legs everywhere
 "wipe": P_((0, 0, 1.0), (30, -40, 20), (10, -60, 10), (10, -30, 0), opn(.20, .62, .30, dir=(.3, 1, .5), up=(0, 0, 1)), opn(-.30, .60, .20, dir=(-.4, 1, .3), up=(0, 0, 1)), F(.66, .34, .74, (.6, .3, .6), pole=(.6, .5, 1)), F(.40, .42, .30, (.5, .4, -.7), pole=(1, .6, .2))),
 "sat": P_((0, 0, .17), (0, -14, 0), (0, 26, 0), (0, 42, 0), H(.40, .02, -.16, (-.1, 1, -.2), "loose", dir=(.8, -.2, -.5)), H(.40, .02, -.16, (-.1, 1, -.2), "loose", dir=(.8, -.2, -.5)), F(.58, .20, 0, (.95, .3, 0), pole=(.3, .3, 1)), F(.50, .22, 0, (.95, .3, 0), pole=(.3, .3, 1))),
}
S.POSES.update(MOVES)
body.FLOW.update({  # which way the cape streams: (off the shoulders, at the hem)
 "ride": ((-1, .05, .05), (-1, .05, .25)), "tuck": ((-1, .04, .35), (-1, 0, .10)), "salute": ((-1, .05, -.35), (-1, .1, .05)),
 "crouch": ((-.5, -1, .05), (-.2, -1, .25)), "climb": ((-.5, -1, -.35), (-.2, -1, -.05)), "tube": ((-.4, -1, .0), (-.1, -1, .2)), "soul": ((-.6, -1, -.55), (-.3, -1, -.2)), "wipe": ((-.7, -.5, .5), (-.6, -.4, .9)), "sat": ((-.9, .05, -.45), (-1, .1, -.03))})
