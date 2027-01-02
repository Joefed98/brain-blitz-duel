"""Last Floor. Retro: a doll's house of a hotel, cut open side-on at night. Each storey is its own colour, so you can tell how far you've fallen without counting."""
from pix import *
from wire import spark
ROOMS = {  # wall, stripe, skirting, floor top, floor side, light
 "attic": ("#6a4a8c", "#5f4180", "#3c2a5c", "#f0c27a", "#b5763c", "#ffd98a"), "bed": ("#3f6fb0", "#3966a3", "#254a80", "#ffd9e6", "#c9708f", "#ffe9b0"), "kitchen": ("#e0a24a", "#d6963e", "#93591f", "#f4f1e4", "#a9b4c4", "#fff1c0"), "bath": ("#3fa79a", "#389a8e", "#1f6a66", "#dff7f4", "#6fb4c4", "#d8fbff"), "disco": ("#4a2a7a", "#412470", "#28124f", "#ff7ad8", "#8a3cc0", "#ff7ad8"), "cellar": ("#4a4a5c", "#424254", "#2a2a38", "#9aa0b4", "#5c6278", "#ffb45a")}
def sky(cv, H):
    for y in range(cv.h): cv.rect(0, y, cv.w, 1, mix("#141a4a", "#c0587a", min(1, max(0, (y / H - .05) * 1.05)) ** 1.5) if (y // 3) % 1 == 0 else "#000000")
    for y in range(0, cv.h, 6): 
        for x in range((y // 6) % 2 * 2, cv.w, 4): cv.rect(x, y + 5, 2, 1, mix("#141a4a", "#c0587a", min(1, max(0, ((y + 9) / H - .05) * 1.05)) ** 1.5))
    q = random.Random(4); [cv.glow(q.randrange(cv.w), q.randrange(int(H * .5)), 1, 1, "#dfe6ff", .7) for _ in range(60)]
    x = 0
    while x < cv.w: w = q.randrange(16, 34); h = q.randrange(50, 150); cv.rect(x, H - h, w, h, "#241f4e"); [cv.rect(x + 3 + i * 5, H - h + 5 + j * 7, 2, 3, "#e8a45a") for i in range((w - 5) // 5) for j in range(h // 7 - 1) if q.random() < .28]; x += w + q.randrange(0, 5)
def moon(cv, x, y, r=13): cv.d.ellipse((x - r, y - r, x + r, y + r), fill=rgb("#fff1c9")); cv.n.ellipse((x - r, y - r, x + r, y + r), fill=rgb("#8a7a52")); [cv.d.ellipse((x + a - c, y + b - c, x + a + c, y + b + c), fill=rgb("#ead6a0")) for a, b, c in ((-4, -3, 3), (5, 4, 2), (3, -6, 1))]
def lamp(cv, x, y, c, l=7): cv.rect(x, y, 1, l, "#1a1630"); cv.rect(x - 4, y + l, 9, 3, "#2c2548"); cv.rect(x - 3, y + l - 2, 7, 2, "#2c2548"); cv.glow(x - 3, y + l + 3, 7, 2, c, 1.0)
def window(cv, x, y, w=18, h=20): cv.rect(x - 2, y - 2, w + 4, h + 4, "#f4ead2"); cv.rect(x, y, w, h, "#243074"); cv.rect(x + 2, y + 3, 2, 2, "#dfe6ff"); cv.rect(x + w - 6, y + 8, 1, 1, "#dfe6ff"); cv.rect(x + w // 2, y, 2, h, "#f4ead2"); cv.rect(x, y + h // 2, w, 2, "#f4ead2"); cv.rect(x - 4, y + h + 2, w + 8, 2, "#c9b88e")
def furnish(cv, kind, x0, x1, y0, y1, seed):
    """y1 is the floor. Everything stays paler or darker than the players, never brighter."""
    q = random.Random(seed); w = x1 - x0; R = cv.rect
    if kind == "attic":
        window(cv, x0 + w // 2 - 9, y0 + 9); [(R(x, y1 - 14, 18, 14, "#8a5a34"), R(x, y1 - 14, 18, 3, "#a87244"), R(x + 8, y1 - 14, 3, 14, "#d0a060")) for x in (x0 + 14, x1 - 60)]; R(x0 + 18, y1 - 25, 13, 11, "#9c683c"); R(x1 - 30, y1 - 24, 3, 24, "#54391f"); R(x1 - 36, y1 - 26, 15, 3, "#54391f"); R(x0 + 70, y1 - 9, 22, 9, "#4c3a78"); R(x0 + 68, y1 - 11, 26, 3, "#6d55a0")
    if kind == "bed":
        for bx in (x0 + 10, x1 - 66): R(bx, y1 - 22, 4, 22, "#7a4a2c"); R(bx + 52, y1 - 14, 4, 14, "#7a4a2c"); R(bx + 4, y1 - 12, 48, 8, "#c9d6f0"); R(bx + 18, y1 - 14, 34, 9, "#8c4a78"); R(bx + 18, y1 - 14, 34, 2, "#a8608f"); R(bx + 5, y1 - 17, 12, 6, "#eef2ff")
        window(cv, x0 + w // 2 - 24, y0 + 11); window(cv, x0 + w // 2 + 12, y0 + 11); R(x0 + w // 2 - 6, y1 - 14, 12, 14, "#5f3a22"); cv.glow(x0 + w // 2 - 3, y1 - 21, 6, 5, "#ffd98a", .7)
    if kind == "kitchen":
        for i in range(0, w, 6):
            if (i // 6) % 2: R(x0 + i, y0 + 1, 6, 5, "#c9863a")
        R(x0 + 12, y1 - 38, 20, 38, "#c4d4dc"); R(x0 + 12, y1 - 24, 20, 1, "#8fa3b0"); R(x0 + 28, y1 - 34, 2, 7, "#74879a"); R(x0 + 28, y1 - 20, 2, 9, "#74879a"); R(x0 + 40, y1 - 17, 74, 17, "#b0662e"); R(x0 + 38, y1 - 19, 78, 3, "#e8dcc4"); [R(x0 + 44 + i * 18, y1 - 13, 14, 11, "#9a5524") for i in range(4)]; R(x0 + 50, y1 - 25, 11, 6, "#a83a34"); R(x0 + 47, y1 - 24, 17, 1, "#7c2824"); R(x0 + 86, y1 - 27, 7, 8, "#7f93a0"); [R(x1 - 80 + i * 13, y0 + 12, 8, 8, ("#a8483c", "#4a7c8c", "#8c9c4a", "#a8483c", "#6a5a8c")[i]) for i in range(5)]; R(x1 - 84, y0 + 20, 68, 2, "#8a5424"); R(x1 - 60, y1 - 15, 40, 3, "#8a5424"); R(x1 - 56, y1 - 12, 3, 12, "#6f421a"); R(x1 - 27, y1 - 12, 3, 12, "#6f421a")
    if kind == "bath":
        [R(x0 + i, y1 - 20 + j, 7, 6, "#4fb8ab") for i in range(1, w - 6, 8) for j in (0, 7, 14)]; R(x0 + 16, y1 - 15, 48, 11, "#e6f2f4"); R(x0 + 13, y1 - 17, 54, 3, "#fbffff"); R(x0 + 20, y1 - 4, 4, 4, "#c9a24a"); R(x0 + 56, y1 - 4, 4, 4, "#c9a24a"); [cv.d.ellipse((x0 + 20 + i * 8, y1 - 23 + (i % 2) * 2, x0 + 28 + i * 8, y1 - 15), fill=rgb("#d8f4f6")) for i in range(5)]; R(x1 - 40, y1 - 14, 14, 14, "#d6e8ec"); R(x1 - 42, y1 - 16, 18, 3, "#fbffff"); R(x1 - 44, y0 + 10, 22, 18, "#cfb27a"); R(x1 - 42, y0 + 12, 18, 14, "#a4dce4"); window(cv, x0 + w // 2 - 9, y0 + 9)
    if kind == "disco":
        for i in range(0, w - 9, 10): cv.rect(x0 + i, y0 + 8 + (i * 7 % 23), 6, 3, ("#6a3aa8", "#3a5ab8", "#a83a8c")[i // 10 % 3])
        m = x0 + w // 2; R(m, y0, 1, 6, "#1a1030"); cv.d.ellipse((m - 8, y0 + 5, m + 8, y0 + 21), fill=rgb("#b8c4e8")); [cv.glow(m - 6 + i % 4 * 4, y0 + 8 + i // 4 * 4, 2, 2, ("#ffffff", "#ff9ae0", "#8fe8ff")[i % 3], .7) for i in range(12)]; [(R(x, y1 - 32, 16, 32, "#1f1238"), cv.d.ellipse((x + 2, y1 - 16, x + 13, y1 - 5), fill=rgb("#5a3a8c")), cv.d.ellipse((x + 4, y1 - 28, x + 11, y1 - 21), fill=rgb("#5a3a8c"))) for x in (x0 + 10, x1 - 26)]
    if kind == "cellar":
        [R(x0 + ((j // 8) % 2) * 9 + i, y0 + j, 16, 7, "#52526a" if (i + j) % 5 else "#5c5c76") for j in range(0, y1 - y0, 8) for i in range(0, w - 20, 18)]; [(R(x, y1 - 20, 18, 20, "#7a4a2a"), R(x, y1 - 16, 18, 2, "#3a3a4a"), R(x, y1 - 6, 18, 2, "#3a3a4a")) for x in (x0 + 12, x0 + 34, x1 - 46)]; R(x0 + 22, y1 - 36, 18, 16, "#8a5632"); R(x1 - 110, y1 - 28, 30, 28, "#6a3228"); R(x1 - 106, y1 - 16, 22, 10, "#241018"); cv.glow(x1 - 103, y1 - 12, 16, 6, "#ff8a3a", .9); R(x1 - 100, y0, 8, y1 - y0 - 28, "#7a3a2e")
def tiles(cv, x0, x1, y, tw, kind, st):
    """st: one letter a tile. = whole, x cracked, . gone, ! breaking now."""
    top, side = ROOMS[kind][3], ROOMS[kind][4]
    for i, ch in enumerate(st):
        x = x0 + i * tw
        if ch == ".": cv.rect(x, y, 2, 3, side); cv.rect(x + tw - 2, y, 2, 3, side); continue
        if ch == "!":
            q = random.Random(i); [cv.rect(x + q.randrange(-3, tw), y + 4 + q.randrange(0, 22), q.randrange(3, 8), q.randrange(2, 5), q.choice((top, side))) for _ in range(11)]; continue
        cv.rect(x, y, tw, 8, side); cv.rect(x, y, tw, 3, top); cv.rect(x + tw - 1, y, 1, 8, mix(side, "#000000", .45)); cv.rect(x, y + 7, tw, 1, mix(side, "#000000", .35))
        if ch == "x": m = x + tw // 2; cv.line([(m - 7, y), (m - 3, y + 3), (m - 5, y + 7)], "#20122e", 1, 0); cv.line([(m + 1, y), (m - 1, y + 4), (m + 4, y + 7)], "#20122e", 1, 0); cv.line([(m + 7, y), (m + 5, y + 3)], "#20122e", 1, 0); cv.rect(x, y, tw, 1, "#ff6a4a"); cv.n.rectangle((x, y, x + tw - 1, y), fill=(200, 70, 40))
def house(k, x0, tw, n, storeys, sh, st, top=22, seed=2, W=480, H=236):
    cv = Canvas(W, H, k); sky(cv, H); moon(cv, 34, 34); x1 = x0 + n * tw; wl = "#c9584a"
    cv.rect(x0 - 9, top, 9, H, "#8c3a3c"); cv.rect(x1, top, 9, H, "#6e2c34"); [cv.rect(x0 - 9 + (j // 5 % 2) * 4, top + j, 4, 4, "#a5484a") for j in range(0, H, 5)]; [cv.rect(x1 + (j // 5 % 2) * 4, top + j, 4, 4, "#84383e") for j in range(0, H, 5)]
    for i in range(top): e = (top - i) * 1.4; cv.rect(round(x0 - 16 + e), i, round(x1 - x0 + 32 - 2 * e), 1, "#3a4c8c" if i % 5 else "#2c3a70")
    cv.rect(x0 - 18, top - 3, x1 - x0 + 36, 4, "#f4ead2"); ys = []
    for i, kd in enumerate(storeys):
        y0 = top + 1 + i * sh; y1 = y0 + sh - 8; w, s, sk, *_ = ROOMS[kd]; cv.rect(x0, y0, x1 - x0, sh, w)
        for a in range(0, x1 - x0, 8): cv.rect(x0 + a, y0, 4, sh, s)
        cv.rect(x0, y0, x1 - x0, 3, mix(sk, "#000000", .25)); cv.rect(x0, y1 - 4, x1 - x0, 4, sk); furnish(cv, kd, x0, x1, y0, y1, seed + i); [lamp(cv, x0 + round((x1 - x0) * f), y0, ROOMS[kd][5]) for f in (.22, .78)]; ys.append(y1)
        ov = Image.new("RGB", (x1 - x0, sh), rgb(mix(w, "#101028", .35))); b = (x0, y0, x1, min(H, y0 + sh)); cv.art.paste(Image.blend(cv.art.crop(b), ov.crop((0, 0, x1 - x0, b[3] - y0)), .28), b)
    for y, s, kd in zip(ys, st, storeys): tiles(cv, x0, x1, y, tw, kd, s)
    return cv, ys
def man(cv, id, x, y, h, pose, flip=False, rot=0, rim=True): cv.put(sprite(id, pose, h, flip=flip, rot=rot, rim=COL[id] if rim else None), x, y, id)
def boom(cv, x, y, c, seed=1):
    q = random.Random(seed); spark(cv, x, y, 13, n=12, seed=seed)
    for i in range(12): cv.rect(round(x + q.uniform(-20, 20)), round(y + q.uniform(-16, 14)), q.randrange(2, 6), q.randrange(2, 5), ROOMS[c][3 + i % 2])
def drop(cv, x, y, l, c): [cv.rect(x + d, y - l - e, 1, l, c) for d, e in ((-9, 4), (-3, 0), (4, 7), (10, 2))]
def tv4():
    cv, ys = house(4, 66, 29, 12, ["attic", "kitchen", "cellar"], 72, ["=x==.=x===.=", "==x=.====x==", "============"]); H = 80; man(cv, "sam", 104, ys[0], H, "run"); man(cv, "nkechi", 330, ys[0], H, "front"); boom(cv, 330, ys[0] + 8, "attic"); man(cv, "jo", 326, ys[1] - 6, H, "stomp"); drop(cv, 204, ys[1] - 30, 22, "#ffffff"); man(cv, "priya", 204, ys[1] + 6, H, "fall"); return cv
def tv16():
    cv, ys = house(4, 24, 27, 16, ["attic", "bed", "disco", "cellar"], 54, ["==x=.=xx==.=x===", "=.==x===.==x==.=", "===x=.==x===.x==", "================"]); H = 60; boom(cv, 316, ys[0] + 6, "attic", 4); boom(cv, 110, ys[0] + 6, "attic", 5)
    for id, x, s, p, f in (("sam", 52, 0, "run", 0), ("nkechi", 176, 0, "back", 0), ("ali", 262, 0, "front", 0), ("kit", 380, 0, "back2", 0), ("freya", 44, 1, "run2", 0), ("rowan", 108, 1, "stomp", 0), ("tamsin", 216, 1, "run", 0), ("bilal", 312, 1, "stomp", 0), ("lu", 436, 1, "back", 0), ("jo", 60, 2, "stomp", 0), ("hana", 134, 2, "run", 0), ("oskar", 286, 2, "back2", 0), ("bart", 430, 2, "front", 0), ("marcus", 120, 3, "run2", 0), ("dev", 372, 3, "stomp", 0)): man(cv, id, x, ys[s] - (9 if p == "stomp" else 0), H, p)
    drop(cv, 254, ys[1] - 6, 22, "#ffffff"); man(cv, "priya", 254, ys[1] + 34, H, "fall"); return cv
def moment():
    cv, ys = house(4, 66, 29, 12, ["attic", "bed", "cellar"], 72, ["==x==!!===x=", "=x===..==x==", "============"]); H = 84; boom(cv, 226, ys[0] + 4, "attic", 2); man(cv, "nkechi", 206, ys[0] + 30, H, "fall"); man(cv, "sam", 250, ys[1] + 24, H, "fall", True); drop(cv, 210, ys[0] - 12, 18, "#ffffff"); drop(cv, 252, ys[1] - 22, 26, "#ffffff"); man(cv, "jo", 134, ys[1], H, "cheer"); man(cv, "priya", 350, ys[2], H, "cheer"); return cv
def phone():
    cv, ys = house(4, 10, 29, 6, ["attic", "bed", "disco", "kitchen", "cellar"], 84, ["==x=.=", "=x==.=", "======", "==x===", "======"], 26, W=195, H=422); boom(cv, 80, ys[0] + 10, "attic", 3); man(cv, "sam", 78, ys[1] - 5, 104, "stomp"); man(cv, "nkechi", 84, ys[0] - 4, 84, "front"); return cv
if __name__ == "__main__":
    F = {"tv-4": tv4, "tv-16": tv16, "moment": moment, "phone": phone}
    for k in sys.argv[1:] or F: cv = F[k](); cv.save("floor/" + k, *((780, 1688) if k == "phone" else (1920, 944)), bloom=.75)
