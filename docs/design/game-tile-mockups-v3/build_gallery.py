"""Gallery for the v3 tile mock-ups: writes gallery.html (self-contained) and webp/<game>-<style>.webp. Needs out/*.png from render.py."""
import os, io, base64
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
G = ["sudoku", "unblock", "breaker", "pool", "freecell", "skyline"]
NAME = {"sudoku": "Box Six", "unblock": "Gridlock", "breaker": "Breaker", "pool": "Cue Ball", "freecell": "Free Cell", "skyline": "High Rise"}
CAT = {"sudoku": "#2ED3B7", "unblock": "#B26BFF", "breaker": "#36E2F5", "pool": "#4CC24A", "freecell": "#FF5C93", "skyline": "#FF4D4D"}
GROUP = {"sudoku": "Logic", "unblock": "Pattern", "breaker": "Arcade · Retro", "pool": "Arcade · Sports", "freecell": "Arcade · Cards & Board", "skyline": "Arcade · Action"}
STY = {"a": ("A · Studio", "The object in 3/4 on the dark studio floor, its category light pooled behind, gold accents."),
       "b": ("B · Colour", "The object on a lacquered field of its own category colour, in gold and ivory pieces."),
       "c": ("C · Close-up", "A low macro crop with shallow focus: one detail large, the rest soft behind.")}
REC = {"sudoku": ("b", "the 3 × 2 box numbered 1–6 is Box Six at a glance, big numbers on its own teal."),
       "unblock": ("b", "real cars in a jam, the gold car blocked: the puzzle reads instantly and the purple fills the tile."),
       "breaker": ("a", "the glowing ball under the cyan wall and the gold paddle is the whole game in one picture."),
       "pool": ("a", "the rack on green felt is unmistakable, rich in colour and still orderly."),
       "freecell": ("b", "a K-Q-J-10 cascade beside a gold free cell says Free Cell, not just ‘cards’."),
       "skyline": ("b", "the stack and the hanging floor against a red dusk: the clearest silhouette of the six.")}
SET_REC = ("b", "B · Colour for the whole set: every tile filled with its category colour, so the shelf reads by colour first and object second, and the six sit together as one family. Where an A or C composition is stronger (Breaker, Cue Ball), redraw it on the colour field rather than mixing styles.")
MOTIF = {
 "sudoku": '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16M15 4v16M3 12h18"/>',
 "unblock": '<rect x="3" y="3" width="18" height="18" rx="3"/><rect x="6" y="10" width="8" height="4" rx="1.5"/><path d="M21 10v4"/>',
 "breaker": '<rect x="3" y="4" width="8" height="4.5" rx="1"/><rect x="13" y="4" width="8" height="4.5" rx="1"/><circle cx="12" cy="14" r="2"/><path d="M7.5 20h9"/>',
 "pool": '<circle cx="9.5" cy="14.5" r="5.5"/><circle cx="17" cy="7" r="3.5"/>',
 "freecell": '<rect x="3" y="9" width="10" height="12" rx="1.5"/><path d="M7 9V7.5A1.5 1.5 0 0 1 8.5 6H16a1.5 1.5 0 0 1 1.5 1.5V17M11 6V4.5A1.5 1.5 0 0 1 12.5 3H19a1.5 1.5 0 0 1 1.5 1.5V13"/>',
 "skyline": '<rect x="7" y="13" width="10" height="8" rx="1"/><rect x="8" y="5" width="10" height="5" rx="1"/><path d="M13 2v3"/>',
}
STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.3 6.8.7-5.1 4.6 1.5 6.8L12 17.3 6 20.9l1.5-6.8L2.4 9.5l6.8-.7Z"/></svg>'

os.makedirs(os.path.join(HERE, "webp"), exist_ok=True)
def uri(path, name=None, q=86):
    im = Image.open(path).convert("RGB"); buf = io.BytesIO(); im.save(buf, "WEBP", quality=q, method=6)
    if name: open(os.path.join(HERE, "webp", name), "wb").write(buf.getvalue())
    return "data:image/webp;base64," + base64.b64encode(buf.getvalue()).decode()
IMG = {(g, s): uri(os.path.join(HERE, "out", f"{g}-{s}.png"), f"{g}-{s}.webp") for g in G for s in "abc"}
for g in G: IMG[(g, "t")] = uri(os.path.join(REPO, "public", "tiles", g + ".webp"), None, 92)
def border(px): return max(1.5, round(px * 0.022 * 2) / 2)

def tile(g, s, px, stars=0, fluid=False):
    size = "" if fluid else f"--s:{px}px;"
    st = f'style="{size}--px:{px};--cat:{CAT[g]};--e:{border(px)}px"'
    if s == "t":
        return f'<span class="tl today" {st}><img src="{IMG[(g, "t")]}" alt="" width="{px}" height="{px}" loading="lazy"></span>'
    full = px >= 100
    inner = f'<img src="{IMG[(g, s)]}" alt="" width="{px}" height="{px}" loading="lazy">'
    if full:
        inner += f'<span class="scrim"></span><span class="mo" aria-hidden="true"><svg viewBox="0 0 24 24">{MOTIF[g]}</svg></span>'
        if stars: inner += '<span class="st" aria-label="' + f'{stars - 1} of 3 stars">' + "".join(f'<i class="{"on" if k < stars - 1 else ""}">{STAR}</i>' for k in range(3)) + '</span>'
        inner += f'<span class="nm">{NAME[g]}</span>'
    return f'<span class="tl nw{"" if full else " obj"}" {st}>{inner}</span>'

COLS = [("t", "Today")] + [(s, STY[s][0]) for s in "abc"]
def per_game():
    out = ""
    for g in G:
        r, why = REC[g]
        figs = "".join(f'<figure class="fr{" pick" if s == r else ""}"><figcaption>{lab}{" · recommended" if s == r else ""}</figcaption>{tile(g, s, 208)}</figure>' for s, lab in COLS)
        out += f'<div class="game"><h3>{NAME[g]} <span class="grp">{GROUP[g]}</span></h3><div class="stage four">{figs}</div></div>'
    return out
def shelves():
    out = ""
    for s, lab in COLS:
        cards = ""
        for k, g in enumerate(G):
            if s == "t":
                cards += f'<div class="card">{tile(g, "t", 160, fluid=True)}<div class="foot"><b>{NAME[g]}</b></div></div>'
            else:
                cards += f'<div class="card">{tile(g, s, 160, stars=(k % 3) + 2, fluid=True)}</div>'
        out += f'<div class="setrow"><h3>{lab}</h3><div class="stage shelf">{cards}</div></div>'
    return out
def rows(kind):
    cols = ""
    for s, lab in COLS:
        items = ""
        for g in G:
            if kind == "practice":
                items += f'<div class="row">{tile(g, s, 44)}<div class="rt"><b>{NAME[g]}</b><span>{GROUP[g]}</span></div><span class="best">Best 164</span></div>'
            else:
                items += f'<div class="row r">{tile(g, s, 36)}<div class="rt"><b>{NAME[g]}</b><span>Round 3 of 6</span></div><span class="pts">142</span></div>'
        cols += f'<figure class="fr"><figcaption>{lab}</figcaption><div class="stage list">{items}</div></figure>'
    return f'<div class="cols">{cols}</div>'

CSS = open(os.path.join(HERE, "gallery.css")).read()
recs = "".join(f'<li><b>{NAME[g]}: {STY[REC[g][0]][0]}</b> – {REC[g][1]}</li>' for g in G)
styles = "".join(f'<div class="rule"><b>{STY[s][0]}</b><span>{STY[s][1]}</span></div>' for s in "abc")
html = f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Joulz Game Tiles</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&display=swap">
<style>{CSS}</style></head><body>
<main>
<header>
<h1>Joulz game tiles, v3</h1>
<p class="lede">Six games, three options each, beside today’s tile. One rendered hero object per game, filling the tile; the name is live Archivo, wide and heavy, inset from the category-colour border over a soft fade; the motif sits in the same corner on every tile.</p>
<div class="bar"><span class="lab">App skin</span><div class="seg" role="group" aria-label="App skin"><button type="button" data-skin-btn="dark" aria-pressed="true">Dark</button><button type="button" data-skin-btn="light" aria-pressed="false">Light</button></div></div>
</header>
<section class="rec"><h2>Recommendation</h2>
<p><b>Set:</b> {SET_REC[1]}</p>
<ul class="recs">{recs}</ul></section>
<section><h2>The three options</h2><div class="rules">{styles}</div>
<p>Below 100 px (the Practice and results rows, which print the name beside the tile) the tile shows the object only, drawn about 30 % larger.</p></section>
<section><h2>Each game at 208 px</h2>{per_game()}</section>
<section><h2>The six as a set, on the Games shelf</h2><p>160 px cards with the name and mastery stars, one row per option, so each style can be judged as a family. Stars are examples.</p>{shelves()}</section>
<section><h2>Practice rows</h2><p>44 px.</p>{rows("practice")}</section>
<section><h2>Results rows</h2><p>36 px.</p>{rows("results")}</section>
</main>
<script>
const btns=document.querySelectorAll("[data-skin-btn]");
function setSkin(s){{document.querySelectorAll(".stage").forEach(e=>e.setAttribute("data-skin",s));btns.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.skinBtn===s)));}}
btns.forEach(b=>b.addEventListener("click",()=>setSkin(b.dataset.skinBtn)));setSkin("dark");
</script></body></html>'''
open(os.path.join(HERE, "gallery.html"), "w").write(html); print(len(html) // 1024, "KB")
