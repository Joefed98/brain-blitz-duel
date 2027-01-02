/**
 * Curl Champ curlRev 9's guide (30 Dec 2026, the sports feel pass): what the player is asked to do now, worked out once a
 * frame from the sim's state and what the stage holds, and read by the 2D view, the 3D view and the HUD alike. Display and
 * input mapping only: it never writes to a state, and neither the sim nor the server replay imports it.
 */
import {
  CURL9_READ_TICKS, CURL_AIM, CURL_OPP_SHOW, CURL_OPP_TRAVEL, CURL_SLIDE, CURL_TRAVEL, CURL_WEIGHT_MAX, CU, curlCall, curlDist, curlGhostStart, curlGoal, curlInHouse, curlOnFrost, curlReadTicksFor, curlRunOutlook, curlSpot, curlStonesFor, curlThrowOutlook,
  isCurlLevel, ON_BUTTON, type CurlingState, type CurlLevel, type CurlOutlook,
} from "./curling";

/* ------------------------------------ the push ------------------------------------ */

/** The push goes by how far the finger has gone up from where it landed (world px), never by its speed. */
export const PUSH9 = {
  /** Less than this throws nothing: let go there to think again. */
  least: 26,
  /** The called weight is always this far up, whatever the shot, so a hand learns it. */
  call: 150,
  /** This near the mark the push sits on it exactly. */
  hold: 7,
  /** Weights a px either side of the mark, and past `soft` px beyond it faster, up to a full takeout. */
  per: 1,
  soft: 40,
  more: 0.055,
  /** The top of the rail. */
  most: 280,
} as const;

/** The weight a push of `px` throws when `call` is the weight the aim asks for; null when it is too short to throw. */
export function push9Weight(px: number, call: number): number | null {
  if (px < PUSH9.least) return null;
  const off = Math.min(PUSH9.most, px) - PUSH9.call;
  const past = Math.sign(off) * Math.max(0, Math.abs(off) - PUSH9.hold);
  const hard = Math.max(0, past - PUSH9.soft);
  return Math.max(1, Math.min(CURL_WEIGHT_MAX, Math.round(call + past * PUSH9.per + hard * hard * PUSH9.more)));
}
/** How far up the rail a weight sits (world px of push). */
export function push9At(weight: number, call: number): number {
  let lo: number = PUSH9.least;
  let hi: number = PUSH9.most;
  for (let k = 0; k < 20; k++) {
    const mid = (lo + hi) / 2;
    if ((push9Weight(mid, call) ?? 0) < weight) lo = mid;
    else hi = mid;
  }
  return Math.abs(weight - call) < 0.5 ? PUSH9.call : (lo + hi) / 2;
}
/** A finger lifting off slips a little: the push it held this long before counts, unless it was plainly still moving. */
const LIFT_MS = 70;
const LIFT_PX = 16;
export function push9Lift(pts: readonly { px: number; t: number }[], px: number, at: number): number {
  const held = pts.filter((p) => at - p.t >= LIFT_MS).at(-1);
  return held && Math.abs(held.px - px) <= LIFT_PX ? held.px : px;
}

/* ------------------------------------ the aids by level ------------------------------------ */

export interface Curl9Aids {
  /** How much of the stone's way shows (curlAimShown's part). */
  path: 0 | 1 | 3;
  /** The rail's pale band: the pushes that stop in the house. */
  zone: boolean;
  /** Where the running stone will stop, live, and whether it needs the broom. */
  ring: boolean;
}
const AIDS: Readonly<Record<CurlLevel | "normal", Curl9Aids>> = {
  easy: { path: 1, zone: true, ring: true },
  normal: { path: 1, zone: true, ring: true },
  hard: { path: 3, zone: true, ring: true },
  expert: { path: 0, zone: false, ring: false },
};
export const curl9AidsFor = (level: unknown): Curl9Aids => AIDS[isCurlLevel(level) ? level : "normal"];

/* ------------------------------------ the guide ------------------------------------ */

export type CurlTone = "gold" | "good" | "warn" | "red" | "plain";
export interface CurlGuide {
  /** The big line and the small one under it, and the big one's colour. */
  say: string;
  sub: string;
  tone: CurlTone;
  /** The red to beat, or to knock away (its index), or -1. */
  lit: number;
  /** The marker stands over the red to knock away; otherwise over the ghost. */
  strike: boolean;
  /** Where the player asks the stone to stop (cm). */
  ghost: { x: number; y: number };
  /** curlRev 10: the small line over the others (which stone, and that the clock waits), and the place marked on the ice for this stone. */
  top?: string;
  spot?: { x: number; y: number } | null;
  /** What the ghost calls for. */
  call: { broomX: number; weight: number };
  /** Where everything ends as things stand: the aim's throw, the push's, or the running stone's. */
  look: CurlOutlook | null;
  /** The push so far (world px up), and its weight. */
  push: { px: number; weight: number | null } | null;
  /** Which of your stones' frost to show (from 0). */
  frost: number;
}

/** What the stage holds between frames. */
export interface CurlHold {
  ghost: { x: number; y: number };
  startX: number;
  turn: number;
  /** World px the finger has pushed up, or null with none on the stone. */
  pushPx: number | null;
  /** The keyboard's weight either side of the call. */
  nudge: number;
}

/** Near enough: a running stone this close to its mark is left alone (cm). */
const GOOD_CM = 14;

export class CurlGuideMaker {
  private key = "";
  private look: CurlOutlook | null = null;
  private call = { broomX: 0, weight: 316 };
  private callKey = "";
  private lastTravel: CurlingState | null = null;
  /** The mark the running stone is judged by: the ghost, or where the throw was to end when it was to hit. */
  private want = { x: 0, y: 0, hit: false };
  private spotKey = -1;
  private spot = { x: 0, y: 0 };

  /** curlRev 10: the place to put this stone, worked out once as the sheet comes to rest. */
  place(s: CurlingState): { x: number; y: number } {
    const key = s.thrown * 1e6 + s.restTick;
    if (key !== this.spotKey) {
      this.spotKey = key;
      const goal = curlGoal(s);
      this.spot = goal.kind === "hit" ? { x: Math.round(s.x[goal.red]! / CU), y: Math.round(s.y[goal.red]! / CU) } : curlSpot(s);
    }
    return this.spot;
  }
  /** How many times the sheet was really looked ahead over (the perf check counts them). */
  looks = 0;

  constructor(private readonly aids: Curl9Aids) {}

  /** The weight that would be thrown now. */
  weight(hold: CurlHold): number | null {
    return hold.pushPx === null ? Math.max(1, Math.min(CURL_WEIGHT_MAX, this.call.weight + hold.nudge)) : push9Weight(hold.pushPx, this.call.weight);
  }

  /** The call for what is held (kept until the aim moves). */
  calls(hold: CurlHold): { broomX: number; weight: number } {
    const g = hold.ghost;
    const key = `${hold.startX}:${g.x}:${g.y}:${hold.turn}`;
    if (key !== this.callKey) {
      this.callKey = key;
      this.call = curlCall(hold.startX, g.x, g.y, hold.turn);
    }
    return this.call;
  }

  /** curlRev 10: what this stone is for and where to put it, before every throw. */
  private brief(s: CurlingState, hold: CurlHold, hit: boolean, touches: boolean): Pick<CurlGuide, "say" | "sub" | "tone" | "top" | "spot"> {
    const spot = this.place(s);
    const waits = s.tick - s.restTick <= curlReadTicksFor(s.rev);
    const top = `Stone ${s.thrown + 1} of ${curlStonesFor(s.rev)}${waits ? " · your clock waits" : ""}`;
    const there = Math.abs(hold.ghost.x - spot.x) <= 10 && Math.abs(hold.ghost.y - spot.y) <= 14;
    if (hit) return { top, spot, say: "Knock the lit red away", sub: there ? "Push up past the white mark" : "Drag your gold stone onto it", tone: "gold" };
    const say = spot.x === 0 && spot.y === 0 ? "Stop this one on the button" : "Stop this one beside the button";
    if (there) return { top, spot, say, sub: "Now push up to the white mark", tone: "good" };
    return { top, spot, say, sub: touches ? "This way hits a stone: try the green ring" : "Drag your gold stone to the green ring", tone: touches ? "warn" : "gold" };
  }

  make(s: CurlingState, hold: CurlHold): CurlGuide {
    const previous = this.lastTravel;
    this.lastTravel = null;
    const call = this.calls(hold);
    const goal = curlGoal(s);
    const base = { ghost: hold.ghost, call, push: null, look: null, lit: goal.red, strike: goal.kind === "hit", frost: Math.min(curlStonesFor(s.rev) - 1, s.thrown) } satisfies Partial<CurlGuide>;
    if (s.over) return { ...base, say: "", sub: "", tone: "plain", lit: -1 };
    if (s.phase === CURL_OPP_SHOW || s.phase === CURL_OPP_TRAVEL) return { ...base, say: "Red throws", sub: s.phase === CURL_OPP_SHOW ? "The ribbon shows where it goes" : "Your clock is stopped", tone: "red", lit: -1 };
    if (s.phase === CURL_AIM) {
      const weight = this.weight(hold);
      // One look over the sheet for each change of the aim or the push, however many times the finger moved.
      const key = `${s.thrown}:${s.restTick}:${this.callKey}:${weight ?? call.weight}`;
      if (key !== this.key) {
        this.key = key;
        this.looks++;
        this.look = curlThrowOutlook(s, hold.startX, call.broomX, 0, weight ?? call.weight, hold.turn);
        this.want = this.look.hit >= 0 ? { x: this.look.x, y: this.look.y, hit: true } : { ...hold.ghost, hit: false };
      }
      const push = hold.pushPx === null ? null : { px: hold.pushPx, weight };
      if (push) {
        const off = weight === null ? null : weight - call.weight;
        return {
          ...base, look: this.look, push,
          say: off === null ? "Push up" : off === 0 ? "On the mark: let go" : off < 0 ? "Light: push further" : this.look!.live ? "Heavy: ease back" : "Too hard: ease back",
          sub: off === null ? "Let go here to aim again" : this.look!.hit >= 0 ? "It will hit" : "The ring shows where it stops",
          tone: off === 0 ? "good" : off !== null && off > 0 && this.look!.hit < 0 ? "warn" : "gold",
        };
      }
      // Keep the verdict until the player moves the new aim. A deliberate
      // adjustment should show its line even during the free reading time.
      const from = curlGhostStart(s);
      const adjusted = hold.ghost.x !== from.x || hold.ghost.y !== from.y || hold.nudge !== 0;
      const read = !adjusted && s.thrown > 0 && s.tick - s.restTick < CURL9_READ_TICKS ? verdict(s) : null;
      if (read) return { ...base, look: null, ...read };
      if (s.rev >= 10) return { ...base, look: this.look, ...this.brief(s, hold, goal.kind === "hit", this.look!.hit >= 0) };
      const of = `Stone ${s.thrown + 1} of ${curlStonesFor(s.rev)}`;
      const touches = this.look!.hit >= 0;
      if (goal.kind === "hit") return { ...base, look: this.look, say: "Knock the lit red away", sub: `${of}. ${touches ? "Push up past the mark" : "Drag to aim at it"}`, tone: "gold" };
      return { ...base, look: this.look, say: goal.red < 0 ? "Stop it on the button" : "Stop inside the lit red", sub: touches ? "This way it hits a stone: aim round it" : `${of}. Drag to aim, push up to throw`, tone: touches ? "warn" : "gold" };
    }
    const mine = Math.max(0, s.thrown - (s.phase === CURL_TRAVEL ? 1 : 0));
    if (s.phase === CURL_SLIDE) return { ...base, look: null, frost: mine, say: "Get ready to sweep", sub: "Hold the ice to sweep the frost", tone: "gold" };
    // Running.
    const frosted = curlOnFrost(s, mine, s.y[s.active]!);
    if (!this.aids.ring) return { ...base, frost: mine, say: frosted ? "Frost: hold to sweep" : s.sweep > 0 ? "Sweeping" : "Read the ice", sub: "Frost slows it. Sweeping carries it on", tone: frosted ? "gold" : "plain" };
    if (!s.live[s.active]) return { ...base, frost: mine, say: "Out of play", sub: "", tone: "warn" };
    // Travel draws only the unswept stop and the first contact. One ordinary
    // tick consumes the first step of that exact forecast. Sweeps, impacts
    // and skipped ticks all require a fresh prediction.
    const coasting = previous && previous.active === s.active && !s.sweep &&
      s.hits === 0 && s.tick === previous.tick + 1 &&
      s.travelTicks === previous.travelTicks + 1;
    if (!this.look || (previous !== s && !coasting)) {
      this.looks++;
      this.look = curlRunOutlook(s);
    }
    this.lastTravel = s;
    const o = this.look;
    if (s.hits > 0 && s.tick - s.hitTick < 45) return { ...base, frost: mine, look: o, say: "Contact!", sub: "", tone: "gold" };
    const short = o.y - this.want.y;
    if (this.want.hit && o.hit >= 0) return { ...base, frost: mine, look: o, say: "On line: let it run", sub: "It will hit", tone: "good" };
    if (short > GOOD_CM) return { ...base, frost: mine, look: o, say: s.sweep > 0 ? "Sweep! Bring the ring in" : "Short: hold to sweep", sub: s.sweep > 0 ? "Let go when it reaches the gold" : "The ring shows where it stops", tone: "gold" };
    if (short >= -GOOD_CM) return { ...base, frost: mine, look: o, say: "Good: let it run", sub: "It stops on your mark", tone: "good" };
    return { ...base, frost: mine, look: o, say: "Long: leave it alone", sub: "Frost will slow it", tone: "warn" };
  }
}

/** How the stone that has just stopped did, in words. */
function verdict(s: CurlingState): Pick<CurlGuide, "say" | "sub" | "tone"> | null {
  const red = s.redPlan?.[(s.redNext ?? 0) - 1];
  if (red && red[1] === s.thrown) return { say: "Your turn", sub: "The red stone has stopped", tone: "plain" };
  const i = s.theirs + s.thrown - 1;
  if (!s.live[i]) return { say: "Out of play", sub: "", tone: "warn" };
  const d = curlDist(s.x[i]!, s.y[i]!) / CU;
  const far = `${Math.round(d)} cm from the middle`;
  if (d <= ON_BUTTON) return { say: "Lovely stone", sub: far, tone: "good" };
  return curlInHouse(s.x[i]!, s.y[i]!) ? { say: "In the house", sub: far, tone: "good" } : { say: "Short of the house", sub: far, tone: "warn" };
}
