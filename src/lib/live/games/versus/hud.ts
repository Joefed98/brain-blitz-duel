/** What a live match for two says at a moment (../kit/hud.ts), with the scores, the clock and the game's own words. Pure but for its memory of when things changed. */
import type { FieldPhone } from "../../field/phone";
import type { MatchLineState } from "../../match/line";
import { LiveHud, WORD_MS, type StageHud } from "../kit/hud";
import type { VersusView } from "./camera";
import type { VersusSpec } from "./spec";

const FLASH_MS = 700;

export interface VersusHudState extends StageHud {
  points: readonly [number, number];
  seconds: number;
  extra: number;
  flash: "me" | "them" | null;
}

export class VersusHud<S extends { tick: number }> extends LiveHud<S> {
  private was: S | null = null;
  private points: readonly [number, number] = [0, 0];
  private flash = { mine: true, at: -Infinity };
  private near: "me" | "them" | null = null;
  private wasExtra = false;

  constructor(phone: FieldPhone<S>, private readonly spec: VersusSpec<S>, rival: string) {
    super(phone, rival);
  }

  read(state: MatchLineState, v: VersusView<S> | null, now: number): VersusHudState {
    const { spec, rival } = this;
    const base = this.stage(state, v && v.count, now);
    const hud: VersusHudState = { ...base, points: v?.points ?? [0, 0], seconds: v?.seconds ?? spec.seconds, extra: v?.extra ?? 0, flash: null };
    if (v && hud.mode === "play") {
      if (this.was && v.sure.tick > this.was.tick) {
        const word = spec.moments(this.was, v.sure, rival).flatMap((m) => (m.word ? [m.word] : [])).at(-1);
        // A phone that is back first says so: what it missed is on the table.
        if (word) this.news(word, now);
      }
      const near = spec.nearly(v.points);
      if (near && near !== this.near) this.news(near === "me" ? { tone: "you", text: "One more wins it" } : { tone: "them", text: "One more wins it", small: rival }, now, 1.4 * WORD_MS);
      this.near = near;
      if (hud.extra > 0 && !this.wasExtra) this.say({ tone: "plain", text: spec.extra }, now, 2 * WORD_MS);
      this.wasExtra = hud.extra > 0;
    }
    if (v) this.was = v.sure;
    for (const seat of [0, 1] as const) if (hud.points[seat] > this.points[seat]) this.flash = { mine: seat === 0, at: now };
    this.points = hud.points;
    if (now - this.flash.at < FLASH_MS) hud.flash = this.flash.mine ? "me" : "them";
    this.finish(hud, now);
    return hud;
  }
}
