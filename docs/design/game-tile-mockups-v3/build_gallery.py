"""Gallery for the v3 tile mock-ups: writes gallery.html (self-contained) and webp/<game>-<style>.webp. Needs out/*.png from render.py."""
import os, io, base64
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
G = ["sudoku", "unblock", "breaker", "pool", "freecell", "skyline"]
NAME = {"sudoku": "Box Six", "unblock": "Gridlock", "breaker": "Breaker", "pool": "Cue Ball", "freecell": "Free Cell", "skyline": "High Rise"}
CAT = {"sudoku": "#2ED3B7", "unblock": "#B26BFF", "breaker": "#36E2F5", "pool": "#4CC24A", "freecell": "#FF5C93", "skyline": "#FF4D4D"}
GROUP = {"sudoku": "Logic", "unblock": "Pattern", "breaker": "Arcade · Retro", "pool": "Arcade · Sports", "freecell": "Arcade · Cards & Board", "skyline": "Arcade · Action"}
STY = {"1": ("Option 1", ""), "2": ("Option 2", "")}
DESC = {
 "sudoku": ("The real board's top-left box, large, one cell picked in gold, on the Logic teal.", "The whole board laid back like a poster on the Logic teal."),
 "unblock": ("Close on the lot: the gold car with a van and a car across its way, on the Pattern purple.", "The whole lot laid back, a jam of real cars and vans, on the Pattern purple."),
 "breaker": ("The neon pixel wall across the top, the glowing ball rising on its trail, the gold paddle.", "Close on the wall as the ball breaks through, the bricks leaning away."),
 "pool": ("The real table: the rack on the green cloth, the cue ball lined up for the break.", "The real table's corner pocket close, a ball on the lip, the cue ball behind."),
 "freecell": ("A sorted column cascading down the felt, the Ace sent home beside it.", "Two Aces in the free cells along the top, a column building below."),
 "skyline": ("The tower rising from the bottom edge, the next floor swinging in on the hook.", "Close and low on the floor swinging in over the tower's top."),
}
REC = {"sudoku": ("1", "the real board, its big numbers and the gold pick read at every size; the teal shows round it."),
       "unblock": ("1", "close on the cars and the exit: real vehicles, instantly Gridlock."),
       "breaker": ("1", "the whole game in one picture: neon wall, glowing ball, gold paddle on the dark arcade field."),
       "pool": ("1", "the rack on real cloth is unmistakably pool and fills the tile."),
       "freecell": ("1", "the cascade is Free Cell's own move, large and calm on its felt."),
       "skyline": ("2", "the swinging floor fills the tile; option 1 leaves more sky."),
}
SET_REC = ("1", "Option 1 for the set: each tile shows its game's own moment in its own art, and the shared frame (radius, fine edge, the name and stars bottom left, the motif chip top right, the same light) makes them one family; only High Rise takes option 2.")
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
IMG = {(g, s): uri(os.path.join(HERE, "out-v4", f"{g}-{s}.png"), f"v4-{g}-{s}.webp") for g in G for s in "12"}
V4PICK = {"sudoku": "1", "unblock": "1", "breaker": "1", "pool": "1", "freecell": "2", "skyline": "2"}
for g in G: IMG[(g, "5")] = uri(os.path.join(HERE, "out-v4", f"{g}-5.png"), f"v5-{g}.webp")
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
    puz = " puz" if g in ("sudoku", "unblock") else ""
    return f'<span class="tl nw{puz}{"" if full else " obj"}" {st}>{inner}</span>'

COLS = [("t", "Today")] + [(s, STY[s][0]) for s in "12"]
def per_game():
    out = ""
    for g in G:
        r, why = REC[g]
        figs = "".join(f'<figure class="fr{" pick" if s == r else ""}"><figcaption>{lab}{" · recommended" if s == r else ""}</figcaption>{tile(g, s, 208)}<p class="cap">{DESC[g][int(s) - 1] if s != "t" else "Today’s tile."}</p></figure>' for s, lab in COLS)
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

V5DESC = {"sudoku": "The gold pick glows; the teal deepens round the board.", "unblock": "The gold car truly gold and lit; the lot washed in purple.",
  "breaker": "Glowing neon bricks, the ball on a long light trail, the paddle lifted on its shadow.", "pool": "Richer cloth, the rack under a soft spotlight, the cue ball catching the light.",
  "freecell": "The Ace of hearts in its glowing gold free cell; the cards cast shadows on a deeper felt.", "skyline": "The swinging floor lit warm from above against a dusk sky."}
def v5_section():
    rows = ""
    for g in G:
        figs = (f'<figure class="fr"><figcaption>Today</figcaption>{tile(g, "t", 208)}</figure>'
                f'<figure class="fr"><figcaption>v4 · option {V4PICK[g]}</figcaption>{tile(g, V4PICK[g], 208)}</figure>'
                f'<figure class="fr pick"><figcaption>v5</figcaption>{tile(g, "5", 208)}<p class="cap">{V5DESC[g]}</p></figure>')
        rows += f'<div class="game"><h3>{NAME[g]} <span class="grp">{GROUP[g]}</span></h3><div class="stage four">{figs}</div></div>'
    def shelf(s_of, lab):
        cards = "".join(f'<div class="card">{tile(g, s_of(g), 160, stars=(k % 3) + 2, fluid=True)}</div>' for k, g in enumerate(G))
        return f'<div class="setrow"><h3>{lab}</h3><div class="stage shelf">{cards}</div></div>'
    today = "".join(f'<div class="card">{tile(g, "t", 160, fluid=True)}<div class="foot"><b>{NAME[g]}</b></div></div>' for g in G)
    sets = f'<div class="setrow"><h3>Today</h3><div class="stage shelf">{today}</div></div>' + shelf(lambda g: V4PICK[g], "v4 (chosen options)") + shelf(lambda g: "5", "v5")
    return (f'<section class="rec"><h2>v5: v4 lifted</h2><p>v4’s chosen compositions with richer colour, one hero lit per tile, a soft spotlight and shadows, and bolder contrast. Same shared frame.</p></section>'
            f'<section><h2>v5 at 208 px, beside v4 and today</h2>{rows}</section>'
            f'<section><h2>v5 as a set, on the Games shelf</h2><p>160 px cards, today, v4 and v5.</p>{sets}</section>'
            f'<section><h2>Earlier: v4 options</h2><p>Kept below for reference.</p></section>')
CSS = open(os.path.join(HERE, "gallery.css")).read()
recs = "".join(f'<li><b>{NAME[g]}: {STY[REC[g][0]][0]}</b> – {REC[g][1]}</li>' for g in G)
styles = "".join(f'<div class="rule"><b>{b}</b><span>{t}</span></div>' for b, t in [("The game as it looks", "Every tile starts from the game’s own art: its renderer’s painters or the puzzle’s own board, recomposed close so the key moment fills the tile."), ("Background", "Puzzles sit on their category colour, with no coloured border. Arcade and sports games sit in their own world: Breaker’s arcade field, the real pool table, the card felt, the night city."), ("The shared frame", "The same corner radius and fine edge, the name and mastery stars bottom left over a soft fade, the motif chip top right, and the same soft light on every tile.")])
html = f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Joulz Game Tiles</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&display=swap">
<style>{CSS}</style></head><body>
<main>
<header>
<h1>Joulz game tiles, v5</h1>
<p class="lede">Each tile is a small poster of its own game, built from the game’s real art and cropped close, with a shared frame that makes the six a set. Two options per game, beside today’s tile.</p>
<div class="bar"><span class="lab">App skin</span><div class="seg" role="group" aria-label="App skin"><button type="button" data-skin-btn="dark" aria-pressed="true">Dark</button><button type="button" data-skin-btn="light" aria-pressed="false">Light</button></div></div>
</header>
{v5_section()}
<section class="rec"><h2>v4 recommendation</h2>
<p><b>Set:</b> {SET_REC[1]}</p>
<ul class="recs">{recs}</ul></section>
<section><h2>The format</h2><div class="rules">{styles}</div>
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
