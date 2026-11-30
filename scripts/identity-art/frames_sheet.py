"""
The frames sample sheet (S5 lane E, PR D, parked): one page of every frame on a card, dark and light, small, today and now,
and close-ups, as the sheets sent to Joe (round 1 and 2). Pillow only (any Python).

    python scripts/identity-art/frames_sheet.py <renders dir> <out dir>

<renders dir> holds <frame>.png or <frame>.webp (docs/art/blender/frames/renders, or frame_build.py's output); <out dir>
gets index.html and img/*.webp, ready to publish as one page (Artifact). Today's drawings are the stills in
docs/art/blender/frames/today. The card behind each frame is a stand-in (navy, a disc and three bars), not the app's.
"""
import io, shutil, sys
from pathlib import Path
from PIL import Image, ImageDraw
ROOT = Path(__file__).resolve().parent.parent.parent
SRC = Path(sys.argv[1]); G = Path(sys.argv[2])
if G.exists(): shutil.rmtree(G)
(G/"img").mkdir(parents=True)
OLD = OLD4 = ROOT / "docs/art/blender/frames/today"
FR = [  # id, label, note
 ("plain","Plain","Free, starter"),("bronze","Bronze","Common · pass"),("silver","Silver","Rare · pass"),
 ("gold","Gold","Epic · shop"),("obsidian","Obsidian","Elite · shop"),("diamond","Diamond","Legendary · shop"),
 ("founding","Founding","Earned: Founding Player"),("top-500","Top 500","Earned"),("neon-circuit","Neon Circuit","Elite · premium pass"),
 ("s1-spark","S1 Spark","Season 1 peak tier"),("s1-charge","S1 Charge","Season 1 peak tier"),("s1-volt","S1 Volt","Season 1 peak tier"),
 ("s1-surge","S1 Surge","Season 1 peak tier"),("s1-storm","S1 Storm","Season 1 peak tier"),("s1-lightning","S1 Lightning","Season 1 peak tier"),
 ("s1-top-500","S1 Top 500","Season 1 peak tier"),("championship","Championship","Tournament"),
 ("supporter","Founding Supporter","New · crest"),
]
def card(png, page, scale):
    fr = Image.open(png).convert("RGBA"); W,H = fr.size; k = W/320
    bg = Image.new("RGBA",(W,H),page); d = ImageDraw.Draw(bg)
    d.rounded_rectangle((10*k,10*k,310*k,122*k),radius=10*k,fill="#101A33")
    d.ellipse((30*k,36*k,86*k,92*k),fill="#1E2A4D")
    d.rounded_rectangle((100*k,36*k,230*k,50*k),radius=3*k,fill="#E9ECF5")
    d.rounded_rectangle((100*k,58*k,170*k,68*k),radius=3*k,fill="#9AA3BD")
    d.rounded_rectangle((100*k,76*k,200*k,90*k),radius=7*k,fill="#1A2036")
    im = Image.alpha_composite(bg, fr).convert("RGB")
    return im.resize((round(W*scale), round(H*scale)), Image.LANCZOS)
def save(im, name, q=86):
    b = io.BytesIO(); im.save(b,"WEBP",quality=q,method=6); (G/"img"/name).write_bytes(b.getvalue())
for fid,_,_ in FR:
    p = SRC/f"{fid}.png"
    if not p.exists(): p = SRC/f"{fid}.webp"
    save(card(p,"#0B0D14",2/3), f"{fid}-d.webp")      # 640 px wide = 2x of 320
    save(card(p,"#FFFFFF",2/3), f"{fid}-l.webp")
    save(card(p,"#0B0D14",0.8/3*1.0), f"{fid}-s.webp", 90)  # strip scale: 0.4 x 2
    save(card(p,"#FFFFFF",0.8/3*1.0), f"{fid}-sl.webp", 90)
    save(card(p,"#0B0D14",1.0), f"{fid}-big.webp", 88)
OLD_IDS=[]
for fid,_,_ in FR:
    o = OLD/f"{fid}.png"
    if not o.exists(): o = OLD4/f"{fid}.png"
    if o.exists():
        OLD_IDS.append(fid)
        im = Image.open(o).convert("RGBA"); bg = Image.new("RGBA", im.size, "#0B0D14"); im = Image.alpha_composite(bg, im).convert("RGB")
        im = im.resize((640, round(im.height*640/im.width)), Image.LANCZOS); save(im, f"{fid}-old.webp")
def fig(fid,lab,note,suffix,w):
    return f'<figure><img src="img/{fid}-{suffix}.webp" width="{w}" alt="{lab}"><figcaption><b>{lab}</b><br><span>{note}</span></figcaption></figure>'
h=['''<title>Identity Art PR D Round 2</title>
<meta name="claude:viewport-fit-sides" content="cover">
<style>
:root{--bg:#F4F5F9;--panel:#FFFFFF;--fg:#12162A;--mute:#5A6280;--line:#DADFEC;--accent:#8A6A1C;--chip:#E9ECF5}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){--bg:#0B0D14;--panel:#12162A;--fg:#E9ECF5;--mute:#9AA3BD;--line:#232A47;--accent:#E2C07A;--chip:#1A2036;color-scheme:dark}}
:root[data-theme="dark"]{--bg:#0B0D14;--panel:#12162A;--fg:#E9ECF5;--mute:#9AA3BD;--line:#232A47;--accent:#E2C07A;--chip:#1A2036;color-scheme:dark}
body{background:var(--bg);color:var(--fg);font:15px/1.5 Inter,system-ui,sans-serif;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px));padding-block:28px 64px}
main{max-width:1080px;margin:0 auto;display:flex;flex-direction:column;gap:40px}
h1{font:800 28px/1.15 "Archivo",Inter,system-ui,sans-serif;margin:0 0 8px;text-wrap:balance}
h2{font:800 20px/1.2 "Archivo",Inter,system-ui,sans-serif;margin:0;text-wrap:balance}
p{margin:0;max-width:70ch}.mute{color:var(--mute)}
.kick{font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--accent);font-weight:700}
section{display:flex;flex-direction:column;gap:14px;min-width:0}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px}
figure{margin:0;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:8px;min-width:0}
figure img{display:block;width:100%;max-width:320px;height:auto;border-radius:8px}
figcaption{font-size:13px}figcaption span{color:var(--mute);font-size:12px}
.small{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:14px}
.small figure img{max-width:120px}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:12px}.pair figure img{max-width:100%}
.big figure img{max-width:640px}
@media (max-width:640px){.pair{grid-template-columns:1fr}}
ul{margin:0;padding-left:20px;display:flex;flex-direction:column;gap:6px;max-width:74ch}
</style>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wght@700;800;900&family=Inter:wght@400;600&display=swap">
<main><header><p class="kick">Identity art · PR D · round 2</p><h1>Every card frame, in one studio</h1>
<p class="mute">Second pass after Joe's review. Each frame is today's approved drawing, element for element, now in real metal: slimmer bars, and the inner lines, stepped deco corners, dotted edge, chevron notches, facets, wings, crown and circuit nodes kept. The 18 frames are the 16 in FRAMES (which include the seven Season 1 frames) plus the Championship, and the new Founding Supporter. Nothing is wired in yet.</p></header>
<section><p class="kick">What changed since round 1</p><ul>
<li>Detailing kept from today's drawings (Gold's inner line, stepped deco corners, fine dotted edge and chevron notches, and the equivalents on every other frame), in metal, with slimmer bars. No thick tube.</li>
<li>Gold is the rich gold-rich of the Volt emblem and the trophies (a lower overhead light, so it reads amber, not yellow).</li>
<li>Every current (Diamond, Founding, Season 1 Lightning, Top 500, the Championship, Season 1 Top 500) is the approved Championship crackle: fine, jagged, branching. Top 500's is a strong violet.</li>
<li>Plates (SEASON 1, TOP 500, CHAMPION, the Founding tab) are navy enamel. The Founding tab is left blank because the app writes the live number over it.</li>
<li>Plates sit where today's drawings put them (SEASON 1 and TOP 500 at the bottom centre, FOUNDER at the top centre).</li>
<li>Founding Supporter is option A, the gold crest.</li></ul></section>
<section><h2>On a card, dark page</h2><p class="mute">At the size the app draws a full card (320 × 132 with the glow's margin).</p><div class="grid">''']
for fid,lab,note in FR: h.append(fig(fid,lab,note,"d",320))
h.append('</div></section><section><h2>On a card, light page</h2><div class="grid">')
for fid,lab,note in FR: h.append(fig(fid,lab,note,"l",320))
h.append('</div></section><section><h2>Small</h2><p class="mute">The card at 40 % (the nameplate strip and mini card are about this size), dark then light, so the metal, plate and glow are judged where they are smallest.</p><div class="small">')
for fid,lab,note in FR: h.append(fig(fid,lab,"","s",120))
h.append('</div><div class="small">')
for fid,lab,note in FR: h.append(fig(fid,lab,"","sl",120))
h.append('</div></section><section><h2>Today and now</h2><p class="mute">Today’s drawing on its own card (the approved sources and the Season 1 placeholders) beside the new render.</p>')
for fid in OLD_IDS:
    lab=[l for i,l,_ in FR if i==fid][0]
    h.append(f'<div class="pair"><figure><img src="img/{fid}-old.webp" alt="today"><figcaption><b>{lab}</b> · today</figcaption></figure><figure><img src="img/{fid}-d.webp" alt="now"><figcaption><b>{lab}</b> · now</figcaption></figure></div>')
h.append('</section><section><h2>Close-ups</h2><p class="mute">The new frames at twice the app size.</p><div class="big">')
for fid in ("diamond","founding","championship","supporter","gold","top-500","s1-lightning","neon-circuit"):
    lab,note=[(l,n) for i,l,n in FR if i==fid][0]
    h.append(fig(fid,lab,note,"big",640))
h.append('</div></section></main>')
(G/"index.html").write_text("\n".join(h))
print(len(list((G/"img").glob("*"))),"images", round(sum(p.stat().st_size for p in (G/"img").glob("*"))/1e6,2),"MB")
