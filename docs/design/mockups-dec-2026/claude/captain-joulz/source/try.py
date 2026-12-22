"""python -I try.py <out dir> POSE@yaw@elev … : quick looks, four at a time. FINE (mesh step), PX (pixels a unit)."""
import multiprocessing as mp, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

def one(a):
    import captain, cel, poses, props
    out, spec = a
    n, *v = spec.split("@"); v = [float(x) for x in v] + [30, 6][len(v):]
    t = time.time()
    parts, J = captain.build(props.with_props(getattr(poses, n)), float(os.environ.get("FINE", 1)))
    t1 = time.time()
    cel.draw(parts, J, yaw=v[0], elev=v[1], px=int(os.environ.get("PX", 330)), ss=int(os.environ.get("SS", 3))).save(f"{out}/{n}_{int(v[0])}.png")
    return n, round(t1 - t, 1), round(time.time() - t1, 1)

if __name__ == "__main__":
    out, *names = sys.argv[1:]
    with mp.get_context("spawn").Pool(4) as p:
        for r in p.imap(one, [(out, n) for n in names]): print("POSE", *r)
