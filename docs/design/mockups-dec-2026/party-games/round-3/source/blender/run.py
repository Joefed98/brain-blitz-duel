"""python run.py game[/frame] ... draws the arenas. DRAFT=1 for a quick half-size look."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import importlib, bk, props
for a in sys.argv[1:]:
    game, _, f = a.partition("/"); m = importlib.import_module(game)
    for k in ([f] if f else m.FRAMES):
        bk.reset(); props.RND.seed(7); ms = m.FRAMES[k](); o = getattr(m, "LOOK", {}); o = {**o.get("all", {}), **o.get(k, {})}
        bk.render(f"{game}/{k}", marks={x["id"]: props.under(x) for x in ms or []}, **{"spp": 40, **o})
