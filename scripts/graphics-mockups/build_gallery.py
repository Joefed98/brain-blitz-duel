"""Writes the three remaining game sections (Home Run, Top Bins, Pinball) into docs/graphics-mockups/gallery.html in place of
the 'Next' placeholders, and fills their summary-table rows."""
import re, os
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../docs/graphics-mockups/gallery.html")
s = open(p).read()
def pips(n): return '<span class="pips" title="%d of 5">%s</span>' % (n, "".join('<i class="on"></i>' if i < n else "<i></i>" for i in range(5)))
def section(id_, name, slug, verdict, change, animate, art, risk):
    li = lambda xs: "".join("<li>%s</li>" % x for x in xs)
    return f'''  <section class="game" id="{id_}">
    <header><h2>{name}</h2><span class="chip done">Done</span></header>
    <p class="verdict">{verdict}</p>
    <div class="device"><h3>Phone, 375×667</h3>
      <div class="pair phone">
        <figure><figcaption>Today</figcaption><button type="button" data-zoom><img src="renders/{slug}-phone-before.webp" alt="{name} today on a phone" width="750" height="1334"></button></figure>
        <figure class="after"><figcaption>After</figcaption><button type="button" data-zoom><img src="renders/{slug}-phone-after.webp" alt="{name} mock-up on a phone" width="750" height="1334"></button></figure>
      </div></div>
    <div class="device"><h3>Computer, 1366×768</h3>
      <div class="pair desk">
        <figure><figcaption>Today</figcaption><button type="button" data-zoom><img src="renders/{slug}-desktop-before.webp" alt="{name} today on a computer" width="1600" height="899"></button></figure>
        <figure class="after"><figcaption>After</figcaption><button type="button" data-zoom><img src="renders/{slug}-desktop-after.webp" alt="{name} mock-up on a computer" width="1600" height="899"></button></figure>
      </div></div>
    <div class="notes">
      <div class="note"><h3>What changes</h3><ul>{li(change)}</ul></div>
      <div class="note"><h3>To animate in a real build</h3><ul>{li(animate)}</ul></div>
      <div class="note"><h3>Art and size</h3><ul>{li(art)}</ul></div>
      <div class="note risk"><h3>Risks and honest notes</h3><ul>{li(risk)}</ul></div>
    </div>
  </section>
'''
import importlib.util, json, sys
data = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "gallery_text.json")))
html = "".join(section(**g["section"]) for g in data)
s = re.sub(r'  <section class="game" id="next">.*?</section>\n', lambda m: html, s, flags=re.S)
for g in data:
    row = g["row"]
    pat = r'<tr><td class="name">%s</td>.*?</tr>' % re.escape(row["name"])
    new = '<tr><td class="name"><a href="#%s">%s</a></td><td><span class="chip done">Done</span></td><td>%s</td><td>%s</td><td>%s</td><td>%s</td><td>%s</td></tr>' % (g["section"]["id_"], row["name"], pips(row["wow"]), pips(row["effort"]), row["art"], row["dl"], row["risk"])
    s = re.sub(pat, lambda m: new, s, flags=re.S)
open(p, "w").write(s)
print("gallery updated")
