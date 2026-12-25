"""Writes the pages from content.py and what is in ../assets: python3 build.py"""
import json, os, html, re, subprocess
from content import *
R = os.path.abspath(os.path.join(os.path.dirname(__file__), "..")); A = R + "/assets"
info = json.load(open(A + "/strips/info.json")); names = info["names"]; cost = json.load(open(R + "/source/cost.json"))
h = html.escape
has = lambda n: os.path.exists(f"{A}/clips/{n}.mp4")
sec = lambda ms: f"{ms/1000:.2f}".rstrip("0").rstrip(".") + " s"
def dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]))
def ms(i):
    a = cost[i]; b = cost.get(i + "-16"); t = f'Measured with the processor slowed six times: {a["median"]:.0f} ms of work in a normal frame, {a["p95"]:.0f} ms in the worst ones'
    return t + (f'; with 16 players, {b["median"]:.0f} and {b["p95"]:.0f}.' if b else ".")
def page(file, title, body, prev=None, nxt=None):
    nav = '<nav class="top"><a href="index.html">Today and overview</a><a href="combined.html">Round 2, combined</a><a href="10-whole-match.html">Whole match</a>' + "".join(f'<a href="{m["file"]}">{m["n"]} {h(m["title"])}</a>' for m in MOMENTS) + "</nav>"
    pn = "" if not (prev or nxt) else '<nav class="pn">' + (f'<a href="{prev[0]}">← {h(prev[1])}</a>' if prev else "<span></span>") + (f'<a href="{nxt[0]}">{h(nxt[1])} →</a>' if nxt else "") + "</nav>"
    open(f"{R}/{file}", "w").write(f'<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>{h(title)}</title><meta name="claude:search" content="Dark mockup page from a set about the big moments of a multiplayer game match: room starting, versus screen, round titles, final round, lead change, hidden scores, rank change. It compares filmed design directions side by side with key frames, sound cue lists and build notes."><link rel="stylesheet" href="assets/page.css"></head><body><main>{nav}{body}{pn}</main><script src="assets/page.js"></script></body></html>\n')
LAND = {"lobby": .5, "r1-intro": .25, "r1-end": .75, "winner": .9, "searching": .3, "r3-standings": .8}
def clip(src, clips=None, once=False):
    """A clip with its own still, so the page reads before anything plays."""
    base = os.path.basename(src)[:-4]; out = f"{A}/posters/{base}.webp"; poster = f"assets/posters/{base}.webp"
    at = LAND.get(re.sub(r"^(2|8|rated)-", "", base), .55 if not base.startswith("match") else .09)
    if not os.path.exists(out): subprocess.check_call(["ffmpeg", "-v", "error", "-y", "-ss", f"{dur(R + '/' + src) * at:.2f}", "-i", R + "/" + src, "-frames:v", "1", "-vf", "scale=400:-2", "-quality", "78", out])
    d = f" data-clips='{h(json.dumps(clips), quote=True)}'" if clips else ""
    return f'<div data-clip{d}><div class="phone"><video muted playsinline preload="none" data-src="{src}"{" data-once" if once else ""}{f" poster={poster}" if poster else ""}></video><div class="none">There is no short form: this happens once a match.</div></div><div class="bar"><input type="range" min="0" max="1" step="0.01" value="0" aria-label="Move through the clip"><output>0.0 s</output></div></div>'
seq = [(m["file"], m["title"]) for m in MOMENTS]
allp = [("index.html", "Today and overview")] + seq + [("10-whole-match.html", "Whole match")]
for mi, m in enumerate(MOMENTS):
    ds = m["dirs"]; ids = {d: f'{m["id"]}-{d}' for d in ds}
    modes = [("full", "Full", ""), ("short", "Short form", "-short"), ("reduced", "Reduce Motion", "-reduced"), ("battery", "Battery saver", "-battery")] + [(f"n{n}", f"{n} players", f"-{n}") for n in m["ns"] if n > 2]
    if not any(has(i + "-short") for i in ids.values()): modes = [x for x in modes if x[0] != "short"]
    b = f'<h1>{h(m["title"])}</h1><p class="lead">{h(m["job"])}</p>'
    b += f'<div class="rec"><b>Recommended: {m["rec"]}, {h(names[ids[m["rec"]]])}.</b> {h(m["why"])}</div>'
    b += '<div class="modes" role="group" aria-label="Which version to play">' + "".join(f'<button data-mode="{k}" aria-pressed="{str(k == "full").lower()}">{l}</button>' for k, l, _ in modes) + '<button data-mode="again">Play all again</button></div><div class="dirs">'
    for d in ds:
        i = ids[d]; clips = {k: f"assets/clips/{i}{s}.mp4" for k, _, s in modes if has(i + s)}
        b += f'<article class="dir"><header><h3>{d}. {h(names[i])}</h3>{"<span class=tag>Recommended</span>" if d == m["rec"] else ""}</header>{clip(clips["full"], clips)}<p class="small">{h(ds[d]["look"])}</p></article>'
    b += '</div>'
    if m["id"] == "title":
        b += '<h2>Direction A, round by round</h2><p class="dim">One more lamp each round and a floor line a sixth longer. These are the short forms; round 5 in full is last, in case you want every round at 3 s.</p><div class="dirs">' + "".join(f'<article class="dir"><header><h3>{l}</h3></header>{clip(f"assets/clips/{f}.mp4")}</article>' for l, f in [("Round 2", "title-A-r2"), ("Round 4", "title-A-r4"), ("Round 5", "title-A-r5"), ("Round 5 in full", "title-A-r5full")]) + "</div>"
    if m["id"] == "rank":
        b += '<h2>The two smaller changes</h2><p class="dim">These go with either direction.</p><div class="dirs">' + "".join(f'<article class="dir"><header><h3>{l}</h3></header>{clip(f"assets/clips/{f}.mp4")}</article>' for l, f in [("Division up, 1.3 s", "rank-up"), ("Down a division, 0.9 s", "rank-down")]) + "</div>"
    b += f'<h2>What applies to all of them</h2><div class="notes"><div><h4>Today</h4><p>{h(m["today"])}</p></div><div><h4>Players, fairness and skipping</h4><p>{h(m["shared"])}</p></div><div><h4>Short form</h4><p>{h(m["short"])}</p></div></div>'
    for d in ds:
        i = ids[d]; x = ds[d]; inf = info[i]
        b += f'<section class="d"><h2>{d}. {h(names[i])}, {sec(inf["ms"])}</h2><p class="dim">{h(x["look"])}</p>'
        for size in ("390x844", "375x667"):
            b += f'<div class="strip s"><figure><figcaption>Key frames at {size.replace("x", " × ")}</figcaption><img loading="lazy" src="assets/strips/{i}-{size}.webp" alt="{h(names[i])}, {len(inf["keys"])} key frames at {size}"><div class="times" style="grid-template-columns:repeat({len(inf["keys"])},1fr)">' + "".join(f"<span>{t/1000:.2f} s</span>" for t in inf["keys"]) + "</div></figure></div>"
        b += f'<div class="notes"><div><h4>What it costs to build</h4><p>{h(x["cost"])}</p></div><div><h4>On a slow phone</h4><p>{h(x["slow"])} {h(ms(i))}</p></div></div>'
        b += '<div class="cues"><h4>Sound cues</h4><div class="scroll"><table><thead><tr><th class="n">At</th><th>Cue</th><th>What it does</th></tr></thead><tbody>' + "".join(f'<tr><td class="n">{t/1000:.2f} s</td><td><code>{h(c)}</code></td><td>{h(w)}</td></tr>' for t, c, w in x["cues"]) + '</tbody></table></div></div></section>'
    page(m["file"], f'{m["title"]}: moments', b, allp[mi], allp[mi + 2])
# ---------------------------------------------------------------- the today sheet
b = '<h1>The big moments of a match</h1><p class="lead">Mockups and film only; no app code has changed. <a href="#today">How every moment plays today</a> is lower on this page. Each of the nine moments has its own page with two or three directions, and there’s a whole match played with the set I’d build.</p>'
b += '<div class="rec"><b>My recommendation:</b> one idea all match, the light. The lobby’s lights go down, each player walks into their own, a lamp is added every round, the lead is whoever the light is on, the final switches them all off and Captain Joulz puts them back on, and the last lamp ends up on the trophy. <a href="10-whole-match.html">Watch it as a whole match</a>.</div>'
b += '<h2>The nine moments</h2><div class="cards">' + "".join(f'<a href="{m["file"]}"><img loading="lazy" src="assets/strips/{m["id"]}-thumb.webp" alt=""><b>{h(m["title"])}</b><span>{h(names[m["id"] + "-" + m["rec"]])} recommended, {len(m["dirs"])} directions</span></a>' for m in MOMENTS) + "</div>"
b += '<h2>What it does to the length of a match</h2><div class="scroll"><table><thead><tr><th>Moment</th><th class="n">Today</th><th class="n">Recommended</th><th>How often in six rounds</th></tr></thead><tbody>' + "".join(f'<tr><td>{a}</td><td class="n">{t}</td><td class="n">{n}</td><td>{o}</td></tr>' for a, t, n, o in LENGTHS) + f'</tbody></table></div><p class="dim">{h(LENGTH_NOTE)}</p>'
b += f'<h2>What it takes</h2><p>{h(TAKES)}</p><p class="dim">{h(PHONE)}</p>'
b += '<h2 id="today">Today</h2><p class="dim">A room of 2 and a room of 8, filmed through a whole six-round match at 390 × 844 from the app as it stands on the batch branch. Times are how long the phase lasts in the app; long waits are cut short in the film. The room is set to total score.</p><div class="sheet">'
for t, a, a2, ln, weak in TODAY:
    L = ln if isinstance(ln, str) else f"2 players {ln[2]}; 8 players {ln[8]}"
    b += f'<div class="today"><div><h3>{h(t)}</h3><p class="len">{h(L)}</p><p>{h(weak)}</p></div>' + "".join(f'<figure>{clip(f"assets/today/{n}-{a}.mp4")}<figcaption>{n} players</figcaption></figure>' for n in (2, 8)) + "</div>"
b += '</div><h2>Today, rated</h2><div class="sheet">'
for t, a, ln, weak in TODAY_RATED:
    b += f'<div class="today one"><div><h3>{h(t)}</h3><p class="len">{h(ln)}</p><p>{h(weak)}</p></div><figure>{clip(f"assets/today/rated-{a}.mp4")}</figure></div>'
b += "</div>"
page("index.html", "Room moments: today, and what could be", b, None, seq[0])
# ---------------------------------------------------------------- the whole match
ml = json.load(open(A + "/match.json"))
b = '<h1>A whole match</h1><p class="lead">The recommended set, joined to the screens that are already signed. New parts are at their real length; games and waiting screens are cut short. There is no sound: the cue lists are on each moment’s page.</p><div class="modes">' + "".join(f'<button data-film="{n}" data-src="assets/match-{n}.mp4" aria-pressed="{str(n == 2).lower()}">Room of {n}</button>' for n in (2, 8)) + f'</div><div class="match">{clip("assets/match-2.mp4", once=True)}<div>'
for n in (2, 8):
    b += f'<ol class="beats" data-for="{n}"{" hidden" if n != 2 else ""}>' + "".join(f'<li{" class=new" if x["new"] else ""}><button data-t="{x["t"]:.2f}"><time>{int(x["t"]//60)}:{int(x["t"]%60):02d}</time><span>{h(x["name"])}</span><i>{"New" if x["new"] else "As it is"}, {x["d"]:.1f} s</i></button></li>' for x in ml[str(n)]) + "</ol>"
b += "</div></div>"
page("10-whole-match.html", "A whole match: moments", b, seq[-1], None)
print("pages", len(MOMENTS) + 2)
