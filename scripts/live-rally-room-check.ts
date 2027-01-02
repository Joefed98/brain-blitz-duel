/**
 * live-rally-room-check (docs/live/server-plan.md section 19): one friendly room of two, from its lobby to its final results, with
 * a real live Rally round in it. Joulz's own server functions on a local PostgreSQL 16 with every migration, and the live
 * Worker in Cloudflare's own runtime (`wrangler dev`). The phones are the app's own code, played by a script.
 *
 *  1. The lobby: each phone asks the live server what it runs and says so; the room is dealt; its Rally is live, the rest ordinary.
 *  2. Every round is played in order. The live one needs no countdown of the room's: both Ready open it at once. It's played in
 *     real time; nobody can send an answer for it; the server's result alone is stored, 40 a point and the winner higher.
 *  3. The room goes on: reveal, result, standings, and the final results, whose totals are the sum of the stored rounds.
 *  4. Rounds stored before are never touched by it, and the replay both phones are given is the match as it was played.
 *  5. The same room with the switches off, and a match nobody comes to: an ordinary Rally, and a round nobody scores.
 *  6. A TV in the room (server-plan.md section 21): it is told of the live match, watches it on the live server and ends on the
 *     same points. A last round that is kept dark isn't shown to it, and it gets no ticket for one.
 *
 * About a minute. Nothing is deployed. Without PostgreSQL's programs it prints a NOTE locally and fails on CI.
 *
 *   bun scripts/live-rally-room-check.ts
 */
import { LIVE_RALLY_ENABLED } from "../src/config/liveRallyConfig";
import { setCheckOverride } from "../src/lib/checkOverride";
import type { PuzzleData } from "../src/lib/duel/types";
import { LIVE_JOIN_MS } from "../src/lib/live/attempt/round";
import { liveFieldOf, liveScores, type LiveFieldExtra } from "../src/lib/live/field/round";
import { LIVE_SETTLE_PATH } from "../src/lib/live/field/settle";
import { rallyLiveGame } from "../src/lib/live/games/rally/game";
import { rallyMatchOf } from "../src/lib/live/games/rally/match";
import { RallyLiveCamera } from "../src/lib/live/games/rally/view";
import type { LiveDealing } from "../src/lib/live/match/dealing";
import { LIVE_STAGES } from "../src/lib/live/match/gate";
import { LIVE_SCREENS } from "../src/lib/live/match/screens";
import { TEST_SWITCHES } from "./test-address/config";
import type { MatchLineState } from "../src/lib/live/match/line";
import { openBrowserMatch } from "../src/lib/live/match/matchLine.browser";
import { liveGamesHere } from "../src/lib/live/match/phoneWord";
import { takeLiveSeat, type LiveSeat } from "../src/lib/live/match/seat.browser";
import { checker, same } from "./live-field-prove";
import { SIM_SECRET } from "./live-field-sim";
import { RallyBot } from "./live-rally-bot";
import { LocalWorker, until } from "./live-rooms-harness";
import { ANON_KEY, callServerFn, installServerFnPlugin, postgresBin, SERVICE_KEY, startLocalDb, startRestServer, userToken, type LocalDb } from "./server-fn-harness";

const check = checker("live-rally-room-check");
const quiet = { log: console.log, warn: console.warn, error: console.error };
/** What the test address's switches say (scripts/test-address/config.ts), with the games this build has a screen for. */
const ON: LiveDealing = { field: true, crowd: true, stages: ["rallylive@1"] };

check(!LIVE_RALLY_ENABLED && LIVE_STAGES.length === 0 && Object.keys(LIVE_SCREENS).length === 0, "as the app is: live Rally is off by its own switch, whatever else is on");
check(["src/config/liveRallyConfig.ts", "src/config/liveFieldConfig.ts"].every((f) => (TEST_SWITCHES[f] ?? []).length === 1), "and on at the test address, with the switch it needs");

if (!postgresBin()) {
  check.note("NOTE: no PostgreSQL programs here: no room was played");
  if (process.env["CI"]) check(false, "no PostgreSQL programs on the CI runner");
} else {
  const db = startLocalDb("live-rally-room-");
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
    await worker.start([`LIVE_HMAC_KEY:${SIM_SECRET}`, `APP_SETTLE_URL:http://127.0.0.1:${app.port}${LIVE_SETTLE_PATH}`, "LIVE_FIELD:on"]);
    await rooms(db, worker);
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

async function rooms(db: LocalDb, worker: LocalWorker): Promise<void> {
  const duel = await import("../src/lib/duel/duel.functions");
  const { adminDb } = await import("../src/lib/data/db.server");
  const { askForSeat } = await import("../src/lib/live/attempt/attempt.server");
  const { liveTicketFor } = await import("../src/lib/live/field/ticket.server");
  const tv = await import("../src/lib/tv/tv.server");
  const { FieldPhone } = await import("../src/lib/live/field/phone");
  const { FieldWatch } = await import("../src/lib/live/field/watch");
  const client = await adminDb();
  const q = (sql: string): string => {
    const out = db.psql(sql);
    if (!out.ok) throw new Error(`psql: ${out.err}`);
    return out.out;
  };
  let people = 0;
  const uid = (): string => `00000000-0000-4000-8000-${String(++people).padStart(12, "0")}`;
  interface Room {
    id: string;
    users: string[];
  }
  const as = (room: Room, i: number, fn: Parameters<typeof callServerFn>[0], data: object = {}) => callServerFn(fn, { roomId: room.id, ...data }, userToken(room.users[i]!));
  const at = (room: Room) => JSON.parse(q(`SELECT json_build_object('phase', phase, 'round', current_round, 'status', status) FROM public.duels WHERE id = '${room.id}'`)) as { phase: string; round: number; status: string };
  /** A lobby of two whose phones have each asked the live server what it runs, and started: dealt until Rally is among its three rounds. */
  const dealt = async (dealing: LiveDealing | null): Promise<{ room: Room; puzzles: PuzzleData[]; words: string[][] }> => {
    setCheckOverride("__DUELZ_LIVE_DEAL__", dealing ?? undefined);
    for (let i = 0; i < 60; i++) {
      const users = [uid(), uid()];
      q(`INSERT INTO auth.users (id) VALUES ${users.map((u) => `('${u}')`).join(", ")}`);
      const made = await callServerFn(duel.createRoomFn, { displayName: "Joe" }, userToken(users[0]!));
      const joined = await callServerFn(duel.joinRoomFn, { roomCode: made.roomCode, displayName: "Marlowe" }, userToken(users[1]!));
      const room = { id: made.roomId as string, users };
      const saved = await as(room, 0, duel.setRoomSettingsFn, { picks: ["retro"], rounds: 3 });
      if (!joined.ok || !saved.ok) throw new Error("the lobby");
      const words = await Promise.all(users.map(() => (dealing ? liveGamesHere(dealing, worker.base.replace(/\/live$/, "")) : [])));
      await Promise.all(users.map((_, seat) => as(room, seat, duel.heartbeatFn, { live: words[seat] })));
      const said = await as(room, 0, duel.startRoomFn);
      if (!said.ok) throw new Error(`start: ${JSON.stringify(said)}`);
      const puzzles = JSON.parse(q(`SELECT puzzles_public FROM public.duel_secrets WHERE duel_id = '${room.id}'`)) as PuzzleData[];
      if (puzzles.some((p) => p.type === "rally")) return { room, puzzles, words };
    }
    throw new Error("no room was dealt Rally in sixty");
  };
  /** Moves the room's clock on (its timed phases, without the wait) and asks for the next step, as a phone does. */
  const wait = async (room: Room, seconds: number): Promise<void> => {
    q(`UPDATE public.duels SET phase_started_at = phase_started_at - interval '${seconds} seconds', round_started_at = round_started_at - interval '${seconds} seconds' WHERE id = '${room.id}'`);
    await Promise.all(room.users.map((_, i) => as(room, i, duel.heartbeatFn)));
    await as(room, 0, duel.advancePhaseFn);
  };
  const results = (room: Room) => JSON.parse(q(`SELECT coalesce(json_agg(r ORDER BY round_number, player_slot), '[]') FROM (SELECT round_number, player_slot, score, answer, extra, submitted_at FROM public.round_results WHERE duel_id = '${room.id}') r`)) as { round_number: number; player_slot: number; score: number; answer: string; extra: { live?: LiveFieldExtra } | null; submitted_at: string }[];

  const Socket = globalThis.WebSocket;
  const open: typeof openBrowserMatch = (kind, deps) => {
    globalThis.WebSocket = class extends Socket {
      constructor(url: string) {
        super(url.replace(/^wss:\/\/[^/]+\/live/, worker.base.replace(/^http/, "ws")));
      }
    } as typeof WebSocket;
    return openBrowserMatch(kind, deps);
  };
  /** What a TV in the room is told of its round now, and the ticket it gets. */
  const onTv = async (room: Room, round: number) => {
    const { code } = (await tv.tvCodeFor(client, room.id, room.users[0]!, Date.now()))!;
    const { answer } = await tv.tvReadFor(client, code, Date.now());
    return { versus: answer.ok ? answer.versus : undefined, ticket: await tv.tvWatchFor(client, code, round, Date.now(), SIM_SECRET) };
  };
  const playLive = async (room: Room, round: number, puzzle: PuzzleData): Promise<{ states: MatchLineState[][]; seats: LiveSeat[] }> => {
    const states: MatchLineState[][] = [[], []];
    const told = await onTv(room, round);
    // A page always in sight, for as long as the match is on.
    Object.assign(globalThis, { document: Object.assign(new EventTarget(), { visibilityState: "visible" }), window: new EventTarget() });
    const seats = (await Promise.all(room.users.map((user, i) =>
      takeLiveSeat({
        roomId: room.id, round, puzzle, open, onState: (state) => void states[i]!.push(state),
        ticket: async () => ((await askForSeat(client, room.id, round, user)) ? liveTicketFor(client, user, room.id, round, { secret: SIM_SECRET, ranked: false, tournament: false, now: Date.now() }) : { ok: false as const, message: "That round is over." }),
      }),
    ))) as LiveSeat[];
    // One plays, the other hardly moves: over in twenty seconds to a minute (five points, or ahead on time).
    const bots = seats.map((seat, i) => Object.assign(new RallyBot(5 + i, { speed: i ? 1 : 12, error: 40 }), { phone: seat.phone, camera: new RallyLiveCamera(seat.phone as never) }) as RallyBot);
    // The TV comes once the match has begun, as its screen does.
    const screen = new FieldPhone(rallyLiveGame);
    const watching = new FieldWatch(screen);
    const looks: number[] = [];
    let line: ReturnType<typeof openBrowserMatch> | null = null;
    await until(() => seats.every(({ phone }) => phone.phase === "playing"), 20_000);
    if (told.ticket.ok) line = open("field", { phone: screen as never, ticket: async () => told.ticket, onState: () => {} });
    let last = Date.now();
    const frames = setInterval(() => {
      const now = Date.now();
      const look = watching.look(now);
      if (look) looks.push(look.tick);
      for (const bot of bots) bot.frame(now, now - last);
      last = now;
    }, 17);
    await until(() => states.every((s) => s.at(-1) === "settled" || s.at(-1) === "refused"), 90_000);
    await until(() => round === puzzles.length || screen.phase === "done", 5_000);
    clearInterval(frames);
    line?.stop();
    if (round === puzzles.length) check(told.versus === undefined && !told.ticket.ok && looks.length === 0, "the TV: a last round is kept dark, so it isn't told of the match and gets no ticket");
    else {
      const points = (s: unknown) => (s as { points: number[] } | null)?.points.join("–") ?? "nothing";
      check(same(told.versus, { game: "rallylive", rev: 1 }) && told.ticket.ok, "the TV: it is told of the live match and gets a ticket to watch");
      check(looks.length > 200 && looks.every((t, i) => !i || t >= looks[i - 1]!), `the TV: it sees the match move, and never backwards (${looks.length} looks${looks.flatMap((t, i) => (i && t < looks[i - 1]! ? [`; ${looks[i - 1]!.toFixed(2)} to ${t.toFixed(2)} at ${i}`] : [])).slice(0, 4).join("")})`);
      check(points(screen.settled) === points(seats[0]!.phone.settled), `the TV: it ends on the players' own points (${points(screen.settled)})`);
    }
    return { states, seats };
  };

  /* 1. The lobby. */
  const { room, puzzles, words } = await dealt(ON);
  check(words.every((w) => same(w, ["rallylive@1"])), `each phone asks the live server and says it can play Rally live (${words.join(" / ")})`);
  const live = puzzles.map((p) => (liveFieldOf(p) ? "live " : "") + p.type);
  check(puzzles.length === 3 && puzzles.every((p) => (liveFieldOf(p) !== null) === (p.type === "rally")), `the room's Rally is live, and nothing else (${live.join(", ")})`);

  /* 2 and 3. Every round, in order. */
  const seen: string[] = [];
  let kept: ReturnType<typeof results> = [];
  /** What the live round gave each player. */
  let liveScore = [0, 0];
  for (let step = 0; step < 90; step++) {
    const now = at(room);
    if (now.status === "finished") break;
    if (seen.at(-1) !== `${now.round}:${now.phase}`) seen.push(`${now.round}:${now.phase}`);
    const puzzle = puzzles[now.round - 1];
    const isLive = !!puzzle && liveFieldOf(puzzle) !== null;
    if (now.phase === "intro") {
      await Promise.all(room.users.map((_, i) => as(room, i, duel.readyUpFn, { roundNumber: now.round, round: now.round })));
      if (isLive) {
        await as(room, 0, duel.advancePhaseFn);
        check(at(room).phase === "puzzle", "both Ready open the live round at once: its 3-2-1 is on its own court");
      } else await wait(room, 60);
      continue;
    }
    if (now.phase === "puzzle") {
      const send = (i: number) => as(room, i, duel.submitAnswerFn, { roundNumber: now.round, answer: "", msRemaining: 0 }).catch((e: Error) => ({ ok: false as const, message: e.message }));
      if (!isLive) {
        await Promise.all([send(0), send(1)]);
        await wait(room, 1);
        if (at(room).phase === "puzzle") await wait(room, 200);
        kept = results(room);
        continue;
      }
      const before = kept;
      const no = await Promise.all([send(0), send(1)]);
      check(no.every((r) => r.ok === false) && results(room).every((r) => r.round_number !== now.round), "no phone can send an answer for it");
      await wait(room, 5);
      check(at(room).phase === "puzzle", "nor can the room's own clock end it");
      q(`UPDATE public.duels SET phase_started_at = phase_started_at + interval '5 seconds', round_started_at = round_started_at + interval '5 seconds' WHERE id = '${room.id}'`);
      const { states, seats } = await playLive(room, now.round, puzzle);
      check(states.every((s) => s.at(-1) === "settled") && seats.every(({ phone }) => phone.done?.kept === "stored" && phone.desyncs === 0), `both phones play it to its end and hear that it is stored (${states.map((s) => s.join(">")).join(" | ")})`);
      const rows = results(room).filter((r) => r.round_number === now.round);
      const said = rows.map((r) => r.extra?.live);
      check(rows.length === 2 && said.every((l) => l?.id === "rallylive"), "one stored result a player");
      const scores = liveScores(rallyLiveGame, said[0]!);
      check(same(rows.map((r) => r.score), said.map((l) => scores[l!.seat])), `the round's scores are the result's own (${said[0]!.points.join("–")}: ${rows.map((r) => r.score).join(" and ")})`);
      check(rows.every((r, i) => r.score === 40 * said[0]!.points[i]!) && rows[0]!.score > rows[1]!.score, "each point is 40, and the winner's score is the higher");
      liveScore = rows.map((r) => r.score);
      const seed = (puzzle as unknown as { seed: number }).seed;
      const [mine, theirs] = rows.map((r) => rallyMatchOf(seed, r.extra!.live!, r.answer));
      check(same(mine!.final, [...theirs!.final].reverse()) && mine!.won === true && theirs!.won === false && same(mine!.points.at(-1)!.score, mine!.final), "both results and replays are read from the same stored match, each from its own end");
      check(same(results(room).filter((r) => r.round_number !== now.round), before), "the rounds stored before it are as they were");
      check(at(room).phase === "reveal", "and the room moves on to its result");
      seats.forEach((seat) => seat.stop());
      globalThis.WebSocket = Socket;
      for (const k of ["window", "document"]) delete (globalThis as Record<string, unknown>)[k];
      kept = results(room);
      continue;
    }
    await wait(room, 60);
  }
  const rally = puzzles.findIndex((p) => p.type === "rally") + 1;
  const end = at(room);
  check(end.status === "finished", `the room reaches its final results (${seen.join(" ")})`);
  for (const phase of ["intro", "puzzle", "reveal", "result"]) check(seen.includes(`${rally}:${phase}`), `the live round has its ${phase}`);
  check(rally === 3 || seen.includes(`${rally}:standings`), "and the standings after it, unless it was the last");
  const all = results(room);
  const total = (slot: number) => all.filter((r) => r.player_slot === slot).reduce((n, r) => n + r.score, 0);
  const { totalScore } = await import("../src/lib/duel/scoring");
  check(all.length === 6 && [1, 2].every((slot) => totalScore(all as never, slot) === total(slot) && total(slot) >= liveScore[slot - 1]!) && liveScore[0]! > 0, `three rounds each, and the live one counts like any other (${[1, 2].map(total).join(" and ")})`);

  /* 5. Nobody comes; and the switches off. */
  {
    const { room: other, puzzles: dealtOnes } = await dealt(ON);
    const round = dealtOnes.findIndex((p) => p.type === "rally") + 1;
    q(`UPDATE public.duels SET puzzles_public = (SELECT puzzles_public FROM public.duel_secrets WHERE duel_id = '${other.id}'), current_round = ${round}, phase = 'intro', phase_started_at = now() - interval '1 minute' WHERE id = '${other.id}'`);
    await as(other, 0, duel.advancePhaseFn);
    const began = at(other).phase;
    await wait(other, LIVE_JOIN_MS / 1000 + 5);
    q(`UPDATE public.live_attempts SET join_by = now() - interval '1 minute', play_by = now() - interval '1 minute' WHERE duel_id = '${other.id}'`);
    await as(other, 0, duel.advancePhaseFn);
    check(began === "puzzle" && at(other).phase !== "puzzle" && results(other).length === 0, `a live round nobody comes to ends by itself and nobody scores (${at(other).phase})`);
  }
  {
    const { puzzles: plain, room: off } = await dealt(null);
    check(plain.every((p) => !liveFieldOf(p)) && q(`SELECT count(*) FROM public.live_phones WHERE duel_id = '${off.id}'`) === "0", "with the switches off, as on main: every round is ordinary, and nothing is kept");
  }
}
