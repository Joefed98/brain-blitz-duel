/**
 * live-deal-check (docs/live/server-plan.md section 18): how a round comes to be played live, from the lobby to the result.
 *
 *  1. Off, as the app is: no phone says anything, no room reads anything, and what a phone sends is not kept.
 *  2. The phone's word: only the games it has a screen for that the live server is running; any doubt is an empty list.
 *  3. The deal, in real rooms on a local PostgreSQL 16 with every migration: the same puzzle as an ordinary room's with a
 *     stamp and its own clock, the same for both players; and the ordinary round for every doubt (a silent phone, an old word,
 *     a third player, a rated match, a database that doesn't answer).
 *  4. The seat: from the app's ticket, through the live Worker in Cloudflare's own runtime (`wrangler dev`), two phones play a
 *     dealt round to its end by the code a screen will use, and the room moves on with the stored result.
 *  5. The round's stage: it takes the seat once, gives it up with the round, submits nothing, and needs a screen.
 *  6. No challenge is made from a round played live, and when a phone asks for the next step.
 *
 * About a minute and a half: one match is played in real time. Nothing is deployed. Without PostgreSQL's programs, 3, 4 and
 * the challenges print a NOTE locally and fail on CI.
 *
 *   bun scripts/live-deal-check.tsx
 */
import { Window } from "happy-dom";
import { LIVE_FIELD_ENABLED } from "../src/config/liveFieldConfig";
import { LIVE_CROWD_ENABLED } from "../src/config/liveRoomConfig";
import { setCheckOverride } from "../src/lib/checkOverride";
import { generateSprintLive } from "../src/lib/duel/sprint.server";
import type { PuzzleData } from "../src/lib/duel/types";
import { attemptDeadlines, LIVE_ANSWER_MS, LIVE_JOIN_MS, liveRoundDue } from "../src/lib/live/attempt/round";
import { crowdFieldOf } from "../src/lib/live/crowd/round";
import { LIVE_SETTLE_PATH } from "../src/lib/live/field/settle";
import { liveFieldOf } from "../src/lib/live/field/round";
import { LIVE_WORD_MS, liveDealing, type LiveDealing } from "../src/lib/live/match/dealing";
import { dealOneLive } from "../src/lib/live/match/deal.server";
import { RallyLiveCamera } from "../src/lib/live/games/rally/view";
import { LIVE_STAGES } from "../src/lib/live/match/gate";
import type { MatchLineState } from "../src/lib/live/match/line";
import { openBrowserMatch } from "../src/lib/live/match/matchLine.browser";
import { liveGamesHere, liveWord, liveWordFor, liveWordIn, liveWordReady } from "../src/lib/live/match/phoneWord";
import { LIVE_SCREENS } from "../src/lib/live/match/screens";
import { takeLiveSeat, type LiveSeat } from "../src/lib/live/match/seat.browser";
import { checker, same } from "./live-field-prove";
import { SIM_SECRET } from "./live-field-sim";
import { RallyBot } from "./live-rally-bot";
import { LocalWorker, sleep, until } from "./live-rooms-harness";
import { ANON_KEY, callServerFn, installServerFnPlugin, postgresBin, SERVICE_KEY, startLocalDb, startRestServer, userToken, type LocalDb } from "./server-fn-harness";

const check = checker("live-deal-check");
const quiet = { log: console.log, warn: console.warn, error: console.error };
const RALLY = "rallylive@1";
const ON: LiveDealing = { field: true, crowd: true, stages: [RALLY, "sprintlive@1"] };

/* 1. Off. */
check(!LIVE_FIELD_ENABLED && !LIVE_CROWD_ENABLED && liveDealing() === null, "off: there is nothing to deal live");
check(liveWord() === null && !(await liveWordReady()), "off: a phone has nothing to say, and asks nobody");
check(same(Object.keys(LIVE_SCREENS), LIVE_STAGES), `the screens and the list of what may be dealt are the same games (${Object.keys(LIVE_SCREENS).length})`);

/* 2. The phone's word. */
{
  // Said in a room still to be dealt, and there alone (live games on, by the check's own stand-in; nobody answers yet).
  setCheckOverride("__DUELZ_LIVE_DEAL__", ON);
  const fetched = globalThis.fetch;
  globalThis.fetch = (async () => { throw new Error("no answer"); }) as unknown as typeof fetch;
  liveWordFor("room", true);
  const lobby = [liveWordIn("room"), liveWordIn("another")];
  liveWordFor("room", false);
  check(same(lobby, [[], null]) && liveWordIn("room") === null, "a phone says its word in a room still to be dealt, and nowhere else");
  await liveWordReady();
  globalThis.fetch = fetched;
  setCheckOverride("__DUELZ_LIVE_DEAL__", undefined);
  const server = (field: object | null, crowd: object | null) =>
    (async (url: string) => {
      const body = String(url).includes("/field/") ? field : crowd;
      if (!body) throw new Error("no answer");
      return Response.json(body);
    }) as unknown as typeof fetch;
  const runs = (games: string[], on = true) => ({ v: 1, on, games });
  const word = (dealing: LiveDealing, field: object | null, crowd: object | null) => liveGamesHere(dealing, "https://x.test", server(field, crowd));
  check(same(await word(ON, runs([RALLY, "cueball@1"]), runs(["sprintlive@1"])), [RALLY, "sprintlive@1"]), "a phone names what it has a screen for and the live server runs");
  check(same(await word(ON, runs([RALLY], false), runs(["sprintlive@1"])), ["sprintlive@1"]), "nothing of a kind that is off or being drained");
  check(same(await word(ON, runs(["rallylive@2"]), null), []), "nor another version, nor what nobody answered for");
  check(same(await word({ ...ON, field: false }, runs([RALLY]), runs([])), []), "nor what the app itself has off");
}

/* 3, purely: one puzzle and what the phones said. */
{
  const rally = { type: "rally", seed: 5, level: "hard", timeLimitMs: 60_000 } as unknown as PuzzleData;
  const live = dealOneLive(rally, [[RALLY], [RALLY]], ON);
  check(same(liveFieldOf(live), { id: "rallylive", rev: 1, rules: 1 }) && (live as { seed?: number }).seed === 5 && live.type === "rally", "both phones can: the same puzzle, stamped, on today's rules for how a match ends");
  const plain = (phones: (string[] | null)[], dealing = ON, puzzle = rally) => dealOneLive(puzzle, phones, dealing) === puzzle;
  check(plain([[RALLY], null]) && plain([[RALLY], []]) && plain([[RALLY], ["cueball@1"]]) && plain([]), "one phone that can't, or hasn't said: the round as it was");
  check(plain([[RALLY]]) && plain([[RALLY], [RALLY], [RALLY]]), "nor for one player, nor three");
  check(plain([[RALLY], [RALLY]], { ...ON, field: false }) && plain([[RALLY], [RALLY]], { ...ON, stages: [] }), "nor switched off, nor without a screen");
  for (const [type, name] of [["puckrush", "puckrushlive@1"], ["blockfall", "blockzonelive@2"]] as const)
    check(plain([[name], [name]], ON, { ...rally, type } as PuzzleData) && !plain([[name], [name]], { ...ON, stages: [name] }, { ...rally, type } as PuzzleData), `${name}: dealt only where its own switch has put it on the list`);
  const race = generateSprintLive(9) as unknown as PuzzleData;
  const says = (n: number) => Array.from({ length: n }, () => ["sprintlive@1"]);
  check(crowdFieldOf(dealOneLive(race, says(3), ON))?.id === "sprintlive" && crowdFieldOf(dealOneLive(race, says(16), ON)) !== null && dealOneLive(race, says(2), ON) === race && dealOneLive(race, says(17), ON) === race, "a whole room's race: three to sixteen players");
  // When a phone asks for the next step.
  const due = (elapsed: number, over = false, everyoneIn = false) => liveRoundDue(live, elapsed, { over, everyoneIn });
  const { joinBy, playBy } = attemptDeadlines(live, 0);
  check(!due(5_000) && !due(joinBy) && !due(60_000), "a phone leaves a match that is on alone");
  check(due(LIVE_JOIN_MS + 2_500) && due(playBy + LIVE_ANSWER_MS + 100) && due(5_000, true) && due(5_000, false, true), "and asks when nobody may have come, when its line is done, when everybody is in, and when no answer can come any more");
}

/* 5. The stage. */
await stage();

if (!postgresBin()) {
  check.note("no PostgreSQL programs here: no room was dealt");
  if (process.env["CI"]) check(false, "no PostgreSQL programs on the CI runner");
} else {
  const db = startLocalDb("live-deal-");
  const worker = new LocalWorker();
  let rest: Awaited<ReturnType<typeof startRestServer>> | null = null;
  let app: ReturnType<typeof Bun.serve> | null = null;
  try {
    check(db.failed === null, `every migration applies (${db.failed?.file ?? "ok"})`);
    rest = await startRestServer(db.socketDir);
    Object.assign(process.env, { SUPABASE_URL: rest.url, SUPABASE_PUBLISHABLE_KEY: ANON_KEY, SUPABASE_SERVICE_ROLE_KEY: SERVICE_KEY });
    await installServerFnPlugin();
    const { handleLiveSettle } = await import("../src/lib/live/field/settle.server");
    app = Bun.serve({ hostname: "127.0.0.1", port: 0, fetch: (req) => (new URL(req.url).pathname === LIVE_SETTLE_PATH ? handleLiveSettle(req, { secret: SIM_SECRET }) : new Response("not found", { status: 404 })) });
    console.log = console.warn = console.error = () => {};
    const up = worker.start([`LIVE_HMAC_KEY:${SIM_SECRET}`, `APP_SETTLE_URL:http://127.0.0.1:${app.port}${LIVE_SETTLE_PATH}`, "LIVE_FIELD:on"]);
    await inRooms(db, worker, up);
  } catch (error) {
    check(false, `threw ${error instanceof Error ? error.stack?.split("\n").slice(0, 4).join(" | ") : String(error)}`);
  } finally {
    setCheckOverride("__DUELZ_LIVE_DEAL__", undefined);
    await worker.end();
    app?.stop(true);
    await rest?.stop();
    db.stop();
    Object.assign(console, quiet);
  }
}
check.report();
process.exit(0);

async function inRooms(db: LocalDb, worker: LocalWorker, up: Promise<void>): Promise<void> {
  const duel = await import("../src/lib/duel/duel.functions");
  const { adminDb } = await import("../src/lib/data/db.server");
  const { askForSeat } = await import("../src/lib/live/attempt/attempt.server");
  const { liveTicketFor } = await import("../src/lib/live/field/ticket.server");
  const { dealLiveRounds } = await import("../src/lib/live/match/deal.server");
  const client = await adminDb();
  const uid = (n: number): string => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
  const q = (sql: string): string => {
    const out = db.psql(sql);
    if (!out.ok) throw new Error(`psql: ${out.err}`);
    return out.out;
  };
  let people = 0;
  type Room = { id: string; users: string[] };
  const lobby = async (n: number): Promise<Room> => {
    const users = Array.from({ length: n }, () => uid(++people));
    q(`INSERT INTO auth.users (id) VALUES ${users.map((u) => `('${u}')`).join(", ")}`);
    const made = await callServerFn(duel.createRoomFn, { displayName: "P1" }, userToken(users[0]!));
    for (const [i, user] of users.slice(1).entries()) {
      const joined = await callServerFn(duel.joinRoomFn, { roomCode: made.roomCode, displayName: `P${i + 2}` }, userToken(user));
      if (!joined.ok) throw new Error(`join: ${JSON.stringify(joined)}`);
    }
    const saved = await callServerFn(duel.setRoomSettingsFn, { roomId: made.roomId, picks: ["retro"], rounds: 12 }, userToken(users[0]!));
    if (!saved.ok) throw new Error(`settings: ${JSON.stringify(saved)}`);
    return { id: made.roomId as string, users };
  };
  const beat = (room: Room, player: number, live?: string[]) => callServerFn(duel.heartbeatFn, { roomId: room.id, ...(live ? { live } : {}) }, userToken(room.users[player]!)) as Promise<{ ok: boolean }>;
  const words = (room: Room): string => q(`SELECT coalesce(string_agg(player_slot || ':' || array_to_string(games, '+'), ' ' ORDER BY player_slot), 'none') FROM public.live_phones WHERE duel_id = '${room.id}'`);
  const begin = async (room: Room): Promise<PuzzleData[]> => {
    const said = await callServerFn(duel.startRoomFn, { roomId: room.id }, userToken(room.users[0]!));
    if (!said.ok) throw new Error(`start: ${JSON.stringify(said)}`);
    return JSON.parse(q(`SELECT puzzles_public FROM public.duel_secrets WHERE duel_id = '${room.id}'`)) as PuzzleData[];
  };
  /** A room of `n` with Rally among its rounds: dealt again until it is, as it's drawn from twenty games. */
  const dealt = async (n: number, said: (room: Room) => Promise<unknown>): Promise<{ room: Room; puzzles: PuzzleData[]; at: number }> => {
    for (let i = 0; i < 12; i++) {
      const room = await lobby(n);
      await said(room);
      const puzzles = await begin(room);
      const at = puzzles.findIndex((p) => p.type === "rally");
      if (at >= 0) return { room, puzzles, at };
    }
    throw new Error("no room was dealt Rally in twelve");
  };
  const all = (live?: string[]) => (room: Room) => Promise.all(room.users.map((_, i) => beat(room, i, live)));

  /* 1. Off. */
  const off = await dealt(2, all([RALLY]));
  check(words(off.room) === "none" && off.puzzles.every((p) => !liveFieldOf(p) && !crowdFieldOf(p)), `off: a phone's word isn't kept and every round is ordinary (${words(off.room)})`);

  /* 3. On, by the check's own stand-in. */
  setCheckOverride("__DUELZ_LIVE_DEAL__", ON);
  const live = await dealt(2, all([RALLY, "made-up", "cueball@1"]));
  check(words(live.room) === `1:${RALLY} 2:${RALLY}`, `a word keeps only games this build has (${words(live.room)})`);
  const stamped = live.puzzles.filter((p) => liveFieldOf(p));
  check(stamped.length === 1 && stamped[0]!.type === "rally", `the room's Rally is dealt live, and nothing else (${live.puzzles.map((p) => p.type + (liveFieldOf(p) ? "*" : "")).join(" ")})`);
  const wrong: [string, number, (room: Room) => Promise<unknown>][] = [
    ["an older page that says nothing", 2, (room) => Promise.all([beat(room, 0, [RALLY]), beat(room, 1)])],
    ["a phone the live server doesn't answer", 2, (room) => Promise.all([beat(room, 0, [RALLY]), beat(room, 1, [])])],
    ["a word older than it may be", 2, async (room) => void (await all([RALLY])(room), q(`UPDATE public.live_phones SET seen_at = seen_at - interval '${LIVE_WORD_MS + 1_000} milliseconds' WHERE duel_id = '${room.id}' AND player_slot = 2`))],
    ["a third player", 3, all([RALLY])],
  ];
  for (const [what, n, said] of wrong) {
    const { puzzles } = await dealt(n, said);
    check(puzzles.every((p) => !liveFieldOf(p)), `${what}: every round is ordinary`);
  }
  // The same drawn puzzle, live and not; and a rated room.
  const { room, at, puzzles } = live;
  const { liveField: _stamp, timeLimitMs: _clock, ...base } = puzzles[at] as unknown as Record<string, unknown>;
  const drawn = [{ ...base, timeLimitMs: 60_000 }] as unknown as PuzzleData[];
  await all([RALLY])(room);
  const now = Date.now();
  const again = await dealLiveRounds(client, room.id, [1, 2], drawn, now);
  const sorted = (v: object) => Object.entries(v).sort(([x], [y]) => (x < y ? -1 : 1));
  check(same(sorted(again[0]!), sorted(puzzles[at]!)), "the same drawn puzzle comes out the same: only the stamp and its clock are new");
  q(`INSERT INTO public.mm_matches (id, duel_id, format, choice, kind) VALUES (gen_random_uuid(), '${off.room.id}', 'bo3', 'arcade', 'live');
     INSERT INTO public.live_phones (duel_id, player_slot, games, seen_at) VALUES ('${off.room.id}', 1, '{${RALLY}}', now()), ('${off.room.id}', 2, '{${RALLY}}', now())`);
  check((await dealLiveRounds(client, off.room.id, [1, 2], drawn, now)) === drawn, "a rated match: ordinary, whatever its phones say");
  const broken = { from: () => { throw new Error("down"); } } as unknown as typeof client;
  check((await dealLiveRounds(broken, room.id, [1, 2], drawn, now)) === drawn, "a database that doesn't answer: ordinary, and the room still starts");
  check((await callServerFn(duel.heartbeatFn, { roomId: room.id, live: Array.from({ length: 40 }, () => RALLY) }, userToken(room.users[0]!)).then(() => "taken", () => "refused")) === "refused", "a word longer than any phone's is refused");
  for (const role of ["anon", "authenticated"]) check(q(`SELECT has_table_privilege('${role}', 'public.live_phones', 'SELECT, INSERT, UPDATE, DELETE')`) === "f", `${role} can neither read nor write what phones said`);

  /* 4. The dealt round, played by the code a screen will use. */
  const round = at + 1;
  await up;
  // The room as it stands when its Rally begins.
  q(`UPDATE public.duels SET puzzles_public = (SELECT puzzles_public FROM public.duel_secrets WHERE duel_id = '${room.id}'), current_round = ${round}, phase = 'intro', phase_started_at = now() - interval '1 minute' WHERE id = '${room.id}'`);
  await callServerFn(duel.advancePhaseFn, { roomId: room.id }, userToken(room.users[0]!));
  check(q(`SELECT state FROM public.live_attempts WHERE duel_id = '${room.id}'`) === "open", "its play opens the round's one attempt");
  const refused = await callServerFn(duel.submitAnswerFn, { roomId: room.id, roundNumber: round, answer: "x", msRemaining: 0 }, userToken(room.users[0]!)).catch((e: Error) => ({ ok: false, message: e.message }));
  check(refused.ok === false, "nobody can send an answer for it");
  // happy-dom's window isn't here: the page is always in sight.
  Object.assign(globalThis, { document: Object.assign(new EventTarget(), { visibilityState: "visible" }), window: new EventTarget() });
  const states: MatchLineState[][] = [[], []];
  const Socket = globalThis.WebSocket;
  const open: typeof openBrowserMatch = (kind, deps) => {
    // The app's own address, on this machine.
    globalThis.WebSocket = class extends Socket {
      constructor(url: string) {
        super(url.replace(/^wss:\/\/[^/]+\/live/, worker.base.replace(/^http/, "ws")));
      }
    } as typeof WebSocket;
    return openBrowserMatch(kind, deps);
  };
  let asks = 0;
  const seats = await Promise.all(room.users.map((user, i) =>
    takeLiveSeat({
      roomId: room.id, round, puzzle: puzzles[at]!, open, onState: (state) => void states[i]!.push(state),
      ticket: async () => {
        asks++;
        // The first ask of all finds the app busy, and is made again.
        if (asks === 1) return { ok: false, message: "Something went wrong. Try again." };
        if (!(await askForSeat(client, room.id, round, user))) return { ok: false, message: "That round is over." };
        return liveTicketFor(client, user, room.id, round, { secret: SIM_SECRET, ranked: false, tournament: false, now: Date.now() });
      },
    }),
  ));
  const [a, b] = seats as [LiveSeat, LiveSeat];
  // The scripted players' thumbs, on the seats' own phones.
  const bots = [a, b].map((seat, i) => Object.assign(new RallyBot(5 + i, { speed: i ? 5 : 14, error: 45 }), { phone: seat.phone, camera: new RallyLiveCamera(seat.phone as never) }) as RallyBot);
  let last = Date.now();
  const frames = setInterval(() => {
    const t = Date.now();
    for (const bot of bots) bot.frame(t, t - last);
    last = t;
  }, 17);
  const settled = await until(() => states.every((s) => s.at(-1) === "settled" || s.at(-1) === "refused"), 150_000);
  clearInterval(frames);
  check(settled && states.every((s) => s.at(-1) === "settled") && asks === 3, `two phones play it out and hear it is stored; a busy app is asked again (${states.map((s) => s.join(">")).join(" | ")}; ${asks} asks)`);
  check([a, b].every(({ phone }) => phone.done?.kept === "stored" && phone.desyncs === 0), "on both the app's word is that it is stored, and no copy differed");
  const row = q(`SELECT string_agg(player_slot || ':' || score, ' ' ORDER BY player_slot) FROM public.round_results WHERE duel_id = '${room.id}'`);
  check(/^1:\d+ 2:\d+$/.test(row) && q(`SELECT current_round || ' ' || phase FROM public.duels WHERE id = '${room.id}'`) === `${round} reveal`, `its result is stored for both and the room moves on (${row})`);
  const late = await new Promise<string>((done) => void takeLiveSeat({ roomId: room.id, round, puzzle: puzzles[at]!, open, onState: (state, why) => void (state === "refused" && done(why)), ticket: async () => ((await askForSeat(client, room.id, round, room.users[0]!)) ? { ok: true, ticket: "" } : { ok: false, message: "That round is over." }) }));
  check(late === "That round is over.", `a phone that comes after the end is told so, once (${late})`);
  [a, b].forEach((seat) => seat.stop());
  globalThis.WebSocket = Socket;

  /* 6. Challenges. */
  const { createOneGameChallenge } = await import("../src/lib/duel/oneGameChallenge.server");
  const { createChallengeFromRoom } = await import("../src/lib/duel/challenge.server");
  const { roomResultRef } = await import("../src/lib/duel/oneGameChallenge");
  const one = await createOneGameChallenge(client, room.users[0]!, { kind: "room", ref: roomResultRef(room.id, 0, round) }, { name: "P1" } as never, Date.now());
  check(!one.ok && /live round/i.test(one.message), `no one-game challenge is made from it (${JSON.stringify(one)})`);
  q(`UPDATE public.duels SET status = 'finished' WHERE id = '${room.id}'`);
  const whole = await createChallengeFromRoom(client, room.users[0]!, room.id, Date.now());
  check(!whole.ok && /can’t be turned into a challenge/.test(whole.message), `nor one from its room (${JSON.stringify(whole)})`);
}

async function stage(): Promise<void> {
  const window = new Window({ url: "https://joulz.uk/" });
  const kept: Record<string, unknown> = {};
  const g = globalThis as unknown as Record<string, unknown>;
  for (const k of ["window", "document", "HTMLElement", "Node", "IS_REACT_ACT_ENVIRONMENT"]) kept[k] = g[k];
  Object.assign(g, { window, document: window.document, HTMLElement: window.HTMLElement, Node: window.Node, IS_REACT_ACT_ENVIRONMENT: true });
  const { act, createElement } = await import("react");
  const { createRoot } = await import("react-dom/client");
  const { default: LiveRound } = await import("../src/components/live/LiveRound");
  const puzzle = dealOneLive({ type: "rally", seed: 5, timeLimitMs: 60_000 } as unknown as PuzzleData, [[RALLY], [RALLY]], ON);
  const log = { taken: 0, stopped: 0, over: 0 };
  let say: ((state: MatchLineState, why: string) => void) | null = null;
  const take = async (ask: { onState: typeof say & object }) => {
    log.taken++;
    say = ask.onState;
    return { kind: "field", phone: {}, line: {}, stop: () => void log.stopped++ } as unknown as LiveSeat;
  };
  const Screen = ({ state, why }: { state: string; why: string }) => createElement("p", null, `${state} ${why}`.trim());
  const host = window.document.createElement("div");
  window.document.body.appendChild(host);
  const root = createRoot(host as unknown as HTMLElement);
  const show = (over: object = {}) => act(async () => {
    root.render(createElement(LiveRound, { roomId: "r", round: 2, puzzle, mySlot: 1, onOver: () => void log.over++, take, screens: { [RALLY]: async () => ({ default: Screen }) }, key: "a", ...over } as never));
    await sleep(20);
  });
  await show();
  await show();
  check(log.taken === 1 && host.textContent === "connecting", `the stage takes its seat once, however often the room redraws, and the screen has it (${log.taken}, ${host.textContent})`);
  await act(async () => say!("live", ""));
  check(host.textContent === "live" && log.over === 0, "the screen hears where things stand");
  await act(async () => say!("settled", ""));
  check(host.textContent === "settled" && log.over === 1, "at the end the room is told");
  await show({ key: "b", screens: {} });
  check(log.stopped === 1 && log.taken === 1 && log.over === 2 && host.textContent === "", "the next round gives the seat up; a game with no screen takes none and says so");
  await act(async () => root.unmount());
  await window.happyDOM.close();
  Object.assign(g, kept);
}
