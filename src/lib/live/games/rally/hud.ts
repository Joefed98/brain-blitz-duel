/**
 * What Rally live's screen says at a moment, from what the phone knows (field/phone.ts) and what the camera draws (view.ts):
 * everything but the court. Pure but for its own memory of when things changed, so a check can drive it.
 */
import type { MatchLineState } from "../../match/line";
import type { FieldPhone } from "../../field/phone";
import { FIELD_AWAY_MS, FIELD_WAIT_MS } from "../../field/protocol";
import { POINT_MS } from "./action";
import type { RallyLiveState } from "./game";
import { RALLY_LIVE_TUNING } from "./tuning";
import type { RallyLiveView } from "./view";

/** A rival's silence is shown after this long: shorter ones are only a slow moment. */
export const QUIET_AFTER_MS = 2_000;
/** The other player's wait is counted out loud after this long. */
export const WAIT_SAYS_MS = 3_000;
const WORD_MS = 1_800;
/** A phone that is back hears of what it missed within this long. */
const CATCH_UP_MS = 600;

export type HudWord = { tone: "you" | "them" | "plain"; text: string; small?: string; icon?: "offline" };
export interface Hud {
  /** Waiting for the other player; counting down to the start, or back in; playing; over; or this phone isn't in it. */
  mode: "wait" | "count" | "resume" | "play" | "over" | "lost" | "elsewhere";
  /** This phone's own seat is taken: "You're in". */
  seated: boolean;
  /** Seconds the other player has to connect, once it is worth saying. */
  waitLeft: number | null;
  /** They never came: the match is off. */
  missed: boolean;
  /** Seconds this phone has to come back. */
  lostLeft: number;
  /** 3, 2, 1. */
  count: number;
  points: readonly [number, number];
  seconds: number;
  extra: number;
  /** Seconds a silent rival has left. */
  quiet: number | null;
  flash: "me" | "them" | null;
  word: HudWord | null;
}

export class RallyLiveHud {
  private waitingSince: number | null = null;
  private heard = { tick: -1, at: 0 };
  private wasQuiet = false;
  private wasLost = false;
  private backAt = -Infinity;
  private said: { word: HudWord; from: number; until: number } | null = null;
  private points: readonly [number, number] = [0, 0];
  private wonAt = { mine: true, at: -Infinity };
  private wasExtra = false;
  private overAt: number | null = null;

  constructor(private readonly phone: FieldPhone<RallyLiveState>, private readonly rival: string) {}

  read(state: MatchLineState, v: RallyLiveView | null, now: number): Hud {
    const { phone, rival } = this;
    const say = (word: HudWord, from = now, ms = WORD_MS) => void (this.said = { word, from, until: from + ms });
    this.waitingSince = phone.phase === "waiting" ? (this.waitingSince ?? now) : null;
    const began = phone.settled !== null;
    const hud: Hud = { mode: "play", seated: phone.seat >= 0 && state !== "connecting" && state !== "lost", waitLeft: null, missed: phone.phase === "done" && phone.settled === null, lostLeft: 0, count: 0, points: v?.points ?? [0, 0], seconds: v?.seconds ?? RALLY_LIVE_TUNING.seconds, extra: v?.extra ?? 0, quiet: null, flash: null, word: null };
    const over = phone.phase === "done";
    // Before the match has begun a lost line is only this phone still connecting.
    const lost = began && (state === "lost" || state === "hidden");
    if (state === "elsewhere") hud.mode = "elsewhere";
    else if (over) hud.mode = began ? "over" : "wait";
    else if (lost) {
      hud.mode = "lost";
      hud.lostLeft = Math.max(0, Math.ceil((FIELD_AWAY_MS - (now - phone.heardAt)) / 1000));
    } else if (!began) {
      hud.mode = "wait";
      const waited = this.waitingSince === null ? 0 : now - this.waitingSince;
      if (waited >= WAIT_SAYS_MS) hud.waitLeft = Math.max(0, Math.ceil((FIELD_WAIT_MS - waited) / 1000));
    } else if (v && v.count > 0) {
      hud.mode = phone.settled!.tick === 0 ? "count" : "resume";
      hud.count = v.count;
    }

    if (v && !over && !lost && state !== "elsewhere") {
      // The other player's news: each frame says the tick theirs is known to, or that they are out.
      const tick = phone.known[1 - phone.seat] ?? -1;
      if (tick > this.heard.tick || hud.mode !== "play" || this.wasLost) this.heard = { tick, at: now };
      const quietFor = now - this.heard.at;
      if (quietFor >= QUIET_AFTER_MS) hud.quiet = Math.max(0, Math.ceil((FIELD_AWAY_MS - quietFor) / 1000));
      if (this.wasQuiet && hud.quiet === null) say({ tone: "them", text: `${rival}’s back` });
      this.wasQuiet = hud.quiet !== null;
      if (this.wasLost) {
        this.backAt = now;
        say({ tone: "you", text: "You’re back" });
      }
      this.wasLost = false;
      if (hud.extra > 0 && !this.wasExtra) say({ tone: "plain", text: "Next point wins" }, now, 2 * WORD_MS);
      this.wasExtra = hud.extra > 0;
    } else if (lost) this.wasLost = began;

    for (const seat of [0, 1] as const) {
      if (hud.points[seat] <= this.points[seat]) continue;
      this.wonAt = { mine: seat === 0, at: now };
      const [a, b] = hud.points;
      const match = RALLY_LIVE_TUNING.winPoints - 1;
      // A point takes the last word down, but not "You’re back" when it was played while this phone was away: it is heard of as the line returns.
      if (over || Math.max(a, b) !== match) this.said = now - this.backAt < CATCH_UP_MS ? this.said : null;
      else if (a === b) say({ tone: "plain", text: "Next point wins" }, now + POINT_MS, 2 * WORD_MS);
      else say(a > b ? { tone: "you", text: "Match point" } : { tone: "them", text: "Match point", small: rival }, now + POINT_MS, 2 * WORD_MS);
    }
    this.points = hud.points;
    // The point that ended the match stays up; one before the time ran out doesn't.
    if (!over) this.overAt = null;
    else this.overAt ??= now;
    if (now - this.wonAt.at < POINT_MS || (this.overAt !== null && this.overAt - this.wonAt.at < POINT_MS)) hud.flash = this.wonAt.mine ? "me" : "them";
    if (hud.mode === "play") {
      if (hud.quiet !== null) hud.word = { tone: "plain", text: `${rival}’s gone quiet`, small: "Play on", icon: "offline" };
      else if (this.said && now >= this.said.from && now < this.said.until) hud.word = this.said.word;
    }
    return hud;
  }
}
