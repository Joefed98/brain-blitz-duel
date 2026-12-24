"""Games audit, Dec 2026 (report only): the section 3 tables from games-figures.ts output.

  python3 -I scripts/audit-dec-2026/games-tables.py <figures dir> <games.json> > tables.md

One table per family (puzzle category, arcade group). Per game and level: the average and strong players' median
score, the strong player's finish share, the perfect run's best score, played runs scoring 0, and flags (only those
Joe asked for: a level nobody finishes, a played run at 0, a level out of order with its neighbours by more than 5
points on a median, a game with no tool, an error, a phone and server score that differ).
"""
import json
import os
import sys

ORDER = ["easy", "normal", "hard", "expert"]


def med(xs):
    xs = sorted(xs)
    return xs[(len(xs) - 1) // 2] if xs else None


def load(figdir, games):
    out = {}
    for g in games:
        p = f"{figdir}/{g['type']}.json"
        if os.path.exists(p):
            out[g["type"]] = json.load(open(p))
    return out


def rows_for(fig):
    by = {}
    for c in fig["cells"]:
        ok = [r for r in c["runs"] if not r.get("error")]
        by.setdefault(c["level"], {})[c["who"]] = {
            "median": med([r["score"] for r in ok]),
            "best": max([r["score"] for r in ok], default=None),
            "finish": sum(1 for r in ok if r["finished"]),
            "n": len(ok),
            "zero": sum(1 for r in ok if r["score"] == 0),
            "errors": len(c["runs"]) - len(ok),
            "mismatch": sum(1 for r in ok if r.get("phone") is not None and r["phone"] != r["score"]),
            "dealt": c["dealt"],
        }
    return by


def flags(by):
    out = {}
    levels = [l for l in ORDER if l in by]
    for who in ("average", "strong"):
        seq = [(l, by[l].get(who, {}).get("median")) for l in levels]
        for (a, x), (b, y) in zip(seq, seq[1:]):
            if x is not None and y is not None and y > x + 5:
                out.setdefault(b, []).append(f"{who} median above {a.capitalize()} ({y} > {x})")
    for l in levels:
        s = by[l]
        if all(s.get(w, {}).get("finish", 0) == 0 for w in ("strong", "perfect")) and s.get("perfect", {}).get("best", 0) < 200:
            out.setdefault(l, []).append("no strong or perfect run finished")
        z = sum(s.get(w, {}).get("zero", 0) for w in ("average", "strong", "perfect"))
        if z:
            out.setdefault(l, []).append(f"{z} played run(s) at 0")
        e = sum(s.get(w, {}).get("errors", 0) for w in s)
        if e:
            out.setdefault(l, []).append(f"{e} error(s)")
        m = sum(s.get(w, {}).get("mismatch", 0) for w in s)
        if m:
            out.setdefault(l, []).append(f"{m} phone/server score difference(s)")
        if s.get("strong", {}).get("dealt") not in (None, l):
            out.setdefault(l, []).append(f"dealt as {s['strong']['dealt']}")
    return out


def main(figdir, games_json):
    games = json.load(open(games_json))
    figs = load(figdir, games)
    fams = {}
    for g in games:
        if g["group_audit"] == "C":
            continue
        key = f"Arcade: {g['group'].replace('cards', 'Cards & Board').capitalize() if g['group'] != 'cards' else 'Cards & Board'}" if g["group"] else g["category"].capitalize()
        fams.setdefault(key, []).append(g)
    for fam, gs in fams.items():
        print(f"\n#### {fam}\n")
        print("| Game | Level | Average median | Strong median | Strong finished | Perfect best | Flags |")
        print("|---|---|---|---|---|---|---|")
        for g in gs:
            fig = figs.get(g["type"])
            if not fig:
                print(f"| {g['name']} | all | not measured | | | | no figures file |")
                continue
            if not fig["tool"]:
                print(f"| {g['name']} | all | no tool | | | | no tool to measure it |")
                continue
            by = rows_for(fig)
            fl = flags(by)
            for l in ORDER:
                if l not in by:
                    continue
                s = by[l]
                a, st, p = s.get("average", {}), s.get("strong", {}), s.get("perfect", {})
                print(f"| {g['name']} | {l.capitalize()} | {a.get('median')} | {st.get('median')} | {st.get('finish')}/{st.get('n')} | {p.get('best')} | {'; '.join(fl.get(l, [])) or ''} |")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
