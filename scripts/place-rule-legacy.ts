/**
 * The older rooms place-rule-check holds today's code to (a library, not a check): seeded random rooms with no placing
 * stamp, read through every function that places a round, a room or a rated match. `legacyDigests()` gives one hash per
 * kind of reading. The recorded hashes (scripts/fixtures/place-rule-legacy.json) are this same file's output run on the
 * code as it was before the rule (the batch at 9524cbd68), so equal hashes mean older rooms read exactly as they did.
 *
 *   bun scripts/place-rule-legacy.ts        prints the hashes (run in a checkout of the older code to record them)
 *
 * Left out, because Joe changed them for every position points room (24 Dec 2026): the photo finish flag and the winner
 * scene's length there. Never re-record this file from newer code: that would prove nothing.
 */
import { createHash } from "node:crypto";

import { tieWinnerRecord } from "../src/lib/duel/historyWinner.server";
import { roundResultOrder } from "../src/lib/duel/resultPresentation";
import { roundTopSlots } from "../src/lib/duel/roundRank";
import { duelOutcome, duelPlacings, roundBreakdown, standings } from "../src/lib/duel/scoring";
import { roomTieRounds } from "../src/lib/duel/tieBreak";
import { roundPlaces } from "../src/lib/duel/tieDisplay";
import type { DuelPlayerRow, DuelRow, PuzzleData, RoundResultRow } from "../src/lib/duel/types";
import { winnerScene } from "../src/lib/duel/winnerScene";
import { cleanSweepSlot } from "../src/lib/fx/roomVoices";
import { checkMatch } from "../src/lib/rated/match";
import { gameWinner, matchClinched, matchOutcome } from "../src/lib/rated/matchmaking";
import { finalPlacings } from "../src/lib/rated/multi/rules";
import { roundWinnerSlot } from "../src/lib/replay/pick";
import { buildTvView } from "../src/lib/tv/tv.server";

export const LEGACY_ROOMS = 1_500;
const START = 1_000_000;

export function rng(seed: number) {
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { int: (n: number) => Math.floor(next() * n), pick: <T>(xs: readonly T[]): T => xs[Math.floor(next() * xs.length)]! };
}

export const playerRow = (slot: number): DuelPlayerRow =>
  ({ id: `p${slot}`, duel_id: "room", player_slot: slot, display_name: `P${slot}`, user_id: `u${slot}`, public_id: `pub-${slot}`, status: "active", colour: slot, icon: null, submitted_round: 99, joined_at: "" }) as unknown as DuelPlayerRow;

export const resultRow = (slot: number, round: number, score: number, msRemaining: number, extra: Record<string, unknown> | null = null): RoundResultRow =>
  ({ id: `r${slot}-${round}`, duel_id: "room", player_slot: slot, round_number: round, score, is_correct: score > 0, ms_remaining: msRemaining, reaction_avg_ms: null, correct_count: null, errors: null, extra, answer: null, submitted_at: new Date(START).toISOString() }) as unknown as RoundResultRow;

export const roomRow = (o: Record<string, unknown>): DuelRow =>
  ({ id: "room", room_code: "ZK4P", status: "finished", phase: "result", phase_started_at: new Date(START).toISOString(), disbanded_at: null, selected_categories: [], tournament_history: [], ...o }) as unknown as DuelRow;

/** One older room: any size, level scores and level times common, some answers missing, The Storm and Slipstream in it. */
function oldRoom(seed: number) {
  const r = rng(seed);
  const size = r.pick([2, 2, 2, 3, 4, 8, 16]);
  const rounds = r.pick([1, 3, 6]);
  const tied = r.int(5) > 0;
  const puzzles = Array.from({ length: rounds }, () => {
    const type = r.pick(["sudoku", "wordhunt", "snake", "hover", "racing", "storm", "slipstream"]);
    return { type, seed: r.int(1e6), timeLimitMs: 90_000, ...(tied ? { tieRev: 1 } : {}) } as unknown as PuzzleData;
  });
  const players = Array.from({ length: size }, (_, i) => playerRow(i + 1));
  const results: RoundResultRow[] = [];
  puzzles.forEach((puzzle, i) => {
    for (const p of players) {
      if (r.int(12) === 0) continue;
      const score = r.pick([0, 0, 90, 120, 120, 150, 200, 200, 200, r.int(201)]);
      const extra =
        (puzzle.type as string) === "storm"
          ? { stormRev: r.pick([1, 2]), survived: r.pick([900, 5400, 5400, r.int(5401)]) }
          : (puzzle.type as string) === "slipstream"
            ? { place: 1 + r.int(8), finishTick: r.int(5000) }
            : r.pick([null, { finishTick: r.int(5000) }, { standard: 1, parts: { kind: "finish" } }]);
      results.push(resultRow(p.player_slot, i + 1, score, r.pick([0, 20_000, 20_000, 40_000, r.int(90_000)]), extra));
    }
  });
  return { r, size, rounds, puzzles, players, results };
}

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

export function legacyDigests(rooms = LEGACY_ROOMS): Record<string, string> {
  const hashes = new Map<string, ReturnType<typeof createHash>>();
  const add = (kind: string, value: unknown) => {
    if (!hashes.has(kind)) hashes.set(kind, createHash("sha256"));
    hashes.get(kind)!.update(`${JSON.stringify(value, (_, v) => (v instanceof Map ? [...v] : v))}\n`);
  };
  for (let n = 1; n <= rooms; n++) {
    const { r, size, rounds, puzzles, players, results } = oldRoom(n);
    const tie = roomTieRounds(puzzles);
    const times = new Map(players.map((p) => [p.player_slot, r.pick([null, 20_000, 20_000, 40_000])]));
    const knockout = size > 2 && r.int(6) === 0 ? new Map(players.slice(1).map((p) => [p.player_slot, 1 + r.int(rounds)])) : undefined;
    for (const mode of ["total", "placings"] as const) {
      for (let through = 1; through <= rounds; through++) {
        const table = standings(players, results, through, undefined, tie, mode, knockout);
        add(`standings, ${mode}`, table);
        add("round places", roundPlaces(table, times));
        add("round results order", roundResultOrder([...table], times).map((row) => row.slot));
        add("round tops", roundTopSlots(table));
      }
      add(`stored winner, ${mode}`, tieWinnerRecord(roomRow({ round_count: rounds, puzzles_public: puzzles, scoring_mode: mode }), players, results));
      add(`two-player outcome, ${mode}`, duelOutcome(results, 1, 2, tie, mode, rounds));
      const scene = winnerScene(players, results, rounds, mode);
      add(`winner scene, ${mode}`, mode === "total" ? scene : scene.rows);
      const view = buildTvView(roomRow({ round_count: rounds, current_round: rounds, puzzles_public: puzzles, scoring_mode: mode }), players, results, START + 1_000);
      const { placings: _placings, ending, ...tv } = view as typeof view & { placings?: true };
      add(`TV, ${mode}`, [tv, ending && (mode === "total" ? ending : { cleanSweep: ending.cleanSweep, sharedFirst: ending.sharedFirst })]);
    }
    add("two-player points", duelPlacings(results, 1, 2, rounds));
    add("two-player rounds", roundBreakdown(results, 1, 2, rounds));
    add("clean sweep", cleanSweepSlot(results, rounds));
    for (let round = 1; round <= rounds; round++) add("round winner's replay", roundWinnerSlot(players, results, round));

    // Rated: the 1v1's games and match, and 4 and 8 players' points.
    const of = (slot: number, round: number) => results.find((x) => x.player_slot === slot && x.round_number === round);
    const games = puzzles.map((_, i) => ({ a: of(1, i + 1)?.score ?? 0, b: of(2, i + 1)?.score ?? 0, aTimeMs: r.pick([10_000, 20_000]), bTimeMs: r.pick([10_000, 20_000]) }));
    add("rated 1v1", [games.map(gameWinner), matchOutcome(games), matchClinched(games, rounds)]);
    if (size === 4 || size === 8) {
      const seats = players.map((p) => p.id);
      add("rated 4 and 8", finalPlacings(size, seats, puzzles.map((_, i) => players.map((p) => ({ seatId: p.id, score: of(p.player_slot, i + 1)?.score ?? 0 })))));
    }
    if (rounds === 3) {
      const [a, b] = [uuid(1), uuid(2)];
      const answer = checkMatch(
        {
          matchId: uuid(9), choice: "mixed", format: { kind: "duel", bestOf: 3 },
          players: [{ playerId: a, side: "live" }, { playerId: b, side: "live" }],
          games: games.map((g, i) => ({ type: "sudoku", pool: "puzzles", category: "logic", version: "classic", signature: "", scores: { [a]: g.a, [b]: g.b }, gradeExtras: { [a]: of(1, i + 1)?.extra ?? null, [b]: of(2, i + 1)?.extra ?? null } })),
        },
        START,
      );
      add("rated ratings' reading", answer.ok ? "ok" : answer.reason);
    }
  }
  return Object.fromEntries([...hashes].map(([kind, hash]) => [kind, hash.digest("hex").slice(0, 24)]));
}

if (import.meta.main) console.log(JSON.stringify(legacyDigests(), null, 2));
