/**
 * The hand on a stone in live Curl Champ, rev 2: curlRev 9's, as Practice has it (src/puzzles/curling.tsx). Drag on the ice to move
 * the ghost of the stone; push up from the stone for its weight, sideways to slide the start; hold to sweep. Points are in the
 * hall's own world px. It gives back what to send and nothing else knows it is there.
 */
import { CURL_AIM, CURL_INPUT_TAP, CURL_INPUT_THROW, CURL_START_MAX, CURL_TRAVEL, type CurlingState } from "@/lib/arcade/curling";
import { curlProject, curlUnproject, CURL_VIEW_AIM } from "@/lib/arcade/curling.renderer";
import { CURL7_PUSH_OFF_PX, CURL7_RAIL_K, CURL7_STONE_ROW } from "@/lib/arcade/curlingHand";
import { CurlGuideMaker, PUSH9, push9Lift, type CurlHold } from "@/lib/arcade/curlingGuide";

/** What to send: an input's kind and its numbers. */
export type CurlPress = { k: number; p: readonly number[] };
/** What the hand may do now: set a throw, sweep the stone it threw, or nothing. */
export type CurlMay = "throw" | "sweep" | null;
type Seen = Pick<CurlingState, "phase" | "sweep" | "travelTicks">;

/** The ghost goes this much of the finger's way. */
const AIM_GAIN = 0.75;
const KEY_WEIGHT = 10;
const TAP = (on: 0 | 1): CurlPress => ({ k: CURL_INPUT_TAP, p: [on, 0, 0, 0] });
export const CURL_KEYS = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Enter", "i", "o", "a", "d", "-", "=", "+", " ", "s"];

export class CurlHand {
  readonly hold: CurlHold = { ghost: { x: 0, y: 0 }, startX: 0, turn: 0, pushPx: null, nudge: 0 };
  private at: { mode: "aim" | "stone" | "push" | "slide" | "sweep"; x: number; y: number; from: { sx: number; sy: number }; start: number; pts: { px: number; t: number }[] } | null = null;
  private stone = "";
  /** A finger held on the ice before the stone got there has begun to sweep it. */
  private swept = false;

  /** `maker`: the guide for this stone, which knows the weight the aim asks for. `notch`: the push has come onto its mark. */
  constructor(private readonly maker: () => CurlGuideMaker, private readonly notch: () => void) {}

  /** A new stone: the ghost is back on the button. Where the last one started and which way it curled stay. */
  begin(stone: string): void {
    if (stone === this.stone) return;
    this.stone = stone;
    Object.assign(this.hold, { ghost: { x: 0, y: 0 }, pushPx: null, nudge: 0 });
    if (this.at?.mode !== "sweep") this.at = null;
  }
  get pushing(): boolean {
    return this.hold.pushPx !== null;
  }
  ghostTo(x: number, y: number): void {
    this.hold.ghost = { x: Math.round(Math.max(-170, Math.min(170, x))), y: Math.round(Math.max(-150, Math.min(260, y))) };
  }
  turnOver(): void {
    this.hold.turn = this.hold.turn === 0 ? 1 : 0;
  }
  private letGo(): CurlPress | null {
    const h = this.hold;
    const weight = this.maker().weight(h);
    h.pushPx = null;
    this.at = null;
    return weight === null ? null : { k: CURL_INPUT_THROW, p: [this.maker().calls(h).broomX, 0, weight * 2 + h.turn, h.startX] };
  }
  /** The shot clock has run out with the stone being pushed: it goes as it is, sooner than being lost. */
  timeUp(): CurlPress | null {
    return this.pushing ? this.letGo() : null;
  }

  /** A finger already down as the stone is let go sweeps from there, however still it is held. Call it on every frame. */
  holding(may: CurlMay, s: Seen | null): CurlPress | null {
    if (this.swept || this.at?.mode !== "sweep" || may !== "sweep" || s?.phase !== CURL_TRAVEL) return null;
    this.swept = true;
    return TAP(1);
  }

  pointer(kind: "down" | "move" | "up", x: number, y: number, at: number, may: CurlMay, s: Seen | null): CurlPress | null {
    const h = this.hold;
    if (kind === "down") {
      if (!may) return null;
      const from = curlProject(h.ghost.x, h.ghost.y, CURL_VIEW_AIM);
      const mode = may === "sweep" ? "sweep" : y < CURL7_STONE_ROW ? "aim" : "stone";
      this.at = { mode, x, y, from, start: h.startX, pts: [] };
      this.swept = mode === "sweep" && s?.phase === CURL_TRAVEL;
      return this.swept ? TAP(1) : null;
    }
    const g = this.at;
    if (!g) return null;
    if (kind === "up") this.at = null;
    if (g.mode === "sweep") {
      if (may !== "sweep" || s?.phase !== CURL_TRAVEL) return null;
      return kind === "up" ? TAP(0) : this.holding(may, s);
    }
    if (may !== "throw" || s?.phase !== CURL_AIM) {
      h.pushPx = null;
      return null;
    }
    if (g.mode === "aim") {
      const p = curlUnproject(g.from.sx + (x - g.x) * AIM_GAIN, g.from.sy + (y - g.y) * AIM_GAIN, CURL_VIEW_AIM);
      if (p) this.ghostTo(p.x, p.y);
      return null;
    }
    const up = g.y - y;
    const across = Math.abs(x - g.x);
    if (g.mode === "stone" && Math.hypot(across, up) >= CURL7_PUSH_OFF_PX) g.mode = across > 1.6 * Math.abs(up) ? "slide" : "push";
    if (g.mode === "slide") h.startX = Math.round(Math.max(-CURL_START_MAX, Math.min(CURL_START_MAX, g.start + (x - g.x) / CURL7_RAIL_K)));
    if (g.mode !== "push") return null;
    const was = h.pushPx;
    h.pushPx = Math.max(0, Math.min(PUSH9.most, up));
    const on = (px: number | null) => px !== null && Math.abs(px - PUSH9.call) <= PUSH9.hold;
    if (kind === "move") {
      if (on(h.pushPx) && !on(was)) this.notch();
      g.pts.push({ px: h.pushPx, t: at });
      if (g.pts.length > 40) g.pts.shift();
      return null;
    }
    h.pushPx = push9Lift(g.pts, h.pushPx, at);
    return this.letGo();
  }

  /** Practice's own keys: the arrows move the ghost, − and + the weight, a and d the start, i and o the curl, Enter throws, Space or S held sweeps. */
  key(kind: "down" | "up", key: string, shift: boolean, may: CurlMay, s: Seen | null): CurlPress | null {
    const h = this.hold;
    if (key === " " || key === "s") return may === "sweep" && s?.phase === CURL_TRAVEL && (kind === "down") !== s.sweep > 0 ? TAP(kind === "down" ? 1 : 0) : null;
    if (kind !== "down" || may !== "throw") return null;
    const far = shift ? 15 : 4;
    if (key === "ArrowLeft" || key === "ArrowRight") this.ghostTo(h.ghost.x + (key === "ArrowLeft" ? -far : far), h.ghost.y);
    else if (key === "ArrowUp" || key === "ArrowDown") this.ghostTo(h.ghost.x, h.ghost.y + (key === "ArrowUp" ? -far : far));
    else if (key === "a" || key === "d") h.startX = Math.max(-CURL_START_MAX, Math.min(CURL_START_MAX, h.startX + (key === "a" ? -1 : 1) * (shift ? 20 : 5)));
    else if (key === "i" || key === "o") h.turn = key === "i" ? 0 : 1;
    else if (key === "-" || key === "=" || key === "+") h.nudge = Math.max(-300, Math.min(684, h.nudge + (key === "-" ? -1 : 1) * KEY_WEIGHT * (shift ? 5 : 1)));
    else if (key === "Enter") return this.letGo();
    return null;
  }
}
