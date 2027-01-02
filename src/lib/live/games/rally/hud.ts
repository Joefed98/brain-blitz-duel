/**
 * What Rally live's screen says at a moment, from what the phone knows (field/phone.ts) and what the camera draws (view.ts):
 * everything but the court. What every live game says is the kit's (../kit/hud.ts). A check can drive it.
 */
import type { MatchLineState } from "../../match/line";
import { LiveHud, WORD_MS, type StageHud } from "../kit/hud";
import { POINT_MS } from "./action";
import type { RallyLiveState } from "./game";
import { RALLY_LIVE_TUNING } from "./tuning";
import type { RallyLiveView } from "./view";

export interface Hud extends StageHud {
  points: readonly [number, number];
  seconds: number;
  extra: number;
  flash: "me" | "them" | null;
}

export class RallyLiveHud extends LiveHud<RallyLiveState> {
  private points: readonly [number, number] = [0, 0];
  private wonAt = { mine: true, at: -Infinity };
  private wasExtra = false;
  private overAt: number | null = null;

  read(state: MatchLineState, v: RallyLiveView | null, now: number): Hud {
    const hud: Hud = { ...this.stage(state, v && v.count, now), points: v?.points ?? [0, 0], seconds: v?.seconds ?? RALLY_LIVE_TUNING.seconds, extra: v?.extra ?? 0, flash: null };
    const over = this.phone.phase === "done";
    if (v && !over && hud.mode !== "lost" && hud.mode !== "elsewhere") {
      if (hud.extra > 0 && !this.wasExtra) this.say({ tone: "plain", text: "Next point wins" }, now, 2 * WORD_MS);
      this.wasExtra = hud.extra > 0;
    }
    for (const seat of [0, 1] as const) {
      if (hud.points[seat] <= this.points[seat]) continue;
      this.wonAt = { mine: seat === 0, at: now };
      const [a, b] = hud.points;
      if (over || Math.max(a, b) !== RALLY_LIVE_TUNING.winPoints - 1) this.hush(now);
      else if (a === b) this.say({ tone: "plain", text: "Next point wins" }, now + POINT_MS, 2 * WORD_MS);
      else this.say(a > b ? { tone: "you", text: "Match point" } : { tone: "them", text: "Match point", small: this.rival }, now + POINT_MS, 2 * WORD_MS);
    }
    this.points = hud.points;
    // The point that ended the match stays up; one before the time ran out doesn't.
    if (!over) this.overAt = null;
    else this.overAt ??= now;
    if (now - this.wonAt.at < POINT_MS || (this.overAt !== null && this.overAt - this.wonAt.at < POINT_MS)) hud.flash = this.wonAt.mine ? "me" : "them";
    this.finish(hud, now);
    return hud;
  }
}
