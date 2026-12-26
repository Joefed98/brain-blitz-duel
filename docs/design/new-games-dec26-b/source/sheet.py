"""python sheet.py out.png a.png b.png ... : pictures side by side, for looking at."""
import sys, cv2, numpy as np
L = [cv2.imread(f) for f in sys.argv[2:]]; h = 700; L = [cv2.resize(i, (round(i.shape[1] * h / i.shape[0]), h), interpolation=cv2.INTER_AREA) for i in L]; cv2.imwrite(sys.argv[1], np.hstack(L))
