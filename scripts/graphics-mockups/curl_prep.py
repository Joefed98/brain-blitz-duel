"""Writes scripts/graphics-mockups/.gen/curling.overlay.renderer.ts: a copy of the app's Curl Champ renderer with the
painted ice, stones and captain switched off, so only the HUD (stone chip, house inset, power bar, aim glyphs) draws.
The mock-up's Blender picture supplies the rest. Mock-up tooling only; src/ is untouched."""
import re, os
root = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
src = open(f"{root}/src/lib/arcade/curling.renderer.ts").read()
out = os.path.join(root, "scripts/graphics-mockups/.gen"); os.makedirs(out, exist_ok=True)
src = re.sub(r'from "\./', 'from "../../../src/lib/arcade/', src)
src = re.sub(r'from "\.\./', 'from "../../../src/lib/', src)
a = src.index("  const layer = staticLayer(ctx, v);"); b = src.index("  const startX = v.rev >= 2")
src = src[:a] + src[b:]
src = src.replace("  for (const k of order) stone(ctx, s.x[k]! / CU, s.y[k]! / CU, s.team[k] === TEAM_MINE, k * 7919 + s.seed, s.vx[k] !== 0 || s.vy[k] !== 0, v);", "  void order;")
src = src.replace("  if (aim) captain(ctx, s, startX, v, aim.broomX);", "")
src = src.replace("    stone(ctx, startX, HOG_NEAR, true, s.thrown * 31 + s.seed, false, v);", "")
open(f"{out}/curling.overlay.renderer.ts", "w").write(src)
print("patched copy written")
