/**
 * The help and score texts of the Logic gameplay build (22 Dec 2026), from the numbers the server grades with. They replace
 * the older texts in instructions.ts and introScore.ts while the new stamps are dealt (live.ts). Shared and pure.
 */
import type { PuzzleInstructionLine, PuzzleInstructions } from "../instructions";
import { puzzleScoreList } from "../scoreList";
import type { PuzzleType } from "../types";
import { logicDec22Live, type LogicDec22Level } from "./live";
import { TENTS_CAMP_LEVELS, TENTS_CAMP_SCORE } from "./tentsRules";

export interface LogicDec22Text extends PuzzleInstructions {
  /** The round intro's SCORE line. */
  intro: string;
}

const help = (action: string, detail: string): PuzzleInstructionLine => ({ action, detail, helpOnly: true });

/** "Speed" with each level's own full-speed time. */
function speedOf(max: number, levels: Readonly<Record<LogicDec22Level, { fullByS: number }>>, what = "finish") {
  const { easy, normal, hard, expert } = levels;
  const own = [["Easy", easy], ["Hard", hard], ["Expert", expert]] as const;
  const differ = own.filter(([, l]) => l.fullByS !== normal.fullByS).map(([name, l]) => `${name} ${l.fullByS} s`);
  return { max, fullByS: normal.fullByS, what, note: differ.length ? differ.join(", ") : undefined };
}

const TEXTS: Partial<Record<PuzzleType, () => LogicDec22Text>> = {
  tents: () => {
    const s = TENTS_CAMP_SCORE;
    const l = TENTS_CAMP_LEVELS;
    return {
      goal: "Pitch one tent beside every tree, each with a way to a gate.",
      how: [
        { action: "Tap a cell", detail: "for a tent; again for grass." },
        { action: "Signposts", detail: "give each row’s and column’s tents. Tents never touch, even diagonally." },
        { action: "Every tent needs a way out:", detail: "open squares, side by side, all the way to a gate. Trees and tents block it." },
        help("A lit lantern", "means the tent has a way to a gate; a dark one is shut in. It doesn’t mean the tent is right."),
        help("Grass", "is your note. You can walk over it."),
        help("A tent with no tree beside it", "shows a red ring; every tent needs its own tree next to it (not diagonally)."),
        help("Tap a third time", "to clear the cell."),
        help("A signpost turns gold", "when its row or column has all its tents. A ? hides the count."),
        help("Levels:", `Easy is 8 × ${l.easy.height} with every count shown; Hard 8 × ${l.hard.height} with two gates (either will do) and half the counts hidden; Expert 8 × ${l.expert.height} with hedges between squares: they block the way, but a tent can stand beside them.`),
      ],
      score: puzzleScoreList({
        finish: "pitch every tent correctly, each with a way to a gate",
        speed: speedOf(s.speed, l),
        bonuses: [{ label: "Clean camp", how: `no wrong tent pitched, ${s.perWrong} less for each square (free if your next tap turns it to grass)`, max: s.clean }],
        unfinished: "the share of tents right, more for pitching them early",
        penalties: [`When not finished, each wrong tent left standing costs ${s.wrongOff}`],
        total: 200,
      }),
      intro: "Pitch every tent; bonuses for speed and no wrong tents. Up to 200.",
    };
  },
};

/** Puts the new texts in place of the older ones while the new stamps are dealt. */
export function withLogicDec22Help<T extends Record<string, PuzzleInstructions>>(templates: T): T {
  if (!logicDec22Live()) return templates;
  for (const [type, text] of Object.entries(TEXTS)) {
    const { goal, how, score } = text!();
    (templates as Record<string, PuzzleInstructions>)[type] = { goal, how, score };
  }
  return templates;
}

export function withLogicDec22Intro<T extends Record<string, string>>(templates: T): T {
  if (!logicDec22Live()) return templates;
  for (const [type, text] of Object.entries(TEXTS)) (templates as Record<string, string>)[type] = text!().intro;
  return templates;
}
