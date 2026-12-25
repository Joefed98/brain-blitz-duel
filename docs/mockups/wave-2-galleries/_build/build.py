"""Writes every gallery page, manifest.json (for the pictures) and index.html. Run: python3 _build/build.py"""
import importlib, json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
MODULES = [m for m in ["r2", "s1_roster", "s2_draft", "s3_ghost", "s4_tug"] if os.path.exists(os.path.join(HERE, m + ".py"))]
PHONE_SIZES = [(375, 667), (390, 844)]
manifest, sections = [], []
for name in MODULES:
    mod = importlib.import_module(name)
    links = []
    for slug, fn in mod.PAGES.items():
        html = fn()
        open(os.path.join(OUT, slug + ".html"), "w").write(html)
        tv = slug.endswith("-tv")
        states = getattr(mod, "STATES", {}).get(slug, [None])
        sizes = [(1920, 1080)] if tv else PHONE_SIZES
        od = getattr(mod, "OUTDIR", "")
        manifest.append({"slug": slug, "tv": tv, "states": states, "sizes": sizes, "dir": od})
        title = re.search(r"<title>(.*?)</title>", html).group(1)
        idea = re.search(r'<aside class="glabel"><b>.*?</b>(.*?)<div', html, re.S).group(1)
        shots = [f"{slug}{'' if tv else f'-{w}x{h}'}{'-' + s if s else ''}.png" for (w, h) in sizes for s in states]
        shots = [s for s in shots if tv or "390x844" in s] + [s for s in shots if "375x667" in s][:1]
        imgs = "".join(f'<img src="../../../screenshots/wave-2-galleries/{od + "/" if od else ""}{s}" alt="" loading="lazy" class="{"tvimg" if tv else ""}">' for s in shots)
        links.append(f'<a class="card" href="{slug}.html"><div class="imgs">{imgs}</div><b>{title}</b><span>{idea}</span></a>')
    sections.append(f'<section><h2>{mod.SCREEN}</h2><p class="pick">{getattr(mod, "PICK", "")}</p><div class="grid">{"".join(links)}</div></section>')
json.dump(manifest, open(os.path.join(HERE, "manifest.json"), "w"), indent=1)
index = f"""<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Wave 2 galleries: ranked play's depth</title><style>
@font-face{{font-family:Archivo;src:url(assets/archivo-var-latin.woff2) format("woff2");font-weight:100 900;font-stretch:62% 125%}}
body{{margin:0;background:#04060C;color:#EEF2FF;font-family:Archivo,sans-serif;padding:32px}}
h1{{font-size:32px;font-stretch:115%;margin:0 0 6px}} p{{color:#B5C6DD;max-width:960px;line-height:1.45}}
h2{{font-size:24px;font-stretch:115%;margin:36px 0 6px;border-top:1px solid #223058;padding-top:20px}}
p.pick{{color:#E2C07A;font-weight:700;margin:0 0 12px}}
.grid{{display:flex;flex-wrap:wrap;gap:20px}}
.card{{display:block;width:440px;background:#101A33;border-radius:16px;padding:14px;color:#EEF2FF;text-decoration:none}}
.card:hover{{outline:2px solid #22E4FF}}
.imgs{{display:flex;gap:6px;overflow-x:auto;margin-bottom:10px}} .imgs img{{height:300px;border-radius:8px}} .imgs img.tvimg{{height:220px}}
.card b{{display:block;font-size:17px;margin-bottom:4px}} .card span{{color:#B5C6DD;font-size:14px;line-height:1.4}}
a{{color:#22E4FF}}</style></head><body>
<h1>Wave 2 galleries: ranked play's depth</h1>
<p>Mockups only, for Joe to pick Wave 2 screen by screen: the ranked roster and per-game ratings, the draft, ghosts, and the tug-of-war bar. One invented match runs through every screen: <b>NovaByte</b> (Volt II, 1,358) against <b>Kez</b> (Volt I, 1,412), ranked best of 3, All arcade. NovaByte bans Gemstone, Kez bans Blockzone; game 1 Meteor (NovaByte's pick) 176–158, game 2 Grappler (Kez's pick) 142–171, game 3 Orbit (the decider) 164–151. NovaByte wins 2–1, +19 to 1,377.</p>
<p>Each page is one self-contained HTML file (images and Archivo from <code>assets/</code>, copied from <code>public/</code>; the tokens are <code>src/design/tokens.css</code> inlined; no network). Phone pages draw at 375×667 and 390×844 (<code>?w=375&amp;h=667</code>); a 1920×1080 TV page sits beside every screen the TV shows. Open a page for its motion (Replay in its label); reduced motion shows every element in its final place. Picks, build costs and the figures the app doesn't store: <a href="README.md">README.md</a>.</p>
{"".join(sections)}</body></html>"""
open(os.path.join(OUT, "index.html"), "w").write(index)
print(len(manifest), "pages")
