/**
 * final-hold-check (stage 3 PR 10, 4 Dec 2026): a room's final-round results are held on the server until the winner
 * reveal (supabase/migrations/20261204130100_final_round_results_held.sql, src/lib/replay/access.ts finalRoundHeld).
 * Through the real room functions, row level security and the server functions on a local PostgreSQL:
 *
 * - in the last round's puzzle, reveal and result phases another player's row can't be read through the API (a
 *   device's own client, the same policy Realtime's row changes follow), the reveal (revealAnswerFn: neither their
 *   detail nor the chart's markers) or a replay (roundReplayFn); your own row can, throughout;
 * - all of them open in the winner reveal, and once the room has finished (Finish now, disbanding);
 * - earlier rounds keep today's rule exactly (open from the results screen);
 * - rated play: in a room's last game the opponent's score is hidden for the whole game and its result screen and
 *   stored from the winner reveal on (ratedOpponentScoreFn); earlier games are unchanged; a best of 3 stopped at 2–0
 *   finishes, so its stored scores open;
 * - the TypeScript rule equals the SQL rule over every state.
 *
 * Needs the PostgreSQL 16 binaries (preinstalled on GitHub's ubuntu runners). No browser.
 *
 *   bun scripts/final-hold-check.ts
 */
import { readFileSync } from "node:fs";

import { lobby, phaseOf, roomCheck, uid, withRoomHarness } from "./room-checks-lib";

const t = roomCheck(
  "final-hold-check",
  "a room's final-round results are held until the winner reveal (the API, the reveal, replays and rated play), your own row is readable throughout, earlier rounds are unchanged.",
);
const { check, section } = t;
const ALI = uid(1);
const BO = uid(2);
const CY = uid(3);

/* The rule in TypeScript against the rule in SQL, over every state (no database needed). */
{
  const { finalRoundHeld, replayRoundClosed } = await import("../src/lib/replay/access");
  const { othersAnswersReadable } = await import("../src/lib/duel/answerWindow");
  // Changed with Joe's approval, 6 Dec 2026 (batch: the migration renamed to a free timestamp, 20261204130000 → 20261204130100).
  const sql = readFileSync("supabase/migrations/20261204130100_final_round_results_held.sql", "utf8");
  check(/AND \(_round < d\.round_count OR d\.phase = 'winner_reveal'\)/.test(sql), "the migration holds the last round until the winner reveal");
  check(/d\.phase IN \('result', 'standings', 'winner_reveal'\)/.test(sql), "earlier rounds keep today's phases");
  const phases = ["starting", "round_title", "intro", "puzzle", "reveal", "result", "standings", "winner_reveal"] as const;
  const sqlOpen = (s: string, cur: number, ph: string, count: number, r: number) =>
    r >= 1 && (s === "finished" || (s === "in_progress" && (cur > r || (cur === r && ["result", "standings", "winner_reveal"].includes(ph))) && (r < count || ph === "winner_reveal")));
  let differs = 0;
  let states = 0;
  for (const status of ["waiting", "in_progress", "finished"] as const)
    for (const phase of phases)
      for (const count of [1, 2, 3, 6, 12])
        for (let cur = 1; cur <= count; cur++)
          for (let r = 0; r <= count + 1; r++) {
            states++;
            const room = { status, current_round: cur, phase, round_count: count } as never;
            if (replayRoundClosed(room, r) !== sqlOpen(status, cur, phase, count, r)) differs++;
            if (othersAnswersReadable(room, r) !== replayRoundClosed(room, r)) differs++;
          }
  check(differs === 0, `the TypeScript rule equals the SQL rule over ${states} states (${differs} differ)`);
  check(finalRoundHeld({ status: "in_progress", phase: "result", round_count: 6 }, 6) && !finalRoundHeld({ status: "in_progress", phase: "winner_reveal", round_count: 6 }, 6), "held in the last round's results, open in the winner reveal");
  check(!finalRoundHeld({ status: "finished", phase: "result", round_count: 6 }, 6) && !finalRoundHeld({ status: "in_progress", phase: "result", round_count: 6 }, 5), "never held once finished, nor before the last round");
}

/* The screens: "Scores are in" takes who finished from `submitted_round` (their rows are held), the panel waits too. */
{
  const React = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { ScoresAreIn } = await import("../src/components/duel/ScoresAreIn");
  const row = (slot: number, name: string, roundCorrect: boolean | null, roundScore: number) =>
    ({ slot, name, total: 500, position: slot, roundScore, roundCorrect, status: "active", summary: "" }) as never;
  // As the server now answers in the last round's results: my own row, the others' held (no result, so roundCorrect null).
  const rows = [row(1, "Me", true, 128), row(2, "Ali", null, 0), row(3, "Sam", null, 0)];
  const html = renderToStaticMarkup(React.createElement(ScoresAreIn, { roundTitle: "Round 6", rows, mySlot: 1, finished: new Set([1, 2]) }));
  const ticks = [...html.matchAll(/data-finished-tick[^>]*>([\s\S]*?)<\/span>/g)].map((m) => m[1]!.replace(/<[^>]+>/g, "").trim());
  check(ticks.length === 2 && /Finished/.test(ticks[0]!) && ticks[1] === "No answer", `a held rival who finished reads Finished, one who didn't No answer (${JSON.stringify(ticks)})`);
  const route = readFileSync("src/routes/duel.$code.tsx", "utf8");
  check(/const finishedSlots = new Set\(players\.filter\(\(p\) => p\.submitted_round === round\)/.test(route) && /<ScoresAreIn [^>]*finished=\{finishedSlots\}/.test(route), "the room passes who finished (submitted_round) to Scores are in");
  check(/const finalHeld = duel\.status === "in_progress" && phase === "result" && round >= \(duel\.round_count \?\? TOTAL_ROUNDS\)/.test(route) && /finalHeld\s*\? standings\(shownPlayers, shownResults, round - 1/.test(route), "the computer's room panel keeps the standings after the round before until the winner reveal");
}

await withRoomHarness(t, "final-hold-check", [ALI, BO, CY], async (h) => {
  const { q, call, token, duel } = h;
  const { roundReplayFn } = await import("../src/lib/replay/replay.functions");
  /** The round's rows a device reads through the API (RLS applies), as slot lists. */
  const readable = async (user: string, roomId: string, round: number) => {
    const { data, error } = await h.device(user).from("round_results").select("player_slot, score").eq("duel_id", roomId).eq("round_number", round).order("player_slot");
    if (error) throw new Error(error.message);
    return (data ?? []).map((r) => (r as { player_slot: number }).player_slot).join(",");
  };
  const at = (roomId: string, round: number, phase: string, status = "in_progress") =>
    q(`UPDATE public.duels SET status = '${status}', current_round = ${round}, phase = '${phase}', phase_started_at = now() WHERE id = '${roomId}'`);
  const rows = (roomId: string, round: number) =>
    q(`INSERT INTO public.round_results (duel_id, player_slot, round_number, score, ms_remaining, is_correct, answer, extra) VALUES
       ('${roomId}', 1, ${round}, ${40 + round}, 1000, true, '12345|${40 + round}|1:7:100:0:0:0|3600|', '{"reveal":{"axis":{"value":7,"max":20,"label":"gates"},"lines":[],"tiles":[],"outcome":"time"}}'),
       ('${roomId}', 2, ${round}, ${70 + round}, 1000, true, '12345|${70 + round}|1:7:100:0:0:0|3600|', '{"reveal":{"axis":{"value":9,"max":20,"label":"gates"},"lines":[],"tiles":[],"outcome":"time"}}'),
       ('${roomId}', 3, ${round}, ${90 + round}, 1000, true, '12345|${90 + round}|1:7:100:0:0:0|3600|', '{"reveal":{"axis":{"value":12,"max":20,"label":"gates"},"lines":[],"tiles":[],"outcome":"time"}}')`);
  const revealSlots = async (user: string, roomId: string, round: number) => {
    const res = (await call(duel.revealAnswerFn, { roomId, roundNumber: round }, token(user))) as { ok?: boolean; data?: { players?: { playerSlot: number }[]; progress?: { playerSlot: number; score?: number }[] } } | null;
    const data = res?.data;
    return { players: (data?.players ?? []).map((p) => p.playerSlot).join(","), progress: JSON.stringify(data?.progress ?? []) };
  };
  const replayOpen = async (user: string, roomId: string, round: number) => {
    const res = (await call(roundReplayFn, { roomId, roundNumber: round }, token(user))) as { ok?: boolean; message?: string } | null;
    return res?.ok === true || (res?.ok === false && res.message !== "That round has not closed yet.");
  };

  let roomId = "";
  await section("a three-round room", async () => {
    const room = await lobby(h, ALI, [BO, CY], 3);
    roomId = room.roomId;
    const go = (await call(duel.startRoomFn, { roomId }, token(ALI))) as { ok?: boolean };
    check(go.ok === true && Number(q(`SELECT round_count FROM public.duels WHERE id = '${roomId}'`)) === 3, `the room starts with three rounds (${phaseOf(h, roomId)})`);
    // Each round reaches its intro, so every round's puzzle is released as in play.
    for (const r of [1, 2, 3]) at(roomId, r, "intro");
    rows(roomId, 1);
    rows(roomId, 2);
    rows(roomId, 3);
  });

  await section("earlier rounds keep today's rule", async () => {
    at(roomId, 2, "reveal");
    check((await readable(BO, roomId, 2)) === "2", "round 2's reveal: only my own row");
    for (const phase of ["result", "standings"]) {
      at(roomId, 2, phase);
      check((await readable(BO, roomId, 2)) === "1,2,3", `round 2's ${phase}: every row, as today`);
      const rev = await revealSlots(BO, roomId, 2);
      check(rev.players === "1,2,3", `round 2's ${phase}: the reveal shows everyone (${rev.players})`);
      check(await replayOpen(BO, roomId, 2), `round 2's ${phase}: its replay opens`);
    }
    at(roomId, 3, "puzzle");
    check((await readable(BO, roomId, 2)) === "1,2,3", "round 2 stays open while the last round plays");
  });

  await section("the last round is held", async () => {
    for (const phase of ["puzzle", "reveal", "result"]) {
      at(roomId, 3, phase);
      check((await readable(BO, roomId, 3)) === "2", `the last round's ${phase}: only my own row through the API (and Realtime, the same policy)`);
      check((await readable(CY, roomId, 3)) === "3", `the last round's ${phase}: each player only their own`);
      if (phase !== "puzzle") {
        const rev = await revealSlots(BO, roomId, 3);
        check(rev.players === "2", `the last round's ${phase}: the reveal shows my own detail only (${rev.players})`);
        check(!/"score":(41|43|93)/.test(rev.progress) && !/playerSlot":(1|3)/.test(rev.progress), `the last round's ${phase}: no rival on the chart (${rev.progress})`);
      }
      check(!(await replayOpen(BO, roomId, 3)), `the last round's ${phase}: no replay`);
    }
    const scoreRow = await h.device(BO).from("round_results").select("score").eq("duel_id", roomId).eq("round_number", 3).eq("player_slot", 2).maybeSingle();
    check((scoreRow.data as { score?: number } | null)?.score === 73, "my own last-round score is readable");
    check(Number(q(`SELECT submitted_round FROM public.duel_players WHERE duel_id = '${roomId}' AND player_slot = 3`)) >= 0, "who has finished stays a column with no score");
  });

  await section("the winner reveal opens it", async () => {
    at(roomId, 3, "winner_reveal");
    check((await readable(BO, roomId, 3)) === "1,2,3", "the winner reveal: every row");
    const rev = await revealSlots(BO, roomId, 3);
    check(rev.players === "1,2,3", `the winner reveal: the reveal shows everyone (${rev.players})`);
    check(await replayOpen(BO, roomId, 3), "the winner reveal: the replay opens");
    at(roomId, 3, "result", "finished");
    check((await readable(BO, roomId, 3)) === "1,2,3", "a finished room (Finish now, a match stopped early): every row");
  });

  await section("disbanded in the last round", async () => {
    const room = await lobby(h, ALI, [BO, CY], 3);
    await call(duel.startRoomFn, { roomId: room.roomId }, token(ALI));
    for (const r of [1, 2, 3]) at(room.roomId, r, "intro");
    rows(room.roomId, 3);
    at(room.roomId, 3, "result");
    check((await readable(BO, room.roomId, 3)) === "2", "held before the disband");
    q(`UPDATE public.duels SET disbanded_at = now(), status = 'finished' WHERE id = '${room.roomId}'`);
    check((await readable(BO, room.roomId, 3)) === "1,2,3", "a disbanded room has finished: every row, as any finished room");
  });

  await section("Play again starts afresh", async () => {
    at(roomId, 3, "result", "finished");
    const again = (await call(duel.rematchFn, { roomId }, token(ALI))) as { ok?: boolean };
    check(again.ok !== false && phaseOf(h, roomId).startsWith("waiting"), `the host plays again (${phaseOf(h, roomId)})`);
    check(Number(q(`SELECT count(*) FROM public.round_results WHERE duel_id = '${roomId}'`)) === 0, "the last game's results are gone");
  });

  await section("rated play: the last game", async () => {
    const rated = await import("../src/lib/rated/rated.server");
    const fns = await import("../src/lib/rated/rated.functions");
    const { adminDb } = await import("../src/lib/data/db.server");
    const client = await adminDb();
    q(`SET session_replication_role = replica; INSERT INTO public.profiles (user_id, username, username_key, colour, date_of_birth, player_number) VALUES
      ('${ALI}', 'Ali_hold', 'ali_hold', 1, DATE '1990-01-01', 301), ('${BO}', 'Bo_hold', 'bo_hold', 2, DATE '1990-01-01', 302) ON CONFLICT DO NOTHING`);
    q(`INSERT INTO shop.testers (user_id, note) VALUES ('${ALI}', 'final-hold-check'), ('${BO}', 'final-hold-check') ON CONFLICT DO NOTHING`);
    const t0 = Date.now() - 300_000;
    const matchId = crypto.randomUUID();
    await rated.createLiveMatch(
      client,
      {
        matchId, format: "bo3", choice: "mixed", rematchOf: null,
        players: [ALI, BO].map((u) => ({ userId: u, format: "bo3" as const, choice: "mixed" as const, rating: 1000, joinedAtMs: t0, placement: true })),
      },
      t0,
    );
    const room = q(`SELECT duel_id FROM public.mm_matches WHERE id = '${matchId}'`);
    check(room.length > 0 && Number(q(`SELECT round_count FROM public.duels WHERE id = '${room}'`)) === 3, "a best of 3 is a three-round room");
    for (const r of [1, 2, 3]) at(room, r, "intro");
    q(`UPDATE public.duel_players SET last_seen_at = now() WHERE duel_id = '${room}'`);
    const slotOf = (u: string) => Number(q(`SELECT player_slot FROM public.duel_players WHERE duel_id = '${room}' AND user_id = '${u}'`));
    const insert = (round: number, slot: number, score: number) =>
      q(`INSERT INTO public.round_results (duel_id, player_slot, round_number, score, ms_remaining, is_correct, answer) VALUES ('${room}', ${slot}, ${round}, ${score}, 1000, true, 'x')`);
    insert(2, slotOf(ALI), 88);
    insert(3, slotOf(ALI), 99);
    const seen = async () => (await call(fns.ratedOpponentScoreFn, { matchId }, token(BO))) as { score: number | null; hidden: boolean } | null;
    at(room, 2, "reveal");
    const game2 = await seen();
    check(game2?.score === 88 && game2.hidden === false, `game 2's result: the opponent's stored score, as today (${JSON.stringify(game2)})`);
    at(room, 3, "puzzle");
    q(`UPDATE public.duels SET phase_started_at = now() - interval '2 seconds' WHERE id = '${room}'`);
    await call(fns.ratedProgressFn, { matchId, round: 3, score: 40 }, token(ALI));
    const live = await seen();
    check(live?.hidden === true && live.score === null, `the last game: hidden from its start (${JSON.stringify(live)})`);
    for (const phase of ["reveal", "result"]) {
      at(room, 3, phase);
      const v = await seen();
      check(v?.hidden === true && v.score === null, `the last game's ${phase}: still hidden (${JSON.stringify(v)})`);
    }
    at(room, 3, "winner_reveal");
    const open = await seen();
    check(open?.score === 99 && open.hidden === false, `the winner reveal: the stored score (${JSON.stringify(open)})`);
  });
});

t.finish();
