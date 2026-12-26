from movesb import *
L = sys.argv[1:]; FN = 1.6; warm([("captain", p, FN) for p in L]); reset()
for i, p in enumerate(L): person("captain", ((i % 5 - 2) * 2.3, 0, (1 - i // 5) * 2.7), 1.5708 if p in ("ride", "tuck", "salute", "sat") else 0, p, fine=FN)
world([(-1, "#222233"), (1, "#9999aa")], 1); light("AREA", (-6, -9, 9), (0, 0, 2), 2600, "#ffffff", 3); camera((0, -30, 2.6), (0, 0, 2.6), 22, 1500, 900); bk.render("try", 24)
