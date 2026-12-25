"""Writes ../combined.html, round 2's page: python3 r2-page.py"""
import html, json, os, re, subprocess
R = os.path.abspath(os.path.join(os.path.dirname(__file__), "..")); A = R + "/assets"; h = html.escape
keys = json.load(open(A + "/strips/r2.json"))
def dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]))
def clip(base):
    modes = {k: f"assets/clips/{base}{s}.mp4" for k, s in MODES if os.path.exists(f"{A}/clips/{base}{s}.mp4")}
    out = f"{A}/posters/{base}.webp"
    if not os.path.exists(out): subprocess.check_call(["ffmpeg", "-v", "error", "-y", "-ss", f"{dur(A + f'/clips/{base}.mp4') * .55:.2f}", "-i", f"{A}/clips/{base}.mp4", "-frames:v", "1", "-vf", "scale=400:-2", "-quality", "78", out])
    return f'<div data-clip data-clips=\'{h(json.dumps(modes), quote=True)}\'><div class="phone"><video muted playsinline preload="none" data-src="{modes["full"]}" poster="assets/posters/{base}.webp"></video><div class="none">Not filmed for this one.</div></div><div class="bar"><input type="range" min="0" max="1" step="0.01" value="0" aria-label="Move through the clip"><output>0.0 s</output></div></div>'
MODES = [("full", ""), ("short", "-short"), ("reduced", "-reduced"), ("battery", "-battery"), ("n8", "-8"), ("n16", "-16")]
LABEL = {"full": "Full", "short": "Short form", "reduced": "Reduce Motion", "battery": "Battery saver", "n8": "8 players", "n16": "16 players"}
# moment, title, approved clip, combined clips, what changed
M = [
    ("start", "Room starting", "start-A", ["c-start"], ["The lobby goes dark onto the new stage, not onto black.", "The players’ own cards stay bright all the way down."]),
    ("prepare", "Prepare to Duel", "prepare-A", ["c-prepare"], ["The card art is lit: lighter dark areas, a lamp from above, and a thinner shade behind the words.", "No card stands in the dark. Each waits at part light, and fades out with its lamp at the end.", "From Codex’s 01: the six round marks at the top, the room code at the foot, and softer beams.", "Kept from mine: full cards, side by side. Codex’s small wide cards leave out most of what players buy."]),
    ("title", "Round title", "title-A", ["c-title1", "c-title2"], ["Combined 1: the number, with this round’s lamp and floor in the game’s category colour.", "Combined 2: the game’s own tile lands on the same beat, with the category under it. It shrinks towards the spot where the intro opens its board.", "The number and the tile never appear together."]),
    ("final", "Final round", "final-C", ["c-final"], ["Both cards are lit and 15% larger, standing in the same places.", "The Captain’s entrance is unchanged, and he is still in no other moment.", "Kept from mine: the two leaders’ cards. Codex’s version has none."]),
    ("hand", "From the game to its result", "hand-A", ["c-hand"], ["“Round over” is said on the stage at low light, not on plain black."]),
    ("lead", "Lead change", "lead-A", ["c-lead"], ["The margin is on screen in words, in the new leader’s colour, as the headline lands.", "Both cards and both scores stay fully lit. Height, the lamp and the glow show who leads.", "From Codex’s 01: the round marks and a calmer hall. Kept from mine: the blocks and the light moving across."]),
    ("seal", "The last scores, hidden", "seal-A", ["c-seal"], ["Cards stay lit after the plates land, then fade out together as the hall narrows to one light."]),
    ("found", "Rated: match found", "found-A", ["c-found"], ["Both cards show their art behind the name, where it was nearly black before."]),
    ("rank", "Rated: rank change", "rank-A", ["c-rank"], ["The player’s card is lit before and after the burst.", "Division up and demotion are unchanged: they have no cards and sit on the result page."]),
]
b = '<nav class="top"><a href="index.html">Today and overview</a><a href="10-whole-match.html">Whole match, as approved</a>' + "".join(f'<a href="#{m[0]}">{h(m[1])}</a>' for m in M) + '</nav>'
b += '<h1>Round 2: the combined set</h1><p class="lead">My moments on Codex’s clean shared stage, drawn sharper, with every player’s card lit. Every beat is at the same time as in the set you approved.</p>'
b += '<div class="rec"><b>One pick for Joe: the round title.</b> Combined 1 is the lit number. Combined 2 is the game’s tile. I’d take the number: the intro names the game and shows its board straight after, so the tile says it twice, and a Mystery round can’t show a tile at all.</div>'
b += '<h2>The stage</h2><p>A curved wall of tall panels with fine lit edges, one soft pool of light on it, and a polished floor. The pool takes the room’s, the category’s or the leader’s colour. It has fewer and softer beams than before, and it still ends on the same slate or black as the screens around it.</p>'
b += '<p class="dim">Codex drew four of the nine moments. The other five sheets show mine and the combined one. Codex’s frames are cut from its sheet, so they are softer than the others here.</p>'
for m, title, was, now, diff in M:
    cols = [("As approved", was)] + [((f"Combined {i + 1}: " + ["the number", "the game’s tile"][i]) if len(now) > 1 else "Combined", c) for i, c in enumerate(now)]
    md = [k for k, s in MODES if os.path.exists(f"{A}/clips/{now[0]}{s}.mp4")]
    b += f'<section class="d" id="{m}"><h2>{h(title)}</h2><ul class="diff">' + "".join(f"<li>{h(x)}</li>" for x in diff) + "</ul>"
    wide = 5 if m == "title" else 3
    b += f'<div class="cmp"><a href="assets/round-2/sheet-{m}.webp"><img loading="lazy" src="assets/round-2/sheet-{m}.webp" style="min-width:{wide * 230}px" alt="{h(title)}: Claude’s approved frame, Codex’s and the combined one, at 375 by 667 and 390 by 844"></a></div>'
    b += '<div class="modes" role="group" aria-label="Which version to play">' + "".join(f'<button data-mode="{k}" aria-pressed="{str(k == "full").lower()}">{LABEL[k]}</button>' for k in md) + '<button data-mode="again">Play again</button></div><div class="dirs">' + "".join(f'<article class="dir"><header><h3>{h(l)}</h3></header>{clip(c)}</article>' for l, c in cols) + "</div>"
    for i, c in enumerate(now):
        for size in ("390x844", "375x667"):
            k = keys[c]; lab = f"{h(cols[i + 1][0])}, key frames at {size.replace('x', ' × ')}"
            b += f'<div class="strip s"><figure><figcaption>{lab}</figcaption><img loading="lazy" src="assets/round-2/strip-{c}-{size}.webp" alt="{lab}"><div class="times" style="grid-template-columns:repeat({len(k)},1fr)">' + "".join(f"<span>{t / 1000:.2f} s</span>" for t in k) + "</div></figure></div>"
    b += "</section>"
b += '<section class="d"><h2>What this adds to the build</h2><div class="notes"><div><h4>Card light</h4><p>The lift is still, so it goes into the card pictures already planned for the lobby. Nothing brightens a card while it moves. It applies in these moments only; cards look the same everywhere else.</p></div><div><h4>The stage</h4><p>The wall and floor don’t move, so they can be drawn once and kept. Only the coloured pool and the beams change. This has not been timed on a phone.</p></div><div><h4>The tile, if you pick it</h4><p>It uses the large tile pictures the app already has, made smaller. They must load during the round before. If one isn’t ready, that phone shows the number instead.</p></div></div></section>'
open(R + "/combined.html", "w").write(f'<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Room moments: the combined set</title><meta name="claude:search" content="Dark mockup page comparing two designers’ versions of nine big moments in a multiplayer game match with a combined version: compare sheets at two phone sizes, filmed clips and key frames."><link rel="stylesheet" href="assets/page.css"></head><body><main>{b}</main><script src="assets/page.js"></script></body></html>\n')
print("combined.html")
