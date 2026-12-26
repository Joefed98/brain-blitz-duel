from lib import *; from parts import *
HUE = ["#1fc8ff", "#ff9a1f", "#ff3fae", "#4fe06a", "#8f63ff"]; SR = dict(g=30, w=35, h=35, F=62)
def city(k, alive):
    c = P(75 + k * 120, 770); r = random.Random(k + 3); gl = mat("dome", "#bff2ff", 0, .02, glass=1, alpha=.35); bd = mat("bd", "#26304c", .7, .35); wn = mat("wn", "#000000", 0, .5, "#ffd48a", 5); wc = mat("wc", "#000000", 0, .5, "#5fe6ff", 5); rn = mat("rim", "#aab4d0", 1, .25); bk = mat("burnt", "#171313", .4, .8)
    cyl((c.x, c.y - 1.2, 0), (c.x, c.y - .1, 0), 4.6, rn if alive else bk, n=48)
    for q in range(9):
        x = -3 + q * .75; h = (3.4 - abs(x) * .75 + r.random() * .7) * (1 if alive else .28 + .3 * r.random()); box((c.x + x, c.y + h / 2, r.uniform(-1, .6)), (.62, h, .62), bd if alive else bk, .05, rot=(0, 0, 0 if alive else r.uniform(-.3, .3)))
        if alive:
            for j in range(int(h / .32)):
                for i in (-1, 1):
                    if r.random() < .62: box((c.x + x + i * .14, c.y + .2 + j * .32, 1.0), (.12, .13, .05), wn if r.random() < .75 else wc, 0)
    if alive: ball(4.0, gl, (c.x, c.y, 0), None, 5)
def run(f, s):
    reset(22, 2, True); world((.10, .13, .24), .9, (.5, .55, .8)); cam_ortho(); studio()
    gr = mat("ground", "#3a3450", .3, .75, bump=.6, scale=1.4); cyl((0, -160.2, -4), (0, -160.2, 4), 122.6, gr, n=400).rotation_euler = (0, 0, 0)
    lathe([(122.6, -8), (122.6, 8)], gr, 400, None, (0, -36.8 - 122.6 + .2, 0)); dm = s["domes"] if f != "win" else s["domes"]
    for k in range(3): city(k, dm[k])
    for q in s["ships"]: ship(q["k"], HUE[q["col"]], P(q["x"], q["y"]), SR[q["k"]] / dict(g=30, w=35, h=35, F=62)[q["k"]], roll=math.cos(q["a"]) * .22 * q["dir"], charge=q["fire"] < 40)
    for m in s["ms"]: missile(P(m["x"], m["y"], 1.5), -m["a"], HUE[m["col"]], 1.45 if m["big"] else 1.05)
    if f == "win": pieces("F", HUE[2], P(195, 200), 1.0, 3, 2.6)
