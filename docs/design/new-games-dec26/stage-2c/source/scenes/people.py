"""The Captain's signed model (party-games cast, source/captain on claude/party-games-mockups-dec24), posed for these games.
python people.py <folder holding his captain/ source> : writes /tmp/people/<pose>.npz. Names: dive, spread, fly0-2, run0-3, win, tumble"""
import sys, os, numpy as np
from multiprocessing import Pool
SRC = sys.argv[1] if len(sys.argv) > 1 and __name__ == "__main__" else os.environ.get("CAPTAIN", "")
if SRC: sys.path.insert(0, SRC); os.environ["CAPTAIN"] = SRC
def poses():
    import poses as Q; H, F = Q.H, Q.F
    cape = lambda z, sw=0, up=.0: dict(behind=True, pts=[(-.34, sw * .3, 1.16), (-.50, sw * .7, .86), (-.56 - up, sw, .50), (-.52 - up, sw * 1.3, .16)], width=.30, folds=3, amp=.045, phase=1.4 + sw * 3, twist=.6, across=(.05, .98, .1))
    dive = dict(pelvis=((0, 0, .90), (0, 4, 0)), chest=(0, 2, 0), head=(0, -26, 0), handL=H(-.20, .40, .88, (-.8, .5, 0), dir=(-.25, .35, -.9)), handR=H(-.20, -.40, .88, (-.8, -.5, 0), dir=(-.25, -.35, -.9)), footL=F(-.06, .13, .10, (.35, .1, -.93)), footR=F(-.10, -.13, .12, (.35, -.1, -.93)), cape=cape(0, .05))
    spread = dict(pelvis=((0, 0, .92), (0, 10, 0)), chest=(0, -8, 0), head=(0, -30, 0), handL=H(-.06, .72, 1.44, (-.6, .2, -.7), shape="open", dir=(0, .85, .5)), handR=H(-.06, -.72, 1.44, (-.6, -.2, -.7), shape="open", dir=(0, -.85, .5)), footL=F(-.26, .38, .24, (.1, .4, -.9), pole=(1, .3, .1)), footR=F(-.26, -.38, .24, (.1, -.4, -.9), pole=(1, -.3, .1)), cape=cape(0, .0, .2))
    fly = lambda k: dict(pelvis=((0, 0, .90), (0, 6, 0)), chest=(0, 2, 0), head=(0, -24, 0), handR=H(.10, -.20, 1.78, (-.3, -.8, .2), dir=(0, .05, 1)), handL=H(.10, .20 + .03 * k, 1.74, (-.3, .8, .2), dir=(0, -.05, 1)), footL=F(-.10 - .10 * k, .13, .12 + .10 * k, (.3, .1, -.95), pole=(1, .1, .1)), footR=F(-.28 + .1 * k, -.13, .28 - .1 * k, (.2, -.1, -.95), pole=(1, -.1, .1)), cape=cape(0, .08 - .08 * k))
    P = dict(dive=dive, spread=spread, win=Q.VICTOR, tumble=Q.TUMBLE); P.update({f"fly{k}": fly(k) for k in range(3)}); P.update({f"run{k}": Q.roof(k / 4) for k in range(4)}); P["stand"] = Q.BEHIND and Q.STAND; return P
def one(a):
    n, fine = a; import hero; r = hero.build(poses()[n], fine); r = r[0] if isinstance(r, tuple) else r; d = {}
    for k, v in r.items():
        if v is not None: d[k + "|v"] = np.asarray(v[0], np.float32); d[k + "|f"] = np.asarray(v[1], np.int32)
    os.makedirs("/tmp/people", exist_ok=True); np.savez("/tmp/people/" + n + ".npz", **d); return n, len(r), sum(len(v[1]) for v in r.values() if v is not None), sorted(r)
if __name__ == "__main__":
    J = [(n, 3.2 if n.startswith("run") else 1.8) for n in poses()]
    with Pool(4) as p:
        for q in p.imap_unordered(one, J): print(*q[:3], q[3] if q[0] == "dive" else "", flush=True)
