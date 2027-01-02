/**
 * golfRev 8 (Crazy Golf, 2 Jan 2027): golfRev 7's bank, pars and proved routes. A round is one hole from each of five lists, every hole has its
 * own route in par or better, and minigolf-v7-check proves that the slowest five together fit the clock; so courses that cover every hole prove
 * every deal.
 */
import { MG_AIM, MG_LEVEL_NAMES, MG_PAUSE, MG_ROLL, MINIGOLF_REV_BUILD, type MinigolfState } from "../../../src/lib/arcade/minigolf";
import { MG_PRESENT, mg5Aim, mg5Reset } from "../../../src/lib/arcade/minigolfV5.renderer";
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
  // A finger down while the ball rolls: no pull is drawn until the ball lies still, then the one the finger holds at that moment, in that frame's view.
  also: (ok) => {
    const at = (phase: number, over = 0) => ({ phase, over, hole: 0 }) as unknown as MinigolfState;
    mg5Reset();
    let turn = 1;
    MG_PRESENT.pull = () => ({ dx: 0, dy: -turn, power: 0.5, chip: false });
    ok([MG_ROLL, MG_PAUSE].every((p) => mg5Aim(at(p), 0) === null) && mg5Aim(at(MG_AIM, 1), 0) === null, "no pull is drawn while the ball rolls, between holes or once it is over");
    ok(mg5Aim(at(MG_AIM), 0)?.dy === -1, "the pull a finger already holds is drawn as the ball lies still");
    turn = -1;
    ok(mg5Aim(at(MG_AIM), 0)?.dy === 1, "the pull turns with the view, as the lift will");
    mg5Reset();
    ok(mg5Aim(at(MG_AIM), 0) === null, "nothing is drawn with no finger down");
  },
};
