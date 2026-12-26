/**
 * Home Run's flawless batter for homerunRev 9 (23 Dec 2026, the swipe is the swing): the same plan as homerun-v8-oracle.ts
 * (every ball left alone, every strike met on its arrival tick, at a person's limits), played as swipes: the start on the
 * swing's tick, its direction and speed read HR9_TRIAL.readTicks later. "contact" swings are smooth swipes and "power"
 * swings full ones, each comfortably past its limit speed, so both ends of the strength are proved on their own.
 */
import { recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { homerunCheckpoint, homerunGameFor, HOMERUN_INPUT_RANGES_V9, HOMERUN_REV_9, type HomerunState } from "../src/lib/arcade/homerun";
import { HR5_INPUT_SWING, HR9_INPUT_START, HR9_INPUT_SWING, HR9_TRIAL, type HrLevel } from "../src/lib/arcade/homerunInnings";
import { encodeHomerunRun, replayHomerunRun } from "../src/lib/duel/homerun";
import { oracleRunV8, type HrStyle } from "./homerun-v8-oracle";

/** The swipe speeds played (px a second): a relaxed swipe, and a brisk flick a fifth past "full". */
export const HR9_PROOF_SPEED: Readonly<Record<HrStyle, number>> = { contact: 550, power: 2400 };

/** Swipes as inputs: each { t, aim, speed } a start and its reading. */
export function swipeEvents(swings: readonly { t: number; aim: number; speed: number }[]): ArcadeInputEvent[] {
  const events: ArcadeInputEvent[] = [];
  for (const { t, aim, speed } of swings) {
    recordInput(events, { t, k: HR9_INPUT_START, a: aim, b: 0, c: 0, d: 0 }, HOMERUN_INPUT_RANGES_V9);
    recordInput(events, { t: t + HR9_TRIAL.readTicks, k: HR9_INPUT_SWING, a: aim, b: speed, c: 0, d: 0 }, HOMERUN_INPUT_RANGES_V9);
  }
  return events;
}

/** A whole log played on rev 9 to its end. */
export function playLogV9(seed: number, events: readonly ArcadeInputEvent[], level: HrLevel, each?: (s: HomerunState) => void): HomerunState {
  const game = homerunGameFor(HOMERUN_REV_9, level);
  const at = new Map(events.map((e) => [e.t, e]));
  let s = game.init(seed);
  while (!game.isOver(s)) {
    s = game.step(s, at.get(s.tick + 1) ?? null);
    each?.(s);
  }
  return s;
}

export function oracleRunV9(seed: number, level: HrLevel, style: HrStyle = "power"): { events: ArcadeInputEvent[]; state: HomerunState } {
  const swings = oracleRunV8(seed, level, style).events.filter((e) => e.k === HR5_INPUT_SWING).map((e) => ({ t: e.t, aim: e.a, speed: HR9_PROOF_SPEED[style] }));
  const events = swipeEvents(swings);
  return { events, state: playLogV9(seed, events, level) };
}

/** A log as the phone sends it, its checkpoints claimed. */
export function rawV9(seed: number, events: ArcadeInputEvent[], level: HrLevel): string {
  const checkpoints: ReturnType<typeof homerunCheckpoint>[] = [];
  const s = playLogV9(seed, events, level, (x) => void (x.tick % 60 === 0 && checkpoints.push(homerunCheckpoint(x))));
  return encodeHomerunRun({ seed, claimedScore: homerunGameFor(HOMERUN_REV_9, level).score(s), events, endTick: s.tick, checkpoints });
}

/** A log's stored score at a level through the server's replay; -1 if flagged. */
export function storedScoreV9(seed: number, events: ArcadeInputEvent[], level: HrLevel): number {
  const res = replayHomerunRun(seed, rawV9(seed, events, level), HOMERUN_REV_9, level);
  return res.flagged ? -1 : res.score;
}
