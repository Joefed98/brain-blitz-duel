/**
 * A room's screens change over without an empty one between them (24 Dec 2026, src/lib/duel/roomHandover.ts): the results
 * screen opens with everyone's scores, a player's own score comes with its event, and a lost step is noticed at once.
 */
import { readFileSync } from "node:fs";

import { RESULTS_WAIT_MS, ownResultFrom, roomHandover, stepInMs } from "../src/lib/duel/roomHandover";
import type { DuelRow, RoundResultRow } from "../src/lib/duel/types";

let passes = 0;
const failures: string[] = [];
const check = (ok: unknown, what: string) => {
  if (ok) passes++;
  else failures.push(what);
};
type Room = Pick<DuelRow, "id" | "phase" | "current_round">;
const room = (phase: string, round = 1): Room => ({ id: "r", phase: phase as DuelRow["phase"], current_round: round });
const rows = [{ id: "a" }, { id: "b" }] as RoundResultRow[];
const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));

function rig(read: () => Promise<RoundResultRow[]>, waitMs = 60) {
  const log: string[] = [];
  let on: Room | null = room("reveal");
  let reads = 0;
  const h = roomHandover<Room>({
    current: () => on,
    show: (r) => { on = r; log.push(`${r.phase}${r.current_round}`); },
    read: () => (reads++, read()),
    results: (list, _r, inTime) => log.push(`rows${list.length}${inTime ? "" : "-late"}`),
    waitMs,
  });
  return { h, log, reads: () => reads, put: (r: Room) => (on = r) };
}

{
  const r = rig(() => tick(10).then(() => rows));
  r.h.next(room("result"));
  check(r.log.length === 0, "the reveal stays up while the scores are read");
  await tick(30);
  check(r.log.join() === "rows2,result1", `the scores are in before the results screen shows (${r.log})`);
  await tick(60);
  check(r.log.length === 2 && r.reads() === 1, "one read, one change");
}
{
  const r = rig(() => tick(90).then(() => rows), 30);
  r.h.next(room("result"));
  await tick(60);
  check(r.log.join() === "result1", "a slow read never holds the screen past its limit");
  await tick(60);
  check(r.log.join() === "result1,rows2-late", "and its scores still land");
}
{
  const r = rig(() => Promise.reject(new Error("dropped")));
  r.h.next(room("result"));
  await tick(5);
  check(r.log.join() === "result1", "a failed read shows the screen at once");
}
{
  const r = rig(() => tick(15).then(() => rows));
  r.h.next(room("result"));
  r.h.next(room("standings"));
  await tick(90);
  check(r.log.join() === "standings1", `later news goes first and is never undone (${r.log})`);
}
{
  const r = rig(() => tick(15).then(() => rows));
  r.h.next(room("result"));
  r.put(room("intro", 2));
  await tick(90);
  check(!r.log.includes("result1"), "a full read that moved the room on is never taken back");
}
{
  const r = rig(() => tick(5).then(() => rows));
  r.h.next(room("result"));
  r.h.stop();
  await tick(90);
  check(r.log.length === 0, "nothing is shown after leaving the room");
}
for (const [from, to] of [["puzzle", "reveal"], ["result", "standings"], ["standings", "round_title"], ["intro", "puzzle"], ["puzzle", "result"]]) {
  const r = rig(() => Promise.resolve(rows));
  r.put(room(from!));
  r.h.next(room(to!));
  check(r.log.join() === `${to}1` && r.reads() === 0, `${from} to ${to} shows at once`);
}
check(RESULTS_WAIT_MS <= 600, "the hold is at most 0.6 s");

const mine = { id: "x", player_slot: 2, round_number: 1, score: 120, is_correct: true, answer: "abc", extra: null, ms_remaining: 5 } as unknown as RoundResultRow;
check(ownResultFrom(mine, 2)?.score === 120, "my own stored score is shown from its event");
check(ownResultFrom(mine, 1) === null && ownResultFrom(mine, null) === null, "never anyone else's");
for (const gone of ["id", "score", "answer", "extra", "is_correct", "round_number", "ms_remaining"] as const) {
  const { [gone]: _, ...cut } = mine as unknown as Record<string, unknown>;
  check(ownResultFrom(cut as Partial<RoundResultRow>, 2) === null, `an event without its ${gone} waits for the read`);
}

const slots = Array.from({ length: 16 }, (_, i) => stepInMs(i + 1));
check(Math.min(...slots) >= 1_000 && Math.max(...slots) < 2_500, "the others step in after the lead phone's own ask, sooner than before");
check(new Set(slots).size === 4, "and not all at once");

const page = readFileSync("src/routes/duel.$code.tsx", "utf8");
check(/advancePhase\(duel\.id\)\.then\([\s\S]{0,400}shownPhase\.current !== asked[\s\S]{0,200}state\.refresh\(\)/.test(page), "a step taken but not shown reads the room again");
check(/REVEAL_RETRY_MS\[tries\]/.test(page), "a reveal that failed to load is asked for again");
const hook = readFileSync("src/lib/duel/useDuel.ts", "utf8");
check(/addEventListener\("online", onOnline\)/.test(hook) && /removeEventListener\("online", onOnline\)/.test(hook), "back on the network, the room is read at once");

for (const f of failures) console.log(`FAIL ${f}`);
console.log(`room-handover-check: ${passes} passed, ${failures.length} failed`);
console.log(failures.length ? "FAIL" : "PASS");
process.exit(failures.length ? 1 : 0);
