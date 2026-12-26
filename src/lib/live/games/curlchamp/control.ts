/**
 * The player's hand on the live ice: solo Curl Champ's one flowing delivery and its brushing (curlRev 7, the figures of
 * src/lib/arcade/curling.ts and curlingHand.ts). Drag the target, slide the stone, push it up the ice, hook to curl it, swipe
 * ahead of it to brush. No DOM: positions are the world's px, times ms. It says what to send; the caller sends it.
 */
import {
  CU, CURL7_PUSH_MAX, CURL7_PUSH_MIN, CURL_AIM, CURL_INPUT_PUSH, CURL_INPUT_TAP, CURL_INPUT_THROW, CURL_START_MAX, CURL_TRAVEL, CURLING_REV, curlPushWeight, type CurlingState,
} from "@/lib/arcade/curling";
import { CURL_VIEW_AIM, curlInsetToSheet, curlProject, curlStateView, curlUnproject, type CurlAim } from "@/lib/arcade/curling.renderer";
import { BrushMeter, CURL7_PUSH_CM_PX, CURL7_PUSH_OFF_PX, CURL7_PUSH_THROW_PX, CURL7_RAIL_K, CURL7_STONE_ROW, curlHook } from "@/lib/arcade/curlingHand";
import { FlickMeter, type FlickPoint } from "@/lib/arcade/flick";

export interface CurlPress {
  k: number;
  payload: number[];
}
interface Hold {
  mode: "target" | "inset" | "stone" | "slide" | "push" | "brush";
  x: number;
  y: number;
  bx: number;
  by: number;
  pts: FlickPoint[];
  sent: number;
  at: number;
  rub: BrushMeter;
}
const within = (v: number, most: number): number => Math.max(-most, Math.min(most, v));

export class CurlControl {
  readonly aim: CurlAim = { broomX: 0, broomY: 0, turn: 0, swipe: null, startX: 0 };
  private hold: Hold | null = null;
  private readonly meter = new FlickMeter();
  /** The curl picked before the push; a hook changes it only while it lasts. */
  private picked = 0;
  private turn = "";

  /** A new stone (`on` names it): everything put down; the target and the start stay where they were, as in solo. */
  begin(on: string): void {
    if (on === this.turn) return;
    this.turn = on;
    this.drop();
  }
  drop(): void {
    if (this.hold?.mode === "push") this.aim.turn = this.picked;
    this.hold = null;
    this.aim.pushing = false;
    this.aim.keyWeight = null;
    this.aim.brush = null;
  }
  pick(turn: number): void {
    this.picked = this.aim.turn = turn;
  }

  down(x: number, y: number, at: number, s: CurlingState): void {
    this.hold = null;
    const start = { x, y, bx: 0, by: 0, pts: [{ x, y, t: at }], sent: 0, at, rub: new BrushMeter(x, y) };
    if (s.phase === CURL_TRAVEL) {
      this.hold = { ...start, mode: "brush" };
      this.aim.brush = { x, y, at };
      return;
    }
    if (s.phase !== CURL_AIM) return;
    const inset = curlInsetToSheet(x, y, CURLING_REV);
    if (inset) {
      this.target(inset);
      this.hold = { ...start, mode: "inset" };
    } else if (y < CURL7_STONE_ROW) {
      const b = curlProject(this.aim.broomX, this.aim.broomY, CURL_VIEW_AIM);
      const near = Math.hypot(b.sx - x, b.sy - y) <= 44;
      this.hold = { ...start, mode: "target", bx: near ? b.sx - x : 0, by: near ? b.sy - y : 0 };
      if (!near) this.target(curlUnproject(x, y, CURL_VIEW_AIM));
    } else {
      this.meter.start(x, y, at);
      this.hold = { ...start, mode: "stone", bx: this.aim.startX ?? 0 };
    }
  }

  move(x: number, y: number, at: number, s: CurlingState, lifted = false): CurlPress | null {
    const g = this.hold;
    if (!g) return null;
    if (g.mode === "brush") {
      if (s.phase !== CURL_TRAVEL || s.active < 0) return null;
      this.aim.brush = lifted ? null : { x, y, at };
      // Only a stroke on the ice ahead of the stone brushes.
      const ahead = y <= curlProject(s.x[s.active]! / CU, s.y[s.active]! / CU, curlStateView(s)).sy + 12;
      return g.rub.move(x, y, ahead) && s.live[s.active] ? { k: CURL_INPUT_TAP, payload: [1] } : null;
    }
    if (s.phase !== CURL_AIM) return null;
    if (g.mode === "inset") this.target(curlInsetToSheet(x, y, CURLING_REV));
    else if (g.mode === "target") this.target(curlUnproject(x + g.bx, y + g.by, CURL_VIEW_AIM));
    else return this.stone(g, x, y, at, lifted);
    return null;
  }

  up(x: number, y: number, at: number, s: CurlingState): CurlPress | null {
    const press = this.move(x, y, at, s, true);
    this.hold = null;
    return press;
  }

  private target(p: { x: number; y: number } | null): void {
    if (p) Object.assign(this.aim, { broomX: within(p.x, 200), broomY: within(p.y, 183) });
  }

  private stone(g: Hold, x: number, y: number, at: number, lifted: boolean): CurlPress | null {
    const { aim } = this;
    this.meter.move(x, y, at);
    const end = g.pts.at(-1)!;
    if (end.x !== x || end.y !== y) g.pts.push({ x, y, t: at });
    while (g.pts.length > 2 && at - g.pts[1]!.t > 400) g.pts.shift();
    if (g.mode === "stone" && Math.hypot(x - g.x, y - g.y) >= CURL7_PUSH_OFF_PX) {
      if (Math.abs(x - g.x) > Math.abs(y - g.y)) g.mode = "slide";
      else if (y < g.y) {
        g.mode = "push";
        aim.pushing = true;
        this.picked = aim.turn;
      }
    }
    if (g.mode === "slide") aim.startX = within(g.bx + (x - g.x) / CURL7_RAIL_K, CURL_START_MAX);
    if (g.mode !== "push") return null;
    const startX = Math.round(aim.startX ?? 0);
    const push = this.meter.lift(at);
    const thrown = push && push.vy < 0 && push.speed >= CURL7_PUSH_MIN && g.y - y >= CURL7_PUSH_THROW_PX;
    aim.turn = (thrown ? curlHook(g.pts) : null) ?? this.picked;
    // The power is the push's own as it stands: what the bar shows as the finger lifts is what is thrown.
    const weight = thrown ? curlPushWeight(push.speed) : null;
    aim.keyWeight = weight ?? 1;
    if (lifted) {
      if (weight === null) {
        this.drop();
        return { k: CURL_INPUT_PUSH, payload: [0, startX] };
      }
      aim.pushing = false;
      return { k: CURL_INPUT_THROW, payload: [Math.round(aim.broomX), Math.round(aim.broomY), weight * 2 + aim.turn, startX] };
    }
    const out = Math.max(1, Math.min(CURL7_PUSH_MAX, Math.round((g.y - y) * CURL7_PUSH_CM_PX)));
    if (out === g.sent || at - g.at < (g.sent ? 33 : 0)) return null;
    g.sent = out;
    g.at = at;
    return { k: CURL_INPUT_PUSH, payload: [out, startX] };
  }
}
