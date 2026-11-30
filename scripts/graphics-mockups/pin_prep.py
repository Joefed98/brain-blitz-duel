"""Pinball: a copy of the app's pinRev 4+ renderer with the painted table layer and the CRT screen effect switched off, so the
lit inserts, targets, spinner, flippers, ball, plunger meter and HUD draw on a transparent 390 x 820 world. src/ is untouched."""
import re, os
root = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
src = open(f"{root}/src/lib/arcade/pinball4.renderer.ts").read()
out = os.path.join(root, "scripts/graphics-mockups/.gen"); os.makedirs(out, exist_ok=True)
src = re.sub(r'from "\./', 'from "../../../src/lib/arcade/', src)
src = re.sub(r'from "\.\./', 'from "../../../src/lib/', src)
a = src.index("  const layer = cachedLayer(tables, ctx, P4_WORLD_W, P4_WORLD_H, (c) => paintTable(c, true));")
b = src.index("  drawLights(ctx, s, bloom, t);", a)
src = src[:a] + "  void paintTable;\n" + src[b:]
src = src.replace('  retroScreen(ctx, size, P4_WORLD_W, P4_WORLD_H, "fit", (c) => {\n    arcadeFx(c, PINBALL4_FX, s, () => drawWorld(c, s, ctx));\n    drawJoulz(c, s, ctx);\n  });',
                  '  void size; void retroScreen;\n  ((c: Ctx) => {\n    arcadeFx(c, PINBALL4_FX, s, () => drawWorld(c, s, ctx));\n    drawJoulz(c, s, ctx);\n  })(ctx);')
src += "\nexport function drawPinOverlay(ctx: Ctx, state: Pin4State): void { draw(ctx, state as unknown as PinState, { width: P4_WORLD_W, height: P4_WORLD_H } as CanvasSize); }\n"
open(f"{out}/pinball.overlay.renderer.ts", "w").write(src)
print("pinball overlay copy written")
