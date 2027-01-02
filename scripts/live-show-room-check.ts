/**
 * live-show-room-check (docs/live/server-plan.md sections 13 and 18): the show channel in one piece. The live Worker in
 * Cloudflare's own runtime (`wrangler dev`), the app's own answer to its asks on a local PostgreSQL 16 with every migration, and
 * the code the TV and the phones themselves run at real sockets. live-show-worker-check has the load, with a stand-in for the app.
 *
 *  1. A TV on its code: the first view is exactly what asking would have told it, and each phone hears a TV is there.
 *  2. The room moves: the TV has it at once, not at its next ask two seconds later; so with a new name.
 *  3. In a round: live scores, a combo and a puzzle's progress reach the TV, and none of it in a dark last round or after it.
 *  4. The live server goes: the TV knows, its live things clear, and asking still works; it comes back by itself.
 *  5. The code closed: the TV is told, once, and doesn't come back. An outsider gets no ticket.
 *
 * Nothing is deployed. Without PostgreSQL's programs it prints a NOTE locally and fails on CI.
 *
 *   bun scripts/live-show-room-check.ts
 */
import { openBrowserLine } from "../src/lib/live/show/browserLine";
import { startPhoneShow } from "../src/lib/live/show/phoneLine";
import { readShowFeed, showFeedHealth, takeShowMessage } from "../src/lib/live/show/tvFeed";
import type { TvAnswer, TvView } from "../src/lib/tv/tv";
import { checker, same } from "./live-field-prove";
import { SIM_SECRET } from "./live-field-sim";
import { LocalWorker, sleep, until } from "./live-rooms-harness";
import { ANON_KEY, callServerFn, installServerFnPlugin, postgresBin, SERVICE_KEY, startLocalDb, startRestServer, userToken, type LocalDb } from "./server-fn-harness";

const check = checker("live-show-room-check");
const quiet = { log: console.log, warn: console.warn, error: console.error };
if (!postgresBin()) {
  console.log("live-show-room-check: NOTE no PostgreSQL programs here, so nothing was run");
  process.exit(process.env["CI"] ? 1 : 0);
}
const db = startLocalDb("live-show-room-");
const worker = new LocalWorker();
const stops: (() => void)[] = [];
try {
  check(db.failed === null, `every migration applies (${db.failed?.file ?? "ok"})`);
  const rest = await startRestServer(db.socketDir);
  stops.push(() => void rest.stop());
  Object.assign(process.env, { SUPABASE_URL: rest.url, SUPABASE_PUBLISHABLE_KEY: ANON_KEY, SUPABASE_SERVICE_ROLE_KEY: SERVICE_KEY });
  await installServerFnPlugin();
  console.log = console.warn = console.error = () => {};
  await run(db);
} catch (error) {
  check(false, `threw ${error instanceof Error ? error.stack?.split("\n").slice(0, 4).join(" | ") : String(error)}`);
} finally {
  await worker.end();
  stops.forEach((stop) => stop());
  db.stop();
  Object.assign(console, quiet);
}
check.report();
process.exit(0);

async function run(local: LocalDb): Promise<void> {
  const duel = await import("../src/lib/duel/duel.functions");
  const { tvCodeFn } = await import("../src/lib/tv/tv.functions");
  const { tvViewFor } = await import("../src/lib/tv/tv.server");
  const { handleShowAsk, phoneShowTicket, showWanted, tvShowTicket } = await import("../src/lib/live/show/app.server");
  const { adminDb } = await import("../src/lib/data/db.server");
  const client = await adminDb();
  const q = (sql: string): string => {
    const out = local.psql(sql);
    if (!out.ok) throw new Error(`psql: ${out.err}`);
    return out.out;
  };
  let asks = 0;
  const app = Bun.serve({
    hostname: "127.0.0.1", port: 0,
    fetch: (req) => (new URL(req.url).pathname === "/api/live/show" ? (asks++, handleShowAsk(req, { client, secret: SIM_SECRET })) : new Response("not found", { status: 404 })),
  });
  stops.push(() => app.stop(true));
  const settings = [`LIVE_HMAC_KEY:${SIM_SECRET}`, `APP_SETTLE_URL:http://127.0.0.1:${app.port}/api/live/settle`, "LIVE_SHOW:on"];
  await worker.start(settings);

  const uid = (n: number): string => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
  const [one, two, outsider] = [uid(1), uid(2), uid(3)] as const;
  q(`INSERT INTO auth.users (id) VALUES ('${one}'), ('${two}'), ('${outsider}')`);
  const made = await callServerFn(duel.createRoomFn, { displayName: "One" }, userToken(one));
  const id = made.roomId as string;
  const joined = await callServerFn(duel.joinRoomFn, { roomCode: made.roomCode, displayName: "Two" }, userToken(two));
  if (!joined.ok) throw new Error(`join: ${JSON.stringify(joined)}`);
  const { code } = (await callServerFn(tvCodeFn, { roomId: id }, userToken(one))) as { code: string };

  /* The TV, as src/routes/tv.tsx runs it. */
  const urlOf = (room: string): string => `${worker.base.replace("http", "ws")}/show/ws?room=${room}`;
  const views: { view: TvAnswer; at: number }[] = [];
  const health: boolean[] = [];
  const tv = openBrowserLine({
    ticket: () => tvShowTicket(client, code, Date.now(), SIM_SECRET),
    sound: () => true,
    onMessage: (msg) => {
      const answer = takeShowMessage(msg, Date.now());
      if (answer) views.push({ view: answer, at: Date.now() });
    },
    onHealth: (healthy) => {
      health.push(healthy);
      showFeedHealth(healthy);
    },
  }, urlOf);
  stops.push(() => tv.stop());
  const shown = (): TvView | null => {
    const last = views.at(-1)?.view;
    return last?.ok ? last : null;
  };

  /* 1. */
  check(await until(() => views.length > 0, 10_000), "the TV is given its room without asking");
  const still = (v: TvAnswer) => ({ ...v, serverNowMs: 0 });
  check(same(still(views.at(-1)!.view), still(await tvViewFor(client, code, Date.now(), true))), "and it is exactly what asking tells it");
  check(await showWanted(client, id, Date.now()), "the room's phones are told to open their lines");
  check((await phoneShowTicket(client, id, outsider, Date.now(), SIM_SECRET)) === null, "nobody outside the room gets one");
  const heard: ({ on: boolean; sound: boolean } | null)[][] = [[], []];
  const phones = [one, two].map((user, i) => startPhoneShow((deps) => openBrowserLine(deps, urlOf), () => phoneShowTicket(client, id, user, Date.now(), SIM_SECRET), (now) => void heard[i]!.push(now)));
  stops.push(() => phones.forEach((p) => p.stop()));
  check(await until(() => heard.every((h) => same(h.at(-1), { on: true, sound: true })), 10_000), `each phone hears that a TV is there with its sound on (${JSON.stringify(heard)})`);

  /* 2 and 3. */
  const json = (v: unknown): string => `$J$${JSON.stringify(v)}$J$::jsonb`;
  const puzzles = ["breaker", "sudoku", "breaker"].map((type, seed) => ({ type, seed, timeLimitMs: 60_000 }));
  q(`UPDATE public.duels SET status = 'in_progress', round_count = 3, puzzles_public = ${json(puzzles)}, round_order = '["breaker", "sudoku", "breaker"]'::jsonb WHERE id = '${id}';
     INSERT INTO public.duel_secrets (duel_id, puzzles_private) VALUES ('${id}', '[{}, {}, {}]'::jsonb) ON CONFLICT (duel_id) DO UPDATE SET puzzles_private = EXCLUDED.puzzles_private`);
  /** The room moves on in the database, and the phones say so as usePhoneShow does; ms until the TV shows it. */
  const move = async (phase: string, round: number, who = "a"): Promise<number> => {
    q(`UPDATE public.duels SET phase = '${phase}', current_round = ${round}, phase_started_at = now(), round_started_at = now() WHERE id = '${id}'`);
    const from = Date.now();
    phones.forEach((p) => p.moved({ at: `in_progress:${phase}`, r: round, f: false, who }));
    const came = await until(() => shown()?.phase === phase && shown()?.round === round, 5_000);
    return came ? views.at(-1)!.at - from : Infinity;
  };
  const took = [await move("round_title", 1), await move("intro", 1), await move("puzzle", 1)];
  check(took.every((ms) => ms < 1_500), `the TV has each step of the room well before its next ask would (${took.join(", ")} ms)`);
  phones[0]!.live(40, null);
  phones[1]!.live(25, 5);
  check(await until(() => same(readShowFeed().scores, { 1: 40, 2: 25 }) && readShowFeed().risks[2] === 5, 4_000), `the live scores of both are on it (${JSON.stringify(readShowFeed().scores)})`);
  phones[0]!.moment("m3");
  check(await until(() => readShowFeed().news.some((n) => n.slot === 1 && "moment" in n.what && n.what.moment === "m3"), 4_000), "and a combo");
  await move("reveal", 1);
  check(Object.keys(readShowFeed().scores).length === 0, "none of the live scores stays up after the round");
  q(`UPDATE public.duel_players SET display_name = 'Renamed' WHERE duel_id = '${id}' AND player_slot = 2`);
  phones.forEach((p) => p.moved({ at: "in_progress:reveal", r: 1, f: false, who: "b" }));
  check(await until(() => shown()?.players.find((p) => p.slot === 2)?.name === "Renamed", 5_000), "a new name is there as soon as it is on the phones");
  await move("puzzle", 2);
  phones[1]!.far(0.5);
  check(await until(() => readShowFeed().far[2] === 0.5, 4_000) && Object.keys(readShowFeed().scores).length === 0, `in a puzzle, how far somebody is, and no score (${JSON.stringify(readShowFeed().far)})`);
  const dark = await move("puzzle", 3);
  phones[0]!.live(99, null);
  await sleep(2_000);
  check(dark < 1_500 && Object.keys(readShowFeed().scores).length === 0, `the last round's scores stay dark (${JSON.stringify(readShowFeed().scores)})`);
  check(shown()?.phase === "puzzle" && asks < 60, `and the app was asked ${asks} times, not twice a second a screen`);

  /* 4. */
  await worker.stop();
  check(await until(() => health.at(-1) === false, 20_000), "the live server goes: the TV knows, and asks for itself again");
  check(!readShowFeed().on && (await tvViewFor(client, code, Date.now(), true)).ok, "nothing live is left on it, and asking answers as it always has");
  check(await until(() => heard.every((h) => h.at(-1) === null), 5_000), "the phones no longer count on it");
  await worker.start(settings);
  check(await until(() => health.at(-1) === true && heard.every((h) => h.at(-1)?.on === true), 20_000), "it comes back: all of them by themselves");

  /* 5. */
  const told = views.length;
  q(`DELETE FROM public.room_tv_codes WHERE code = '${code}'`);
  phones[0]!.moved({ at: "in_progress:reveal", r: 3, f: false, who: "b" });
  check(await until(() => views.slice(told).some(({ view }) => !view.ok && view.reason === "code"), 15_000), "a code that opens nothing any more: the TV is told");
  const after = health.length;
  await sleep(3_000);
  check(health.at(-1) === false && health.length <= after + 1, "and it doesn't come back");
}
