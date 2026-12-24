/**
 * place-rule-check (24 Dec 2026; docs/gameplay/platform-rules.md "Competition and endings"): who places ahead in a round
 * of a room dealt from now on (src/lib/duel/placeRule.ts, `placeRev: 1`), and that no older room moves.
 *
 *  1. Older rooms: 1,500 seeded rooms with no stamp, read through every function that places a round, a room or a rated
 *     match, give the hashes recorded on the code before the rule (place-rule-legacy.ts): points, standings, the stored
 *     winner, round places and order, the clean sweep, the replay's pick, the winner scene, the TV and rated.
 *  2. The rules, case by case: the earlier 200, level below 200, a timed finish, races, The Storm, 0s, and rated agreeing.
 *  3. Real runs: every stored replay run graded with and without the stamp (part 2 of the check; the score and the rest
 *     of the grade never change), races timed at their finish, and only a 200, a race or a timed finish carrying a time.
 *  4. The real server: a started room's rounds are all stamped, the room's grader stores the fact, and a rated room reads
 *     as Total score on the server and the TV whatever its column says.
 *
 *   bun scripts/place-rule-check.ts
 */
import { readFileSync } from "node:fs";

import { placeAhead, placeFactOf, puzzleUsesPlaceRev, stampPlaceRev, type PlaceFact } from "../src/lib/duel/placeRule";
import { isRaceRound, placeFactFor, TIMED_FINISHES } from "../src/lib/duel/placeFact.server";
import { roundResultOrder } from "../src/lib/duel/resultPresentation";
import { gradeRound } from "../src/lib/duel/roomGrade.server";
import { placedOffScore, roundTopSlots } from "../src/lib/duel/roundRank";
import { placingPointsThrough, roundBreakdown, standings } from "../src/lib/duel/scoring";
import { roomScoringMode } from "../src/lib/duel/scoringMode";
import { roundPlaces } from "../src/lib/duel/tieDisplay";
import type { PuzzleData } from "../src/lib/duel/types";
import { winnerScene } from "../src/lib/duel/winnerScene";
import { cleanSweepSlot } from "../src/lib/fx/roomVoices";
import { checkMatch } from "../src/lib/rated/match";
import { gamePlaces, gameVersionOf, gameWinner, matchClinched, type GameScores } from "../src/lib/rated/matchmaking";
import { gamePlacings } from "../src/lib/rated/multi/rules";
import { roundWinnerSlot } from "../src/lib/replay/pick";
import { legacyDigests, playerRow, resultRow } from "./place-rule-legacy";
import { lobby, roomCheck, uid, withRoomHarness } from "./room-checks-lib";

const t = roomCheck("place-rule-check", "older rooms read exactly as before the placing rule; new rooms place by it; the server stamps and stores it; a rated room is always Total score.");
const { check, section } = t;

/* ------------------------------------------------------------------ 1. older rooms */
await section("older rooms", async () => {
  const saved = JSON.parse(readFileSync("scripts/fixtures/place-rule-legacy.json", "utf8")) as { rooms: number; digests: Record<string, string> };
  const now = legacyDigests(saved.rooms);
  check(Object.keys(saved.digests).length === 20 && Object.keys(now).length === 20, "older rooms: all twenty readings are compared");
  for (const [kind, hash] of Object.entries(saved.digests)) check(now[kind] === hash, `older rooms: ${kind} reads exactly as before the rule`);
});

/* ------------------------------------------------------------------ 2. the rules */
type Row = [score: number, by?: PlaceFact["by"], at?: number | null];
const rowsOf = (rows: Row[]) => rows.map(([score, by, at], i) => resultRow(i + 1, 1, score, 10_000, by ? { placeFact: { by, at: at ?? null } } : null));
/** One round's places, "1,2,3" by seat, after checking every reader of the round agrees with them. */
function places(rows: Row[], what: string): string {
  const results = rowsOf(rows);
  const players = rows.map((_, i) => playerRow(i + 1));
  const table = standings(players, results, 1, undefined, undefined, "placings");
  const place = new Map(table.map((r) => [r.slot, r.roundPlace!]));
  const out = players.map((p) => place.get(p.player_slot)).join(",");
  // Phones' clocks that say the opposite: they must never split anything here.
  const times = new Map(rows.map((_, i) => [i + 1, 90_000 - i * 1_000]));
  const shown = roundPlaces(table, times);
  check(players.every((p) => shown.find((s) => s.slot === p.player_slot)!.position === place.get(p.player_slot)), `${what}: the round results screen shows the places the points were given for`);
  const order = roundResultOrder([...table], times).map((r) => place.get(r.slot)!);
  check(order.every((p, i) => i === 0 || p >= order[i - 1]!), `${what}: and lists them in that order`);
  const best = players.filter((p) => place.get(p.player_slot) === 1 && rows[p.player_slot - 1]![0] > 0).map((p) => p.player_slot);
  check(roundTopSlots(table).sort().join() === best.join(), `${what}: the round's winner is whoever placed 1st`);
  if (best.length) check(best.includes(roundWinnerSlot(players, results, 1)!), `${what}: the replay shown is a winner's`);
  check(cleanSweepSlot([...results, ...results.map((r) => ({ ...r, round_number: 2 }))], 2) === (best.length === 1 ? best[0]! : null), `${what}: a sweep needs the round won outright`);
  if (rows.length === 2) {
    const lead = roundBreakdown(results, 1, 2, 1)[0]!.lead!;
    const want = place.get(1) === place.get(2) ? 0 : place.get(1)! < place.get(2)! ? 1 : -1;
    check(lead === want, `${what}: the two-player result marks the same winner`);
    // Rated 1v1: the shown result, the clinch and the ratings' own reading.
    const extras = results.map((r) => r.extra);
    const game: GameScores = { a: rows[0]![0], b: rows[1]![0], aTimeMs: 90_000, bTimeMs: 1_000, ...gamePlaces(extras[0], extras[1]) };
    check(gameWinner(game) === (want > 0 ? "a" : want < 0 ? "b" : "draw"), `${what}: a rated game goes the same way`);
    check(matchClinched([game, game], 3) === (want !== 0), `${what}: and a best of 3 stops after two of them only when they were won`);
    const [a, b] = [uid(1), uid(2)];
    const g = { type: "sudoku", pool: "puzzles", category: "logic", version: "classic", signature: "", scores: { [a]: game.a, [b]: game.b }, gradeExtras: { [a]: extras[0], [b]: extras[1] } };
    const rated = (games: number) => checkMatch({ matchId: uid(9), choice: "mixed", format: { kind: "duel", bestOf: 3 }, players: [{ playerId: a, side: "live" }, { playerId: b, side: "live" }], games: Array.from({ length: games }, () => g) }, 1_000_000);
    check(rated(2).ok === (want !== 0) && rated(3).ok === (want === 0), `${what}: and the ratings accept exactly the match the room played`);
  } else if (rows.length === 4) {
    const seats = players.map((p) => p.id);
    const four = gamePlacings(4, seats, rows.map(([score], i) => ({ seatId: seats[i]!, score, place: placeFactOf(results[i]!.extra) })));
    check(four.map((r) => r.place).join() === out, `${what}: a rated 4-player game places the same`);
  }
  return out;
}
const rule = (what: string, rows: Row[], want: string) => {
  const got = places(rows, what);
  check(got === want, `${what}: places ${want} (${got})`);
};
await section("the rules", async () => {
  rule("two 200s, the first at 20 s", [[200, "score", 30_000], [200, "score", 20_000]], "2,1");
  rule("two 200s at the same verified time", [[200, "score", 20_000], [200, "score", 20_000]], "1,1");
  rule("two 200s with no time (an average, not a clock)", [[200, "score"], [200, "score"]], "1,1");
  rule("a higher score beats an earlier finish", [[160, "score", 5_000], [170, "score", 80_000]], "2,1");
  rule("level on 120, no finish", [[120, "score"], [120, "score"]], "1,1");
  rule("level on 170, both finished a timed objective", [[170, "score", 40_000], [170, "score", 30_000]], "2,1");
  rule("level on 170, only one finished it", [[170, "score", 40_000], [170, "score"]], "1,1");
  rule("four players: 200s in order, then a shared place", [[200, "score", 9_000], [150, "score"], [200, "score", 8_000], [150, "score"]], "2,3,1,3");
  rule("a race: the earlier finish wins on a lower score", [[180, "race", 50_000], [190, "race", 60_000]], "1,2");
  rule("a race: equal times share the place", [[180, "race", 50_000], [180, "race", 50_000]], "1,1");
  rule("a race: finishers, then the unfinished by how far they got, then no answer", [[90, "race"], [150, "race", 70_000], [0], [110, "race"]], "3,1,4,2");
  rule("a race nobody finished, level", [[90, "race"], [90, "race"]], "1,1");
  rule("The Storm: the longer survival, whatever the score", [[100, "survival", 5_400], [140, "survival", 3_000]], "1,2");
  rule("The Storm: level survival and score", [[100, "survival", 5_400], [100, "survival", 5_400]], "1,1");
  rule("nobody scored", [[0, "score"], [0, "score"]], "1,1");
  rule("one player never answered", [[120, "score"], [0]], "1,2");

  const players = [playerRow(1), playerRow(2)];
  const pts = (rows: Row[]) => [...placingPointsThrough(rowsOf(rows), players.map((p) => ({ slot: p.player_slot })), 1).values()].join();
  check(pts([[200, "score", 30_000], [200, "score", 20_000]]) === "0,1" && pts([[200], [200]]) === "1,1", "points: a new room's earlier 200 takes the round; an older room still shares it");
  // Total score rooms add the scores up exactly as before: the rule places rounds only.
  const total = standings(players, rowsOf([[200, "score", 30_000], [200, "score", 20_000]]), 1);
  check(total.every((r) => r.total === 200 && r.points === undefined), "Total score rooms: the totals are the scores, unchanged");
  const rowsFor = (rows: Row[]) => standings(players, rowsOf(rows), 1);
  check(placedOffScore(rowsFor([[200, "score", 1], [200, "score", 2]])) && !placedOffScore(rowsFor([[190, "score"], [180, "score"]])) && !placedOffScore(rowsFor([[190], [190]])), "margins: hidden only where something other than the score decided the round");

  // The winner scene names the podium's winner: here seat 1 has the higher total but was knocked out first.
  const scene = [resultRow(1, 1, 150, 1_000), resultRow(2, 1, 120, 9_000)];
  const knockout = new Map([[1, 1]]);
  const first = (order: Parameters<typeof winnerScene>[4]) => winnerScene(players, scene, 1, "total", order).rows[0]!.slot;
  check(standings(players, scene, 1, undefined, undefined, "total", knockout)[0]!.slot === 2 && first({ knockout }) === 2 && first({}) === 1, "winner scene: given the podium's own order it names the podium's winner");
});

/* ------------------------------------------------------------------ 3. real runs */
await section("real runs", async () => {
  const { runs } = JSON.parse(readFileSync("scripts/fixtures/replay-runs.json", "utf8")) as { runs: { type: string; puzzle: PuzzleData; answer: string }[] };
  const NOW = 1_700_000_000_000;
  const grade = (puzzle: PuzzleData, answer: string) =>
    gradeRound(puzzle, { mode: "phase", phase: "puzzle", phaseStartedAt: new Date(NOW - 200_000).toISOString(), nowMs: NOW } as never, answer, 0).graded;
  // Replay timings are measured, so they differ between any two grades of one run.
  const same = (extra: unknown) => JSON.stringify(extra, (key, value: unknown) => (/ms$/i.test(key) ? 0 : value));
  const wrong: string[] = [];
  const raced = new Set<string>();
  let [full, finished, untimed] = [0, 0, 0];
  const quiet = [console.warn, console.log, console.error];
  console.warn = console.log = console.error = () => {};
  try {
    for (const run of runs) {
      const plain = grade(run.puzzle, run.answer);
      const placed = grade(stampPlaceRev(run.puzzle), run.answer);
      const { placeFact, ...rest } = (placed.extra ?? {}) as Record<string, unknown>;
      const fact = placeFactOf(placed.extra);
      const extra = (plain.extra ?? {}) as Record<string, any>;
      const at = (why: string) => wrong.push(`${run.type}: ${why}`);
      if (placeFactOf(plain.extra)) at("an unstamped grade carries a fact");
      if (!fact || !placeFact) { at("a stamped grade carries none"); continue; }
      if (plain.score !== placed.score || plain.storedMs !== placed.storedMs || same(plain.extra ?? {}) !== same(rest)) at("the stamp changed the grade");
      if (isRaceRound(run.puzzle)) {
        if (fact.by !== "race") at("a race isn't placed as one");
        if (fact.at !== null) raced.add(run.type);
      } else if (fact.by === "survival") continue;
      else if (plain.score === 200) {
        full++;
        const end = extra["diag"]?.replayEndTick;
        if (fact.at === null) at("a 200 has no time");
        else if (typeof end === "number" && fact.at > Math.round((end * 1000) / 60)) at("a 200 is timed after its run ended");
      } else if (fact.at !== null) {
        finished++;
        if (!TIMED_FINISHES.has(run.type) || extra["reveal"]?.outcome !== "finish") at(`${plain.score} carries a time without a timed finish`);
      } else untimed++;
    }
  } finally {
    [console.warn, console.log, console.error] = quiet as [typeof console.warn, typeof console.log, typeof console.error];
  }
  check(wrong.length === 0, `real runs: ${runs.length} graded with and without the stamp, the same but for the fact (${[...new Set(wrong)].slice(0, 5).join("; ") || "none wrong"})`);
  check(raced.size >= 5, `real runs: races timed at the finish (${[...raced].sort().join(", ")})`);
  check(full > 0 && finished > 0 && untimed > 0, `real runs: ${full} timed 200s, ${finished} timed finishes below it, ${untimed} with no time`);

  // Puzzles: the grade's own stored time.
  const puzzle = (type: string) => ({ type, timeLimitMs: 90_000 }) as unknown as PuzzleData;
  const graded = (score: number, storedMs: number, kind = "finish") => ({ score, storedMs, extra: { standard: 1, parts: { kind } } }) as never;
  const time = (type: string, score: number, kind?: string) => placeFactFor(puzzle(type), "", graded(score, 50_000, kind)).at;
  const limit = placeFactFor(puzzle("sudoku"), "", graded(200, 0)).at!;
  check(time("sudoku", 200) === limit - 50_000 && time("sudoku", 170) === limit - 50_000, "puzzles: a 200 and a finish are timed by the clock left");
  check(time("sudoku", 110, "partial") === null, "puzzles: an unfinished board has no time");
  check(["wordhunt", "trio", "wordsearch"].every((type) => time(type, 170) === null && time(type, 200) !== null), "puzzles: games that play on after qualifying have a time only for a 200");
  check(["reaction", "stopwatch"].every((type) => time(type, 200) === null), "puzzles: Flash and Bang On (an average, not a time) draw when level");
  check(placeAhead({ score: 200, place: { by: "score", at: 1 } }, { score: 200 }) === 0, "one side with no time: a draw");
  // The fact's key is its own: Slipstream has long stored a `place` in its grade.
  check(placeFactOf({ place: { by: "race", at: 1 } }) === undefined && placeFactOf({ place: 3 }) === undefined, "an older grade's own fields are never read as the fact");
  check(gameVersionOf({ type: "x", tieRev: 1, placeRev: 1, floodRev: 3 }) === "floodRev=3", "rated: the room's stamp is no part of a game's version, so recorded runs still match");
});

/* ------------------------------------------------------------------ 4. the real server */
const [HOST, GUEST] = [uid(61), uid(62)];
await withRoomHarness(t, "place-rule", [HOST, GUEST], async (h) => {
  await section("a room dealt now", async () => {
    const room = await lobby(h, HOST, [GUEST]);
    const start = (await h.call(h.duel.startRoomFn, { roomId: room.roomId }, h.token(HOST))) as { ok: boolean };
    check(start.ok, "a room starts");
    const held = JSON.parse(h.q(`SELECT puzzles_public FROM public.duel_secrets WHERE duel_id = '${room.roomId}'`)) as unknown[];
    check(held.length === 3 && held.every(puzzleUsesPlaceRev), "every round the server dealt carries the placing stamp");
  });
  await section("a rated room's scoring", async () => {
    const { scoringModeFor } = await import("../src/lib/duel/roomScoring.server");
    const { createClient } = await import("@supabase/supabase-js");
    const client = createClient(h.rest.url, process.env["SUPABASE_SERVICE_ROLE_KEY"]!, { auth: { persistSession: false } }) as never;
    const { createDealtMatchRoom } = await import("../src/lib/rated/rated.server");
    const made = await createDealtMatchRoom(client, { format: "bo3", choice: "arcade", userIds: [HOST, GUEST] }, Date.now());
    const held = JSON.parse(h.q(`SELECT puzzles_public FROM public.duel_secrets WHERE duel_id = '${made.id}'`)) as unknown[];
    check(held.length === 3 && held.every(puzzleUsesPlaceRev), "a rated match's games carry the placing stamp");
    // As the server's older version makes it once the column's default has changed: 'placings'.
    h.q(`UPDATE public.duels SET scoring_mode = 'placings' WHERE id = '${made.id}'`);
    const row = { id: made.id, scoring_mode: "placings" };
    check((await scoringModeFor(client, row)) === "placings", "an ordinary room on position points reads as position points");
    h.q(`INSERT INTO public.mm_matches (id, duel_id, format, choice, kind) VALUES (gen_random_uuid(), '${made.id}', 'bo3', 'arcade', 'live')`);
    check((await scoringModeFor(client, row)) === "total", "a rated match's room reads as Total score on the server, whatever its column says");
    check(roomScoringMode(row, true) === "total" && roomScoringMode(row) === "placings", "and on the phone, once it knows the room's match");
  });
});

/* ------------------------------------------------------------------ the wiring */
const src = (file: string) => readFileSync(file, "utf8");
const page = src("src/routes/duel.$code.tsx");
check(/roomScoringMode\(duel, !!ratedMatchId\)/.test(page) && !/roomScoringMode\(duel\)/.test(page) && /useDeviceRoomRecord\(\{[^}]*rated: !!ratedMatchId/.test(page), "the room page and its history entry read the mode with the room's match");
check(/buildTvView\([^;]*await scoringModeFor\(client, room\)\)/.test(src("src/lib/tv/tv.server.ts")), "the TV reads it through the server's own lookup");
check(/\(await scoringModeFor\(client, room\)\) === "total"\s*\? winnerRevealMsFor\(players, stored \?\? \[\], round\)/.test(src("src/lib/duel/duel.functions.ts")), "so does the winner reveal's length");
// Joe asked for rooms: nothing else is stamped.
for (const file of ["src/lib/duel/generate.server.ts", "src/lib/duel/practice.functions.ts", "src/lib/duel/daily.functions.ts", "src/lib/duel/challenge.functions.ts"])
  check(!/stampPlaceRev/.test(src(file)), `${file.split("/").at(-1)}: Practice, the Daily and challenges deal as before`);

t.finish();
