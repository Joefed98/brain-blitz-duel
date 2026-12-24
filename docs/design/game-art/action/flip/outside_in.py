"""outside.py without its cliff (seen only from outside the cave, a view the game never has; its rock() is not on the branch)."""
import os, sys
SRC = os.environ["FLIP_SOURCE"]  # the mockup's flip/source folder
sys.path.insert(0, SRC)
import lava
lava.rock = lambda *a, **k: None
import numpy as np, cave as K
src = open(os.path.join(SRC, "outside.py")).read().replace("cliff(), ", "").replace(", cliff()", "")
exec(compile(src, "outside.py", "exec"), {"__name__": "__main__", "__file__": os.path.join(SRC, "outside.py")})
