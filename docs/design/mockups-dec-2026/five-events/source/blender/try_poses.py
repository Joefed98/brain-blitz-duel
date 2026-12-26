"""A sheet of the poses, side on. python try_poses.py captain name name ..."""
from moves5 import *
who, *L = sys.argv[1:]; FN = 2.2; warm([(who, p, FN) for p in L]); reset()
for i, p in enumerate(L): person(who, ((i % 5 - 2) * 2.3, 0, (1 - i // 5) * 2.7), 1.15, p, fine=FN)
world([(-1, "#222233"), (1, "#9999aa")], 1); light("AREA", (-6, -9, 9), (0, 0, 2), 2600, "#ffffff", 3); camera((0, -30, 2.6), (0, 0, 2.6), 22, 1500, 900); bk.render("try-" + who, 24)
