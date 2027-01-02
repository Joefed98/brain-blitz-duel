"""How each of them stands, and the poses our games need."""
from squad import *
HIP = lambda: Hd(-.03, .22, -.66, (-.35, 1, 0), "fist", dir=(.45, -.75, -.45), up=(.3, .6, .6))
SIDE = lambda x=.04, y=.26, z=-.60, sh="fist": Hd(x + .03, y * .62, z * 1.02, (-.8, .6, 0), sh, dir=(.12, -.05, -1), up=(.15, 1, 0))
HANG = lambda x=.06, y=.20, sh="loose": Hd(x, y, -.93, (-.8, .5, 0), sh, dir=(.10, -.04, -1), up=(.15, 1, 0))
STAND = {
 # planted: feet wide, square on, fists hanging
 "ohm": P_((0, 0, .985), (0, 0, 0), (0, 3, 0), (0, -2, 0), HANG(.10, .34, "fist"), HANG(.10, .34, "fist"), Ft(0, .30, 0, (.88, .48, 0)), Ft(0, .30, 0, (.88, .48, 0))),
 # weight on one leg, a hand on her hip by the winch, chin up
 "volta": P_((0, -.05, .985), (4, 0, -5), (-6, -3, 5), (6, -4, -2), HANG(.02, .16), Hd(-.03, .24, -.64, (-.35, 1, 0), "fist", dir=(.45, -.75, -.45), up=(.3, .6, .6)), Ft(.12, .26, 0, (.90, .44, 0)), Ft(-.02, .08, 0, (.96, .28, 0))),
 # on the balls of her feet, already going
 "amp": P_((.02, 0, .965), (-8, 6, 0), (-16, 10, 0), (12, -8, 0), Hd(.36, .06, -.18, (-.4, .9, -.6), "fist"), Hd(-.16, .30, -.40, (-.9, .5, .2), "fist", dir=(.7, 0, -.7)), Ft(.20, .20, 0, (.97, .22, 0)), Ft(-.24, .20, .05, (.90, .28, -.34))),
 # side on and very still, chin down, one fist held up as if it had something in it
 "farad": P_((0, 0, .985), (10, 0, 0), (14, -3, 0), (-18, 7, 0), HANG(.0, .16, "fist"), Hd(.40, .06, -.20, (-.4, 1, -.5), "fist", dir=(.62, -.30, .60), up=(-.6, .3, .7)), Ft(.10, .22, 0, (.95, .30, 0)), Ft(-.12, .22, 0, (.82, .58, 0))),
 # feet planted flat, as if the floor were a hull, arms off her sides the way a pressure suit holds them
 "gauss": P_((0, 0, .985), (0, 0, 0), (4, -2, 0), (-4, 0, 3), HANG(.10, .40), HANG(.16, .36), Ft(.02, .24, 0, (.92, .40, 0)), Ft(.0, .24, 0, (.90, .44, 0)))}
GAME = {
 # one hand on the vine at the bottom of the arc, legs thrown ahead
 "swing": P_((.30, 0, .975), (0, -40, 0), (-30, -22, 6), (-34, 0, 0), Hd(.10, -.22, .93, (-.4, .9, 0), "fist", dir=(.08, -.35, 1), up=(-1, 0, 0)), Hd(-.55, .35, -.40, (-.5, .4, -.7), "open", dir=(-.85, .3, -.1), up=(-.1, .3, 1)), Ft(.98, .10, .50, (.86, 0, .5), pole=(.6, 0, 1)), Ft(.68, .10, .27, (.76, 0, -.62), pole=(1, 0, .8))),
 # both feet and a hand on the wall ahead, looking up over the shoulder
 "wall": P_((.02, 0, .775), (0, -14, 0), (-24, 4, 0), (-44, -16, 0), Hd(.86, -.10, .30, (-.2, .7, -.7), "open", dir=(.25, .05, 1), up=(-1, 0, .2)), Hd(-.62, .42, -.20, (-.6, .4, -.3), "open", dir=(-.9, .3, .1), up=(0, .2, 1)), Ft(.60, .14, .79, (.08, 0, 1), up=(-1, 0, 0), pole=(.3, .4, 1)), Ft(.60, .14, .315, (.08, 0, 1), up=(-1, 0, 0), pole=(.5, .4, 1))),
 # nothing to stand on: knees soft, arms out, drifting
 "drift": P_((0, 0, 1.12), (6, -10, 8), (-10, 6, 6), (8, -8, 0), Hd(.42, .62, .18, (-.5, .5, -.6), "open", dir=(.6, .7, .3), up=(-.3, 0, 1)), Hd(.10, .74, -.34, (-.7, .4, -.4), "open", dir=(.2, .8, -.4), up=(-.2, 0, 1)), Ft(.30, .22, .52, (.75, .15, -.64), pole=(1, .5, .5)), Ft(-.34, .16, .22, (.40, .1, -.91), pole=(1, .3, .1))),
 # the arena: low, square and ready to be hit
 "guard": P_((0, 0, .90), (0, 8, 0), (0, 10, 0), (0, -6, 0), Hd(.48, .22, -.36, (-.5, .8, -.4), "fist"), Hd(.42, .26, -.42, (-.5, .8, -.4), "fist"), Ft(.12, .30, 0, (.9, .4, 0)), Ft(-.18, .30, 0, (.9, .45, 0)))}
try: FLOW
except NameError: from body import FLOW
FLOW.update({"swing": ((-.85, .05, -.75), (-1, .05, -.15)), "wall": ((-.8, 0, -.75), (-1, .1, -.30)), "drift": ((-.5, .25, -.8), (-.7, .6, .1)), "guard": ((-.5, .05, -1), (-.55, .15, -.8))})
def captain(n): return n
def pose_of(d, name):
    p = STAND.get(d) if name == "stand" else GAME.get((d, name)) or GAME.get(name) or K.POSES[name]; return {**p, "name": f"{d}-{name}"}
