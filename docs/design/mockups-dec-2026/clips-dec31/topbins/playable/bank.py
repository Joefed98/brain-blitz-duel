"""python3 bank.py <folder of prove.ts output> : writes proved.json, the deals the page may use."""
import json, glob, sys
b, n = {}, {}
for f in glob.glob(sys.argv[1] + "/*.jsonl"):
    for l in open(f):
        r = json.loads(l); k = (r["level"], r["kind"]); n.setdefault(k, [0, 0]); n[k][1] += 1
        if r["ok"]: n[k][0] += 1; b.setdefault(k[0], {}).setdefault(k[1], []).append(r["s"])
for l in b.values():
    for k in l: l[k].sort()
json.dump(b, open("proved.json", "w"), sort_keys=True)
for k in sorted(n): print(*k, "%d of %d" % tuple(n[k]))
print("kept", sum(v[0] for v in n.values()), "of", sum(v[1] for v in n.values()))
