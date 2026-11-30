"""Top Bins: a copy of the app's renderer with the cached stadium-and-pitch layer switched off, so the goal frame and net,
wall, keeper, Captain, ball, target hoop and HUD draw on a transparent canvas. src/ is untouched."""
import re, os
root = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
src = open(f"{root}/src/lib/arcade/freekick.renderer.ts").read()
out = os.path.join(root, "scripts/graphics-mockups/.gen"); os.makedirs(out, exist_ok=True)
src = re.sub(r'from "\./', 'from "../../../src/lib/arcade/', src)
src = re.sub(r'from "\.\./', 'from "../../../src/lib/', src)
a = src.index("  if (pitch) ctx.drawImage(pitch as CanvasImageSource, 0, 0, W, H);")
b = src.index("  const f = state.fl;", a)
src = src[:a] + "  void pitch;\n" + src[b:]
# the zoom's corner fill (a dark rectangle) is the stadium's job here
src = src.replace("  ctx.fillStyle = FREEKICK_ART_BG;\n  ctx.fillRect(0, 0, W, H);\n  fkViewZoom(ctx);", "  fkViewZoom(ctx);")
open(f"{out}/freekick.overlay.renderer.ts", "w").write(src)
print("freekick overlay copy written")
