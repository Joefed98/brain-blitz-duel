/**
 * place-seats-check (25 Dec 2026; Joe's answers to the room playthrough's findings 7 to 10,
 * docs/audit-dec24/room-playthrough.md, and to its one limit): what Placings pays in a room dealt with `placeRev: 2` (placeRule.ts).
 *
 *  1. Older rooms: 1,500 seeded `placeRev: 1` rooms, with leavers and missing answers, give the hashes recorded on the code
 *     before this rule (place-rule-rev1.ts). place-rule-check holds the rooms older still.
 *  2. A player leaving never changes points already given (7): by hand, and on 600 seeded rooms against a recount.
 *  3. A round score of 0, no points and no place (10), whether the player played or sent nothing: nobody scoring, one player
 *     scoring, every game's empty answer, races and The Storm, and what the screens say.
 *  4. The phone, the TV, the stored winner, the device's history and the winner reveal's length all read the same points.
 *  5. The real server: a started room carries the stamp and its seats, a real leave moves nobody's points, a rated match
 *     stays on `placeRev: 1`.
 *  6. The wording (8 and 9): a tie split on score never prints as a gap in points; a list of seven never says "7th–7th".
 *
 *   bun scripts/place-seats-check.tsx
 */
import { readFileSync } from "node:fs";

import { gameRecord, placingFor } from "../src/lib/duel/deviceHistory";
import { tieWinnerRecord } from "../src/lib/duel/historyWinner.server";
import { placeFactOf, placeSeatsOf, puzzleUsesPlaceRev, stampPlaceRev, stampPlaceSeats } from "../src/lib/duel/placeRule";
import { shownGain } from "../src/lib/duel/resultPresentation";
import { duelLine, standingsLine } from "../src/lib/duel/resultsCopy";
import { gradeRound } from "../src/lib/duel/roomGrade.server";
import { roundTopSlots } from "../src/lib/duel/roundRank";
import { duelOutcome, duelPlacings, duelRoundPlaces, placingPointsThrough, standings, type Standing } from "../src/lib/duel/scoring";
import { roomTieRounds } from "../src/lib/duel/tieBreak";
import { roundPlaces } from "../src/lib/duel/tieDisplay";
import type { DuelPlayerRow, PuzzleData, RoundResultRow } from "../src/lib/duel/types";
import { winnerRevealMsFor, winnerScene } from "../src/lib/duel/winnerScene";
import { buildTvView } from "../src/lib/tv/tv.server";
import { playerRow, resultRow, rng, roomRow } from "./place-rule-legacy";
import { rev1Digests } from "./place-rule-rev1";
import { lobby, roomCheck, uid, withRoomHarness } from "./room-checks-lib";

const t = roomCheck("place-seats-check", "older rooms score as before; a leaver moves nobody's points; a 0 or no answer earns none; every screen and the server agree; the two wordings.");
const { check, section } = t;
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/* ------------------------------------------------------------------ 1. older rooms */
await section("older rooms", async () => {
  const saved = JSON.parse(readFileSync("scripts/fixtures/place-rule-rev1.json", "utf8")) as { rooms: number; digests: Record<string, string> };
  const now = rev1Digests(saved.rooms);
  check(Object.keys(saved.digests).length === 18 && same(Object.keys(now).sort(), Object.keys(saved.digests).sort()), "older rooms: all eighteen readings are compared");
  for (const [kind, hash] of Object.entries(saved.digests)) check(now[kind] === hash, `older rooms: ${kind} reads exactly as before`);
});

/* ------------------------------------------------------------------ fixtures */
const plain = (rounds: number) => Array.from({ length: rounds }, () => ({ type: "sudoku", timeLimitMs: 90_000, tieRev: 1 }) as unknown as PuzzleData);
const seated = (rounds: number, seats: number) => plain(rounds).map((p) => stampPlaceSeats(p, seats));
const first = (rounds: number) => plain(rounds).map(stampPlaceRev);
const seats = (n: number, left: readonly number[] = []): DuelPlayerRow[] => Array.from({ length: n }, (_, i) => ({ ...playerRow(i + 1), status: left.includes(i + 1) ? "left" : "active" }) as DuelPlayerRow);
/** Rounds of scores by seat; null: no answer. */
const answers = (rounds: (number | null)[][]): RoundResultRow[] =>
  rounds.flatMap((scores, r) => scores.flatMap((score, i) => (score === null ? [] : [resultRow(i + 1, r + 1, score, 10_000, { placeFact: { by: "score", at: null } })])));
const table = (puzzles: PuzzleData[], players: DuelPlayerRow[], results: RoundResultRow[], through = puzzles.length) => standings(players, results, through, undefined, roomTieRounds(puzzles), "placings");
const pointsOf = (rows: readonly Standing[]) => [...rows].sort((a, b) => a.slot - b.slot).map((r) => r.points);

/* ------------------------------------------------------------------ 2. a player leaves (7) */
await section("a player leaves", async () => {
  // Five dealt in: 10, 7, 5, 4, 3. The leader goes after round 1.
  const results = answers([[200, 150, 120, 90, 60], [null, 100, 90, 80, 70]]);
  const one = table(seated(2, 5), seats(5), results, 1);
  check(same(pointsOf(one), [10, 7, 5, 4, 3]), `five dealt in: round 1 pays 10, 7, 5, 4, 3 (${pointsOf(one)})`);
  const after = table(seated(2, 5), seats(5, [1]), results, 1);
  check(same(pointsOf(after), [7, 5, 4, 3]), `the leader leaves: the other four keep 7, 5, 4, 3 (${pointsOf(after)})`);
  check(same([...after].sort((a, b) => a.slot - b.slot).map((r) => r.roundPlace), [2, 3, 4, 5]), "and the places they were given");
  const two = table(seated(2, 5), seats(5, [1]), results);
  check(same(pointsOf(two), [17, 12, 9, 7]), `the next round still pays by the table of five: 10, 7, 5, 4 on top (${pointsOf(two)})`);
  check(two.every((r) => r.points! - r.roundPoints! === after.find((x) => x.slot === r.slot)!.points), "each total is the round before plus the round's own points");
  // A phone holds only the rounds released so far; any one of them says which rule the room is on.
  const held = [...plain(1), ...seated(1, 5)];
  check(same(pointsOf(table(held, seats(5, [1]), results, 1)), [7, 5, 4, 3]), "a phone reads the rule from whichever round it holds");
  // The older rule, unchanged for older rooms: the same leave used to move them.
  const older = [table(first(2), seats(5), results, 1), table(first(2), seats(5, [1]), results, 1)].map(pointsOf);
  check(same(older, [[10, 7, 5, 4, 3], [5, 3, 1, 0]]), `an older room still recounts, as it always has (${older.join(" / ")})`);
  // They answered the round, then left during it: their answer still holds its place.
  const mid = table(seated(1, 5), seats(5, [1]), answers([[200, 150, 120, 90, 60]]));
  check(mid[0]!.roundPlace === 2 && roundTopSlots(mid).length === 0 && roundPlaces(mid).find((r) => r.slot === 2)!.position === 2, "a leaver's answer keeps its place in its round: nobody is told they won it instead");
  check(shownGain(mid[0]!) === "2nd +7", `the round column says what was given (${shownGain(mid[0]!)})`);

  // Seeded rooms, any leavers, against a recount written out here.
  const TABLES: Record<number, number[]> = { 2: [1], 3: [3, 1], 4: [5, 3, 1] };
  const tableOf = (n: number) => TABLES[n] ?? (n <= 8 ? [10, 7, 5, 4, 3, 2, 1] : [15, 12, 10, 8, 6, 5, 4, 3, 2, 1]);
  let [moved, wrong, olderMoved, leaves] = [0, 0, 0, 0];
  for (let seed = 1; seed <= 600; seed++) {
    const r = rng(seed * 31);
    const size = 2 + r.int(15);
    const rounds = r.pick([1, 3, 6]);
    const wentAt = Array.from({ length: size }, () => (r.int(4) === 0 ? r.int(rounds + 1) : rounds));
    if (wentAt.every((w) => w < rounds)) wentAt[0] = rounds;
    const grid = Array.from({ length: rounds }, (_, k) => wentAt.map((w) => (k + 1 > w || r.int(6) === 0 ? null : r.pick([0, 0, 90, 150, 200, r.int(201)]))));
    const rows = answers(grid);
    const recount = (slot: number, through: number) =>
      grid.slice(0, through).reduce((sum, round) => {
        const mine = round[slot - 1];
        return !mine ? sum : sum + (tableOf(size)[round.filter((x) => x !== null && x > mine).length] ?? 0);
      }, 0);
    const puzzles = seated(rounds, size);
    for (let through = 1; through <= rounds; through++) {
      const everyone = table(puzzles, seats(size), rows, through);
      if (everyone.some((row) => row.points !== recount(row.slot, through))) wrong++;
      const gone = wentAt.flatMap((w, i) => (w < rounds ? [i + 1] : []));
      leaves += gone.length;
      const without = table(puzzles, seats(size, gone), rows, through);
      if (without.some((row) => { const was = everyone.find((x) => x.slot === row.slot)!; return was.points !== row.points || was.roundPoints !== row.roundPoints || was.roundPlace !== row.roundPlace; })) moved++;
      const [oldAll, oldWithout] = [table(first(rounds), seats(size), rows, through), table(first(rounds), seats(size, gone), rows, through)];
      if (oldWithout.some((row) => oldAll.find((x) => x.slot === row.slot)!.points !== row.points)) olderMoved++;
    }
  }
  check(wrong === 0, `600 seeded rooms: every total is the recount's (${wrong} differ)`);
  check(leaves > 500 && moved === 0, `600 seeded rooms: ${leaves} leaves move nobody's points, round points or place (${moved} moved)`);
  check(olderMoved > 100, `and the same leaves did move them under the older rule (${olderMoved} tables)`);
});

/* ------------------------------------------------------------------ 3. a score of 0, or no answer (10) */
await section("a score of 0", async () => {
  const none = table(seated(1, 5), seats(5), answers([[null, null, null, null, null]]));
  check(same(pointsOf(none), [0, 0, 0, 0, 0]), `a round nobody answered pays nobody (${pointsOf(none)})`);
  check(none.every((r) => r.roundPlace === undefined && shownGain(r) === "+0"), `and names no place (${shownGain(none[0]!)})`);
  check(same(pointsOf(table(first(1), seats(5), answers([[null, null, null, null, null]]))), [10, 10, 10, 10, 10]), "an older room still pays all five 10, as it always has");
  // Four answered and scored 0; one sent nothing.
  const mixed = table(seated(1, 5), seats(5), answers([[0, 0, null, 0, 0]]));
  check(same(pointsOf(mixed), [0, 0, 0, 0, 0]), `four players score 0 and one sends nothing: nobody earns anything (${pointsOf(mixed)})`);
  check(mixed.every((r) => r.roundPlace === undefined && shownGain(r) === "+0") && roundTopSlots(mixed).length === 0, "none of them has a place, and nobody won the round");
  check(same(pointsOf(table(first(1), seats(5), answers([[0, 0, null, 0, 0]]))), [10, 10, 10, 10, 10]), "an older room still pays all five 10 for it");
  // The playthrough's room of sixteen, round 5: everyone who answered scored 0, an idle phone among them.
  const idle = table(seated(1, 16), seats(16), answers([Array.from({ length: 16 }, (_, i) => (i < 12 ? 0 : null))]));
  check(pointsOf(idle).every((p) => p === 0), "a room of sixteen where everyone who answered scored 0: no 15s");
  const some = table(seated(1, 5), seats(5), answers([[0, 80, null, 0, 40]]));
  check(same(pointsOf(some), [0, 10, 0, 0, 7]), `two score, three don't: 10 and 7, and 0 for the rest, not 5 (${pointsOf(some)})`);
  check(same([...some].sort((a, b) => a.slot - b.slot).map((r) => r.roundPlace ?? null), [null, 1, null, null, 2]), "only the two who scored have a place");
  check(same([...roundPlaces(some)].sort((a, b) => a.slot - b.slot).map((r) => r.position), [3, 1, 3, 3, 2]), "and the rest are listed after them");
  const alone = table(seated(1, 16), seats(16), answers([[null, 1, ...Array.from({ length: 14 }, () => 0)]]));
  check(same(pointsOf(alone), [0, 15, ...Array.from({ length: 14 }, () => 0)]), "one player scores a single point in a room of sixteen: they get 15, the rest 0");
  // A race and The Storm order a round on something other than the score: a 0 still takes no place.
  const by = (rule: "race" | "survival", rows: [number, number | null][]) => rows.map(([score, at], i) => resultRow(i + 1, 1, score, 10_000, { placeFact: { by: rule, at } }));
  check(same(pointsOf(table(seated(1, 3), seats(3), by("race", [[0, null], [120, 60_000], [40, null]]))), [0, 3, 1]), "a race: the one who scored 0 gets nothing");
  check(same(pointsOf(table(seated(1, 3), seats(3), by("survival", [[0, 5_000], [120, 4_000], [40, 3_000]]))), [0, 3, 1]), "The Storm: the same, however long they lasted");

  // Two players: the outcome follows.
  const tie = roomTieRounds(seated(1, 2));
  for (const [what, scores] of [["sent nothing", [30, null]], ["scored 0", [30, 0]]] as const) {
    const duel = answers([[...scores]]);
    check(same(Object.values(duelPlacings(duel, 1, 2, 1, tie)), [1, 0, 1, 0]) && duelOutcome(duel, 1, 2, tie, "placings", 1) === "win", `two players: 30 takes the round from a player who ${what}`);
    check(same(duelRoundPlaces(duel, 1, 2, 1, tie), { mine: 1, theirs: null }), `two players: no place for the player who ${what}`);
  }
  for (const scores of [[null, null], [0, null], [0, 0]]) check(same(Object.values(duelPlacings(answers([scores]), 1, 2, 1, tie)), [0, 0, 0, 0]), `two players on ${scores.map((x) => x ?? "no answer").join(" and ")}: neither earns a point`);

  // Every recorded game through the room's own grader: the stamp changes no grade, and an empty answer earns nothing.
  const { runs } = JSON.parse(readFileSync("scripts/fixtures/replay-runs.json", "utf8")) as { runs: { type: string; puzzle: PuzzleData; answer: string }[] };
  const NOW = 1_700_000_000_000;
  const byType = [...new Map(runs.map((run) => [run.type, run])).values()];
  const grade = (puzzle: PuzzleData, answer: string) => gradeRound(puzzle, { mode: "phase", phase: "puzzle", phaseStartedAt: new Date(NOW - 200_000).toISOString(), nowMs: NOW } as never, answer, 0).graded;
  const wrong: string[] = [];
  const bare = (extra: unknown) => JSON.stringify({ ...(extra as object), placeFact: undefined }, (key, value: unknown) => (/ms$/i.test(key) ? 0 : value));
  for (const run of byType) {
    const [old, blank, played, oldPlayed] = [grade(stampPlaceRev(run.puzzle), ""), grade(stampPlaceSeats(run.puzzle, 4), ""), grade(stampPlaceSeats(run.puzzle, 4), run.answer), grade(stampPlaceRev(run.puzzle), run.answer)];
    const sent = [{ ...resultRow(1, 1, blank.score, 0), extra: blank.extra }, { ...resultRow(2, 1, played.score, 0), extra: played.extra }] as RoundResultRow[];
    const paid = pointsOf(table([stampPlaceSeats({ ...run.puzzle, tieRev: 1 } as unknown as PuzzleData, 4)], seats(4), sent));
    if ((blank.score === 0 && paid[0] !== 0) || (played.score > 0 && paid[1] === 0)) wrong.push(`${run.type}: an empty answer or a real run is paid wrongly (${paid})`);
    if (old.score !== blank.score || bare(old.extra) !== bare(blank.extra)) wrong.push(`${run.type}: the stamp changed an empty answer's grade`);
    if (oldPlayed.score !== played.score || bare(oldPlayed.extra) !== bare(played.extra) || !same(placeFactOf(oldPlayed.extra), placeFactOf(played.extra))) wrong.push(`${run.type}: the stamp changed a real run's grade`);
  }
  check(byType.length > 20 && wrong.length === 0, `${byType.length} games graded: an empty answer earns nothing, a real run is graded and timed as before (${wrong.slice(0, 4).join("; ") || "none wrong"})`);
});

/* ------------------------------------------------------------------ 4. every reader agrees */
await section("every reader agrees", async () => {
  let differ = 0;
  for (let seed = 1; seed <= 150; seed++) {
    const r = rng(seed * 97);
    const size = r.pick([2, 4, 8, 16]);
    const puzzles = seated(3, size);
    const tie = roomTieRounds(puzzles);
    const gone = Array.from({ length: size }, (_, i) => i + 1).filter((slot) => slot > 1 && r.int(5) === 0);
    const people = seats(size, gone);
    const inRoom = people.filter((p) => p.status !== "left");
    const results = answers(Array.from({ length: 3 }, () => Array.from({ length: size }, (_, i) => (r.int(5) === 0 || (gone.includes(i + 1) && r.int(2) === 0) ? null : r.pick([0, 0, 150, 200, r.int(201)])))));
    const room = roomRow({ round_count: 3, current_round: 3, puzzles_public: puzzles, scoring_mode: "placings" });
    const phone = table(puzzles, people, results);
    const points = placingPointsThrough(results, people.map((p) => ({ slot: p.player_slot })), 3, tie);
    const tv = buildTvView(room, people, results, 1_001_000).standings as unknown as { slot: number; points?: number; total: number }[];
    const at = (why: string, ok: boolean) => void (ok || (differ++, differ < 5 && check(false, `room ${seed}: ${why}`)));
    at("placing points", phone.every((row) => points.get(row.slot) === row.points));
    at("the TV", tv.length === phone.length && phone.every((row) => { const seen = tv.find((x) => x.slot === row.slot)!; return (seen.points ?? seen.total) === row.points; }));
    at("the banner's points", phone.every((row) => placingFor(results, inRoom, row.slot, 3, tie) === row.points));
    at("the device's history", phone.every((row) => { const kept = gameRecord(room, people, results, people[row.slot - 1]!) as { placing?: number; points?: number } | null; return !kept || JSON.stringify(kept).includes(`:${row.points}`); }));
    at("the stored winner", inRoom.length < 1 || tieWinnerRecord(room, people, results)?.winner === phone[0]!.name);
    const scene = winnerScene(inRoom, results, 3, "placings", { tie });
    at("the winner scene", same(scene.rows.map((row) => [row.slot, row.points]), phone.map((row) => [row.slot, row.points])));
    at("the reveal's length", winnerRevealMsFor(inRoom, results, 3, "placings", tie) === scene.ms && winnerRevealMsFor(people, results, 3, "placings", tie) === scene.ms);
  }
  check(differ === 0, `150 seeded rooms: the phone, the TV, the stored winner, history and the reveal agree (${differ} differ)`);
  const total = seated(2, 5);
  const scores = answers([[200, 150, 120, null, 60], [null, 100, 90, 80, 70]]);
  const strip = (puzzles: PuzzleData[]) => standings(seats(5, [1]), scores, 2, undefined, roomTieRounds(puzzles), "total");
  check(same(strip(total), strip(first(2))), "a Total score room reads the same on either stamp");
  const src = (file: string) => readFileSync(file, "utf8");
  const page = src("src/routes/duel.$code.tsx");
  check(/winnerRevealMsFor\(roomPlayers, results, [^)]*scoringMode, roomTieRounds\(duel\.puzzles_public\)\)/.test(page) && /winnerRevealMsFor\([^)]*roomScoringMode\(room\), roomTieRounds\(room\.puzzles_public\)\)/.test(src("src/lib/duel/duel.functions.ts")), "the phone and the server time the winner reveal from the same points");
  check(/tieRounds=\{tieRounds\}/.test(page), "the podium's list of rounds reads the room's rule");
});

/* ------------------------------------------------------------------ 5. the real server */
const people = [71, 72, 73, 74, 75].map(uid);
await withRoomHarness(t, "place-seats", people, async (h) => {
  await section("a real room, a real leave", async () => {
    const room = await lobby(h, people[0]!, people.slice(1));
    h.q(`UPDATE public.duels SET scoring_mode = 'placings' WHERE id = '${room.roomId}'`);
    const start = (await h.call(h.duel.startRoomFn, { roomId: room.roomId }, h.token(people[0]!))) as { ok: boolean };
    check(start.ok, "a room of five starts");
    const puzzles = JSON.parse(h.q(`SELECT puzzles_public FROM public.duel_secrets WHERE duel_id = '${room.roomId}'`)) as PuzzleData[];
    check(puzzles.length === 3 && puzzles.every((p) => puzzleUsesPlaceRev(p) && placeSeatsOf(p) === 5 && (p as unknown as { placeRev: number }).placeRev === 2), "every round carries the new stamp and the five it was dealt to");
    // Round 1's stored scores, as the grader stores them.
    [200, 150, 120, 90].forEach((score, i) =>
      h.q(`INSERT INTO public.round_results (duel_id, player_slot, round_number, score, is_correct, ms_remaining, extra) SELECT '${room.roomId}', player_slot, 1, ${score}, true, 1000, '{"placeFact":{"by":"score","at":null}}' FROM public.duel_players WHERE duel_id = '${room.roomId}' AND user_id = '${people[i + 1]}'`),
    );
    const read = () => {
      const rows = <T,>(sql: string) => JSON.parse(h.q(`SELECT coalesce(json_agg(x), '[]') FROM (${sql}) x`)) as T[];
      const seatsNow = rows<DuelPlayerRow>(`SELECT * FROM public.duel_players WHERE duel_id = '${room.roomId}' ORDER BY player_slot`);
      const results = rows<RoundResultRow>(`SELECT * FROM public.round_results WHERE duel_id = '${room.roomId}'`);
      return new Map(standings(seatsNow, results, 1, undefined, roomTieRounds(puzzles), "placings").map((r) => [r.name, r.points]));
    };
    const before = read();
    check(same([...before].map(([, p]) => p), [10, 7, 5, 4, 0]) && before.get("Host") === 0, `round 1 pays 10, 7, 5 and 4, and 0 to the host, who sent nothing (${[...before].map((x) => x.join(" ")).join(", ")})`);
    await h.call(h.duel.leaveRoomFn, { roomId: room.roomId }, h.token(people[1]!));
    const after = read();
    check(after.size === 4 && [...after].every(([name, p]) => before.get(name) === p), `the leader leaves and nobody's points move (${[...after].map((x) => x.join(" ")).join(", ")})`);
  });
  await section("a rated match", async () => {
    const { createClient } = await import("@supabase/supabase-js");
    const client = createClient(h.rest.url, process.env["SUPABASE_SERVICE_ROLE_KEY"]!, { auth: { persistSession: false } }) as never;
    const { createDealtMatchRoom } = await import("../src/lib/rated/rated.server");
    const made = await createDealtMatchRoom(client, { format: "bo3", choice: "arcade", userIds: [people[2]!, people[3]!] }, Date.now());
    const held = JSON.parse(h.q(`SELECT puzzles_public FROM public.duel_secrets WHERE duel_id = '${made.id}'`)) as { placeRev?: number }[];
    check(held.length === 3 && held.every((p) => p.placeRev === 1 && placeSeatsOf(p) === undefined), "a rated match's games stay on the first placing stamp");
  });
});

/* ------------------------------------------------------------------ 6. the wording (8 and 9) */
await section("the wording", async () => {
  const row = (slot: number, position: number, pts: number, total: number, answerMs = 0): Standing =>
    ({ slot, name: `P${slot}`, status: "active", total, points: pts, roundPoints: 0, roundScore: 0, answerMs, position, previousPosition: position }) as unknown as Standing;
  // The playthrough's own: level on 10 points with 4th, 1 behind on the total score.
  const rows = [row(1, 1, 30, 500), row(2, 2, 20, 400), row(3, 3, 12, 300), row(4, 4, 10, 201), row(5, 5, 10, 200)];
  const behind = standingsLine(rows, 5, 3, 6)!;
  check(behind.headline === "Behind P4 on score" && behind.sub === "Level on 10 points", `level with 4th, behind on score: "${behind.headline}" over "${behind.sub}"`);
  const long = standingsLine(rows.map((r) => (r.slot === 4 ? { ...r, name: "A name far too long for one line" } : r)), 5, 3, 6)!;
  check(long.headline === "Behind 4th on score", `a name too long for the line gives the place: "${long.headline}"`);
  const lead = standingsLine([row(1, 1, 10, 201), row(2, 2, 10, 200)], 1, 3, 6)!;
  check(lead.headline === "Ahead of P2 on score" && lead.sub === "Level on 10 points", `1st, level on points: "${lead.headline}" over "${lead.sub}"`);
  const two = [duelLine(row(2, 2, 3, 200), row(1, 1, 3, 201), 3, 6), duelLine(row(1, 1, 3, 201), row(2, 2, 3, 200), 3, 6)];
  check(two[0]!.headline === "Behind P1 on score" && two[1]!.headline === "Ahead of P2 on score", `two players: "${two[0]!.headline}", "${two[1]!.headline}"`);
  const timed = standingsLine([row(1, 1, 10, 200, 1_000), row(2, 2, 10, 200, 2_240)], 2, 3, 6)!;
  check(/ s behind P1$/.test(timed.headline), `level on score as well: the time, as before ("${timed.headline}")`);
  let clash = 0;
  for (let seed = 1; seed <= 400; seed++) {
    const r = rng(seed * 13);
    const n = 2 + r.int(15);
    const all = table(seated(3, n), seats(n), answers(Array.from({ length: 3 }, () => Array.from({ length: n }, () => (r.int(5) === 0 ? null : r.pick([0, 150, 199, 200]))))));
    for (const mine of all) {
      const lines = [standingsLine(all, mine.slot, 3, 6), ...(n === 2 ? [duelLine(mine, all.find((x) => x !== mine)!, 3, 6)] : [])];
      if (lines.some((line) => /\bpoints? (behind|ahead)/.test(line!.headline) && /^Level on/.test(line!.sub))) clash++;
    }
  }
  check(clash === 0, `400 seeded rooms: a gap in points is never printed over "Level on …" (${clash} did)`);

  // The winner scene's note under its six rows.
  const { Window } = await import("happy-dom");
  const win = new Window({ url: "https://joulz.uk/duel/ABCD" });
  for (const key of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "Event", "getComputedStyle", "matchMedia", "requestAnimationFrame", "cancelAnimationFrame", "localStorage", "MutationObserver", "CustomEvent"] as const) {
    const value = (win as unknown as Record<string, unknown>)[key];
    const bind = typeof value === "function" && !/^[A-Z]/.test(key);
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: bind ? (value as (...a: unknown[]) => unknown).bind(win) : value });
  }
  (globalThis as { ResizeObserver?: unknown }).ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  (win as unknown as { HTMLElement: { prototype: { getBoundingClientRect: () => unknown } } }).HTMLElement.prototype.getBoundingClientRect = () => ({ x: 0, y: 0, top: 0, left: 0, right: 375, bottom: 667, width: 375, height: 667 });
  const { act, createElement } = await import("react");
  const { createRoot } = await import("react-dom/client");
  const { WinnerSceneView } = await import("../src/components/moments/show/WinnerScene");
  for (const [n, note] of [[6, null], [7, "7th in the full results"], [8, "7th–8th in the full results"], [16, "7th–16th in the full results"]] as const) {
    const scene = winnerScene(seats(n), answers([Array.from({ length: n }, (_, i) => 200 - i)]), 1, "placings", { tie: roomTieRounds(seated(1, n)) });
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host as unknown as HTMLElement);
    await act(async () => root.render(createElement(WinnerSceneView, { startedAt: Date.now() - 60_000, rows: scene.rows, plan: scene.plan, close: scene.close, mySlot: 1, cardOf: (r: Standing) => ({ kind: "guest" as const, name: r.name }), nameOf: (r: Standing) => r.name } as never)));
    const shown = host.querySelector(".jz-scene-more")?.textContent ?? null;
    check(shown === note, `a room of ${n}: ${shown === null ? "no note" : `"${shown}"`}`);
    await act(async () => root.unmount());
    host.remove();
  }
});

t.finish();
