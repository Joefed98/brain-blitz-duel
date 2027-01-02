/**
 * live-rehearse-check (docs/live/state-dec30.md): the whole live server in one piece, as near to the real thing as one
 * machine gets. The live Worker in Cloudflare's own runtime (`wrangler dev`), the app's own ticket and settle code on a local
 * PostgreSQL 16 with every migration, and scripted players at real sockets in real time. Nothing is deployed.
 *
 *  1. The doors. As configured, with only a secret, all four are closed; with go-live's settings the matches' doors open and
 *     Wave 0's (`/live/ws`), which nothing in the app answers, stays closed.
 *  2. In real rooms: Rally, Puck Rush, Blockzone versus, Cue Ball, Curl Champ and The Storm for two, and Hundred Metres for 3, 8 and 16
 *     with a TV. The app's tickets, a line lost in each, one record for every screen, the app's replay of it, the scores stored
 *     are the ones worked out here, and the room moves on. The same for The Divide, Circuit Duel, Common Ground, Trio and Word Thief
 *     for two, and Common Ground and Trio at one table for 3, 8 and 16 with a TV.
 *  3. The rehearsal Joe runs on the real server (live-rehearse.ts), in rooms that don't exist: each match is put aside in
 *     `live_quarantine`, and no result is stored anywhere.
 *
 * About three and a half minutes: the matches are played in real time, all at once. Without PostgreSQL's programs it prints a NOTE locally and fails on CI.
 *
 *   bun scripts/live-rehearse-check.ts
 */
import type { PuzzleData, RoundResultRow } from "../src/lib/duel/types";
import { CROWD_SETTLE_PATH } from "../src/lib/live/crowd/settle";
import { dealtLive } from "../src/lib/live/field/round";
import { LIVE_SETTLE_PATH } from "../src/lib/live/field/settle";
import { withLiveSeed } from "../src/lib/live/match/deal.server";
import { LIVE_RULES } from "../src/lib/live/match/rules";
import { checker, same } from "./live-field-prove";
import { SIM_SECRET } from "./live-field-sim";
import { crowdTickets, fieldTickets, madeUpRoom, partyPuzzleOf, racePuzzle, rehearseField, rehearseParty, rehearseRace, ROOM_GAMES, type RoomGame, TWO_SEAT, twoSeatGame, type Rehearsed, type TwoSeat } from "./live-rehearsal";
import { LocalWorker } from "./live-rooms-harness";
import { ANON_KEY, callServerFn, installServerFnPlugin, postgresBin, SERVICE_KEY, startLocalDb, startRestServer, userToken, type LocalDb } from "./server-fn-harness";

const check = checker("live-rehearse-check");
const quiet = { log: console.log, warn: console.warn, error: console.error };
const RACES = [3, 8, 16];
const KEYS = Object.keys(TWO_SEAT) as TwoSeat[];
const TABLES = Object.keys(ROOM_GAMES) as RoomGame[];
/** What each two-seat game is dealt from: an ordinary room's puzzle of its own type. */
const TYPES: Record<TwoSeat, string> = { rally: "rally", "puck-rush": "puckrush", blockzone: "blockfall", "cue-ball": "pool", "curl-champ": "curling", storm: "storm", divide: "divide", wordthief: "wordthief", trio: "trio", commonground: "commonground", circuit: "circuit" };

if (!postgresBin()) {
  console.log("live-rehearse-check: NOTE no PostgreSQL programs here, so nothing was run");
  process.exit(process.env["CI"] ? 1 : 0);
}
const db = startLocalDb("live-rehearse-");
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
  const { liveTicketFor } = await import("../src/lib/live/field/ticket.server");
  const { crowdTicketFor } = await import("../src/lib/live/crowd/ticket.server");
  const { handleLiveSettle } = await import("../src/lib/live/field/settle.server");
  const { handleCrowdSettle } = await import("../src/lib/live/crowd/settle.server");
  const { adminDb } = await import("../src/lib/data/db.server");
  const { splitPuzzle } = await import("../src/lib/duel/secrets");
  const { generatePuzzle } = await import("../src/lib/duel/generate.server");
  const { withSeededRandom } = await import("../src/lib/duel/random");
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
      if (pathname === LIVE_SETTLE_PATH) return handleLiveSettle(req, { client, secret: SIM_SECRET });
      if (pathname === CROWD_SETTLE_PATH) return handleCrowdSettle(req, { client, secret: SIM_SECRET });
      return new Response("not found", { status: 404 });
    },
  });

  /* 1. The doors. */
  const id = crypto.randomUUID();
  const doors = async (): Promise<Record<string, number>> => {
    const out: Record<string, number> = {};
    for (const path of [`ws?room=${id}&gi=0`, `field/ws?room=${id}&gi=0&round=1`, `crowd/ws?room=${id}&gi=0&round=1`, `show/ws?room=${id}`])
      out[path.split("?")[0]!] = (await fetch(`${worker.base}/${path}`, { headers: { upgrade: "websocket" } })).status;
    return out;
  };
  await worker.start([`LIVE_HMAC_KEY:${SIM_SECRET}`]);
  const asConfigured = await doors();
  check(same(Object.values(asConfigured), [503, 503, 503, 503]), `doors: as configured, with only a secret, all four are closed (${JSON.stringify(asConfigured)})`);
  await worker.stop();
  // The settings docs/live/go-live.md gives, with this machine for joulz.uk.
  await worker.start([`LIVE_HMAC_KEY:${SIM_SECRET}`, `APP_SETTLE_URL:http://127.0.0.1:${app.port}${LIVE_SETTLE_PATH}`, "LIVE_FIELD:on", "LIVE_CROWD:on"]);
  check((await fetch(`${worker.base}/ws?room=${id}&gi=0`, { headers: { upgrade: "websocket" } })).status === 503, "doors: Wave 0's stays closed when live games go on, since the app has nowhere to take its calls");
  check((await fetch(`${worker.base}/show/ws?room=${id}`, { headers: { upgrade: "websocket" } })).status === 503, "doors: and the show channel's, which has its own switch");

  /* 2. Real rooms. */
  const uid = (n: number): string => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
  let people = 0;
  /** A room of `n` new players in the play of round 1 of 3, that round dealt as `puzzle`. */
  async function room(n: number, puzzle: PuzzleData): Promise<{ id: string; users: string[] }> {
    const users = Array.from({ length: n }, () => uid(++people));
    q(`INSERT INTO auth.users (id) VALUES ${users.map((u) => `('${u}')`).join(", ")}`);
    const made = await callServerFn(duel.createRoomFn, { displayName: "P1" }, userToken(users[0]!));
    for (const [i, user] of users.slice(1).entries()) {
      const joined = await callServerFn(duel.joinRoomFn, { roomCode: made.roomCode, displayName: `P${i + 2}` }, userToken(user));
      if (!joined.ok) throw new Error(`join: ${JSON.stringify(joined)}`);
    }
    const halves = [puzzle, puzzle, puzzle].map((p) => splitPuzzle(p));
    const json = (v: unknown): string => `$J$${JSON.stringify(v)}$J$::jsonb`;
    q(`INSERT INTO public.duel_secrets (duel_id, puzzles_private) VALUES ('${made.roomId}', ${json(halves.map((h) => h.priv))}) ON CONFLICT (duel_id) DO UPDATE SET puzzles_private = EXCLUDED.puzzles_private;
       UPDATE public.duels SET status = 'in_progress', phase = 'puzzle', current_round = 1, round_count = 3, puzzles_public = ${json(halves.map((h) => h.pub))}, phase_started_at = now(), round_started_at = now() WHERE id = '${made.roomId}'`);
    return { id: made.roomId as string, users };
  }
  const must = (answer: { ok: true; ticket: string } | { ok: false; message: string }): string => {
    if (!answer.ok) throw new Error(`no ticket: ${answer.message}`);
    return answer.ticket;
  };
  const stored = (roomId: string) => JSON.parse(q(`SELECT coalesce(json_agg(r ORDER BY r.player_slot), '[]') FROM public.round_results r WHERE duel_id = '${roomId}'`)) as RoundResultRow[];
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
    check.note(`${r.name}: ${r.points.length === 2 ? `${r.points.join("-")}, ` : ""}${r.seconds} s, stored ${scores.join(", ")}`);
  };
  const twoSeat = async (key: TwoSeat): Promise<void> => {
    const puzzle = dealtLive(withLiveSeed(withSeededRandom(5100, () => generatePuzzle(TYPES[key] as never, { bankSeed: 5100 })) as PuzzleData), twoSeatGame(key), LIVE_RULES);
    const { id: roomId, users } = await room(2, puzzle);
    const tickets = await Promise.all(users.map((user) => liveTicketFor(client, user, roomId, 1, { secret: SIM_SECRET, ranked: false, tournament: false, now: Date.now() }).then(must)));
    const r = await rehearseField(worker.base, key, { room: roomId, gi: 0, round: 1 }, (puzzle as unknown as { seed: number }).seed, tickets, 700);
    inRoom(r, roomId);
  };
  const race = async (n: number): Promise<void> => {
    const puzzle = racePuzzle(6100 + n);
    const { id: roomId, users } = await room(n, puzzle);
    const tickets = await Promise.all([...users.map((userId) => ({ userId })), "tv" as const].map((who) => crowdTicketFor(client, who, roomId, 1, { secret: SIM_SECRET, match: false, now: Date.now() }).then(must)));
    const r = await rehearseRace(worker.base, n, { room: roomId, gi: 0, round: 1 }, puzzle, tickets, n);
    inRoom(r, roomId);
  };
  const table = async (key: RoomGame, n: number): Promise<void> => {
    const puzzle = partyPuzzleOf(key, 6200 + n);
    const { id: roomId, users } = await room(n, puzzle);
    const tickets = await Promise.all([...users.map((userId) => ({ userId })), "tv" as const].map((who) => crowdTicketFor(client, who, roomId, 1, { secret: SIM_SECRET, match: false, now: Date.now() }).then(must)));
    const r = await rehearseParty(worker.base, key, n, { room: roomId, gi: 0, round: 1 }, puzzle, tickets, n);
    inRoom(r, roomId);
    const extras = stored(roomId).map((row) => (row.extra as unknown as { crowd: { place: number; points: number } }).crowd);
    check(extras.every((a, i) => extras.every((b, j) => a.points <= b.points || (a.place < b.place && r.scores[i]! >= r.scores[j]!))), `a room: ${r.name}: more points is a better place, and never a lower score`);
  };

  /* 3. The rehearsal, in rooms that don't exist. */
  const rehearsal = async (): Promise<void> => {
    const [a, b] = [madeUpRoom(), madeUpRoom()];
    const puzzle = racePuzzle(77);
    const both = await Promise.all([
      rehearseField(worker.base, "rally", a, 4242, await fieldTickets("rally", a, 4242, SIM_SECRET), 900),
      rehearseRace(worker.base, 3, b, puzzle, await crowdTickets(3, b, puzzle, SIM_SECRET), 9),
    ]);
    for (const r of both) judge("the rehearsal", r, "held");
    const aside = q(`SELECT string_agg(why, ', ' ORDER BY why) FROM public.live_quarantine WHERE duel_id IN ('${a.room}', '${b.room}')`);
    check(aside === "no such room, no such room", `the rehearsal: both matches are put aside (${aside})`);
    check(q(`SELECT (SELECT count(*) FROM public.round_results WHERE duel_id IN ('${a.room}', '${b.room}')) + (SELECT count(*) FROM public.live_attempts WHERE duel_id IN ('${a.room}', '${b.room}'))`) === "0", "the rehearsal: and nothing else is stored of them");
  };

  await Promise.all([...KEYS.map(twoSeat), ...RACES.map(race), ...TABLES.flatMap((key) => RACES.map((n) => table(key, n))), rehearsal()]);
  check(q("SELECT count(*) FROM public.live_quarantine WHERE why <> 'no such room'") === "0", "no match in a real room was put aside");
  check(!/NOT TAKEN|does(n't| not) replay/.test(worker.log), "the live server logged no match the app hadn't taken, and no record that doesn't replay");
}
