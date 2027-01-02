/**
 * live-race-rehearse-check (docs/live/races.md): each of the eight live races in a real room, as near to the real thing as one
 * machine gets, as live-rehearse-check does for the games before them. The live Worker in Cloudflare's own runtime
 * (`wrangler dev`), the app's own ticket and settle code on a local PostgreSQL 16 with every migration, and scripted racers at
 * real sockets in real time. Nothing is deployed.
 *
 *  1. A real room for each race, from two players to sixteen, with a TV: the app's tickets, a racer who loses their line soon after
 *     the start and comes back, one record for every screen, the app's own replay of it, the scores stored are the ones worked
 *     out here, each row says its place and its splits, and the room moves on.
 *  2. An ordinary round of the same game, answered by the same run, stores the score the racer's run was worth by itself: a live
 *     race and an ordinary round are on one scale.
 *  3. The rehearsal Joe runs on the real server (live-rehearse.ts --only=races): put aside, and nothing stored.
 *
 * About two minutes: the races are run in real time, all at once. Without PostgreSQL's programs it prints a NOTE locally and
 * fails on CI.
 *
 *   bun scripts/live-race-rehearse-check.ts [game …]
 */
import type { PuzzleData, RoundResultRow } from "../src/lib/duel/types";
import { crowdAppGameFor } from "../src/lib/live/crowd/games.server";
import { replayCrowdRecord, type CrowdSetup } from "../src/lib/live/crowd/game";
import { ownPuzzle } from "../src/lib/live/crowd/round";
import { CROWD_SETTLE_PATH } from "../src/lib/live/crowd/settle";
import { raceAnswer } from "../src/lib/live/games/race/answers";
import type { RaceExtra } from "../src/lib/live/games/race/app.server";
import { RACES } from "../src/lib/live/games/race/races";
import { LIVE_RULES } from "../src/lib/live/match/rules";
import { checker, same } from "./live-field-prove";
import { SIM_SECRET } from "./live-field-sim";
import { raceFixture } from "./live-race-kit";
import { LIVE_RACE_NAMES, livePuzzle, liveRaceTickets, madeUpRoom, rehearseLiveRace, type Rehearsed } from "./live-rehearsal";
import { LocalWorker } from "./live-rooms-harness";
import { ANON_KEY, callServerFn, installServerFnPlugin, postgresBin, SERVICE_KEY, startLocalDb, startRestServer, userToken, type LocalDb } from "./server-fn-harness";
import { partOf } from "./theme-screens";

const check = checker("live-race-rehearse-check");
const quiet = { log: console.log, warn: console.warn, error: console.error };
/** Every size of room, among the eight. */
const SIZES: Record<string, number> = { hover: 16, downhill: 8, vertigo: 4, swerve: 3, slipstream: 2, racing: 16, ricochet: 5, orbit: 2 };
const named = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const TYPES = partOf(RACES.map((r) => r.type).filter((t) => !named.length || named.includes(t)), process.argv);

if (!postgresBin()) {
  console.log("live-race-rehearse-check: NOTE no PostgreSQL programs here, so nothing was run");
  process.exit(process.env["CI"] ? 1 : 0);
}
const db = startLocalDb("live-race-rehearse-");
const worker = new LocalWorker();
let rest: Awaited<ReturnType<typeof startRestServer>> | null = null;
let app: ReturnType<typeof Bun.serve> | null = null;
try {
  rest = await startRestServer(db.socketDir);
  Object.assign(process.env, { SUPABASE_URL: rest.url, SUPABASE_PUBLISHABLE_KEY: ANON_KEY, SUPABASE_SERVICE_ROLE_KEY: SERVICE_KEY });
  await installServerFnPlugin();
  console.log = console.warn = console.error = () => {};
  await run(db);
} catch (error) {
  check(false, `threw ${error instanceof Error ? error.stack?.split("\n").slice(0, 4).join(" | ") : String(error)}`);
} finally {
  await worker.end();
  app?.stop(true);
  await rest?.stop();
  db.stop();
  Object.assign(console, quiet);
}
check.report();
process.exit(0);

async function run(local: LocalDb): Promise<void> {
  const duel = await import("../src/lib/duel/duel.functions");
  const { crowdTicketFor } = await import("../src/lib/live/crowd/ticket.server");
  const { crowdRecordFor } = await import("../src/lib/live/crowd/record.server");
  const { handleCrowdSettle } = await import("../src/lib/live/crowd/settle.server");
  const { adminDb } = await import("../src/lib/data/db.server");
  const { splitPuzzle } = await import("../src/lib/duel/secrets");
  const client = await adminDb();
  const q = (sql: string): string => {
    const out = local.psql(sql);
    if (!out.ok) throw new Error(`psql: ${out.err}`);
    return out.out;
  };
  app = Bun.serve({
    hostname: "127.0.0.1", port: 0,
    fetch: (req) => {
      const { pathname } = new URL(req.url);
      if (pathname === CROWD_SETTLE_PATH) return handleCrowdSettle(req, { client, secret: SIM_SECRET });
      return new Response("not found", { status: 404 });
    },
  });

  await worker.start([`LIVE_HMAC_KEY:${SIM_SECRET}`, `APP_SETTLE_URL:http://127.0.0.1:${app.port}/api/live/settle`, "LIVE_CROWD:on"]);

  /* 1. Real rooms. */
  const uid = (n: number): string => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
  let people = 0;
  /** A room of `n` new players in the play of round 1 of 3, that round dealt as `puzzle` and the next as `then`. */
  async function room(n: number, puzzle: PuzzleData, then: PuzzleData): Promise<{ id: string; users: string[] }> {
    const users = Array.from({ length: n }, () => uid(++people));
    q(`INSERT INTO auth.users (id) VALUES ${users.map((u) => `('${u}')`).join(", ")}`);
    const made = await callServerFn(duel.createRoomFn, { displayName: "P1" }, userToken(users[0]!));
    for (const [i, user] of users.slice(1).entries()) {
      const joined = await callServerFn(duel.joinRoomFn, { roomCode: made.roomCode, displayName: `P${i + 2}` }, userToken(user));
      if (!joined.ok) throw new Error(`join: ${JSON.stringify(joined)}`);
    }
    const halves = [puzzle, then, then].map((p) => splitPuzzle(p));
    const json = (v: unknown): string => `$J$${JSON.stringify(v)}$J$::jsonb`;
    q(`INSERT INTO public.duel_secrets (duel_id, puzzles_private) VALUES ('${made.roomId}', ${json(halves.map((h) => h.priv))}) ON CONFLICT (duel_id) DO UPDATE SET puzzles_private = EXCLUDED.puzzles_private;
       UPDATE public.duels SET status = 'in_progress', phase = 'puzzle', current_round = 1, round_count = 3, puzzles_public = ${json(halves.map((h) => h.pub))}, phase_started_at = now(), round_started_at = now() WHERE id = '${made.roomId}'`);
    return { id: made.roomId as string, users };
  }
  const must = (answer: { ok: true; ticket: string } | { ok: false; message: string }): string => {
    if (!answer.ok) throw new Error(`no ticket: ${answer.message}`);
    return answer.ticket;
  };
  const stored = (roomId: string) => JSON.parse(q(`SELECT coalesce(json_agg(r ORDER BY r.player_slot), '[]') FROM public.round_results r WHERE duel_id = '${roomId}' AND round_number = 1`)) as RoundResultRow[];
  const judge = (where: string, r: Rehearsed, kept: string): void => {
    check(r.wrong.length === 0, `${where}: ${r.name}: ${r.wrong.join("; ") || "ok"}`);
    check(r.kept === kept, `${where}: ${r.name}: the app's receipt says "${kept}" (${r.kept})`);
  };
  const inRoom = (r: Rehearsed, roomId: string): void => {
    const { scores } = r;
    judge("a room", r, "stored");
    const rows = stored(roomId);
    check(same(rows.map((row) => row.score), scores), `a room: ${r.name}: the scores stored are the ones worked out here (${rows.map((row) => row.score).join(", ")}; ${scores.join(", ")})`);
    check(q(`SELECT current_round || ' ' || phase FROM public.duels WHERE id = '${roomId}'`) === "1 reveal", `a room: ${r.name}: the room moves on`);
    check.note(`${r.name}: ${r.seconds} s, slowest line ${Math.max(...r.rtts)} ms, stored ${scores.join(", ")}`);
  };
  const race = async (type: string): Promise<void> => {
    const n = SIZES[type]!;
    const f = raceFixture(type);
    const puzzle = livePuzzle(type);
    const ordinary = ownPuzzle(puzzle);
    const { id: roomId, users } = await room(n, puzzle, ordinary);
    const tickets = await Promise.all([...users.map((userId) => ({ userId })), "tv" as const].map((who) => crowdTicketFor(client, who, roomId, 1, { secret: SIM_SECRET, match: false, now: Date.now() }).then(must)));
    const r = await rehearseLiveRace(worker.base, type, n, { room: roomId, gi: 0, round: 1 }, tickets, 0);
    inRoom(r, roomId);
    if (!r.record) return;

    const rows = stored(roomId);
    const told = rows.map((row) => row.extra as unknown as { race: RaceExtra; crowd: { place: number; own: number } });
    const homes = told.map((x) => x.race.home);
    check(rows.length === n && homes.every((home) => home === 0 || home > 10_000) && homes.some(Boolean), `a room: ${r.name}: each row has its time at the line (${homes.join()})`);
    check(told.every((x, i) => told.every((y, j) => !homes[i] || !homes[j] || Math.sign(homes[i]! - homes[j]!) === Math.sign(x.crowd.place - y.crowd.place))), `a room: ${r.name}: and the line decided the places (${told.map((x) => x.crowd.place).join()})`);
    check(told.every((x) => !x.race.home || (x.race.splits.every(Boolean) && [...x.race.splits, x.race.home].every((at, i, all) => !i || at > all[i - 1]!))), `a room: ${r.name}: with splits on the way to it`);
    check((await crowdRecordFor(client, users[n - 1]!, roomId, 1)) === r.record, `a room: ${r.name}: the whole race can be had again by a player in it`);
    check((await crowdRecordFor(client, uid(999_999), roomId, 1)) === null, `a room: ${r.name}: and by nobody else`);

    /* 2. The same run, as an ordinary round's answer. */
    const game = crowdAppGameFor(f.solo.id, f.solo.rev)!;
    const dealt = game.deal(puzzle)!;
    const setup: CrowdSetup = { level: "normal", deal: dealt.deal, rules: LIVE_RULES };
    const replay = replayCrowdRecord(game.game, dealt.seed, setup, r.record);
    q(`UPDATE public.duels SET current_round = 2, phase = 'puzzle', phase_started_at = now() - interval '${Math.ceil(r.seconds)} seconds', round_started_at = now() - interval '${Math.ceil(r.seconds)} seconds' WHERE id = '${roomId}'`);
    for (const [seat, user] of users.entries()) {
      const { answer } = raceAnswer(f.solo, ordinary, replay.record, seat, replay.result.endTick)!;
      const sent = await callServerFn(duel.submitAnswerFn, { roomId, roundNumber: 2, answer, msRemaining: 0 }, userToken(user));
      if (!sent.ok) check(false, `an ordinary round: ${r.name}: seat ${seat}'s answer: ${JSON.stringify(sent)}`);
    }
    const plain = (JSON.parse(q(`SELECT coalesce(json_agg(r ORDER BY r.player_slot), '[]') FROM public.round_results r WHERE duel_id = '${roomId}' AND round_number = 2`)) as RoundResultRow[]).map((row) => row.score);
    const alone = replay.result.seats.map((seat) => raceAnswer(f.solo, ordinary, replay.record, seat, replay.result.endTick)!.answer);
    check(same(rows.map((row) => row.answer), alone), `a room: ${r.name}: and each row holds its own player's run, as an ordinary answer`);
    check(same(plain, told.map((x) => x.crowd.own)), `an ordinary round: ${r.name}: the same runs store the same points (${plain.join()}; in the race, before the order, ${told.map((x) => x.crowd.own).join()})`);
  };

  /* 3. The rehearsal, in rooms that don't exist. */
  const rehearsal = async (): Promise<void> => {
    const type = TYPES[0]!;
    const place = madeUpRoom();
    const r = await rehearseLiveRace(worker.base, type, 3, place, await liveRaceTickets(type, 3, place, SIM_SECRET), 9);
    judge("the rehearsal", r, "held");
    check(q(`SELECT string_agg(why, ', ') FROM public.live_quarantine WHERE duel_id = '${place.room}'`) === "no such room", "the rehearsal: the race is put aside");
    check(q(`SELECT (SELECT count(*) FROM public.round_results WHERE duel_id = '${place.room}') + (SELECT count(*) FROM public.live_attempts WHERE duel_id = '${place.room}')`) === "0", "the rehearsal: and nothing else is stored of it");
  };

  check(RACES.every((r) => SIZES[r.type] && LIVE_RACE_NAMES[r.type]), "every race is rehearsed");
  await Promise.all([...TYPES.map(race), rehearsal()]);
  check(q("SELECT count(*) FROM public.live_quarantine WHERE why <> 'no such room'") === "0", "no race in a real room was put aside");
  check(!/NOT TAKEN|does(n't| not) replay/.test(worker.log), "the live server logged no race the app hadn't taken, and no record that doesn't replay");
}
