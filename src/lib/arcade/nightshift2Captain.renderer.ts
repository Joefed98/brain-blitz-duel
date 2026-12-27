/**
 * Captain Joulz from above in Night Shift: the shared drawing (`captain2d.renderer.ts`) as one of the heist's sprites,
 * with a thin cyan line round him so he shows on the dark floor. Display only.
 */
import { suitFor } from "./cast/castSuit.renderer";
import { drawCaptainAbove, type CaptainDrawing } from "./captain2d.renderer";
import { aboveSack1 } from "./captain2d/aboveSack1.data";
import { aboveSack2 } from "./captain2d/aboveSack2.data";
import { aboveSack3 } from "./captain2d/aboveSack3.data";
import { aboveSpent } from "./captain2d/aboveSpent.data";
import { aboveWalk } from "./captain2d/aboveWalk.data";
import { ns2Sprite } from "./nightshift2Cast.renderer";

export type Ns2Pose = "walk" | "spent";

/** His shoulders, in design px. */
const ACROSS = 40;
const WALK: readonly CaptainDrawing[] = [aboveWalk, aboveSack1, aboveSack2, aboveSack3];

/** Turned by `rot` (0: up the screen), with `loot` bars on his back; `foot` is the boot in front (1 or -1). */
export function ns2Captain(rot: number, pose: Ns2Pose, loot: number, foot: number, scale: number): ReturnType<typeof ns2Sprite> {
  const drawing = pose === "spent" ? aboveSpent : WALK[Math.max(0, Math.min(3, loot))]!;
  const turn = pose === "spent" ? 0 : rot;
  // The other boot forward is the same drawing the other way round; with a sack the shoulder it hangs from stays put.
  const other = foot < 0 && drawing === aboveWalk;
  const paint = (g: CanvasRenderingContext2D): void => {
    if (!other) return drawCaptainAbove(g, drawing, 0, 0, { across: ACROSS, turn });
    g.rotate(turn);
    g.scale(-1, 1);
    drawCaptainAbove(g, drawing, 0, 0, { across: ACROSS });
  };
  return ns2Sprite(`captain:${suitFor(drawing.name)?.who ?? ""}:${drawing.name}:${turn.toFixed(2)}:${other}`, scale, paint, "#35E6FF");
}
