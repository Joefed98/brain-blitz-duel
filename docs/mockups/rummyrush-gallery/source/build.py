# Builds docs/mockups/rummyrush-gallery/*.html from source/ (CSS and JS inline; nothing from the network).
#   python3 docs/mockups/rummyrush-gallery/source/build.py
import os, shutil, sys
G = os.path.dirname(os.path.abspath(__file__))
REPO = os.environ.get("REPO", os.path.abspath(os.path.join(G, "../../../..")))
OUT = f"{REPO}/docs/mockups/rummyrush-gallery"
os.makedirs(f"{OUT}/assets/today", exist_ok=True)
for f in ["cards.webp", "felt.webp"]:
    shutil.copy(f"{REPO}/public/cards-board/{f}", f"{OUT}/assets/{f}")
shutil.copy(f"{REPO}/public/fonts/archivo-var-latin.woff2", f"{OUT}/assets/")
shutil.copy(f"{REPO}/public/fonts/OFL-Archivo.txt", f"{OUT}/assets/")
# Today's first-half screens (scripts/shots/rummy-shots.ts on draft PR #699).
from PIL import Image
for src, dst in [("rummy-stage-turns", "play"), ("rummy-reveal", "reveal")]:
    for s in ["375x667", "390x844"]:
        p = f"{REPO}/screenshots/new-games-dec-2026/{src}-{s}.png"
        if os.path.exists(p):
            Image.open(p).convert("RGB").save(f"{OUT}/assets/today/rummy-{s}-{dst}.jpg", quality=85)
css = open(f"{G}/style.css").read()
lib = open(f"{G}/lib.js").read()
pages = {"index": "rummy.js", "sheet": "sheet.js"}
for name, src in pages.items():
    if len(sys.argv) > 1 and name not in sys.argv[1:]:
        continue
    js = open(f"{G}/{src}").read()
    html = f"""<!DOCTYPE html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Rummy Rush gallery (mockup)</title>
<!-- Mockup only (Dec 2026). Tokens from src/design/tokens.css, art copied from public/cards-board, nothing from the network. -->
<style>
{css}
</style></head><body>
<script>
{lib}
{js}
</script>
</body></html>
"""
    open(f"{OUT}/{name}.html", "w").write(html)
    print("wrote", name)
