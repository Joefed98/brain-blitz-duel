/**
 * live-wake-check: finding 5 of the live server's audit (docs/live/audit-fixes-dec26.md). A live match's object can be put to
 * sleep or started again at any moment. Whatever a phone was told was taken is still there afterwards, a wait still ends when
 * it was going to, everybody who was in the field still is, and an input sent again counts once.
 *
 *   bun scripts/live-wake-check.ts
 */
import type { FieldWireEvent } from "../src/lib/live/field/protocol";
import { FIELD_WAIT_MS } from "../src/lib/live/field/protocol";
import { rallyLiveGame } from "../src/lib/live/games/rally/game";
import { sprintDeal, sprintLiveGame } from "../src/lib/live/games/sprint/race";
import { generateSprintLive } from "../src/lib/duel/sprint.server";
import { scrambleGame } from "./live-crowd-toy";
import { checker, same } from "./live-field-prove";
import { pair, Pair, Room } from "./live-fix-kit";
import { toyBoards } from "./live-field-toys";

const check = checker("live-wake-check");
const PRESS = 10;

/* A pair: what was taken. */
for (const [name, sockets] of [["asleep, its sockets still open", [0, 1]], ["started again from nothing", []]] as const) {
  const p = await pair(toyBoards);
  p.chat(3_000, 4_000);
  // Three presses the phone is told are in, none of them settled or saved by a checkpoint yet.
  const at = p.at(70);
  const told = p.say(0, at, [[68, PRESS, 1, 0, 0, 0], [69, PRESS, 2, 0, 0, 0], [70, PRESS, 3, 0, 0, 0]], { n: 1 });
  const frame = told.find((m) => m.m === "f") as { ack: number; ev: number[][]; thr: number } | undefined;
  check(frame?.ack === 3, `a pair ${name}: the phone was told its three presses were in (${frame?.ack})`);
  p.restart(at + 5, [...sockets], [at, at]);
  if (sockets.length) p.say(0, at + 10);
  else {
    await p.join(0, at + 300);
    await p.join(1, at + 400);
  }
  const start = p.mail.filter((m) => m.seat === 0 && m.msg.m === "start").at(-1)!.msg as typeof p.start.msg;
  const mine = start.logs[0]!.map((e: FieldWireEvent) => [e[0], e[2]]);
  check(same(mine, frame!.ev.map((e) => [e[1], e[3]])), `a pair ${name}: and they are still in, on the ticks it was told (${JSON.stringify(mine)})`);
  check(start.thr >= frame!.thr, `a pair ${name}: nothing settled was unsettled (${frame!.thr}, then ${start.thr})`);

  // The phone never heard that they were in and sends them again, under their own numbers, with one more.
  p.say(0, p.at(100), [[68, PRESS, 1, 0, 0, 0], [69, PRESS, 2, 0, 0, 0], [70, PRESS, 3, 0, 0, 0], [99, PRESS, 4, 0, 0, 0]], { n: 1 });
  p.say(0, p.at(100) + 40);
  p.chat(p.at(110), p.at(110) + 1_000);
  const taken = (p.host as unknown as { row: { logs: { a: number }[][] } }).row.logs[0]!.map((e) => e.a);
  check(same(taken, [1, 2, 3, 4]), `a pair ${name}: sent again, each counts once (${taken.join()})`);
}

/* A pair: how long it waits. */
{
  const p = Pair.of(rallyLiveGame);
  await p.join(0, 0);
  // Started again every four seconds, and looked at each time.
  for (let ms = 4_000; ms < 60_000 && !p.host.done; ms += 4_000) {
    p.restart(ms);
    p.alarms(ms);
  }
  const told = p.mail.find((m) => m.msg.m === "done")?.ms;
  check(!!p.store.load()?.done && !p.host.done?.record, "a pair, one never came: called off however often it starts again");
  p.restart(FIELD_WAIT_MS + 5_000);
  check((told ?? Infinity) <= FIELD_WAIT_MS + 4_000 || p.host.done !== undefined, "a pair, one never came: at the time it was going to");
}
{
  // Play has begun, then the object starts again and nobody comes back.
  const p = await pair(rallyLiveGame);
  p.chat(3_000, 8_000);
  let ms = 9_000;
  for (; ms < 120_000 && !p.host.done; ms += 4_000) {
    p.restart(ms);
    p.wake(ms);
  }
  check(p.host.done !== undefined && ms < 30_000, `a pair, nobody came back after a restart: it ends, however often it starts again (${ms} ms)`);
}

/* A room: the audit's own case. Two runners, the object asleep before tick 1 is settled. */
const race = { level: "normal" as const, deal: sprintDeal(generateSprintLive(5)) };
for (const [when, wakeAt] of [["before the gun", 4_000], ["at 22 s", 12_000]] as const) {
  const r = Room.of(sprintLiveGame, race, [1, 2]);
  await r.join(0, 0);
  await r.join(1, 100);
  r.restart(wakeAt, [0, 1], [wakeAt - 500, wakeAt - 500]);
  r.say(0, wakeAt + 10);
  const start = r.mail.filter((m) => m.msg.m === "start" && m.ms > 1_000).map((m) => m.msg as { seat: number; playing: boolean });
  check(start.length > 0 && start.filter((s) => s.seat >= 0).every((s) => s.playing), `a room asleep ${when}: both runners are still in the race (${JSON.stringify(start.map((s) => [s.seat, s.playing]))})`);
}
{
  const r = Room.of(scrambleGame, { level: "normal", deal: [] }, [1, 2, 3]);
  for (const seat of [0, 1, 2]) await r.join(seat, 0);
  r.chat(3_000, 6_000, [0, 1, 2]);
  const said = r.say(1, 6_200, [[191, 1, 77, 88, 0, 0]], { n: 1 });
  check(said.some((m) => m.m === "f"), "a room: an answer to the steer");
  r.restart(6_210, [0, 1, 2], [6_200, 6_200, 6_200]);
  r.chat(6_300, 8_000, [0, 1, 2], 200);
  const log = (r.host as unknown as { row: { logs: { t: number; a: number }[][] } }).row.logs[1]!;
  check(log.some((e) => e.a === 77), "a room asleep: what was taken is still in");
}
{
  // One runner of three, an object that starts again every four seconds, and only the alarm.
  const r = Room.of(sprintLiveGame, race, [1, 2, 3]);
  await r.join(0, 0);
  let ms = 4_000;
  for (; ms < 90_000 && !r.host.done; ms += 4_000) {
    r.restart(ms);
    r.alarms(ms, ms);
  }
  check(r.host.done !== undefined && ms <= 24_000, `a room, one runner came: called off however often it starts again (${ms} ms)`);
}
check.report();
