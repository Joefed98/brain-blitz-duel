/** Turns a player's inputs into the phone's own log on the dealt puzzle's world (its stamp and level), and the default player. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { PuzzleType } from "../../src/lib/duel/types";
import { LIVE_BANDS } from "../../src/lib/arcade/liveBands";
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { followSourceFor } from "../../src/lib/replay/steppers";
import { honestRun } from "../honest-logs";
import type { SkillBot } from "../arcade-skill-bands/bot";
import { personFor, type Play, type Player } from "./lib";

/** The stamp a dealt puzzle carries (null: none). */
export function stampOf(puzzle: any): number | null {
  const field = (LIVE_BANDS as any)[puzzle.type]?.field;
  return field && typeof puzzle[field] === "number" ? puzzle[field] : null;
}
export const gameOf = (puzzle: any): any => followSourceFor(puzzle)!.game;

/** The inputs played through the phone's own loop, encoded as the stage encodes them, with the state the run ends in. */
export function logOf(puzzle: any, out: { events?: readonly ArcadeInputEvent[]; taps?: readonly number[] }): { raw: string; state: any } {
  const { taps } = followSourceFor(puzzle)!;
  const byTick = new Map((out.events ?? []).map((e) => [e.t, e]));
  const tapSet = new Set(out.taps ?? []);
  let last: any = null;
  const run = honestRun({ ...puzzle }, (t, state) => ((last = state), taps ? tapSet.has(t) : (byTick.get(t) ?? null)), []).at(-1)!;
  // honestRun hands back the log, not the end state: one more step from the last one seen is the end.
  const game = gameOf(puzzle);
  const state = last ? game.step(last, taps ? tapSet.has(last.tick + 1) : (byTick.get(last.tick + 1) ?? null)) : game.init(puzzle.seed);
  return { raw: run.answer, state };
}

export function play(puzzle: any, out: { events?: readonly ArcadeInputEvent[]; taps?: readonly number[] }, spare?: (state: any) => number | null): Play {
  const { raw, state } = logOf(puzzle, out);
  return { raw, ...(spare ? { spare: spare(state) } : {}) };
}

export function bandPlayer(type: PuzzleType, bot: SkillBot, spare?: (state: any, game: any) => number | null): Player {
  return (puzzle, strength) => {
    const seed = Number(puzzle.seed ?? 0);
    const game = gameOf(puzzle);
    const out = bot({ game, seed, rev: stampOf(puzzle), human: personFor(type, seed, strength), fixes: true });
    return play(puzzle, out, spare && ((s) => spare(s, game)));
  };
}
