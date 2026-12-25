/**
 * The `placeRev: 1` rooms place-seats-check holds today's code to (a library, not a check): seeded random rooms dealt with
 * the first placing rule, with leavers, away players, missing answers and rounds nobody answered, read through every
 * function that gives or shows placing points. The recorded hashes (scripts/fixtures/place-rule-rev1.json) are this same
 * file's output on the code as it was before `placeRev: 2` (25 Dec 2026, 1b6d06bb9), so equal hashes mean those rooms are
 * scored exactly as they were. Never re-record this file from newer code: that would prove nothing.
 *
 *   bun scripts/place-rule-rev1.ts        prints the hashes
 */
import { createHash } from "node:crypto";

import { gameRecord, placingFor } from "../src/lib/duel/deviceHistory";
import { tieWinnerRecord } from "../src/lib/duel/historyWinner.server";
import { podiumAwards } from "../src/lib/duel/podiumAwards";
import { placedOffScore, roundTopSlots } from "../src/lib/duel/roundRank";
import { duelOutcome, duelPlacings, duelRoundPlaces, roundBreakdown, roundPlacingsOf, standings } from "../src/lib/duel/scoring";
import { roomTieRounds } from "../src/lib/duel/tieBreak";
import { roundPlaces } from "../src/lib/duel/tieDisplay";
import type { DuelPlayerRow, PuzzleData, RoundResultRow } from "../src/lib/duel/types";
import { winnerRevealMsFor, winnerScene } from "../src/lib/duel/winnerScene";
import { buildTvView } from "../src/lib/tv/tv.server";
import { playerRow, resultRow, rng, roomRow } from "./place-rule-legacy";

export const REV1_ROOMS = 1_500;
const START = 1_000_000;

export function rev1Room(seed: number) {
  const r = rng(seed * 7 + 3);
  const size = r.pick([2, 2, 3, 4, 5, 8, 9, 16]);
  const rounds = r.pick([1, 3, 6]);
  const puzzles = Array.from({ length: rounds }, () => ({ type: r.pick(["sudoku", "hover", "storm", "snake"]), seed: r.int(1e6), timeLimitMs: 90_000, tieRev: 1, placeRev: 1 }) as unknown as PuzzleData);
  const players = Array.from({ length: size }, (_, i) => ({ ...playerRow(i + 1), status: i > 0 && r.int(5) === 0 ? "left" : r.int(8) === 0 ? "inactive" : "active" }) as DuelPlayerRow);
  // A leaver answers up to the round they went in, nothing after it.
  const last = players.map((p) => (p.status === "left" ? r.int(rounds + 1) : rounds));
  const results: RoundResultRow[] = [];
  puzzles.forEach((puzzle, i) => {
    const nobody = r.int(10) === 0;
    players.forEach((p, at) => {
      if (nobody || i + 1 > last[at]! || r.int(6) === 0) return;
      const score = r.pick([0, 0, 90, 120, 150, 200, 200, r.int(201)]);
      const by = (puzzle.type as string) === "hover" ? "race" : (puzzle.type as string) === "storm" ? "survival" : "score";
      results.push(resultRow(p.player_slot, i + 1, score, r.pick([0, 20_000, 40_000]), { placeFact: { by, at: r.pick([null, 20_000, 20_000, r.int(90_000)]) } }));
    });
  });
  return { size, rounds, puzzles, players, results };
}

export function rev1Digests(rooms = REV1_ROOMS): Record<string, string> {
  const hashes = new Map<string, ReturnType<typeof createHash>>();
  const add = (kind: string, value: unknown) => {
    if (!hashes.has(kind)) hashes.set(kind, createHash("sha256"));
    hashes.get(kind)!.update(`${JSON.stringify(value, (_, v) => (v instanceof Map ? [...v] : v))}\n`);
  };
  for (let n = 1; n <= rooms; n++) {
    const { rounds, puzzles, players, results } = rev1Room(n);
    const tie = roomTieRounds(puzzles);
    const inRoom = players.filter((p) => p.status !== "left");
    const slots = inRoom.map((p) => ({ slot: p.player_slot }));
    const times = new Map(players.map((p) => [p.player_slot, 20_000]));
    for (const mode of ["total", "placings"] as const) {
      const room = roomRow({ round_count: rounds, current_round: rounds, puzzles_public: puzzles, scoring_mode: mode });
      for (let round = 1; round <= rounds; round++) {
        const table = standings(players, results, round, undefined, tie, mode);
        add(`standings, ${mode}`, table);
        add("round results", [roundPlaces(table, times), roundTopSlots(table), placedOffScore(table)]);
      }
      const scene = winnerScene(inRoom, results, rounds, mode, { tie });
      add(`winner scene, ${mode}`, [scene, winnerRevealMsFor(inRoom, results, rounds, mode)]);
      add(`awards, ${mode}`, podiumAwards(players, results, puzzles.map((p) => ({ type: p.type, name: p.type, limitMs: 90_000 })) as never, tie, mode));
      add(`stored winner, ${mode}`, tieWinnerRecord(room, players, results));
      add(`two-player outcome, ${mode}`, duelOutcome(results, 1, 2, tie, mode, rounds));
      add(`TV, ${mode}`, buildTvView(room, players, results, START + 1_000));
      add(`device history, ${mode}`, players.map((p) => ({ ...gameRecord(room, players, results, p), at: 0 })));
    }
    for (let round = 1; round <= rounds; round++) add("round points", [...roundPlacingsOf(results, slots, round)]);
    add("banner points", players.map((p) => placingFor(results, inRoom, p.player_slot, rounds)));
    add("two-player points", [duelPlacings(results, 1, 2, rounds), duelRoundPlaces(results, 1, 2, rounds), roundBreakdown(results, 1, 2, rounds)]);
  }
  return Object.fromEntries([...hashes].map(([kind, hash]) => [kind, hash.digest("hex").slice(0, 24)]));
}

if (import.meta.main) console.log(JSON.stringify({ rooms: REV1_ROOMS, digests: rev1Digests() }, null, 2));
