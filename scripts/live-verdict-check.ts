/**
 * live-verdict-check: finding 10 of the live server's audit (docs/live/audit-fixes-dec26.md). A live match has one result, and
 * everything that says who took a round says the same: a room's standings and places, both rules of a Placings room, the round
 * and final screens, a draft match's early end, the rated count, clinch, settlement and history, tournaments, and the event
 * feed's "2-1". Each is asked about the same four matches: a win for the player with nothing (the other never came), a draw
 * with unequal scores, a draw with equal ones (both out at once), and an ordinary win.
 *
 *   bun scripts/live-verdict-check.ts
 */
import type { PuzzleData, RoundResultRow } from "../src/lib/duel/types";
import { stampPlaceSeats } from "../src/lib/duel/placeRule";
import * as rank from "../src/lib/duel/roundRank";
import { duelRoundPlaces, roundBreakdown, roundPlacingsOf, standings } from "../src/lib/duel/scoring";
import { liveGraded, liveScores } from "../src/lib/live/field/round";
import type { FieldResult, FieldSetup } from "../src/lib/live/field/game";
import { matchScore } from "../src/lib/feed/feedRules";
import { gamePlaces, gameWinner, matchClinched, matchOutcome, type GameScores } from "../src/lib/rated/matchmaking";
import { gamesWonInRoom } from "../src/lib/rated/roomGames";
import { roomTieRounds, stampTieRev } from "../src/lib/duel/tieBreak";
import { checker, same } from "./live-field-prove";
import { postgresBin, startLocalDb } from "./server-fn-harness";

const check = checker("live-verdict-check");
const SETUP: FieldSetup = { level: "normal", decider: false };
type Verdict = "a" | "b" | "draw";
const [A, B] = ["00000000-0000-4000-8000-00000000000a", "00000000-0000-4000-8000-00000000000b"];

/** A match's two rows as the settle call stores them, on a game that scores what `own` says. */
const rowsOf = (own: readonly [number, number], winner: number | null, round = 1): RoundResultRow[] => {
  const result: FieldResult = { points: [...own], winner, endTick: 1500, left: [] };
  const scores = liveScores({ score: (r, seat) => r.points[seat]! }, result);
  return [1, 2].map((slot, seat) => ({ player_slot: slot, round_number: round, ms_remaining: 0, reaction_avg_ms: null, ...liveGraded({ id: "blockzone", rev: 1 }, SETUP, [1, 2], "", result, seat, scores[seat]!) }) as unknown as RoundResultRow);
};
const CASES: [string, readonly [number, number], number | null, Verdict][] = [
  ["a win on 0-0, the other never came", [0, 0], 0, "a"],
  ["a win on equal scores", [120, 120], 1, "b"],
  ["a draw with unequal scores", [90, 120], null, "draw"],
  ["both out at once, level", [70, 70], null, "draw"],
  ["the one behind wins", [160, 40], 1, "b"],
];
const told = (lead: number): Verdict => (lead > 0 ? "a" : lead < 0 ? "b" : "draw");
const swap = (v: Verdict): Verdict => ({ a: "b", b: "a", draw: "draw" } as const)[v];
const players = [1, 2].map((slot) => ({ duel_id: "x", player_slot: slot, display_name: `P${slot}`, status: "active", joined_at: "2026-12-26T00:00:00Z", user_id: slot === 1 ? A : B })) as never[];

for (const [what, own, winner, want] of CASES) {
  const rows = rowsOf(own, winner);
  const [x, y] = rows as [RoundResultRow, RoundResultRow];
  const key = (r: RoundResultRow) => ({ score: r.score, survived: rank.survivalRank(r) });
  const said: Record<string, Verdict> = {
    "the round's order": told(rank.roundAhead([key(x), key(y)])(key(x), key(y))),
    "the final screen's rounds": told(roundBreakdown(rows, 1, 2, 1)[0]!.lead ?? 0),
    "the player's own pips": (() => {
      const outcome = (rank as { roundOutcome?: (a: unknown, b: unknown) => string }).roundOutcome;
      return outcome ? ({ win: "a", loss: "b", draw: "draw" } as const)[outcome(x, y) as "win"] : told(x.score - y.score || rank.matchAhead(rank.liveVerdict(x.extra), rank.liveVerdict(y.extra)));
    })(),
    "a game of a match": gameWinner({ a: x.score, b: y.score, aTimeMs: 0, bTimeMs: 0, ...gamePlaces(x.extra, y.extra) }),
    "the rated header": (({ a, b }) => told(a - b))(gamesWonInRoom(rows, 1, 2, 1)),
    "the rated header, the other way round": swap((({ a, b }) => told(a - b))(gamesWonInRoom(rows, 2, 1, 1))),
  };
  const places = duelRoundPlaces(rows, 1, 2, 1);
  said["a Placings room's places"] = told((places.mine === places.theirs ? 0 : places.mine! < places.theirs! ? 1 : -1));
  const table = standings(players, rows, 1);
  const top = rank.roundTopSlots(table);
  if (want === "draw") check(top.length !== 1, `${what}: nobody is shown as the round's one winner (${top.join(", ")})`);
  else check(same(top, [want === "a" ? 1 : 2]), `${what}: the round's winner is shown (${top.join(", ")})`);
  for (const [where, got] of Object.entries(said)) check(got === want, `${what}: ${where} (${got}, not ${want})`);

  // A Placings room dealt since 25 Dec 2026 (placeRev 2): the same order; only a score of 0 has no place, as in any round.
  const seats = [1, 2, 3].map((n) => stampPlaceSeats(stampTieRev({ type: "blockzone", seed: n } as unknown as PuzzleData), 2));
  const placed = roundPlacingsOf(rows, [{ slot: 1 }, { slot: 2 }], 1, roomTieRounds(seats as never));
  const [p, q] = [placed.get(1)!, placed.get(2)!];
  if (x.score > 0 && y.score > 0) check(told(p.points - q.points) === want, `${what}: placeRev 2's points (${p.points}, ${q.points})`);
  else check(p.points === 0 && q.points === 0, `${what}: placeRev 2 gives a score of 0 nothing, as in every other round (${p.points}, ${q.points})`);
}

/* Matches: an early clinch, the settled result, its history and the feed. */
{
  const both = (list: readonly (readonly [readonly [number, number], number | null])[]) => list.flatMap(([own, winner], i) => rowsOf(own, winner, i + 1));
  const gamesOf = (rows: RoundResultRow[], n: number): GameScores[] => Array.from({ length: n }, (_, i) => {
    const [a, b] = [1, 2].map((slot) => rows.find((r) => r.player_slot === slot && r.round_number === i + 1)!);
    return { a: a!.score, b: b!.score, aTimeMs: 0, bTimeMs: 0, ...gamePlaces(a!.extra, b!.extra) };
  });
  const swept = both([[[120, 120], 0], [[0, 0], 0]]);
  check(matchClinched(gamesOf(swept, 2), 3), "clinch: two wins on level scores end a best of three");
  const drawn = both([[[120, 40], null], [[150, 30], null]]);
  check(!matchClinched(gamesOf(drawn, 2), 3), "clinch: two drawn games don't, whatever they scored");
  const outcome = matchOutcome(gamesOf(drawn, 2));
  check(outcome.winsA === 0 && outcome.winsB === 0, `count: drawn games are nobody's (${outcome.winsA}, ${outcome.winsB})`);
  check(same(gamesWonInRoom(swept, 1, 2, 2), { a: 2, b: 0 }), "count: the room's header agrees");

  const { buildMatchResult } = await import("../src/lib/rated/rated.server");
  const puzzles = [1, 2, 3].map((seed) => ({ type: "blockzone", seed, liveField: { id: "blockzone", rev: 1 } }) as unknown as PuzzleData);
  const three = both([[[120, 120], 1], [[90, 120], null], [[0, 0], 1]]);
  const settled = buildMatchResult({
    match: { id: "00000000-0000-4000-8000-0000000000aa", kind: "live", format: "bo3", choice: "mixed", rematch_of: null, finished_at: null } as never,
    players: [A, B].map((user_id, i) => ({ user_id, slot: i + 1, rating_before: 1000, placement: false })) as never,
    puzzles, results: three, finishedAt: new Date().toISOString(),
  });
  check(settled.winner === "b" && same(settled.games.map((g) => g.winner), ["b", "draw", "b"]) && same(settled.players.map((p) => p.gamesWon), [0, 2]), `rated: the settled match counts what the matches said (${settled.games.map((g) => g.winner).join(", ")}; ${settled.players.map((p) => p.gamesWon).join("-")})`);
  const { arenaGames, loadTimeHelper } = await import("../src/lib/tournaments/tournaments.server");
  await loadTimeHelper();
  check(same(arenaGames(puzzles, three).map(gameWinner), ["b", "draw", "b"]), "tournaments: the same games");

  // A draft match's early end, in both rules of a Placings room.
  const { draftMatchClinched } = await import("../src/lib/duel/roomFormats/draft.server");
  const client = (rows: RoundResultRow[]) => {
    const query: Record<string, unknown> = { then: (ok: (v: unknown) => void) => ok({ data: rows, error: null }) };
    for (const f of ["select", "eq", "order", "in", "lte", "range", "limit"]) query[f] = () => query;
    return { from: () => query } as never;
  };
  const format = { draft: { pool: [], seats: [1, 2] } };
  const ends = async (list: Parameters<typeof both>[0], rev2: boolean): Promise<string> => {
    const { draftStateOf } = await import("../src/lib/duel/roomFormats/draft");
    if (!draftStateOf(format as never)) return "not a draft";
    const pubs = rev2 ? puzzles.map((p) => stampPlaceSeats(stampTieRev(p), 2)) : puzzles;
    return String(await draftMatchClinched(client(both(list)), { id: "x", round_count: 3, format_state: format, puzzles_public: pubs } as never, 2));
  };
  for (const rev2 of [false, true]) {
    const name = rev2 ? "draft, placeRev 2" : "draft";
    const got = [await ends([[[120, 120], 0], [[90, 90], 0]], rev2), await ends([[[120, 40], null], [[150, 30], null]], rev2), await ends([[[120, 120], 0], [[90, 90], 1]], rev2)];
    check(same(got, ["true", "false", "false"]), `${name}: two match wins end it; draws and one each don't (${got.join(", ")})`);
  }
  const zero = [await ends([[[120, 120], 0], [[0, 0], 0]], false), await ends([[[120, 120], 0], [[0, 0], 0]], true)];
  check(same(zero, ["true", "false"]), `draft: and it ends on what its points say: under placeRev 2 a win on 0 has none (${zero.join(", ")})`);

  /* The feed's "2-1", from what the database hands it. */
  const extras = (r: RoundResultRow) => JSON.parse(JSON.stringify(r.extra)) as { live: unknown };
  const game = (i: number) => {
    const [a, b] = [1, 2].map((slot) => three.find((r) => r.player_slot === slot && r.round_number === i)!);
    return { a: b!.score, b: a!.score, ap: null, bp: null, al: extras(b!).live, bl: extras(a!).live };
  };
  const words = matchScore({ forfeit: false, other: { me: false, live: true, name: null, games: [1, 2, 3].map(game) } } as never);
  check(words === "2–0", `feed: the winner's games, as their matches ended (${words})`);

  if (!postgresBin()) {
    if (process.env["CI"]) check(false, "no PostgreSQL programs on the CI runner");
    else console.log("  NOTE no PostgreSQL programs found: the feed's own read not run (CI runs it)");
  } else {
    const db = startLocalDb("live-verdict-");
    try {
      check(db.failed === null, `every migration applies (${db.failed?.file ?? "ok"})`);
      const q = (sql: string): string => {
        const out = db.psql(sql);
        if (!out.ok) throw new Error(`psql: ${out.err}`);
        return out.out;
      };
      const j = (v: unknown): string => `$J$${JSON.stringify(v)}$J$::jsonb`;
      const id = "00000000-0000-4000-8000-0000000000aa";
      const result = { games: [1, 2, 3].map((i) => {
        const [a, b] = [1, 2].map((slot) => three.find((r) => r.player_slot === slot && r.round_number === i)!);
        return { scores: { [A]: a!.score, [B]: b!.score }, gradeExtras: { [A]: a!.extra, [B]: b!.extra } };
      }) };
      q(`INSERT INTO auth.users (id, is_anonymous, email) VALUES ('${A}', false, 'a@example.com'), ('${B}', false, 'b@example.com');
         SELECT public.create_profile('${A}', 'Ann', 3::smallint, DATE '1990-01-01', 'GB'); SELECT public.create_profile('${B}', 'Bea', 3::smallint, DATE '1990-01-01', 'GB');
         SET session_replication_role = replica;
         INSERT INTO rated_matches (match_id, format, choice, uk_day, finished_at, result, outcome) VALUES ('${id}', '{"kind":"duel","bestOf":3}', 'mixed', current_date, now() - interval '1 minute', ${j(result)}, '[]');
         INSERT INTO rated_match_players (match_id, player_id, side, result, counted, moved, finished_at) VALUES ('${id}', '${A}', 'live', 'loss', true, true, now() - interval '1 minute'), ('${id}', '${B}', 'live', 'win', true, true, now() - interval '1 minute');`);
      const read = q(`SELECT jsonb_path_query_first(public.event_feed('${B}', now(), now() - interval '1 day', current_date, current_date, '{}', true, true), '$.**.other.games')`);
      const games = (read ? JSON.parse(read) : []) as unknown[];
      const line = matchScore({ forfeit: false, other: { me: false, live: true, name: null, games } } as never);
      check(games.length === 3 && line === "2–0", `feed: the stored match reads the same (${games.length} games, ${line})`);
    } catch (error) {
      check(false, `threw ${error instanceof Error ? error.stack?.split("\n").slice(0, 3).join(" | ") : String(error)}`);
    } finally {
      db.stop();
    }
  }
}
check.report();
process.exit(0);
