/**
 * What every live game for two says at a moment, whatever the game (docs/live/server-plan.md section 22): waiting, the count, a
 * rival gone quiet and back, this phone's own line, and the words over the table. A game's own hud extends `LiveHud`: it calls
 * `stage` first, `say`s what its rules are worth saying, and ends with `finish`. Pure but for its memory of when things changed.
 */
import type { FieldPhone } from "../../field/phone";
import { FIELD_AWAY_MS, FIELD_WAIT_MS } from "../../field/protocol";
import type { MatchLineState } from "../../match/line";

/** A rival's silence is shown after this long: shorter ones are only a slow moment. */
export const QUIET_AFTER_MS = 2_000;
/** The other player's wait is counted out loud after this long. */
export const WAIT_SAYS_MS = 3_000;
export const WORD_MS = 1_800;
/** A phone that is back hears of what it missed within this long. */
const CATCH_UP_MS = 600;

export type HudWord = { tone: "you" | "them" | "plain"; text: string; small?: string; icon?: "offline" };
export interface StageHud {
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
  /** Seconds a silent rival has left. */
  quiet: number | null;
  word: HudWord | null;
}

export class LiveHud<S extends { tick: number }> {
  private waitingSince: number | null = null;
  private heard = { tick: -1, at: 0 };
  private wasQuiet = false;
  private wasLost = false;
  private backAt = -Infinity;
  private said: { word: HudWord; from: number; until: number } | null = null;

  constructor(protected readonly phone: FieldPhone<S>, protected readonly rival: string) {}

  protected say(word: HudWord, from: number, ms = WORD_MS): void {
    this.said = { word, from, until: from + ms };
  }
  /** Takes the last word down, but not "You’re back" when what takes it down happened while this phone was away: it is heard of as the line returns. */
  protected hush(now: number): void {
    if (!this.catchingUp(now)) this.said = null;
  }
  /** What is heard of now happened while this phone was away. */
  protected catchingUp(now: number): boolean {
    return now - this.backAt < CATCH_UP_MS;
  }
  /** Says something that has happened, but not over "You’re back". */
  protected news(word: HudWord, now: number, ms = WORD_MS): void {
    if (now - this.backAt >= CATCH_UP_MS) this.say(word, now, ms);
  }

  /**
   * `count`: seconds until the match starts or resumes (0 once it runs); null before there is a match to draw. `unseen`: both are
   * playing at once and neither may see the other's yet, so no news of theirs is no silence. Only the server saying they are away is.
   */
  protected stage(state: MatchLineState, count: number | null, now: number, unseen = false): StageHud {
    const { phone, rival } = this;
    this.waitingSince = phone.phase === "waiting" ? (this.waitingSince ?? now) : null;
    const began = phone.settled !== null;
    const hud: StageHud = { mode: "play", seated: phone.seat >= 0 && state !== "connecting" && state !== "lost", waitLeft: null, missed: phone.phase === "done" && phone.settled === null, lostLeft: 0, count: 0, quiet: null, word: null };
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
    } else if (count !== null && count > 0) {
      hud.mode = phone.settled!.tick === 0 ? "count" : "resume";
      hud.count = count;
    }

    if (count !== null && !over && !lost && state !== "elsewhere") {
      // The other player's news: each frame says the tick theirs is known to, or that they are out.
      const tick = phone.known[1 - phone.seat] ?? -1;
      if (tick > this.heard.tick || hud.mode !== "play" || this.wasLost || (unseen && tick >= 0)) this.heard = { tick, at: now };
      const quietFor = now - this.heard.at;
      if (quietFor >= QUIET_AFTER_MS) hud.quiet = Math.max(0, Math.ceil((FIELD_AWAY_MS - quietFor) / 1000));
      if (this.wasQuiet && hud.quiet === null) this.say({ tone: "them", text: `${rival}’s back` }, now);
      this.wasQuiet = hud.quiet !== null;
      if (this.wasLost) {
        this.backAt = now;
        this.say({ tone: "you", text: "You’re back" }, now);
      }
      this.wasLost = false;
    } else if (lost) this.wasLost = began;
    return hud;
  }

  /** Puts up the word of the moment: a quiet rival before anything else. */
  protected finish(hud: StageHud, now: number): void {
    if (hud.mode !== "play") return;
    if (hud.quiet !== null) hud.word = { tone: "plain", text: `${this.rival}’s gone quiet`, small: "Play on", icon: "offline" };
    else if (this.said && now >= this.said.from && now < this.said.until) hud.word = this.said.word;
  }
}
