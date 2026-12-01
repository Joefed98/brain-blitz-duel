"""Gallery for tile format 2 (Joe, 28 Nov): writes gallery.html and webp/b2-*.webp. Needs b2/*.png from render_b2.py."""
import os, sys, io, base64
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from tiles2 import ORDER2, NAMES2, CAT2, GROUP2
REPO = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
TODAY = {"sudoku": "sudoku", "breaker": "breaker", "pool": "pool", "freecell": "freecell"}
CATNAME = {"sudoku": "Logic", "breaker": "Retro", "pool": "Sports", "freecell": "Cards"}

def vignette(im):
    import numpy as np
    a = np.asarray(im.convert("RGB")).astype("float32"); h, w, _ = a.shape
    y, x = np.mgrid[0:h, 0:w]; d = np.sqrt(((x - w / 2) / (w / 2)) ** 2 + ((y - h / 2) / (h / 2)) ** 2) / 1.414
    k = 1 - 0.38 * np.clip((d - 0.45) / 0.55, 0, 1) ** 1.6
    return Image.fromarray((a * k[..., None]).clip(0, 255).astype("uint8"))
def uri(path, name=None, q=90, post=None):
    im = Image.open(path).convert("RGB")
    if post: im = post(im)
    buf = io.BytesIO(); im.save(buf, "WEBP", quality=q, method=6)
    if name: open(os.path.join(HERE, "webp", name), "wb").write(buf.getvalue())
    return "data:image/webp;base64," + base64.b64encode(buf.getvalue()).decode()
NEW = {g: uri(os.path.join(HERE, "b2", g + ".png"), f"b2-{g}.webp", 90, vignette) for g in ORDER2}
OLD = {g: uri(os.path.join(REPO, "public/tiles", TODAY[g] + ".webp"), None, 92) for g in ORDER2}

# motifs: Box Six from the parked motif set; the other three drawn in the same 2 px line style on a 24 grid
MOTIF = {
 "sudoku": '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16M15 4v16M3 12h18"/>',
 "breaker": '<rect x="3" y="4" width="8" height="4.5" rx="1"/><rect x="13" y="4" width="8" height="4.5" rx="1"/><circle cx="12" cy="14" r="2"/><path d="M7.5 20h9"/>',
 "pool": '<circle cx="9.5" cy="14.5" r="5.5"/><circle cx="17" cy="7" r="3.5"/>',
 "freecell": '<rect x="3" y="9" width="10" height="12" rx="1.5"/><path d="M7 9V7.5A1.5 1.5 0 0 1 8.5 6H16a1.5 1.5 0 0 1 1.5 1.5V17M11 6V4.5A1.5 1.5 0 0 1 12.5 3H19a1.5 1.5 0 0 1 1.5 1.5V13"/>',
}
STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.3 6.8.7-5.1 4.6 1.5 6.8L12 17.3 6 20.9l1.5-6.8L2.4 9.5l6.8-.7Z"/></svg>'
def border(px): return max(1.5, round(px * 0.045 * 2) / 2)

def old_tile(g, px, r):
    return f'<span class="t today" style="--s:{px}px;--r:{r};--cat:{CAT2[g]};--e:{border(px)}px"><img src="{OLD[g]}" alt="" width="{px}" height="{px}"></span>'
def new_tile(g, px, r, stars=0):
    full = px >= 100
    cls = "t2" + ("" if full else " obj") + (" stars-on" if (stars and full) else "")
    inner = f'<img src="{NEW[g]}" alt="" width="{px}" height="{px}">'
    if full:
        inner += f'<span class="scrim"></span><span class="mo" aria-hidden="true"><svg viewBox="0 0 24 24">{MOTIF[g]}</svg></span><span class="nm">{NAMES2[g]}</span>'
        if stars: inner += '<span class="st">' + "".join(f'<i class="{"on" if k < stars - 1 else ""}">{STAR}</i>' for k in range(3)) + '</span>'
    return f'<span class="{cls}" style="--s:{px}px;--r:{r};--cat:{CAT2[g]};--e:{border(px)}px">{inner}</span>'

def pair(fn_old, fn_new, label_old="Today", label_new="New format"):
    return f'<div class="trio two"><figure class="fr"><figcaption>{label_old}</figcaption><div class="stage">{fn_old}</div></figure><figure class="fr"><figcaption>{label_new}</figcaption><div class="stage">{fn_new}</div></figure></div>'

def rows(kind):
    def old(g):
        if kind == "practice": return f'<div class="row">{old_tile(g,44,"12px")}<div class="rt"><b>{NAMES2[g]}</b><span>{GROUP2[g]}</span></div><span class="best">Best 164</span></div>'
        return f'<div class="row r">{old_tile(g,36,"10px")}<div class="rt"><b>{NAMES2[g]}</b><span>Round 3 of 6</span></div><span class="pts">142</span></div>'
    def new(g):
        if kind == "practice": return f'<div class="row">{new_tile(g,44,"12px")}<div class="rt"><b>{NAMES2[g]}</b><span>{GROUP2[g]}</span></div><span class="best">Best 164</span></div>'
        return f'<div class="row r">{new_tile(g,36,"10px")}<div class="rt"><b>{NAMES2[g]}</b><span>Round 3 of 6</span></div><span class="pts">142</span></div>'
    head = '<div class="rh">Round results</div>' if kind == "results" else ""
    return pair('<div class="list">' + head + "".join(old(g) for g in ORDER2) + '</div>', '<div class="list">' + head + "".join(new(g) for g in ORDER2) + '</div>')

def shelf():
    old = '<div class="shelf">' + "".join(f'<div class="card2"><div class="card">{old_tile(g,160,"16px").replace("class=\"t today\"", "class=\"t today\" data-fill=\"1\"")}<div class="foot"><b>{NAMES2[g]}</b></div></div></div>' for g in ORDER2) + '</div>'
    new = '<div class="shelf">' + "".join(f'<div class="card2">{new_tile(g,160,"16px",stars=(k % 3) + 1)}</div>' for k, g in enumerate(ORDER2)) + '</div>'
    return pair(old, new)

def big():
    out = ""
    for g in ORDER2:
        out += f'<div class="bigrow"><h3>{NAMES2[g]}</h3>' + pair(old_tile(g, 208, "28%"), new_tile(g, 208, "28%")) + '</div>'
    return out
def setrows():
    mk = lambda f: '<div class="stage setgrid">' + "".join(f'<div class="sc">{f(g)}</div>' for g in ORDER2) + '</div>'
    return f'<div class="setrow"><h3>Today</h3>{mk(lambda g: old_tile(g,128,"28%"))}</div><div class="setrow"><h3>New format</h3>{mk(lambda g: new_tile(g,128,"28%"))}</div>'

CSS = open(os.path.join(HERE, "gallery.css")).read()
JS = open(os.path.join(HERE, "gallery.js")).read()
html = f'''<title>Joulz Tile Looks</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&display=swap">
<style>{CSS}</style>
<main>
<header>
<h1>Joulz tile looks</h1>
<p class="lede">The agreed tile format on four games: a rendered hero object, the game’s name set in Archivo wide and heavy, a category-colour border and the game’s motif. Today’s tile sits beside each for comparison.</p>
<div class="bar"><span class="lab">Show the app on</span><div class="seg" role="group" aria-label="Page skin"><button type="button" id="skin-dark" data-skin-btn="dark" aria-pressed="true">Dark</button><button type="button" id="skin-light" data-skin-btn="light" aria-pressed="false">Light</button></div></div>
</header>

<section>
<h2>The format</h2>
<div class="rules2">
<div class="rule"><b>Hero object</b><span>One real object per game, rendered in Blender in the card arts’ light and materials. Box Six keeps its numbers; Free Cell uses the approved card faces.</span></div>
<div class="rule"><b>Live name</b><span>Archivo at its widest and heaviest, capitals, always bottom left over a soft dark fade. It is text on the page, not part of the image, so it stays sharp.</span></div>
<div class="rule"><b>Border and motif</b><span>The border is the category colour (Sports and Cards use their group colours, Breaker the Retro colour). The motif sits in a small dark chip, always top left.</span></div>
</div>
<table class="sz"><thead><tr><th>Where</th><th>Size</th><th>Name and motif</th></tr></thead><tbody>
<tr><td>Full size, set</td><td>208 / 128 px</td><td>Shown</td></tr>
<tr><td>Games shelf</td><td>160 px</td><td>Shown, with the stars bottom right</td></tr>
<tr><td>Practice row</td><td>44 px</td><td>Object only, drawn about 30 % larger</td></tr>
<tr><td>Results row</td><td>36 px</td><td>Object only, drawn about 30 % larger</td></tr>
</tbody></table>
<p>The line is 100 px: below it the name would be too small to read, and those rows already print the name beside the tile, so the object is drawn about 30 % larger and the border still carries the category. Only the four tiles here are drawn; the stars and best scores are made-up examples.</p>
</section>

<section><h2>Full size, 208 px</h2>{big()}</section>
<section><h2>The four together</h2><p>At 128 px, to judge them as a family.</p>{setrows()}</section>
<section><h2>Games shelf</h2><p>160 px card, 16 px corners. Today prints the name under the art; the new tile carries it, with the mastery stars on the same line.</p>{shelf()}</section>
<section><h2>Practice list row</h2><p>44 px tile.</p>{rows("practice")}</section>
<section><h2>Results row</h2><p>36 px tile.</p>{rows("results")}</section>
</main>
<script>{JS}</script>
'''
open(os.path.join(HERE, "gallery.html"), "w").write(html); print(len(html) // 1024, "KB")
