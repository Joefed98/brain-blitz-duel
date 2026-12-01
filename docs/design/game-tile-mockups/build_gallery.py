"""Writes gallery.html (a page fragment, published as an Artifact) and webp/ (the images it embeds)."""
import os, sys, io, base64
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from tiles import ORDER, NAMES, CAT
REPO = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
os.makedirs(os.path.join(HERE, "webp"), exist_ok=True)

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

IMG = {}
for g in ORDER:
    IMG[("today", g)] = uri(os.path.join(REPO, "public/tiles", g + ".webp"), None, 92)
    IMG[("a", g)] = uri(os.path.join(HERE, "a", g + ".png"), f"a-{g}.webp", 90)
    IMG[("b", g)] = uri(os.path.join(HERE, "b", g + ".png"), f"b-{g}.webp", 90, vignette)

GROUP = {"sudoku": "Logic", "unblock": "Pattern", "symscan": "Attention", "minesweeper": "Logic", "clayshoot": "Speed", "breaker": "Arcade, Retro"}
BEST = {"sudoku": "Best 164", "unblock": "Best 151", "symscan": "Best 138", "minesweeper": "Best 122", "clayshoot": "Best 147", "breaker": "Best 176"}
SCORE = {"sudoku": 142, "unblock": 118, "symscan": 131, "minesweeper": 96, "clayshoot": 154, "breaker": 167}
VERS = [("today", "Today"), ("a", "A, Design System"), ("b", "B, rendered")]

def border(px): return max(1.5, round(px * 0.045 * 2) / 2)
def edge(v, px):
    if v == "a": return 1.5 if px >= 100 else 1
    return 3 if px >= 150 else 2.5 if px >= 100 else 1.5 if px >= 44 else 1.25

def tile(v, g, px, radius):
    """A tile as the app draws it (Today: GameIcon's 4.5 % category border on black) or restyled (A, B: art to the edge, a fine metal edge)."""
    r = radius if isinstance(radius, str) else f"{radius}px"
    if v == "today":
        return (f'<span class="t today" style="--s:{px}px;--r:{r};--cat:{CAT[g]};--e:{border(px)}px"><img src="{IMG[(v,g)]}" alt="" width="{px}" height="{px}"></span>')
    return f'<span class="t {v}" style="--s:{px}px;--r:{r};--e:{edge(v,px)}px"><img src="{IMG[(v,g)]}" alt="" width="{px}" height="{px}"></span>'

STAR = '<svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.3 6.8.7-5.1 4.6 1.5 6.8L12 17.3 6 20.9l1.5-6.8L2.4 9.5l6.8-.7Z"/></svg>'
def stars(n): return '<span class="stars">' + "".join(f'<i class="{"on" if k < n else ""}">{STAR}</i>' for k in range(3)) + "</span>"

def frames(title, body_fn):
    out = ""
    for v, label in VERS:
        out += f'<figure class="fr"><figcaption>{label}</figcaption><div class="stage">{body_fn(v)}</div></figure>'
    return f'<div class="trio">{out}</div>'

def list_rows(v):
    return '<div class="list">' + "".join(
        f'<div class="row">{tile(v,g,44,12)}<div class="rt"><b>{NAMES[g]}</b><span>{GROUP[g]}</span></div><span class="best">{BEST[g]}</span></div>' for g in ORDER) + "</div>"
def shelf(v):
    return '<div class="shelf">' + "".join(
        f'<div class="card">{tile(v,g,160,"16px")}<div class="foot"><b>{NAMES[g]}</b>{stars(k % 4)}</div></div>' for k, g in enumerate(ORDER)) + "</div>"
def results(v):
    return '<div class="list res"><div class="rh">Round results</div>' + "".join(
        f'<div class="row r">{tile(v,g,36,10)}<div class="rt"><b>{NAMES[g]}</b><span>Round {k+1} of 6</span></div><span class="pts">{SCORE[g]}</span></div>' for k, g in enumerate(ORDER)) + "</div>"

def big(g):
    cells = "".join(f'<figure class="bg"><div class="stage">{tile(v,g,208,"28%")}</div><figcaption>{l}</figcaption></figure>' for v, l in VERS)
    return f'<div class="bigrow"><h3>{NAMES[g]}</h3><div class="three">{cells}</div></div>'

def setrow(v, label):
    return f'<div class="setrow"><h3>{label}</h3><div class="stage setgrid">' + "".join(f'<div class="sc">{tile(v,g,128,"28%")}<span>{NAMES[g]}</span></div>' for g in ORDER) + "</div></div>"

CSS = open(os.path.join(HERE, "gallery.css")).read()
JS = '''
const btns=document.querySelectorAll("[data-skin-btn]");
function setSkin(s){document.querySelectorAll(".stage").forEach(e=>e.setAttribute("data-skin",s));btns.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.skinBtn===s)));}
btns.forEach(b=>b.addEventListener("click",()=>setSkin(b.dataset.skinBtn)));setSkin("dark");
'''
html = f'''<title>Joulz Tile Looks</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;600;700;800&display=swap">
<style>{CSS}</style>
<main>
<header>
<h1>Joulz tile looks</h1>
<p class="lede">Six game tiles, each in three versions: <b>Today</b>, <b>A</b> (restyled in the Design System) and <b>B</b> (a rendered, dimensional look like the approved card arts).</p>
<div class="bar"><span class="lab">Show the app on</span><div class="seg" role="group" aria-label="Page skin"><button type="button" id="skin-dark" data-skin-btn="dark" aria-pressed="true">Dark</button><button type="button" id="skin-light" data-skin-btn="light" aria-pressed="false">Light</button></div></div>
</header>

<section>
<h2>The idea</h2>
<div class="rules">
<div class="rule"><b>Today</b><span>The tile exactly as the app draws it: the game’s own art on black with a coloured border (the real image files and the app’s border and corner rules).</span></div>
<div class="rule"><b>A, Design System</b><span>One clear object per game in its category colour, gold only as the accent, a calm navy background lit softly from the top left, a fine champagne edge. Flat shapes, crisp at any size.</span></div>
<div class="rule"><b>B, rendered</b><span>The same shapes built in 3D and lit by a soft studio light: navy lacquer, champagne gold, enamel in the category colour, real contact shadows. Rendered in Blender like the card arts and frames.</span></div>
</div>
<p>Both new versions use the same layout per game, so they differ only in treatment. No text, no sparkles. The metal edge is drawn by the page, not baked into the image, so it fits the 12 px row corners, the 16 px shelf corners and the round 28 % corners alike. Box Six drops the numbers on purpose. The tiles are drawn from simplified shapes, not the game’s own renderer, so they show the look and not the final art.</p>
</section>

<section>
<h2>Full size, 208 px</h2>
<p>The size of the image files in the app, with Today on the left.</p>
{"".join(big(g) for g in ORDER)}
</section>

<section>
<h2>All six together</h2>
<p>One row per version, to judge them as a family.</p>
{setrow("today","Today")}{setrow("a","A, Design System")}{setrow("b","B, rendered")}
</section>

<section>
<h2>Practice list row</h2>
<p>44 px tile, 12 px corners, the game, its group and your best.</p>
{frames("Practice", list_rows)}
</section>

<section>
<h2>Games shelf</h2>
<p>The 160 px card with 16 px corners, the name bottom left and mastery stars bottom right.</p>
{frames("Shelf", shelf)}
</section>

<section>
<h2>Results row</h2>
<p>36 px tile beside the round and score, as on the round results and final screens.</p>
{frames("Results", results)}
</section>

<section>
<div class="rec"><b>My pick: B, the rendered look.</b> It is the one that sits naturally beside the approved card arts and gold frames, and it looks richest on the shelf, the game page and at 208 px. One caution for either new version: at 36 to 44 px the category colour that Today carries in its border is gone, and the objects are small, so the final tiles should draw the object larger and keep a hint of the category colour. A is the lighter choice: flat, brighter at small sizes, and cheap to redraw for all 83 games.</div>
</section>
</main>
<script>{JS}</script>
'''
open(os.path.join(HERE, "gallery_v1.html"), "w").write(html)
print(len(html) // 1024, "KB")
