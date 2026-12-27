/**
 * fair-commits-check (27 Dec 2026; docs/rated/fair-play.md): the phone's record of play (src/lib/duel/playCommits.ts), the
 * rule's own numbers (fairRule.ts) and the sender's wait for an early run (roomSend.ts), with a driven clock.
 */
import { readFileSync } from "node:fs";

import { commitGapMs, COMMIT_EVERY_MS, COMMIT_LAST_EVERY_MS, COMMIT_LAST_MS, COMMIT_RUN_EVERY_MS, createPlayCommits, type CommitPayload, type PlayRound } from "../src/lib/duel/playCommits";
import { dropFairRev, lastInTime, LATE_PLAY_MS, playCutoffMs, puzzleUsesFairRev, stampFairRev } from "../src/lib/duel/fairRule";
import { TIME_CLAIM_TOLERANCE_MS } from "../src/lib/duel/grade";
import { roomTimeoutMs } from "../src/lib/duel/roomClose";
import { createRoomSender, RunNotOverError } from "../src/lib/duel/roomSend";
import { gameVersionOf } from "../src/lib/rated/matchmaking";
import type { PuzzleData } from "../src/lib/duel/types";

let passes = 0;
const failures: string[] = [];
const check = (ok: boolean, label: string) => void (ok ? passes++ : failures.push(label));
const settle = async () => { for (let i = 0; i < 6; i++) await Promise.resolve(); };

/** A phone playing a round: a draft at each of `drafts`' times, the network down in `down`. */
async function play(round: Partial<PlayRound>, drafts: readonly (readonly [t: number, answer: string])[], down: readonly [number, number] = [-1, -1]) {
  let now = 0;
  const timers: { at: number; run: () => void }[] = [];
  const sent: (CommitPayload & { t: number; landed: boolean })[] = [];
  const r: PlayRound = { key: "k", duelId: "d", roundNumber: 1, run: false, startedAt: 0, endsAt: 90_000, ...round };
  const commits = createPlayCommits(async (p) => {
    const landed = now < down[0] || now >= down[1];
    sent.push({ ...p, t: now, landed });
    if (!landed) throw new Error("offline");
  }, () => now, (run, ms) => timers.push({ at: now + ms, run }));
  let i = 0;
  for (now = 0; now <= r.endsAt + 5_000; now += 50) {
    for (const timer of timers.splice(0).filter((t) => (t.at <= now ? (t.run(), false) : true))) timers.push(timer);
    while (i < drafts.length && drafts[i]![0] <= now) commits.push(r, drafts[i++]![1]);
    await settle();
  }
  return sent;
}
const steady = (from: number, to: number, every: number) => Array.from({ length: Math.floor((to - from) / every) }, (_, i) => [from + i * every, `d${i}`] as const);

{
  const drafts = steady(1_000, 89_900, 200);
  const sent = await play({}, drafts);
  check(sent[0]!.t === 1_000 && sent[0]!.answer === "d0", `the first draft goes at once (${sent[0]?.t})`);
  check(sent.every((s, i) => i === 0 || s.t - sent[i - 1]!.t >= COMMIT_LAST_EVERY_MS), "never two within half a second");
  check(sent.filter((s) => s.t < 90_000 - COMMIT_LAST_MS).every((s, i, all) => i === 0 || s.t - all[i - 1]!.t >= COMMIT_EVERY_MS), "before the last ten seconds, one every 2.5 s at most");
  check(sent.length <= 60, `a whole 90 s round is at most 60 messages (${sent.length})`);
  check(sent.every((s, i) => i === 0 || s.seq > sent[i - 1]!.seq), "their order always rises");
  check(sent.every((s) => s.t < 90_000), "none after the time-out");
  // At any moment, what the server has is at most one gap behind the board.
  const lag = drafts.map(([t, a]) => ({ t, seen: sent.find((s) => Number(s.answer.slice(1)) >= Number(a.slice(1)))?.t ?? Infinity }));
  check(lag.filter((x) => x.t > 81_000 && x.t < 89_400).every((x) => x.seen - x.t <= COMMIT_LAST_EVERY_MS + 100), "in the last ten seconds the server is never more than half a second behind");
}
{
  // The player stops: the last draft always goes, however the gaps fall.
  for (const stop of [10_300, 33_333, 79_000, 88_000]) {
    const drafts = steady(500, stop, 170);
    const sent = await play({}, drafts);
    check(sent.at(-1)!.answer === drafts.at(-1)![1], `stopping at ${stop} ms: the newest draft is the last sent`);
  }
}
{
  // Offline from 30 s to 50 s: what was played meanwhile goes when the connection is back.
  const drafts = steady(1_000, 45_000, 400);
  const sent = await play({}, drafts, [30_000, 50_000]);
  const after = sent.filter((s) => s.landed && s.t >= 50_000);
  check(after.at(-1)?.answer === drafts.at(-1)![1] && after[0]!.t <= 50_000 + COMMIT_EVERY_MS, "a brief disconnect: the play made offline is sent once it ends");
}
{
  const sent = await play({ run: true, endsAt: 83_000 }, steady(500, 75_000, 200));
  check(sent.length <= 11 && sent.every((s) => s.latestOnly), `an arcade run's log goes every 8 s, newest only (${sent.length})`);
  check(commitGapMs({ run: true, endsAt: 1 }, 0) === COMMIT_RUN_EVERY_MS, "and no faster near its end");
}
{
  const out: string[] = [];
  const c = createPlayCommits(async (p) => void out.push(p.answer), () => 1_000, () => 0);
  const r: PlayRound = { key: "a", duelId: "d", roundNumber: 1, run: false, startedAt: 0, endsAt: 90_000 };
  c.push(r, "");
  c.close("a");
  check(out.length === 0, "an empty draft is no play");
  c.push(r, "x");
  c.close("a");
  c.push(r, "y");
  c.push({ ...r, key: "b", roundNumber: 2 }, "z");
  check(out.join() === "x,z", `nothing after the round's own answer; the next round starts again (${out.join()})`);
}

/* The sender waits out an early run and sends the same answer again. */
{
  const sent: number[] = [];
  let now = 5_000;
  const sender = createRoomSender(async () => {
    sent.push(now);
    if (sent.length === 1) throw new RunNotOverError(3_000);
  });
  sender.send("k", { duelId: "d", roundNumber: 1, answer: "run", msRemaining: 0 }, now);
  for (; now < 12_000; now += 100) {
    await settle();
    sender.tick("k", now, true);
  }
  check(sent.length === 2 && sent[1]! >= 8_000 && sent[1]! <= 8_400 && sender.status("k").status === "landed", `an early run goes again when its time has passed (${sent.join()})`);
  check(sender.status("k").payload?.answer === "run", "the same answer");
}

/* The rule's numbers. */
const hanoi = { type: "tower", timeLimitMs: 90_000 } as unknown as PuzzleData;
const arcade = { type: "burst", burstRev: 1 } as unknown as PuzzleData;
check(LATE_PLAY_MS === TIME_CLAIM_TOLERANCE_MS, "the allowance after the time-out is the time claim's own");
for (const p of [hanoi, arcade]) check(playCutoffMs(p) === roomTimeoutMs(p) + LATE_PLAY_MS, `${p.type}: play closes 1.5 s after the phone's time-out`);
{
  const cut = playCutoffMs(hanoi);
  const c = (seq: number, atMs: number) => ({ seq, atMs, answer: `s${seq}` });
  check(lastInTime(hanoi, []) === null, "nothing sent: nothing kept");
  check(lastInTime(hanoi, [c(1, 10), c(3, cut), c(4, cut + 1)])?.seq === 3, "the last play in time, to the millisecond");
  check(lastInTime(hanoi, [c(5, 900), c(2, 1_000)])?.seq === 5, "by the phone's order, not the order they landed in");
}
const stamped = stampFairRev(hanoi);
check(puzzleUsesFairRev(stamped) && !puzzleUsesFairRev(hanoi) && !("fairRev" in dropFairRev(stamped)), "the stamp goes on and comes off");
check(gameVersionOf(stamped) === gameVersionOf(hanoi), "the stamp is no part of a game's version, so recorded runs still match");

/* The room page tells the server the play, and stops when the round's answer goes. */
const page = readFileSync("src/routes/duel.$code.tsx", "utf8");
check(/createPlayCommits\(commitPlay, serverNow\)/.test(page) && /puzzleUsesFairRev\(current\)[\s\S]{0,120}commits\.push/.test(page) && /drafts\.push\([^\n]*true\);\s*commits\.close/.test(page), "the room page sends its drafts under the rule and stops at the round's answer");

console.log(`fair-commits-check: ${passes} passed, ${failures.length} failed`);
for (const f of failures) console.log(`  FAIL ${f}`);
if (failures.length) process.exit(1);
console.log("PASS: a phone's play reaches the server as it is made, and an early run is sent again on time.");
