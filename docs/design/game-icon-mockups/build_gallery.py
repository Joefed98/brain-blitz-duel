"""Writes gallery.html (the mock-up page; published as an Artifact, so it is a fragment: no doctype/head/body)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from icons import ICONS, FAMILIES
root = os.path.dirname(os.path.abspath(__file__))

def lum(h):
    r,g,b=[int(h[i:i+2],16)/255 for i in (1,3,5)]
    f=lambda c: c/12.92 if c<=.03928 else ((c+.055)/1.055)**2.4
    return .2126*f(r)+.7152*f(g)+.0722*f(b)
def cr(a,b):
    la,lb=sorted([lum(a),lum(b)],reverse=True); return (la+.05)/(lb+.05)
DARK, LIGHT = "#04060C", "#F3F4F8"
contrast = {k:(cr(v,DARK),cr(v,LIGHT)) for k,v in FAMILIES.items()}

symbols = "".join(f'<symbol id="{s.lower()}-{i["id"]}" viewBox="0 0 24 24">{i[s]}</symbol>' for s in "AB" for i in ICONS)
def ic(i, s, px):
    return f'<svg class="ic {s} f-{i["family"]}" width="{px}" height="{px}" aria-hidden="true"><use href="#{s.lower()}-{i["id"]}"/></svg>'
def byid(x): return next(i for i in ICONS if i["id"]==x)

def setrow(s, px, names=False):
    out=""
    for i in ICONS:
        cap=f'<span class="cap">{i["name"]}</span>' if names else ""
        out+=f'<div class="cell">{ic(i,s,px)}{cap}</div>'
    return f'<div class="strip px{px}">{out}</div>'

def panel(theme):
    h=f'<div class="panel {theme}"><h3>{"On dark" if theme=="dk" else "On light"}</h3>'
    for s,label in (("A","A, line"),("B","B, solid")):
        h+=f'<div class="rowlabel">{label}</div>'+setrow(s,32,True)+setrow(s,16)
    return h+"</div>"

def sizes_table():
    rows=""
    for i in ICONS:
        cells=""
        for s in "AB":
            for th in ("dk","lt"):
                cells+=f'<td><div class="mini {th}">'+"".join(ic(i,s,px) for px in (16,20,24))+"</div></td>"
        kind="arcade" if i["kind"]=="arcade" else "puzzle"
        rows+=f'<tr><th scope="row"><span class="gname">{i["name"]}</span><span class="gmeta f-{i["family"]}"><i class="dot"></i>{i["family"].capitalize()}, {kind}</span></th>{cells}</tr>'
    return f'''<div class="scroll"><table class="sizes"><thead><tr><th></th><th>A line, dark</th><th>A line, light</th><th>B solid, dark</th><th>B solid, light</th></tr><tr class="sub"><th></th><td colspan="4">each at 16, 20 and 24 px</td></tr></thead><tbody>{rows}</tbody></table></div>'''

def header(i, s, right):
    return f'''<div class="hdr f-{i["family"]}"><div class="lab"><i class="catline"></i>{ic(i,s,16)}<span class="nm">{i["name"]}</span></div><div class="rt">{right}</div><svg class="kebab" width="4" height="16" viewBox="0 0 4 16" fill="currentColor"><circle cx="2" cy="2.5" r="1.4"/><circle cx="2" cy="8" r="1.4"/><circle cx="2" cy="13.5" r="1.4"/></svg><div class="bar"><b></b></div></div>'''

PLAYERS=[("Ali","#DFD855",1,"612","+142"),("Jo","#8A65F0",2,"598","+131"),("Sam","#77C1DD",3,"571","+118"),("Priya","#ED3920",4,"540","+97"),("Mo","#A7E9A4",5,"515","+84")]
def standings(i,s,theme):
    rows="".join(f'<div class="srow"><span class="pl">{p}</span><span class="av" style="background:{c}">{n[0]}</span><span class="pn">{n}</span><span class="pr">{d}</span><span class="pt">{t}</span></div>' for n,c,p,t,d in PLAYERS)
    return f'''<div class="stand {theme}"><div class="shead f-{i["family"]}">{ic(i,s,24)}<div><div class="rtitle">{i["name"]}</div><div class="rsub">Round 3 of 6</div></div></div>{rows}</div>'''

box,ptl=byid("sudoku"),byid("clayshoot")
ctx_headers=""
for g,right in ((box,'<span class="place">2nd of 6</span>'),(ptl,'<span class="score">86</span>')):
    for s,label in (("A","A, line"),("B","B, solid")):
        ctx_headers+=f'<figure><figcaption>{g["name"]}, style {label}</figcaption>{header(g,s,right)}</figure>'
eye=byid("symscan")
ctx_stand="".join(f'<figure><figcaption>Style {l}, {"dark" if t=="dk" else "light"}</figcaption>{standings(eye,s,t)}</figure>' for t in ("dk","lt") for s,l in (("A","A, line"),("B","B, solid")))

crow="".join(f'<li><span class="f-{k}"><i class="dot"></i>{k.capitalize()}</span><b>{a:.1f}</b><b class="{"low" if b<3 else ""}">{b:.1f}</b></li>' for k,(a,b) in contrast.items())

html=f'''<title>Joulz Game Icons</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;600;700;800&display=swap">
<style>
/* Layout: one calm column on the app's navy-black; each icon shown on its own dark and light swatch so contrast is judged honestly. */
:root{{--bg:#04060C;--raised:#090D1A;--surface:#101A33;--surface2:#1C2A52;--line:#223058;--text:#EEF2FF;--text2:#B5C6DD;--text3:#8F9BBF;--gold:#E2C07A;
--lt-bg:#F3F4F8;--lt-surface:#FFFFFF;--lt-line:#DCE0EA;--lt-text:#0B1020;--lt-text2:#4A5370;--lt-text3:#6B7390;
--c-word:#4D8CFF;--c-number:#3DDC84;--c-speed:#FF8A3D;--c-attention:#FF6BD6;--c-pattern:#B26BFF;--c-logic:#2ED3B7;
--font:"Archivo",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color-scheme:dark}}
*{{box-sizing:border-box}}
body{{background:var(--bg);color:var(--text);font:400 15px/1.55 var(--font);padding-block:28px 56px;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}}
main{{max-width:980px;margin:0 auto;display:flex;flex-direction:column;gap:44px}}
h1{{font:800 32px/1.1 var(--font);margin:0;text-wrap:balance}}
h2{{font:800 20px/1.25 var(--font);margin:0 0 4px;text-wrap:balance}}
h3{{font:700 12px/1 var(--font);letter-spacing:.12em;text-transform:uppercase;margin:0 0 14px;color:var(--text3)}}
p{{margin:0;max-width:66ch;color:var(--text2)}}
.lede{{font-size:17px;color:var(--text);margin-top:10px}}
section{{display:flex;flex-direction:column;gap:16px;min-width:0}}
.ic{{display:block;flex:none;overflow:visible}}
.ic.A{{fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}}
.ic.B{{fill:currentColor;stroke:none}}
.f-word{{color:var(--c-word)}}.f-number{{color:var(--c-number)}}.f-speed{{color:var(--c-speed)}}.f-attention{{color:var(--c-attention)}}.f-pattern{{color:var(--c-pattern)}}.f-logic{{color:var(--c-logic)}}
.dot{{display:inline-block;width:8px;height:8px;border-radius:50%;background:currentColor;margin-right:7px}}
.rules{{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px}}
.rule{{background:var(--raised);border:1px solid var(--line);border-radius:12px;padding:14px 16px;min-width:0}}
.rule b{{display:block;font-weight:700;color:var(--text);margin-bottom:2px}}
.rule span{{color:var(--text2);font-size:14px}}
.sets{{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,440px),1fr));gap:16px}}
.panel{{border-radius:16px;padding:18px;min-width:0;overflow:hidden}}
.panel.dk,.mini.dk,.stand.dk{{background:var(--bg);border:1px solid var(--line)}}
.panel.lt,.mini.lt,.stand.lt{{background:var(--lt-bg);border:1px solid var(--lt-line)}}
.panel.lt h3,.panel.lt .rowlabel{{color:var(--lt-text3)}}
.rowlabel{{font:700 13px/1 var(--font);color:var(--text2);margin:6px 0 12px}}
.strip{{display:grid;gap:14px 10px;margin-bottom:18px;grid-template-columns:repeat(auto-fill,minmax(58px,1fr))}}
.strip.px16{{gap:10px;grid-template-columns:repeat(auto-fill,minmax(32px,1fr));margin-bottom:22px}}
.cell{{display:flex;flex-direction:column;align-items:center;gap:7px;min-width:0}}
.cap{{font:600 11px/1.2 var(--font);color:var(--text3);text-align:center;overflow-wrap:anywhere}}
.panel.lt .cap{{color:var(--lt-text3)}}
.scroll{{overflow-x:auto;border:1px solid var(--line);border-radius:14px;background:var(--raised)}}
table.sizes{{border-collapse:collapse;width:100%;min-width:760px}}
.sizes th,.sizes td{{padding:10px 12px;text-align:left;vertical-align:middle}}
.sizes thead th{{font:700 11px/1.2 var(--font);letter-spacing:.1em;text-transform:uppercase;color:var(--text3);padding-top:14px}}
.sizes .sub td{{font:400 12px/1 var(--font);color:var(--text3);padding-top:0;padding-bottom:10px}}
.sizes tbody tr{{border-top:1px solid var(--line)}}
.sizes tbody th{{font-weight:400}}
.gname{{display:block;font-weight:700;color:var(--text)}}
.gmeta{{font:600 12px/1.4 var(--font)}}
.mini{{display:inline-flex;align-items:center;gap:16px;padding:10px 14px;border-radius:10px}}
.ctx{{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr));gap:18px 20px}}
figure{{margin:0;min-width:0}}
figcaption{{font:600 12px/1.3 var(--font);color:var(--text3);margin-bottom:8px}}
.hdr{{position:relative;height:52px;max-width:390px;background:var(--bg);border:1px solid var(--line);border-radius:10px;overflow:hidden}}
.hdr .lab{{position:absolute;left:16px;top:10px;display:flex;align-items:center;gap:6px;height:20px;max-width:55%}}
.catline{{width:2px;height:14px;background:currentColor;border-radius:1px;margin-right:2px;flex:none}}
.hdr .nm{{font:400 13px/1 var(--font);color:var(--text3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}}
.hdr .rt{{position:absolute;right:40px;top:10px;font:700 15px/20px var(--font);color:var(--text2)}}
.hdr .rt .score{{font:800 26px/26px var(--font);color:var(--gold);position:relative;top:0}}
.hdr .kebab{{position:absolute;right:14px;top:10px;color:var(--text3)}}
.hdr .bar{{position:absolute;left:16px;right:16px;bottom:6px;height:4px;border-radius:2px;background:var(--surface)}}
.hdr .bar b{{display:block;height:100%;width:72%;border-radius:2px;background:#3DDC84}}
.stand{{max-width:390px;border-radius:14px;padding:6px 14px 8px}}
.shead{{display:flex;align-items:center;gap:10px;padding:12px 0 10px}}
.rtitle{{font:700 16px/1.2 var(--font);color:var(--text)}}.rsub{{font:600 12px/1.3 var(--font);color:var(--text3)}}
.stand.lt .rtitle{{color:var(--lt-text)}}.stand.lt .rsub{{color:var(--lt-text3)}}
.srow{{display:grid;grid-template-columns:22px 28px 1fr auto 48px;align-items:center;gap:10px;padding:8px 0;border-top:1px solid var(--line);font-variant-numeric:tabular-nums}}
.stand.lt .srow{{border-color:var(--lt-line)}}
.pl{{font:700 13px/1 var(--font);color:var(--text3)}}.stand.lt .pl{{color:var(--lt-text3)}}
.av{{width:28px;height:28px;border-radius:8px;display:grid;place-items:center;font:800 13px/1 var(--font);color:#06080F}}
.pn{{font:600 15px/1.2 var(--font);color:var(--text);min-width:0;overflow:hidden;text-overflow:ellipsis}}.stand.lt .pn{{color:var(--lt-text)}}
.pr{{font:600 12px/1 var(--font);color:var(--text3)}}.stand.lt .pr{{color:var(--lt-text3)}}
.pt{{font:800 16px/1 var(--font);text-align:right;color:var(--gold)}}.stand.lt .pt{{color:#8A6420}}
.cont{{list-style:none;margin:0;padding:0;display:grid;gap:6px;max-width:420px}}
.cont li{{display:grid;grid-template-columns:1fr 70px 70px;align-items:center;font:600 14px/1.4 var(--font);font-variant-numeric:tabular-nums}}
.cont li.h{{font:700 11px/1.2 var(--font);letter-spacing:.1em;text-transform:uppercase;color:var(--text3)}}
.cont b{{font-weight:700;color:var(--text2)}}.cont b.low{{color:#FF9A9A}}
.rec{{background:var(--raised);border:1px solid var(--gold);border-radius:14px;padding:18px 20px}}
.rec b{{color:var(--gold)}}
@media (max-width:480px){{h1{{font-size:27px}}.panel{{padding:14px}}}}
</style>
<svg width="0" height="0" style="position:absolute" aria-hidden="true">{symbols}</svg>
<main>
<header>
<h1>Joulz game icons</h1>
<p class="lede">Twelve games, each drawn twice: <b>A</b> as a thin line, <b>B</b> as a solid shape. Pick a style and the other games follow it.</p>
</header>

<section>
<h2>What I drew</h2>
<p>One small icon per game, in its family colour, on a 24 px grid. It is meant for the live header, round titles, intros, results, standings and the other places you listed, never on the big tile art.</p>
<div class="rules">
<div class="rule"><b>A, line</b><span>2 px stroke, round ends and corners, no fill. Same weight as the Joulz icon set already in the app.</span></div>
<div class="rule"><b>B, solid</b><span>Filled shapes with holes cut out, no outline. Same drawings as A, so the two are a fair comparison.</span></div>
<div class="rule"><b>Both</b><span>One clean shape each, one colour, no gradients, no sparkle, no letters. Checked at 16 px.</span></div>
</div>
<p>I took “family” to mean the six puzzle families in the header mock-ups: Word, Number, Speed, Attention, Pattern and Logic, two each. Nine are puzzles and three are arcade-style games the registry files under those families: Pull!, Mixed Signals and Minefield. The arcade groups (Retro, Sports, Cards and Board, Action, Strategy) have their own colours and are not in this batch.</p>
</section>

<section>
<h2>All twelve as a set</h2>
<p>The big row is 32 px with names. The small row under it is 16 px, the size that will be used most.</p>
<div class="sets">{panel("dk")}{panel("lt")}</div>
</section>

<section>
<h2>Each icon at 16, 20 and 24 px</h2>
<p>Dark and light, both styles. Scroll sideways on a phone.</p>
{sizes_table()}
<h3 style="margin-top:8px">Family colour against each background (contrast ratio)</h3>
<ul class="cont"><li class="h"><span>Family</span><span>Dark</span><span>Light</span></li>{crow}</ul>
<p>The family colours were chosen for the dark app. On the light theme five of the six fall below the 3:1 that icons need (only Pattern clears it), so the thin A lines go faint there. If these icons will show on light, they would take a slightly deeper light-theme shade. I have not changed any colour.</p>
</section>

<section>
<h2>In the live header</h2>
<p>Lane A’s 52 px header: the short category line, the icon at 16 px, the name in quiet text, the place or score on the right, the timer bar along the bottom. Box Six is a puzzle and Pull! is an arcade game.</p>
<div class="ctx">{ctx_headers}</div>
</section>

<section>
<h2>In room standings</h2>
<p>The round’s game sits at the top of the standings with its icon at 24 px. Eagle Eye here, in both themes. Names and scores are made-up examples.</p>
<div class="ctx">{ctx_stand}</div>
</section>

<section>
<div class="rec"><b>My pick: B, the solid set.</b> At 16 px, the size that will be used most, the solid shapes stay clear (Eagle Eye, Pull!, Gridlock and Minefield especially) and hold up on light, where the thin A lines go faint. A is the more delicate set and matches the app’s existing line icons, so choose it if elegance at 20 to 24 px matters more than the smallest size.</div>
</section>
</main>
'''
open(os.path.join(root,"gallery.html"),"w").write(html)
print(len(html))
