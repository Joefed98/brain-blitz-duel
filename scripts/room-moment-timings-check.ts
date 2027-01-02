/**
 * The signed moments' lengths (src/lib/duel/momentTimings.ts, 24 Dec 2026): the one server timing change of the room and
 * match moments. Proves, by the pure rules and through the real server functions on a local PostgreSQL:
 *
 * - a room without the stamp (every room started before) moves on at exactly the lengths it always had, to the
 *   millisecond, in every phase, whatever its round, results or round count;
 * - a stamped room's phases have the signed lengths: Prepare 6 s (2.5 s played again by the same people), titles 3 s then
 *   1.2 s and 4 s for the final (3 s in a two-round match), "Round over" 1.1 s or 0.6 s before the reveal's own length, a
 *   lead change 2 s then 0.9 s before the standings' own length, the hidden scores 3.5 s;
 * - the start stamps the room, begins Prepare 1.6 s after the claim (0.6 s played again), and still refuses a room whose
 *   settings changed under the deal; a rated match's room is stamped as a match, with no lead change on points;
 * - the lead change is only a change of leader, worked out by one function the server, the phones and the TV share.
 *
 * Needs the PostgreSQL 16 binaries. No browser.
 *
 *   bun scripts/room-moment-timings-check.ts
 */
import { readFileSync } from "node:fs";

import { lobby, phaseOf, roomCheck, uid, withRoomHarness } from "./room-checks-lib";
import { roomRevealMs } from "../src/lib/duel/catalogue";
import * as T from "../src/lib/duel/momentTimings";
import { tvPhaseDueAtMs } from "../src/lib/tv/tv.server";

const t = roomCheck("room-moment-timings-check", "unstamped rooms keep every length to the millisecond; stamped rooms have the signed ones, on the server, the phones and the TV.");
const { check, section } = t;
const [ALI, BO, CY] = [uid(1), uid(2), uid(3)];
const eq = (a: unknown, b: unknown, label: string) => check(JSON.stringify(a) === JSON.stringify(b), `${label} (${JSON.stringify(a)}, want ${JSON.stringify(b)})`);

/* ------------------------------------------------------------------ the rules */
const room = (stamp: string | null, round: number, count = 6) =>
  ({ selected_categories: ["retro", "rounds:6", "groups:2", ...(stamp ? [stamp] : [])], current_round: round, round_count: count, puzzles_public: [], format_state: null, scoring_mode: "total" }) as never;
const puzzle = { type: "breaker" } as never;
{
  eq([null, "moments:1", "moments:1:again", "moments:1:match", "moments:2", "moments:1:x"].map((s) => T.momentsOf(s ? ["word", s] : ["word"])), [null, "room", "again", "match", null, null], "the stamp reads");
  eq(T.stampMoments(["retro", "moments:1:again", "groups:2"], "room"), ["retro", "groups:2", "moments:1"], "a new game's stamp replaces the last one's");
  let differ = 0;
  for (const count of [1, 2, 3, 6, 12])
    for (let r = 1; r <= count; r++) {
      const old = room(null, r, count);
      if (T.prepareMs(old) !== 6000 || T.titleMs(old) !== 3000 || T.handMs(old) !== 0 || T.revealPhaseMs(old, puzzle) !== roomRevealMs(puzzle) || T.standingsPhaseMs(T.leadChange(old, [], [])) !== 10_000) differ++;
    }
  eq(differ, 0, "no stamp: every length as before");
  eq([1, 2, 5, 6].map((r) => T.titleMs(room("moments:1", r))), [3000, 1200, 1200, 4000], "titles in six rounds");
  for (let count = 3; count <= 12; count++)
    eq(Array.from({ length: count }, (_, i) => T.titleMs(room("moments:1", i + 1, count))), [3000, ...Array(count - 2).fill(1200), 4000], `titles in ${count} rounds`);
  eq([1, 2, 5, 6].map((r) => T.handMs(room("moments:1", r))), [1100, 600, 600, 1100], "Round over");
  eq(["moments:1", "moments:1:again", "moments:1:match"].map((s) => T.prepareMs(room(s, 1))), [6000, 2500, 6000], "Prepare to Duel");
  eq([T.SEAL_MS, T.START_MS, T.START_AGAIN_MS], [3500, 1600, 600], "the hidden scores and the start");
  eq([T.prepareStartsAtMs(1000, 1200, false), T.prepareStartsAtMs(1000, 2300, false), T.prepareStartsAtMs(1000, 5000, false), T.prepareStartsAtMs(1000, 1100, true)], [2600, 2600, 5300, 1600], "Prepare begins 1.6 s after the claim, or 0.3 s after a slower deal");
  eq(T.prepareStartsAtMs(1000, 5000, true), 5083, "played again: 83 ms after a slower deal");
  eq([T.foundWaitMs(false), T.foundWaitMs(true)], [2500, 1800], "rated: Prepare begins 2.5 s after the match is made, 1.8 s for a rematch");
  const p = (joined: string, status = "active") => ({ joined_at: joined, status }) as never;
  const last = [{ date: "2026-12-24T12:00:00Z" }];
  eq([T.samePeopleAgain(last, [p("2026-12-24T11:00:00Z"), p("2026-12-24T11:30:00Z")]), T.samePeopleAgain(last, [p("2026-12-24T11:00:00Z"), p("2026-12-24T12:01:00Z")]), T.samePeopleAgain(last, [p("2026-12-24T11:00:00Z"), p("2026-12-24T12:01:00Z", "left")]), T.samePeopleAgain([], [p("2026-12-24T11:00:00Z")])], [true, false, false, false], "the same people again (someone who joined and left since still counts)");
}

/* The lead change, over made-up totals: rounds × players. */
{
  const players = (n: number) => Array.from({ length: n }, (_, i) => ({ player_slot: i + 1, display_name: `P${i + 1}`, status: "active", joined_at: "" })) as never;
  const rows = (scores: number[][]) => scores.flatMap((s, r) => s.map((score, i) => ({ player_slot: i + 1, round_number: r + 1, score, ms_remaining: 1000, is_correct: true, reaction_avg_ms: null, extra: null }))) as never;
  const at = (scores: number[][], stamp: string | null = "moments:1") => {
    const l = T.leadChange(room(stamp, scores.length), players(scores[0]!.length), rows(scores));
    return l ? [l.ms, l.from.map((r) => r.slot), l.to.map((r) => r.slot)] : null;
  };
  eq(at([[100, 90]]), null, "round 1: nobody can have lost the lead");
  eq(at([[100, 90], [100, 100]]), null, "the same leader: no lead change");
  eq(at([[100, 90], [100, 120]]), [2000, [1], [2]], "the first lead change: 2 s");
  eq(at([[100, 90], [100, 120], [150, 100]]), [900, [2], [1]], "the second: 0.9 s");
  eq(at([[100, 90], [100, 110]]), [2000, [1], [1, 2]], "a joint lead: light on both");
  eq(at([[100, 100], [100, 90]]), null, "shaking off a joint lead is no change");
  eq(at([[100, 90, 80], [10, 50, 120]]), [2000, [1], [3]], "three players: third takes it");
  eq(at([[100, 90, 80], [100, 110, 120]]), null, "three level: none");
  eq(at([[100, 90, 90], [80, 100, 100]]), null, "two others level past a sole leader: none");
  eq(at([[100, 100, 90], [100, 100, 120]]), [2000, [1, 2], [3]], "a shared lead taken by a third");
  eq(at([[100, 100, 90], [90, 100, 110]]), null, "one of a joint lead swapped: none");
  eq(at([[100, 90], [100, 120]], "moments:1:match"), null, "a match on games won: none on points");
  eq(at([[100, 90], [100, 120]], null), null, "no stamp: none");
}

/* The TV asks again at the same times. */
{
  const due = (stamp: string | null, phase: string, round: number) => tvPhaseDueAtMs({ ...(room(stamp, round) as object), status: "in_progress", phase, phase_started_at: new Date(1_000_000).toISOString() } as never, puzzle, () => 0)! - 1_000_000;
  eq(["starting", "round_title", "reveal", "standings"].map((ph) => due(null, ph, 2)), [6000, 3000, roomRevealMs(puzzle), 10_000], "TV, no stamp");
  eq(["starting", "round_title", "reveal", "standings"].map((ph) => due("moments:1", ph, 2)), [6000, 1200, roomRevealMs(puzzle) + 600, 10_000], "TV, stamped");
}

/* The phone's own due checks read the same functions. */
{
  const route = readFileSync("src/routes/duel.$code.tsx", "utf8");
  for (const want of ["elapsed >= prepareMs(duel)", "elapsed >= titleMs(duel)", "elapsed >= revealPhaseMs(duel, puzzle)", "elapsed >= standingsPhaseMs(lead)"]) check(route.includes(want), `the phone: ${want}`);
}

/* ------------------------------------------------------------------ through the server */
await withRoomHarness(t, "room-moment-timings-check", [ALI, BO, CY], async (h) => {
  const { q, call, token, duel } = h;
  const settings = (id: string) => JSON.parse(q(`SELECT selected_categories::text FROM public.duels WHERE id = '${id}'`)) as string[];
  const put = (id: string, phase: string, round: number, agoMs: number) =>
    q(`UPDATE public.duel_players SET last_seen_at = now() WHERE duel_id = '${id}'; UPDATE public.duels SET phase = '${phase}', current_round = ${round}, phase_started_at = date_trunc('milliseconds', now()) - interval '${agoMs} milliseconds' WHERE id = '${id}'`);
  /** The phase stays `slack` before its length and has moved just after; the next one's start is exact where it is fixed. */
  const lasts = async (id: string, phase: string, round: number, ms: number, next: string, fixed: boolean, label: string) => {
    put(id, phase, round, ms - 500);
    await call(duel.advancePhaseFn, { roomId: id }, token(ALI));
    check(phaseOf(h, id) === `in_progress:${round}:${phase}`, `${label}: ${phase} still on 0.5 s before ${ms} (${phaseOf(h, id)})`);
    put(id, phase, round, ms + 5);
    const began = q(`SELECT extract(epoch FROM phase_started_at) * 1000 FROM public.duels WHERE id = '${id}'`);
    await call(duel.advancePhaseFn, { roomId: id }, token(ALI));
    check(phaseOf(h, id) === next, `${label}: ${phase} over at ${ms} (${phaseOf(h, id)}, want ${next})`);
    if (fixed) eq(Math.round(Number(q(`SELECT extract(epoch FROM phase_started_at) * 1000 FROM public.duels WHERE id = '${id}'`)) - Number(began)), ms, `${label}: the next phase starts on the deadline`);
  };
  const results = (id: string, scores: number[][]) => {
    q(`DELETE FROM public.round_results WHERE duel_id = '${id}'`);
    scores.forEach((s, r) => s.forEach((score, i) => q(`INSERT INTO public.round_results (duel_id, player_slot, round_number, score, ms_remaining, is_correct, answer) VALUES ('${id}', ${i + 1}, ${r + 1}, ${score}, 1000, true, 'x')`)));
  };
  let id = "";

  await section("the start", async () => {
    id = (await lobby(h, ALI, [BO], 4)).roomId;
    q(`UPDATE public.duels SET scoring_mode = 'total' WHERE id = '${id}'`);
    const from = Date.now();
    const go = (await call(duel.startRoomFn, { roomId: id }, token(ALI))) as { ok: boolean };
    check(go.ok && settings(id).at(-1) === "moments:1", `a started room carries the stamp (${settings(id).join(",")})`);
    const began = Date.parse(q(`SELECT to_json(phase_started_at)#>>'{}' FROM public.duels WHERE id = '${id}'`));
    check(began >= from + 1600, `Prepare begins after the start's own 1.6 s (${Math.round(began - from)} ms after the tap)`);
    await call(duel.advancePhaseFn, { roomId: id }, token(ALI));
    check(phaseOf(h, id) === "in_progress:1:starting", "asked early, the room waits");
  });

  await section("stamped", async () => {
    // The signed lengths alone: a new room also has the pace (pace:1, 30 Dec 2026), held to its own lengths in room-pace-check.
    q(`UPDATE public.duels SET selected_categories = selected_categories - 'pace:1' WHERE id = '${id}'`);
    await lasts(id, "starting", 1, 6000, "in_progress:1:round_title", true, "stamped");
    await lasts(id, "round_title", 1, 3000, "in_progress:1:intro", true, "stamped round 1");
    await lasts(id, "round_title", 2, 1200, "in_progress:2:intro", true, "stamped round 2");
    await lasts(id, "round_title", 4, 4000, "in_progress:4:intro", true, "stamped final");
    const reveal = (r: number) => roomRevealMs(JSON.parse(q(`SELECT coalesce(d.puzzles_public -> ${r - 1}, s.puzzles_public -> ${r - 1})::text FROM public.duels d JOIN public.duel_secrets s ON s.duel_id = d.id WHERE d.id = '${id}'`)));
    await lasts(id, "reveal", 1, reveal(1) + 1100, "in_progress:1:result", false, "stamped round 1");
    await lasts(id, "reveal", 2, reveal(2) + 600, "in_progress:2:result", false, "stamped round 2");
    results(id, [[100, 90], [100, 120], [150, 100]]);
    await lasts(id, "standings", 1, 10_000, "in_progress:2:round_title", false, "no lead change");
    await lasts(id, "standings", 2, 12_000, "in_progress:3:round_title", false, "the first lead change");
    await lasts(id, "standings", 3, 10_900, "in_progress:4:round_title", false, "the second lead change");
    results(id, [[100, 90], [100, 120], [150, 100], [100, 100]]);
    await lasts(id, "result", 4, 3500, "in_progress:4:winner_reveal", false, "the hidden scores");
  });

  await section("no stamp: a room started before", async () => {
    q(`UPDATE public.duels SET selected_categories = selected_categories - 'moments:1' WHERE id = '${id}'`);
    check(T.momentsOf(settings(id)) === null, "the stamp is off");
    results(id, [[100, 90], [100, 120], [150, 100]]);
    await lasts(id, "starting", 1, 6000, "in_progress:1:round_title", true, "unstamped");
    for (const r of [1, 2, 4]) await lasts(id, "round_title", r, 3000, `in_progress:${r}:intro`, true, `unstamped round ${r}`);
    for (const r of [1, 2]) {
      const ms = roomRevealMs(JSON.parse(q(`SELECT coalesce(d.puzzles_public -> ${r - 1}, s.puzzles_public -> ${r - 1})::text FROM public.duels d JOIN public.duel_secrets s ON s.duel_id = d.id WHERE d.id = '${id}'`)));
      await lasts(id, "reveal", r, ms, `in_progress:${r}:result`, false, `unstamped round ${r}`);
    }
    for (const r of [2, 3]) await lasts(id, "standings", r, 10_000, `in_progress:${r + 1}:round_title`, false, `unstamped, a lead change in round ${r}`);
    await lasts(id, "result", 2, 8000, "in_progress:2:standings", false, "unstamped");
  });

  await section("Play again", async () => {
    q(`UPDATE public.duels SET status = 'finished', phase = 'winner_reveal' WHERE id = '${id}'`);
    await call(duel.rematchFn, { roomId: id }, token(ALI));
    await call(duel.startRoomFn, { roomId: id }, token(ALI));
    eq(settings(id).filter((s) => s.startsWith("moments:")), ["moments:1:again"], "the same people: the short form, one stamp");
    await lasts(id, "starting", 1, 2500, "in_progress:1:round_title", true, "played again");
    q(`UPDATE public.duels SET status = 'finished', phase = 'winner_reveal' WHERE id = '${id}'`);
    await call(duel.rematchFn, { roomId: id }, token(ALI));
    const code = q(`SELECT room_code FROM public.duels WHERE id = '${id}'`);
    await call(duel.joinRoomFn, { roomCode: code, displayName: "Cy", via: "code" }, token(CY));
    await call(duel.startRoomFn, { roomId: id }, token(ALI));
    eq(settings(id).filter((s) => s.startsWith("moments:")), ["moments:1"], "somebody new: the full form");
    await lasts(id, "starting", 1, 6000, "in_progress:1:round_title", true, "somebody new");
  });

  await section("settings changed under the deal", async () => {
    const { adminDb, asJson } = await import("../src/lib/data/db.server");
    const { claimRoomDeal, writeStartStamp } = await import("../src/lib/data/rooms.server");
    const other = (await lobby(h, BO, [CY], 3)).roomId;
    const client = await adminDb();
    const claim = (await claimRoomDeal(client, other, new Date().toISOString(), 60_000)).data!;
    q(`UPDATE public.duels SET selected_categories = '["sports","rounds:3","groups:2"]'::jsonb WHERE id = '${other}'`);
    await writeStartStamp(client, other, claim, asJson(T.stampMoments(claim.selected_categories, "room")));
    eq(settings(other), ["sports", "rounds:3", "groups:2"], "the stamp never overwrites settings changed since the claim");
  });

  await section("rated", async () => {
    const rated = await import("../src/lib/rated/rated.server");
    const { adminDb } = await import("../src/lib/data/db.server");
    const at = Date.now();
    const matchId = crypto.randomUUID();
    await rated.createLiveMatch(await adminDb(), { matchId, format: "bo3", choice: "mixed", rematchOf: null, players: [ALI, BO].map((u) => ({ userId: u, format: "bo3" as const, choice: "mixed" as const, rating: 1000, joinedAtMs: at, placement: true })) }, at);
    const id2 = q(`SELECT duel_id FROM public.mm_matches WHERE id = '${matchId}'`);
    eq(settings(id2).filter((s) => s.startsWith("moments:")), ["moments:1:match"], "a rated room is stamped as a match");
    const [began, intro] = q(`SELECT extract(epoch FROM d.phase_started_at) * 1000 || ',' || extract(epoch FROM m.intro_at) * 1000 FROM public.duels d JOIN public.mm_matches m ON m.duel_id = d.id WHERE m.id = '${matchId}'`).split(",").map(Number) as [number, number];
    eq(Math.round(intro - began), T.prepareMs(room("moments:1:match", 1, 3)) + T.titleMs(room("moments:1:match", 1, 3)), "its first intro is where the leaving rule says it is");
    eq(Math.round(began - at), 2500, "Prepare begins 2.5 s after the match is made");
    const view = await rated.matchView(await adminDb(), matchId, BO, at);
    eq(view?.startsAtMs, Math.round(began), "both phones are told when it begins");
    const re = crypto.randomUUID();
    await rated.createLiveMatch(await adminDb(), { matchId: re, format: "bo3", choice: "mixed", rematchOf: matchId, players: [ALI, BO].map((u) => ({ userId: u, format: "bo3" as const, choice: "mixed" as const, rating: 1000, joinedAtMs: at, placement: true })) }, at);
    eq((await rated.matchView(await adminDb(), re, BO, at))?.startsAtMs, at + 1800, "a rematch: 1.8 s");
    const arena = await rated.createDealtMatchRoom(await adminDb(), { format: "bo3", choice: "mixed", userIds: [ALI, BO] }, at);
    eq(Math.round(Number(q(`SELECT extract(epoch FROM phase_started_at) * 1000 FROM public.duels WHERE id = '${arena.id}'`))), at, "a tournament duel starts at once, as before");
  });
});

t.finish();
