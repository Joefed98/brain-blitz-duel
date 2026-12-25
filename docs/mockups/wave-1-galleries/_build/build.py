"""Writes every gallery page, manifest.json (for the screenshots) and index.html. Run: python3 _build/build.py"""
import importlib, json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
MODULES = [m for m in ["r3", "r2_found", "r2_bug", "r2_career", "s1_home", "s2_found", "s3_vs", "s4_bug", "s5_report", "s6_rank", "s7_career"] if os.path.exists(os.path.join(HERE, m + ".py"))]
manifest = []
sections = []
for name in MODULES:
    mod = importlib.import_module(name)
    links = []
    for slug, fn in mod.PAGES.items():
        html = fn()
        open(os.path.join(OUT, slug + ".html"), "w").write(html)
        tv = slug.endswith("-tv")
        states = getattr(mod, "STATES", {}).get(slug, [None])
        od = getattr(mod, "OUTDIR", "")
        sizes = getattr(mod, "SIZES", {}).get(slug)
        manifest.append({"slug": slug, "tv": tv, "states": states, "dir": od, "sizes": sizes})
        title = re.search(r"<title>(.*?)</title>", html).group(1)
        idea = re.search(r'<aside class="glabel"><b>.*?</b>(.*?)<div', html, re.S).group(1)
        shots = [f"{slug}{'-' + z if z else ''}{'-' + s if s else ''}.png" for z in ([f"{w}x{h}" for w, h in sizes] if sizes else [None]) for s in states]
        imgs = "".join(f'<img src="../../../screenshots/wave-1-galleries/{od + "/" if od else ""}{s}" alt="" loading="lazy" class="{"tvimg" if tv else ""}">' for s in shots)
        links.append(f'<a class="card" href="{slug}.html"><div class="imgs">{imgs}</div><b>{title}</b><span>{idea}</span></a>')
    sections.append(f'<section><h2>{mod.SCREEN}</h2><div class="grid">{"".join(links)}</div></section>')
json.dump(manifest, open(os.path.join(HERE, "manifest.json"), "w"), indent=1)
index = f"""<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Wave 1 galleries: the competitive look of Joulz</title><style>
@font-face{{font-family:Archivo;src:url(assets/archivo-var-latin.woff2) format("woff2");font-weight:100 900;font-stretch:62% 125%}}
body{{margin:0;background:#06080F;color:#EEF2FF;font-family:Archivo,sans-serif;padding:32px}}
h1{{font-size:32px;font-stretch:115%;margin:0 0 6px}} p{{color:#B5C6DD;max-width:900px;line-height:1.45}}
h2{{font-size:24px;font-stretch:115%;margin:36px 0 12px;border-top:1px solid #1E2640;padding-top:20px}}
.grid{{display:flex;flex-wrap:wrap;gap:20px}}
.card{{display:block;width:420px;background:#0F1424;border-radius:16px;padding:14px;color:#EEF2FF;text-decoration:none}}
.card:hover{{outline:2px solid #22E4FF}}
.imgs{{display:flex;gap:6px;overflow-x:auto;margin-bottom:10px}} .imgs img{{height:300px;border-radius:8px}} .imgs img.tvimg{{height:220px}}
.card b{{display:block;font-size:17px;margin-bottom:4px}} .card span{{color:#8F9BBF;font-size:14px;line-height:1.4}}
a{{color:#22E4FF}}</style></head><body>
<h1>Wave 1 galleries: the competitive look of Joulz</h1>
<p>Mockups only, for Joe to pick Wave 1's direction per screen. Each page is one self-contained HTML file (images and Archivo from <code>assets/</code>, copied from <code>public/</code>; no network), drawn at 390×844, with a 1920×1080 TV page where the TV shows the screen. Open a page for its animation (Replay in its label); every animation respects reduced motion. Recommendations and build costs: <a href="README.md">README.md</a>.</p>
{"".join(sections)}</body></html>"""
open(os.path.join(OUT, "index.html"), "w").write(index)
print(len(manifest), "pages")
