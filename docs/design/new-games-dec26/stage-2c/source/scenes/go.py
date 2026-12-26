"""python go.py <game> <frame...> : the 3D plate for each picture"""
import sys, os, json, importlib, time; sys.path.insert(0, os.path.dirname(__file__)); sys.path.insert(0, os.path.dirname(__file__) + "/.."); import lib
g = sys.argv[1]; m = importlib.import_module(g); os.makedirs("/tmp/plates", exist_ok=True)
for f in sys.argv[2:]:
    t = time.time(); p = f"/tmp/m/{g}-{f}.json"; s = json.load(open(p)) if os.path.exists(p) else {}; lib._m.clear(); m.run(f, s); lib.render(f"/tmp/plates/{g}-{f}.png"); print("PLATE", g, f, round(time.time() - t, 1), flush=True)
