"""The film list: python3 jobs.py > jobs.txt"""
D = {"start": "AB", "prepare": "ABC", "title": "ABC", "final": "ABC", "hand": "ABC", "lead": "AB", "seal": "AB", "found": "AB", "rank": "AB"}
short = {"start", "prepare", "title", "hand", "lead", "found", "rank"}
def j(name, q, fps=60, s=2): print(name, q, fps, s)
for m, ds in D.items():
    for d in ds:
        i, r = f"{m}-{d}", "&r=6" if m == "final" else ""
        j(i, f"scene={i}{r}")
        if m in short: j(f"{i}-short", f"scene={i}{'&r=3' if m == 'title' else ''}&mode=short", 60, 1.5)
        j(f"{i}-reduced", f"scene={i}{r}&mode=reduced", 30, 1.5); j(f"{i}-battery", f"scene={i}{r}&mode=battery", 30, 1.5)
        if m in ("prepare", "seal", "start"):
            for n in (8, 16): j(f"{i}-{n}", f"scene={i}&n={n}", 60, 1.5)
        if m in ("final", "lead"): j(f"{i}-8", f"scene={i}{r}&n=8", 60, 1.5)
for r in (2, 4, 5): j(f"title-A-r{r}", f"scene=title-A&r={r}&mode=short", 60, 1.5)
j("title-A-r5full", "scene=title-A&r=5", 60, 1.5)
for x in ("rank-up", "rank-down"): j(x, f"scene={x}", 60, 1.5)
