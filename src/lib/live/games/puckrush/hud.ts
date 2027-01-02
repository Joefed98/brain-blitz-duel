/**
 * What Puck Rush live's screen says at a moment, from what the phone knows (field/phone.ts) and what the camera draws (view.ts):
 * everything but the table. What every live game says is the kit's (../kit/hud.ts). A check can drive it.
 */
import type { MatchLineState } from "../../match/line";
import { LiveHud, WORD_MS, type StageHud } from "../kit/hud";
import { GOAL_MS } from "./action";
import type { PuckRushLiveState } from "./game";
import { PUCK_RUSH_LIVE_TUNING } from "./tuning";
import type { PuckRushLiveView } from "./view";

export interface Hud extends StageHud {
  points: readonly [number, number];
  seconds: number;
  extra: number;
  flash: "me" | "them" | null;
}

export class PuckRushHud extends LiveHud<PuckRushLiveState> {
  private points: readonly [number, number] = [0, 0];
  private wonAt = { mine: true, at: -Infinity };
  private extraAt: number | null = null;
  private overAt: number | null = null;

  read(state: MatchLineState, v: PuckRushLiveView | null, now: number): Hud {
    const hud: Hud = { ...this.stage(state, v && v.count, now), points: v?.points ?? [0, 0], seconds: v?.seconds ?? PUCK_RUSH_LIVE_TUNING.seconds, extra: v?.extra ?? 0, flash: null };
    const over = this.phone.phase === "done";
    const here = v !== null && !over && hud.mode !== "lost" && hud.mode !== "elsewhere";
    if (here) this.extraAt = hud.extra > 0 ? (this.extraAt ?? now) : null;
    for (const seat of [0, 1] as const) {
      if (hud.points[seat] <= this.points[seat]) continue;
      this.wonAt = { mine: seat === 0, at: now };
      this.hush(now);
    }
    const scored = hud.points[0] + hud.points[1] > this.points[0] + this.points[1];
    if (scored) {
      const [a, b] = hud.points;
      if (!over && Math.max(a, b) === PUCK_RUSH_LIVE_TUNING.winGoals - 1)
        this.say(a === b ? { tone: "plain", text: "Next goal wins" } : a > b ? { tone: "you", text: "Match point" } : { tone: "them", text: "Match point", small: this.rival }, now + GOAL_MS, 2 * WORD_MS);
    }
    this.points = hud.points;
    // The goal that ended the match stays up; one before the time ran out doesn't.
    if (!over) this.overAt = null;
    else this.overAt ??= now;
    const fresh = now - this.wonAt.at < GOAL_MS;
    if (fresh || (this.overAt !== null && this.overAt - this.wonAt.at < GOAL_MS)) hud.flash = this.wonAt.mine ? "me" : "them";
    this.finish(hud, now);
    // A goal is said at once, whatever else there was to say; then that extra time has begun; then a puck kept too long, which is about to cost something.
    if (fresh && (hud.mode === "play" || hud.mode === "over")) hud.word = this.wonAt.mine ? { tone: "you", text: "Goal" } : { tone: "them", text: `${this.rival} scores` };
    else if (here && hud.mode === "play" && this.extraAt !== null && now - this.extraAt < 2 * WORD_MS) hud.word = { tone: "plain", text: "Next goal wins" };
    else if (here && hud.mode === "play" && v.hold !== null) hud.word = v.holding ? { tone: "plain", text: "Shoot", small: `or the puck goes to ${this.rival}` } : hud.quiet === null ? { tone: "plain", text: `${this.rival} must shoot`, small: "or the puck comes to you" } : hud.word;
    return hud;
  }
}
