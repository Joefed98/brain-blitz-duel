/**
 * Tight Fit on the arcade scoring standard (docs/arcade-standard/tightfit.md), born on it at tightFitRev 1 (27 Dec 2026).
 * Walls 120 (an equal share for every wall fitted), No wasted turns 60 (an equal share for every wall fitted in the fewest turns, a pair both or neither),
 * Speed 20 (only with every wall fitted). Total 200.
 *
 * perfect(): every level's room deals (generatePuzzle from room seeds 0-9), each wall's turns searched for and sent as a phone sends
 * them, replayed through the server's replayTightFitRun and split into parts by tightFitStdParts (what the reveal reads).
 */
import { LIVE_BANDS } from "../../src/lib/arcade/liveBands";
import { TF_STD_SPEC, TIGHT_FIT_LEVEL_SPECS, TIGHT_FIT_LEVELS, tightFitInit, tightFitStdParts, type TightFitState, type TightFitWall } from "../../src/lib/arcade/tightfit";
import { tfWinEvents } from "../../src/lib/arcade/tightfitDeal";
import { generatePuzzle } from "../../src/lib/duel/generate.server";
import { PUZZLE_INSTRUCTIONS } from "../../src/lib/duel/instructions";
import { replayTightFitRun, type TightFitPuzzleData } from "../../src/lib/duel/tightfit";
import { roomSeed } from "../arcade-skill-bands/games";
import { tightFitLog, tightFitPhoneRun } from "../tightfit-run";
import type { StdEntry, StdRun } from "./entry";

const list = (s: TightFitState) => tightFitStdParts(s) ?? [];
const deal = (n: number, level: (typeof TIGHT_FIT_LEVELS)[number]) => generatePuzzle("tightfit", { bankSeed: roomSeed(n), ...(level !== "normal" ? { level } : {}) }) as TightFitPuzzleData;
const NORMAL = deal(3, "normal");
/** A wall by itself, some way in. */
const ALONE = NORMAL.walls.findIndex((w, i) => i > 2 && !w.pair);
const HUNDRED: TightFitWall[] = Array.from({ length: 100 }, () => NORMAL.walls[0]!);
/** A tunnel of a hundred walls, `v` of them fitted wastefully and at a crawl: only the core earns. */
const coreOnly = (v: number): TightFitState => ({ ...tightFitInit("normal", HUNDRED), i: 100, acted: 1, tick: 99_999, passed: v, done: HUNDRED.map((_, i) => ({ ok: i < v, turns: 9, mid: false, way: 0, tick: 99_999 })) });

export const entry: StdEntry = {
  type: "tightfit",
  field: "tightFitRev",
  rev: 3,
  parts: TF_STD_SPEC.parts,
  spec: TF_STD_SPEC,
  liveSpec: true,
  perfect(): StdRun[] {
    return TIGHT_FIT_LEVELS.flatMap((level) =>
      Array.from({ length: 10 }, (_, n) => {
        const p = deal(n, level);
        const r = replayTightFitRun(p, tightFitPhoneRun(p, tightFitLog(p, 6)).answer);
        return { label: `every wall fitted on room seed ${n} at ${level}, replayed`, score: r.score, parts: Object.fromEntries(list(r.state).map((q) => [q.key, q.points])), partMaxes: Object.fromEntries(list(r.state).map((q) => [q.key, q.max])) };
      }),
    );
  },
  played(): StdRun[] {
    const run = (events: ReturnType<typeof tightFitLog>) => replayTightFitRun(NORMAL, tightFitPhoneRun(NORMAL, events).answer).score;
    return [
      { label: "three walls fitted, then nothing (room seed 3)", score: run(tightFitLog(NORMAL, 6, (t, i) => (i < 3 ? tfWinEvents(NORMAL.walls, i, t) : []))) },
      { label: "one spin, then nothing (room seed 3)", score: run([{ t: 5, k: 7, a: 4, b: 0, c: 0 }]) },
    ];
  },
  idle(): StdRun[] {
    return [{ label: "no input: every shield spent (room seed 3)", score: replayTightFitRun(NORMAL, tightFitPhoneRun(NORMAL, []).answer).score }];
  },
  core: { fullAt: 100, at: coreOnly, parts: tightFitStdParts },
  extra(ok) {
    for (const level of TIGHT_FIT_LEVELS) {
      const p = deal(0, level);
      ok((p.level ?? "normal") === level && p.tightFitRev === 3 && p.walls.length === TIGHT_FIT_LEVEL_SPECS[level].walls, `tightfit: ${level} deals tightFitRev 3 at its level, ${TIGHT_FIT_LEVEL_SPECS[level].walls} walls`);
    }
    // One crash: Speed pays nothing, however fast the rest.
    const oneDown = replayTightFitRun(NORMAL, tightFitPhoneRun(NORMAL, tightFitLog(NORMAL, 6, (t, i) => (i === ALONE ? [] : tfWinEvents(NORMAL.walls, i, t)))).answer);
    const n = NORMAL.walls.length;
    ok(oneDown.score === Math.floor((120 * (n - 1)) / n) + Math.floor((60 * (n - 1)) / n) && oneDown.won, `tightfit: one crash costs that wall's share and all of Speed, and is still a win (${oneDown.score})`);
    const help = PUZZLE_INSTRUCTIONS.tightfit.score;
    ok(help.includes("Total 200.") && TF_STD_SPEC.parts.every((q) => help.includes(q.label) && help.includes(String(q.max))), `tightfit: the help states every part and "Total 200.": ${help}`);
    ok((LIVE_BANDS.tightfit as { std?: unknown }).std === TF_STD_SPEC, "tightfit: LIVE_BANDS carries the spec");
  },
};
