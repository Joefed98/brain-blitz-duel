import os, shutil, sys
G = os.path.dirname(os.path.abspath(__file__))
REPO = os.environ.get("REPO", os.path.abspath(os.path.join(G, "../../../..")))
OUT = f"{REPO}/docs/mockups/cards-board-gallery"
# Today's live screens (practice, Normal) captured on the local server-fn harness; already in assets/today when absent.
TODAY = os.environ.get("TODAY_SHOTS", "")
os.makedirs(f"{OUT}/assets/today", exist_ok=True)
for f in ["cards.webp", "tiles.webp", "felt.webp", "mahjong-table.webp"]:
    shutil.copy(f"{REPO}/public/cards-board/{f}", f"{OUT}/assets/{f}")
shutil.copy(f"{REPO}/public/fonts/archivo-var-latin.woff2", f"{OUT}/assets/")
shutil.copy(f"{REPO}/public/fonts/OFL-Archivo.txt", f"{OUT}/assets/")
from PIL import Image
for g, shot in [("freecell", "play"), ("tripeaks", "play"), ("fivehands", "pick"), ("fivehands", "play"), ("mahjong", "play2")]:
    for s in ["375x667", "390x844"]:
        src = f"{TODAY}/{g}-{s}-{shot}.png"
        if TODAY and os.path.exists(src):
            Image.open(src).convert("RGB").save(f"{OUT}/assets/today/{g}-{s}-{shot}.jpg", quality=85)
css = open(f"{G}/style.css").read()
lib = open(f"{G}/lib.js").read()
pages = sys.argv[1:] or ["index", "freecell", "summit", "fivehands", "mahjong"]
for p in pages:
    js = open(f"{G}/{p}.js").read().replace("-play.png", "-play.jpg").replace("-pick.png", "-pick.jpg").replace("-play2.png", "-play2.jpg")
    html = f"""<!DOCTYPE html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Cards &amp; Board redesign (mockup)</title>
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
    open(f"{OUT}/{p}.html", "w").write(html)
    print("wrote", p)
