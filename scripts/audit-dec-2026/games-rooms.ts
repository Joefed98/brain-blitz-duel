/**
 * Games audit, Dec 2026 (report only; not a check): section 8, rooms. On the server-fn harness's local PostgreSQL (every
 * migration; nothing touches joulz.uk), the app's real server functions run a two-player room per pick (the room
 * settings sheet's categories and arcade groups), with as many rounds as the pick holds games, so every game in it is
 * dealt. For the target games (12 from group A, one per category or group where the group has one), both players send
 * the same real input: the skill-band bot's log at Good (arcade) or the puzzle-fairness kit's answer at Great (puzzles),
 * after the room's clock has run as long as the input took. It records:
 *   - whether both players' phones read the same released round (duel_round_puzzles through each device's own client);
 *   - each stored room score beside practice's grade of the same answer on the same stored puzzle (gradeAnswer, the
 *     function practice grading calls) with the stored time left.
 * Other rounds get empty answers. The method is server-functions-check.ts's (copied, not imported).
 *   bun scripts/audit-dec-2026/games-rooms.ts [--out=<json>]
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { writeFileSync, existsSync } from "node:fs";

import { ANON_KEY, callServerFn as call, installServerFnPlugin, SERVICE_KEY, startLocalDb, startRestServer, userToken } from "../server-fn-harness";

const out = process.argv.find((a) => a.startsWith("--out="))?.slice(6);
const TARGETS: Record<string, string[]> = {
  word: ["strikeout", "letterwheel"],
  number: ["target"],
  speed: ["numhunt", "whack"],
  pattern: ["blockparty"],
  logic: ["shikaku"],
  retro: ["breaker"],
  action: ["swing", "bastion"],
  strategy: ["matchup"],
  sports: ["pool"],
};
const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const log = console.log;
console.warn = () => {};
console.error = () => {};
console.log = () => {};

const db = startLocalDb("games-rooms-");
if (db.failed) throw new Error(`migrations: ${db.failed.file}`);
const rest = await startRestServer(db.socketDir);
process.env["SUPABASE_URL"] = rest.url;
process.env["SUPABASE_PUBLISHABLE_KEY"] = ANON_KEY;
process.env["SUPABASE_SERVICE_ROLE_KEY"] = SERVICE_KEY;
await installServerFnPlugin();
const duel = await import("../../src/lib/duel/duel.functions");
const { createClient } = await import("@supabase/supabase-js");
const { mergePuzzle } = await import("../../src/lib/duel/secrets");
const { gradeAnswer } = await import("../../src/lib/duel/generate.server");
const types = await import("../../src/lib/duel/types");
const { puzzleTimeLimitMs } = await import("../../src/lib/duel/registry");
const { GAME_BY_TYPE } = await import("../arcade-skill-bands/games");
const { Human } = await import("../arcade-skill-bands/human");
const { LIVE_BANDS } = await import("../../src/lib/arcade/liveBands");
const { appendClientCounters, arcadeCounters } = await import("../../src/lib/arcade/diagnostics");
const { usesArcadeClock } = await import("../../src/lib/duel/catalogue");
const { KITS } = await import("../puzzle-fairness/kits");
const { SKILLS, makeRng, hashText } = await import("../puzzle-fairness/kit");
const { asPhoneSends } = await import("../standard-lib");
const { playAscend } = await import("../speed-levels-tune");

const q = (sql: string) => {
  const r = db.psql(sql);
  if (!r.ok) throw new Error(`psql: ${r.err}`);
  return r.out;
};
const device = (token: string) => createClient(rest.url, ANON_KEY, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false, autoRefreshToken: false, storage: undefined } });

/** The input both players send: [answer, ms of the clock it took]. */
async function inputFor(puzzle: any): Promise<[string, number]> {
  const type = puzzle.type as string;
  const limit = puzzleTimeLimitMs(puzzle);
  if (usesArcadeClock(type) && GAME_BY_TYPE.has(type)) {
    const spec = GAME_BY_TYPE.get(type)!;
    const { bot } = await import(new URL(`../arcade-skill-bands/bots/${type}.ts`, import.meta.url).href);
    const seed = Number(puzzle.seed);
    const field = (LIVE_BANDS as any)[type]?.field;
    const rev = field && typeof puzzle[field] === "number" ? puzzle[field] : null;
    const game = spec.gameForPuzzle ? spec.gameForPuzzle(puzzle) : spec.gameFor(rev, seed);
    const o = bot({ game, seed, rev, human: new Human(type, seed, "good"), fixes: true });
    const events = o.events ?? [];
    const taps = o.taps ?? [];
    const byTick = new Map(events.map((e: any) => [e.t, e]));
    const tapSet = new Set(taps);
    let state = game.init(seed);
    const checkpoints: unknown[] = [];
    while (!game.isOver(state) && state.tick < game.runTicks) {
      const t = state.tick + 1;
      state = game.step(state, spec.taps ? tapSet.has(t) : (byTick.get(t) ?? null));
      if (state.tick % (spec.checkpointEvery ?? 300) === 0) checkpoints.push(spec.checkpoint(state));
    }
    const score = game.score(state);
    const body = { seed, claimedScore: score, events, inputs: taps, taps: [], endTick: state.tick, checkpoints };
    return [appendClientCounters(spec.encode(body, rev, seed), arcadeCounters(type, state, score)), Math.min(limit, Math.round((state.tick / 60) * 1000))];
  }
  const rng = makeRng(hashText(`games-rooms:${type}`));
  const play = type === "numhunt" ? playAscend(puzzle, rng, SKILLS.great, limit) : KITS[type]!.play(puzzle, rng, SKILLS.great, limit);
  const sends = asPhoneSends(puzzle, play.steps);
  const last = sends[sends.length - 1];
  return [last?.answer ?? "", Math.min(limit - 200, Math.max(1000, last?.atMs ?? 1000))];
}

const results: any[] = [];
let n = 0;
for (const [pick, targets] of Object.entries(TARGETS)) {
  const A = uid(++n * 2), B = uid(n * 2 + 1);
  q(`INSERT INTO auth.users (id) VALUES ('${A}'), ('${B}')`);
  const ta = userToken(A), tb = userToken(B);
  const made = await call(duel.createRoomFn, { displayName: "Ali" }, ta);
  const roomId = made.roomId;
  await call(duel.joinRoomFn, { roomCode: made.roomCode, displayName: "Bo", via: "code" }, tb);
  let set: any = null;
  for (let rounds = 12; rounds >= 3; rounds--) {
    set = await call(duel.setRoomSettingsFn, { roomId, picks: [pick], rounds }, ta);
    if (set.ok) break;
  }
  if (!set?.ok) { results.push({ pick, error: `settings refused: ${JSON.stringify(set)}` }); continue; }
  const elapse = (ms: number) => q(`UPDATE public.duels SET phase_started_at = phase_started_at - interval '${ms} milliseconds', round_started_at = round_started_at - interval '${ms} milliseconds' WHERE id = '${roomId}'`);
  const phase = () => q(`SELECT status || ':' || current_round || ':' || coalesce(phase, '') FROM public.duels WHERE id = '${roomId}'`);
  const advance = async (ms: number) => { elapse(ms); await call(duel.advancePhaseFn, { roomId }, tb); return phase(); };
  await call(duel.startRoomFn, { roomId }, ta);
  const rounds = Number(q(`SELECT round_count FROM public.duels WHERE id = '${roomId}'`));
  const dealt = q(`SELECT string_agg(p ->> 'type', ',') FROM public.duel_secrets, jsonb_array_elements(puzzles_public) p WHERE duel_id = '${roomId}'`).split(",");
  for (let round = 1; round <= rounds; round++) {
    for (let i = 0; i < 8 && !phase().endsWith(`:${round}:intro`); i++) await advance(60_000);
    await call(duel.heartbeatFn, { roomId }, ta);
    await call(duel.heartbeatFn, { roomId }, tb);
    await call(duel.readyUpFn, { roomId, roundNumber: round }, ta);
    await call(duel.readyUpFn, { roomId, roundNumber: round }, tb);
    const reached = await advance(types.INTRO_MS + 1000);
    const type = dealt[round - 1]!;
    const row: any = { pick, round, type, phase: reached };
    // Each phone's own read of the released round (RLS applies).
    const reads = await Promise.all([ta, tb].map(async (t) => (await device(t).from("duel_round_puzzles").select("*").eq("duel_id", roomId).eq("round_number", round)).data));
    row.sameDeal = JSON.stringify(reads[0]) === JSON.stringify(reads[1]) && (reads[0]?.length ?? 0) > 0;
    row.readRows = reads.map((r) => r?.length ?? null);
    const pub = JSON.parse(q(`SELECT (puzzles_public -> ${round - 1})::text FROM public.duel_secrets WHERE duel_id = '${roomId}'`));
    const priv = JSON.parse(q(`SELECT (puzzles_private -> ${round - 1})::text FROM public.duel_secrets WHERE duel_id = '${roomId}'`));
    const puzzle = mergePuzzle(pub, priv) as any;
    const limit = puzzleTimeLimitMs(puzzle);
    let answer = "";
    let took = 2000;
    if (targets.includes(type)) {
      try { [answer, took] = await inputFor(puzzle); } catch (e) { row.inputError = String(e).slice(0, 200); }
      elapse(took);
    }
    const ms = Math.max(0, limit - took);
    const sent = await Promise.all([ta, tb].map((t) => call(duel.submitAnswerFn, { roomId, roundNumber: round, answer, msRemaining: ms, inputType: "touch" }, t)));
    row.submitOk = sent.map((s: any) => s.ok);
    const stored = JSON.parse(q(`SELECT coalesce(json_agg(json_build_object('slot', player_slot, 'score', score, 'ok', is_correct, 'ms', ms_remaining) ORDER BY player_slot), '[]')::text FROM public.round_results WHERE duel_id = '${roomId}' AND round_number = ${round}`));
    row.room = stored;
    if (targets.includes(type)) {
      const practice = stored.map((s: any) => gradeAnswer(puzzle, answer, s.ms ?? ms, undefined));
      row.practice = practice.map((g: any) => ({ score: g.score, ok: g.isCorrect }));
      row.target = true;
      row.agree = stored.length === 2 && stored.every((s: any, i: number) => s.score === practice[i].score && s.ok === practice[i].isCorrect);
      row.bothEqual = stored.length === 2 && stored[0].score === stored[1].score;
      log(`${pick} round ${round} ${type}: room ${stored.map((s: any) => s.score).join("/")} practice ${practice.map((g: any) => g.score).join("/")} same deal ${row.sameDeal} agree ${row.agree}`);
    }
    results.push(row);
    await advance(60_000);
  }
  const missing = targets.filter((t) => !dealt.includes(t));
  if (missing.length) { results.push({ pick, notDealt: missing, dealt }); log(`${pick}: not dealt ${missing.join(", ")} (dealt ${dealt.join(", ")})`); }
}
if (out) writeFileSync(out, JSON.stringify(results, null, 1));
await rest.stop();
db.stop();
process.exit(0);
