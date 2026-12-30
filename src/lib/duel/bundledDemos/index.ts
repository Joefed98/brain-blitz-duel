/**
 * Intro demos bundled with the app (the Pattern overhaul, 15 Nov 2026). Each file is one `intro_demos` row, recorded by
 * real play of the game's fixed intro example in dev practice and captured as the Save button sends it (the public half
 * of the example, the touch log with its presentation and layout). getIntroDemoFn plays one when the live row is missing
 * or refused for an older stamp or presentation; a live row recorded on today's stamp still wins, so a re-record through
 * the Save button replaces a bundled demo without a code change. Stored rows are never touched.
 *
 * The Pattern games' files are recorded on the agreed gameplay's stamps (22 Dec 2026, patternDec22.ts). patternDec14/
 * keeps the four recorded on the redesign's stamps (14 Dec 2026), for historical comparison only.
 */
import type { IntroDemoRow } from "../introDemo.functions";

import { LOGIC_1_BUNDLED_DEMOS } from "./logic1";

import { isStagedDemo, stagedMs } from "@/lib/demo/staged";
import { INTRO_EXAMPLE_ID } from "../puzzleDemo";
import hoverPitch from "./staged/hover.json";
import coral from "./bubble-v15.json";
import rainbow from "./inkbridge-v18.json";
import blockparty from "./blockparty.json";
import flow from "./flow.json";
import gravity from "./gravity.json";
import iceslide from "./iceslide.json";
import laser from "./laser.json";
import pipes from "./pipes.json";
import unblock from "./unblock.json";

/** Convert an authored public example and its real input log to the same
 * shape as a staged row. The source keeps its recording digest and stamp. */
function stagedRow(f: { game: string; puzzle: unknown; log: unknown }): IntroDemoRow {
  const puzzle = f.puzzle as IntroDemoRow["puzzle"];
  const log = f.log as IntroDemoRow["input_log"];
  if (!isStagedDemo(log)) throw new TypeError(`Invalid bundled demo for ${f.game}`);
  return {
    game_type: f.game, seed: "seed" in puzzle ? Number(puzzle.seed) : 0, puzzle,
    input_log: log, example_id: INTRO_EXAMPLE_ID, start_tick: 0, length_ticks: stagedMs(log),
  };
}

/** The Pattern overhaul's bundled demos. */
export const PATTERN_BUNDLED_INTRO_DEMOS: Readonly<Record<string, IntroDemoRow>> = {
  blockparty: blockparty as unknown as IntroDemoRow,
  flow: flow as unknown as IntroDemoRow,
  gravity: gravity as unknown as IntroDemoRow,
  iceslide: iceslide as unknown as IntroDemoRow,
  laser: laser as unknown as IntroDemoRow,
  pipes: pipes as unknown as IntroDemoRow,
  unblock: unblock as unknown as IntroDemoRow,
};

/**
 * Every category's bundled demos, the one registry getIntroDemoFn reads (puzzle train combine, 16 Nov 2026): the Pattern
 * overhaul's above and the Logic overhaul's six (bundledDemos/logic1.ts).
 */
export const BUNDLED_INTRO_DEMOS: Readonly<Record<string, IntroDemoRow>> = {
  ...PATTERN_BUNDLED_INTRO_DEMOS,
  ...LOGIC_1_BUNDLED_DEMOS,
  // Normal example runs. As with every bundle, an eligible live row still wins.
  hover: stagedRow(hoverPitch),
  bubble: coral as IntroDemoRow,
  inkbridge: rainbow as IntroDemoRow,
};

/** The bundled demo for `type`, or null. */
export function bundledIntroDemo(type: string): IntroDemoRow | null {
  return Object.hasOwn(BUNDLED_INTRO_DEMOS, type) ? BUNDLED_INTRO_DEMOS[type]! : null;
}
