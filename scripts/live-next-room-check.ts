/**
 * live-next-room-check (docs/live/server-plan.md section 18): a friendly room of two with a live Cue Ball or a live Curl Champ in
 * it, from the lobby to the final results, before either has its screens. Joulz's own server functions on a local PostgreSQL 16
 * with every migration. The match itself is played by scripted players on the live server's own code without its waiting, so a
 * match of minutes takes seconds; live-rehearse-check plays both on the real Worker.
 *
 *  1. As the app is, neither is dealt: there is no screen for it. With one (a check's pin) a room of two that can is dealt it.
 *  2. Both Ready open it; each phone's ticket is the same match; no phone can answer for it, nor can the room's clock cut it short.
 *  3. The server's result alone is stored, as the game's own points say, and the winner's score is the higher.
 *  4. The room goes on to the result, the standings and the final results, which count it like any other round.
 *  5. A TV with no picture of that game isn't left blank: it is told of the match, and the screen has its usual one to fall back on.
 *
 *   bun scripts/live-next-room-check.ts
 */
import { setCheckOverride } from "../src/lib/checkOverride";
import { puzzleTimeLimitMs } from "../src/lib/duel/catalogue";
import type { PuzzleData, StoredPuzzleType } from "../src/lib/duel/types";
import type { AnyFieldGame } from "../src/lib/live/field/game";
import { fieldGameFor } from "../src/lib/live/field/games";
import { liveFieldOf, liveScores, type LiveFieldExtra } from "../src/lib/live/field/round";
import { LIVE_SETTLE_PATH, settleBody } from "../src/lib/live/field/settle";
import { LIVE_SIGNATURE_HEADER, signBody } from "../src/lib/live/match/sign";
import { ticketSetupKey, verifyLiveTicket } from "../src/lib/live/match/ticket";
import type { LiveDealing } from "../src/lib/live/match/dealing";
import { LIVE_STAGES } from "../src/lib/live/match/gate";
import { LIVE_SCREENS } from "../src/lib/live/match/screens";
import { TV_GAMES } from "../src/lib/live/match/tvGames";
import { CUE_SKILLS, CueBallSimBot } from "./live-cueball-bots";
import { CURL_SKILLS, CurlSimBot } from "./live-curlchamp-bots";
import { checker, same } from "./live-field-prove";
import { playSim, SIM_SECRET, type SimBot } from "./live-field-sim";
import { ANON_KEY, callServerFn, installServerFnPlugin, postgresBin, SERVICE_KEY, startLocalDb, startRestServer, userToken, type LocalDb } from "./server-fn-harness";

type AnyBot = SimBot<{ tick: number }>;
/** The two that only wait for their screens (docs/live/next-live). */
const NEXT: { key: string; type: StoredPuzzleType; name: string; pick: string; bot: (seat: 0 | 1, seed: number) => AnyBot }[] = [
  { key: "cueball@1", type: "pool", name: "Cue Ball", pick: "sports", bot: (seat, seed) => new CueBallSimBot(seat, seed, seat ? CUE_SKILLS.club : CUE_SKILLS.expert) as unknown as AnyBot },
  { key: "curlchamp@1", type: "curling", name: "Curl Champ", pick: "sports", bot: (seat, seed) => new CurlSimBot(seat, seed, CURL_SKILLS.club) as unknown as AnyBot },
];
const ON: LiveDealing = { field: true, crowd: true, stages: NEXT.map((n) => n.key) };

const check = checker("live-next-room-check");
const quiet = { log: console.log, warn: console.warn, error: console.error };
check(NEXT.every(({ key }) => !LIVE_STAGES.includes(key) && !LIVE_SCREENS[key]), "as the app is: neither has a screen, so neither can be dealt");

if (!postgresBin()) {
  check.note("NOTE: no PostgreSQL programs here: no room was played");
  if (process.env["CI"]) check(false, "no PostgreSQL programs on the CI runner");
} else {
  const db = startLocalDb("live-next-room-");
  let rest: Awaited<ReturnType<typeof startRestServer>> | null = null;
  try {
    check(db.failed === null, `every migration applies (${db.failed?.file ?? "ok"})`);
    rest = await startRestServer(db.socketDir);
    Object.assign(process.env, { SUPABASE_URL: rest.url, SUPABASE_PUBLISHABLE_KEY: ANON_KEY, SUPABASE_SERVICE_ROLE_KEY: SERVICE_KEY });
    await installServerFnPlugin();
    console.log = console.warn = console.error = () => {};
    await Promise.all(NEXT.map((next, i) => room(db, next, i)));
  } catch (error) {
    check(false, `threw ${error instanceof Error ? error.stack?.split("\n").slice(0, 4).join(" | ") : String(error)}`);
  } finally {
    setCheckOverride("__DUELZ_LIVE_DEAL__", undefined);
    await rest?.stop();
    db.stop();
    Object.assign(console, quiet);
  }
}
check.report();
process.exit(0);

async function room(db: LocalDb, { key, type, name, pick, bot }: (typeof NEXT)[number], n: number): Promise<void> {
  const duel = await import("../src/lib/duel/duel.functions");
  const { adminDb } = await import("../src/lib/data/db.server");
  const { askForSeat } = await import("../src/lib/live/attempt/attempt.server");
  const { handleLiveSettle } = await import("../src/lib/live/field/settle.server");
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
  const uid = (): string => `00000000-0000-4000-800${n}-${String(++people).padStart(12, "0")}`;
  let id = "";
  let users: string[] = [];
  const as = (i: number, fn: Parameters<typeof callServerFn>[0], data: object = {}) => callServerFn(fn, { roomId: id, ...data }, userToken(users[i]!));
  const at = () => JSON.parse(q(`SELECT json_build_object('phase', phase, 'round', current_round, 'status', status) FROM public.duels WHERE id = '${id}'`)) as { phase: string; round: number; status: string };
  const wait = async (seconds: number): Promise<void> => {
    q(`UPDATE public.duels SET phase_started_at = phase_started_at - interval '${seconds} seconds', round_started_at = round_started_at - interval '${seconds} seconds' WHERE id = '${id}'`);
    await Promise.all(users.map((_, i) => as(i, duel.heartbeatFn)));
    await as(0, duel.advancePhaseFn);
  };
  const results = () => JSON.parse(q(`SELECT coalesce(json_agg(r ORDER BY round_number, player_slot), '[]') FROM (SELECT round_number, player_slot, score, answer, extra FROM public.round_results WHERE duel_id = '${id}') r`)) as { round_number: number; player_slot: number; score: number; answer: string; extra: { live?: LiveFieldExtra } | null }[];

  /* The lobby: rooms are made until one's own draw has the game in it, and not last, where the TV stays dark. */
  setCheckOverride("__DUELZ_LIVE_DEAL__", ON);
  let puzzles: PuzzleData[] = [];
  let round = 0;
  for (let tries = 0; tries < 150 && !round; tries++) {
    users = [uid(), uid()];
    q(`INSERT INTO auth.users (id) VALUES ${users.map((u) => `('${u}')`).join(", ")}`);
    const made = await callServerFn(duel.createRoomFn, { displayName: "Joe" }, userToken(users[0]!));
    id = made.roomId as string;
    await callServerFn(duel.joinRoomFn, { roomCode: made.roomCode, displayName: "Marlowe" }, userToken(users[1]!));
    const saved = await as(0, duel.setRoomSettingsFn, { picks: [pick], rounds: 3 });
    if (!saved.ok) throw new Error(`the lobby: ${JSON.stringify(saved)}`);
    await Promise.all(users.map((_, seat) => as(seat, duel.heartbeatFn, { live: [key] })));
    const said = await as(0, duel.startRoomFn);
    if (!said.ok) throw new Error(`start: ${JSON.stringify(said)}`);
    puzzles = JSON.parse(q(`SELECT puzzles_public FROM public.duel_secrets WHERE duel_id = '${id}'`)) as PuzzleData[];
    const found = puzzles.findIndex((p) => p.type === type) + 1;
    if (found > 0 && found < puzzles.length) round = found;
  }
  if (!round) throw new Error(`no room was dealt ${name}`);
  check(puzzles.every((p) => (liveFieldOf(p) !== null) === (p.type === type)), `${name}: dealt live in a room of two that can, and nothing else is (${puzzles.map((p) => (liveFieldOf(p) ? "live " : "") + p.type).join(", ")})`);

  const seen: string[] = [];
  let scores = [0, 0];
  for (let step = 0; step < 60; step++) {
    const now = at();
    if (now.status === "finished") break;
    if (seen.at(-1) !== `${now.round}:${now.phase}`) seen.push(`${now.round}:${now.phase}`);
    const live = now.round === round;
    if (now.phase === "intro") {
      await Promise.all(users.map((_, i) => as(i, duel.readyUpFn, { roundNumber: now.round, round: now.round })));
      if (live) await as(0, duel.advancePhaseFn);
      else await wait(60);
      if (live) check(at().phase === "puzzle", `${name}: both Ready open the live round at once`);
      continue;
    }
    if (now.phase !== "puzzle") {
      await wait(60);
      continue;
    }
    const send = (i: number) => as(i, duel.submitAnswerFn, { roundNumber: now.round, answer: "", msRemaining: 0 }).catch((e: Error) => ({ ok: false as const, message: e.message }));
    if (!live) {
      await Promise.all([send(0), send(1)]);
      await wait(1);
      if (at().phase === "puzzle") await wait(300);
      continue;
    }
    const puzzle = puzzles[round - 1]!;
    const seconds = Math.round(puzzleTimeLimitMs(puzzle) / 1000);
    const before = results();
    const answers = await Promise.all([send(0), send(1)]);
    check(answers.every((a) => a.ok === false) && same(results(), before), `${name}: no phone can send an answer for it`);
    const tickets = await Promise.all(users.map(async (user) => {
      await askForSeat(client, id, round, user);
      const got = await liveTicketFor(client, user, id, round, { secret: SIM_SECRET, ranked: false, tournament: false, now: Date.now() });
      const read = got.ok ? await verifyLiveTicket(got.ticket, SIM_SECRET, Date.now()) : null;
      if (!read?.ok) throw new Error(`${name}: no ticket`);
      return read.ticket;
    }));
    const [mine] = tickets;
    check(ticketSetupKey(tickets[0]!) === ticketSetupKey(tickets[1]!) && mine!.seed === (puzzle as { seed?: number }).seed && mine!.type === key.split("@")[0], `${name}: the two tickets are for one match, on the seed the room was dealt`);
    const { code } = (await tv.tvCodeFor(client, id, users[0]!, Date.now()))!;
    const { answer } = await tv.tvReadFor(client, code, Date.now());
    check(answer.ok && same(answer.versus, { game: mine!.type, rev: mine!.rev }) && !TV_GAMES[key], `${name}: a TV is told of it, and has no picture for it yet`);

    const game = fieldGameFor(mine!.type, mine!.rev)! as AnyFieldGame;
    const field = mine!.field!;
    const setup = { level: mine!.level, decider: field.decider, ...(field.mustWin ? { mustWin: true as const } : {}), ...(field.rules ? { rules: field.rules } : {}) };
    const played = await playSim({ game, bots: [bot(0, 7), bot(1, 8)], seed: mine!.seed, links: [{ ms: 20, jitter: 10 }, { ms: 45, jitter: 30 }], setup });
    const done = played.row.done!;
    check(!!done.record && played.phones.every((p) => p.desyncs === 0) && done.result!.endTick / 60 < seconds, `${name}: a whole match, inside the time the room gives it (${Math.round(done.result!.endTick / 60)} of ${seconds} s)`);

    // Most of the match's length later, with nobody's word yet, the room is still waiting for it.
    await wait(Math.floor(seconds * 0.8));
    check(at().phase === "puzzle", `${name}: the room's own clock doesn't end it`);
    const body = settleBody({ room: id, gi: mine!.gi, round, slots: field.slots, game: mine!.type, rev: mine!.rev, seed: mine!.seed, setup, ranked: false, record: done.record!, result: done.result! }, Date.now());
    const post = async () => handleLiveSettle(new Request(`http://app${LIVE_SETTLE_PATH}`, { method: "POST", body, headers: { [LIVE_SIGNATURE_HEADER]: await signBody(body, SIM_SECRET) } }), { secret: SIM_SECRET });
    const told = await post();
    const rows = results().filter((r) => r.round_number === round);
    const own = liveScores(game, done.result!);
    check(told.ok && rows.length === 2 && same(rows.map((r) => r.score), rows.map((r) => own[r.extra!.live!.seat])), `${name}: the server's own result is stored, once each (${done.result!.points.join("–")}: ${rows.map((r) => r.score).join(" and ")})`);
    const [a, b] = done.result!.points as [number, number];
    check(rows.every((r) => r.score >= 0 && r.score <= 200) && (a === b || (own[0]! > own[1]!) === (a > b)), `${name}: no score over 200, and the winner's is the higher`);
    check(same(results().filter((r) => r.round_number !== round), before) && at().phase === "reveal", `${name}: nothing stored before is touched, and the room moves on`);
    await post();
    check(same(results().filter((r) => r.round_number === round), rows), `${name}: told twice, it is stored once`);
    scores = rows.map((r) => r.score);
  }
  const all = results();
  const total = (slot: number) => all.filter((r) => r.player_slot === slot).reduce((sum, r) => sum + r.score, 0);
  check(at().status === "finished" && ["reveal", "result", "standings"].every((phase) => seen.includes(`${round}:${phase}`)), `${name}: its result, the standings and the final results (${seen.join(" ")})`);
  check(all.length === 6 && [1, 2].every((slot) => totalScore(all as never, slot) === total(slot) && total(slot) >= scores[slot - 1]!), `${name}: it counts like any other round (${[1, 2].map(total).join(" and ")})`);
}
