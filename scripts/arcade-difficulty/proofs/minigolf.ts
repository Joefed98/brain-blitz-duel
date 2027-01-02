/**
 * golfRev 8 (Crazy Golf, 2 Jan 2027): golfRev 7's bank, pars and proved routes. A round is one hole from each of five lists, every hole has its
 * own route in par or better, and minigolf-v7-check proves that the slowest five together fit the clock; so courses that cover every hole prove
 * every deal.
 */
import { MG_LEVEL_NAMES, MINIGOLF_REV_BUILD } from "../../../src/lib/arcade/minigolf";
import { MINIGOLF_HOLES_BANK_V6 } from "../../../src/lib/duel/minigolfHolesBankV6.server";
import { MINIGOLF_PARS_V7 } from "../../../src/lib/duel/minigolfParsV7.server";
import type { MinigolfPuzzleData } from "../../../src/lib/duel/types";
import type { Level } from "../../../src/lib/levels/levels";
import { rawV7, witnessV7 } from "../../minigolf-v7-play";
import { dealtWith, type Proof } from "../proof";

const bank = MINIGOLF_HOLES_BANK_V6;
const routes = witnessV7();
const parOf = (hole: { id: number; pars: readonly number[] }, level: Level) => MINIGOLF_PARS_V7[`${hole.id}:${level}`] ?? hole.pars[MG_LEVEL_NAMES.indexOf(level)]!;
export const proof: Proof = {
  type: "minigolf",
  field: "golfRev",
  rev: MINIGOLF_REV_BUILD,
  before: 7,
  count: () => Math.max(...bank.map((slot) => slot.length)),
  win: (level, n) => {
    const course = bank.map((slot) => slot[n % slot.length]!);
    const puzzle = dealtWith("minigolf", level, { holes: course.map((h) => h.id), pars: course.map((h) => parOf(h, level)) });
    return { puzzle, raw: rawV7(puzzle as MinigolfPuzzleData, level, routes).raw };
  },
  holds: (level, puzzle) => bank.every((slot, i) => slot.some((h) => h.id === puzzle.holes[i] && parOf(h, level) === puzzle.pars[i])),
};
