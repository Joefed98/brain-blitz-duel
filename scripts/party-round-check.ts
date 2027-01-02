/**
 * party-round-check (docs/live/party-games.md): a TV party game as a round of a room, from the lobby to the stored result.
 *
 *  1. The deal, purely: which rounds are party rounds, every game once before any comes again, the same for the same room seed,
 *     and everything else left exactly as it was. Off, as the app is: nothing.
 *  2. Real rooms, on a local PostgreSQL 16 with every migration and the app's own server functions: a party room with its TV on
 *     is dealt party rounds; without a TV, with a phone that can't play them, with two players, or with a host who isn't let in,
 *     every round is the ordinary one.
 *  3. One of those rounds played: four phones and the TV, each on the app's own ticket, in the live Worker in Cloudflare's own
 *     runtime (`wrangler dev`); then the result the app stored, what the TV is told, and the room moved on.
 *
 * About a minute and a half: one match is played in real time. Nothing is deployed. Without PostgreSQL's programs, 2 and 3 print
 * a NOTE locally and fail on CI.
 *
 *   bun scripts/party-round-check.ts [game]
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { setCheckOverride } from "../src/lib/checkOverride";
import { CATALOGUE_DATA } from "../src/lib/duel/catalogue.data";
import { puzzleName } from "../src/lib/duel/catalogue";
import { isRemovedType } from "../src/lib/duel/removedGames";
import { gradeSubmission } from "../src/lib/duel/grade";
import type { PuzzleData, RoundResultRow } from "../src/lib/duel/types";
import { CROWD_SETTLE_PATH } from "../src/lib/live/crowd/settle";
import { crowdFieldOf } from "../src/lib/live/crowd/round";
import { CrowdPhone } from "../src/lib/live/crowd/phone";
import type { CrowdServerMessage } from "../src/lib/live/crowd/protocol";
import type { LiveDealing } from "../src/lib/live/match/dealing";
import { LIVE_RULES } from "../src/lib/live/match/rules";
import type { PartyState } from "../src/lib/live/games/party/kit";
import { PARTY_GAMES, PARTY_TYPES, partyKey, partyGamesOn, type PartyType } from "../src/lib/party/catalogue";
import { dealPartyRounds, partyGamesFor, withPartyRounds } from "../src/lib/party/deal.server";
import { partyOrder, partyPuzzle, partyRoundsOf } from "../src/lib/party/rounds";
import { PartyBot } from "./party/bot";
import { GAMES } from "./party/games";
import { checker, same } from "./live-field-prove";
import { SIM_SECRET } from "./live-field-sim";
import { Line, LocalWorker, until } from "./live-rooms-harness";
import { ANON_KEY, callServerFn, installServerFnPlugin, postgresBin, SERVICE_KEY, startLocalDb, startRestServer, userToken, type LocalDb } from "./server-fn-harness";

const check = checker("party-round-check");
const quiet = { log: console.log, warn: console.warn, error: console.error };
const named = process.argv[2];
// The shortest, unless told another: every game goes through the same code from the lobby to the result.
const TYPE: PartyType = PARTY_TYPES.find((t) => t === named) ?? "brink";
const KEY = partyKey(TYPE);
const ON: LiveDealing = { field: true, crowd: true, stages: [KEY] };
const lit = { showLastRound: true };
const dark = { showLastRound: false };

/* 1. The deal, purely. */
{
  check(!partyGamesOn().length, "in the repo every party game's switch is off");
  const files = readdirSync(join(import.meta.dir, "../src/config")).filter((f) => /^party\w+Config\.ts$/.test(f) && f !== "partyRoomsConfig.ts");
  const odd = files.filter((f) => (readFileSync(join(import.meta.dir, "../src/config", f), "utf8").match(/^export const PARTY_[A-Z_]+_ENABLED: boolean = false;$/gm) ?? []).length !== 1);
  check(files.length === PARTY_TYPES.length && !odd.length, `each has its switch in a file of its own, in the form the build for Joe's rooms turns on (${files.length}; ${odd.join()})`);
  const taken = PARTY_TYPES.filter((type) => type in CATALOGUE_DATA || isRemovedType(type));
  check(!taken.length, `no party game has the id of an ordinary one, kept or deleted (${taken.join()})`);
  const names = Object.keys(CATALOGUE_DATA).map((type) => puzzleName(type as never).toLowerCase());
  check(PARTY_TYPES.every((type) => !names.includes(PARTY_GAMES[type].name.toLowerCase())), "nor the name of one");
  const list = [0, 1, 2, 3, 4].map((i) => i);
  check(same(partyRoundsOf(lit, 5), list) && same(partyRoundsOf({ ...lit, mixed: true }, 5), [1, 3]) && same(partyRoundsOf(dark, 5), [0, 1, 2, 3]) && !partyRoundsOf(null, 5).length, "a party room's rounds are all party rounds, a mixed room's every second one, and a dark last round never is");
  let again = 0, runs = 0;
  for (let seed = 1; seed <= 400; seed++) {
    const order = partyOrder(seed * 7919, PARTY_TYPES, 30);
    if (order.some((t, i) => order.indexOf(t, Math.floor(i / PARTY_TYPES.length) * PARTY_TYPES.length) !== i)) again++;
    if (order.some((t, i) => t === order[i - 1])) runs++;
  }
  check(!again && !runs, `no game comes again until every one has been, nor twice running (${again}, ${runs} of 400 rooms)`);
  const firsts = new Set(Array.from({ length: 300 }, (_, i) => partyOrder(i, PARTY_TYPES, 1)[0]));
  check(firsts.size === PARTY_TYPES.length, `any of them may come first (${firsts.size} of ${PARTY_TYPES.length})`);
  const ordinary = Array.from({ length: 6 }, (_, i) => ({ type: "rally", seed: i, timeLimitMs: 60_000 })) as unknown as PuzzleData[];
  const [a, b, c] = [5, 5, 6].map((seed) => withPartyRounds(ordinary, { ...lit, mixed: true } as never, seed, PARTY_TYPES, 8));
  check(same(a, b) && !same(a, c), "the same room seed deals the same rounds, another seed others");
  check([0, 2, 4].every((i) => a![i] === ordinary[i]) && [1, 3, 5].every((i) => crowdFieldOf(a![i])), "the rounds between are the very ones that were drawn");
  check(same(ordinary.map((p) => (p as never as { seed: number }).seed), [0, 1, 2, 3, 4, 5]), "nothing it was given is changed");
  const all: LiveDealing = { ...ON, stages: PARTY_TYPES.map(partyKey) };
  const every = PARTY_TYPES.map(partyKey);
  check(same(partyGamesFor([every, every, every], all), PARTY_TYPES) && !partyGamesFor([every, every], all).length && !partyGamesFor([every, null, every], all).length && same(partyGamesFor([every, [KEY], every], all), [TYPE]), "a room is dealt only what every phone in it can play, and never with two players");
  check(!partyGamesFor([every, every, every], { ...all, stages: [] }).length, "nor anything that is switched off");
  const puzzles = [partyPuzzle(TYPE, 9)];
  check((await dealPartyRounds(null as never, puzzles, { roomId: "x", host: null, slots: [1, 2, 3], party: lit, seed: 1, now: 0 })) === puzzles, "off: a party room's rounds are the ordinary ones, and nothing is read");
  check(PARTY_TYPES.every((type) => { const out = gradeSubmission(partyPuzzle(type, 3), "{}", 1_000); return out.score === 0 && !out.isCorrect; }), "an answer sent by a phone is worth nothing");
}

if (!postgresBin()) {
  if (process.env["CI"]) check(false, "no PostgreSQL programs on the CI runner");
  else console.log("  NOTE no PostgreSQL programs found: the real rooms weren't run (CI runs them)");
} else {
  const db = startLocalDb("party-round-");
  const worker = new LocalWorker();
  let rest: Awaited<ReturnType<typeof startRestServer>> | null = null;
  let app: ReturnType<typeof Bun.serve> | null = null;
  try {
    check(db.failed === null, `every migration applies (${db.failed?.file ?? "ok"})`);
    rest = await startRestServer(db.socketDir);
    Object.assign(process.env, { SUPABASE_URL: rest.url, SUPABASE_PUBLISHABLE_KEY: ANON_KEY, SUPABASE_SERVICE_ROLE_KEY: SERVICE_KEY });
    await installServerFnPlugin();
    const { handleCrowdSettle } = await import("../src/lib/live/crowd/settle.server");
    app = Bun.serve({ hostname: "127.0.0.1", port: 0, fetch: (req) => (new URL(req.url).pathname === CROWD_SETTLE_PATH ? handleCrowdSettle(req, { secret: SIM_SECRET }) : new Response("not found", { status: 404 })) });
    console.log = console.warn = console.error = () => {};
    await worker.start([`LIVE_HMAC_KEY:${SIM_SECRET}`, `APP_SETTLE_URL:http://127.0.0.1:${app.port}/api/live/settle`, "LIVE_CROWD:on"]);
    await inRooms(db, worker);
  } catch (error) {
    check(false, `threw ${error instanceof Error ? error.stack?.split("\n").slice(0, 4).join(" | ") : String(error)}`);
  } finally {
    for (const key of ["__DUELZ_LIVE_DEAL__", "__DUELZ_PARTY_ROOMS__"]) setCheckOverride(key, undefined);
    await worker.end();
    app?.stop(true);
    await rest?.stop();
    db.stop();
    Object.assign(console, quiet);
  }
}
check.report();
process.exit(0);

async function inRooms(db: LocalDb, worker: LocalWorker): Promise<void> {
  const duel = await import("../src/lib/duel/duel.functions");
  const tv = await import("../src/lib/tv/tv.functions");
  const { adminDb } = await import("../src/lib/data/db.server");
  const { askForSeat } = await import("../src/lib/live/attempt/attempt.server");
  const { crowdTicketFor } = await import("../src/lib/live/crowd/ticket.server");
  const { tvWatchFor } = await import("../src/lib/tv/tv.server");
  const client = await adminDb();
  const uid = (n: number): string => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
  const q = (sql: string): string => {
    const out = db.psql(sql);
    if (!out.ok) throw new Error(`psql: ${out.err}`);
    return out.out;
  };
  let people = 0;
  interface Room { id: string; users: string[]; tv: string | null; puzzles: PuzzleData[] }
  /** A party room of `n`, started: its phones having said `said`, and with a TV or none. */
  const started = async (n: number, { screen = true, said = (_: number): string[] | undefined => [KEY], party = true } = {}): Promise<Room> => {
    const users = Array.from({ length: n }, () => uid(++people));
    q(`INSERT INTO auth.users (id) VALUES ${users.map((u) => `('${u}')`).join(", ")}`);
    const made = await callServerFn(duel.createRoomFn, { displayName: "P1" }, userToken(users[0]!));
    const id = made.roomId as string;
    for (const [i, user] of users.slice(1).entries()) {
      const joined = await callServerFn(duel.joinRoomFn, { roomCode: made.roomCode, displayName: `P${i + 2}` }, userToken(user));
      if (!joined.ok) throw new Error(`join: ${JSON.stringify(joined)}`);
    }
    const saved = await callServerFn(duel.setRoomSettingsFn, { roomId: id, picks: ["retro"], rounds: 3 }, userToken(users[0]!));
    if (!saved.ok) throw new Error(`settings: ${JSON.stringify(saved)}`);
    if (party) q(`UPDATE public.duels SET selected_categories = selected_categories || '["party:room"]'::jsonb WHERE id = '${id}'`);
    let code: string | null = null;
    if (screen) {
      const got = (await callServerFn(tv.tvCodeFn, { roomId: id }, userToken(users[0]!))) as { ok?: boolean; code?: string };
      if (!got.code) throw new Error(`tv code: ${JSON.stringify(got)}`);
      code = got.code;
      await callServerFn(tv.tvViewFn, { code });
    }
    for (const [i, user] of users.entries()) {
      const live = said(i);
      await callServerFn(duel.heartbeatFn, { roomId: id, ...(live ? { live } : {}) }, userToken(user));
    }
    const begun = await callServerFn(duel.startRoomFn, { roomId: id }, userToken(users[0]!));
    if (!begun.ok) throw new Error(`start: ${JSON.stringify(begun)}`);
    return { id, users, tv: code, puzzles: JSON.parse(q(`SELECT puzzles_public FROM public.duel_secrets WHERE duel_id = '${id}'`)) as PuzzleData[] };
  };
  const party = (room: Room): string => room.puzzles.map((p) => (PARTY_TYPES.includes(p.type as never) ? (crowdFieldOf(p) ? "P" : "?") : "o")).join("");

  /* 2. Real rooms. */
  setCheckOverride("__DUELZ_PARTY_ROOMS__", true);
  check(party(await started(4)) === "ooo", "off: a party room's rounds are ordinary");
  setCheckOverride("__DUELZ_LIVE_DEAL__", ON);
  const room = await started(4);
  check(party(room) === "PPP", `on, with its TV: every round is a party round (${party(room)})`);
  for (const [what, n, how] of [
    ["no TV is showing the room", 4, { screen: false }],
    ["one phone can't play it", 4, { said: (i: number) => (i === 2 ? [] : [KEY]) }],
    ["one phone is an older page that says nothing", 4, { said: (i: number) => (i === 2 ? undefined : [KEY]) }],
    ["two players", 2, {}],
    ["an ordinary room, though its TV is on", 4, { party: false }],
  ] as const) {
    const it = party(await started(n, how as never));
    check(it === "ooo", `${what}: every round is ordinary (${it})`);
  }
  setCheckOverride("__DUELZ_LIVE_DEAL__", { ...ON, door: true });
  const shut = party(await started(4));
  check(shut === "ooo", `a host who isn't let in: every round is ordinary (${shut})`);
  setCheckOverride("__DUELZ_LIVE_DEAL__", ON);

  /* 3. The first of them, played. */
  q(`UPDATE public.duels SET puzzles_public = (SELECT puzzles_public FROM public.duel_secrets WHERE duel_id = '${room.id}'), current_round = 1, phase = 'intro', phase_started_at = now() - interval '1 minute' WHERE id = '${room.id}'`);
  await callServerFn(duel.advancePhaseFn, { roomId: room.id }, userToken(room.users[0]!));
  check(q(`SELECT state FROM public.live_attempts WHERE duel_id = '${room.id}'`) === "open", "its play opens the round's one attempt");
  const answered = await callServerFn(duel.submitAnswerFn, { roomId: room.id, roundNumber: 1, answer: "{}", msRemaining: 0 }, userToken(room.users[0]!)).catch((e: Error) => ({ ok: false, message: e.message }));
  check(answered.ok === false, "nobody can send an answer for it");
  const view = (await callServerFn(tv.tvViewFn, { code: room.tv! })) as { phase?: string; party?: { game: string; rev: number } };
  check(view.phase === "puzzle" && view.party?.game === TYPE, `the TV is told which game to draw (${JSON.stringify(view.party)})`);
  const tickets: string[] = [];
  for (const userId of room.users) {
    if (!(await askForSeat(client, room.id, 1, userId))) throw new Error("no seat");
    const t = await crowdTicketFor(client, { userId }, room.id, 1, { secret: SIM_SECRET, match: false, now: Date.now() });
    if (!t.ok) throw new Error(t.message);
    tickets.push(t.ticket);
  }
  const watch = await tvWatchFor(client, room.tv!, 1, Date.now(), SIM_SECRET);
  if (!watch.ok) throw new Error(watch.message);
  tickets.push(watch.ticket);
  const { game } = GAMES[TYPE]!;
  const bots = room.users.map((_, i) => new PartyBot(TYPE, i, 11, 0.4 + i * 0.15));
  const phones = [...bots.map((b) => b.phone), new CrowdPhone<PartyState>(game)];
  const url = `${worker.base}/crowd/ws?room=${room.id}&gi=0&round=1`;
  const lines = phones.map((phone, i) => {
    const line: Line<CrowdServerMessage> = new Line(url, JSON.stringify(phone.hello(tickets[i]!, Date.now())), (raw) => {
      const back = phone.receive(raw, Date.now());
      if (back) line.say(JSON.stringify(back));
    });
    return line;
  });
  const frames = setInterval(() => bots.forEach((b) => b.frame(Date.now())), 17);
  const sends = setInterval(() => phones.forEach((phone, i) => { const msg = phone.outgoing(Date.now()); if (msg) lines[i]!.say(JSON.stringify(msg)); }), 25);
  const over = await until(() => phones.every((p) => p.phase === "done"), game.runTicks * 17 + 40_000);
  clearInterval(frames);
  clearInterval(sends);
  check(over, `four phones and the TV see it through (${phones.map((p) => p.phase).join()})`);
  const where = (): string => q(`SELECT current_round || ' ' || phase FROM public.duels WHERE id = '${room.id}'`);
  check(await until(() => where() === "1 reveal", 10_000), `the room moves on by itself (${where()})`);
  const rows = JSON.parse(q(`SELECT coalesce(json_agg(r ORDER BY r.player_slot), '[]') FROM public.round_results r WHERE duel_id = '${room.id}' AND round_number = 1`)) as RoundResultRow[];
  const end = phones[4]!.done!;
  const points = rows.map((r) => r.score);
  check(rows.length === 4 && points.every((p) => p >= 0 && p <= 200) && Math.max(...points) > 0, `a row each is stored (${points.join()})`);
  const { replayCrowdRecord } = await import("../src/lib/live/crowd/game");
  const { crowdAppGameFor } = await import("../src/lib/live/crowd/games.server");
  const grader = crowdAppGameFor(game.id, game.rev)!;
  const { seed, deal } = grader.deal(room.puzzles[0]!)!;
  const replay = replayCrowdRecord(game, seed, { level: "normal", deal, rules: LIVE_RULES } as never, end.record);
  check(!replay.flagged && same(replay.result.seats.map((s) => grader.grade(room.puzzles[0]!, replay as never, s).score), points), `and it is what the record the phones hold comes to (${replay.reason ?? "ok"})`);
  // The round's result screen, once its reveal is over.
  q(`UPDATE public.duels SET phase = 'result', phase_started_at = now() WHERE id = '${room.id}'`);
  const settled = (await callServerFn(tv.tvViewFn, { code: room.tv! })) as { roundScores?: { score: number }[] };
  check(same((settled.roundScores ?? []).map((r) => r.score), [...points].sort((x, y) => y - x)), `the TV is told the same scores (${(settled.roundScores ?? []).map((r) => r.score).join()})`);
  const { standings } = await import("../src/lib/duel/scoring");
  const players = JSON.parse(q(`SELECT json_agg(p ORDER BY p.player_slot) FROM public.duel_players p WHERE duel_id = '${room.id}'`));
  const table = standings(players, rows, 3) as unknown as Record<string, unknown>[];
  check(table.length === 4, `it counts in the room's table like any round (${JSON.stringify(table.map((t) => Object.fromEntries(Object.entries(t).filter(([, v]) => typeof v === "number"))))})`);
  lines.forEach((l) => l.ws.close());
  check(PARTY_GAMES[TYPE].seconds * 60 >= game.runTicks - 60, "its clock is as long as its longest match");
}
