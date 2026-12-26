/**
 * live-settle-check (live server, docs/live/server-plan.md 2.7): a live match as a round of a room, on a local PostgreSQL 16
 * with every migration (server-fn-harness.ts) and the app's own server functions.
 *
 *  1. The match decides the round: its winner places first in rooms and in ranked, whatever the points
 *     say; and every round without a live match ranks exactly as it did.
 *  2. Tickets: both players get the same terms from what is stored; a decider, a ranked room, the last round (shown
 *     in a party room) and a match that must have a winner say so.
 *  3. The call: a match played by two scripted players is stored once, as one record both rows share, that replays from the
 *     stored puzzle; the room moves on; a second call changes nothing; a void match stores nothing.
 *  4. Refused: unsigned, stale, malformed, altered or for another deal, room or round; a failing database is tried again.
 *  5. A phone can't answer a live round, and still answers an ordinary one.
 *  6. The scores (Joe, 24 Dec 2026): the match's winner is stored with the higher of the two and the loser with the lower, so
 *     in every scoring mode the winner has no fewer points; level, the match breaks the tie in knockout rooms and ranked groups.
 *
 * Without PostgreSQL's programs parts 2 to 5, and 6 in a room, print a NOTE locally and fail on CI.
 *
 *   bun scripts/live-settle-check.ts
 */
import { roundTopSlots, survivalRank } from "../src/lib/duel/roundRank";
import { roundPlacings } from "../src/lib/duel/scoringMode";
import type { PuzzleData, RoundResultRow } from "../src/lib/duel/types";
import type { AnyFieldGame, FieldResult, FieldSetup } from "../src/lib/live/field/game";
import { FieldHost, fieldMatchName } from "../src/lib/live/field/host";
import { decodeFieldRecord, encodeFieldRecord, replayFieldRecord } from "../src/lib/live/field/record";
import { dealtLive, liveDecider, liveFieldOf, liveGraded, liveScores, type LiveFieldExtra } from "../src/lib/live/field/round";
import { settleBody, type FieldSettlement } from "../src/lib/live/field/settle";
import { rallyLiveGame } from "../src/lib/live/games/rally/game";
import { LIVE_SIGNATURE_HEADER, signBody } from "../src/lib/live/match/sign";
import { signLiveTicket, verifyLiveTicket } from "../src/lib/live/match/ticket";
import { matchOutcome } from "../src/lib/rated/matchmaking";
import { checker, same } from "./live-field-prove";
import { MemoryRow, playSim, SIM_SECRET, simRandom } from "./live-field-sim";
import { RallyBot } from "./live-rally-bot";
import { ANON_KEY, callServerFn, installServerFnPlugin, postgresBin, SERVICE_KEY, startLocalDb, startRestServer, userToken, type LocalDb, type RestServer } from "./server-fn-harness";

const check = checker("live-settle-check");
const rally = rallyLiveGame as unknown as AnyFieldGame;
const SETUP: FieldSetup = { level: "normal", decider: false };

/* 1. The match decides the round. */

const ahead: FieldResult = { points: [4, 1], winner: 1, endTick: 1500, left: [0] };
const rowOf = (result: FieldResult, seat: number, round = 1, slot = seat + 1) =>
  ({ player_slot: slot, round_number: round, ms_remaining: 0, ...liveGraded({ id: rally.id, rev: rally.rev }, SETUP, [1, 2], "", result, seat, rally.score(result, seat)) }) as unknown as RoundResultRow;
{
  const top = (rows: RoundResultRow[]): number[] => roundTopSlots(rows.map((r) => ({ slot: r.player_slot, roundScore: r.score, roundSurvived: survivalRank(r) })));
  const places = (rows: RoundResultRow[]): number[] => roundPlacings(rows.map((r) => ({ slot: r.player_slot, score: r.score, survived: survivalRank(r) }))).map((p) => p.place);
  const both = (result: FieldResult) => [rowOf(result, 0), rowOf(result, 1)];
  check(rowOf(ahead, 0).score === 160 && rowOf(ahead, 1).score === 40, "rank: Rally scores 40 a point");
  check(same(top(both(ahead)), [2]) && same(places(both(ahead)), [2, 1]), "rank: a player who left while ahead comes second");
  check(same(top(both({ points: [0, 0], winner: 0, endTick: 0, left: [1] })), [1]), "rank: a win on 0 points (a ranked no-show) is a win");
  const level = both({ points: [2, 2], winner: null, endTick: 3600, left: [] });
  check(same(top(level), [1, 2]) && same(places(level), [1, 1]), "rank: a draw is a draw");
  check(top(both({ points: [0, 0], winner: null, endTick: 3600, left: [] })).length === 0, "rank: and nobody wins a round on 0");

  const { buildMatchResult } = await import("../src/lib/rated/rated.server");
  const { toRatingsResult } = await import("../src/lib/rated/ratingsAdapter.server");
  const { applyMatch, checkMatch, newProfileState } = await import("../src/lib/rated/match");
  const [A, B] = ["00000000-0000-4000-8000-00000000000a", "00000000-0000-4000-8000-00000000000b"];
  const puzzles = [1, 2].map((seed) => dealtLive({ type: "rally", seed, rallyRev: 17 } as unknown as PuzzleData, rally));
  const settled = buildMatchResult({
    match: { id: "00000000-0000-4000-8000-0000000000aa", kind: "live", format: "bo3", choice: "mixed", rematch_of: null, finished_at: null } as never,
    players: [A, B].map((user_id, i) => ({ user_id, slot: i + 1, rating_before: 1000, placement: false })) as never,
    puzzles, results: [rowOf(ahead, 0, 1), rowOf(ahead, 1, 1), rowOf(ahead, 0, 2), rowOf(ahead, 1, 2)], finishedAt: new Date().toISOString(),
  });
  check(settled.winner === "b" && settled.games.every((g) => g.winner === "b"), `ranked: the match's winner wins the game, 80 points to 320 (${settled.winner})`);
  const forRatings = toRatingsResult(settled);
  check(forRatings?.games.every((g) => (g.gradeExtras?.[A!] as { live?: LiveFieldExtra })?.live?.winner === 1) ?? false, "ranked: the ratings are given the match's own result");
  const checked = checkMatch(forRatings, Date.now());
  const pre = { profile: newProfileState(), ratings: {}, recentGames: { puzzles: 0, arcade: 0 }, standing: null };
  const moved = checked.ok ? applyMatch(checked.match, checked.finishedMs, { [A!]: pre, [B!]: pre }, { nowMs: checked.finishedMs, pairCounts: {}, runUsesToday: {}, rematchLosses: {} }) : null;
  const delta = (id: string): number => moved?.players.find((p) => p.change.playerId === id)?.change.changes.find((c) => c.key === "arcade")?.delta ?? 0;
  check(delta(A!) < 0 && delta(B!) > 0, `ranked: and move on it: the player who left loses rating, the other gains (${delta(A!)}, ${delta(B!)}; ${checked.ok ? "ok" : checked.reason})`);
  check(matchOutcome([{ a: 160, b: 40, aTimeMs: 0, bTimeMs: 0, decided: "b" }]).winner === "b" && matchOutcome([{ a: 160, b: 40, aTimeMs: 0, bTimeMs: 0 }]).winner === "a", "ranked: scores decide every other game");

  // Every other round: the ranking as it stood before live matches (roundRank.ts at the gameplay batch), on random rows.
  const below = simRandom(77);
  type Row = { slot: number; score: number; extra: unknown };
  const oldRank = (row: Row): number | undefined => {
    const e = row.extra as { stormRev?: unknown; survived?: unknown } | null;
    if (!e || typeof e !== "object" || typeof e.stormRev !== "number" || e.stormRev !== 2 /* stormRev 3 (26 Dec 2026) places on its score; was < 2 */ || typeof e.survived !== "number") return undefined;
    return row.score > 0 ? e.survived : 0;
  };
  const oldTop = (rows: Row[]): number[] => {
    const r = rows.map((x) => ({ slot: x.slot, score: x.score, survived: oldRank(x) }));
    const survival = r.some((x) => x.survived !== undefined);
    const lead = (a: (typeof r)[number], b: (typeof r)[number]) => (survival ? (a.survived ?? 0) - (b.survived ?? 0) || a.score - b.score : a.score - b.score);
    return r.filter((x) => x.score > 0 && r.every((o) => lead(o, x) <= 0)).map((x) => x.slot);
  };
  let kept = 0;
  for (let i = 0; i < 4000; i++) {
    const storm = below(3);
    const rows: Row[] = Array.from({ length: 2 + below(5) }, (_, slot) => ({
      slot: slot + 1, score: below(4) * 50,
      extra: storm === 0 ? null : storm === 1 ? { parts: {} } : { stormRev: 1 + below(3), survived: below(4) },
    }));
    if (same(oldTop(rows), roundTopSlots(rows.map((r) => ({ slot: r.slot, roundScore: r.score, roundSurvived: survivalRank(r) })))) && rows.every((r) => oldRank(r) === survivalRank(r))) kept++;
  }
  check(kept === 4000, `rank: every other round ranks as before (${kept} of 4000)`);
  check(liveDecider(3, 3, 0) && !liveDecider(2, 3, 0) && !liveDecider(3, 3, 40), "decider: the last round, and level");
  check(liveFieldOf({ type: "rally", seed: 1 } as unknown as PuzzleData) === null, "stamp: an ordinary Rally round isn't live");
}

/* 6. The scores. */

/** A match's two rows as the settle call stores them, on a game that scores what `own` says. */
const swappedRows = (own: readonly [number, number], winner: number | null, round = 1, slots: readonly [number, number] = [1, 2]): RoundResultRow[] => {
  const result: FieldResult = { points: [...own], winner, endTick: 1500, left: [] };
  const scores = liveScores({ score: (r, seat) => r.points[seat]! }, result);
  return slots.map((slot, seat) => ({ player_slot: slot, round_number: round, ms_remaining: 0, reaction_avg_ms: null, ...liveGraded({ id: "x", rev: 1 }, SETUP, [...slots], "", result, seat, scores[seat]!) }) as unknown as RoundResultRow);
};
const scoresOf = (rows: RoundResultRow[]): string => rows.map((r) => r.score).join("-");
{
  // The cases put to Joe, seat 0 first: what each player scored, who won, and what is stored.
  for (const [name, own, winner, want] of [
    ["Rally, Puck Rush: the leader leaves at 4-0", [160, 0], 1, "0-160"],
    ["Blockzone: the player with more points goes out first", [142, 85], 1, "85-142"],
    ["Cue Ball: the leader loses on the black", [150, 20], 1, "20-150"],
    ["Curl Champ: the leader leaves with five stones counting", [0, 200], 0, "200-0"],
    ["the winner already ahead", [200, 40], 0, "200-40"],
    ["level", [200, 200], 1, "200-200"],
    ["a draw with unequal scores: each keeps their own", [90, 120], null, "90-120"],
  ] as const) {
    const rows = swappedRows(own, winner);
    check(scoresOf(rows) === want, `scores: ${name}: ${own.join("-")} is stored as ${want} (${scoresOf(rows)})`);
    check(same(rows.map((r) => (r.extra as unknown as { live: LiveFieldExtra }).live.points), [[...own], [...own]]), `scores: ${name}: the row keeps what each scored`);
  }

  const { roundBreakdown, standings } = await import("../src/lib/duel/scoring");
  for (const [winner, lead] of [[0, 1], [1, -1], [null, 0]] as const)
    check(roundBreakdown(swappedRows([200, 200], winner), 1, 2, 1)[0]!.lead === lead, `scores, level: the final screen's round goes to the match's winner (${winner ?? "drawn"})`);
  const { knockoutOut } = await import("../src/lib/duel/roomFormats/rules");
  const { knockoutTieLine } = await import("../src/lib/duel/roomFormats/knockout");
  const { gamePlacings, standingsAfter } = await import("../src/lib/rated/multi/rules");
  const { multiSettlement } = await import("../src/lib/rated/multi/multiQueue.server");
  const { multiFinalFrom, multiStandingsFrom } = await import("../src/lib/rated/multi/multiView");
  const { liveVerdict } = await import("../src/lib/duel/roundRank");
  const people = (n: number) => Array.from({ length: n }, (_, i) => ({ player_slot: i + 1, display_name: `P${i + 1}`, status: "active" })) as never;

  // Every scoring mode, on 2,000 random matches: the winner never has fewer points, nor a lower place.
  const below = simRandom(91);
  const bad = { total: 0, placings: 0, ranked: 0, place: 0 };
  for (let i = 0; i < 2000; i++) {
    const own = [below(6) * 40, below(6) * 40] as const;
    const winner = below(2);
    const rows = swappedRows(own, winner);
    const [won, lost] = [winner + 1, 2 - winner];
    const total = standings(people(2), rows, 1);
    const placings = standings(people(2), rows, 1, new Map(), undefined, "placings");
    const at = (list: typeof total, slot: number) => list.find((r) => r.slot === slot)!;
    if (at(total, won).total < at(total, lost).total) bad.total++;
    if (at(total, won).position > at(total, lost).position || at(placings, won).position !== 1) bad.place++;
    if (at(placings, won).points! <= at(placings, lost).points!) bad.placings++;
    const group = gamePlacings(4, ["1", "2"], rows.map((r) => ({ seatId: String(r.player_slot), score: r.score, match: liveVerdict(r.extra) })));
    if (group[winner]!.points <= group[1 - winner]!.points) bad.ranked++;
  }
  check(Object.values(bad).every((n) => n === 0), `modes: Total score, Placings and ranked groups, 2,000 random matches: the winner never has fewer points (${JSON.stringify(bad)})`);

  // Level: a knockout room. Two matches of 200-200, won by slots 2 and 3; and slot 5, who had no match.
  const four = [...swappedRows([200, 200], 1, 1, [1, 2]), ...swappedRows([200, 200], 0, 1, [3, 4])];
  const line = four.map((r) => ({ slot: r.player_slot, score: r.score, timeMs: 0, match: liveVerdict(r.extra) }));
  const seeds = Array.from({ length: 40 }, (_, s) => s);
  check(seeds.every((s) => same([...knockoutOut(line, 2, s, 1)].sort(), [1, 4])), "knockout, level: the two who lost their matches go out, whatever the draw");
  check(seeds.every((s) => same(knockoutOut([...line, { slot: 5, score: 200, timeMs: 0 }], 3, s, 1)[2], 5)), "knockout, level: then a player without a match, before the winners");
  check(seeds.every((s) => knockoutOut([...line, { slot: 5, score: 160, timeMs: 0, match: "win" }], 1, s, 1)[0] === 5), "knockout: a match won doesn't save a lower score");
  const drawn = swappedRows([200, 200], null).map((r) => ({ slot: r.player_slot, score: r.score, timeMs: 0, match: liveVerdict(r.extra) }));
  check(new Set(seeds.map((s) => knockoutOut(drawn, 1, s, 1)[0])).size === 2, "knockout, level and the match drawn: the room's draw settles it, as before");
  for (const winner of [0, 1]) {
    const rows = swappedRows([200, 200], winner);
    const table = standings(people(2), rows, 1, new Map(), undefined, "total", new Map([[1, 1], [2, 1]]));
    check(same(table.map((r) => [r.slot, r.position]), [[winner + 1, 1], [2 - winner, 2]]), `knockout, level: out in the same round, the match's winner (slot ${winner + 1}) places higher`);
  }
  const ko = (slot: number, name: string, match: "win" | "loss" | "draw" | null, score = 200) => ({ slot, name, score, total: score, timeMs: 0, match });
  for (const [want, stayed, went] of [
    ["Sam and Priya were level on 200 points. Sam won their match and stays.", [ko(1, "Sam", "win")], [ko(2, "Priya", "loss")]],
    ["Sam, Ali, Priya and Cy were level on 200 points. Sam and Ali won their matches and stay.", [ko(1, "Sam", "win"), ko(3, "Ali", "win")], [ko(2, "Priya", "loss"), ko(4, "Cy", "loss")]],
    ["Sam and Priya were level on 200 points. Priya lost their match and goes out.", [ko(1, "Sam", null)], [ko(2, "Priya", "loss")]],
    ["Sam and Priya were level on 200 points. The room’s draw kept Sam.", [ko(3, "Ali", "win"), ko(1, "Sam", "draw")], [ko(2, "Priya", "draw")]],
  ] as const) {
    const got = knockoutTieLine(stayed, went);
    check(got === want, `knockout: the screen says why: "${want}" (${got})`);
  }

  // Level: a ranked group of four, two matches of 200-200 in game 1 and one of 80-120 won by the 80 in game 2.
  const users = [1, 2, 3, 4].map((n) => `00000000-0000-4000-8000-00000000010${n}`);
  const results = [...four, ...swappedRows([80, 120], 0, 2, [1, 2]), ...swappedRows([40, 0], 0, 2, [3, 4])];
  const settled = multiSettlement({
    match: { id: "00000000-0000-4000-8000-0000000000ab", format: "ffa4", choice: "mixed", rematch_of: null } as never,
    players: users.map((user_id, i) => ({ user_id, slot: i + 1, rating_before: 1200, placement: false })) as never,
    puzzles: [{ type: "rally" }, { type: "rally" }] as never, results, finishedAt: "2026-12-24T12:00:00.000Z",
  });
  // Game 1: slots 2 and 3 share first (5 each), 1 and 4 share third (1 each). Game 2: 1 (120), 2 (80), 3 (40), 4 (0): 5, 3, 1, 0.
  check(same(users.map((u) => settled.placings?.[u]), [2, 1, 3, 4]), `ranked group: the server's places after two games are 2, 1, 3, 4 (${users.map((u) => settled.placings?.[u]).join(", ")})`);
  const view = users.map((userId, i) => ({ userId, slot: i + 1, displayName: `P${i + 1}`, guest: false }));
  const final = multiFinalFrom({ ...settled, players: settled.players.map((p) => ({ ...p })), ratings: null } as never, view, users[0]!)!;
  const between = multiStandingsFrom({ format: "ffa4", players: view, gameTypes: ["rally", "rally"], results, meId: users[0]! })!;
  const points = (rows: readonly { seatId: string; points: number }[]) => [1, 2, 3, 4].map((n) => rows.find((r) => r.seatId === `slot:${n}`)!.points);
  check(same(points(final.rows), [6, 8, 6, 1]) && same(points(between.rows), [6, 8, 6, 1]), `ranked group: the phones' two screens count the same points (${points(final.rows).join(", ")}; ${points(between.rows).join(", ")})`);
  const first = multiStandingsFrom({ format: "ffa4", players: view, gameTypes: ["rally", "rally"], results: four, meId: users[0]! })!;
  check(same([1, 2, 3, 4].map((n) => first.rows.find((r) => r.seatId === `slot:${n}`)!.gamePlace), [3, 1, 1, 3]), "ranked group, level: the two winners share first, the two losers third");

  // Every round without a live match: knockout drops and group places as they were, on random rows.
  let kept = 0;
  for (let i = 0; i < 2000; i++) {
    const rows = Array.from({ length: 4 }, (_, k) => ({ slot: k + 1, score: below(3) * 50, timeMs: i * 4 + k * (1 + below(3)) }));
    const plain = knockoutOut(rows, 2, i, 1);
    const marked = knockoutOut(rows.map((r) => ({ ...r, match: liveVerdict({ parts: {} }) })), 2, i, 1);
    const old = [...rows].sort((a, b) => a.score - b.score || b.timeMs - a.timeMs);
    const clear = new Set(rows.map((r) => `${r.score}:${r.timeMs}`)).size === 4;
    const places = standingsAfter(4, ["1", "2", "3", "4"], [rows.map((r) => ({ seatId: String(r.slot), score: r.score, match: liveVerdict(null) }))]);
    const right = rows.every((r) => places.find((p) => p.seatId === String(r.slot))!.gamePlace === 1 + rows.filter((o) => o.score > r.score).length);
    if (same(plain, marked) && (!clear || same(plain, old.slice(0, 2).map((r) => r.slot))) && right) kept++;
  }
  check(kept === 2000, `every other round: knockout drops and group places as before (${kept} of 2000)`);
}

/* 2 to 6. In a room. */

const quiet = { log: console.log, warn: console.warn, error: console.error };
let db: LocalDb | null = null;
let rest: RestServer | null = null;
if (!postgresBin()) {
  if (process.env["CI"]) check(false, "no PostgreSQL programs on the CI runner");
  else console.log("  NOTE no PostgreSQL programs found: storing a match not run (CI runs it)");
} else {
  try {
    db = startLocalDb("live-settle-");
    check(db.failed === null, `every migration applies (${db.failed?.file ?? "ok"})`);
    rest = await startRestServer(db.socketDir);
    Object.assign(process.env, { SUPABASE_URL: rest.url, SUPABASE_PUBLISHABLE_KEY: ANON_KEY, SUPABASE_SERVICE_ROLE_KEY: SERVICE_KEY });
    await installServerFnPlugin();
    console.log = console.warn = console.error = () => {};
    await inRooms(db);
  } catch (error) {
    check(false, `rooms: threw ${error instanceof Error ? error.stack?.split("\n").slice(0, 3).join(" | ") : String(error)}`);
  } finally {
    Object.assign(console, quiet);
    await rest?.stop();
    db?.stop();
  }
}
check.report();
process.exit(0);

async function inRooms(db: LocalDb): Promise<void> {
  const duel = await import("../src/lib/duel/duel.functions");
  const { liveTicketFn } = await import("../src/lib/live/field/live.functions");
  const { liveTicketFor } = await import("../src/lib/live/field/ticket.server");
  const { handleLiveSettle } = await import("../src/lib/live/field/settle.server");
  const { adminDb } = await import("../src/lib/data/db.server");
  const { splitPuzzle, mergePuzzle } = await import("../src/lib/duel/secrets");
  const { generatePuzzle } = await import("../src/lib/duel/generate.server");
  const { withSeededRandom } = await import("../src/lib/duel/random");
  const { createClient } = await import("@supabase/supabase-js");
  const client = await adminDb();
  const uid = (n: number): string => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
  const [ALI, BO, CY] = [uid(1), uid(2), uid(3)] as [string, string, string];
  const q = (sql: string): string => {
    const out = db.psql(sql);
    if (!out.ok) throw new Error(`psql: ${out.err}`);
    return out.out;
  };
  q(`INSERT INTO auth.users (id) VALUES ('${ALI}'), ('${BO}'), ('${CY}')`);
  const rows = (room: string, round: number) =>
    JSON.parse(q(`SELECT coalesce(json_agg(r ORDER BY r.player_slot), '[]') FROM public.round_results r WHERE duel_id = '${room}' AND round_number = ${round}`)) as RoundResultRow[];
  const phase = (room: string): string => q(`SELECT current_round || ' ' || phase FROM public.duels WHERE id = '${room}'`);

  /** A two-player room in the play of `round`: three rounds of ordinary Rally, the ones in `live` played live. */
  const dealt = [1, 2, 3].map((n) => withSeededRandom(4100 + n, () => generatePuzzle("rally", { bankSeed: 4100 + n })));
  const seedOf = (n: number): number => (dealt[n - 1] as unknown as { seed: number }).seed;
  async function room(round: number, live = [1, 2, 3]): Promise<string> {
    const made = await callServerFn(duel.createRoomFn, { displayName: "Ali" }, userToken(ALI));
    const joined = await callServerFn(duel.joinRoomFn, { roomCode: made.roomCode, displayName: "Bo" }, userToken(BO));
    if (!joined.ok) throw new Error(`join: ${JSON.stringify(joined)}`);
    const halves = dealt.map((p, i) => splitPuzzle(live.includes(i + 1) ? dealtLive(p, rally) : p));
    const json = (v: unknown): string => `$J$${JSON.stringify(v)}$J$::jsonb`;
    q(`UPDATE public.duels SET status = 'in_progress', phase = 'puzzle', current_round = ${round}, round_count = 3, puzzles_public = ${json(halves.map((h) => h.pub))}, phase_started_at = now(), round_started_at = now() WHERE id = '${made.roomId}';
       INSERT INTO public.duel_secrets (duel_id, puzzles_private) VALUES ('${made.roomId}', ${json(halves.map((h) => h.priv))}) ON CONFLICT (duel_id) DO UPDATE SET puzzles_private = EXCLUDED.puzzles_private`);
    return made.roomId as string;
  }
  const open = async (id: string, user: string, round: number, ranked = false, tournament = false) => {
    const out = await liveTicketFor(client, user, id, round, { secret: SIM_SECRET, ranked, tournament, now: Date.now() });
    if (!out.ok) return out.message;
    const read = await verifyLiveTicket(out.ticket, SIM_SECRET, Date.now());
    return read.ok ? { token: out.ticket, ...read.ticket } : read.reason;
  };
  const post = async (body: string, { signature, ...options }: { signature?: string; client?: typeof client; now?: number } = {}): Promise<string> => {
    const request = new Request("https://joulz.uk/api/live/settle", { method: "POST", body, headers: { [LIVE_SIGNATURE_HEADER]: signature ?? (await signBody(body, SIM_SECRET)) } });
    const response = await handleLiveSettle(request, { secret: SIM_SECRET, client, ...options });
    const out = (await response.json()) as { stored: boolean; again?: boolean; why?: string };
    return `${response.status} ${out.stored ? (out.again ? "again" : "stored") : out.why}`;
  };

  /* A match, as the live server ends it. */
  const played = await playSim({ game: rallyLiveGame, bots: [new RallyBot(5, { speed: 14, error: 45 }), new RallyBot(6, { speed: 3, error: 45 })], seed: seedOf(1), links: [{ ms: 20 }, { ms: 60, jitter: 20 }] });
  const match: FieldSettlement = { ...new FieldHost({ secret: SIM_SECRET, store: played.store }).settlement()!, gi: 0, round: 1 };
  const first = await room(1);
  const mine: FieldSettlement = { ...match, room: first };
  const now = Date.now();

  /* 2. Tickets. */
  const [a, b] = [await open(first, ALI, 1), await open(first, BO, 1)];
  if (typeof a === "string" || typeof b === "string") return check(false, `tickets: ${JSON.stringify([a, b])}`);
  check(a.seat === 1 && b.seat === 2 && a.seed === seedOf(1) && a.type === "rallylive" && !a.dark && same(a.field, { decider: false, ranked: false, slots: [1, 2] }), "tickets: each player's own seat, on the stored deal");
  const host = new FieldHost({ secret: SIM_SECRET, store: new MemoryRow() });
  const name = fieldMatchName(first, 0, 1);
  const seats = [await host.admit(a.token, name, now), await host.admit(b.token, name, now)];
  check(same(seats, [{ ok: true, seat: 0 }, { ok: true, seat: 1 }]), `tickets: the live server lets both into one match (${JSON.stringify(seats)})`);
  check(a.exp - a.t0 > (rally.runTicks * 1000) / 60 + 30_000, "tickets: good for the whole round, a restart included");
  check(typeof (await open(first, CY, 1)) === "string" && typeof (await open(first, ALI, 2)) === "string", "tickets: none for an outsider, or another round");
  check(same(await callServerFn(liveTicketFn, { roomId: first, round: 1 }, userToken(ALI)), { ok: false, message: "Live games are off." }), "tickets: the phone's own way to ask is off");
  const last = await room(3);
  const store = (id: string, round: number, result: FieldResult): void => {
    for (const seat of [0, 1]) {
      const g = rowOf(result, seat, round);
      q(`INSERT INTO public.round_results (duel_id, player_slot, round_number, answer, score, is_correct, extra) VALUES ('${id}', ${seat + 1}, ${round}, '', ${g.score}, ${g.is_correct ?? false}, $J$${JSON.stringify(g.extra)}$J$::jsonb)`);
    }
  };
  const terms = async (ranked: boolean) => {
    const t = await open(last, BO, 3, ranked);
    return typeof t === "string" ? t : `${t.dark ? "dark " : ""}${t.field?.decider ? "decider " : ""}${t.field?.ranked ? "ranked" : ""}`.trim();
  };
  check((await terms(false)) === "dark decider", `tickets: a level last round is a decider, and nobody may watch it (${await terms(false)})`);
  store(last, 1, ahead);
  check((await terms(false)) === "dark" && (await terms(true)) === "dark ranked", "tickets: not when somebody leads");
  store(last, 2, { points: [1, 5], winner: 0, endTick: 900, left: [1] });
  check((await terms(true)) === "dark decider ranked", `tickets: ranked counts games won, so one each is level (${await terms(true)})`);

  {
    // Position points: an earlier ordinary round, level on 200 and won on time (placeRule.ts), counts as a round won.
    const timed = await room(3);
    const put = (round: number, ats: readonly [number, number]): void => {
      for (const seat of [0, 1])
        q(`INSERT INTO public.round_results (duel_id, player_slot, round_number, answer, score, is_correct, extra) VALUES ('${timed}', ${seat + 1}, ${round}, '', 200, true, '{"placeFact":{"by":"score","at":${ats[seat]}}}'::jsonb)`);
    };
    const decider = async (mode: string): Promise<string> => {
      q(`UPDATE public.duels SET scoring_mode = '${mode}' WHERE id = '${timed}'`);
      const t = await open(timed, ALI, 3);
      return typeof t === "string" ? t : String(t.field?.decider);
    };
    put(1, [9_000, 12_000]);
    const one = [await decider("placings"), await decider("total")];
    put(2, [15_000, 11_000]);
    const each = [await decider("placings"), await decider("total")];
    check(same([one, each], [["false", "true"], ["true", "true"]]), `tickets: a round won on time counts towards a decider in a position points room (${JSON.stringify([one, each])})`);
  }

  {
    // A party room shows its last round unless its host turned that off (Joe, 25 Dec 2026); a ranked or tournament one never does.
    const party = await room(3);
    const watch = async (tokens: readonly string[], ranked = false, tournament = false): Promise<string> => {
      q(`UPDATE public.duels SET selected_categories = selected_categories || '${JSON.stringify(tokens)}'::jsonb WHERE id = '${party}'`);
      const [t, u] = [await open(party, ALI, 3, ranked, tournament), await open(party, BO, 3, ranked, tournament)];
      if (typeof t === "string" || typeof u === "string") return `no ticket: ${JSON.stringify([t, u])}`;
      const table = new FieldHost({ secret: SIM_SECRET, store: new MemoryRow() });
      const at = fieldMatchName(party, 0, 3);
      const both = [await table.admit(t.token, at, Date.now()), await table.admit(u.token, at, Date.now())];
      if (!both.every((a) => a.ok)) return "the two tickets differ";
      const { token: _token, ...terms } = t;
      const looks = await table.admit(await signLiveTicket({ ...terms, role: "watch" }, SIM_SECRET), at, Date.now());
      return looks.ok ? "shown" : looks.why;
    };
    const hidden = "the last round isn't shown";
    check((await watch([])) === hidden, "last round: hidden in an ordinary room");
    check((await watch(["party:room"])) === "shown", `last round: shown in a party room, both players in one match (${await watch([])})`);
    check((await watch([], true)) === hidden && (await watch([], false, true)) === hidden, "last round: hidden in a ranked or tournament room, whatever its settings say");
    check((await watch(["party:dark"])) === hidden, "last round: hidden in a party room whose host turned it off");
  }

  /* A match that must have a winner: every round of a ranked or knockout one, whatever the score; never a friendly room's. */
  const must = async (id: string, round: number, ranked = false): Promise<string> => {
    const [t, u] = [await open(id, ALI, round, ranked), await open(id, BO, round, ranked)];
    return typeof t === "string" || typeof u === "string" ? "no ticket" : !same(t.field, u.field) ? "they differ" : t.field && "mustWin" in t.field ? String(t.field.mustWin) : "none";
  };
  check((await must(first, 1)) === "none" && (await must(last, 3)) === "none", "must win: not in a friendly room, its last round included");
  check((await must(first, 1, true)) === "true" && (await must(last, 3, true)) === "true", "must win: in every round of a ranked match");
  const [knock, cup] = [await room(1), await room(1)];
  q(`UPDATE public.duels SET format_state = '{"knockout":{"out":[]}}'::jsonb WHERE id = '${knock}'`);
  check((await must(knock, 1)) === "true", "must win: in a knockout room");
  const event = "championship:2026-12";
  q(`INSERT INTO public.tournament_events (id, kind, title, pick, starts_at, ends_at) VALUES ('${event}', 'championship', 'Test', 'mixed', now(), now() + interval '1 day')`);
  for (const [stage, want] of [["knockout", "true"], ["third_place", "true"], ["swiss", "none"]] as const) {
    q(`DELETE FROM public.tournament_matches WHERE event_id = '${event}'; INSERT INTO public.tournament_matches (event_id, stage, round, slot, player_a, player_b, status, duel_id) VALUES ('${event}', '${stage}', 1, 0, '${ALI}', '${BO}', 'playing', '${cup}')`);
    const got = await must(cup, 1);
    check(got === want, `must win: a tournament's ${stage} match: ${want} (${got})`);
  }
  {
    // Carried by the settle call into the stored round, and refused in any other form.
    const id = await room(1);
    const said = await post(settleBody({ ...mine, room: id, setup: { ...mine.setup, mustWin: true } }, now));
    const kept = rows(id, 1).map((r) => (r.extra as unknown as { live: LiveFieldExtra }).live.setup);
    check(said === "200 stored" && same(kept, [{ ...SETUP, mustWin: true }, { ...SETUP, mustWin: true }]), `must win: stored with the round, for the replay (${said}, ${JSON.stringify(kept)})`);
    const odd = await post(settleBody({ ...mine, room: id, setup: { ...mine.setup, mustWin: false as never } }, now));
    check(odd === "400 not a live match", `must win: true or nothing in the settle call (${odd})`);
  }

  /* 5. A phone can't answer it. */
  const submit = (id: string, round: number) => callServerFn(duel.submitAnswerFn, { roomId: id, roundNumber: round, answer: match.record, msRemaining: 0 }, userToken(ALI));
  const sent = await submit(first, 1);
  check(sent.ok === false && rows(first, 1).length === 0, `phones: an answer to a live round is refused and nothing is stored (${JSON.stringify(sent)})`);
  const plain = await room(1, [2]);
  check((await submit(plain, 1)).ok === true && rows(plain, 1).length === 1 && !(rows(plain, 1)[0]!.extra as { live?: unknown } | null)?.live, "phones: an ordinary round is answered as ever");

  /* 4. Refused. */
  const good = settleBody(mine, now);
  const refusals: [string, Promise<string>][] = [
    ["401 not signed", post(good, { signature: "x" })],
    ["401 not signed", signBody(good, "another-secret-0123456789abcdef-xyz").then((signature) => post(good, { signature }))],
    ["401 an old call", post(settleBody(mine, now - 6 * 60_000))],
    ["400 not a live match", post("{}")],
    ["400 not a live match", post(JSON.stringify({ ...JSON.parse(good), slots: [1, 1] }))],
    ["200 no such room", post(settleBody({ ...mine, room: uid(77) }, now))],
    ["200 the round is over", post(settleBody({ ...mine, round: 2 }, now))],
    ["200 the round is over", post(settleBody({ ...mine, gi: 1 }, now))],
    ["200 another deal", post(settleBody({ ...mine, seed: mine.seed + 1 }, now))],
    ["200 another deal", post(settleBody({ ...mine, setup: { ...mine.setup, level: "hard" } }, now))],
    ["200 not that live game's round", post(settleBody({ ...mine, rev: 2 }, now))],
    ["200 not that live game's round", post(settleBody({ ...mine, room: plain }, now))],
    ["200 a player who isn't in the room", post(settleBody({ ...mine, slots: [1, 9] }, now))],
  ];
  for (const [want, got] of refusals) check((await got) === want, `refused: "${want}" (${await got})`);
  const parts = decodeFieldRecord(mine.record!)!;
  const forged = encodeFieldRecord({ ...parts, points: [0, 5] });
  check(/^200 the record does not replay/.test(await post(settleBody({ ...mine, record: forged }, now))), "refused: a record whose points were changed");
  const down = createClient("http://127.0.0.1:1", SERVICE_KEY, { auth: { persistSession: false } }) as unknown as typeof client;
  check((await post(good, { client: down })) === "500 try again", "refused: a database that doesn't answer is worth another call");
  check(rows(first, 1).length === 0 && phase(first) === "1 puzzle", "refused: none of them stored or moved anything");

  /* 3. Stored. */
  // The claimed result is never believed: it says the other player won, and the replay decides.
  const lying = settleBody({ ...mine, result: { ...mine.result!, winner: 1 - mine.result!.winner! } }, now);
  check((await post(lying)) === "200 stored", "stored: the match is taken");
  const both = rows(first, 1);
  const { result } = played.row.done!;
  check(both.length === 2 && both[0]!.answer === mine.record && both[1]!.answer === mine.record, "stored: one row each, sharing one record");
  check(same(both.map((r) => r.score), result!.points.map((p) => 40 * p)) && both.every((r) => r.is_correct === (result!.winner === r.player_slot - 1)), `stored: 40 a point, and the match's winner (${both.map((r) => r.score).join("-")})`);
  const pub = JSON.parse(q(`SELECT puzzles_public -> 0 FROM public.duels WHERE id = '${first}'`)) as PuzzleData;
  const priv = JSON.parse(q(`SELECT puzzles_private -> 0 FROM public.duel_secrets WHERE duel_id = '${first}'`)) as Record<string, unknown>;
  const puzzle = mergePuzzle(pub, priv) as unknown as { seed: number };
  for (const row of both) {
    const { live } = row.extra as unknown as { live: LiveFieldExtra };
    const replay = replayFieldRecord(rally, puzzle.seed, live.setup, row.answer!);
    const again = liveGraded({ id: live.id, rev: live.rev }, live.setup, live.slots, row.answer!, replay.result, live.seat, rally.score(replay.result, live.seat));
    check(!replay.flagged && again.score === row.score && same(Object.entries(again.extra as object).sort(), Object.entries({ live: { ...(again.extra as { live: object }).live, ...live } }).sort()), `stored: slot ${row.player_slot}'s row replays from the stored puzzle to itself`);
  }
  check(phase(first) === "1 reveal" && q(`SELECT reason FROM public.room_events WHERE duel_id = '${first}' AND event = 'round_ended'`) === "all_answered", `stored: the room moves on as when everybody has answered (${phase(first)})`);
  check((await post(good)) === "200 again" && same(rows(first, 1), both), "stored: a second call changes nothing");
  const racing = await room(1);
  const race = await Promise.all([1, 2, 3].map(() => post(settleBody({ ...mine, room: racing }, now))));
  check(rows(racing, 1).length === 2 && race.filter((r) => r === "200 stored").length === 1 && race.every((r) => /stored|again|over/.test(r)), `stored: three calls at once store it once (${race.join(", ")})`);

  /* 6. The scores, stored. */
  // Seat 0 leads and leaves for good: the match goes to seat 1, and so does the higher score.
  const quitter = await (async () => {
    for (const at of [20_000, 26_000, 32_000, 38_000, 44_000]) {
      const sim = await playSim({ game: rallyLiveGame, bots: [new RallyBot(5, { speed: 14, error: 45 }), new RallyBot(6, { speed: 3, error: 45 })], seed: seedOf(1), links: [{ ms: 20 }, { ms: 30 }], events: [{ at, seat: 0, forMs: 500_000 }] });
      const end = sim.row.done?.result;
      if (end?.left.join() === "0" && end.points[0]! > end.points[1]!) return sim;
    }
    return null;
  })();
  check(quitter !== null, "scores: a scripted player leaves while ahead");
  if (quitter) {
    const won = await room(1);
    const own = quitter.row.done!.result!.points.map((p) => 40 * p);
    const said = await post(settleBody({ ...new FieldHost({ secret: SIM_SECRET, store: quitter.store }).settlement()!, gi: 0, round: 1, room: won }, now));
    const [left, stayed] = rows(won, 1) as [RoundResultRow, RoundResultRow];
    check(said === "200 stored" && left.score === own[1] && stayed.score === own[0] && stayed.is_correct === true && left.is_correct === false, `scores: a leaver ahead ${own.join("-")} is stored as ${own[1]}-${own[0]} (${said}, ${left.score}-${stayed.score})`);
    const replay = replayFieldRecord(rally, seedOf(1), SETUP, stayed.answer!);
    check(!replay.flagged && left.answer === stayed.answer && same(replay.result.points.map((p) => 40 * p), own) && same(liveScores(rally, replay.result), [left.score, stayed.score]), "scores: the record still says what each scored, and replays to the stored scores");
  }

  // Level in a knockout room: the drop the server writes, from the stored rows.
  const { knockoutDropAfter } = await import("../src/lib/duel/roomFormats/extras.server");
  const dropped = async (winner: number | null): Promise<string> => {
    const id = await room(3);
    for (const r of swappedRows([200, 200], winner, 3))
      q(`INSERT INTO public.round_results (duel_id, player_slot, round_number, answer, score, is_correct, extra) VALUES ('${id}', ${r.player_slot}, 3, '', ${r.score}, true, $J$${JSON.stringify(r.extra)}$J$::jsonb)`);
    q(`UPDATE public.duels SET phase = 'result', format_state = '{"knockout":{"out":[]}}'::jsonb WHERE id = '${id}'`);
    const wrote = await knockoutDropAfter(client, id, 3);
    return wrote ? q(`SELECT format_state -> 'knockout' -> 'out' -> 0 ->> 'slot' FROM public.duels WHERE id = '${id}'`) : "nothing";
  };
  const drops = [await dropped(0), await dropped(1)];
  check(same(drops, ["2", "1"]), `knockout, level, in a room: the match's loser goes out, whichever seat (${drops.join(", ")})`);

  const empty = await room(1);
  check(/^200 void/.test(await post(settleBody({ ...mine, room: empty, record: null, result: null }, now))) && rows(empty, 1).length === 0 && phase(empty) === "1 reveal", "void: nobody scores, and the room moves on");
}
