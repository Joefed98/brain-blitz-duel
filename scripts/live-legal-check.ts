/**
 * live-legal-check: finding 8 of the live server's audit (docs/live/audit-fixes-dec26.md). What a phone says of time can't
 * change legal play: nothing made before the match opens is played, a shot made too late never opens a later turn, nobody is
 * heard out of turn or before they come into a race, one turned down is turned down everywhere (the state, the record, the
 * phone), and which line is the slower doesn't change what identical play is worth.
 *
 *   bun scripts/live-legal-check.ts
 */
import { ARCADE_INPUT_DRAG } from "../src/lib/arcade/engine";
import { generateSprintLive } from "../src/lib/duel/sprint.server";
import { decodeCrowdRecord, replayCrowdRecord } from "../src/lib/live/crowd/game";
import { FieldPhone } from "../src/lib/live/field/phone";
import { decodeFieldRecord, replayFieldRecord } from "../src/lib/live/field/record";
import { FIELD_SETUP } from "../src/lib/live/field/game";
import { rallyLiveGame } from "../src/lib/live/games/rally/game";
import { sprintDeal, sprintLiveGame, type RaceState } from "../src/lib/live/games/sprint/race";
import { checker, same } from "./live-field-prove";
import { pair, Pair, Room, T0 } from "./live-fix-kit";
import { toyBoards, toyTurns } from "./live-field-toys";

const check = checker("live-legal-check");
const PRESS = 10;
const logs = (p: Pair) => (p.host as unknown as { row: { logs: { t: number; a: number }[][] } }).row.logs;
const table = (p: Pair) => (p.host as unknown as { state: { tick: number; turn: number; turns: number; since: number; table: { shot: number } } }).state;

/* Before the match opens. */
{
  const p = Pair.of(toyBoards);
  await p.join(0, 0);
  // Epoch 0 is what a phone that has had no start would say.
  p.say(0, 100, [[1, PRESS, 1, 0, 0, 0]]);
  await p.join(1, 200);
  p.raw(0, 210, { m: "in", e: 0, tk: 0, ev: [[1, PRESS, 2, 0, 0, 0]] });
  for (let ms = 400; ms < 2_900; ms += 300) p.say(0, ms, [[1, PRESS, 3, 0, 0, 0]]);
  p.chat(3_250, 4_000);
  check(logs(p)[0]!.length === 0, `the count: a press sent before the match opens is never played (${JSON.stringify(logs(p)[0])})`);
  p.say(0, 4_100, [[60, PRESS, 4, 0, 0, 0]]);
  p.chat(4_200, 5_000);
  check(same(logs(p)[0]!.map((e) => e.a), [4]), "the count: and the first one after it is");
}

/* Turns: whose turn, and which. */
{
  const p = await pair(toyTurns);
  const one = table(p).turn;
  const two = 1 - one;
  // The second to play shoots in the first one's turn; then the first does.
  p.say(two, p.at(60), [[59, PRESS, 5, 40, 0, 0]]);
  p.say(one, p.at(60) + 5, [[60, PRESS, 5, 40, 0, 0]]);
  p.chat(p.at(80), p.at(80) + 100, [0, 1], 50);
  check(logs(p)[two]!.length === 0 && logs(p)[one]!.length === 1, `turns: nobody is heard out of turn, nor written down (${logs(p).map((l) => l.length).join("-")})`);
  let ms = p.at(80);
  while (table(p).turn === one && ms < 40_000) p.chat((ms += 100), ms);
  const { since } = table(p);
  check(since > 0, "turns: and the turn has passed over");
  // The second's shot of that first turn is held up on its line and comes in their own turn: made before it began.
  p.say(two, ms + 20, [[since - 5, PRESS, 5, 90, 0, 0]]);
  p.chat(ms + 100, ms + 600, [0, 1], 50);
  check(logs(p)[two]!.length === 0 && table(p).turns === 1, `turns: a shot made before a turn began doesn't open it (${table(p).turns})`);
  p.say(two, ms + 700, [[since + 30, PRESS, 5, 50, 0, 0]]);
  p.chat(ms + 750, ms + 1_100, [0, 1], 50);
  check(logs(p)[two]!.length === 1, "turns: one made in it does");
}
{
  // The phone that made it learns it didn't count, and its copy never differs.
  const p = await pair(toyTurns);
  const other = 1 - table(p).turn;
  const phone = new FieldPhone(toyTurns);
  let seen = 0;
  const hear = (now: number): void => {
    for (; seen < p.mail.length; seen++) if (p.mail[seen]!.seat === other) phone.receive(JSON.stringify(p.mail[seen]!.msg), now + T0);
  };
  hear(0);
  const at = p.at(60);
  phone.input(PRESS, [5, 40], T0 + at);
  const msg = phone.outgoing(T0 + at)!;
  p.raw(other, at, msg);
  for (let ms = at; ms < at + 2_000; ms += 50) {
    p.say(1 - other, ms);
    p.raw(other, ms + 5, phone.outgoing(T0 + ms + 5) ?? { m: "in", e: 0, tk: 0, ev: [] });
    hear(ms + 5);
  }
  check(phone.desyncs === 0 && (phone.settled?.tick ?? 0) > 100, `turns: the phone whose shot didn't count keeps the server's game (${phone.desyncs} differences, tick ${phone.settled?.tick})`);
}

/* A race: a runner who comes in late. */
{
  const race = { level: "normal" as const, deal: sprintDeal(generateSprintLive(5)) };
  const r = Room.of(sprintLiveGame, race, [1, 2, 3]);
  for (const seat of [0, 1]) await r.join(seat, 0);
  r.chat(500, 6_000, [0, 1]);
  r.wake(6_000);
  const at0 = (r.mail.find((m) => m.msg.m === "start")!.msg as { at: number }).at - T0;
  const ms = (tick: number) => at0 + Math.ceil((tick * 1000) / 60);
  r.chat(ms(5), ms(240), [0, 1], 400);
  await r.join(2, ms(300));
  // At once, presses it says it made before it was in.
  const steps = Array.from({ length: 12 }, (_, i) => [275 + i, 1 + (i % 2), 0, 0, 0, 0]);
  r.say(2, ms(300) + 4, steps);
  for (let t = 310; t < 1_560 && !r.host.done; t += 24) for (const seat of [0, 1, 2]) r.say(seat, ms(t) + seat, seat === 2 ? [[t, 1 + ((t / 24) % 2 | 0), 0, 0, 0, 0]] : []);
  r.alarms(ms(1_560), ms(1_800));
  const { record } = r.store.load()!.done!;
  const { moves, logs: runs } = decodeCrowdRecord(record!);
  const entered = moves.find(([, seat]) => seat === 2)![0];
  check(runs[2]!.length > 5 && runs[2]!.every((e) => e.t >= entered), `a race: nothing a runner says they did before they came in is in the record (in on ${entered}, first press ${runs[2]![0]?.t})`);
  const replay = replayCrowdRecord(sprintLiveGame, 5, race, record!);
  check(!replay.flagged && (replay.state as RaceState).lanes[2] !== null, "a race: and the record replays");
}

/* Two lines, one play: identical fingers on swapped lines make the same match, seat for seat. */
{
  const play = async (delays: [number, number]): Promise<unknown> => {
    const p = await pair(rallyLiveGame);
    const mail: { ms: number; seat: number; ev: number[][] }[] = [];
    // Each says where its finger is every 50 ms, and the line holds it up. Both are inside the settling delay.
    for (let i = 0; i < 400; i++)
      for (const seat of [0, 1]) {
        const tick = 6 + i * 3;
        mail.push({ ms: p.at(tick) + delays[seat]!, seat, ev: [[tick, ARCADE_INPUT_DRAG, 20_000 + ((i * 977 + seat * 31_000) % 50_000), 0, 0, 0]] });
      }
    for (const { ms, seat, ev } of mail.sort((a, b) => a.ms - b.ms)) if (!p.host.done) p.say(seat, ms, ev);
    const state = (p.host as unknown as { state: { tick: number } }).state;
    return { points: rallyLiveGame.standing(state as never), logs: logs(p).map((log) => log.filter((e) => e.t < 1_100).map((e) => [e.t, e.a])) };
  };
  const a = await play([15, 110]);
  const b = await play([110, 15]);
  check(same(a, b), "lines: swap a quick line and a slow one inside the settling delay, and the match is the same");
}

/* Lateness is counted, for the record's reader. */
{
  const p = await pair(toyBoards);
  p.chat(3_000, 5_000);
  p.say(0, 5_100, [[20, PRESS, 1, 0, 0, 0]]);
  p.say(0, 5_200, [[Math.floor((2_200 * 60) / 1000), PRESS, 2, 0, 0, 0]]);
  for (let ms = 5_300; ms < 80_000 && !p.host.done; ms += 500) for (const seat of [0, 1]) p.say(seat, ms);
  const settlement = p.host.settlement() as { late?: number[]; record: string | null } | null;
  check(same(settlement?.late, [1, 0]), `lateness: the settlement says whose inputs came too late for their tick (${JSON.stringify(settlement?.late)})`);
  check(!replayFieldRecord(toyBoards, 1, FIELD_SETUP, settlement!.record!).flagged && decodeFieldRecord(settlement!.record!, 2).logs[0]!.length === 2, "lateness: and the record replays with them");
  // Aiming is passed on at most every 45 ms.
  const q = await pair(toyTurns);
  q.chat(3_000, 4_000);
  for (let i = 0; i < 30; i++) q.raw(0, 4_100 + i * 9, { m: "show", d: [i] });
  const shows = q.mail.filter((m) => m.seat === 1 && m.msg.m === "show").length;
  check(shows >= 5 && shows <= 7, `previews: passed on at most every 45 ms (${shows} of 30 in 270 ms)`);
}
check.report();
