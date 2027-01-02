/**
 * tv-show-room-check (docs/live/tv-show.md): whole games of 2, 8 and 16 players, from lobby to winner, on a television. The
 * rooms are real ones in a local PostgreSQL 16 with every migration, made and joined by the app's own server functions; the
 * show channel is the live Worker in Cloudflare's own runtime (`wrangler dev`); the phones' ends are the phones' own code at
 * real sockets; and the television is the real /tv page in Chromium, its one socket joined to that Worker.
 *
 *  1. The door: only a room whose host is let in has the show. Another host's room, a shut door and a room with no TV are told
 *     exactly what they are told today, and the phones of a room without a TV open nothing.
 *  2. Lobby to winner: each step is on the TV well before its next ask two seconds later would have brought it; every
 *     name is there whole; live points reach the stacks; a stack locks when its player finishes, and is marked.
 *  3. Nothing early: no answer, no stored score before the round has ended, nothing at all of a dark last round.
 *     Of the runs themselves, for the live pictures, the TV has only what everybody still playing has passed; no phone has any.
 *  4. Every score on the board, the lanes, the standings and the winner's screen is the one stored in the database.
 *  5. A TV that loses its line and comes back, and one that joins in the middle, show what the first TV shows.
 *  6. The door is shut in the middle of a game: the TV goes back to the usual screens by itself.
 *
 * Nothing is deployed. Without PostgreSQL's programs it prints a NOTE locally and fails on CI.
 *
 *   bun scripts/tv-show-room-check.ts [--times]
 */
import { chromium, type Browser, type Page, type WebSocketRoute } from "playwright";
import { openBrowserLine } from "../src/lib/live/show/browserLine";
import { startPhoneShow, type PhoneShow } from "../src/lib/live/show/phoneLine";
import { LANES_FROM_MS, STAND } from "../src/lib/tv/show/model";
import { placingPoints } from "../src/lib/duel/scoringMode";
import type { TvView } from "../src/lib/tv/tv";
import { chromiumPath, puzzleFor } from "./arcade-viewport-lib";
import { DEVICE_INIT } from "./device-emulation";
import { checker } from "./live-field-prove";
import { SIM_SECRET } from "./live-field-sim";
import { LocalWorker, sleep, until } from "./live-rooms-harness";
import { startSafeAreaServer } from "./safe-area-server";
import { ANON_KEY, callServerFn, installServerFnPlugin, postgresBin, SERVICE_KEY, startLocalDb, startRestServer, userToken, type LocalDb } from "./server-fn-harness";
import { logAt, storedRun } from "./tv-show/runs";
import { tvShowSource, TV_SHOW_FILE } from "./tv-show/plugin";

const check = checker("tv-show-room-check");
const quiet = { log: console.log, warn: console.warn, error: console.error };
if (!postgresBin()) {
  console.log("tv-show-room-check: NOTE no PostgreSQL programs here, so nothing was run");
  process.exit(process.env["CI"] ? 1 : 0);
}

/* The app as `JOULZ_TV_SHOW=1` builds it: the same change to the same file. */
Bun.plugin({
  name: "tv-show-on",
  setup(build) {
    build.onLoad({ filter: new RegExp(`${TV_SHOW_FILE.replace(/[/.]/g, "\\$&")}$`) }, async ({ path }) => ({ contents: tvShowSource(await Bun.file(path).text()), loader: "ts" }));
  },
});

/** Names of every length the app allows, the longest 16 letters. */
const NAMES = ["Jo", "Electromagnetic9", "Bartholomew_Smit", "Al", "CinnamonRocket88", "NorthernLights77", "Priya", "WWWWWWWWWWWWWWWW", "ElectricMarmot99", "Kit", "MountainRunner82", "Nkechi", "ThunderBadger_01", "Sam", "GrandmaWinsAgain", "Lu"];
const TYPES = ["vertigo", "queens", "downhill"];
const FILM = storedRun("vertigo");
const PUZZLES = TYPES.map((t) => (t === "vertigo" ? FILM.puzzle : puzzleFor(t)));
/** Live and stored are apart on purpose: whatever the TV shows early would give itself away. */
const liveOf = (slot: number, round: number) => 20 + ((slot * 37 + round * 11) % 90);
const storedOf = (slot: number, round: number) => 101 + ((slot * 53 + round * 29) % 97);
const NEXT_ASK_MS = 2_000;

const db = startLocalDb("tv-show-room-");
const worker = new LocalWorker();
const stops: (() => unknown)[] = [];
const times: string[] = [];
const began = Date.now();
const trace = (what: string) => process.argv.includes("--times") && process.stderr.write(`  ${((Date.now() - began) / 1000).toFixed(1)} s  ${what}\n`);
try {
  check(db.failed === null, `every migration applies (${db.failed?.file ?? "ok"})`);
  const rest = await startRestServer(db.socketDir);
  stops.push(() => rest.stop());
  Object.assign(process.env, { SUPABASE_URL: rest.url, SUPABASE_PUBLISHABLE_KEY: ANON_KEY, SUPABASE_SERVICE_ROLE_KEY: SERVICE_KEY, LIVE_HMAC_KEY: SIM_SECRET });
  await installServerFnPlugin();
  const [server, browser] = await Promise.all([startSafeAreaServer({ cacheDir: "node_modules/.vite-tv-show-room", buildId: "tv-show-room" }), chromium.launch({ executablePath: chromiumPath() })]);
  stops.push(() => browser.close(), () => server.close());
  console.log = console.warn = console.error = () => {};
  await run(db, browser, server.origin);
} catch (error) {
  check(false, `threw ${error instanceof Error ? error.stack?.split("\n").slice(0, 5).join(" | ") : String(error)}`);
} finally {
  await worker.end();
  for (const stop of stops.reverse()) await stop();
  db.stop();
  Object.assign(console, quiet);
}
if (process.argv.includes("--times")) for (const t of times) console.log(`  ${t}`);
check.report();
process.exit(0);

async function run(local: LocalDb, browser: Browser, origin: string): Promise<void> {
  const duel = await import("../src/lib/duel/duel.functions");
  const { tvCodeFn } = await import("../src/lib/tv/tv.functions");
  const { tvViewFor } = await import("../src/lib/tv/tv.server");
  const { showTicketFn, tvShowTicketFn } = await import("../src/lib/live/show/show.functions");
  const { handleShowAsk, phoneShowTicket, tvShowTicket } = await import("../src/lib/live/show/app.server");
  const { adminDb } = await import("../src/lib/data/db.server");
  const client = await adminDb();
  const q = (sql: string): string => {
    const out = local.psql(sql);
    if (!out.ok) throw new Error(`psql: ${out.err}`);
    return out.out;
  };
  const app = Bun.serve({ hostname: "127.0.0.1", port: 0, fetch: (req) => (new URL(req.url).pathname === "/api/live/show" ? handleShowAsk(req, { client, secret: SIM_SECRET }) : new Response("not found", { status: 404 })) });
  stops.push(() => app.stop(true));
  await worker.start([`LIVE_HMAC_KEY:${SIM_SECRET}`, `APP_SETTLE_URL:http://127.0.0.1:${app.port}/api/live/settle`, "LIVE_SHOW:on"]);
  const urlOf = (room: string): string => `${worker.base.replace("http", "ws")}/show/ws?room=${room}`;

  let users = 0;
  q(`INSERT INTO auth.users (id) SELECT ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid FROM generate_series(1, 60) n`);
  const uid = (n: number): string => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
  const newUser = (): string => uid(++users);
  const host = newUser();
  const stranger = newUser();
  const json = (v: unknown): string => `$J$${JSON.stringify(v)}$J$::jsonb`;
  const door = (open: boolean) => q(`UPDATE public.live_door SET open = ${open}, hosts = ARRAY['${host}'::uuid]`);

  async function makeRoom(owner: string, name: string): Promise<{ id: string; roomCode: string; code: string }> {
    const made = await callServerFn(duel.createRoomFn, { displayName: name }, userToken(owner));
    const { code } = (await callServerFn(tvCodeFn, { roomId: made.roomId }, userToken(owner))) as { code: string };
    return { id: made.roomId as string, roomCode: made.roomCode as string, code };
  }
  async function join(roomCode: string, name: string): Promise<string> {
    const user = newUser();
    const joined = await callServerFn(duel.joinRoomFn, { roomCode, displayName: name }, userToken(user));
    if (!joined.ok) throw new Error(`join: ${JSON.stringify(joined)}`);
    return user;
  }
  const beat = async (roomId: string, user: string) => (await callServerFn(duel.heartbeatFn, { roomId }, userToken(user))) as Record<string, unknown>;

  /* 1. The door. */
  const plain = await makeRoom(stranger, "Somebody");
  const seen = async (code: string) => (await tvViewFor(client, code, Date.now(), true)) as TvView;
  check(!("show" in (await seen(plain.code))), "the door shut: no room has the show");
  door(true);
  await sleep(5_100);
  check(!("show" in (await seen(plain.code))), "open, a room another person hosts still hasn't");
  check((await callServerFn(tvShowTicketFn, { code: plain.code }, userToken(stranger))) === "off" && (await callServerFn(showTicketFn, { roomId: plain.id }, userToken(stranger))) === "off", "its TV and its phones are told there is no channel");
  const strangers = await beat(plain.id, stranger);
  check(!("show" in strangers), `and its heartbeat asks for no line (${Object.keys(strangers).join(", ")})`);

  /** A television: the real page, its socket joined to the Worker. */
  async function television(room: { id: string; code: string }) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    await context.addInitScript(DEVICE_INIT);
    // Three televisions without a graphics card on one computer would find themselves slow, and a slow screen goes without pictures.
    await context.addInitScript(() => void Object.assign(window, { __duelzEffects: "full" }));
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const lines: { down: WebSocketRoute; up: WebSocket }[] = [];
    const heard: string[] = [];
    await page.routeWebSocket(/\/live\/show\/ws/, (down) => {
      const up = new WebSocket(urlOf(new URL(down.url()).searchParams.get("room") ?? ""));
      const waiting: string[] = [];
      lines.push({ down, up });
      up.onopen = () => waiting.splice(0).forEach((m) => up.send(m));
      up.onmessage = (e) => {
        heard.push(String(e.data));
        down.send(String(e.data));
      };
      up.onclose = () => void down.close({ code: 4999 }).catch(() => undefined);
      down.onMessage((m) => (up.readyState === WebSocket.OPEN ? up.send(String(m)) : waiting.push(String(m))));
      down.onClose(() => up.close());
    });
    const fresh = async () => ({ __harnessTv: await seen(room.code), __harnessTvTicket: await tvShowTicket(client, room.code, Date.now(), SIM_SECRET) });
    await page.addInitScript((v) => void Object.assign(window, { __harness: { puzzles: {}, verdict: { isCorrect: true, score: 0 }, latencyMs: 0, submissions: [], verdictAt: null, search: { code: "ZK4P" } }, __DUELZ_SHOW_CHANNEL__: true, ...(v as object) }), (await fresh()) as never);
    await page.goto(`${origin}/safe-area.html?mode=tv`, { timeout: 180_000 });
    await page.waitForSelector("[data-tv-beat]", { timeout: 60_000 }).catch((e: Error) => {
      throw new Error(`the TV never came on: ${errors.join(" | ") || "nothing wrong on the page"}; ${e.message}`);
    });
    return {
      page, errors, heard, lines,
      /** The line is cut, and what asking would bring is what it is now. */
      async cut() {
        await page.evaluate((v) => void Object.assign(window, v), (await fresh()) as never);
        lines.at(-1)!.up.close();
      },
      close: () => context.close(),
    };
  }
  const shows = (page: Page, what: string, ms = 5_000) => page.waitForFunction((b) => document.querySelector("[data-tv-beat]")?.getAttribute("data-tv-beat") === b, what, { timeout: ms, polling: 20 }).then(() => true, () => false);
  /** Every stack as drawn: what it says, and how high it stands. */
  const stacks = (page: Page) =>
    page.evaluate(() =>
      Object.fromEntries(
        [...document.querySelectorAll<HTMLElement>(".tvs-layer:not([data-tvs-leaving]) .tvs-stack[data-tv-player]")].map((el) => [
          el.dataset["tvPlayer"]!,
          { base: Number(el.dataset["tvBase"]), gain: el.dataset["tvGain"] === undefined ? null : Number(el.dataset["tvGain"]), place: el.dataset["tvPlace"] ?? null, home: el.dataset["finished"] !== undefined, total: el.querySelector(".tvs-total")?.textContent ?? null, name: el.querySelector(".tvs-name")?.textContent ?? "" },
        ]),
      ),
    );
  const text = (page: Page) => page.evaluate(() => [...document.querySelectorAll(".tvs-layer:not([data-tvs-leaving]), .tvs header")].map((e) => (e as HTMLElement).innerText).join("\n"));

  async function evening(n: number): Promise<void> {
    const who = `${n} players`;
    const ok = (good: boolean, what: string) => {
      check(good, `${who}: ${what}`);
      trace(`${good ? "" : "NOT "}${who}: ${what}`);
    };
    const room = await makeRoom(host, NAMES[0]!);
    const people = [host];
    // One comes in as a phone does; the rest are as it left them, each in their own seat; the last comes in while the TV looks on.
    if (n > 2) people.push(await join(room.roomCode, NAMES[1]!));
    while (people.length < n - 1) people.push(newUser());
    const taken = q(`SELECT colour FROM public.duel_players WHERE duel_id = '${room.id}'`).split("\n").map(Number);
    const free = Array.from({ length: 32 }, (_, c) => c).filter((c) => !taken.includes(c));
    const copies = people.slice(2).map((user, i) => `('${user}', ${i + 3}, $N$${NAMES[i + 2]!}$N$, ${free[i]})`);
    if (copies.length)
      q(`INSERT INTO public.duel_players SELECT (jsonb_populate_record(p, jsonb_build_object('id', gen_random_uuid(), 'user_id', v.u, 'public_id', gen_random_uuid(), 'player_slot', v.s, 'display_name', v.d, 'colour', v.c))).*
         FROM public.duel_players p, (VALUES ${copies.join(", ")}) v(u, s, d, c) WHERE p.duel_id = '${room.id}' AND p.player_slot = 2`);
    // Both ways a room keeps score: eight by places, the others by points.
    const places = n === 8;
    q(`UPDATE public.duels SET scoring_mode = '${places ? "placings" : "total"}' WHERE id = '${room.id}'`);
    ok(!("show" in (await beat(room.id, host))), "before a TV has come, the phones are told of none");
    const tv = await television(room);
    const { page } = tv;
    ok(await until(() => tv.heard.some((m) => m.includes('"m":"view"')), 10_000), "the TV's line is up, on the real channel");
    ok((await beat(room.id, host))["show"] === true, "now the heartbeat tells the phones to open theirs");
    const phones: PhoneShow[] = [];
    /** Every kind of thing a phone of this room has been told over the channel. */
    const told = new Set<string>();
    const phone = (user: string) => phones.push(startPhoneShow((deps) => openBrowserLine({ ...deps, onMessage: (msg) => (told.add(msg.m), deps.onMessage(msg)) }, urlOf), () => phoneShowTicket(client, room.id, user, Date.now(), SIM_SECRET), () => {}));
    people.forEach(phone);
    stops.push(() => phones.forEach((p) => p.stop()));

    /* Lobby: somebody arrives. */
    const arrives = NAMES[n - 1]!;
    people.push(await join(room.roomCode, arrives));
    phone(people.at(-1)!);
    const from = Date.now();
    phones.forEach((p) => p.moved({ at: "waiting:starting", r: 0, f: false, who: `a${n}` }));
    await page.waitForFunction((count) => document.querySelectorAll(".tvs-layer:not([data-tvs-leaving]) [data-tv-player]").length === count, n, { timeout: 5_000, polling: 20 }).catch(() => undefined);
    const lobby = await text(page);
    times.push(`${who}: somebody arrives, on the TV after ${Date.now() - from} ms`);
    ok(NAMES.slice(0, n).every((name) => lobby.includes(name)) && lobby.includes(room.roomCode) && lobby.includes(`${n} in`), `the lobby has the code, everybody's whole name and ${n} in`);

    /* Somebody says they're ready, as a phone does: the server marks it, and the TV counts. */
    const isReady = people[1]!;
    await callServerFn(duel.lobbyReadyFn, { roomId: room.id }, userToken(isReady));
    await callServerFn(duel.lobbyReadyFn, { roomId: room.id }, userToken(isReady));
    phones[1]!.moved({ at: "waiting:starting", r: 0, f: false, who: `r${n}` });
    const count = n === 2 ? "2 in, everybody’s ready" : `2 in, ${n - 2} to come`;
    ok(await page.waitForFunction((want) => document.querySelector(".tvs-layer:not([data-tvs-leaving]) [data-tv-fact]")?.textContent === want, count, { timeout: 5_000, polling: 20 }).then(() => true, () => false), `somebody is ready: ${count}`);
    ok((await page.locator(".tvs-layer:not([data-tvs-leaving]) .tvs-coin[data-half]").count()) === n - 2 && q(`SELECT count(*) FROM public.duel_players WHERE duel_id = '${room.id}' AND ready_round = 1`) === "1", "the others are dimmed, and the mark is stored once");
    ok((await beat(room.id, isReady))["stage"] === true, "a phone knows the show is on the TV, its sound on or off");

    /* The game, as the room keeps it: the phases begin in the database, and the phones see them. */
    q(`UPDATE public.duels SET status = 'in_progress', round_count = 3, puzzles_public = ${json(PUZZLES)}, round_order = ${json(TYPES)}, selected_categories = selected_categories || '["pace:1", "moments:1"]'::jsonb WHERE id = '${room.id}';
       INSERT INTO public.duel_secrets (duel_id, puzzles_private) VALUES ('${room.id}', '[{"solution":"SECRET-1"}, {"solution":"SECRET-2"}, {"solution":"SECRET-3"}]'::jsonb) ON CONFLICT (duel_id) DO UPDATE SET puzzles_private = EXCLUDED.puzzles_private`);
    let step = 0;
    const late: number[] = [];
    const move = async (phase: string, round: number, beatName: string, ago = 0, status = "in_progress"): Promise<void> => {
      q(`UPDATE public.duels SET status = '${status}', phase = '${phase}', current_round = ${round}, phase_started_at = now() - interval '${ago} milliseconds', round_started_at = now() - interval '${ago} milliseconds' WHERE id = '${room.id}'`);
      const at = Date.now();
      phones.forEach((p) => p.moved({ at: `${status}:${phase}`, r: round, f: false, who: `b${++step}` }));
      const came = await shows(page, beatName);
      late.push(came ? Date.now() - at : Infinity);
      if (!came) ok(false, `${phase} of round ${round} should show ${beatName}, not ${await page.evaluate(() => document.querySelector("[data-tv-screen]")?.outerHTML.slice(0, 200))}`);
    };
    const finish = (slot: number, round: number) =>
      q(`INSERT INTO public.round_results (duel_id, player_slot, round_number, score, is_correct) VALUES ('${room.id}', ${slot}, ${round}, ${storedOf(slot, round)}, true) ON CONFLICT DO NOTHING;
         UPDATE public.duel_players SET submitted_round = ${round} WHERE duel_id = '${room.id}' AND player_slot = ${slot}`);
    const slots = Array.from({ length: n }, (_, i) => i + 1);
    const earned = (slot: number, round: number) => (places ? placingPoints(n, 1 + slots.filter((o) => storedOf(o, round) > storedOf(slot, round)).length) : storedOf(slot, round));
    const total = (slot: number, rounds: number) => Array.from({ length: rounds }, (_, r) => earned(slot, r + 1)).reduce((a, b) => a + b, 0);
    /** The round's own points as a stack has them: on top of it, or, where places are what counts, the whole of it. */
    type Drawn = Awaited<ReturnType<typeof stacks>>[string] | undefined;
    const points = (s: Drawn): number | null => (!s ? null : places ? (s.gain === null && s.total !== null ? Number(s.total) : null) : s.gain);

    await move("starting", 1, "lineup", 4_000);
    const cards = await text(page);
    ok(NAMES.slice(0, n).every((name) => cards.includes(name)), "the line-up has every name");
    await move("round_title", 1, "title", 1_000);
    ok(!/Vertigo/.test(await text(page)), "the title says the category, and the game stays a secret until the phones have it");
    await move("intro", 1, "intro", 1_000);
    ok(/Vertigo/.test(await text(page)), "then the game");

    /* Round 1: live points, and somebody finishes. */
    await move("puzzle", 1, "live", 5_000);
    const roundOn = Date.now();
    slots.forEach((slot, i) => phones[i]!.live(liveOf(slot, 1), null));
    const sent = Date.now();
    const same = async (want: (slot: number) => number, at: (s: Awaited<ReturnType<typeof stacks>>[string]) => number | null, ms = 5_000): Promise<boolean> => {
      for (const end = Date.now() + ms; ; await sleep(60)) {
        const now = await stacks(page);
        if (slots.every((slot) => now[slot] && at(now[slot]!) === want(slot))) return true;
        if (Date.now() > end) return false;
      }
    };
    ok(await same((slot) => liveOf(slot, 1), points), "everybody's live points are on their stacks");
    times.push(`${who}: live points, on the TV after ${Date.now() - sent} ms`);

    /* The games themselves: each phone says its run, and the TV has what everybody has passed. */
    const runTo = (slot: number, tick: number) => phones[slot - 1]!.run(FILM.puzzle, { ...logAt(FILM, tick), state: { best: tick * 100 } });
    const seenOf = () => tv.heard.filter((m) => m.includes('"m":"pics"')).flatMap((m) => (JSON.parse(m) as { s: [number, { tk: number }][] }).s);
    slots.slice(0, -1).forEach((slot) => runTo(slot, 1_500));
    await sleep(700);
    ok(seenOf().length === 0, "one player has said nothing of their game: the TV is told nothing of anybody's");
    runTo(n, 1_000);
    ok(await until(() => seenOf().length > 0, 3_000), "they are as far as the first moments");
    await sleep(200);
    ok(seenOf().every(([slot, piece]) => slot === n && piece.tk <= 1_000), `and only what they have passed goes (${[...new Set(seenOf().map(([slot]) => slot))].join(", ")})`);
    const frames = () => page.evaluate(() => [...document.querySelectorAll<HTMLElement>("[data-tv-picture]")].filter((e) => e.dataset["tvPicture"]).map((e) => ({ slot: Number(e.dataset["tvPicture"]), name: e.querySelector(".tvs-run-name")?.textContent ?? "", tick: Math.max(0, ...[...e.querySelectorAll("canvas")].map((c) => Number(c.dataset["tick"] ?? 0))) })));
    let far = 1_500;
    const asked = Date.now();
    let up: Awaited<ReturnType<typeof frames>> = [];
    for (const end = Date.now() + 15_000; Date.now() < end && up.length < (n > 8 ? 1 : 2); ) {
      slots.forEach((slot) => runTo(slot, far));
      far += 30;
      await sleep(500);
      up = await frames();
    }
    times.push(`${who}: the live pictures, up after ${Date.now() - asked} ms`);
    ok(up.length === (n > 8 ? 1 : 2) && up.every((f) => f.tick > 0 && f.tick <= far && f.name === NAMES[f.slot - 1]), `the games being played are on the TV, each under its player's name (${JSON.stringify(up)})`);
    ok([...told].every((m) => m === "tv"), `and no phone is told any of it (${[...told].join(", ")})`);
    finish(1, 1);
    phones[0]!.moved({ at: "in_progress:puzzle", r: 1, f: true, who: `c${n}` });
    await page.waitForFunction(() => !!document.querySelector('.tvs-stack[data-tv-player="1"][data-finished]'), undefined, { timeout: 5_000 }).catch(() => undefined);
    for (const end = Date.now() + 5_000; Date.now() < end && points((await stacks(page))[2]) !== liveOf(2, 1) + 7; ) {
      // A game says its score over and over, and the phone passes on one a second.
      phones[1]!.live(liveOf(2, 1) + 7, null);
      await sleep(60);
    }
    let now = await stacks(page);
    ok(now[1]?.home === true && points(now[1]) === liveOf(1, 1), `who finishes is marked, and their stack is locked where it was (${points(now[1])})`);
    ok(points(now[2]) === liveOf(2, 1) + 7 && !now[2]!.home, `while the others go on (${JSON.stringify(now[2])}, sent ${liveOf(2, 1) + 7})`);
    /* Points at risk: an outline over the block, until they are safe or lost. */
    const risky = n === 2 ? 2 : 3;
    const outline = () => page.locator(`.tvs-layer:not([data-tvs-leaving]) [data-tv-risk="${risky}"]`).count();
    const scoreOf = (slot: number) => liveOf(slot, 1) + (slot === 2 ? 7 : 0);
    const risks = async (risk: number | null, want: number): Promise<boolean> => {
      for (const end = Date.now() + 5_000; Date.now() < end; await sleep(60)) {
        phones[risky - 1]!.live(scoreOf(risky), risk);
        if ((await outline()) === want) return true;
      }
      return false;
    };
    ok((await risks(15, 1)) && points((await stacks(page))[risky]) === scoreOf(risky), "points at risk stand over a stack, and aren’t counted in it");
    ok(await risks(0, 0), "and go when they are safe or lost");

    /* Somebody brilliant: the lowest passes everybody. */
    if (n > 4) {
      const low = slots.slice(3).reduce((a, b) => (scoreOf(a) <= scoreOf(b) ? a : b));
      // A TV that has come into a round takes its first seconds to hear everybody: nobody climbs in them.
      await sleep(Math.max(0, roundOn + 5_500 - Date.now()));
      const cutTo = async (): Promise<string | null> => {
        for (const end = Date.now() + 20_000; Date.now() < end; await sleep(60)) {
          phones[low - 1]!.live(190, null);
          const slot = await page.evaluate(() => document.querySelector(".tvs-layer:not([data-tvs-leaving]) [data-tv-cut]")?.getAttribute("data-tv-cut") ?? null);
          if (slot) return slot;
        }
        return null;
      };
      const cutSlot = await cutTo();
      const words = await page.waitForFunction(() => /to 1st in|takes the lead/.test(document.querySelector(".tvs-layer:not([data-tvs-leaving]) [data-tv-fact]")?.textContent ?? ""), undefined, { timeout: 4_000, polling: 50 }).then(() => true, () => false);
      ok(cutSlot === String(low) && words, `somebody climbs past everybody: the TV cuts to ${NAMES[low - 1]!}`);
    }
    ok(!tv.heard.some((m) => m.includes(String(`"score":${storedOf(1, 1)}`)) || m.includes("SECRET")), "the TV has been told no stored score and no answer");

    /* The line drops and comes back. */
    const had = tv.lines.length;
    await tv.cut();
    await sleep(400);
    ok((await shows(page, "live", 200)) && points((await stacks(page))[1]) === liveOf(1, 1), "the line drops: the show stays as it was");
    ok(await until(() => tv.lines.length > had && tv.lines.at(-1)!.up.readyState === WebSocket.OPEN, 10_000), "and comes back by itself");

    /* The round ends: answers on the phones, race lanes, board, standings. */
    slots.forEach((slot) => finish(slot, 1));
    await move("reveal", 1, "over");
    now = await stacks(page);
    ok(slots.every((slot) => now[slot]?.home) && /answer’s on your phone/.test(await text(page)), "the reveal: everybody is in, and sent to their phones");
    const { show } = await seen(room.code);
    ok(!!show && show.holdMs >= 8_000 && show.lanesMs === 6_000, `it lasts the room's own time, then the lanes (${show?.holdMs} and ${show?.lanesMs} ms)`);
    await move("reveal", 1, "lanes", show!.holdMs + LANES_FROM_MS);
    ok(await same((slot) => storedOf(slot, 1), points), "the lanes end at the stored scores");
    await move("result", 1, "board", 300);
    ok(await same((slot) => (places ? storedOf(slot, 1) : total(slot, 1)), (s) => Number(s.total)), "the round board: the same");
    await move("standings", 1, "standings", (show!.lead?.ms ?? 0) + STAND.line + 2_100);
    ok(await same((slot) => total(slot, 1), (s) => Number(s.total)), "the standings: the stored totals");
    now = await stacks(page);
    ok(slots.every((slot) => now[slot]!.place === String(slots.filter((o) => total(o, 1) > total(slot, 1)).length + 1)), "and everybody's place by them");

    /* Round 2: a puzzle has no points, only how far. */
    await move("round_title", 2, "title", 1_000);
    await move("puzzle", 2, "live", 5_000);
    slots.forEach((_, i) => phones[i]!.far(0.5));
    ok(await page.waitForFunction((count) => [...document.querySelectorAll(".tvs-ring-far")].filter((c) => { const s = (c as SVGElement).style; return Math.abs(Number(s.strokeDashoffset) / parseFloat(s.strokeDasharray) - 0.5) < 0.03; }).length === count, n, { timeout: 5_000 }).then(() => true, () => false), "a puzzle: a ring a player, half round");
    now = await stacks(page);
    ok(slots.every((slot) => now[slot]!.gain === null && now[slot]!.total === (places ? null : String(total(slot, 1)))), "and no points for the round");
    slots.forEach((slot) => finish(slot, 2));
    await move("result", 2, "board", 300);
    await move("standings", 2, "standings", 8_000);
    ok(await same((slot) => total(slot, 2), (s) => Number(s.total)), "after two rounds the totals are the stored ones");

    /* The interval, in a game long enough to have one: after the standings' own time, on the same channel. */
    const plainLength = (await seen(room.code)).phaseDueAtMs;
    q(`UPDATE public.duels SET round_count = 4, selected_categories = selected_categories || '["interval:1"]'::jsonb WHERE id = '${room.id}'`);
    await move("standings", 2, "standings", 6_000);
    const rest = await seen(room.code);
    ok(plainLength !== null && rest.phaseDueAtMs! - rest.phaseStartedAtMs! >= 18_000 && !!rest.show?.interval?.awards.length, `the interval: the standings last ten seconds longer (${rest.phaseDueAtMs! - rest.phaseStartedAtMs!} ms)`);
    await move("standings", 2, "interval", rest.show!.interval!.at + 200);
    await sleep(500);
    const best = slots.reduce((a, b) => (storedOf(b, 1) > storedOf(a, 1) ? b : a));
    const award = await page.evaluate(() => (document.querySelector("[data-tv-moment=interval]") as HTMLElement | null)?.innerText ?? "");
    ok(award.includes(NAMES[best - 1]!) && award.includes(String(storedOf(best, 1))) && /Fastest start/.test(award) && (await page.locator("[data-tv-award=start]").count()) === 1, `its first award is the stored best of round one (${NAMES[best - 1]}, ${storedOf(best, 1)})`);
    await callServerFn(duel.advancePhaseFn, { roomId: room.id }, userToken(host));
    ok(q(`SELECT phase FROM public.duels WHERE id = '${room.id}'`) === "standings", "a phone's clock doesn't end it early");
    await callServerFn(duel.advancePhaseFn, { roomId: room.id, hostNext: true }, userToken(host));
    ok(q(`SELECT phase FROM public.duels WHERE id = '${room.id}'`) !== "standings", "the host's Continue does");
    q(`UPDATE public.duels SET round_count = 3, selected_categories = selected_categories - 'interval:1' WHERE id = '${room.id}'`);

    /* The last round is dark. */
    await move("round_title", 3, "title", 1_000);
    await move("puzzle", 3, "live", 5_000);
    const before = tv.heard.length;
    slots.forEach((slot, i) => phones[i]!.live(liveOf(slot, 3), null));
    finish(2, 3);
    phones[1]!.moved({ at: "in_progress:puzzle", r: 3, f: true, who: `d${n}` });
    await sleep(1_500);
    now = await stacks(page);
    ok(/Lights out/.test(await text(page)) && slots.every((slot) => now[slot]!.gain === null && now[slot]!.total === null), "the last round: the lights are out and no stack has a figure");
    ok(now[2]?.home === true && new Set(slots.map((slot) => now[slot]!.base)).size === 1, "they stand at one height, and who is home is marked");
    ok(!tv.heard.slice(before).some((m) => m.includes('"m":"live"')), "and the channel sends nothing live");

    /* A second TV comes in now. */
    const second = await television(room);
    ok(await until(() => second.heard.length > 0, 10_000) && (await shows(second.page, "live")), "a TV that joins now");
    await sleep(700);
    ok(JSON.stringify(await stacks(second.page)) === JSON.stringify(now), "shows what the first one shows");
    await second.close();

    slots.forEach((slot) => finish(slot, 3));
    await move("result", 3, "held", 300);
    now = await stacks(page);
    ok(slots.every((slot) => now[slot]!.total === null) && !tv.heard.slice(before).some((m) => m.includes(`"score":${storedOf(1, 3)}`)), "the scores are in, and it doesn't say them");
    await move("winner_reveal", 3, "winner", 1_200);
    const end = (await seen(room.code)).standings.map((s) => s.slot);
    ok(!new RegExp(`${NAMES[end[0]! - 1]} wins`).test(await text(page)), "the winner isn't named before the room's own moment");
    await move("winner_reveal", 3, "winner", 20_000);
    // The same screen, later on: it is on it when the last of the names is.
    await page.waitForSelector("[data-tv-settled]", { timeout: 5_000 }).catch(() => undefined);
    await sleep(700);
    const winner = await page.evaluate(() => ({
      cards: [...document.querySelectorAll<HTMLElement>("[data-tv-winner]")].map((e) => [Number(e.dataset["tvPlayer"]), Number(e.querySelector("[data-tv-total]")?.getAttribute("data-tv-total"))]),
      rest: [...document.querySelectorAll<HTMLElement>('[data-tv-moment="winner"] .tvs-stack')].map((e) => [Number(e.dataset["tvPlayer"]), Number(e.querySelector(".tvs-total")?.textContent)]),
    }));
    const said = await text(page);
    ok(said.includes(`${NAMES[end[0]! - 1]} wins`), `${NAMES[end[0]! - 1]} wins`);
    ok(JSON.stringify(new Map([...winner.cards, ...winner.rest].map(([s, t]) => [s, t] as const)).size) === String(n) && [...winner.cards, ...winner.rest].every(([slot, t]) => t === total(slot!, 3)) && winner.cards[0]?.[0] === end[0], "everybody is there with their stored total");
    await move("winner_reveal", 3, "final", 30_000, "finished");

    const steady = late.filter((ms) => ms < NEXT_ASK_MS).length;
    times.push(`${who}: steps of the room, on the TV after ${Math.round(late.reduce((a, b) => a + b, 0) / late.length)} ms on average, ${Math.max(...late)} at most`);
    ok(steady === late.length, `all ${late.length} steps were on the TV before its next ask would have been (${Math.max(...late)} ms at most)`);
    ok(tv.errors.length === 0, `nothing went wrong on the page (${tv.errors.join(" | ") || "ok"})`);

    /* 6. */
    if (n === 2) closing = { page, phones, id: room.id };
    else await tv.close();
  }
  let closing: { page: Page; phones: PhoneShow[]; id: string } | null = null;
  const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7).split(",").map(Number);
  await Promise.all([2, 8, 16].filter((n) => !only || only.includes(n)).map((n) => evening(n)));
  // The interval is settled as a room starts: with the show on a TV then, and not without one.
  if (!only || only.includes(2)) {
    const start = async (watched: boolean): Promise<string> => {
      const room = await makeRoom(host, "Priya");
      await join(room.roomCode, "Sam");
      if (watched) await seen(room.code);
      const answer = await callServerFn(duel.startRoomFn, { roomId: room.id }, userToken(host));
      const kept = q(`SELECT status || ' ' || selected_categories::text FROM public.duels WHERE id = '${room.id}'`);
      return (answer as { ok: boolean }).ok ? kept : JSON.stringify(answer);
    };
    const [withTv, without] = [await start(true), await start(false)];
    check(/^in_progress/.test(withTv) && withTv.includes('"interval:1"'), `a room that starts with the show on its TV has an interval (${withTv})`);
    check(/^in_progress/.test(without) && !without.includes("interval"), `one with no TV has none (${without})`);
  }
  if (closing) {
    const { page, phones } = closing as { page: Page; phones: PhoneShow[] };
    door(false);
    await sleep(5_100);
    phones.forEach((p) => p.moved({ at: "finished:winner_reveal", r: 3, f: false, who: "z" }));
    check(await page.waitForFunction(() => !document.querySelector("[data-tv-beat]") && !!document.querySelector("[data-tv-screen]"), undefined, { timeout: 20_000 }).then(() => true, () => false), "the door is shut: the TV goes back to its usual screens by itself");
  }
}
