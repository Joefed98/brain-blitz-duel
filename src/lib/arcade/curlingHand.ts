/**
 * Curl Champ curlRev 7's hand (23 Dec 2026, natural controls): reading the finger that aims, pushes and brushes. Input mapping
 * only, never imported by the sim or the server replay. World px (390 across) and degrees; every figure is a Trial value.
 */
import { CURL7_PUSH_MAX, HOG_NEAR } from "./curling";
import { CURL_VIEW_AIM, curlProject } from "./curling.renderer";
import { CURL_RAIL_Z } from "./curlingView";
import type { FlickPoint } from "./flick";

/** A finger landing below this row takes the stone; above it, the target. */
export const CURL7_STONE_ROW = 440;
/** How far the finger goes before it is a push or a slide, and how far up a push must go to throw. */
export const CURL7_PUSH_OFF_PX = 10;
export const CURL7_PUSH_THROW_PX = 40;
/** The hero comes out this far for each px the finger goes up (cm), as far as CURL7_PUSH_MAX. */
export const CURL7_PUSH_CM_PX = CURL7_PUSH_MAX / 250;
/** The push turning this far to a side as it leaves the stone is a hook. */
export const CURL7_HOOK_DEG = 25;
/** A brush stroke's length across the ice, and a finger's first, which counts sooner so the brush answers at once. */
export const CURL7_STROKE_PX = 70;
export const CURL7_FIRST_STROKE_PX = 24;
/** The start rail's px a cm, so the stone stays under the finger. */
export const CURL7_RAIL_K = curlProject(0, HOG_NEAR - CURL_RAIL_Z * 100, CURL_VIEW_AIM).k;

/**
 * The turn a push hooks to (0 In, curling right; 1 Out, curling left), or null for a straight one: the finger's way over its
 * last 80 ms against its way over the 160 ms before that.
 */
export function curlHook(pts: readonly FlickPoint[]): 0 | 1 | null {
  const end = pts.at(-1);
  if (!end) return null;
  const turn = [...pts].reverse().find((p) => end.t - p.t >= 80);
  const from = turn && pts.find((p) => turn.t - p.t <= 160);
  if (!turn || !from || from === turn) return null;
  const before = Math.atan2(turn.x - from.x, from.y - turn.y);
  const after = Math.atan2(end.x - turn.x, turn.y - end.y);
  const deg = ((after - before) * 180) / Math.PI;
  return Math.abs(deg) < CURL7_HOOK_DEG ? null : deg > 0 ? 0 : 1;
}

/** The finger rubbing the ice: true each time it has gone a stroke's length. */
export class BrushMeter {
  private rubbed = 0;
  private need = CURL7_FIRST_STROKE_PX;

  constructor(private x: number, private y: number) {}

  move(x: number, y: number, ahead: boolean): boolean {
    const d = Math.hypot(x - this.x, y - this.y);
    this.x = x;
    this.y = y;
    if (!ahead) return false;
    this.rubbed += d;
    if (this.rubbed < this.need) return false;
    this.rubbed = 0;
    this.need = CURL7_STROKE_PX;
    return true;
  }
}
