"""Home Run: a copy of the app's renderer with the stadium and turf layer switched off, so only the players, bags,
HUD, calls and signs draw (transparent). The mock-up's Blender stadium goes underneath. src/ is untouched."""
import re, os
root = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
src = open(f"{root}/src/lib/arcade/homerun.renderer.ts").read()
out = os.path.join(root, "scripts/graphics-mockups/.gen"); os.makedirs(out, exist_ok=True)
src = re.sub(r'from "\./', 'from "../../../src/lib/arcade/', src)
src = re.sub(r'from "\.\./', 'from "../../../src/lib/', src)
a = src.index("  deviceLayer(ctx, `homerun-park5:${viewH}`")
b = src.index("  });\n", a) + len("  });\n")
src = src[:a] + "  void paintTurf;\n" + src[b:]
open(f"{out}/homerun.overlay.renderer.ts", "w").write(src)
print("homerun overlay copy written")
