/**
 * live-versus-room-check (docs/live/versus/README.md): for every live game on the shared table, one friendly room of two from its
 * lobby to its final results with that game live in it. Joulz's own server functions on a local PostgreSQL 16 with every
 * migration, the live Worker in Cloudflare's own runtime (`wrangler dev`), and the app's own phone code played by a script.
 *
 *  1. Each game is off by its own switch, and on in a build for Joe's rooms and at the test address.
 *  2. Each phone asks the live server what it runs and says so; the room is dealt the game live. One phone that can't, and it's
 *     the ordinary game.
 *  3. Both Ready open it. It is played in real time at real sockets; no phone can send an answer for it; the server's result
 *     alone is stored, its score as the page says and the winner's the higher. What was stored before is as it was.
 *  4. The replay both phones are given is the match as it was played. The TV is told of it and gets a ticket
 *     to watch, but for a Joulz game: a room only deals one as its last round, which its TV keeps dark.
 *  5. The room goes on to the result, the standings and the final results, which count it like any other round.
 *
 * A minute and a half: the matches are played at once. Without PostgreSQL's programs it prints a NOTE locally and fails on CI.
 *
 *   bun scripts/live-versus-room-check.ts [game…]
 */
import { readFileSync } from "node:fs";
import { setCheckOverride } from "../src/lib/checkOverride";
import { gameDisplayName } from "../src/lib/duel/gameNames";
import type { PuzzleData } from "../src/lib/duel/types";
import { liveFieldOf, liveScores, type LiveFieldExtra } from "../src/lib/live/field/round";
import { LIVE_SETTLE_PATH } from "../src/lib/live/field/settle";
import { versusMatchOf } from "../src/lib/live/games/versus/match";
import type { LiveDealing } from "../src/lib/live/match/dealing";
import { LIVE_STAGES } from "../src/lib/live/match/gate";
import type { MatchLineState } from "../src/lib/live/match/line";
import { openBrowserMatch } from "../src/lib/live/match/matchLine.browser";
import { liveGamesHere } from "../src/lib/live/match/phoneWord";
import { LIVE_RESULTS, LIVE_SCREENS, LIVE_STILLS } from "../src/lib/live/match/screens";
import { takeLiveSeat, type LiveSeat } from "../src/lib/live/match/seat.browser";
import { TV_GAMES, TV_RESULTS } from "../src/lib/live/match/tvGames";
import { liveWordsOf } from "../src/lib/live/match/words";
import { checker, same } from "./live-field-prove";
import { SIM_SECRET } from "./live-field-sim";
import { HOSTS_SWITCHES } from "./live-hosts/plugin";
import { LocalWorker, until } from "./live-rooms-harness";
import { VERSUS, type VersusKit } from "./live-versus-bots";
import { VERSUS_SPECS } from "./live-versus-specs";
import { ANON_KEY, callServerFn, installServerFnPlugin, postgresBin, SERVICE_KEY, startLocalDb, startRestServer, userToken, type LocalDb } from "./server-fn-harness";
import { TEST_SWITCHES } from "./test-address/config";

const check = checker("live-versus-room-check");
const quiet = { log: console.log, warn: console.warn, error: console.error };
const asked = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const KITS = VERSUS.filter((kit) => !asked.length || asked.includes(kit.type));
const ON = (kit: VersusKit): LiveDealing => ({ field: true, crowd: true, stages: [kit.key] });
const nameOf = (kit: VersusKit): string => gameDisplayName(kit.type);

for (const kit of KITS) {
  const gate = readFileSync("src/lib/live/match/gate.ts", "utf8");
  const name = new RegExp(`(LIVE_\\w+_ENABLED) \\? \\["${kit.key}"\\]`).exec(gate)?.[1] ?? "none";
  const file = Object.entries(HOSTS_SWITCHES).find(([, s]) => s === name)?.[0] ?? "";
  check(!!file && readFileSync(file, "utf8").includes(`${name}: boolean = false;`) && (TEST_SWITCHES[file] ?? []).length === 1, `${nameOf(kit)}: off by its own switch, and that one is on in a build for Joe's rooms and at the test address (${name})`);
  check(!LIVE_STAGES.includes(kit.key) && !LIVE_SCREENS[kit.key] && [LIVE_STILLS, LIVE_RESULTS, TV_GAMES, TV_RESULTS].every((list) => list[kit.key]), `${nameOf(kit)}: as the app is, it has no stage; its picture, result and TV are there for when it does`);
}

if (!postgresBin()) {
  check.note("NOTE: no PostgreSQL programs here: no room was played");
  if (process.env["CI"]) check(false, "no PostgreSQL programs on the CI runner");
} else {
  const db = startLocalDb("live-versus-room-");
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
    check(false, `threw ${error instanceof Error ? error.stack?.split("\n").slice(0, 5).join(" | ") : String(error)}`);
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
  const { totalScore } = await import("../src/lib/duel/scoring");
  const tv = await import("../src/lib/tv/tv.server");
  const client = await adminDb();
  const q = (sql: string): string => {
    const out = db.psql(sql);
    if (!out.ok) throw new Error(`psql: ${out.err}`);
    return out.out;
  };
  let people = 0;
  const uid = (): string => `00000000-0000-4000-8000-${String(++people).padStart(12, "0")}`;
  interface Room {
    kit: VersusKit;
    id: string;
    users: string[];
    puzzles: PuzzleData[];
    round: number;
  }
  const as = (room: Pick<Room, "id" | "users">, i: number, fn: Parameters<typeof callServerFn>[0], data: object = {}) => callServerFn(fn, { roomId: room.id, ...data }, userToken(room.users[i]!));
  const at = (room: Room) => JSON.parse(q(`SELECT json_build_object('phase', phase, 'round', current_round, 'status', status) FROM public.duels WHERE id = '${room.id}'`)) as { phase: string; round: number; status: string };
  /** Lobbies of two, each phone having asked the live server, until one's own draw has the game in it: a Joulz game is always the last round; any other, not last. */
  const dealt = async (kit: VersusKit, words: readonly string[][]): Promise<Room> => {
    for (let i = 0; i < 400; i++) {
      const users = [uid(), uid()];
      q(`INSERT INTO auth.users (id) VALUES ${users.map((u) => `('${u}')`).join(", ")}`);
      const made = await callServerFn(duel.createRoomFn, { displayName: "Joe" }, userToken(users[0]!));
      const joined = await callServerFn(duel.joinRoomFn, { roomCode: made.roomCode, displayName: "Marlowe" }, userToken(users[1]!));
      const room = { id: made.roomId as string, users };
      const saved = await as(room, 0, duel.setRoomSettingsFn, { picks: [kit.pick], rounds: 3, joulz: kit.finale === true });
      if (!joined.ok || !saved.ok) throw new Error(`the lobby: ${JSON.stringify(saved)}`);
      await Promise.all(users.map((_, seat) => as(room, seat, duel.heartbeatFn, { live: words[seat] })));
      const said = await as(room, 0, duel.startRoomFn);
      if (!said.ok) throw new Error(`start: ${JSON.stringify(said)}`);
      const puzzles = JSON.parse(q(`SELECT puzzles_public FROM public.duel_secrets WHERE duel_id = '${room.id}'`)) as PuzzleData[];
      const round = puzzles.findIndex((p) => p.type === kit.type) + 1;
      if (round > 0 && (round === puzzles.length) === (kit.finale === true)) return { ...room, kit, puzzles, round };
    }
    throw new Error(`no room was dealt ${nameOf(kit)}`);
  };
  /** Moves the room's clock on (its timed phases, without the wait) and asks for the next step, as a phone does. */
  const wait = async (room: Room, seconds: number): Promise<void> => {
    q(`UPDATE public.duels SET phase_started_at = phase_started_at - interval '${seconds} seconds', round_started_at = round_started_at - interval '${seconds} seconds' WHERE id = '${room.id}'`);
    await Promise.all(room.users.map((_, i) => as(room, i, duel.heartbeatFn)));
    await as(room, 0, duel.advancePhaseFn);
  };
  const results = (room: Room) => JSON.parse(q(`SELECT coalesce(json_agg(r ORDER BY round_number, player_slot), '[]') FROM (SELECT round_number, player_slot, score, answer, extra, submitted_at FROM public.round_results WHERE duel_id = '${room.id}') r`)) as { round_number: number; player_slot: number; score: number; answer: string; extra: { live?: LiveFieldExtra } | null; submitted_at: string }[];

  const Socket = globalThis.WebSocket;
  globalThis.WebSocket = class extends Socket {
    constructor(url: string) {
      super(url.replace(/^wss:\/\/[^/]+\/live/, worker.base.replace(/^http/, "ws")));
    }
  } as typeof WebSocket;

  /** The live round at real sockets, in real time. */
  const playLive = async (room: Room, puzzle: PuzzleData): Promise<{ states: MatchLineState[][]; seats: LiveSeat[] }> => {
    const { kit, round } = room;
    const states: MatchLineState[][] = [[], []];
    const seats = (await Promise.all(room.users.map((user, i) =>
      takeLiveSeat({
        roomId: room.id, round, puzzle, open: openBrowserMatch, onState: (state) => void states[i]!.push(state),
        ticket: async () => ((await askForSeat(client, room.id, round, user)) ? liveTicketFor(client, user, room.id, round, { secret: SIM_SECRET, ranked: false, tournament: false, now: Date.now() }) : { ok: false as const, message: "That round is over." }),
      }),
    ))) as LiveSeat[];
    const bots = seats.map((seat, i) => Object.assign(kit.bot(i as 0 | 1, 5 + i * 500, i === 0), { phone: seat.phone }));
    let last = Date.now();
    const frames = setInterval(() => {
      const now = Date.now();
      for (const bot of bots) if ((bot.phone as unknown as { phase: string }).phase === "playing") bot.frame(now, now - last);
      last = now;
    }, 17);
    await until(() => states.every((s) => s.at(-1) === "settled" || s.at(-1) === "refused"), 150_000);
    clearInterval(frames);
    return { states, seats };
  };

  /** One room, every round in order. */
  const play = async (room: Room): Promise<void> => {
    const { kit, puzzles, round } = room;
    const name = nameOf(kit);
    const spec = VERSUS_SPECS[kit.key]!;
    const live = puzzles.map((p) => (liveFieldOf(p) ? "live " : "") + p.type);
    check(puzzles.every((p) => (liveFieldOf(p) !== null) === (p.type === kit.type)), `${name}: dealt live in a room of two that can, and nothing else is (${live.join(", ")})`);
    const puzzle = puzzles[round - 1]!;
    check(Number.isInteger((puzzle as { seed?: number }).seed) && liveWordsOf(puzzle)!.seconds === spec.seconds, `${name}: the round has its seed, and its own words before it`);
    const seen: string[] = [];
    let scores = [0, 0];
    for (let step = 0; step < 90; step++) {
      const now = at(room);
      if (now.status === "finished") break;
      if (seen.at(-1) !== `${now.round}:${now.phase}`) seen.push(`${now.round}:${now.phase}`);
      if (now.phase === "intro") {
        await Promise.all(room.users.map((_, i) => as(room, i, duel.readyUpFn, { roundNumber: now.round, round: now.round })));
        if (now.round === round) {
          await as(room, 0, duel.advancePhaseFn);
          check(at(room).phase === "puzzle", `${name}: both Ready open the live round at once`);
        } else await wait(room, 60);
        continue;
      }
      if (now.phase !== "puzzle") {
        await wait(room, 60);
        continue;
      }
      const send = (i: number) => as(room, i, duel.submitAnswerFn, { roundNumber: now.round, answer: "", msRemaining: 0 }).catch((e: Error) => ({ ok: false as const, message: e.message }));
      if (liveFieldOf(puzzles[now.round - 1]) === null) {
        await Promise.all([send(0), send(1)]);
        await wait(room, 1);
        if (at(room).phase === "puzzle") await wait(room, 300);
        continue;
      }
      if (now.round !== round) {
        // The same game drawn again: a match nobody comes to ends by itself.
        q(`UPDATE public.live_attempts SET join_by = now() - interval '1 minute', play_by = now() - interval '1 minute' WHERE duel_id = '${room.id}' AND round_number = ${now.round}`);
        await wait(room, 300);
        continue;
      }
      const before = results(room);
      const no = await Promise.all([send(0), send(1)]);
      check(no.every((r) => r.ok === false) && same(results(room), before), `${name}: no phone can send an answer for it`);
      const { code } = (await tv.tvCodeFor(client, room.id, room.users[0]!, Date.now()))!;
      const playing = playLive(room, puzzle);
      await until(() => q(`SELECT count(*) FROM public.live_attempts WHERE duel_id = '${room.id}' AND state = 'open'`) === "1", 20_000);
      const { answer } = await tv.tvReadFor(client, code, Date.now());
      const watch = await tv.tvWatchFor(client, code, round, Date.now(), SIM_SECRET);
      if (kit.finale) check(answer.ok && !answer.versus && !watch.ok, `${name}: always a room's last round, so the TV keeps it dark and gets no ticket`);
      else check(answer.ok && same(answer.versus, { game: kit.game.id, rev: kit.game.rev }) && watch.ok, `${name}: the TV is told of it and gets a ticket to watch`);
      const { states, seats } = await playing;
      check(states.every((s) => s.at(-1) === "settled") && seats.every(({ phone }) => phone.done?.kept === "stored" && phone.desyncs === 0), `${name}: both phones play it to its end and hear that it is stored (${states.map((s) => s.join(">")).join(" | ")})`);
      const rows = results(room).filter((r) => r.round_number === round);
      const said = rows.map((r) => r.extra!.live!);
      check(rows.length === 2 && said.every((l) => l.id === kit.game.id), `${name}: one stored result a player`);
      const own = liveScores(kit.game, said[0]!);
      const points = said[0]!.points;
      const plain = points.map((n) => Math.min(200, Math.trunc((200 * n) / kit.target)));
      check(same(rows.map((r) => r.score), said.map((l) => own[l.seat])) && plain.every((n, seat) => own.includes(n) && own[seat]! <= 200), `${name}: the scores are 200 for each ${kit.target}th of the way there (${points.join("–")}: ${rows.map((r) => r.score).join(" and ")})`);
      const top = said[0]!.winner;
      check(top === null ? own[0] === own[1] || points[0] !== points[1] : own[top]! >= own[1 - top]!, `${name}: and the winner's is the higher`);
      const seed = (puzzle as unknown as { seed: number }).seed;
      const [mine, theirs] = rows.map((r) => versusMatchOf(spec, seed, r.extra!.live!, r.answer, "Marlowe"));
      check(same(mine!.final, [...theirs!.final].reverse()) && mine!.end === said[0]!.endTick && same(mine!.course.at(-1)!.points, mine!.final) && mine!.won === (top === null ? null : top === said[0]!.seat), `${name}: both results and replays are read from the same stored match, each from its own end`);
      const story = (await TV_RESULTS[kit.key]!()).tvResult(seed, said[0]!, rows[0]!.answer, ["Priya", "Sam"]);
      check(!/\byou\b/i.test(`${story.why} ${story.key}`), `${name}: the TV's line on it has no "you" (${story.why})`);
      check(same(results(room).filter((r) => r.round_number !== round), before) && at(room).phase === "reveal", `${name}: nothing stored before is touched, and the room moves on`);
      check.note(`${name}: ${points.join("–")} in ${Math.round(said[0]!.endTick / 60)} s, stored ${rows.map((r) => r.score).join(" and ")}`);
      scores = rows.map((r) => r.score);
      seats.forEach((seat) => seat.stop());
    }
    const all = results(room);
    const total = (slot: number) => all.filter((r) => r.player_slot === slot).reduce((n, r) => n + r.score, 0);
    check(at(room).status === "finished" && ["intro", "puzzle", "reveal", "result", kit.finale ? "winner_reveal" : "standings"].every((phase) => seen.includes(`${round}:${phase}`)), `${name}: its result, ${kit.finale ? "the winner" : "the standings"} and the final results (${seen.join(" ")})`);
    check([1, 2].every((slot) => totalScore(all as never, slot) === total(slot) && total(slot) >= scores[slot - 1]!) && Math.max(...scores) > 0, `${name}: it counts like any other round (${[1, 2].map(total).join(" and ")})`);
  };

  const ready: Room[] = [];
  for (const kit of KITS) {
    setCheckOverride("__DUELZ_LIVE_DEAL__", ON(kit));
    const words = await Promise.all([0, 1].map(() => liveGamesHere(ON(kit), worker.base.replace(/\/live$/, ""))));
    check(words.every((w) => same(w, [kit.key])), `${nameOf(kit)}: each phone asks the live server and says it can play it (${words.join(" / ")})`);
    ready.push(await dealt(kit, words));
    const one = await dealt(kit, [words[0]!, []]);
    check(one.puzzles.every((p) => !liveFieldOf(p)), `${nameOf(kit)}: with one phone that can't, it is the ordinary game`);
  }
  // A page always in sight, for as long as the matches are on.
  Object.assign(globalThis, { document: Object.assign(new EventTarget(), { visibilityState: "visible" }), window: new EventTarget() });
  await Promise.all(ready.map(play));
  globalThis.WebSocket = Socket;
  for (const k of ["window", "document"]) delete (globalThis as Record<string, unknown>)[k];
}
