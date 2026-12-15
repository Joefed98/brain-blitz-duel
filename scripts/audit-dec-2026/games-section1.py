"""Games audit, Dec 2026 (report only): section 1's table from games-browse.ts and games-figures.ts output.

  python3 -I scripts/audit-dec-2026/games-section1.py <browse dir> <figures dir> <games.json> [<figures dir 2>] > section1.md

A game and level passes when, in the browser: the intro showed, the stage started, the clock ran (or the run ended),
the server graded the round (HTTP 200, no error), the reveal showed the server's score, an arcade run's phone-side score
equalled the server's, and no page error, failed request or console error appeared (the "Failed to load resource:
net::ERR_FAILED" lines are the audit's own blocked Google Fonts and Sentry requests, so they are left out); and, on the
server: every deal dealt and every bot or kit run graded without an error, with the same phone and server score.
"""
import json
import os
import sys

ORDER = ["easy", "normal", "hard", "expert"]
OWN = "Failed to load resource: net::ERR_FAILED"


def browse_verdict(r):
    if r is None:
        return None, "not reached"
    if r.get("error"):
        return False, f"browser: {r['error'][:90]}"
    s = r["steps"]
    probs = []
    t = s.get("timer") or [None, None]
    if t[0] is not None and t[0] == t[1]:
        probs.append(f"clock stuck at {t[0]}")
    g = s.get("grade") or {}
    if g.get("status") != 200:
        probs.append(f"grade status {g.get('status')}")
    if g.get("error"):
        probs.append(f"grade error {str(g['error'])[:60]}")
    shown = (s.get("reveal") or {}).get("shown")
    if g.get("serverScore") is not None and str(shown) != str(g["serverScore"]):
        probs.append(f"reveal shows {shown}, server stored {g['serverScore']}")
    if g.get("claimed") is not None and g.get("serverScore") is not None and str(g["claimed"]) != str(g["serverScore"]):
        probs.append(f"phone scored {g['claimed']}, server {g['serverScore']}")
    if r["pageErrors"]:
        probs.append(f"page error: {r['pageErrors'][0][:80]}")
    cons = [c for c in r["console"] if not c.startswith(OWN)]
    if cons:
        probs.append(f"console: {cons[0][:80]}")
    if r["failed"]:
        probs.append(f"request: {r['failed'][0][:80]}")
    return (not probs), "; ".join(probs)


def server_verdict(fig, level):
    if fig is None:
        return None, ""
    probs = [f"deal error: {d['error'][:60]}" for d in fig["dealErrors"] if d["level"] == level]
    for c in fig["cells"]:
        if c["level"] != level:
            continue
        for r in c["runs"]:
            if r.get("error"):
                probs.append(f"{c['who']} run error: {r['error'][:60]}")
            elif r.get("phone") is not None and r["phone"] != r["score"]:
                probs.append(f"{c['who']} run: phone {r['phone']}, server {r['score']}")
    return (not probs), "; ".join(dict.fromkeys(probs))


def main(bdir, fdir, games_json, fdir2=None):
    games = json.load(open(games_json))
    print("| Game | Group | Easy | Normal | Hard | Expert |")
    print("|---|---|---|---|---|---|")
    fails = []
    for g in games:
        figp = f"{fdir}/{g['type']}.json"
        if not os.path.exists(figp) and fdir2:
            figp = f"{fdir2}/{g['type']}.json"
        fig = json.load(open(figp)) if os.path.exists(figp) else None
        cells = []
        for l in ORDER:
            if l not in g["levels"] or (g["group_audit"] == "C" and l != "normal"):
                cells.append("–")
                continue
            p = f"{bdir}/{g['type']}-{l}-390x844.json"
            br = json.load(open(p)) if os.path.exists(p) else None
            ok_b, why_b = browse_verdict(br)
            ok_s, why_s = server_verdict(fig, l)
            if ok_b is None:
                cells.append("not reached")
            elif ok_b and ok_s is not False:
                cells.append("pass")
            else:
                why = "; ".join(x for x in (why_b, why_s) if x)
                cells.append(f"**{why}**")
                fails.append((g["name"], l, why))
        print(f"| {g['name']} | {g['group_audit']} | " + " | ".join(cells) + " |")
    print()
    for f in fails:
        print(f"- {f[0]} {f[1]}: {f[2]}")


if __name__ == "__main__":
    main(*sys.argv[1:])
