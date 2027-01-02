/**
 * The help and score texts of the Logic gameplay build (22 Dec 2026), from the numbers the server grades with. They replace
 * the older texts in instructions.ts and introScore.ts while the new stamps are dealt (live.ts). Shared and pure.
 */
import { stdHelp } from "../../arcade/arcadeStandard";
import { TICKS_PER_SECOND } from "../../arcade/engine";
import {
  minesGeoFor,
  MINES_EARLY_MAX,
  MINES_BLAST_COST,
  MINES_BLAST_OF,
  MINES_HIT_COST,
  MINES_LOCK_SECONDS,
  MINES_REV_EASY_ACC,
  MINES_REV_EXPERT_ACC,
  MINES_REV_HARD_ACC,
  MINES_REV_NORMAL_ACC,
  MINES_SHARE_MAX,
  MINES_STD_SPEC_ACC,
  MINES_STD_SPEC_BLAST,
  type MinesGeo,
} from "../../arcade/minesweeper";
import type { PuzzleInstructionLine, PuzzleInstructions } from "../instructions";
import { puzzleScoreList } from "../scoreList";
import type { PuzzleType } from "../types";
import { levelPaceLive } from "../levelPace";
import { logicDec22Live, type LogicDec22Level } from "./live";
import { LAMP_LEVELS, LAMP_PACE_LEVELS, LAMP_SCORE } from "./lampRules";
import { REEF_LEVELS, REEF_PACE_LEVELS, REEF_SCORE } from "./bridgesRules";
import { BOX_LEVELS, BOX_PACE_LEVELS, BOX_SCORE } from "./boxRules";
import { MOSAIC_LEVELS, MOSAIC_PACE_LEVELS, MOSAIC_SCORE } from "./mosaicRules";
import { SAFE_SLIPS_SCORE, SAFE_SLIP_LEVELS } from "./safeRules";
import { SHIKAKU_LEVELS, SHIKAKU_PACE_LEVELS, SHIKAKU_SCORE } from "./shikakuRules";
import { TRAIL_LEVELS, TRAIL_SCORE } from "./trailRules";
import { prePuzzlesBPinned } from "../puzzlesB";
import { trailTurnsText } from "../puzzlesB/trail";
import { TENTS_CAMP_LEVELS, TENTS_PACE_LEVELS, TENTS_CAMP_SCORE } from "./tentsRules";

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
    const l = levelPaceLive() ? TENTS_PACE_LEVELS : TENTS_CAMP_LEVELS;
    return {
      goal: "Pitch a tent by every tree, each with a way to a gate.",
      how: [
        { action: "Tap a square", detail: "for a tent, again for grass." },
        { action: "The signs", detail: "give each row’s and column’s tents. Tents never touch, even diagonally." },
        { action: "Every tent needs a way out:", detail: "open squares, side by side, all the way to a gate. Trees and tents block it." },
        help("A lit lantern", "means the tent has a way to a gate; a dark one is shut in. It doesn’t mean the tent is right."),
        help("Grass", "is your note. You can walk over it."),
        help("A red ring", "means the tent has no tree next to it, or touches another tent. Every tent needs its own tree, not diagonally."),
        help("Tap a third time", "to clear the cell."),
        help("A sign turns gold", "when its row or column has all its tents. A ? sign hides its count."),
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
  lightup: () => {
    const s = LAMP_SCORE;
    const l = levelPaceLive() ? LAMP_PACE_LEVELS : LAMP_LEVELS;
    return {
      goal: "Place lamps so every open square is lit.",
      how: [
        { action: "A lamp lights", detail: "its row and column up to a wall. Lamps must never shine on each other." },
        { action: "A wall’s number", detail: "is how many lamps touch it." },
        { action: "On a square with corner ticks", detail: "a lamp lights only two sides, shown by its arrows. Tap again to turn it." },
        help("The two covered sides", "of a corner lamp stop light: a lamp shining at its hood is no clash."),
        help("Tap a square", "for a lamp, again for a dot, again to clear. On corner ticks: up and left, up and right, down and right, down and left, a dot, then clear."),
        help("Dots", "are your notes; light passes over them and they never score."),
        help("A square with corner ticks", "can stay empty if another lamp lights it. A corner lamp still counts for the walls it touches."),
        help("Lamps turn red", "when they shine on each other. A wall’s number gets a gold tick once it has its lamps."),
        help("Levels:", `Easy is 9 × ${l.easy.height} with one corner square; Normal has two; Hard 9 × ${l.hard.height} has three and one stays empty; Expert 9 × ${l.expert.height} has three and fewer numbers.`),
      ],
      score: puzzleScoreList({
        finish: "light every square with no clash and every number met",
        speed: speedOf(s.speed, l),
        bonuses: [{ label: "Clean board", how: `no lamp on a wrong square, ${s.perWrong} less for each (free if you tap it straight on to a dot; turning a lamp is always free)`, max: s.clean }],
        unfinished: "the share of lamps right, facing the right way, more for placing them early",
        penalties: [`When not finished, each other lamp costs ${s.wrongOff}`],
        total: 200,
      }),
      intro: "Light every square; bonuses for speed and no wrong lamps. Up to 200.",
    };
  },
  trail: () => {
    if (!prePuzzlesBPinned()) return trailTurnsText();
    const s = TRAIL_SCORE;
    const l = TRAIL_LEVELS;
    return {
      goal: "Draw one path through every square and match each count.",
      how: [
        { action: "Tap a neighbour", detail: "of the path’s end, or drag from it. Diagonals count." },
        { action: "Fixed numbers", detail: "must be reached on their own step." },
        { action: "Stepping into another region", detail: "uses one crossing of the region you leave and one of the region you enter." },
        help("The counts above the board", "show crossings used and needed: green when exact, red when over. A white dot marks each crossing."),
        help("Dragging up to a dashed line", "shows what crossing it would do to both counts, before you commit."),
        help("A region that needs one crossing", "holds an end of the path, so visit it once and finish it in one go."),
        help("Tap the path’s end or drag back", "to undo. Undo takes back your last square; Reset clears your path."),
        help("Levels:", `Easy is ${l.easy.size} × ${l.easy.size} with ${l.easy.regions} regions; Hard ${l.hard.size} × ${l.hard.size} with ${l.hard.regions}; Expert has L-shaped regions, fewer fixed numbers and one count shown as ?.`),
      ],
      score: puzzleScoreList({
        finish: "fill every square with every number and crossing count right",
        speed: speedOf(s.speed, l),
        bonuses: [{ label: "Clean path", how: `${s.perSquare} less for each of your squares taken back, by Undo, dragging back or Reset`, max: s.clean }],
        unfinished: "the share of squares right, more for placing them early",
        penalties: ["When not finished, wrong squares take away from right ones"],
        total: 200,
      }),
      intro: "Complete the trail; bonuses for speed and few squares taken back. Up to 200.",
    };
  },
  bridges: () => {
    const s = REEF_SCORE;
    const l = levelPaceLive() ? REEF_PACE_LEVELS : REEF_LEVELS;
    return {
      goal: "Link all islands in one network and match every reef.",
      how: [
        { action: "Drag island to island", detail: "for a bridge, again for a double, again to clear." },
        { action: "An island’s number", detail: "is how many bridges touch it. Bridges are straight and never cross." },
        { action: "A reef’s number", detail: "is exactly how many planks cross its buoys. A double is two." },
        help("A plank past a reef’s total", "is refused: the reef shakes, nothing changes and it costs nothing. Undo or Reset makes room again."),
        help("Tap a bridge", "to change it: one, two, none."),
        help("The number counts down", "as you build. A finished island turns green and shows its full number again."),
        help("A short reef", "counts only the bridges that pass through its buoys. One long bridge can cross two reefs, and counts on both."),
        help("Levels:", `Easy is ${l.easy.size} × ${l.easy.size} with no reef; Normal has one; Hard ${l.hard.size} × ${l.hard.size} has two side by side; Expert has two and a short one.`),
      ],
      score: puzzleScoreList({
        finish: "link every island with every number and reef total exact",
        speed: speedOf(s.speed, l),
        bonuses: [{ label: "Clean build", how: `no wrong bridge ever built, ${s.perWrong} less for each different one (the second plank of a double counts as its own; taking it off doesn’t win it back)`, max: s.clean }],
        unfinished: "the share of bridges right less wrong ones, more for building them early",
        total: 200,
      }),
      intro: "Link every island; bonuses for speed and no wrong bridges. Up to 200.",
    };
  },
  shikaku: () => {
    const s = SHIKAKU_SCORE;
    const l = levelPaceLive() ? SHIKAKU_PACE_LEVELS : SHIKAKU_LEVELS;
    return {
      goal: "Cut the grid into rectangles, one number each.",
      how: [
        { action: "Drag corner to corner", detail: "to draw a rectangle." },
        { action: "Each number", detail: "is its rectangle’s size." },
        { action: "Cover", detail: "every square." },
        help("Leave room:", "a rectangle can fit its own number and still leave a neighbour no space. Compare the shapes before you draw."),
        help("The outline turns green", "while you drag once its size matches the one number inside."),
        help("A red outline", "means the rectangle was refused: wrong size, not exactly one number, or over another one. It costs nothing."),
        help("Tap a rectangle", "to remove it. Undo takes back your last change; Reset clears the grid."),
        help("A red outline", "means the rectangle was refused: wrong size, not exactly one number, or over another one. It costs nothing."),
        help("Levels:", `Easy is ${l.easy.height} × 10 with plenty of clear starts; Normal 10 × ${l.normal.height}; Hard 10 × ${l.hard.height} with more shapes that fit and fewer clear starts; Expert 10 × ${l.expert.height}, planned several rectangles ahead.`),
      ],
      score: puzzleScoreList({
        finish: "cut the grid into the right rectangles",
        speed: speedOf(s.speed, l),
        bonuses: [{ label: "Clean cuts", how: `no wrong rectangle ever drawn, ${s.perWrong} less for each different one (taking it off doesn’t win it back)`, max: s.clean }],
        unfinished: "the share of the grid covered by correct rectangles, more for drawing them early, less what wrong ones cover",
        total: 200,
      }),
      intro: "Cut the grid into rectangles; bonuses for speed and no wrong ones. Up to 200.",
    };
  },
  nonogram: () => {
    const s = MOSAIC_SCORE;
    const l = levelPaceLive() ? MOSAIC_PACE_LEVELS : MOSAIC_LEVELS;
    return {
      goal: "Fill the squares the numbers describe to reveal the picture.",
      how: [
        { action: "Each number", detail: "is a run of filled squares, in order along its row or column, with a gap between runs." },
        { action: "Tap or drag", detail: "to fill squares; tap again for a ×." },
        { action: "Match every line", detail: "to finish. The × marks are your notes." },
        help("Start with the big runs:", "a 6 in a row of 8 always covers the middle four squares."),
        help("Fill or Cross", "picks what a first tap gives. A drag does to every square what it did to the first."),
        help("A line’s numbers dim", "when its squares match. Undo takes back your last stroke; Reset clears the board."),
        help("Levels:", `Easy is ${l.easy.cols} × ${l.easy.rows} and crosses the gaps of a matched line for you; Normal ${l.normal.cols} × ${l.normal.rows}; Hard ${l.hard.cols} × ${l.hard.rows}; Expert ${l.expert.cols} × ${l.expert.rows}, where lines must be read together.`),
      ],
      score: puzzleScoreList({
        finish: "complete the picture",
        speed: speedOf(s.speed, l),
        bonuses: [{ label: "Clean picture", how: `no wrong square filled, ${s.perWrong} less for each different one (a × is free, and so is a fill you turn straight into a ×)`, max: s.clean }],
        unfinished: `the share of the picture filled, more for filling it early, ${s.wrongOff} less for each wrong square left`,
        total: 200,
      }),
      intro: "Complete the picture; bonuses for speed and no wrong squares. Up to 200.",
    };
  },
  sudoku: () => {
    const s = BOX_SCORE;
    const l = levelPaceLive() ? BOX_PACE_LEVELS : BOX_LEVELS;
    return {
      goal: "Fill the grid with 1 to 6 so every cage adds to its sum.",
      how: [
        { action: "Tap a square,", detail: "then a number." },
        { action: "Use 1–6 once", detail: "in each row, column and box." },
        { action: "Each outlined cage", detail: "adds up to the small number in its corner, no digit twice." },
        help("Start with small cages:", "a 3 in two squares is 1 and 2; an 11 is 5 and 6."),
        help("Every row, column and box", "adds up to 21, so its cages can tell you the square left over."),
        help("The count at the top", "shows the chosen square’s cage: its total so far and its sum."),
        help("A clash turns red:", "a digit repeated in a row, column, box or cage; a cage past its sum is outlined red."),
        help("Pencil marks", "are free notes; the pad shows how many of each digit are left. Only one grid fits."),
        help("Levels:", `Easy gives ${l.easy.givens} digits and cages of ${l.easy.sizes.join(" or ")}; Normal gives ${l.normal.givens} and cages up to ${l.normal.sizes[1]}; Hard gives ${l.hard.givens}; Expert gives none, cages up to ${l.expert.sizes[1]}, and shows clashes only when you press Check.`),
      ],
      score: puzzleScoreList({
        finish: "fill the grid correctly, every cage adding up to its sum",
        speed: speedOf(s.speed, l),
        bonuses: [{ label: "Clean grid", how: `no wrong digit entered, ${s.perWrong} less for each different one (clearing it doesn’t win it back; pencil marks are free)`, max: s.clean }],
        unfinished: `the share of the blank squares filled correctly, more for filling them early, ${s.wrongOff} less for each wrong digit left`,
        total: 200,
      }),
      intro: "Fill the grid; bonuses for speed and no wrong digits. Up to 200.",
    };
  },
  safe: () => {
    const s = SAFE_SLIPS_SCORE;
    const l = SAFE_SLIP_LEVELS;
    const clocks = `Clock: Easy ${l.easy.timeLimitMs / 1000} s, Normal ${l.normal.timeLimitMs / 1000} s, Hard ${l.hard.timeLimitMs / 1000} s, Expert ${l.expert.timeLimitMs / 1000} s.`;
    return {
      goal: "Open the right clues, work out the code, crack the safe.",
      how: [
        { action: "Tap a clue with a key on it", detail: "to spend a key and see its answer." },
        { action: "Pick the clues", detail: "that together leave only one code." },
        { action: "Set the dials", detail: "and press Try." },
        help("Each sealed clue shows its dials", "and a sign: + is their sum, − how far apart they are, ? which is higher. A clue about ① and ② can’t tell two codes apart that differ only on ④."),
        help("“4 apart”", "gives the gap, not which dial is higher; look for a clue with a >. After a minus, “= 4” means the first dial is 4 higher."),
        help("Try works", "once your open clues leave one code. Until then it says “Need another clue”."),
        help("Out of keys?", `You can still open clues, one at a time, for ${s.perExtra} points of the clean crack each.`),
        help("A wrong try", `puts a red cross by the open clues it breaks. Try as often as you like, at ${s.perExtra} points each.`),
        help("Levels:", `Easy has ${l.easy.dials} dials of 0 to ${l.easy.max}, ${l.easy.slips} sealed clues and ${l.easy.keys} keys; Normal ${l.normal.dials} dials, ${l.normal.slips} clues and ${l.normal.keys} keys, with one best choice; Hard ${l.hard.dials} dials of 0 to ${l.hard.max}, ${l.hard.slips} clues and ${l.hard.keys} keys; Expert ${l.expert.dials} dials, ${l.expert.slips} clues and ${l.expert.keys} keys, and one clue opens only after another. ${clocks}`),
      ],
      score: puzzleScoreList({
        finish: "open the safe",
        speed: speedOf(s.speed, l),
        bonuses: [{ label: "Clean crack", how: `only your free keys and no wrong try, ${s.perExtra} less for each extra clue or wrong try (spare keys earn nothing)`, max: s.clean }],
        unfinished: `up to ${s.evidence} for how much your open clues narrow the code, and up to ${s.dials} for right dials once they leave one code`,
        total: 200,
      }),
      intro: "Crack the code; bonuses for speed and no extra clues or wrong tries. Up to 200.",
    };
  },
  minesweeper: () => {
    const blast = levelPaceLive();
    const revs = [MINES_REV_EASY_ACC, MINES_REV_NORMAL_ACC, MINES_REV_HARD_ACC, MINES_REV_EXPERT_ACC].map((rev) => (blast ? MINES_BLAST_OF[rev]! : rev));
    const [easy, normal, hard, expert] = revs.map(minesGeoFor) as [MinesGeo, MinesGeo, MinesGeo, MinesGeo];
    const s = (ticks: number) => ticks / TICKS_PER_SECOND;
    return {
      goal: "Reveal every safe square before time runs out.",
      how: [
        { action: "Tap a square", detail: "to reveal it; the number counts the mines around it." },
        { action: "Flag a mine", detail: "by holding its square, or press Flag first and then tap." },
        { action: "With Reveal on,", detail: "tap a number whose flags are all placed to reveal the rest round it." },
        help("The opening is revealed for you:", "every board can be solved by logic alone, no guessing."),
        blast
          ? { action: "A mine you hit", detail: `locks the board for ${MINES_LOCK_SECONDS} seconds and costs ${MINES_BLAST_COST} points, every time.` }
          : help("A mine you hit", "stays marked and counts like a flag; play goes on. A wrong flag can make a tapped number hit a mine."),
        ...(blast ? [help("After a hit", "the mine stays marked and counts like a flag. A wrong flag can make a tapped number hit a mine.")] : []),
        help("Flags", "are optional: only the safe squares need opening. Hold a flag to lift it, or press Flag first and then tap it."),
        help("One board for everyone,", `on Normal ${normal.count} mines on ${normal.cols} × ${normal.rows}, ${s(normal.runTicks)} seconds.`),
        help("Levels:", `Easy is ${easy.cols} × ${easy.rows} with ${easy.count} mines; Hard ${hard.count} mines, ${s(hard.runTicks)} seconds; Expert ${expert.count} mines on the same ${expert.cols} × ${expert.rows} with a small opening, ${s(expert.runTicks)} seconds. For full speed: Easy ${s(easy.speedFullTicks)} s, Hard ${s(hard.speedFullTicks)} s, Expert ${s(expert.speedFullTicks)} s.`),
      ],
      score: stdHelp(blast ? MINES_STD_SPEC_BLAST : MINES_STD_SPEC_ACC, `If time runs out: ${MINES_SHARE_MAX} for the share of safe squares you opened and ${MINES_EARLY_MAX} for opening them early, less ${blast ? MINES_BLAST_COST : MINES_HIT_COST} for each mine hit.`),
      intro: "Clear the board; bonuses for speed and for hitting no mines. Up to 200.",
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
