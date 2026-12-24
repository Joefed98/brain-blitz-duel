/**
 * live-settle-check (live server, docs/live/server-plan.md 2.7): a live match as a round of a room, on a local PostgreSQL 16
 * with every migration (server-fn-harness.ts) and the app's own server functions.
 *
 *  1. The match decides the round: its winner places first in rooms and in ranked, whatever the points
 *     say; and every round without a live match ranks exactly as it did.
 *  2. Tickets: both players get the same terms from what is stored; a decider, a ranked room and the last round say so.
 *  3. The call: a match played by two scripted players is stored once, as one record both rows share, that replays from the
 *     stored puzzle; the room moves on; a second call changes nothing; a void match stores nothing.
 *  4. Refused: unsigned, stale, malformed, altered or for another deal, room or round; a failing database is tried again.
 *  5. A phone can't answer a live round, and still answers an ordinary one.
 *
 * Without PostgreSQL's programs parts 2 to 5 print a NOTE locally and fail on CI.
 *
 *   bun scripts/live-settle-check.ts
 */
import { roundTopSlots, survivalRank } from "../src/lib/duel/roundRank";
import { roundPlacings } from "../src/lib/duel/scoringMode";
import type { PuzzleData, RoundResultRow } from "../src/lib/duel/types";
import type { AnyFieldGame, FieldResult, FieldSetup } from "../src/lib/live/field/game";
import { FieldHost, fieldMatchName } from "../src/lib/live/field/host";
import { decodeFieldRecord, encodeFieldRecord, replayFieldRecord } from "../src/lib/live/field/record";
import { dealtLive, liveDecider, liveFieldOf, liveGraded, type LiveFieldExtra } from "../src/lib/live/field/round";
import { settleBody, type FieldSettlement } from "../src/lib/live/field/settle";
import { rallyLiveGame } from "../src/lib/live/games/rally/game";
import { LIVE_SIGNATURE_HEADER, signBody } from "../src/lib/live/match/sign";
import { verifyLiveTicket } from "../src/lib/live/match/ticket";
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
    if (!e || typeof e !== "object" || typeof e.stormRev !== "number" || e.stormRev < 2 || typeof e.survived !== "number") return undefined;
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

/* 2 to 5. In a room. */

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
  const open = async (id: string, user: string, round: number, ranked = false) => {
    const out = await liveTicketFor(client, user, id, round, { secret: SIM_SECRET, ranked, now: Date.now() });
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

  const empty = await room(1);
  check(/^200 void/.test(await post(settleBody({ ...mine, room: empty, record: null, result: null }, now))) && rows(empty, 1).length === 0 && phase(empty) === "1 reveal", "void: nobody scores, and the room moves on");
}
