/**
 * live-games-room-check (docs/live/server-plan.md section 22): every game that can be dealt live in a room Joe hosts, each in a whole
 * friendly room of two, from the lobby to the final results. Joulz's own server functions on a local PostgreSQL 16 with every
 * migration. The match is played by scripted players on the live server's own code without its waiting, so a match of minutes takes
 * seconds; live-rehearse-check plays them on the real Worker.
 *
 *  1. The lists agree: a game that is dealt has a switch (off here), a screen's words, a still, a result, a replay and a TV view.
 *  2. Where both phones can, the round is dealt live, and no other round is; with a phone that can't, it is the ordinary round.
 *  3. Both Ready open it; each phone's ticket is the same match; no phone can answer for it, nor can the room's clock cut it short.
 *  4. The server's result alone is stored, as the game's own points say, and the winner's score is the higher.
 *  5. The room goes on to the result, the standings and the final results, which count it like any other round.
 *  6. A TV in the room is told of the match, and has its picture and its result.
 *
 * The Storm, The Divide and Circuit Duel, Joulz games, are played where they are dealt: in the last round.
 *
 *   bun scripts/live-games-room-check.ts [--part=k/n]
 */
import { setCheckOverride } from "../src/lib/checkOverride";
import { isJoulzGame } from "../src/lib/duel/arcadeGroups";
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
import { LIVE_RESULTS, LIVE_SCREENS, LIVE_STILLS } from "../src/lib/live/match/screens";
import { TV_GAMES, TV_RESULTS } from "../src/lib/live/match/tvGames";
import { liveWordsOf } from "../src/lib/live/match/words";
import { partOf } from "./theme-screens";
import { HOSTS_SWITCHES } from "./live-hosts/plugin";
import { PARTY_TYPES } from "../src/lib/party/catalogue";
import { ROOM_GAMES, TWO_SEAT, type TwoSeat } from "./live-rehearsal";
import { checker, same } from "./live-field-prove";
import { playSim, SIM_SECRET, type SimBot } from "./live-field-sim";
import { ANON_KEY, callServerFn, installServerFnPlugin, postgresBin, SERVICE_KEY, startLocalDb, startRestServer, userToken, type LocalDb } from "./server-fn-harness";

type AnyBot = SimBot<{ tick: number }>;
const FROM: Record<TwoSeat, { type: StoredPuzzleType; pick: string }> = {
  rally: { type: "rally", pick: "retro" }, "puck-rush": { type: "puckrush", pick: "sports" }, blockzone: { type: "blockfall", pick: "retro" },
  "cue-ball": { type: "pool", pick: "sports" }, "curl-champ": { type: "curling", pick: "sports" }, storm: { type: "storm", pick: "action" },
  divide: { type: "divide", pick: "action" }, circuit: { type: "circuit", pick: "action" },
  commonground: { type: "commonground", pick: "attention" }, trio: { type: "trio", pick: "pattern" }, wordthief: { type: "wordthief", pick: "word" },
};
const ALL = (Object.keys(TWO_SEAT) as TwoSeat[]).map((k) => ({ ...FROM[k], key: `${TWO_SEAT[k].id}@${TWO_SEAT[k].rev}`, name: TWO_SEAT[k].name as string, bot: TWO_SEAT[k].bot as (seat: 0 | 1, seed: number) => AnyBot }));
const NEXT = partOf(ALL, process.argv);
const ON: LiveDealing = { field: true, crowd: true, stages: ALL.map((n) => n.key) };

const check = checker("live-games-room-check");
const quiet = { log: console.log, warn: console.warn, error: console.error };
for (const { key, name } of ALL) {
  check(!LIVE_STAGES.includes(key) && !LIVE_SCREENS[key], `${name}: as the app is, its switch is off: no screen, and not dealt`);
  check([LIVE_STILLS, LIVE_RESULTS, TV_GAMES, TV_RESULTS].every((list) => !!(list as Record<string, unknown>)[key]), `${name}: has its still, its result and replay, and the TV's two`);
}
check(Object.keys(HOSTS_SWITCHES).length === ALL.length + 1 + Object.keys(ROOM_GAMES).length + 1 + PARTY_TYPES.length, `the build for Joe's rooms turns on one switch a game, and the matches' own and the rooms' own (${Object.values(HOSTS_SWITCHES).join(", ")})`);

if (!postgresBin()) {
  check.note("NOTE: no PostgreSQL programs here: no room was played");
  if (process.env["CI"]) check(false, "no PostgreSQL programs on the CI runner");
} else {
  const db = startLocalDb("live-games-room-");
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
  const uid = (): string => `00000000-0000-4000-800${n.toString(16)}-${String(++people).padStart(12, "0")}`;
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
  // A Joulz game is only ever a room's last round (roomDeal.ts), where a TV stays dark; the others are met before it.
  const last = isJoulzGame(type);
  let puzzles: PuzzleData[] = [];
  /** Rooms are made until one's own draw has the game in it where it belongs; `said` is what each phone says it can play. */
  const deal = async (said: readonly string[][]): Promise<number> => {
    for (let tries = 0; tries < 150; tries++) {
      users = [uid(), uid()];
      q(`INSERT INTO auth.users (id) VALUES ${users.map((u) => `('${u}')`).join(", ")}`);
      const made = await callServerFn(duel.createRoomFn, { displayName: "Joe" }, userToken(users[0]!));
      id = made.roomId as string;
      await callServerFn(duel.joinRoomFn, { roomCode: made.roomCode, displayName: "Marlowe" }, userToken(users[1]!));
      const saved = await as(0, duel.setRoomSettingsFn, { picks: [pick], rounds: 3, joulz: last });
      if (!saved.ok) throw new Error(`the lobby: ${JSON.stringify(saved)}`);
      await Promise.all(users.map((_, seat) => as(seat, duel.heartbeatFn, { live: said[seat] })));
      const started = await as(0, duel.startRoomFn);
      if (!started.ok) throw new Error(`start: ${JSON.stringify(started)}`);
      puzzles = JSON.parse(q(`SELECT puzzles_public FROM public.duel_secrets WHERE duel_id = '${id}'`)) as PuzzleData[];
      const found = puzzles.findIndex((p) => p.type === type) + 1;
      if (found > 0 && (found === puzzles.length) === last) return found;
    }
    return 0;
  };
  check((await deal([[key], []])) > 0 && puzzles.every((p) => liveFieldOf(p) === null), `${name}: with a phone that can't play it live, it is the ordinary round`);
  const round = await deal([[key], [key]]);
  if (!round) throw new Error(`no room was dealt ${name}`);
  check(puzzles.every((p) => (liveFieldOf(p) !== null) === (p.type === type)), `${name}: dealt live in a room of two that can, and nothing else is (${puzzles.map((p) => (liveFieldOf(p) ? "live " : "") + p.type).join(", ")})`);

  check(!!liveWordsOf(puzzles[round - 1]), `${name}: the round's own words are the live game's`);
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
    check(answer.ok && same(answer.versus ?? null, last ? null : { game: mine!.type, rev: mine!.rev }), `${name}: ${last ? "the last round, so a TV stays dark" : "a TV is told of it"} (${JSON.stringify(answer.ok && answer.versus)})`);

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
    const { winner } = done.result!;
    check(rows.every((r) => r.score >= 0 && r.score <= 200) && (winner === null || own[winner]! > own[1 - winner]! || (mine!.type === "blockzonelive" && own[winner] === own[1 - winner])), `${name}: no score over 200, and the winner's is the higher (Blockzone's may be level: the lower stack wins)`);
    check(same(results().filter((r) => r.round_number !== round), before) && at().phase === "reveal", `${name}: nothing stored before is touched, and the room moves on`);
    await post();
    check(same(results().filter((r) => r.round_number === round), rows), `${name}: told twice, it is stored once`);
    scores = rows.map((r) => r.score);
  }
  const all = results();
  const total = (slot: number) => all.filter((r) => r.player_slot === slot).reduce((sum, r) => sum + r.score, 0);
  check(at().status === "finished" && ["reveal", "result", last ? "winner_reveal" : "standings"].every((phase) => seen.includes(`${round}:${phase}`)), `${name}: its result, the standings and the final results (${seen.join(" ")})`);
  check(all.length === 6 && [1, 2].every((slot) => totalScore(all as never, slot) === total(slot) && total(slot) >= scores[slot - 1]!), `${name}: it counts like any other round (${[1, 2].map(total).join(" and ")})`);
}
