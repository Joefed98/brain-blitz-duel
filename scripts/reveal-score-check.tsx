/**
 * Reveal-score check: the number on the answer-reveal screen must equal the
 * score the server stores in round_results.score.
 *
 * For every puzzle type (active and practice-only) it generates seeded puzzles,
 * grades sample submissions with the exact server grader (the value the room
 * inserts as round_results.score), renders the real AnswerReveal with that row,
 * and asserts (arcade summaries check their total; Cross checks both terms and cap):
 *   1. the rendered data-reveal-score equals the stored score;
 *   2. with no stored row yet, the reveal shows "Scoring…" and no number;
 *   3. no puzzle Reveal source computes a score locally (static scan);
 *   4. a stored round of each game deleted on 14 Oct 2026 (removedGames.ts)
 *      shows its stored score and never "Scoring…" (no grader is asked;
 *      removed-games-check covers the rest of their read-only path).
 *
 *   bun scripts/reveal-score-check.tsx [samplesPerType]
 */
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
import { renderToString } from "react-dom/server";

import { AnswerReveal } from "@/components/duel/AnswerReveal";
import { revealShown } from "@/components/duel/ArcadeReveal";
import { RevealBreakdownRows } from "@/components/duel/RevealBreakdown";
import { breakdownRows } from "@/lib/duel/revealBreakdown";
import { ARCADE_REVEAL_TYPES, buildArcadeReveal, type ArcadeRevealData } from "@/lib/arcade/reveal";
import { crossGame, crossTotalLanes, CROSS_LANE_POINTS, CROSS_CROSSING_POINTS } from "@/lib/arcade/cross";
import { bubbleGame, bubRemaining } from "@/lib/arcade/bubble";
import { puzzleUsesBands } from "@/lib/arcade/bandParts";
import { generatePuzzle, gradeAnswer } from "@/lib/duel/generate.server";
import { ACTIVE_PUZZLE_TYPES, RETIRED_PUZZLE_TYPES, puzzleDef } from "@/lib/duel/registry";
import type { PuzzleData } from "@/lib/duel/types";
import { REMOVED_PUZZLE_TYPES, scoreStoredRound } from "@/lib/duel/removedGames";
import { setDealPin } from "@/lib/duel/dealEra";
import { BT_REV_LOGIC } from "@/lib/duel/ballTrackLogic";

const samples = Number(process.argv[2] ?? 5);
const failures: string[] = [];
const skipped: string[] = [];
let checked = 0;

/** Cross has two additive terms followed by a capped total, not a first-line total. */
function crossBreakdownMatches(lines: string[], score: number): boolean {
  if (lines.length !== 3) return false;
  const lanes = /^(\d+) lanes × (\d+) = (\d+)$/.exec(lines[0] ?? "");
  const crossings = /^(\d+) crossings × (\d+) = (\d+)$/.exec(lines[1] ?? "");
  const total = /^Total → (\d+) · capped at 150$/.exec(lines[2] ?? "");
  if (!lanes || !crossings || !total) return false;
  const laneCount = Number(lanes[1]), laneRate = Number(lanes[2]), lanePoints = Number(lanes[3]);
  const crossingCount = Number(crossings[1]), crossingRate = Number(crossings[2]), crossingPoints = Number(crossings[3]);
  return laneRate === CROSS_LANE_POINTS && crossingRate === CROSS_CROSSING_POINTS
    && lanePoints === laneCount * laneRate && crossingPoints === crossingCount * crossingRate
    && Number(total[1]) === score && Math.min(150, lanePoints + crossingPoints) === score;
}

// Exercise the real score function and summary builder at zero, partial, completed
// and capped progress. Also prove a matching headline cannot hide incorrect terms.
const crossInitial = crossGame.init(17);
for (const [crossings, reached] of [[0, 0], [0, 5], [1, 0], [3, 4], [7, 0]]) {
  const state = { ...crossInitial, crossings, reached };
  const score = crossGame.score(state);
  const reveal = buildArcadeReveal("cross", { lanes: crossTotalLanes(state), crossings, livesLost: 0 }, score);
  assert.ok(reveal);
  assert.ok(crossBreakdownMatches(reveal.lines, score));
  assert.ok(!crossBreakdownMatches(["1 lanes × 2 = 0", reveal.lines[1] ?? "", reveal.lines[2] ?? ""], score));
  assert.ok(!crossBreakdownMatches([reveal.lines[0] ?? "", reveal.lines[1] ?? "", `Total → ${score + 1} · capped at 150`], score));
  console.log(`Cross regression: lanes ${crossTotalLanes(state)}, crossings ${crossings}, stored ${score}; ${reveal.lines.join("; ")}`);
}
assert.ok(!crossBreakdownMatches(["1 lanes × 2 = 2", "0 crossings × 4 = 0", "Total → 0 · capped at 150"], 0));

function bubbleBreakdownMatches(extra: Record<string, unknown>, score: number): boolean {
  const start = Number(extra["startCount"]);
  const left = Number(extra["bubblesLeft"]);
  const done = extra["cleared"] === true;
  const reveal = extra["reveal"] as ReturnType<typeof buildArcadeReveal>;
  if (!reveal || !Number.isFinite(start) || start <= 0 || !Number.isFinite(left)) return false;
  const pct = Math.max(0, Math.min(100, Math.round(100 * (start - left) / start)));
  // Current partial scoring is 130 × fraction cleared, not 150 − 3 × left.
  // Finished boards keep their existing 130 + time bonus.
  return reveal.axis.value === (done ? 100 : pct)
    && reveal.lines[0] === (done ? `Board cleared → 130 · time +${score - 130}` : `${pct}% cleared → ${score}`)
    && (done || score === Math.max(0, Math.min(130, Math.round(130 * (start - left) / start))));
}

// Use the real score on partial board snapshots, without replay/identity proofs.
for (const seed of [17, 29, 53]) {
  const initial = bubbleGame.init(seed);
  for (const fractionLeft of [1, .75, .5, .25, .05]) {
    let left = Math.round(initial.startCount * fractionLeft);
    const state = { ...initial, grid: initial.grid.map(cell => cell !== 0 && left-- > 0 ? cell : 0) };
    const score = bubbleGame.score(state);
    const facts = { popped: initial.startCount - bubRemaining(state), dropped: 0, shots: 3, bubblesLeft: bubRemaining(state), cleared: false, state };
    const reveal = buildArcadeReveal("bubble", facts, score);
    assert.ok(reveal);
    assert.ok(bubbleBreakdownMatches({ ...facts, startCount: initial.startCount, reveal }, score));
    const flat = buildArcadeReveal("bubble", { ...facts, state: undefined, startCount: initial.startCount }, score);
    assert.deepEqual(flat, reveal);
    console.log(`Bubble regression: ${bubRemaining(state)}/${initial.startCount} left, stored ${score}; ${reveal.lines[0]}`);
  }
}

function seeded(n: number): () => number {
  let x = n >>> 0 || 1;
  return () => ((x = (x * 1103515245 + 12345) >>> 0) / 2 ** 32);
}

/** Sample submissions: empty, a short garbage string, and the arcade idle run. */
function answersFor(rand: () => number): string[] {
  return ["", String(Math.floor(rand() * 100)), "x"];
}

function render(puzzle: PuzzleData, row: { answer: string; isCorrect: boolean; score: number; storedMs: number; reactionAvgMs: number | null; extra: unknown } | null) {
  return renderToString(
    <AnswerReveal
      round={1}
      puzzle={puzzle}
      answersReady
      myAnswer={row ? row.answer || null : null}
      myCorrect={row?.isCorrect ?? false}
      myReactionAvgMs={row?.reactionAvgMs ?? null}
      myMsRemaining={row?.storedMs ?? 0}
      myScore={row ? row.score : null}
      myExtra={(row?.extra as Record<string, unknown> | null) ?? null}
      startedAt={0}
      now={0}
    />,
  );
}

for (const type of [...ACTIVE_PUZZLE_TYPES, ...RETIRED_PUZZLE_TYPES]) {
  const rand = seeded(type.length * 7919 + 17);
  for (let i = 0; i < samples; i++) {
    let puzzle: PuzzleData;
    try {
      // Comebacks build 2 (18 Dec 2026, for Joe's yes): rooms deal Ball Tracker as a Logic puzzle (btRev 11, on the
      // puzzle scoring standard, no arcade breakdown); every other Ball Tracker sample is the arcade marble run as
      // rooms dealt it before, so its arcade breakdown stays checked.
      const preLogic = type === "balltrack" && i % 2 === 1;
      if (preLogic) setDealPin("balltrackPreLogic", true);
      try {
        puzzle = generatePuzzle(type);
      } finally {
        if (preLogic) setDealPin("balltrackPreLogic", false);
      }
    } catch (error) {
      skipped.push(`${type}: generate failed (${(error as Error).message})`);
      break;
    }
    for (const answer of answersFor(rand)) {
      const ms = Math.floor(rand() * puzzleDef(type).timeLimitMs);
      let graded: ReturnType<typeof gradeAnswer>;
      try {
        graded = gradeAnswer(puzzle, answer, ms, {});
      } catch {
        continue; // the server rejects this submission, so no row is stored
      }
      const stored = { ...graded, answer: graded.answer ?? "" };
      let html = "";
      try {
        html = render(puzzle, stored);
      } catch (error) {
        failures.push(`${type}: reveal failed to render (${(error as Error).message})`);
        continue;
      }
      const shown = [...html.matchAll(/data-reveal-score="([^"]*)"/g)].map((m) => m[1]);
      if (shown.length !== 1 || shown[0] !== String(stored.score)) {
        failures.push(`${type}: stored ${stored.score}, reveal shows ${shown.join(",") || "nothing"}`);
      }
      const reveal = (stored.extra as Record<string, unknown> | null)?.["reveal"] as { lines: string[] } | undefined;
      // Changed with Joe's approval, 5 Dec 2026 (answer reveal PR 4): the breakdown is the sheet "See breakdown" opens
      // (portalled, so not in the reveal's own markup): its rows are drawn from the same stored lines, each carrying its
      // line (data-line), and checked as rendered with the reveal; the reveal must offer the tap that opens it.
      if (reveal?.lines.length) {
        const rows = breakdownRows(revealShown(reveal as ArcadeRevealData, stored.score).lines, stored.score);
        if (rows.length > 1 && !html.includes("data-reveal-summary")) failures.push(`${type}: stored breakdown with no "See breakdown" tap`);
        html += renderToString(<RevealBreakdownRows rows={rows} />);
      }
      const logicBallTrack = type === "balltrack" && ((puzzle as { btRev?: number }).btRev ?? 0) >= BT_REV_LOGIC;
      if (ARCADE_REVEAL_TYPES.includes(type) && !logicBallTrack) {
        const first = reveal?.lines[0] ?? "";
        // Oct 2026 score-band rounds: the breakdown ends on the stored total (scoreBands.ts bandLines).
        const banded = puzzleUsesBands(puzzle as unknown as { type: string } & Record<string, unknown>);
        const ok = banded ? (reveal?.lines.at(-1) ?? "").endsWith(`→ ${stored.score}`) : (type === "cross"
          ? crossBreakdownMatches(reveal?.lines ?? [], stored.score)
          : first.endsWith(`→ ${stored.score}`) || first.endsWith(`→ 130 · time +${stored.score - 130}`));
        if (!ok) failures.push(`${type}: stored ${stored.score}, breakdown "${reveal?.lines.join("; ") ?? "missing"}"`);
        if (banded && reveal) {
          // The reveal shows each fact once: the only stored line it may leave out is a
          // "Total → N" repeating the big stored score (ArcadeReveal revealShown).
          const shownLines = revealShown(reveal as ArcadeRevealData, stored.score).lines;
          for (const line of reveal.lines) {
            if (!shownLines.includes(line) && line !== `Total → ${stored.score}`) failures.push(`${type}: stored line left out: "${line}"`);
          }
          for (const line of shownLines) {
            if (!html.includes(line)) failures.push(`${type}: stored breakdown not rendered: "${line}"`);
          }
        }
        if (type === "cross" && reveal && !banded) {
          for (const line of reveal.lines) {
            if (!html.includes(line)) failures.push(`${type}: stored breakdown not rendered: "${line}"`);
          }
        }
        if (type === "bubble" && !banded) {
          const extra = stored.extra as Record<string, unknown>;
          if (!bubbleBreakdownMatches(extra, stored.score)) failures.push(`bubble: percentage does not match stored board counters (${stored.score})`);
          for (const line of reveal?.lines ?? []) {
            if (!html.includes(line)) failures.push(`bubble: stored breakdown not rendered: "${line}"`);
          }
        }
      }
      checked++;
    }
    const pending = render(puzzle, null);
    if (!pending.includes('data-reveal-score="pending"') || !pending.includes("Scoring…")) {
      failures.push(`${type}: no "Scoring…" before the stored score lands`);
    }
  }
}

// Deleted games: the stored score is the only score, with or without a row.
for (const type of REMOVED_PUZZLE_TYPES) {
  const puzzle = { type, seed: 1 } as unknown as PuzzleData;
  for (const storedScore of [0, 64, 150]) {
    const score = scoreStoredRound(puzzle, { score: storedScore }, () => {
      throw new Error("a deleted game was regraded");
    });
    const html = render(puzzle, { answer: "x", isCorrect: false, score, storedMs: 0, reactionAvgMs: null, extra: null });
    const shown = [...html.matchAll(/data-reveal-score="([^"]*)"/g)].map((m) => m[1]);
    if (shown.length !== 1 || shown[0] !== String(storedScore) || html.includes("Scoring"))
      failures.push(`${type} (deleted): stored ${storedScore}, reveal shows ${shown.join(",") || "nothing"}`);
    checked++;
  }
  if (render(puzzle, null).includes("Scoring")) failures.push(`${type} (deleted): "Scoring…" with no stored row`);
}

// Static guard: no puzzle Reveal may work out a score of its own.
const banned = /\bscore[A-Z]\w*\(|\.score\b|Game\.score\(|\w+Points\((?!word)|\bclaimedScore\b/;
for (const file of readdirSync("src/puzzles").filter((f) => f.endsWith(".tsx"))) {
  const src = readFileSync(`src/puzzles/${file}`, "utf8");
  const start = src.search(/\nfunction Reveal\(/);
  if (start < 0) continue;
  const rest = src.slice(start + 1);
  const end = rest.slice(10).search(/\n(export |function |\/\*\*)/);
  const body = end < 0 ? rest : rest.slice(0, end + 10);
  const hit = body.split("\n").find((line) => banned.test(line.replace(/wordsmithPoints|wordHuntPoints|countStagePoints/g, "")));
  if (hit) failures.push(`${file}: Reveal computes a score locally → ${hit.trim()}`);
}

console.log(`checked ${checked} stored rows across ${ACTIVE_PUZZLE_TYPES.length} active + ${RETIRED_PUZZLE_TYPES.length} practice-only + ${REMOVED_PUZZLE_TYPES.length} deleted types`);
if (skipped.length) console.log("skipped:\n  " + skipped.join("\n  "));
if (failures.length) {
  console.log("FAIL\n  " + failures.join("\n  "));
  process.exit(1);
}
console.log("PASS: every reveal shows round_results.score");
