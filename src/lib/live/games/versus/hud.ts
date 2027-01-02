/**
 * What a live match for two says at a moment: everything but the board, the same for every game and the same words as live
 * Rally's (../rally/hud.ts). Pure but for its own memory of when things changed, so a check can drive it.
 */
import type { MatchLineState } from "../../match/line";
import type { FieldPhone } from "../../field/phone";
import { FIELD_AWAY_MS, FIELD_WAIT_MS } from "../../field/protocol";
import { QUIET_AFTER_MS, WAIT_SAYS_MS } from "../rally/hud";
import type { VersusView } from "./camera";
import type { VersusSpec, VersusWord } from "./spec";

const WORD_MS = 1_800;
const FLASH_MS = 700;
/** A phone that is back hears of what it missed within this long. */
const CATCH_UP_MS = 600;

export interface VersusHudState {
  mode: "wait" | "count" | "resume" | "play" | "over" | "lost" | "elsewhere";
  seated: boolean;
  /** Seconds the other player has to connect, once it is worth saying; and whether they never came. */
  waitLeft: number | null;
  missed: boolean;
  /** Seconds this phone has to come back. */
  lostLeft: number;
  count: number;
  points: readonly [number, number];
  seconds: number;
  extra: number;
  /** Seconds a silent rival has left. */
  quiet: number | null;
  flash: "me" | "them" | null;
  word: VersusWord | null;
}

export class VersusHud<S extends { tick: number }> {
  private waitingSince: number | null = null;
  private heard = { tick: -1, at: 0 };
  private wasQuiet = false;
  private wasLost = false;
  private backAt = -Infinity;
  private said: { word: VersusWord; until: number } | null = null;
  private was: S | null = null;
  private points: readonly [number, number] = [0, 0];
  private flash = { mine: true, at: -Infinity };
  private near: "me" | "them" | null = null;
  private wasExtra = false;

  constructor(private readonly phone: FieldPhone<S>, private readonly spec: VersusSpec<S>, private readonly rival: string) {}

  read(state: MatchLineState, v: VersusView<S> | null, now: number): VersusHudState {
    const { phone, spec, rival } = this;
    const say = (word: VersusWord, ms = WORD_MS) => void (this.said = { word, until: now + ms });
    this.waitingSince = phone.phase === "waiting" ? (this.waitingSince ?? now) : null;
    const began = phone.settled !== null;
    const over = phone.phase === "done";
    const hud: VersusHudState = {
      mode: "play", seated: phone.seat >= 0 && state !== "connecting" && state !== "lost", waitLeft: null, missed: over && !began, lostLeft: 0, count: 0,
      points: v?.points ?? [0, 0], seconds: v?.seconds ?? spec.seconds, extra: v?.extra ?? 0, quiet: null, flash: null, word: null,
    };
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
      const settled = now - this.backAt > CATCH_UP_MS;
      if (this.was && v.settled.tick > this.was.tick && settled) {
        const words = spec.moments(this.was, v.settled, rival).flatMap((m) => (m.word ? [m.word] : []));
        if (words.length) say(words[words.length - 1]!);
      }
      const near = spec.nearly(v.points);
      if (near && near !== this.near && settled) say(near === "me" ? { tone: "you", text: "One more wins it" } : { tone: "them", text: "One more wins it", small: rival }, 1.4 * WORD_MS);
      this.near = near;
      if (hud.extra > 0 && !this.wasExtra) say({ tone: "plain", text: spec.extra }, 2 * WORD_MS);
      this.wasExtra = hud.extra > 0;
    } else if (lost) this.wasLost = began;
    if (v) this.was = v.settled;

    for (const seat of [0, 1] as const) if (hud.points[seat] > this.points[seat]) this.flash = { mine: seat === 0, at: now };
    this.points = hud.points;
    if (now - this.flash.at < FLASH_MS) hud.flash = this.flash.mine ? "me" : "them";
    if (hud.mode === "play") {
      if (hud.quiet !== null) hud.word = { tone: "plain", text: `${rival}’s gone quiet`, small: "Play on", icon: "offline" };
      else if (this.said && now < this.said.until) hud.word = this.said.word;
    }
    return hud;
  }
}
