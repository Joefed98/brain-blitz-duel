/**
 * live-attempt-check: findings 1, 2, 3 and 9 of the live server's audit (docs/live/audit-fixes-dec26.md), on a local
 * PostgreSQL 16 with every migration and the app's own server functions. A live round is opened once, with its players and
 * terms; the room and a rated match's look at who has left wait for its decision; the decision, its results and the room's
 * move are one transaction, made once; what can't be stored is kept; and a round nobody will decide ends without a result.
 *
 * Without PostgreSQL's programs it prints a NOTE locally and fails on CI.
 *
 *   bun scripts/live-attempt-check.ts
 */
import type { PuzzleData } from "../src/lib/duel/types";
import { generateSprintLive } from "../src/lib/duel/sprint.server";
import type { AnyCrowdGame } from "../src/lib/live/crowd/game";
import { dealtCrowd } from "../src/lib/live/crowd/round";
import { crowdSettleBody } from "../src/lib/live/crowd/settle";
import type { AnyFieldGame } from "../src/lib/live/field/game";
import { FieldHost } from "../src/lib/live/field/host";
import { decodeFieldRecord, encodeFieldRecord } from "../src/lib/live/field/record";
import { dealtLive, liveRoundMs } from "../src/lib/live/field/round";
import { settleBody, type FieldSettlement } from "../src/lib/live/field/settle";
import { rallyLiveGame } from "../src/lib/live/games/rally/game";
import { sprintDeal, sprintLiveGame, type RaceState } from "../src/lib/live/games/sprint/race";
import { LIVE_SIGNATURE_HEADER, signBody } from "../src/lib/live/match/sign";
import { verifyLiveTicket } from "../src/lib/live/match/ticket";
import { playCrowd } from "./live-crowd-sim";
import { checker, same } from "./live-field-prove";
import { playSim, SIM_SECRET } from "./live-field-sim";
import { RallyBot } from "./live-rally-bot";
import { sprintField } from "./live-sprint-bot";
import { ANON_KEY, callServerFn, installServerFnPlugin, postgresBin, SERVICE_KEY, startLocalDb, startRestServer, userToken, type LocalDb } from "./server-fn-harness";

const check = checker("live-attempt-check");
const rally = rallyLiveGame as unknown as AnyFieldGame;
const quiet = { log: console.log, warn: console.warn, error: console.error };
if (!postgresBin()) {
  if (process.env["CI"]) check(false, "no PostgreSQL programs on the CI runner");
  else console.log("  NOTE no PostgreSQL programs found: nothing run (CI runs it)");
} else {
  const db = startLocalDb("live-attempt-");
  let rest: Awaited<ReturnType<typeof startRestServer>> | null = null;
  try {
    check(db.failed === null, `every migration applies (${db.failed?.file ?? "ok"})`);
    rest = await startRestServer(db.socketDir);
    Object.assign(process.env, { SUPABASE_URL: rest.url, SUPABASE_PUBLISHABLE_KEY: ANON_KEY, SUPABASE_SERVICE_ROLE_KEY: SERVICE_KEY });
    await installServerFnPlugin();
    console.log = console.warn = console.error = () => {};
    await inRooms(db);
  } catch (error) {
    check(false, `threw ${error instanceof Error ? error.stack?.split("\n").slice(0, 3).join(" | ") : String(error)}`);
  } finally {
    Object.assign(console, quiet);
    await rest?.stop();
    db.stop();
  }
}
check.report();
process.exit(0);

async function inRooms(db: LocalDb): Promise<void> {
  const duel = await import("../src/lib/duel/duel.functions");
  const { liveTicketFor } = await import("../src/lib/live/field/ticket.server");
  const { handleLiveSettle } = await import("../src/lib/live/field/settle.server");
  const { handleCrowdSettle } = await import("../src/lib/live/crowd/settle.server");
  const { reviewRatedRoom } = await import("../src/lib/rated/rated.server");
  const { adminDb } = await import("../src/lib/data/db.server");
  const { splitPuzzle } = await import("../src/lib/duel/secrets");
  const { generatePuzzle } = await import("../src/lib/duel/generate.server");
  const { withSeededRandom } = await import("../src/lib/duel/random");
  const client = await adminDb();
  const uid = (n: number): string => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
  const users = [1, 2, 3].map(uid) as [string, string, string];
  const q = (sql: string): string => {
    const out = db.psql(sql);
    if (!out.ok) throw new Error(`psql: ${out.err}`);
    return out.out;
  };
  /** The same, with nothing said when a table isn't there. */
  const ask = (sql: string): string => {
    const out = db.psql(sql);
    return out.ok ? out.out : "no such table";
  };
  q(`INSERT INTO auth.users (id) VALUES ${users.map((u) => `('${u}')`).join(", ")}`);
  const rows = (id: string, round = 1): string => q(`SELECT coalesce(string_agg(player_slot || ':' || score || ':' || md5(coalesce(answer, '')), ' ' ORDER BY player_slot), 'none') FROM public.round_results WHERE duel_id = '${id}' AND round_number = ${round}`);
  const phase = (id: string): string => q(`SELECT current_round || ' ' || phase || ' ' || status FROM public.duels WHERE id = '${id}'`);
  const state = (id: string): string => ask(`SELECT coalesce(string_agg(state, ' ' ORDER BY game_index, round_number), 'none') FROM public.live_attempts WHERE duel_id = '${id}'`);
  const kept = (id: string): string => ask(`SELECT count(*) FROM public.live_quarantine WHERE duel_id = '${id}'`);
  const json = (v: unknown): string => `$J$${JSON.stringify(v)}$J$::jsonb`;

  const dealt = [1, 2, 3].map((n) => withSeededRandom(4100 + n, () => generatePuzzle("rally", { bankSeed: 4100 + n })));
  const seedOf = (n: number): number => (dealt[n - 1] as unknown as { seed: number }).seed;
  const roundMs = liveRoundMs(rally);
  /** A room of `players` whose rounds are all played live, on `round`'s intro, its time up. */
  async function room(players = 2, round = 1, puzzles: PuzzleData[] = dealt.map((p) => dealtLive(p, rally))): Promise<string> {
    const made = await callServerFn(duel.createRoomFn, { displayName: "P1" }, userToken(users[0]));
    for (let i = 1; i < players; i++) {
      const joined = await callServerFn(duel.joinRoomFn, { roomCode: made.roomCode, displayName: `P${i + 1}` }, userToken(users[i]!));
      if (!joined.ok) throw new Error(`join: ${JSON.stringify(joined)}`);
    }
    const halves = puzzles.map((p) => splitPuzzle(p));
    q(`UPDATE public.duels SET status = 'in_progress', phase = 'intro', current_round = ${round}, round_count = 3, puzzles_public = ${json(halves.map((h) => h.pub))}, phase_started_at = now() - interval '10 minutes', round_started_at = now() WHERE id = '${made.roomId}';
       INSERT INTO public.duel_secrets (duel_id, puzzles_private) VALUES ('${made.roomId}', ${json(halves.map((h) => h.priv))}) ON CONFLICT (duel_id) DO UPDATE SET puzzles_private = EXCLUDED.puzzles_private`);
    return made.roomId as string;
  }
  const poll = (id: string, user = users[0]) => callServerFn(duel.advancePhaseFn, { roomId: id }, userToken(user));
  /** Time passes: the round's play, and its attempt, began that much longer ago. */
  const pass = (id: string, ms: number): void => {
    q(`UPDATE public.duels SET phase_started_at = phase_started_at - interval '${ms} milliseconds' WHERE id = '${id}'`);
    ask(`UPDATE public.live_attempts SET opened_at = opened_at - interval '${ms} milliseconds', join_by = join_by - interval '${ms} milliseconds', play_by = play_by - interval '${ms} milliseconds' WHERE duel_id = '${id}'`);
  };
  const began = async (players = 2, round = 1, puzzles?: PuzzleData[]): Promise<string> => {
    const id = await room(players, round, puzzles);
    await poll(id);
    if (!phase(id).startsWith(`${round} puzzle`)) throw new Error(`not in play: ${phase(id)}`);
    return id;
  };
  const ticket = async (id: string, user: string, round = 1, ranked = false) => {
    const out = await liveTicketFor(client, user, id, round, { secret: SIM_SECRET, ranked, tournament: false, now: Date.now() });
    if (!out.ok) return out.message;
    const read = await verifyLiveTicket(out.ticket, SIM_SECRET, Date.now());
    return read.ok ? read.ticket : read.reason;
  };
  /** The room is told that this slot asked to play, as the phone's own call does. */
  const asked = (id: string, slot: number): string => ask(`UPDATE public.live_attempts SET asked = asked || ${slot} WHERE duel_id = '${id}'`);
  const post = async (body: string, handle: typeof handleLiveSettle | typeof handleCrowdSettle = handleLiveSettle) => {
    const request = new Request("https://joulz.uk/api/live/settle", { method: "POST", body, headers: { [LIVE_SIGNATURE_HEADER]: await signBody(body, SIM_SECRET) } });
    const response = await handle(request, { secret: SIM_SECRET, client });
    const raw = await response.text();
    const out = JSON.parse(raw) as { stored: boolean; again?: boolean; why?: string; receipt?: { state: string; match: string; sum: string } };
    return { said: `${response.status} ${out.stored ? (out.again ? "again" : "stored") : out.why}`, state: out.receipt?.state ?? "no receipt", raw, response };
  };
  const plays = await Promise.all([[14, 3], [9, 8]].map(async ([a, b], i) => {
    const sim = await playSim({ game: rallyLiveGame, bots: [new RallyBot(5 + i, { speed: a!, error: 45 }), new RallyBot(6 + i, { speed: b!, error: 45 })], seed: seedOf(1), links: [{ ms: 20 }, { ms: 30 }] });
    return new FieldHost({ secret: SIM_SECRET, store: sim.store }).settlement()!;
  }));
  const said = (id: string, match = plays[0]!, over: Partial<FieldSettlement> = {}): string => settleBody({ ...match, gi: 0, round: 1, room: id, ...over }, Date.now());

  /* 1. The room waits for the match, and closes it when no result can come. */
  {
    const id = await began();
    check(state(id) === "open", `opening: the round's attempt opens with its play (${state(id)})`);
    asked(id, 1);
    pass(id, roundMs + 14_000);
    await poll(id);
    check(phase(id) === "1 puzzle in_progress", `waiting: the room's own clock doesn't close a match still on (${phase(id)})`);
    // A match begun late, over a second before its deadline, and told of after two failed calls.
    pass(id, 40_000);
    await poll(id);
    const late = await post(said(id));
    check(late.said === "200 stored" && rows(id) !== "none", `waiting: a result that comes after a failed call is stored (${late.said})`);
    check(phase(id) === "1 reveal in_progress", `waiting: and moves the room on (${phase(id)})`);
    await poll(id);
    check(state(id) === "stored", "waiting: the attempt is decided");

    const nobody = await began();
    pass(nobody, 18_000);
    await poll(nobody);
    check(phase(nobody) === "1 reveal in_progress" && state(nobody) === "void" && rows(nobody) === "none", `nobody came: the round ends with no result, three seconds after nobody could begin it (${phase(nobody)}, ${state(nobody)})`);

    const silent = await began();
    asked(silent, 2);
    pass(silent, roundMs + 30_000);
    await poll(silent);
    check(phase(silent) === "1 puzzle in_progress", "no answer: a match somebody came to is given its time");
    pass(silent, 32_000);
    await poll(silent);
    check(phase(silent) === "1 reveal in_progress" && state(silent) === "void", `no answer: then the round ends with no result (${phase(silent)}, ${state(silent)})`);
    const after = await post(said(silent));
    check(after.state === "held" && rows(silent) === "none" && kept(silent) === "1", `no answer: a result that comes after that changes nothing, and is kept (${after.said}, ${kept(silent)})`);
    await post(said(silent));
    check(kept(silent) === "1", `kept once, however often it is said (${kept(silent)})`);

    // Three phones look at once.
    const many = await began();
    pass(many, 18_000);
    await Promise.all([poll(many), poll(many, users[1]), poll(many)]);
    check(phase(many) === "1 reveal in_progress" && q(`SELECT count(*) FROM public.room_events WHERE duel_id = '${many}' AND event = 'round_ended'`) === "1", "nobody came: three phones asking at once end it once");
  }

  /* 1. A rated match's look at who has left waits for the live round. */
  {
    const id = await began();
    const match = uid(501);
    q(`INSERT INTO public.mm_matches (id, duel_id, format, choice, kind, status, created_at) VALUES ('${match}', '${id}', 'bo3', 'arcade', 'live', 'playing', now() - interval '10 minutes');
       INSERT INTO public.mm_match_players (match_id, user_id, slot, rating_before) VALUES ('${match}', '${users[0]}', 1, 1000), ('${match}', '${users[1]}', 2, 1000)`);
    asked(id, 1);
    const seen = (ms: number) => {
      q(`UPDATE public.duel_players SET last_seen_at = now() - interval '${ms} milliseconds', joined_at = now() - interval '9 minutes' WHERE duel_id = '${id}' AND player_slot = 2`);
      ask(`DELETE FROM public.player_presence WHERE duel_id = '${id}'`);
    };
    seen(25_000);
    await reviewRatedRoom(client, id, Date.now());
    check(phase(id) === "1 puzzle in_progress" && q(`SELECT coalesce(ended, 'no') FROM public.mm_matches WHERE id = '${match}'`) === "no", `rated: a player away 25 s doesn't end the match over a live round (${phase(id)})`);
    const out = await post(said(id));
    await reviewRatedRoom(client, id, Date.now());
    check(out.said === "200 stored" && rows(id) !== "none" && q(`SELECT coalesce(ended, 'no') FROM public.mm_matches WHERE id = '${match}'`) === "forfeit", `rated: once it is decided, the twenty seconds count as they did (${out.said}, ${q(`SELECT coalesce(ended, 'no') FROM public.mm_matches WHERE id = '${match}'`)})`);
  }

  /* 2. Decided once, all or none. */
  {
    const id = await began();
    q(`INSERT INTO public.round_results (duel_id, player_slot, round_number, answer, score) VALUES ('${id}', 2, 1, 'another', 7)`);
    const was = rows(id);
    const out = await post(said(id));
    check(out.state === "held" && rows(id) === was && phase(id) === "1 puzzle in_progress", `once: one player's row already there is a conflict, not the same match stored before (${out.said}, ${phase(id)})`);

    const two = await began();
    const [a, b] = await Promise.all([post(said(two)), post(said(two, plays[1]!))]);
    const states = [a!.state, b!.state].sort();
    const answers = q(`SELECT count(DISTINCT answer) || ' of ' || count(*) FROM public.round_results WHERE duel_id = '${two}'`);
    check(same(states, ["held", "stored"]) && answers === "1 of 2" && kept(two) === "1", `once: two different results at the same moment: one stands, whole, and the other is kept (${states.join(", ")}; ${answers})`);
    const stood = rows(two);
    const again = await post(said(two, a!.state === "stored" ? plays[0]! : plays[1]!));
    check(again.said === "200 again" && again.state === "stored" && rows(two) === stood, `once: the one that stands, said again, is agreed with (${again.said})`);

    // The room's move fails half way: nothing of it is stored, and the next call does it all.
    const half = await began();
    q(`CREATE FUNCTION public.check_stop() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.phase = 'reveal' THEN RAISE EXCEPTION 'stopped'; END IF; RETURN NEW; END $$;
       CREATE TRIGGER check_stop BEFORE UPDATE ON public.duels FOR EACH ROW WHEN (NEW.id = '${half}') EXECUTE FUNCTION public.check_stop()`);
    const stopped = await post(said(half));
    check(stopped.said === "500 try again" && rows(half) === "none" && phase(half) === "1 puzzle in_progress", `all or none: a move that fails leaves no result behind (${stopped.said}, ${rows(half) === "none" ? "no rows" : "rows"})`);
    q(`DROP TRIGGER check_stop ON public.duels; DROP FUNCTION public.check_stop()`);
    check((await post(said(half))).said === "200 stored" && phase(half) === "1 reveal in_progress", "all or none: and the next call stores it and moves the room");

    // Play again: the same round of the next game.
    q(`DELETE FROM public.round_results WHERE duel_id = '${half}'; UPDATE public.duels SET tournament_history = '[{"winner": "P1"}]'::jsonb, phase = 'intro', phase_started_at = now() - interval '1 minute' WHERE id = '${half}'`);
    await poll(half);
    const old = await post(said(half));
    check(old.state === "stored" && rows(half) === "none" && phase(half) === "1 puzzle in_progress", `a rematch: the last game's result, said again, is agreed with and touches nothing (${old.said}, ${phase(half)})`);
    const other = await post(said(half, plays[1]!));
    check(other.state === "held" && rows(half) === "none" && phase(half) === "1 puzzle in_progress", `a rematch: another result for it is kept and touches nothing (${other.said})`);
    check(state(half) === "stored open", `a rematch: it has an attempt of its own (${state(half)})`);
    const empty = await began();
    const gone = settleBody({ ...plays[0]!, room: empty, gi: 0, round: 1, record: null, result: null, why: "somebody never came" }, Date.now());
    const [v, w] = [await post(gone), await post(gone)];
    check(v.state === "void" && w.state === "void" && state(empty) === "void", `no result is a decision too, said twice (${v.said}, ${w.said}, ${state(empty)})`);
    check((await post(said(empty))).state === "held" && rows(empty) === "none", "and a result after it changes nothing");
  }

  /* 3. The answer: signed, and about this match. */
  {
    const id = await began();
    const parts = decodeFieldRecord(plays[0]!.record!, 2);
    const wrong = await post(said(id, plays[0]!, { record: encodeFieldRecord({ ...parts, points: [0, 5] }) }));
    check(wrong.state === "held" && kept(id) === "1", `evidence: a record that doesn't replay is kept, not only refused (${wrong.said}, ${kept(id)})`);
    await poll(id);
    check(phase(id) === "1 reveal in_progress" && state(id) === "void" && rows(id) === "none", `evidence: nothing better is coming, so the round ends without a result (${phase(id)})`);
    const lost = await post(said(uid(999)));
    check(lost.state === "held" && kept(uid(999)) === "1", `evidence: kept even when the room is gone (${lost.said})`);
    const good = await began();
    const out = await post(said(good));
    const { bodySigned } = await import("../src/lib/live/match/sign");
    check(await bodySigned(out.raw, out.response.headers.get(LIVE_SIGNATURE_HEADER) ?? "", SIM_SECRET), "receipt: signed");
    const { receipt } = JSON.parse(out.raw) as { receipt?: { match: string; sum: string } };
    const sum = new Bun.CryptoHasher("sha256").update(plays[0]!.record!).digest("hex");
    check(receipt?.match === `${good}:0:1` && receipt.sum === sum && ask(`SELECT record_sum FROM public.live_attempts WHERE duel_id = '${good}'`) === sum, "receipt: for this match and this very record");
  }

  /* 9. Who plays and on what terms is fixed when the round opens. */
  {
    const id = await began(2, 3);
    const terms = async (round = 3, ranked = false) => {
      const both = [await ticket(id, users[0], round, ranked), await ticket(id, users[1], round, ranked)];
      return JSON.stringify(both.map((t) => (typeof t === "string" ? t : [t.seat, t.field, t.dark, t.t0, t.exp])));
    };
    const before = await terms();
    q(`INSERT INTO public.round_results (duel_id, player_slot, round_number, answer, score) VALUES ('${id}', 1, 1, '', 90), ('${id}', 2, 1, '', 10)`);
    check((await terms()) === before, "terms: what is stored later doesn't change them");
    q(`UPDATE public.duels SET format_state = '{"knockout":{"out":[]}}'::jsonb WHERE id = '${id}'`);
    check((await terms()) === before, "terms: nor what the room becomes");
    const [one] = [await ticket(id, users[0], 3)];
    check(typeof one !== "string" && one.exp - one.t0 === roundMs + 15_000 && one.field?.playBy === one.exp && one.field.joinBy === one.t0 + 15_000, "terms: with the round's own deadlines, the same however late the ticket is asked for");

    const altered: [string, Partial<FieldSettlement>][] = [
      ["the seats the other way round", { slots: [2, 1] }],
      ["a match that must have a winner", { setup: { ...plays[0]!.setup, mustWin: true } }],
      ["a decider", { setup: { ...plays[0]!.setup, decider: true } }],
      ["a ranked match", { ranked: true }],
    ];
    const friendly = await began();
    for (const [what, over] of altered) {
      const out = await post(said(friendly, plays[0]!, over));
      check(out.state === "held" && rows(friendly) === "none" && phase(friendly) === "1 puzzle in_progress", `terms: ${what} is not this round's match (${out.said})`);
    }
    check((await post(said(friendly))).said === "200 stored", "terms: and the round's own match still is");

    // A knockout room of three down to two: three rows, one match.
    const ko = await room(3);
    q(`UPDATE public.duels SET format_state = '{"knockout":{"out":[{"slot":1,"round":1}]}}'::jsonb WHERE id = '${ko}'`);
    await poll(ko, users[1]);
    const pairOf = [await ticket(ko, users[1]), await ticket(ko, users[2])];
    check(pairOf.every((t) => typeof t !== "string" && same(t.field?.slots, [2, 3])), `players: a knockout room down to two plays its match (${JSON.stringify(pairOf.map((t) => (typeof t === "string" ? t : t.field?.slots)))})`);
    check((await ticket(ko, users[0])) === "You are not in this match.", "players: and whoever is out has no seat in it");
    const three = await room(3);
    await poll(three);
    await poll(three);
    check(phase(three) === "1 reveal in_progress" && state(three) === "void", `players: a round three can't play live ends at once, without a result (${phase(three)})`);
  }

  /* 2, 3 and 9 in a race. */
  {
    const puzzle = generateSprintLive(4101) as unknown as PuzzleData;
    const live = dealtCrowd(puzzle, sprintLiveGame as unknown as AnyCrowdGame);
    const ran = await playCrowd<RaceState>({ game: sprintLiveGame, seed: 0, setup: { level: "normal", deal: sprintDeal(puzzle as never) }, bots: sprintField(3, 5), links: [{ ms: 20 }, { ms: 30 }, { ms: 40 }], arrive: [0, 40, 80] } as never);
    const race = (id: string) => crowdSettleBody({ ...ran.row, room: id, gi: 0, round: 1 }, Date.now());
    const [all, gone] = [await began(3, 1, [live, live, live]), await began(3, 1, [live, live, live])];
    await post(race(all), handleCrowdSettle);
    q(`DELETE FROM public.duel_players WHERE duel_id = '${gone}' AND player_slot = 3`);
    const out = await post(race(gone), handleCrowdSettle);
    const scores = (id: string) => q(`SELECT string_agg(player_slot || ':' || score, ' ' ORDER BY player_slot) FROM public.round_results WHERE duel_id = '${id}' AND player_slot < 3`);
    check(out.said === "200 stored" && scores(gone) === scores(all) && !rows(gone).includes("3:"), `a race: a runner gone from the room since doesn't change what the others get (${scores(gone)}; ${scores(all)})`);
    check(ask(`SELECT record FROM public.live_attempts WHERE duel_id = '${all}'`) === ran.row.done!.record, "a race: its whole record is kept, every move in it");
    const outsider = await began(2, 1, [live, live, live]);
    const o = await post(race(outsider), handleCrowdSettle);
    check(o.state === "held" && rows(outsider) === "none" && kept(outsider) === "1", `a race: with a runner the round wasn't opened for it is kept, and nobody dropped in silence (${o.said})`);
  }

  /* Who may see any of it. */
  for (const role of ["anon", "authenticated"])
    check(["live_attempts", "live_quarantine"].every((t) => ask(`SELECT has_table_privilege('${role}', 'public.${t}', 'SELECT, INSERT, UPDATE, DELETE')`) === "f") && ["open_live_attempt(jsonb, integer)", "settle_live_attempt(jsonb)", "hold_live_evidence(uuid, integer, integer, text, jsonb, boolean)"].every((f) => ask(`SELECT has_function_privilege('${role}', 'public.${f}', 'EXECUTE')`) === "f"), `access: ${role} can neither read nor call any of it`);
}
