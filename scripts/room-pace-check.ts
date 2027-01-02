/**
 * room-pace-check (30 Dec 2026): the pace between rounds, `pace:1` (src/lib/duel/momentTimings.ts). Joe: the reveal about
 * 8 s, the race lanes about 6, the round's leaderboard about 5, the overall one about 8, the round's number 5 s of its own,
 * and GO on the beat.
 *
 *  1. The figures: what each phase lasts with the stamp, and that a room without it (in progress, or a rated match) keeps
 *     every length it had.
 *  2. The stamp: a room gets it as it starts and again when played again, once; saved settings read the same.
 *  3. The real server on a local PostgreSQL: each phase moves on at its length and not before, in both kinds of room; the end
 *     of the 3-2-1 is taken early and the round starts exactly as the count ends.
 *  4. The TV counts to the same moments, and shows the count until the round starts.
 *  5. Two players meet head to head: who is ahead in words, never a score; three or more keep the lanes.
 *  6. The event feed's switch: an answer that failed is not kept as an "off", and an "off" is asked again soon.
 *
 * Needs the PostgreSQL 16 binaries. No browser.
 *
 *   bun scripts/room-pace-check.ts
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { lobby, roomCheck, uid, withRoomHarness } from "./room-checks-lib";
import { asyncStartsAt } from "../src/lib/duel/asyncRoom";
import { roomRevealMs } from "../src/lib/duel/catalogue";
import { protectsAnswer, answerArrivalMs, stampNewRoom, stampReadingRoom, withPageReceipt, readingState, readingRoom } from "../src/lib/duel/momentTimings";
import {
  answerRevealMs, countingToMs, handMs, PACE_ANSWER_MS, PACE_GO_EARLY_MS, PACE_ROOM_VIEW_MS, pacedRoom, paceShiftMs, revealPhaseMs, settleMs, stampMoments, stampRoom, titleMs,
} from "../src/lib/duel/momentTimings";
import { INTRO_MS, NEXT_ROUND_AUTO_MS, STANDINGS_MS, type DuelRow, type PuzzleData } from "../src/lib/duel/types";
import { buildTvView } from "../src/lib/tv/tv.server";
import { HeadToHead, headToHeadLine } from "../src/components/results/HeadToHead";
import { laneOrder } from "../src/lib/duel/raceLanes";

const t = roomCheck("room-pace-check", "the pace between rounds: every length on the server, the phones and the TV, GO on the beat, and rooms without the stamp as before.");
const { check, section } = t;
const read = (f: string) => readFileSync(join(import.meta.dir, "..", f), "utf8");
const PICKS = ["number", "word"];
const PACED = stampRoom(PICKS, "room"), PLAIN = stampMoments(PICKS, "room"), MATCH = stampMoments([...PICKS, "pace:1"], "match");
const room = (cats: string[] | null, round = 2) => ({ selected_categories: cats, current_round: round, round_count: 6 }) as unknown as DuelRow;
const puzzle = { type: "target" } as PuzzleData, arcade = { type: "swerve" } as PuzzleData;

await section("bounded page agreement", () => {
  const fresh = stampReadingRoom(PICKS, "room");
  const old = stampNewRoom(PICKS, "room");
  check([PICKS, PLAIN, PACED, old, [...MATCH, "pace:2"]].every((c) => !readingRoom(room(c))), "legacy and match clocks never wait for a receipt");
  const prior = [...old, "pace:2"];
  check(protectsAnswer(room(fresh)) && !protectsAnswer(room(prior)), "only the new stamp protects the local answer");
  check(answerArrivalMs(room(prior)) === 2000 && paceShiftMs(room(prior), "reveal", puzzle) === paceShiftMs(room(fresh), "reveal", puzzle), "pace:2 and pace:3 share the same bounded room schedule");
  const first = withPageReceipt(room(fresh), "reveal", 1, [1, 2], 100)!;
  check(answerArrivalMs(room(first)) === 2000, "a missing phone can cost at most two seconds");
  check(withPageReceipt(room(first), "reveal", 1, [1, 2], 800) === null, "duplicate receipt");
  check(withPageReceipt(room(first), "reveal", 2, [1, 2], 2001) === null, "late receipt");
  const both = withPageReceipt(room(first), "reveal", 2, [1, 2], 650)!;
  check(answerArrivalMs(room(both)) === 850 && answerRevealMs(room(both), puzzle) === 14000, "one shared start, full answer and lanes");
  check(answerArrivalMs(room(both, 3)) === 2000, "new round ignores earlier receipts");
  const board = withPageReceipt(room(both), "standings", 1, [1], 400)!;
  check(STANDINGS_MS + paceShiftMs(room(board), "standings", puzzle) === 8600, "overall starts independently for eight seconds");
  check(!stampReadingRoom(board, "again").some((x) => x.startsWith("read:")), "no receipts survive a replay");
});

await section("arrival before reading", () => {
  const current = stampNewRoom(stampNewRoom(PICKS, "room"), "again");
  const d = room(current);
  check(current.filter((x) => x === "arrival:1").length === 1 && pacedRoom(d), "one arrival allowance on a replay");
  check(answerArrivalMs(room(PACED)) === 0 && answerArrivalMs(room([...MATCH, "arrival:1"])) === 0, "no change to a running room or match");
  check(answerArrivalMs(d) === 2600 && answerRevealMs(d, puzzle) === 14000, "the answer has its own arrival before the 8 + 6 seconds");
  check(paceShiftMs(d, "reveal", puzzle) - paceShiftMs(room(PACED), "reveal", puzzle) === 2600, "arrival for answer before lanes");
  check(paceShiftMs(room(current, 6), "reveal", arcade) - paceShiftMs(room(PACED, 6), "reveal", arcade) === 2600, "no lanes after the last answer");
  check(NEXT_ROUND_AUTO_MS + paceShiftMs(d, "result", puzzle) === 5000 && STANDINGS_MS + paceShiftMs(d, "standings", puzzle) === 8000, "the boards keep the signed durations");
});

await section("the figures", () => {
  const p = room(PACED);
  check(PACE_ANSWER_MS === 8_000 && PACE_ROOM_VIEW_MS === 6_000, "the answer 8 s, the room's view 6 s");
  check([1, 2, 5, 6].every((r) => titleMs(room(PACED, r)) === 5_000), "every round's title 5 s, the final's too");
  check(NEXT_ROUND_AUTO_MS + paceShiftMs(p, "result", puzzle) === 5_000 && STANDINGS_MS + paceShiftMs(p, "standings", puzzle) === 8_000, "the round's leaderboard 5 s, the overall one 8 s");
  for (const [name, z] of [["puzzle", puzzle], ["arcade", arcade]] as const)
    for (const r of [2, 6]) {
      const d = room(PACED, r);
      check(revealPhaseMs(d, z) + paceShiftMs(d, "reveal", z) === settleMs(d, z) + handMs(d) + 8_000 + (r === 6 ? 0 : 6_000), `${name}, round ${r} of 6: the last finish, "Round over", 8 s${r === 6 ? " and no room's view" : " and 6 s"}`);
    }
  check(paceShiftMs(room(PACED, 6), "result", puzzle) === 0, "the final scores keep their own length");
  for (const [name, cats] of [["a room started before", PLAIN], ["a room before the moments", PICKS], ["no settings", null], ["a match, even with the token", MATCH]] as const) {
    const d = room(cats as string[] | null);
    check(!pacedRoom(d) && ["starting", "round_title", "intro", "puzzle", "reveal", "result", "standings", "winner_reveal"].every((x) => paceShiftMs(d, x, puzzle) === 0) && settleMs(d, puzzle) === 0 && answerRevealMs(d, puzzle) === roomRevealMs(puzzle), `${name}: every length as it was`);
    check(countingToMs({ ...d, phase: "puzzle", phase_started_at: new Date(5_000).toISOString() }, 1_000) === null, `${name}: a round's start is never counted to`);
  }
  check(titleMs(room(PLAIN, 1)) === 3_000 && titleMs(room(PLAIN, 2)) === 1_200 && titleMs(room(PLAIN, 6)) === 4_000, "without it the titles stay 3, 1.2 and 4 s");
});

await section("the stamp", () => {
  const twice = stampRoom(stampRoom(PICKS, "room"), "again");
  check(PACED.filter((x) => x === "pace:1").length === 1 && twice.filter((x) => x === "pace:1").length === 1 && twice.filter((x) => x.startsWith("moments:")).length === 1 && twice.includes("moments:1:again"), "written once, whatever is started again");
  check(PICKS.every((x, i) => PACED[i] === x), "the picks stay as they were");
  check(!/stampRoom|pace:1/.test(read("src/lib/rated/rated.server.ts")), "rated and tournament matches are never given it");
});

const USERS = [1, 2].map(uid);
await withRoomHarness(t, "room-pace-check", USERS, async (h) => {
  const { q, call, token, duel } = h;
  const id = (await lobby(h, USERS[0]!, [USERS[1]!], 4)).roomId;
  const go = (await call(duel.startRoomFn, { roomId: id }, token(USERS[0]!))) as { ok: boolean };
  const stored = () => JSON.parse(q(`SELECT coalesce(to_json(selected_categories)::text, 'null') FROM public.duels WHERE id = '${id}'`)) as string[];
  const pub = JSON.parse(q(`SELECT s.puzzles_public::text FROM public.duel_secrets s WHERE s.duel_id = '${id}'`)) as PuzzleData[];
  const phase = () => q(`SELECT phase FROM public.duels WHERE id = '${id}'`);
  /** The room put `ms` into a phase, then one ask: has it moved on? */
  const asked = async (at: string, ms: number, cats: string[]) => {
    q(`UPDATE public.duel_players SET last_seen_at = now(), ready_round = 0, intro_ready_round = 0 WHERE duel_id = '${id}'; UPDATE public.duels SET selected_categories = '${JSON.stringify(cats)}', phase = '${at}', current_round = 2, phase_started_at = now() - interval '${Math.round(ms)} milliseconds' WHERE id = '${id}'`);
    await call(duel.advancePhaseFn, { roomId: id }, token(USERS[0]!));
    return phase() !== at;
  };
  await section("the server", async () => {
    check(go.ok && pacedRoom({ selected_categories: stored() } as unknown as DuelRow), "a room is stamped as it starts");
    check(stored().includes("arrival:1"), "a new casual room includes arrival time");
    const cats = stored(), plain = cats.filter((x) => x !== "pace:1");
    q(`UPDATE public.duels SET phase = 'standings', current_round = 2, phase_started_at = date_trunc('milliseconds', now()) WHERE id = '${id}'`);
    const stamp = JSON.parse(q(`SELECT to_json(phase_started_at)::text FROM public.duels WHERE id = '${id}'`)) as string;
    const receipt = async (user: string, at: string) =>
      call(duel.pageDrawnFn, { roomId: id, roundNumber: 2, phase: "standings", stamp: at }, token(user));
    await receipt(USERS[0]!, new Date(0).toISOString());
    check(!stored().some((s) => s.startsWith("read:")), "a stale screen cannot acknowledge this board");
    await Promise.all(USERS.map((user) => receipt(user, stamp)));
    const agreed = readingState(room(stored()), "standings");
    check(agreed.delay !== null && agreed.delay <= 2000 && agreed.mask === 3, "concurrent receipts lock exactly one shared time");
    for (const [name, c] of [["with the pace", cats], ["without it", plain]] as const) {
      const d = { selected_categories: c, current_round: 2, round_count: 4 } as unknown as DuelRow;
      const z = pub[1];
      const lengths: [string, number][] = [
        ["round_title", titleMs(d)],
        ["reveal", revealPhaseMs(d, z) + paceShiftMs(d, "reveal", z)],
        ["result", NEXT_ROUND_AUTO_MS + paceShiftMs(d, "result", z)],
        ["standings", STANDINGS_MS + paceShiftMs(d, "standings", z)],
      ];
      for (const [at, ms] of lengths) {
        const early = await asked(at, ms - 900, c), due = await asked(at, ms + 60, c);
        // A lead change makes the standings longer still, so only its start is held to here.
        check(!early && (due || at === "standings"), `${name}: ${at} moves on at ${(ms / 1000).toFixed(1)} s and not before`);
      }
    }
    check(!(await asked("intro", INTRO_MS - PACE_GO_EARLY_MS - 300, cats)), "with the pace: the 3-2-1 has begun before GO can be taken");
    const from = Date.now();
    check(await asked("intro", INTRO_MS - 1_500, cats), "with the pace: GO is taken during the 3-2-1");
    const start = Number(q(`SELECT extract(epoch FROM phase_started_at) * 1000 FROM public.duels WHERE id = '${id}'`));
    check(Math.abs(start - (from + 1_500)) < 400 && start > Date.now() - 100, `the round starts as the count ends (${Math.round(start - from)} ms after the ask, 1500 to go)`);
    check(!(await asked("intro", INTRO_MS - 500, plain)) && (await asked("intro", INTRO_MS + 60, plain)), "without it: GO at the end of the count, never before");
  });
});

await section("the TV", () => {
  const now = Date.now();
  const view = (cats: string[], phase: string, at: number) =>
    buildTvView({ id: "r", room_code: "ABCD", status: "in_progress", selected_categories: cats, current_round: 2, round_count: 6, phase, phase_started_at: new Date(at).toISOString(), puzzles_public: [puzzle, puzzle], round_order: Array(6).fill("target"), scoring_mode: "placings", tournament_history: [] } as unknown as DuelRow, [], [], now);
  const lasts = (cats: string[], phase: string) => { const v = view(cats, phase, now - 10); return v.phaseDueAtMs! - v.phaseStartedAtMs!; };
  check(lasts(PACED, "result") === 5_000 && lasts(PLAIN, "result") === 8_000, "the round's leaderboard: 5 s, and 8 s without the stamp");
  check(lasts(PACED, "standings") === 8_000 && lasts(PLAIN, "standings") === 10_000, "the overall one: 8 s, and 10 s without");
  check(lasts(PACED, "round_title") === 5_000 && lasts(PLAIN, "round_title") === 1_200, "the title: 5 s, and 1.2 s without");
  const soon = view(PACED, "puzzle", now + 900), begun = view(PACED, "puzzle", now - 10);
  check(soon.phase === "intro" && begun.phase === "puzzle", `a round about to start is still its count (${soon.phase}, then ${begun.phase})`);
});

await section("two players", () => {
  const seat = (slot: number, name: string, isMe: boolean, score: number | null) => ({ slot, name, isMe, score, look: undefined });
  const say = (a: number | null, b: number | null) => { const l = laneOrder([seat(1, "Ali", true, a), seat(2, "Sam", false, b)], 200); return headToHeadLine(l.find((x) => x.isMe)!, l.find((x) => !x.isMe)!); };
  check(say(180, 120) === "You’re ahead" && say(120, 180) === "Sam is ahead" && say(150, 150) === "All square" && say(150, null) === "Waiting for Sam", "who is ahead, in words");
  const html = renderToStaticMarkup(createElement(HeadToHead, { players: [seat(1, "Ali", true, 183), seat(2, "Sam", false, 127)], type: "target", animate: false }));
  check(!/183|127/.test(html) && html.includes("You’re ahead") && (html.match(/data-h2h-side=/g) ?? []).length === 2, "both players, and no score anywhere in it");
  check(!/…|text-overflow/.test(html + read("src/components/results/headToHead.css")), "no name is cut");
  const reveal = read("src/components/duel/ArcadeReveal.tsx"), answer = read("src/components/duel/AnswerReveal.tsx");
  check(/players\.length >= RACE_LANES_FROM \? \([\s\S]{0,600}<RaceLanes[\s\S]{0,600}\) : faceOff \? \([\s\S]{0,80}<HeadToHead[\s\S]{0,600}<ArcadeScoreChart/.test(reveal) && /players!\.length < RACE_LANES_FROM \? \(\s*<HeadToHead/.test(answer), "the lanes for three or more, the head to head for two, the chart for a room started before");
});

await section("the Daily and challenges", () => {
  check(asyncStartsAt(10_000, 0) === 10_000 && asyncStartsAt(10_000, 9_000) === 10_000, "a round asked for late, or by a phone from before, starts at once");
  check(asyncStartsAt(10_000, 10_700) === 10_700 && asyncStartsAt(10_000, 99_000) === 11_200, "asked for during the count it starts at GO, never more than 1.2 s on");
  check(/nowMs = Math\.max\(nowMs, startedAt\)/.test(read("src/lib/duel/asyncRoom.server.ts")), "an answer never counts as given before the start");
});

await section("the event feed's switch", () => {
  const hook = read("src/lib/live/ticker/useTickerOn.ts");
  check(/\(\) => held\?\.on \?\? false/.test(hook) && !/held = \{[^}]*\};\s*\},\s*\(\) =>/.test(hook), "an ask that failed stores nothing");
  check(/held\.on \? TICKER_FRESH_MS : TICKER_OFF_FRESH_MS/.test(hook) && /if \(!answer\) timer = window\.setTimeout\(again, TICKER_OFF_FRESH_MS\)/.test(hook), "an off is asked again within 15 s");
});

t.finish();
