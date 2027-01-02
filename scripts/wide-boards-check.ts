/**
 * wide-boards-check (2 Jan 2027, paceRev 1): Mosaic, Gridlock and Crowns deal enough different boards that a daily player
 * doesn't meet one again for months (docs/ranked-review-jan2: two dozen Mosaic pictures a level, 50 Gridlock lots on Expert).
 *
 *  1. Mosaic: every picture of the wide set is its level's size, uses every line, and deduction alone reaches it (so it is the
 *     only answer); no picture is there twice, and none is the same both ways round from Normal up (half of it can't be copied).
 *  2. Gridlock: every lot's stored line brings every marked car home in exactly its par, inside the level's range, and no lot
 *     is there twice; on a sample (all with CHECKS_FULL=1) a full search of the lot finds the same par.
 *  3. Crowns: every Expert board has one solution and is solved by deduction; Hard and Normal deals too.
 *  4. Room deals: the stored answer at the full-speed second is 200 through the server, and 1,000 deals hold at least as many
 *     different boards as FLOOR says (printed, with turns and mirrors counted as one).
 *
 *   bun scripts/wide-boards-check.ts [--part=k/3]   (1 Mosaic, 2 Gridlock, 3 Crowns)
 */
import { paceRevOf } from "../src/lib/duel/levelPace";
import { LEVELS_UNBLOCK, UNBLOCK_JOINT_LEVELS } from "../src/lib/levels/pattern/unblock.levels";
import { LEVEL_PACE } from "../src/lib/duel/levelPace.data";
import { MOSAIC_PACE_LEVELS, MOSAIC_TRIALS_MAX } from "../src/lib/duel/logicDec22/mosaicRules";
import { MOSAIC_WIDE } from "../src/lib/duel/logicDec22/mosaicWide.data.server";
import { cluesForRect, encodeNonoDraft, nonoLogicSolve, type NonoMarks } from "../src/lib/duel/nonogram";
import { QUEENS_PACE_RULES, QUEENS_QUEEN, encodeQueens, type QueensPuzzleData } from "../src/lib/duel/queens";
import { queensSolutions, queensSolveLikeAPerson } from "../src/lib/duel/queens.server";
import { unblockLot, type NonoPuzzleData, type UnblockPuzzleData } from "../src/lib/duel/types";
import { applyMove, decodeMoves, encodeMoves, isSolved, parseLayout } from "../src/lib/duel/unblock";
import { readJointBoard } from "../src/lib/duel/unblock.server";
import { unpackJoint } from "../src/lib/duel/unblockPack.server";
import { UNBLOCK_WIDE_BANK } from "../src/lib/duel/unblockWideBank.server";
import { boardKeys } from "./distinct-boards";
import { FULL, LEVELS, deal, done, grade, ok, roomSeeds, timed, type KitLevel } from "./logic-agreed-b-kit";
import { jointTable } from "./unblock-joint-bank";

const [part = 0] = (process.argv.find((a) => a.startsWith("--part="))?.slice(7) ?? "0").split("/").map(Number);
const wants = (k: number) => !part || part === k;
/** The fewest different boards (turns and mirrors as one) 1,000 deals may hold. */
const FLOOR: Record<"nonogram" | "unblock" | "queens", Record<KitLevel, number>> = {
  nonogram: { easy: 480, normal: 680, hard: 600, expert: 700 },
  unblock: { easy: 800, normal: 600, hard: 500, expert: 500 },
  queens: { easy: 950, normal: 990, hard: 990, expert: 480 },
};

/** Room deals of a game: the stamp and clock, the answer's drafts at the full-speed second, and how many boards differ. */
function rooms(type: keyof typeof FLOOR, draftsOf: (p: never) => string[]): void {
  for (const level of LEVELS) {
    const shown = new Set<string>();
    const same = new Set<string>();
    const seeds = roomSeeds(1_000);
    const pace = LEVEL_PACE[type]![level];
    let top = 0;
    const played = FULL ? 1_000 : 60;
    seeds.forEach((seed, i) => {
      const p = deal<{ paceRev?: number; timeLimitMs: number; levelFullByS?: number }>(type, level, seed, true);
      const keys = boardKeys(p);
      shown.add(keys.shown);
      same.add(keys.same);
      if (i >= played) return;
      ok(p.paceRev === paceRevOf(type) && p.timeLimitMs === pace.timeS * 1000 && p.levelFullByS === pace.fullByS, `${type} ${level} seed ${seed}: paceRev ${paceRevOf(type)}, ${pace.timeS} s, full by ${pace.fullByS} s`);
      const drafts = draftsOf(p as never);
      const run = timed(drafts, Math.floor((pace.fullByS * 1000) / drafts.length));
      const g = grade(p, run.answer, p.timeLimitMs - run.endMs, p.timeLimitMs - run.endMs);
      if (g.score === 200 && g.isCorrect) top++;
      else ok(false, `${type} ${level} seed ${seed}: solved by ${pace.fullByS} s scores 200 (got ${g.score})`);
    });
    ok(top === played, `${type} ${level}: ${top} of ${played} deals reach 200`);
    ok(same.size >= FLOOR[type][level], `${type} ${level}: at least ${FLOOR[type][level]} different boards in 1,000 deals (got ${same.size})`);
    console.log(`  ${type} ${level}: ${shown.size} different boards in 1,000 deals, ${same.size} with turns and mirrors as one; ${top} of ${played} reach 200`);
  }
}

if (wants(1)) {
  for (const level of LEVELS) {
    const { cols, rows } = MOSAIC_PACE_LEVELS[level];
    const all = Object.values(MOSAIC_WIDE[level]).flatMap((l) => l.split(" "));
    ok(new Set(all).size === all.length, `mosaic ${level}: no picture twice`);
    let twin = 0;
    for (const [name, list] of Object.entries(MOSAIC_WIDE[level])) for (const packed of list.split(" ")) {
      const lines = packed.match(/../g)!.map((r) => parseInt(r, 36).toString(2).padStart(cols, "0"));
      const pattern = [...lines.join("")].map((c) => c === "1");
      const clues = cluesForRect(pattern, cols, rows);
      const solve = nonoLogicSolve(clues.rows, clues.cols, true);
      if (lines.length !== rows || pattern.length !== cols * rows || [...clues.rows, ...clues.cols].some((c) => !c.length) || !solve.solved || solve.probes > MOSAIC_TRIALS_MAX)
        ok(false, `mosaic ${level} ${name} ${packed}: its size, every line used, solved by deduction`);
      else ok(true, "");
      if (lines.every((l) => l === [...l].reverse().join(""))) twin++;
    }
    console.log(`  nonogram ${level}: ${all.length} pictures proved, ${twin} the same both ways round`);
    if (level !== "easy") ok(twin <= all.length * 0.03, `mosaic ${level}: hardly any picture the same both ways round (${twin})`);
  }
  rooms("nonogram", (p: NonoPuzzleData) => {
    const ink = p.pattern!.flatMap((on, i) => (on ? [i] : []));
    return ink.map((_, k) => encodeNonoDraft(p.pattern!.map((on, i) => (on && i <= ink[k]! ? 1 : 0)) as NonoMarks, ink[k]!));
  });
}

if (wants(2)) {
  for (const level of LEVELS) {
    const bank = UNBLOCK_WIDE_BANK[level];
    const range = level === "easy" ? LEVELS_UNBLOCK.levels.easy!.settings.minMoves : UNBLOCK_JOINT_LEVELS[level].minMoves;
    const lots = new Set<string>();
    let good = 0;
    let searched = 0;
    let exact = 0;
    const step = FULL ? 1 : Math.ceil(bank.length / (level === "expert" ? 6 : 16));
    for (const [i, packed] of bank.entries()) {
      const entry = unpackJoint(packed);
      const [layout = "", , min, line = ""] = entry.split("|");
      lots.add(layout);
      const board = level === "easy" ? { cols: 6, vehicles: parseLayout(layout), minMoves: Number(min), solution: line.split(";").join(",") } : readJointBoard(entry, level);
      const lot = unblockLot(board);
      const moves = decodeMoves(board.solution!);
      let at: typeof board.vehicles | null = board.vehicles;
      for (const [k, m] of moves.entries()) at = at && !isSolved(at, lot) ? applyMove(at, m, lot) : (ok(false, `gridlock ${level} ${i}: home before move ${k}`), null);
      if (at && isSolved(at, lot) && moves.length === board.minMoves && moves.length >= range[0] && moves.length <= range[1]) good++;
      if (i % step) continue;
      searched++;
      const t = jointTable(board.vehicles, board.gates ?? [{ id: 0, side: 1 }], lot.cols, lot.rows, 400_000);
      if (t && t.dist[t.indexOf(t.startKey)] === board.minMoves) exact++;
    }
    ok(lots.size === bank.length, `gridlock ${level}: no lot twice`);
    ok(good === bank.length, `gridlock ${level}: ${good} of ${bank.length} stored lines bring every marked car home in par, ${range[0]} to ${range[1]} moves`);
    ok(exact === searched, `gridlock ${level}: a full search finds the same par on ${exact} of ${searched} lots`);
    console.log(`  unblock ${level}: ${bank.length} lots, ${searched} searched again`);
  }
  rooms("unblock", (p: UnblockPuzzleData) => {
    const moves = decodeMoves(p.solution!);
    return moves.map((_, k) => encodeMoves(moves.slice(0, k + 1)));
  });
}

if (wants(3)) {
  const one = (p: QueensPuzzleData) => queensSolutions(p.size, p.perLine, p.regions, 2).length === 1 && queensSolveLikeAPerson(p.size, p.perLine, p.regions).solved;
  for (const level of LEVELS) {
    const rule = QUEENS_PACE_RULES[level];
    let good = 0;
    const seeds = roomSeeds(FULL ? 1_000 : 150);
    for (const seed of seeds) {
      const p = deal<QueensPuzzleData>("queens", level, seed, true);
      if (p.size === rule.size && p.perLine === rule.perLine && one(p)) good++;
    }
    ok(good === seeds.length, `crowns ${level}: ${good} of ${seeds.length} deals ${rule.size} by ${rule.size}, one solution, solved by deduction`);
  }
  rooms("queens", (p: QueensPuzzleData) => {
    const s = p.solution!;
    return s.map((_, k) => encodeQueens(Array.from({ length: p.size * p.size }, (_, c) => (s.slice(0, k + 1).includes(c) ? QUEENS_QUEEN : 0)) as never));
  });
}
done(`wide-boards${part ? `@${part}/3` : ""}`);
