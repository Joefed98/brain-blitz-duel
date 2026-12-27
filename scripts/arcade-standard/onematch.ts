/**
 * One Match on the arcade scoring standard (docs/arcade-standard/onematch.md), born on it at oneMatchRev 1 (27 Dec 2026).
 * Blown 120 (an equal share for every bomb of the five boards), Clean sweeps 40 (8 a board left empty), Match left 40 (up to 8 on
 * each clean board, full with half the match left). Total 200. A run that blows nothing scores 0, whatever was pressed.
 *
 * perfect(): every level's room deals (generatePuzzle from room seeds 0-9), each board lit at its one winning bomb as a phone sends it,
 * replayed through the server's replayOneMatchRun and split into parts by oneMatchStdParts (what the reveal reads).
 */
import { LIVE_BANDS } from "../../src/lib/arcade/liveBands";
import { OM_BOARDS, OM_LOOSE, OM_STD_SPEC, omBombs, omBurnTicks, ONE_MATCH_LEVELS, oneMatchInit, oneMatchStdParts, type OneMatchBoard, type OneMatchState } from "../../src/lib/arcade/onematch";
import { generatePuzzle } from "../../src/lib/duel/generate.server";
import { PUZZLE_INSTRUCTIONS } from "../../src/lib/duel/instructions";
import { replayOneMatchRun, type OneMatchPuzzleData } from "../../src/lib/duel/onematch";
import { roomSeed } from "../arcade-skill-bands/games";
import { oneMatchLog, oneMatchPhoneRun, oneMatchWorst } from "../onematch-run";
import type { StdEntry, StdRun } from "./entry";

const list = (s: OneMatchState) => oneMatchStdParts(s) ?? [];
const deal = (n: number, level: (typeof ONE_MATCH_LEVELS)[number]) => generatePuzzle("onematch", { bankSeed: roomSeed(n), ...(level !== "normal" ? { level } : {}) }) as OneMatchPuzzleData;
const NORMAL = deal(3, "normal");
/** Five boards of 100 bombs in all, `v` of them blown and none clean: only the core earns. */
const FLAT: OneMatchBoard[] = Array.from({ length: OM_BOARDS }, () => ({ w: 5, h: 5, cells: Array.from({ length: 25 }, (_, i) => (i < 20 ? 1 : 0)) }));
const coreOnly = (v: number): OneMatchState => {
  const s = oneMatchInit("normal", FLAT);
  let left = v;
  return { ...s, i: OM_BOARDS, acted: 1, tick: 1, done: FLAT.map((b) => {
    const blown = Math.min(left, omBombs(b));
    left -= blown;
    // `of` one more than the board holds: a full core with no clean sweep.
    return { blown, of: omBombs(b) + 1, left: 0, start: 0, turns: 0 };
  }) };
};

export const entry: StdEntry = {
  type: "onematch",
  field: "oneMatchRev",
  rev: 1,
  parts: OM_STD_SPEC.parts,
  spec: OM_STD_SPEC,
  liveSpec: true,
  perfect(): StdRun[] {
    return ONE_MATCH_LEVELS.flatMap((level) =>
      Array.from({ length: 10 }, (_, n) => {
        const p = deal(n, level);
        const r = replayOneMatchRun(p, oneMatchPhoneRun(p, oneMatchLog(p, 200)).answer);
        return { label: `every board cleared on room seed ${n} at ${level}, replayed`, score: r.score, parts: Object.fromEntries(list(r.state).map((q) => [q.key, q.points])), partMaxes: Object.fromEntries(list(r.state).map((q) => [q.key, q.max])) };
      }),
    );
  },
  played(): StdRun[] {
    const worst = replayOneMatchRun(NORMAL, oneMatchPhoneRun(NORMAL, oneMatchLog(NORMAL, 30, oneMatchWorst)).answer);
    // One bomb is 120 ÷ 55 of a point or more, so any match that lights anything scores.
    const held = replayOneMatchRun(NORMAL, oneMatchPhoneRun(NORMAL, [{ t: 5, k: 7, a: 40, b: 200, c: 1 }, { t: 6, k: 7, a: -64, b: -64, c: 0 }]).answer);
    return [
      { label: "the worst bomb on every board (room seed 3)", score: worst.score },
      { label: "a match picked up and put back, no bomb blown (room seed 3)", score: held.score, want: 0 },
    ];
  },
  idle(): StdRun[] {
    return [{ label: "no input: five matches burn out (room seed 3)", score: replayOneMatchRun(NORMAL, oneMatchPhoneRun(NORMAL, []).answer).score }];
  },
  core: { fullAt: 100, at: coreOnly, parts: oneMatchStdParts },
  extra(ok) {
    for (const level of ONE_MATCH_LEVELS) {
      const p = deal(0, level);
      ok((p.level ?? "normal") === level && p.oneMatchRev === 1 && p.boards.length === OM_BOARDS, `onematch: ${level} deals oneMatchRev 1 at its level, five boards`);
      ok(p.boards.every((b) => b.cells.some((c) => c & OM_LOOSE) === (level === "hard" || level === "expert")), `onematch: ${level}: a loose bomb on Hard and Expert only`);
    }
    // Match left is full with half the match in hand, half of it with a quarter, and pays only on a clean board.
    const burn = omBurnTicks("normal");
    const left = (ticks: number, blown = 20) => list({ ...oneMatchInit("normal", FLAT), i: OM_BOARDS, acted: 1, done: FLAT.map(() => ({ blown, of: 20, left: ticks, start: 0, turns: 0 })) }).find((q) => q.key === "left")!.points;
    ok(left(burn) === 40 && left(burn / 2) === 40 && left(burn / 4) === 20 && left(0) === 0 && left(burn, 19) === 0, "onematch: Match left is full from half a match, straight below it, and only on a clean board");
    const help = PUZZLE_INSTRUCTIONS.onematch.score;
    ok(help.includes("Total 200.") && OM_STD_SPEC.parts.every((q) => help.includes(q.label) && help.includes(String(q.max))), `onematch: the help states every part and "Total 200.": ${help}`);
    ok((LIVE_BANDS.onematch as { std?: unknown }).std === OM_STD_SPEC, "onematch: LIVE_BANDS carries the spec");
  },
};
