# Builds docs/mockups/hundredmetres-gallery/*.html from source/ (CSS and JS inline; nothing from the network).
#   python3 docs/mockups/hundredmetres-gallery/source/build.py
# Captain Joulz is the real renderer (src/lib/arcade/hero.renderer.ts), bundled by bun into the page.
import os, shutil, subprocess, tempfile
G = os.path.dirname(os.path.abspath(__file__))
REPO = os.environ.get("REPO", os.path.abspath(os.path.join(G, "../../../..")))
OUT = f"{REPO}/docs/mockups/hundredmetres-gallery"
os.makedirs(f"{OUT}/assets/today", exist_ok=True)
shutil.copy(f"{REPO}/public/fonts/archivo-var-latin.woff2", f"{OUT}/assets/")
shutil.copy(f"{REPO}/public/fonts/OFL-Archivo.txt", f"{OUT}/assets/")
# Today's first-half screens (scripts/shots/sprint-shots.ts on draft PR #700).
from PIL import Image
for src, dst in [("sprint-stage-race", "race"), ("sprint-reveal", "reveal")]:
    for s in ["375x667", "390x844"]:
        p = f"{REPO}/screenshots/new-games-dec-2026/{src}-{s}.png"
        if os.path.exists(p):
            Image.open(p).convert("RGB").save(f"{OUT}/assets/today/sprint-{s}-{dst}.jpg", quality=85)
with tempfile.TemporaryDirectory() as d:
    subprocess.run(["bun", "build", f"{G}/captain.ts", "--target=browser", "--format=iife", "--minify", f"--outfile={d}/captain.js"], check=True, cwd=REPO, capture_output=True)
    captain = open(f"{d}/captain.js").read()
css = open(f"{G}/style.css").read()
scene = open(f"{G}/scene.js").read()
for name, extra in [("index", ""), ("sheet", open(f"{G}/sheet.js").read())]:
    page = open(f"{G}/page.js").read()
    html = f"""<!DOCTYPE html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Hundred Metres gallery (mockup)</title>
<!-- Mockup only (Dec 2026). Tokens from src/design/tokens.css, Captain Joulz from src/lib/arcade/hero.renderer.ts, nothing from the network. -->
<style>
{css}
</style></head><body>
<script>
{captain}
{extra}
{scene}
{page}
</script>
</body></html>
"""
    open(f"{OUT}/{name}.html", "w").write(html)
    print("wrote", name)
