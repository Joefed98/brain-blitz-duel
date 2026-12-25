"""Round 2's film list: python3 r2-jobs.py > jobs.txt, then film.ts as before. The biggest first, so the parts finish together."""
J = []
def j(name, q, ms, fps=60, s=2): J.append((ms * fps * s, f"{name} scene={q}&rig={s} {fps} {s}"))
L = {"start": (1600, 600, (8, 16)), "prepare": (6000, 2500, (8, 16)), "title1": (3000, 1200, ()), "title2": (3000, 1200, ()), "final": (4000, 0, (8,)),
     "hand": (1100, 600, ()), "lead": (2000, 900, (8,)), "seal": (3500, 0, (8, 16)), "found": (1500, 800, ()), "rank": (3600, 1600, ())}
for m, (ms, short, ns) in L.items():
    i, r = f"c-{m}", "&r=6" if m == "final" else ""
    j(i, i + r, ms)
    if short: j(f"{i}-short", f"{i}{'&r=3' if m.startswith('title') else ''}&mode=short", short, 60, 1.5)
    j(f"{i}-reduced", f"{i}{r}&mode=reduced", ms, 30, 1.5); j(f"{i}-battery", f"{i}{r}&mode=battery", ms, 30, 1.5)
    for n in ns: j(f"{i}-{n}", f"{i}{r}&n={n}", ms, 60, 1.5)
for _, x in sorted(J, reverse=True): print(x)
