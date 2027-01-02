"""Live Wire. Retro: a giant circuit board at night, seen from above. The wires are the only light, so the longest one is what you look at."""
from pix import *
def board(W, H, k, seed=3, chips=()):
    cv = Canvas(W, H, k, "#0b1330"); q = random.Random(seed); g = 12
    for y in range(0, H, 2):
        for x in range(0, W, 2):
            if (x // 2 + y // 2) % 2 == 0: cv.rect(x, y, 2, 2, "#0d1637")
    occ = set()
    for i in range(int(W * H / 760)):   # copper traces: straight, then a 45 degree bend
        x, y = q.randrange(0, W // g) * g + 6, q.randrange(0, H // g) * g + 6; dx, dy = q.choice(((1, 0), (-1, 0), (0, 1), (0, -1))); P = [(x, y)]; c = q.choice(("#17275c", "#1b2f6b", "#14305e", "#26255f"))
        for s in range(q.randrange(2, 5)): l = q.randrange(1, 5) * g; x, y = x + dx * l, y + dy * l; P.append((x, y)); t = q.choice((1, -1)); e = g; (dx, dy) = (dx, dy); x, y = x + (dx or t) * e, y + (dy or t) * e; P.append((x, y))
        cv.line(P, c, 2, 0); [(cv.rect(a - 2, b - 2, 5, 5, "#33509c"), cv.rect(a - 1, b - 1, 3, 3, "#0b1330")) for a, b in (P[0], P[-1])]
    for i in range(int(W * H / 5200)):
        x, y = q.randrange(4, W - 10), q.randrange(4, H - 8); t = q.randrange(3)
        if t == 0: cv.rect(x, y, 9, 5, "#26345f"); cv.rect(x, y, 2, 5, "#7f8fc0"); cv.rect(x + 7, y, 2, 5, "#7f8fc0")
        if t == 1: cv.rect(x, y, 6, 6, "#1a2246"); cv.rect(x + 1, y + 1, 4, 3, "#3b4a86"); cv.glow(x + 2, y + 2, 2, 1, q.choice(("#38e8ff", "#ff4fb8")), .8)
        if t == 2: cv.rect(x, y, 4, 4, "#9a6a34"); cv.rect(x + 1, y + 1, 2, 2, "#e0a860")
    for x, y, w, h, c in chips: chip(cv, x, y, w, h, c)
    cv.line([(5, 6), (W - 6, 6), (W - 6, H - 7), (5, H - 7), (5, 6)], "#2a52d8", 2, .55, "#7fa2ff"); return cv
def chip(cv, x, y, w, h, c="#38e8ff"):
    cv.rect(x + 3, y + 5, w, h, "#060a1c")
    for i in range(4, w - 4, 6): cv.rect(x + i, y - 3, 3, h + 7, "#8b9ac8"); cv.rect(x + i, y + h + 2, 3, 2, "#56659a")
    cv.rect(x, y, w, h, "#1c2444"); cv.rect(x, y, w, 2, "#465590"); cv.rect(x, y + h - 5, w, 5, "#121833"); cv.rect(x + 3, y + 4, w - 6, h - 12, "#222c54")
    m = x + w // 2; n = y + h // 2 - 2; s = min(w, h) // 5; b = [(1, -4), (-4, 1), (0, 1), (-1, 4), (4, -1), (0, -1)]; P = [(m + a * s / 2, n + d * s / 2) for a, d in b]; cv.d.polygon(P, fill=rgb(c)); cv.n.polygon(P, fill=mix(c, "#000000", .3))
def smooth(P, n=10):
    P = [P[0]] + list(P) + [P[-1]]; o = []
    for i in range(1, len(P) - 2):
        a, b, c, d = P[i - 1:i + 3]
        for j in range(n): t = j / n; o.append(tuple(.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3) for k in (0, 1)))
    return o + [P[-2]]
def wire(cv, id, P, w=3, k=.9, sm=True):
    P = smooth(P) if sm else P; q = random.Random(len(P)); c = COL[id]; cv.line(P, c, w + 1, k * .8, mix(c, "#ffffff", .55))
    for i in range(5, len(P), 17): x, y = map(round, P[i]); cv.glow(x - 1, y - 3 + q.randrange(6), 1, 2, "#ffffff", .8)
    return P
def shadow(cv, x, y, r): cv.d.ellipse((x - r, y - r * .34, x + r, y + r * .34), fill=rgb("#070b1e"))
def man(cv, id, x, y, h, pose="run", flip=False, rim=True, mark=True, rot=0):
    shadow(cv, x, y, h * .20); cv.put(sprite(id, pose, h, flip=flip, rim=COL[id] if rim else None, rot=rot), x, y, id if mark else None)
def caught(cv, owner, id, x, y, h, pose="hang"):
    """Threaded on a wire: held by both hands, in the owner's light."""
    c = COL[owner]; shadow(cv, x, y, h * .18); cv.put(sprite(id, pose, h, rim=c), x, y, id); [cv.glow(round(x) + dx, round(y - h * .80), 3, 3, "#ffffff", 1) for dx in (-6, 3)]
def spark(cv, x, y, r, c="#fff3b0", n=16, seed=1):
    q = random.Random(seed)
    for i in range(n): a = i * math.tau / n + q.uniform(-.15, .15); l = r * q.uniform(.5, 1.15); cv.line([(x + math.cos(a) * r * .2, y + math.sin(a) * r * .2), (x + math.cos(a) * l, y + math.sin(a) * l)], c if i % 2 else "#ffffff", 2 if i % 3 == 0 else 1, 1)
    cv.d.ellipse((x - r * .24, y - r * .24, x + r * .24, y + r * .24), fill=(255, 255, 255)); cv.n.ellipse((x - r * .3, y - r * .3, x + r * .3, y + r * .3), fill=(255, 240, 180))
def order(cv, L): [f() for _, f in sorted(L, key=lambda t: t[0])]
def tv4():
    cv = board(480, 236, 4, 3, [(300, 40, 62, 40, "#38e8ff"), (56, 150, 50, 36, "#ff4fb8")]); H = 108
    s = wire(cv, "sam", [(150, 46), (210, 34), (262, 48), (276, 96), (250, 144), (196, 164), (136, 158), (106, 126), (112, 90), (136, 72), (150, 66)], 4); wire(cv, "nkechi", [(470, 70), (440, 100), (430, 150), (392, 176)], 4); wire(cv, "jo", [(300, 226), (330, 210), (350, 180), (322, 150)], 4)
    order(cv, [(188, lambda: caught(cv, "sam", "priya", 236, 188, H)), (112, lambda: man(cv, "sam", 170, 112, H, "run")), (168, lambda: man(cv, "jo", 306, 168, H, "back")), (200, lambda: man(cv, "nkechi", 386, 204, H, "back2"))]); return cv
def tv16():
    cv = board(480, 236, 4, 5, [(216, 96, 44, 34, "#38e8ff"), (398, 176, 40, 28, "#ff4fb8"), (30, 30, 40, 28, "#ff4fb8")]); H = 66; L = []
    a = wire(cv, "sam", [(112, 76), (92, 44), (118, 28), (170, 26), (206, 44), (206, 78), (180, 104), (136, 112), (98, 122), (66, 150), (60, 188), (92, 212), (140, 214)], 4); L += [(y, lambda i=i, x=x, y=y: caught(cv, "sam", i, x, y, H)) for i, x, y in (("oskar", 166, 86), ("dev", 118, 166), ("bilal", 72, 206), ("bart", 118, 232))]; L.append((226, lambda: man(cv, "sam", 166, 230, H, "run")))
    wire(cv, "kit", [(470, 30), (428, 18), (376, 24), (340, 46), (330, 84), (354, 112), (396, 116)], 4); L += [(y, lambda i=i, x=x, y=y: caught(cv, "kit", i, x, y, H)) for i, x, y in (("hana", 384, 84), ("rowan", 336, 104))]; L.append((132, lambda: man(cv, "kit", 414, 134, H, "run")))
    wire(cv, "priya", [(300, 230), (330, 206), (330, 178), (296, 160)], 4); L.append((172, lambda: man(cv, "priya", 282, 174, H, "back")))
    wire(cv, "tamsin", [(476, 226), (456, 206), (452, 176)], 4); L += [(y, lambda i=i, x=x, y=y, p=p: man(cv, i, x, y, H, p)) for i, x, y, p in (("tamsin", 450, 184, "back2"), ("jo", 238, 88, "back"), ("nkechi", 204, 184, "run2"), ("ali", 290, 84, "back2"), ("freya", 356, 214, "back"), ("lu", 440, 92, "run2"), ("marcus", 30, 110, "run"))]; wire(cv, "nkechi", [(224, 228), (238, 206), (224, 190), (206, 180)], 3); wire(cv, "jo", [(272, 34), (262, 58), (244, 76)], 3); wire(cv, "ali", [(330, 30), (314, 56), (296, 70)], 3); wire(cv, "freya", [(390, 230), (376, 214), (360, 204)], 3); wire(cv, "lu", [(474, 66), (458, 80), (444, 82)], 3); wire(cv, "marcus", [(8, 74), (16, 96), (30, 100)], 3)
    order(cv, L); return cv
def moment():
    cv = board(480, 236, 4, 8, [(390, 24, 56, 40, "#ff4fb8")]); H = 104; wire(cv, "sam", [(60, 40), (110, 58), (168, 72), (214, 96), (236, 124)], 5, 1); wire(cv, "sam", [(262, 146), (300, 176), (360, 188), (420, 176)], 5, 1); wire(cv, "jo", [(330, 20), (300, 70), (262, 112), (226, 150), (206, 186)], 5, 1); spark(cv, 249, 134, 34, n=22)
    order(cv, [(96, lambda: man(cv, "sam", 58, 120, H, "front")), (120, lambda: cv.put(sprite("priya", "cheer", H, rim=COL["sam"]), 150, 138, "priya")), (200, lambda: man(cv, "jo", 206, 226, H, "back2")), (190, lambda: cv.put(sprite("nkechi", "cheer", H, rim=COL["sam"]), 348, 200, "nkechi")), (191, lambda: cv.put(sprite("ali", "cheer", H, rim=COL["sam"]), 432, 212, "ali"))]); return cv
def phone():
    cv = board(195, 422, 4, 11, [(18, 70, 46, 34, "#ff4fb8"), (132, 236, 44, 32, "#38e8ff")]); wire(cv, "sam", [(180, 20), (150, 60), (160, 110), (124, 140), (70, 130), (44, 170), (60, 214), (96, 214)], 5, 1); shadow(cv, 98, 224, 26); caught(cv, "sam", "priya", 142, 164, 92); man(cv, "sam", 98, 226, 128, "run2"); return cv
if __name__ == "__main__":
    F = {"tv-4": tv4, "tv-16": tv16, "moment": moment, "phone": phone}
    for k in sys.argv[1:] or F: cv = F[k](); cv.save("wire/" + k, *((780, 1688) if k == "phone" else (1920, 944)))
