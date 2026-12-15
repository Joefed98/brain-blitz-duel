/**
 * Load and safety audit (Dec 2026), a tool: plays whole rooms of 16 through the REAL room server functions
 * (duel.functions.ts) against a throwaway local PostgreSQL with every migration applied, through the server-fn
 * harness's PostgREST / GoTrue stand-in (scripts/server-fn-harness.ts). Never a live database.
 *
 *   bun scripts/audit-dec-2026/load-rooms.ts [--rooms=1,4,8,16] [--players=16] [--json=<path>]
 *
 * For each concurrency level it starts that many rooms at once and plays each through a whole game: create, 15
 * joins, start, every phase (the room's clock moved on by SQL, as server-functions-check does), a heartbeat from
 * every player each phase, READY, one answer per player per round (a good skill-band bot's real input log on arcade
 * rounds, an empty time-out answer on puzzle rounds), the reveal, Continue on results and standings, the finish.
 * It reports, per server function: calls, wall time p50 / p95 / max (one process: every call shares one JS thread,
 * so times under concurrency mostly show this machine's CPU, not a Worker's), REST requests per call (each one is a
 * Worker subrequest and at least one database query), and per game: rows inserted / updated / deleted, row changes
 * on the Realtime publication's tables (each is delivered to every player subscribed to the room).
 */
import { writeFileSync } from "node:fs";
import {
  ANON_KEY,
  callServerFn,
  installServerFnPlugin,
  SERVICE_KEY,
  startLocalDb,
  startRestServer,
  userToken,
} from "../server-fn-harness";

const arg = (name: string, dflt: string) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? dflt;
const LEVELS = arg("rooms", "1,4,8,16").split(",").map(Number);
const PLAYERS = Number(arg("players", "16"));
const JSON_OUT = arg("json", "");
const TRACE = arg("trace", "");
const traced = new Set<string>();

const quietLog = console.log;
console.log = () => {};
console.warn = () => {};
console.error = () => {};
const say = (...a: unknown[]) => quietLog(...a);

const db = startLocalDb("load-rooms-");
if (db.failed) throw new Error(`migration failed: ${db.failed.file}`);
const rest = await startRestServer(db.socketDir);
process.env["SUPABASE_URL"] = rest.url;
process.env["SUPABASE_PUBLISHABLE_KEY"] = ANON_KEY;
process.env["SUPABASE_SERVICE_ROLE_KEY"] = SERVICE_KEY;
const maxUsers = Math.max(...LEVELS) * PLAYERS + 10;
const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
db.psql(`INSERT INTO auth.users (id) SELECT ('00000000-0000-4000-8000-' || lpad(g::text, 12, '0'))::uuid FROM generate_series(1, ${maxUsers}) g`);
await installServerFnPlugin();

const duel = await import("../../src/lib/duel/duel.functions");
const { mergePuzzle } = await import("../../src/lib/duel/secrets");
const types = await import("../../src/lib/duel/types");
const { puzzleTimeLimitMs } = await import("../../src/lib/duel/registry");
const { GAMES } = await import("../arcade-skill-bands/games");
const { Human } = await import("../arcade-skill-bands/human");
const { LIVE_BANDS } = await import("../../src/lib/arcade/liveBands");
const { appendClientCounters, arcadeCounters } = await import("../../src/lib/arcade/diagnostics");
const { existsSync } = await import("node:fs");

const q = (sql: string) => {
  const out = db.psql(sql);
  if (!out.ok) throw new Error(`psql: ${out.err}`);
  return out.out;
};

/** The good skill-band bot's input log for a dealt arcade round (server-functions-check's botAnswer). */
const botAnswer = async (puzzle: Record<string, unknown>): Promise<string> => {
  const type = String(puzzle["type"]);
  const spec = GAMES.find((g) => g.type === type);
  const botFile = new URL(`../arcade-skill-bands/bots/${type}.ts`, import.meta.url);
  if (!spec || type === "balltrack" || !existsSync(botFile)) return "";
  const { bot } = (await import(botFile.href)) as { bot: (o: unknown) => { events?: { t: number }[]; taps?: number[] } };
  const seed = Number(puzzle["seed"]);
  const field = (LIVE_BANDS as Record<string, { field: string } | undefined>)[type]?.field;
  const rev = field && typeof puzzle[field] === "number" ? (puzzle[field] as number) : null;
  let game: ReturnType<typeof spec.gameFor>;
  try {
    game = spec.gameFor(rev, seed);
  } catch {
    return "";
  }
  const out = bot({ game, seed, rev, human: new Human(type, seed, "good"), fixes: true });
  const events = out.events ?? [];
  const taps = out.taps ?? [];
  const byTick = new Map(events.map((e) => [e.t, e]));
  const tapSet = new Set(taps);
  let state = game.init(seed);
  const checkpoints: unknown[] = [];
  while (!game.isOver(state) && state.tick < game.runTicks) {
    const t = state.tick + 1;
    state = game.step(state, spec.taps ? tapSet.has(t) : ((byTick.get(t) as never) ?? null));
    if (state.tick % 300 === 0) checkpoints.push(spec.checkpoint(state));
  }
  const score = game.score(state);
  const body = { seed, claimedScore: score, events, inputs: taps, taps: [], endTick: state.tick, checkpoints };
  return appendClientCounters(spec.encode(body as never, rev, seed), arcadeCounters(type, state, score));
};

type Stat = { ms: number[]; rest: number[] };
let stats: Record<string, Stat> = {};
let errors: Record<string, number> = {};
/** One timed call. REST requests are attributed only when the call ran alone (sequential pass). */
let sequential = true;
const timed = async <T>(name: string, fn: unknown, data: unknown, token: string): Promise<T> => {
  const before = rest.log.length;
  const t0 = performance.now();
  let out: T;
  try {
    out = await callServerFn<T>(fn, data, token);
  } catch (err) {
    const key = `${name}: ${err instanceof Error ? err.message.slice(0, 80) : String(err)}`;
    errors[key] = (errors[key] ?? 0) + 1;
    out = { ok: false } as T;
  }
  const ms = performance.now() - t0;
  const s = (stats[name] ??= { ms: [], rest: [] });
  s.ms.push(ms);
  if (sequential) s.rest.push(rest.log.length - before);
  if (sequential && TRACE && name.startsWith(TRACE) && !traced.has(name)) {
    traced.add(name);
    const hist: Record<string, number> = {};
    for (const r of rest.log.slice(before)) {
      const k = `${r.method} ${r.path.split("?")[0]}`;
      hist[k] = (hist[k] ?? 0) + 1;
    }
    say(`TRACE ${name}: ${Object.entries(hist).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${n}× ${k}`).join("; ")}`);
  }
  return out;
};

/** Every player's call: one after another in the sequential pass (so REST requests are attributed), else at once. */
const each = async <T>(xs: string[], fn: (t: string) => Promise<T>): Promise<T[]> => {
  if (!sequential) return Promise.all(xs.map(fn));
  const out: T[] = [];
  for (const x of xs) out.push(await fn(x));
  return out;
};
const tableStats = () =>
  JSON.parse(
    q(
      `SELECT json_object_agg(relname, json_build_array(n_tup_ins, n_tup_upd, n_tup_del)) FROM pg_stat_user_tables WHERE schemaname IN ('public','analytics')`,
    ) || "{}",
  ) as Record<string, [number, number, number]>;
const PUBLISHED = ["duels", "duel_players", "round_results", "room_messages", "duel_round_puzzles"];

async function playRoom(first: number): Promise<{ rounds: number; arcadeRounds: number }> {
  const toks = Array.from({ length: PLAYERS }, (_, i) => userToken(uid(first + i)));
  const host = toks[0]!;
  const made = await timed<{ roomId: string; roomCode: string }>("createRoomFn", duel.createRoomFn, { displayName: `Host${first}` }, host);
  const { roomId, roomCode } = made;
  for (let i = 1; i < PLAYERS; i++)
    await timed("joinRoomFn", duel.joinRoomFn, { roomCode, displayName: `P${first + i}`, via: "code" }, toks[i]!);
  const elapse = (ms: number) =>
    q(
      `UPDATE public.duels SET phase_started_at = phase_started_at - interval '${ms} milliseconds', round_started_at = round_started_at - interval '${ms} milliseconds' WHERE id = '${roomId}'`,
    );
  const phase = () => q(`SELECT status || ':' || current_round || ':' || coalesce(phase, '') FROM public.duels WHERE id = '${roomId}'`);
  const beatAll = () => each(toks, ((t) => timed("heartbeatFn", duel.heartbeatFn, { roomId }, t)));
  const advance = async (ms: number) => {
    elapse(ms);
    await timed("advancePhaseFn", duel.advancePhaseFn, { roomId }, host);
  };
  await timed("startRoomFn", duel.startRoomFn, { roomId }, host);
  let rounds = Number(q(`SELECT jsonb_array_length(round_order) FROM public.duels WHERE id = '${roomId}'`));
  say("room", q(`SELECT round_count || ' ' || round_order::text || ' ' || coalesce(format_state::text,'-') || ' ' || coalesce(series::text,'-') || ' ' || selected_categories::text FROM public.duels WHERE id = '${roomId}'`));
  let arcadeRounds = 0;
  await advance(60_000);
  await advance(60_000);
  for (let round = 1; round <= rounds; round++) {
    for (let i = 0; i < 3 && !phase().endsWith(":intro"); i++) await advance(60_000);
    await beatAll();
    await each(toks, ((t) => timed("readyUpFn", duel.readyUpFn, { roomId, roundNumber: round }, t)));
    for (let i = 0; i < 3 && !phase().endsWith(":puzzle"); i++) await advance(types.INTRO_MS + 1_000);
    if (!phase().endsWith(":puzzle")) throw new Error(`not in the puzzle: ${phase()}`);
    const pub = JSON.parse(q(`SELECT (puzzles_public -> ${round - 1})::text FROM public.duel_secrets WHERE duel_id = '${roomId}'`));
    const priv = JSON.parse(q(`SELECT (puzzles_private -> ${round - 1})::text FROM public.duel_secrets WHERE duel_id = '${roomId}'`));
    const puzzle = mergePuzzle(pub, priv) as unknown as Record<string, unknown>;
    const ms = Math.floor(puzzleTimeLimitMs(puzzle as never) / 2);
    const answer = await botAnswer(puzzle);
    if (answer) arcadeRounds++;
    await beatAll();
    await each(toks, (t) =>
        timed(answer ? "submitAnswerFn (arcade log)" : "submitAnswerFn (empty)", duel.submitAnswerFn, { roomId, roundNumber: round, answer, msRemaining: ms, inputType: "touch" }, t),
    );
    await each(toks.slice(0, 4), ((t) => timed("revealAnswerFn", duel.revealAnswerFn, { roomId, roundNumber: round }, t)));
    await advance(60_000);
    await beatAll();
    await each(toks, ((t) => timed("continueFn", duel.continueFn, { roomId, roundNumber: round, phase: "result" }, t)));
    if (phase().endsWith(":standings"))
      await each(toks, ((t) => timed("continueFn", duel.continueFn, { roomId, roundNumber: round, phase: "standings" }, t)));
  }
  for (let i = 0; i < 6 && !phase().startsWith("finished"); i++) {
    const before = phase();
    await advance(120_000);
    if (phase() === before)
      await each(toks, ((t) => timed("continueFn", duel.continueFn, { roomId, roundNumber: rounds, phase: before.split(":")[2] }, t)));
  }
  if (!phase().startsWith("finished")) throw new Error(`room did not finish: ${phase()}`);
  return { rounds: Number(q(`SELECT current_round FROM public.duels WHERE id = '${roomId}'`)), arcadeRounds };
}

const pct = (xs: number[], p: number) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))]!;
};
const results: unknown[] = [];
let nextUser = 1;
for (const level of LEVELS) {
  stats = {};
  errors = {};
  sequential = level === 1;
  const before = tableStats();
  const logFrom = rest.log.length;
  const t0 = performance.now();
  const games = await Promise.allSettled(
    Array.from({ length: level }, () => {
      const first = nextUser;
      nextUser += PLAYERS;
      return playRoom(first);
    }),
  ).then((all) => {
    const bad = all.filter((r) => r.status === "rejected").length;
    if (bad) errors[`rooms that did not finish`] = bad;
    return all.map((r) => (r.status === "fulfilled" ? r.value : { rounds: 0, arcadeRounds: 0 }));
  });
  const wall = performance.now() - t0;
  const after = tableStats();
  let ins = 0, upd = 0, del = 0, pub = 0;
  const perTable: Record<string, number> = {};
  for (const [t, [i, u, d]] of Object.entries(after)) {
    const [bi, bu, bd] = before[t] ?? [0, 0, 0];
    const n = i - bi + (u - bu) + (d - bd);
    ins += i - bi; upd += u - bu; del += d - bd;
    if (PUBLISHED.includes(t)) pub += n;
    if (n) perTable[t] = n / level;
  }
  say(`\n=== ${level} room(s) of ${PLAYERS} at once (${level * PLAYERS} players), ${games[0]!.rounds} rounds, ${games[0]!.arcadeRounds} arcade; wall ${(wall / 1000).toFixed(1)} s`);
  say(`per game: rows inserted ${(ins / level).toFixed(0)}, updated ${(upd / level).toFixed(0)}, deleted ${(del / level).toFixed(0)}; row changes on published tables ${(pub / level).toFixed(0)}`);
  say(`per game, by table: ${Object.entries(perTable).sort((a, b) => b[1] - a[1]).map(([t, n]) => `${t} ${n.toFixed(0)}`).join(", ")}`);
  for (const [name, s] of Object.entries(stats).sort()) {
    const restAvg = s.rest.length ? (s.rest.reduce((a, b) => a + b, 0) / s.rest.length).toFixed(1) : "-";
    const restMax = s.rest.length ? Math.max(...s.rest) : "-";
    say(`  ${name.padEnd(28)} calls ${String(s.ms.length).padStart(5)}  p50 ${pct(s.ms, 50).toFixed(0).padStart(5)} ms  p95 ${pct(s.ms, 95).toFixed(0).padStart(5)} ms  max ${Math.max(...s.ms).toFixed(0).padStart(5)} ms  REST/call ${restAvg} (max ${restMax})`);
  }
  for (const [k, n] of Object.entries(errors)) say(`  ERROR ${n}× ${k}`);
  const restErr: Record<string, number> = {};
  for (const r of rest.log.slice(logFrom)) if (r.status >= 400) { const k = `${r.status} ${r.method} ${r.path.split("?")[0]} ${(r.error ?? "").slice(0, 90)}`; restErr[k] = (restErr[k] ?? 0) + 1; }
  for (const [k, n] of Object.entries(restErr)) say(`  REST ERROR ${n}× ${k}`);
  say(`  REST requests in this level: ${rest.log.length - logFrom}`);
  results.push({ level, errors, players: PLAYERS, wallMs: wall, games, perGame: { ins: ins / level, upd: upd / level, del: del / level, published: pub / level, perTable }, stats: Object.fromEntries(Object.entries(stats).map(([k, s]) => [k, { calls: s.ms.length, p50: pct(s.ms, 50), p95: pct(s.ms, 95), max: Math.max(...s.ms), restAvg: s.rest.length ? s.rest.reduce((a, b) => a + b, 0) / s.rest.length : null }])) });
}
if (JSON_OUT) writeFileSync(JSON_OUT, JSON.stringify(results, null, 1));
await rest.stop();
db.stop();
process.exit(0);
