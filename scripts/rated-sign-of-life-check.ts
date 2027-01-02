/**
 * rated-sign-of-life-check (Joe, 27 Dec 2026; docs/audit-dec26/rated-departures-options.md): in a rated match, any call the
 * server accepts from a phone is its player being there. The real server functions, through their real sign-in, on a local
 * PostgreSQL 16 with every migration applied (scripts/fixtures/reliabilityHarness.ts). No browser. Time passes by dating
 * what the server last heard back.
 *
 * What it proves:
 * - a player whose answers and other calls get through while their heartbeat has stalled is never forfeited, over a whole
 *   match; and each kind of call is enough by itself;
 * - a player who is truly gone still is: on the same timeline, silent, they lose; nor does a call the server refused, or a
 *   stranger's, keep them in; set-up still aborts;
 * - nothing else about leaving moved: one who pressed Leave stays gone, and if both had gone the first one back, with an
 *   answer as with a heartbeat, doesn't win by being first;
 * - a sign of life that can't be stored never costs the player the answer it came with, and an ordinary room stores none;
 * - the player whose connection went is told so, the one who pressed Leave that they left, and their opponent neither;
 * - every server function that takes a room or a match either counts or is listed here with why it doesn't.
 *
 *   bun scripts/rated-sign-of-life-check.ts
 */
import { readFileSync } from "node:fs";

import { clearFaults, fault } from "./fixtures/dbFaults";
import { runReliability, uid } from "./fixtures/reliabilityHarness";
import { accountToken, callServerFn } from "./server-fn-harness";

await runReliability("rated-sign-of-life-check", "a player whose calls get through is there, and one who is gone is gone.", async ({ check, section, q }) => {
  const rated = await import("../src/lib/rated/rated.server");
  const { setRatingsBackend } = await import("../src/lib/rated/ratingsAdapter.server");
  const { droppedOut } = await import("../src/lib/rated/matchmaking");
  const { adminDb } = await import("../src/lib/data/db.server");
  const duel = await import("../src/lib/duel/duel.functions");
  const chat = await import("../src/lib/duel/chat.functions");
  const { commitPlayFn } = await import("../src/lib/duel/fairPlay.functions");
  const phone = await import("../src/lib/rated/rated.functions");
  const client = await adminDb();

  const PLAYERS = Array.from({ length: 110 }, (_, i) => uid(i + 1));
  q(`INSERT INTO auth.users (id) VALUES ${PLAYERS.map((u) => `('${u}')`).join(", ")}`);
  q(`SET session_replication_role = replica; INSERT INTO public.profiles (user_id, username, username_key, colour, date_of_birth, player_number) VALUES
    ${PLAYERS.map((u, i) => `('${u}', 'Sign${i}', 'sign${i}', ${i % 32}, DATE '1990-01-01', ${i + 40})`).join(", ")}`);
  q(`INSERT INTO shop.testers (user_id, note) SELECT u, 'rated-sign-of-life-check' FROM unnest(ARRAY[${PLAYERS.map((u) => `'${u}'`).join(",")}]::uuid[]) AS u ON CONFLICT DO NOTHING`);
  setRatingsBackend({ matchRating: async () => ({ rating: 1500, placement: false }), recordRatedMatch: async () => ({ ok: false, reason: "check" }) as never, startingRating: 1500, beginnerMax: 1500 });

  let next = 0;
  interface Match {
    id: string;
    room: string;
    a: string;
    b: string;
  }
  /** A live best of 3 between two fresh players, begun three minutes ago, in `phase` of `round`; both heard from just now. */
  async function match(phase = "puzzle", round = 1): Promise<Match> {
    const pair = [PLAYERS[next++]!, PLAYERS[next++]!];
    const t = Date.now();
    for (const u of pair) {
      const joined = await rated.joinQueue(client, u, { format: "bo3", choice: "mixed" }, t);
      if (!joined.ok) throw new Error(`join: ${joined.message}`);
    }
    const found = await rated.pollQueue(client, pair[0]!, t + 100);
    if (found.state !== "found") throw new Error("no match");
    const m = { id: found.match.matchId, room: found.match.roomId! };
    const [a, b] = q(`SELECT string_agg(user_id::text, ',' ORDER BY slot) FROM public.mm_match_players WHERE match_id = '${m.id}'`).split(",") as [string, string];
    const intro = phase === "starting" ? "now() + interval '1 second'" : "now() - interval '3 minutes'";
    q(`UPDATE public.mm_matches SET created_at = now() - interval '4 minutes', intro_at = ${intro} WHERE id = '${m.id}'`);
    q(`UPDATE public.duels SET phase = '${phase}', current_round = ${round}, phase_started_at = now() - interval '3 seconds', round_started_at = now() - interval '3 seconds' WHERE id = '${m.room}'`);
    q(`UPDATE public.duel_players SET joined_at = now() - interval '4 minutes', last_seen_at = now() WHERE duel_id = '${m.room}'`);
    return { ...m, a, b };
  }
  const as = (u: string, fn: unknown, data: Record<string, unknown>) => callServerFn(fn as never, data as never, accountToken(u)) as Promise<unknown>;
  const beat = (m: Match, u: string) => as(u, duel.heartbeatFn, { roomId: m.room });
  /** `s` seconds pass: what the server last heard from each (or from `who` alone) is that much older. */
  const pass = (m: Match, s: number, who = [m.a, m.b]) => {
    const whose = `duel_id = '${m.room}' AND user_id IN (${who.map((u) => `'${u}'`).join()})`;
    q(`UPDATE public.duel_players SET last_seen_at = last_seen_at - interval '${s} seconds' WHERE ${whose};
       UPDATE public.duel_presence SET last_seen_at = last_seen_at - interval '${s} seconds' WHERE ${whose}`);
  };
  const ended = (m: Match) => q(`SELECT coalesce(ended, 'no') FROM public.mm_matches WHERE id = '${m.id}'`);
  const leavers = (m: Match) => q(`SELECT coalesce(string_agg(l ->> 'userId', ','), '-') FROM public.mm_matches, jsonb_array_elements(leavers) l WHERE id = '${m.id}'`);
  const phaseTo = (m: Match, phase: string, round: number) =>
    q(`UPDATE public.duels SET phase = '${phase}', current_round = ${round}, phase_started_at = now() - interval '3 seconds', round_started_at = now() - interval '3 seconds' WHERE id = '${m.room}'`);
  const answer = (m: Match, round: number) => ({ roomId: m.room, roundNumber: round, answer: "x", msRemaining: 1000 });

  /* ------------------------------------------------------------ the two players Joe asked about */

  // The same match twice: 14 seconds between one thing and the next, b's heartbeat arriving throughout, a's never.
  const STEPS: { phase: string; round: number; send: (m: Match) => Promise<unknown> }[] = [1, 2].flatMap((round) => [
    { phase: "intro", round, send: (m: Match) => as(m.a, duel.readyUpFn, { roomId: m.room, roundNumber: round }) },
    { phase: "puzzle", round, send: (m: Match) => as(m.a, duel.checkMovesFn, { roomId: m.room, roundNumber: round, moves: "" }) },
    { phase: "puzzle", round, send: (m: Match) => as(m.a, duel.submitAnswerFn, answer(m, round)) },
    { phase: "result", round, send: (m: Match) => as(m.a, duel.continueFn, { roomId: m.room, roundNumber: round, phase: "result" }) },
  ]);
  async function play(silentFrom: number) {
    const m = await match("intro");
    let endedAt = -1;
    for (const [i, step] of STEPS.entries()) {
      phaseTo(m, step.phase, step.round);
      pass(m, 14);
      if (i < silentFrom) await step.send(m);
      await beat(m, m.b);
      if (ended(m) !== "no") {
        endedAt = i;
        break;
      }
    }
    return { m, endedAt };
  }
  await section("answers arrive, the heartbeat stalled", async () => {
    const { m, endedAt } = await play(STEPS.length);
    check(endedAt === -1 && ended(m) === "no", `two games on answers alone, ${STEPS.length * 14} s without a heartbeat: never forfeited (ended at step ${endedAt}, ${ended(m)})`);
    check(q(`SELECT count(*) FROM public.round_results WHERE duel_id = '${m.room}' AND player_slot = 1`) === "2", "and both answers are stored");
  });
  await section("truly gone", async () => {
    const never = await play(0);
    check(never.endedAt === 1 && ended(never.m) === "forfeit" && leavers(never.m) === never.m.a, `the same match, silent: forfeited past the 20 s, by the one who went (step ${never.endedAt}, ${ended(never.m)})`);
    const later = await play(4);
    check(later.endedAt === 5 && ended(later.m) === "forfeit" && leavers(later.m) === later.m.a, `gone after the first game: forfeited 20 s after the last call that got through (step ${later.endedAt}, ${ended(later.m)})`);
  });

  /* ------------------------------------------------------------ each kind of call */

  const CALLS: [string, string, (m: Match) => Promise<unknown>][] = [
    ["an answer", "puzzle", (m) => as(m.a, duel.submitAnswerFn, answer(m, 1))],
    ["a late answer in the reveal", "reveal", (m) => as(m.a, duel.submitAnswerFn, answer(m, 1))],
    ["the answer so far", "puzzle", (m) => as(m.a, commitPlayFn, { roomId: m.room, roundNumber: 1, seq: 1, answer: "x" })],
    ["a checked word", "puzzle", (m) => as(m.a, duel.checkWordFn, { roomId: m.room, roundNumber: 1, word: "cat", found: [] })],
    ["checked moves", "puzzle", (m) => as(m.a, duel.checkMovesFn, { roomId: m.room, roundNumber: 1, moves: "" })],
    ["READY", "intro", (m) => as(m.a, duel.readyUpFn, { roomId: m.room, roundNumber: 1 })],
    ["Continue", "result", (m) => as(m.a, duel.continueFn, { roomId: m.room, roundNumber: 1, phase: "result" })],
    ["moving the room on", "puzzle", (m) => as(m.a, duel.advancePhaseFn, { roomId: m.room })],
    ["asking for the answer", "result", (m) => as(m.a, duel.revealAnswerFn, { roomId: m.room, roundNumber: 1 })],
    ["the opponent's score", "puzzle", (m) => as(m.a, phone.ratedOpponentScoreFn, { matchId: m.id })],
    ["their own live score", "puzzle", (m) => as(m.a, phone.ratedProgressFn, { matchId: m.id, round: 1, score: 40 })],
    ["the match", "puzzle", (m) => as(m.a, phone.ratedMatchFn, { matchId: m.id })],
    ["the room's match", "puzzle", (m) => as(m.a, phone.ratedRoomFn, { roomId: m.room })],
    ["a reaction", "result", (m) => as(m.a, chat.sendReactionFn, { roomId: m.room, emoji: "🔥" })],
    ["the chat's kind", "result", (m) => as(m.a, chat.roomChatModeFn, { roomId: m.room })],
  ];
  /** a makes `call` 15 s after they were last heard, then 15 s pass: 30 s without a heartbeat of theirs. How the match stands. */
  async function after(phase: string, call: (m: Match) => Promise<unknown>) {
    const m = await match(phase);
    pass(m, 15);
    const said = await call(m).catch((e: unknown) => ({ threw: String(e) }));
    await beat(m, m.b);
    pass(m, 15);
    await beat(m, m.b);
    return { m, said };
  }
  for (const [name, phase, call] of CALLS)
    await section(name, async () => {
      const { m, said } = await after(phase, call);
      check(ended(m) === "no", `${name}: enough by itself (${ended(m)}, answered ${JSON.stringify(said)?.slice(0, 120)})`);
    });

  /* ------------------------------------------------------------ what doesn't count */

  const outsider = PLAYERS[PLAYERS.length - 1]!;
  const REFUSED: [string, string, (m: Match) => Promise<unknown>][] = [
    ["nothing at all", "puzzle", async () => null],
    ["an answer to a round that is over", "puzzle", (m) => as(m.a, duel.submitAnswerFn, answer(m, 3))],
    ["an answer from someone else", "puzzle", (m) => as(outsider, duel.submitAnswerFn, answer(m, 1))],
    ["a stranger asking for the match", "puzzle", (m) => as(outsider, phone.ratedMatchFn, { matchId: m.id })],
    ["a call that isn't signed in", "puzzle", (m) => callServerFn(duel.submitAnswerFn as never, answer(m, 1) as never) as Promise<unknown>],
    ["the opponent's own calls", "puzzle", (m) => as(m.b, duel.submitAnswerFn, answer(m, 1))],
  ];
  for (const [name, phase, call] of REFUSED)
    await section(name, async () => {
      const { m } = await after(phase, call);
      check(ended(m) === "forfeit" && leavers(m) === m.a, `${name}: keeps nobody in (${ended(m)})`);
    });
  await section("gone before it began", async () => {
    const m = await match("starting");
    pass(m, 30, [m.a]);
    await beat(m, m.b);
    check(ended(m) === "abort" && leavers(m) === m.a, `gone in set-up: still cancelled (${ended(m)})`);
    const settle = (u: string) => as(u, phone.ratedSettleFn, { matchId: m.id }) as Promise<{ state: string; youDropped?: true }>;
    const [mine, theirs] = [await settle(m.a), await settle(m.b)];
    check(mine.state === "aborted" && mine.youDropped === true, `the one whose connection went is told so (${JSON.stringify(mine)})`);
    check(theirs.state === "aborted" && !("youDropped" in theirs), "and the one who stayed isn't told which it was");
    const left = await match("starting");
    await as(left.a, duel.leaveRoomFn, { roomId: left.room });
    const said = (await as(left.a, phone.ratedSettleFn, { matchId: left.id })) as { state: string };
    check(ended(left) === "abort" && said.state === "aborted" && !("youDropped" in said), `one who pressed Leave in set-up is still told they left (${JSON.stringify(said)})`);
    // The screen's words from that answer, through the phone's own binding.
    const src = readFileSync("src/lib/rated/w3Binding.ts", "utf8");
    check(/aborted\.youLeft && settled\.youDropped \? \{ \.\.\.aborted, youLeft: "dropped" \} : aborted/.test(src), "and the notice is given it");
  });

  /* ------------------------------------------------------------ the rest of the rule is as it was */

  await section("both gone, one back with an answer", async () => {
    const m = await match();
    pass(m, 40);
    await as(m.a, duel.submitAnswerFn, answer(m, 1));
    await beat(m, m.a);
    check(ended(m) === "abort" && leavers(m) === "-", `no result: coming back first with an answer doesn't win it (${ended(m)}, ${leavers(m)})`);
  });
  await section("pressed Leave", async () => {
    const m = await match();
    await as(m.a, duel.leaveRoomFn, { roomId: m.room });
    q(`UPDATE public.mm_match_players SET left_at = left_at - interval '30 seconds' WHERE match_id = '${m.id}' AND user_id = '${m.a}'`);
    await as(m.a, phone.ratedMatchFn, { matchId: m.id });
    await as(m.a, phone.ratedOpponentScoreFn, { matchId: m.id });
    await beat(m, m.b);
    check(ended(m) === "forfeit" && leavers(m) === m.a, `Leave is for good, whatever their phone still asks (${ended(m)})`);
    const s = await rated.settleMatch(client, m.id, Date.now());
    const [mine, theirs] = [await rated.publicSettleOutcome(client, s, m.a), await rated.publicSettleOutcome(client, s, m.b)];
    check(mine.state === "settled" && mine.result.ending?.youDropped === false && theirs.state === "settled" && theirs.result.ending?.youDropped === false, "and they are told that they left");
  });
  await section("the words", async () => {
    const m = await match();
    pass(m, 30, [m.a]);
    await beat(m, m.b);
    const s = await rated.settleMatch(client, m.id, Date.now());
    const [mine, theirs] = [await rated.publicSettleOutcome(client, s, m.a), await rated.publicSettleOutcome(client, s, m.b)];
    check(mine.state === "settled" && mine.result.ending?.youDropped === true, "a dropped player is told their connection was gone");
    check(theirs.state === "settled" && theirs.result.ending?.youDropped === false && !/drop/i.test(q(`SELECT result::text FROM public.mm_matches WHERE id = '${m.id}'`)), "their opponent isn't told which it was, and nothing new is stored in the result");
    const four = [
      { user_id: "went", left_at: null, gone_at: "2026-12-27T10:00:00.000Z" },
      { user_id: "left", left_at: "2026-12-27T10:01:00.000Z", gone_at: "2026-12-27T10:01:00.000Z" },
      { user_id: "went, then left", left_at: "2026-12-27T10:05:00.000Z", gone_at: "2026-12-27T10:02:00.000Z" },
    ];
    check(four.filter((p) => droppedOut({ ended_at: null }, p)).map((p) => p.user_id).join() === "went,went, then left", "4 and 8 players: only a Leave pressed before they were gone is one");
  });

  /* ------------------------------------------------------------ and it costs nothing */

  await section("a sign of life that can't be stored", async () => {
    const m = await match();
    pass(m, 5);
    const f = fault({ on: "duel_presence", method: "POST" });
    const said = (await as(m.a, duel.submitAnswerFn, answer(m, 1))) as { ok?: boolean };
    clearFaults();
    check(f.hits > 0 && said.ok === true && q(`SELECT count(*) FROM public.round_results WHERE duel_id = '${m.room}'`) === "1", `the answer it came with is still taken (${JSON.stringify(said)})`);
  });
  await section("an ordinary room", async () => {
    const m = await match();
    q(`DELETE FROM public.duel_presence WHERE duel_id = '${m.room}'; DELETE FROM public.mm_match_players WHERE match_id = '${m.id}'; DELETE FROM public.mm_matches WHERE id = '${m.id}'`);
    pass(m, 5);
    const said = (await as(m.a, duel.submitAnswerFn, answer(m, 1))) as { ok?: boolean };
    check(said.ok === true && q(`SELECT count(*) FROM public.duel_presence WHERE duel_id = '${m.room}'`) === "0", "an answer in an ordinary room stores no sign of life");
  });

  /* ------------------------------------------------------------ nothing left out */

  const NEVER: Record<string, string> = {
    heartbeatFn: "the heartbeat itself",
    leaveRoomFn: "it is them leaving",
    createRoomFn: "before a match: its room is made by the server",
    roomPreviewFn: "before joining",
    joinRoomFn: "before a match: its players are seated by the server",
    startRoomFn: "the lobby",
    setRoomModesFn: "the lobby",
    setRoomSettingsFn: "the lobby",
    setPlayerLookFn: "the lobby",
    removePlayerFn: "the lobby",
    lockRoomFn: "the lobby",
    checkHostPresenceFn: "the lobby",
    disbandRoomFn: "refused in a rated room",
    finishNowFn: "refused in a rated room",
    castVetoFn: "a room format rated play never deals",
    pickUnderdogFn: "a room format rated play never deals",
    castDraftFn: "a room format rated play never deals",
    underdogOptionsFn: "a room format rated play never deals",
    offerSeriesFn: "after the game",
    answerSeriesFn: "after the game",
    nextSeriesGameFn: "after the game",
    rematchFn: "after the game",
    allowReactionFn: "counted in approveReaction",
    sendReactionFn: "counted in approveReaction",
    setPlayerMutedFn: "host only: a rated room's players have no such control",
    ratedGhostFn: "a recorded opponent only: nobody can leave them",
    ratedRematchFn: "after the match",
    tvShowTicketFn: "a TV's, by its code",
    lobbyReadyFn: "the lobby",
    crowdRecordFn: "a whole room's live game, which rated play never deals",
  };
  const FILES = ["duel/duel", "duel/chat", "duel/fairPlay", "rated/rated", "live/field/live", "live/crowd/crowd", "live/show/show"];
  const missing: string[] = [];
  const known = new Set<string>();
  for (const file of FILES) {
    const parts = readFileSync(`src/lib/${file}.functions.ts`, "utf8").split(/^export const (?=\w+ = createServerFn)/m).slice(1);
    for (const body of parts) {
      const name = /^\w+/.exec(body)![0];
      known.add(name);
      const counts = /(?:await|return) (?:\(await import\("@\/lib\/rated\/rated\.server"\)\)\.)?(?:signOfLife|noteSignOfLife|answered)\(/.test(body);
      if (!counts && !NEVER[name] && /roomId|matchId/.test(body)) missing.push(name);
    }
  }
  check(missing.length === 0, `every call with a room or a match counts, or says why not (${missing.join(", ")})`);
  check(Object.keys(NEVER).every((n) => known.has(n)), `and nothing is listed that no longer exists (${Object.keys(NEVER).filter((n) => !known.has(n)).join(", ")})`);
  const header = readFileSync("src/components/rated/RatedFrameScore.tsx", "utf8");
  check(/if \(hidden\) return;\s+let on = true;\s+const tick = async/.test(header), "a hidden app stops asking for the score, as it stops its heartbeat: its player still counts as gone");
});
