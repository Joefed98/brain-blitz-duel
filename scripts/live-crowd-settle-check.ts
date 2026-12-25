/**
 * live-crowd-settle-check (docs/live/server-plan.md section 12): a room's match as a round, on a local PostgreSQL 16 with
 * every migration (server-fn-harness.ts) and the app's own server functions.
 *
 *  1. Tickets: every player and the TV get the same terms, each their own seat; none for an outsider, another round, or (the
 *     TV) a dark last round. A party room lets the TV in unless its host turned that off; a rated one never does.
 *  2. The call: a race run by four scripted players is stored once, one row each, graded as ordinary Hundred Metres answers;
 *     the room moves on; a second call changes nothing; a void match stores nothing.
 *  3. Refused: unsigned, stale, malformed, altered, or for another deal, room or round. A failing database is tried again.
 *  4. First across the line wins the round, and the scores are handed out in finishing order: nobody behind has more points
 *     than somebody ahead, a shared place shares the higher, every row still adds up, and the TV shows the final times:
 *     in a last round only once the winner is revealed, or on its results screen in a party room that shows its last round.
 *  5. A phone can't answer such a round itself.
 *
 * Without PostgreSQL's programs this prints a NOTE locally and fails on CI.
 *
 *   bun scripts/live-crowd-settle-check.ts
 */
import { boxValues } from "../src/components/roundEnd/boxValues";
import { roundClockMs } from "../src/lib/duel/buzzer";
import { puzzleTimeLimitMs } from "../src/lib/duel/catalogue";
import { scorePartsText, storedScoreParts } from "../src/lib/duel/puzzleScoreRev";
import { elapsedMs } from "../src/lib/duel/resultPresentation";
import { puzzlePartRows } from "../src/lib/duel/revealBreakdown";
import { STANDARD_FINISH } from "../src/lib/duel/standard/shape";
import { tvRoundScores } from "../src/lib/tv/tv.server";
import { tvMomentOf } from "../src/lib/tv/tvShow";
import { roundTopSlots } from "../src/lib/duel/roundRank";
import { standings } from "../src/lib/duel/scoring";
import type { DuelPlayerRow, PuzzleData, RoundResultRow } from "../src/lib/duel/types";
import type { SprintPuzzleData } from "../src/lib/duel/sprint";
import { generateSprintLive } from "../src/lib/duel/sprint.server";
import { decodeCrowdRecord, encodeCrowdRecord, type AnyCrowdGame } from "../src/lib/live/crowd/game";
import { CrowdHost, type CrowdRow } from "../src/lib/live/crowd/host";
import { verifyCrowdTicket } from "../src/lib/live/crowd/protocol";
import { dealtCrowd } from "../src/lib/live/crowd/round";
import { raceMarks, scoresInOrder } from "../src/lib/live/crowd/scores";
import { crowdSettleBody } from "../src/lib/live/crowd/settle";
import type { CrowdExtra } from "../src/lib/live/crowd/settle.server";
import { sprintDeal, sprintLiveGame, type RaceState } from "../src/lib/live/games/sprint/race";
import { LIVE_SIGNATURE_HEADER, signBody } from "../src/lib/live/match/sign";
import { MemoryCrowd, playCrowd, type SimCrowd } from "./live-crowd-sim";
import { checker, same } from "./live-field-prove";
import { SIM_SECRET, simRandom } from "./live-field-sim";
import { SprintBot, sprintField } from "./live-sprint-bot";
import { ANON_KEY, callServerFn, installServerFnPlugin, postgresBin, SERVICE_KEY, startLocalDb, startRestServer, userToken, type LocalDb } from "./server-fn-harness";

const check = checker("live-crowd-settle-check");
const game = sprintLiveGame as unknown as AnyCrowdGame;
const quiet = { log: console.log, warn: console.warn, error: console.error };
if (!postgresBin()) {
  if (process.env["CI"]) check(false, "no PostgreSQL programs on the CI runner");
  else console.log("  NOTE no PostgreSQL programs found: nothing run (CI runs it)");
} else {
  const db = startLocalDb("live-crowd-");
  let rest: Awaited<ReturnType<typeof startRestServer>> | null = null;
  try {
    check(db.failed === null, `every migration applies (${db.failed?.file ?? "ok"})`);
    rest = await startRestServer(db.socketDir);
    Object.assign(process.env, { SUPABASE_URL: rest.url, SUPABASE_PUBLISHABLE_KEY: ANON_KEY, SUPABASE_SERVICE_ROLE_KEY: SERVICE_KEY });
    await installServerFnPlugin();
    console.log = console.warn = console.error = () => {};
    await inRooms(db);
  } catch (error) {
    check(false, `threw ${error instanceof Error ? error.stack?.split("\n").slice(0, 3).join(" | ") : String(error)}`);
  } finally {
    Object.assign(console, quiet);
    await rest?.stop();
    db.stop();
  }
}
check.report();
process.exit(0);

async function inRooms(db: LocalDb): Promise<void> {
  const duel = await import("../src/lib/duel/duel.functions");
  const { crowdTicketFn } = await import("../src/lib/live/crowd/crowd.functions");
  const { crowdTicketFor } = await import("../src/lib/live/crowd/ticket.server");
  const { handleCrowdSettle } = await import("../src/lib/live/crowd/settle.server");
  const { adminDb } = await import("../src/lib/data/db.server");
  const { splitPuzzle } = await import("../src/lib/duel/secrets");
  const { createClient } = await import("@supabase/supabase-js");
  const client = await adminDb();
  const uid = (n: number): string => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
  const users = [1, 2, 3, 4].map(uid);
  const q = (sql: string): string => {
    const out = db.psql(sql);
    if (!out.ok) throw new Error(`psql: ${out.err}`);
    return out.out;
  };
  q(`INSERT INTO auth.users (id) VALUES ${[...users, uid(9)].map((u) => `('${u}')`).join(", ")}`);
  const rows = (room: string, round: number) =>
    JSON.parse(q(`SELECT coalesce(json_agg(r ORDER BY r.player_slot), '[]') FROM public.round_results r WHERE duel_id = '${room}' AND round_number = ${round}`)) as RoundResultRow[];
  const phase = (room: string): string => q(`SELECT current_round || ' ' || phase FROM public.duels WHERE id = '${room}'`);
  const dealt = [1, 2, 3].map((n) => generateSprintLive(4100 + n));

  /** A room of four in the play of `round`: three rounds of Hundred Metres, those in `live` run together. */
  async function room(round: number, live = [1, 2, 3], extra: string[] = []): Promise<string> {
    const made = await callServerFn(duel.createRoomFn, { displayName: "P1" }, userToken(users[0]!));
    for (const [i, user] of users.slice(1).entries()) {
      const joined = await callServerFn(duel.joinRoomFn, { roomCode: made.roomCode, displayName: `P${i + 2}` }, userToken(user));
      if (!joined.ok) throw new Error(`join: ${JSON.stringify(joined)}`);
    }
    const halves = dealt.map((p, i) => splitPuzzle(live.includes(i + 1) ? dealtCrowd(p as unknown as PuzzleData, game) : (p as unknown as PuzzleData)));
    const json = (v: unknown): string => `$J$${JSON.stringify(v)}$J$::jsonb`;
    q(`UPDATE public.duels SET status = 'in_progress', phase = 'puzzle', current_round = ${round}, round_count = 3, puzzles_public = ${json(halves.map((h) => h.pub))}, phase_started_at = now(), round_started_at = now(), selected_categories = selected_categories || ${json(extra)} WHERE id = '${made.roomId}';
       INSERT INTO public.duel_secrets (duel_id, puzzles_private) VALUES ('${made.roomId}', ${json(halves.map((h) => h.priv))}) ON CONFLICT (duel_id) DO UPDATE SET puzzles_private = EXCLUDED.puzzles_private`);
    return made.roomId as string;
  }
  const open = async (id: string, who: { userId: string } | "tv", round: number, match = false) => {
    const out = await crowdTicketFor(client, who, id, round, { secret: SIM_SECRET, match, now: Date.now() });
    if (!out.ok) return out.message;
    const read = await verifyCrowdTicket(out.ticket, SIM_SECRET, Date.now());
    return read.ok ? { token: out.ticket, ...read.ticket } : read.why;
  };

  /* 1. Tickets */
  const first = await room(1);
  const tickets = await Promise.all([...users.map((userId) => open(first, { userId }, 1)), open(first, "tv", 1)]);
  const host = new CrowdHost({ secret: SIM_SECRET, store: new MemoryCrowd(), games: () => game, now: Date.now() });
  const seats: unknown[] = [];
  for (const t of tickets) seats.push(typeof t === "string" ? t : await host.admit(t.token, `${first}:0:1`, Date.now()).then((a) => (a.ok ? a.seat : a.why)));
  check(same(seats, [0, 1, 2, 3, -1]), `tickets: the live server lets all four and the TV into one match, each in their own seat (${JSON.stringify(seats)})`);
  const one = tickets[0]!;
  check(typeof one !== "string" && same(one.deal, sprintDeal(dealt[0]!)) && one.exp - one.t0 > 60_000 && same(one.slots, [1, 2, 3, 4]) && !one.dark, "tickets: on the stored deal, good for the whole round");
  const none = [await open(first, { userId: uid(9) }, 1), await open(first, { userId: users[0]! }, 2), await open(await room(1, [2]), { userId: users[0]! }, 1)];
  check(none.every((t) => typeof t === "string"), `tickets: none for an outsider, another round or an ordinary round (${none.filter((t) => typeof t === "string").join(" / ")})`);
  check(same(await callServerFn(crowdTicketFn, { roomId: first, round: 1 }, userToken(users[0]!)), { ok: false, message: "Live games are off." }), "tickets: the phone's own way to ask is off");
  const looks = async (extra: string[], match = false): Promise<string> => {
    const id = await room(3, [1, 2, 3], extra);
    const [tv, phone] = [await open(id, "tv", 3, match), await open(id, { userId: users[1]! }, 3, match)];
    return `${typeof tv === "string" ? "no TV" : "TV"}, ${typeof phone === "string" ? "no phone" : phone.dark ? "dark" : "lit"}`;
  };
  check((await looks([])) === "no TV, dark", "last round: nobody may look on in an ordinary room");
  check((await looks(["party:room", "party:dark"])) === "no TV, dark" && (await looks(["party:dark"])) === "no TV, dark", "last round: nor in a party room whose host turned it off");
  check((await looks(["party:room"])) === "TV, lit", "last round: a party room lets the TV in unless told otherwise");
  check((await looks(["party:room"], true)) === "no TV, dark", "last round: never in a rated or tournament room");

  /* 2. Stored */
  const m: SimCrowd<RaceState> = { game: sprintLiveGame, setup: { level: "normal", deal: sprintDeal(dealt[0]!) }, seed: 0, bots: sprintField(4, 3), links: [1, 2, 3, 4].map((i) => ({ ms: 15 * i, jitter: 5 })), arrive: [0, 40, 80, Infinity] };
  const played = await playCrowd(m);
  const now = Date.now();
  const mine: CrowdRow = { ...played.row, room: first, gi: 0, round: 1 };
  const post = async (body: string, { signature, ...options }: { signature?: string; client?: typeof client; now?: number } = {}): Promise<string> => {
    const request = new Request("https://joulz.uk/api/live/crowd", { method: "POST", body, headers: { [LIVE_SIGNATURE_HEADER]: signature ?? (await signBody(body, SIM_SECRET)) } });
    const response = await handleCrowdSettle(request, { secret: SIM_SECRET, client, ...options });
    const out = (await response.json()) as { stored: boolean; again?: boolean; why?: string };
    return `${response.status} ${out.stored ? (out.again ? "again" : "stored") : out.why}`;
  };

  /* 3. Refused */
  const good = crowdSettleBody(mine, now);
  const plain = await room(1, [2]);
  const parts = decodeCrowdRecord(mine.done!.record!)!;
  const cut = encodeCrowdRecord({ ...parts, logs: parts.logs.map((log, seat) => (seat === 1 ? log.slice(0, 20) : log)) });
  for (const [want, got] of [
    ["401 not signed", post(good, { signature: "x" })],
    ["401 an old call", post(crowdSettleBody(mine, now - 6 * 60_000))],
    ["400 not a live match", post("{}")],
    ["400 not a live match", post(JSON.stringify({ ...JSON.parse(good), setup: { level: "normal", deal: ["x"] } }))],
    ["200 no such room", post(crowdSettleBody({ ...mine, room: uid(77) }, now))],
    ["200 the round is over", post(crowdSettleBody({ ...mine, round: 2 }, now))],
    ["200 the round is over", post(crowdSettleBody({ ...mine, gi: 1 }, now))],
    ["200 another deal", post(crowdSettleBody({ ...mine, seed: 1 }, now))],
    ["200 another deal", post(crowdSettleBody({ ...mine, setup: { ...mine.setup, level: "hard" } }, now))],
    ["200 another deal", post(crowdSettleBody({ ...mine, setup: { ...mine.setup, deal: sprintDeal(generateSprintLive(9, "easy")) } }, now))],
    ["200 not that live game's round", post(crowdSettleBody({ ...mine, rev: 2 }, now))],
    ["200 not that live game's round", post(crowdSettleBody({ ...mine, room: plain }, now))],
  ] as const) check((await got) === want, `refused: "${want}" (${await got})`);
  check(/^200 the record does not replay/.test(await post(crowdSettleBody({ ...mine, done: { ...mine.done!, record: cut } }, now))), "refused: a record with a runner's steps taken out");
  const down = createClient("http://127.0.0.1:1", SERVICE_KEY, { auth: { persistSession: false } }) as unknown as typeof client;
  check((await post(good, { client: down })) === "500 try again", "refused: a database that doesn't answer is worth another call");
  check(rows(first, 1).length === 0 && phase(first) === "1 puzzle", "refused: none of them stored or moved anything");

  check((await post(good)) === "200 stored", "stored: the match is taken");
  const kept = rows(first, 1);
  check(same(kept.map((r) => r.player_slot), [1, 2, 3]), "stored: a row for each who ran, and none for the one who never came");
  const { gradeAnswer } = await import("../src/lib/duel/gradeAnswer.server");
  const crowdPuzzle = dealtCrowd(dealt[0] as unknown as PuzzleData, game);
  const waited = puzzleTimeLimitMs(crowdPuzzle) - puzzleTimeLimitMs(dealt[0] as unknown as PuzzleData);
  const solo = kept.map((r) => gradeAnswer(dealt[0] as unknown as PuzzleData, r.answer!, 0));
  const ownOf = (r: RoundResultRow): number => (r.extra as unknown as { crowd: CrowdExtra }).crowd.own;
  check(same(kept.map((r) => [ownOf(r), r.is_correct, r.ms_remaining]), solo.map((g) => [g.score, g.isCorrect, g.storedMs + waited])), `stored: each row is an ordinary Hundred Metres answer, kept with the score it grades to (${kept.map(ownOf).join(", ")})`);
  check(same(kept.map((r) => elapsedMs(r, puzzleTimeLimitMs(crowdPuzzle), roundClockMs(crowdPuzzle), "sprint")), solo.map((g) => 25_000 - g.storedMs)), "stored: the time used is the race's, not the wait for everybody");
  const facts = kept.map((r) => (r.extra as unknown as { crowd: CrowdExtra; raceMs: number }));
  check(same(facts.map((f) => f.crowd.place), kept.map((r) => played.row.done!.result!.places[r.player_slot - 1])) && facts.every((f) => f.crowd.id === "sprintlive" && f.raceMs > 0), `stored: with the place each came in (${facts.map((f) => f.crowd.place).join(", ")})`);
  check(phase(first) === "1 reveal" && q(`SELECT reason FROM public.room_events WHERE duel_id = '${first}' AND event = 'round_ended'`) === "all_answered", `stored: the room moves on (${phase(first)})`);
  const [replayed] = [(await import("../src/lib/duel/sprint")).replaySprint(dealt[0] as SprintPuzzleData, (await import("../src/lib/duel/sprint")).decodeSprintLog(kept[0]!.answer!, 25_000).inputs)];
  check(replayed.raceMs === (played.row.state as RaceState).lanes[0]!.time, "stored: and replays to the time everybody saw");
  check((await post(good)) === "200 again" && same(rows(first, 1), kept), "stored: a second call changes nothing");
  const racing = await room(1);
  const race = await Promise.all([1, 2, 3].map(() => post(crowdSettleBody({ ...mine, room: racing }, now))));
  check(rows(racing, 1).length === 3 && race.filter((r) => r === "200 stored").length === 1, `stored: three calls at once store it once (${race.join(", ")})`);
  const empty = await room(1);
  check((await post(crowdSettleBody({ ...mine, room: empty, done: { record: null, result: null } }, now))) === "200 void: nobody came to play against" && rows(empty, 1).length === 0 && phase(empty) === "1 reveal", "void: nothing is stored and the room moves on");

  /* 4. Who wins: a quick runner who trips at the start against slower clean ones; then four who all score 200. */
  const winners = async (bots: SprintBot[]) => {
    const ran = await playCrowd<RaceState>({ ...m, bots, arrive: [0, 40, 80, 120] });
    const id = await room(1);
    await post(crowdSettleBody({ ...ran.row, room: id, gi: 0, round: 1 }, Date.now()));
    const stored = rows(id, 1);
    const players = JSON.parse(q(`SELECT json_agg(p ORDER BY p.player_slot) FROM public.duel_players p WHERE duel_id = '${id}'`)) as DuelPlayerRow[];
    const [total, placed] = [standings(players, stored, 1), standings(players, stored, 1, undefined, undefined, "placings")];
    const { places } = ran.row.done!.result!;
    const scores = stored.map((r) => r.score);
    const shown = tvRoundScores(stored, 1, new Map(players.map((p) => [p.player_slot, p.display_name])), crowdPuzzle)!;
    return { stored, shown, first: places.indexOf(1) + 1, places: places.slice(0, 4), scores, top: roundTopSlots(total), leads: total.filter((r) => r.position === 1).map((r) => r.slot), totals: total.every((r) => r.total === scores[r.slot - 1]), byPlace: [1, 2, 3, 4].map((slot) => placed.find((r) => r.slot === slot)!.position) };
  };
  const slow = (seed: number, gap: number) => new SprintBot(seed, { gap, wobble: 4, aim: 60 });
  const tripped = await winners([slow(1, 186), new SprintBot(2, { gap: 145, wobble: 4, aim: 60, trip: true }), slow(3, 191), slow(4, 196)]);
  const ran = tripped.stored.map(ownOf);
  check(tripped.first === 2 && ran[1]! < Math.max(...ran) && same(tripped.top, [2]), `winner: first across the line wins the round, though it ran for fewer points (places ${tripped.places.join(", ")}; ran for ${ran.join(", ")})`);
  const inOrder = tripped.places.map((_, i) => tripped.scores[tripped.places.indexOf(i + 1)]!);
  check(same(inOrder, [...ran].sort((a, b) => b - a)), `winner: the scores go out in finishing order (${inOrder.join(", ")})`);
  check(same(tripped.byPlace, tripped.places) && tripped.totals && tripped.leads.includes(2), "winner: Placings rooms go by that order, and in Total score rooms nobody passes the winner in the round");
  for (const r of tripped.stored) {
    const parts = storedScoreParts(r.extra as Record<string, unknown>)!;
    const listed = puzzlePartRows(parts, r.score, STANDARD_FINISH);
    const box = boxValues(crowdPuzzle, { score: r.score, correct: r.is_correct, msRemaining: r.ms_remaining, answer: r.answer ?? "", extra: r.extra as Record<string, unknown> } as never, undefined);
    const moved = r.score !== ownOf(r);
    const figures = scorePartsText(parts).replace(/−\s/g, "-").match(/-?\d+/g)!.map(Number);
    check(
      listed.filter((x) => x.kind !== "total").reduce((sum, x) => sum + x.points!, 0) === r.score && listed.some((x) => x.name === "Finishing order") === moved && !listed.some((x) => x.name === "Rounding") &&
        box.parts.reduce((sum, x) => sum + (x.value ?? 0), 0) === r.score && figures.reduce((sum, n) => sum + n, 0) === r.score,
      `winner: player ${r.player_slot}'s parts add up to ${r.score}${moved ? `, the order's ${r.score - ownOf(r)} named` : ""} (${scorePartsText(parts)})`,
    );
  }
  const seconds = tripped.shown.map((r) => Number(r.mark?.replace(" s", "")));
  check(same(tripped.shown.map((r) => r.place), [1, 2, 3, 4]) && seconds.every((s, i) => s > (seconds[i - 1] ?? 0)) && tripped.shown.every((r) => /^\d+\.\d\d s$/.test(r.mark ?? "")), `TV: the final times, in order (${tripped.shown.map((r) => r.mark).join(", ")})`);
  check(tvRoundScores(tripped.stored.map((r) => ({ ...r, extra: { ...(r.extra as object), crowd: undefined } }) as unknown as RoundResultRow), 1, new Map([[1, "A"]]), crowdPuzzle)!.every((r) => !("mark" in r)), "TV: an ordinary room's race is shown as before");
  {
    const race = (at: number | null, mm = 0) => ({ crowd: {}, distanceMm: mm, placeFact: { by: "race", at } });
    check(same(raceMarks([race(11_243), race(11_244), race(null, 82_900), race(12_000)]), ["11.243 s", "11.244 s", "82 m", "12.000 s"]), "TV: times that would read alike are given to the thousandth, and a runner short of the line has their metres");
    check(same(raceMarks([race(11_243), race(11_243), null]), ["11.24 s", "11.24 s", null]), "TV: a dead heat reads as one");
    check(same(scoresInOrder([200, 198, 199, 90], [2, 1, 2, 4]), [199, 200, 199, 90]), "order: a shared place shares the higher score");
    const below = simRandom(77);
    let wrong = 0;
    for (let i = 0; i < 3_000; i++) {
      const own = Array.from({ length: 1 + below(16) }, () => below(201));
      const marks = own.map(() => below(12));
      const places = marks.map((m) => 1 + marks.filter((o) => o > m).length);
      const given = scoresInOrder(own, places);
      if (places.some((a, x) => places.some((b, y) => (a < b && given[x]! < given[y]!) || (a === b && given[x] !== given[y])))) wrong++;
    }
    check(wrong === 0, `order: in 3,000 made-up rounds of 1 to 16 nobody behind has more, and level players have the same (${wrong} wrong)`);
  }
  {
    const { tvCodeFn } = await import("../src/lib/tv/tv.functions");
    const { tvViewFor } = await import("../src/lib/tv/tv.server");
    const last = await playCrowd<RaceState>({ ...m, setup: { level: "normal", deal: sprintDeal(dealt[2]!) }, bots: sprintField(4, 5), arrive: [0, 40, 80, 120] });
    /** What a TV gets on each screen after the last round's race: its times and scores, whether it is held, and the standings it has. */
    const onTv = async (extra: string[], rated = false) => {
      const id = await room(3, [1, 2, 3], extra);
      if (rated) q(`INSERT INTO public.mm_matches (id, duel_id, format, choice, kind) VALUES (gen_random_uuid(), '${id}', 'bo3', 'arcade', 'live')`);
      const { code } = (await callServerFn(tvCodeFn, { roomId: id }, userToken(users[0]!))) as { code: string };
      const settled = await post(crowdSettleBody({ ...last.row, room: id, gi: 0, round: 3 }, Date.now()));
      const at = async (screen: string) => {
        q(`UPDATE public.duels SET phase = '${screen}', phase_started_at = now() WHERE id = '${id}'`);
        const view = await tvViewFor(client, code, Date.now());
        if (!view.ok) throw new Error(`no TV view: ${view.reason}`);
        return { moment: tvMomentOf(view), rows: view.roundScores, through: view.standingsThrough, table: view.standings.map((s) => [s.slot, s.total, s.position]) };
      };
      const seen = { settled, stored: rows(id, 3), reveal: await at("reveal"), result: await at("result"), winner: await at("winner_reveal") };
      const before = same(seen.result.table, seen.reveal.table);
      return { ...seen, before, held: settled === "200 stored" && seen.reveal.rows === null && seen.result.moment === "held" && seen.result.rows === null && before };
    };
    const timed = (view: { rows: { slot: number; score: number; mark?: string }[] | null }, stored: RoundResultRow[]) =>
      view.rows?.length === 4 && view.rows.every((r) => /^\d+\.\d{2,3} s$/.test(r.mark ?? "") && r.score === stored.find((s) => s.player_slot === r.slot)!.score);
    const usual = await onTv([]);
    check(usual.held && timed(usual.winner, usual.stored) === true, `TV, last round: an ordinary room's times stay off until the winner is revealed (${usual.result.moment}, then ${usual.winner.rows?.map((r) => r.mark).join(", ")})`);
    const party = await onTv(["party:room"]);
    check(party.settled === "200 stored" && party.reveal.rows === null && party.result.moment === "round" && timed(party.result, party.stored) === true, `TV, last round: a party room's are beside the scores, as in any other round (${party.result.rows?.map((r) => `${r.score} ${r.mark}`).join(", ")})`);
    check(party.result.through === 2 && party.before && party.winner.through === 3 && !same(party.winner.table, party.result.table), `TV, last round: its standings still wait for the winner's reveal (${JSON.stringify(party.result.table)}, then ${JSON.stringify(party.winner.table)})`);
    check((await onTv(["party:room", "party:dark"])).held && (await onTv(["party:dark"])).held, "TV, last round: held in a party room whose host turned it off");
    check((await onTv(["party:room"], true)).held, "TV, last round: held in a rated room, whatever its settings say");
  }
  const level = await winners(sprintField(4, 4));
  check(new Set(level.scores).size === 1 && same(level.top, [level.first]) && same(level.byPlace, level.places), `winner: level on ${level.scores[0]}, the line still decides (places ${level.places.join(", ")})`);

  /* 5. Phones */
  const answer = (id: string) => callServerFn(duel.submitAnswerFn, { roomId: id, roundNumber: 1, answer: kept[0]!.answer!, msRemaining: 0 }, userToken(users[0]!));
  const together = await room(1);
  check((await answer(together)).ok === false && rows(together, 1).length === 0, "phones: an answer to a round run together is refused");
  check((await answer(plain)).ok === true && rows(plain, 1).length === 1, "phones: an ordinary one is taken as ever");
}
