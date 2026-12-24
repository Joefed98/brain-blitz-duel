/**
 * live-show-check (docs/live/server-plan.md section 13): a room's show channel, on a simulated network and clock
 * (live-show-sim.ts). The server, the TV's and the phones' code are the real ones; the room is scripted.
 *
 *  1. Messages and tickets are read strictly.
 *  2. A 45-minute show at 3, 8 and 16 players: the TV sees every phase within a second, and what it costs is what the plan says.
 *  3. What must stay off the TV does: a dark last round, a puzzle's points, a finished player's, a score over the game's most, a
 *     forged, old, borrowed or repeated reaction, another round's race.
 *  4. A TV that drops, goes quiet, or whose server restarts or sleeps, comes back to the whole view, and the phones know.
 *  5. The app not answering lets the TV go; a closed code ends it; a bad ticket is asked for again, a "not here" is not.
 *  6. A tampered phone can't make the app be asked more than once a second, nor can a room with no TV make it be asked at all.
 *
 *   bun scripts/live-show-check.ts
 */
import { verifyShowTicket, readShowClient, SHOW_ASK_FAILS } from "../src/lib/live/show/host";
import { openShowLine } from "../src/lib/live/show/client";
import { readShowMessage, SHOW_RETRY_MS, SHOW_SILENT_MS, type ShowServerMessage } from "../src/lib/live/show/protocol";
import { EMPTY_FEED, readShowFeed, showFeedHealth, takeShowMessage } from "../src/lib/live/show/tvFeed";
import { checker, same } from "./live-field-prove";
import { SIM_ROOM, SIM_SECRET } from "./live-field-sim";
import { receiptToken, showToken, SimClock, simShow, T0 } from "./live-show-sim";

const check = checker("live-show-check");
type Got = { at: number; msg: ShowServerMessage }[];
const of = <M extends ShowServerMessage["m"]>(got: Got, m: M) => got.flatMap((g) => (g.msg.m === m ? [{ at: g.at, msg: g.msg as Extract<ShowServerMessage, { m: M }> }] : []));

/* 1. Messages and tickets */
{
  const bad = ["", "[]", "null", "{}", '{"v":2,"m":"hello","ticket":"x"}', '{"v":1,"m":"live","sc":-1}', '{"v":1,"m":"live","sc":1.5}', '{"v":1,"m":"live","sc":5,"mo":"m9"}', '{"v":1,"m":"live","sc":5,"rk":-2}', '{"v":1,"m":"moved","at":3,"r":1}', '{"v":1,"m":"moved","at":"x","r":-1}', '{"v":1,"m":"react"}', '{"v":1,"m":"view"}', "x".repeat(5_000)];
  check(bad.every((raw) => readShowClient(raw) === null) && readShowClient(new ArrayBuffer(4)) === null, "no malformed message is read");
  check(same(readShowClient('{"v":1,"m":"live","sc":12,"rk":3,"mo":"m3","x":1}'), { v: 1, m: "live", sc: 12, rk: 3, mo: "m3" }), "a good one is, without what doesn't belong");
  check(readShowMessage("nonsense") === null && readShowMessage('{"v":2,"m":"tv"}') === null, "nor does a screen read nonsense");
  const good = await verifyShowTicket(await showToken({ slot: 4 }), SIM_ROOM, SIM_SECRET, T0);
  check(good?.slot === 4 && good.role === "phone", "a ticket says whose it is");
  const refused = [
    [await showToken({ slot: 4 }, "another-secret-another-secret-another"), "a forged ticket"], [await showToken({ slot: 0 }), "a phone with no seat"], [await showToken({ slot: 17 }), "a seat too many"],
    [await showToken({ role: "tv", slot: 3 }), "a TV with a seat"], [await showToken({ room: "0".repeat(8) }), "another room's"], [await showToken({ exp: T0 }), "an old one"], [await receiptToken({}), "a reaction's receipt"], ["x.y", "nonsense"],
  ] as const;
  for (const [token, what] of refused) check((await verifyShowTicket(token, SIM_ROOM, SIM_SECRET, T0)) === null, `refused as a ticket: ${what}`);
}

/* 2. The show, 45 minutes: 12 rounds, every one an arcade game with live scores (the most there can be) */
for (const n of [3, 8, 16]) {
  const s = await simShow(n, n);
  const { clock, room, show, phones, seen, below } = s;
  const tv = await s.bringTv();
  await clock.run(1_000);
  // The heartbeat says a TV is here, and the phones open their lines.
  seen();
  await clock.run(9_000);
  const late: number[] = [];
  let expected = 0;
  const step = async (phase: string, ms: number, round: number, during?: (into: number) => void | Promise<void>): Promise<void> => {
    room.go(phase, ms, round);
    if (phase === "puzzle") room.live = true;
    const at = clock.at;
    seen();
    expected++;
    for (let into = 0; into < ms; into += 250) {
      await during?.(into);
      await clock.run(250);
    }
    const first = of(tv.got, "view").find((v) => v.msg.view.phase === phase && v.msg.view.round === round);
    late.push(first ? first.at - at : Infinity);
  };
  const reacted = { sent: 0 };
  for (let round = 1; round <= 12; round++) {
    await step("round_title", 5_000, round);
    await step("intro", 20_000, round);
    const ends = new Map(phones.map((p) => [p.slot, 60_000 + below(110) * 250]));
    const scores = phones.map(() => 0);
    await step("puzzle", 90_000, round, (into) => {
      for (const [i, p] of phones.entries()) {
        const end = ends.get(p.slot)!;
        if (into === end) {
          room.finished.add(p.slot);
          seen();
        }
        if (into >= end) continue;
        if (below(8) === 0) scores[i] = Math.min(200, scores[i]! + below(6));
        p.show.live(scores[i]!, null);
        if (into === 30_000 && i % 4 === 0) p.show.moment("m3");
      }
    });
    await step("reveal", 10_000, round);
    await step("result", 50_000, round, async (into) => {
      if (into % 5_000 !== 0) return;
      const p = phones[below(n)]!;
      reacted.sent++;
      p.show.react(await receiptToken({ slot: p.slot, at: clock.at }));
    });
    await step("standings", 49_000, round);
  }
  const { counts } = show;
  const minutes = (clock.at - T0) / 60_000;
  const worst = Math.max(...late);
  check(late.length === expected && worst < 1_000, `${n} players: the TV showed each of ${expected} phases within a second of it beginning (slowest ${worst} ms)`);
  check(tv.wires.length === 1 && same(tv.health, [true]), `${n} players: on one connection`);
  check(of(tv.got, "react").length === reacted.sent && of(tv.got, "moment").length === 12 * Math.ceil(n / 4), `${n} players: reactions and moments arrived (${of(tv.got, "react").length} of ${reacted.sent}, ${of(tv.got, "moment").length})`);
  check(counts.busiest <= 8 && counts.busiestChars <= 16_000 && counts.worst <= 5_000, `${n} players: never too much for a cheap TV (${counts.busiest} messages and ${counts.busiestChars} characters in the busiest second, the largest ${counts.worst})`);
  const seconds = minutes * 60;
  const billed = Math.ceil((counts.in + counts.pings + n + 1) / 20);
  const cost = (billed * 0.15) / 1e6 + (seconds * 0.125 * 12.5) / 1e6;
  check(counts.asks < 700 && counts.in < 20_000 && cost < 0.006, `${n} players: it costs what the plan says (${counts.asks} asks, ${counts.in} messages in, $${cost.toFixed(4)})`);
  check.note(`${n} players, ${minutes.toFixed(0)} min: ${counts.asks} asks (${Math.ceil(seconds / 2)} by polling); ${counts.in} messages and ${counts.pings} pings in, ${billed} billed; ${counts.out} to the TV, ${(counts.out / seconds).toFixed(2)} a second and ${(counts.chars / seconds / 1000).toFixed(2)} KB a second, ${counts.views} of them views, the largest ${(counts.worst / 1000).toFixed(1)} KB; phases on the TV after ${Math.round(late.reduce((a, b) => a + b) / late.length)} ms (slowest ${worst}); host ${counts.hostMs.toFixed(0)} ms; at most $${cost.toFixed(4)}`);
}

/** Four players in the middle of a round with live scores, and a TV. */
async function midRound(tvOver: Parameters<Awaited<ReturnType<typeof simShow>>["bringTv"]>[1] = {}) {
  const s = await simShow(4, 7);
  s.room.go("puzzle", 90_000, 2);
  s.room.live = true;
  s.seen();
  const tv = await s.bringTv({}, tvOver);
  await s.clock.run(2_000);
  return { ...s, tv };
}

/* 3. What stays off the TV */
{
  const s = await midRound();
  const { clock, room, phones, show, tv } = s;
  const [one, two, three, four] = phones as [(typeof phones)[0], (typeof phones)[0], (typeof phones)[0], (typeof phones)[0]];
  const live = () => of(tv.got, "live").flatMap((l) => l.msg.s);
  one.show.live(50, 12);
  await clock.run(1_500);
  check(same(live(), [[1, 50, 12]]), `a live score and what is at risk arrive (${JSON.stringify(live())})`);
  two.show.live(201, null);
  room.finished.add(3);
  s.seen();
  await clock.run(1_500);
  three.show.live(90, null);
  await clock.run(1_500);
  check(live().every(([slot]) => slot === 1), "neither a score over the game's most nor a finished player's is shown");
  room.live = false;
  four.show.moved({ at: "in_progress:puzzle", r: 2, f: true, who: "" });
  await clock.run(1_500);
  const before = live().length;
  one.show.live(60, null);
  one.show.moment("m4");
  await clock.run(1_500);
  check(live().length === before && of(tv.got, "moment").length === 0, "nothing live is shown in a game without live scores (a puzzle)");
  const reactions = () => of(tv.got, "react").length;
  const say = async (over: Parameters<typeof receiptToken>[0], secret?: string) => {
    one.show.react(await receiptToken({ at: clock.at, ...over }, secret));
    await clock.run(1_200);
  };
  await say({}, "another-secret-another-secret-another");
  await say({ slot: 2 });
  await say({ room: "someone-elses" });
  await say({ at: clock.at - 60_000 });
  await say({ at: clock.at + 60_000 });
  one.show.react(await showToken({ slot: 1 }));
  await clock.run(1_200);
  check(reactions() === 0, "no forged, borrowed, old or future reaction is shown, nor a ticket as one");
  const once = await receiptToken({ at: clock.at });
  one.show.react(once);
  await clock.run(1_200);
  one.show.react(once);
  await clock.run(1_200);
  check(reactions() === 1 && of(tv.got, "react")[0]!.msg.code === "🔥", `a real one is, once (${reactions()})`);
  const race = { seats: [0, 1], points: [10, 20], places: [2, 1], marks: [0, 0], over: false };
  show.deliver(show.host.race({ round: 1, ...race }));
  await clock.run(200);
  check(of(tv.got, "race").length === 0, "another round's race isn't shown");
  show.deliver(show.host.race({ round: 2, ...race }));
  await clock.run(200);
  check(of(tv.got, "race").length === 1, "this round's is");
  const other = show.connect({ open: () => other.send(JSON.stringify({ v: 1, m: "hello", ticket: "x" })), message: () => {}, close: (code) => (closed = code) });
  let closed = 0;
  await clock.run(500);
  check(closed === 4401 && !other.pipe.up, "a connection without a ticket is closed");
}
{
  const s = await simShow(4, 8);
  Object.assign(s.room, { lit: false, crowd: true });
  s.room.go("puzzle", 90_000, 12);
  s.room.live = true;
  s.seen();
  const tv = await s.bringTv();
  await s.clock.run(2_000);
  s.phones[0]!.show.live(70, null);
  s.phones[0]!.show.moment("m3");
  s.show.deliver(s.show.host.race({ round: 12, seats: [0], points: [1], places: [1], marks: [], over: false }));
  await s.clock.run(2_000);
  check(of(tv.got, "view").length >= 1 && of(tv.got, "view").every((v) => v.msg.crowd === null) && !["live", "moment", "race"].some((m) => tv.got.some((g) => g.msg.m === m)), "a dark last round shows nothing live, whoever sends it");
}
{
  const s = await midRound();
  s.room.crowd = true;
  s.phones[0]!.show.moved({ at: "in_progress:puzzle", r: 2, f: false, who: "new" });
  await s.clock.run(2_000);
  const views = () => of(s.tv.got, "view");
  const n = views().length;
  check(views().at(-1)!.msg.crowd?.startsWith("ticket") === true, "the TV is handed its ticket to the round's match");
  await s.clock.run(65_000);
  check(s.room.signed >= 3 && views().length === n, `and an unchanged view isn't sent again because the ticket was signed anew (${s.room.signed} signed)`);
}

/* The TV's store */
{
  const view = (over: object) => ({ v: 1, m: "view", crowd: null, view: { ok: true, round: 2, live: { topic: "t" }, players: [1, 2].map((slot) => ({ slot, finished: false })), ...over } }) as unknown as ShowServerMessage;
  showFeedHealth(true);
  takeShowMessage(view({}), 0);
  takeShowMessage({ v: 1, m: "live", s: [[1, 40, 5], [2, 30]] }, 1_000);
  check(same([readShowFeed().scores, readShowFeed().risks], [{ 1: 40, 2: 30 }, { 1: 5 }]), "the TV keeps each player's newest score and risk");
  takeShowMessage({ v: 1, m: "live", s: [[1, 44]] }, 4_000);
  check(same([readShowFeed().scores, readShowFeed().risks], [{ 1: 44 }, {}]), "one not heard from for a while goes, as does a risk that has passed");
  takeShowMessage(view({ players: [{ slot: 1, finished: true }, { slot: 2, finished: false }] }), 4_100);
  check(same(readShowFeed().scores, {}), "a finished player's score goes until the results");
  takeShowMessage({ v: 1, m: "react", slot: 1, code: "🔥" }, 4_200);
  takeShowMessage({ v: 1, m: "moment", slot: 2, mo: "m3" }, 4_300);
  check(same(readShowFeed().news.map((x) => x.what), [{ reaction: "🔥" }, { moment: "m3" }]), "news is kept in order");
  check(same(takeShowMessage({ v: 1, m: "end", reason: "ended" }, 5_000), { ok: false, reason: "ended" }), "an end is told as the page's own refusal");
  showFeedHealth(false);
  check(readShowFeed() === EMPTY_FEED, "and all of it goes when the line does");
}

/* 4. Drops */
{
  const s = await midRound();
  const { clock, room, phones, show, tv, seen } = s;
  check(phones.every((p) => p.told.at(-1)?.on === true && p.told.at(-1)?.sound === false), "the phones know a TV is here, its sound off");
  tv.line.send({ v: 1, m: "sound", on: true });
  await clock.run(200);
  check(phones.every((p) => p.told.at(-1)?.sound === true), "and its sound on, as it is switched on");
  const joins = () => of(tv.got, "view");
  tv.wires.at(-1)!.pipe.tell.close(1006);
  tv.wires.at(-1)!.close();
  const from = clock.at;
  await clock.run(300);
  check(phones.every((p) => p.told.at(-1)?.on === false) && tv.health.at(-1) === false, "a TV that drops: the phones take over within 300 ms, and the TV knows");
  room.go("reveal", 10_000);
  seen();
  await clock.run(1_000);
  const back = joins().at(-1)!;
  check(tv.health.at(-1) === true && back.at - from <= SHOW_RETRY_MS[0]! + 200 && joins().some((v) => v.at > from && v.msg.view.phase === "reveal"), `it is back in ${back.at - from} ms with the room as it now is`);
  check(phones.every((p) => p.told.at(-1)?.on === true), "and the phones know");

  // The network goes quiet without a word.
  const wire = tv.wires.at(-1)!;
  wire.pipe.dead = true;
  const n = tv.wires.length;
  await clock.run(SHOW_SILENT_MS + 12_000);
  check(tv.wires.length === n + 1 && tv.health.at(-1) === true, `a dead line that nobody closed: the TV found out itself and came back`);
  check(show.pipes.filter((p) => p.up && p.screen?.role === "tv").length === 1, "and the server let the old one go");

  // The server restarts for three seconds.
  show.restart(3_000);
  await clock.run(300);
  check(phones.every((p) => p.told.at(-1) === null) && tv.health.at(-1) === false, "a restart: every phone knows it doesn't know");
  room.go("result", 50_000);
  seen();
  await clock.run(12_000);
  check(tv.health.at(-1) === true && joins().at(-1)!.msg.view.phase === "result" && phones.every((p) => p.told.at(-1)?.on === true), "and all are back within 12 seconds, on the room as it is");

  // Asleep and woken: the same sockets, an empty memory.
  const wires = tv.wires.length;
  show.sleep();
  room.go("standings", 20_000);
  seen();
  await clock.run(1_500);
  check(tv.wires.length === wires && joins().at(-1)!.msg.view.phase === "standings", "an object that slept and forgot asks the app again, on the same connections");
}

/* 5. The app and the ticket */
{
  const s = await midRound();
  const { clock, room, tv, seen, show } = s;
  room.down = true;
  room.go("reveal", 10_000);
  seen();
  const from = clock.at;
  await clock.run(12_000);
  const let_go = tv.health.lastIndexOf(false);
  check(let_go > 0 && tv.health.at(-1) === false, `the app not answering ${SHOW_ASK_FAILS} times lets the TV go, to ask for itself`);
  const asks = show.counts.asks;
  await clock.run(20_000);
  check(show.counts.asks - asks <= 12, `it isn't hammered while it is down (${show.counts.asks - asks} asks in 20 s)`);
  room.down = false;
  await clock.run(12_000);
  check(tv.health.at(-1) === true && of(tv.got, "view").at(-1)!.msg.view.phase === "reveal", `and the TV is back once it answers (${clock.at - from} ms on)`);
  room.gone = "ended";
  s.phones[0]!.show.moved({ at: "finished:finished", r: 2, f: false, who: "" });
  await clock.run(3_000);
  const wires = tv.wires.length;
  await clock.run(60_000);
  check(same(of(tv.got, "end").map((e) => e.msg.reason), ["ended"]) && tv.wires.length === wires, "a closed room tells the TV once, which doesn't come back");
}
{
  const clock = new SimClock();
  const answers: ("off" | null | { room: string; ticket: string })[] = [null, null, { room: SIM_ROOM, ticket: "stale" }, { room: SIM_ROOM, ticket: "fresh" }, "off"];
  const opened: string[] = [];
  let asked = 0;
  const line = openShowLine({
    clock, ticket: async () => answers[asked++]!, onMessage: () => {}, onHealth: () => {},
    open: (_room, on) => {
      clock.setTimeout(() => on.open(), 5);
      return { send: (t) => { if (t.includes("ticket")) { opened.push(JSON.parse(t).ticket); clock.setTimeout(() => on.close(4401), 5); } }, close: () => {} };
    },
  });
  await clock.run(60_000);
  check(same(opened, ["stale", "fresh"]) && asked === 5, `no ticket yet: asked again; a refused one: another; "off": never again (${opened.join()}, ${asked})`);
  line.stop();
}

/* 6. Asks */
{
  const s = await midRound();
  const { clock, show, phones } = s;
  await clock.run(3_000);
  const asks = show.counts.asks;
  for (let i = 0; i < 100; i++) {
    phones[0]!.show.moved({ at: `in_progress:made-up-${i}`, r: i, f: i % 2 === 0, who: `${i}` });
    await clock.run(100);
  }
  check(show.counts.asks - asks <= 12, `a phone that says "moved" ten times a second gets ${show.counts.asks - asks} asks in 10 s`);
  const wire = phones[1]!.wire!;
  for (let i = 0; i < 40; i++) wire.send(JSON.stringify({ v: 1, m: "live", sc: i }));
  await clock.run(200);
  check(!wire.pipe.up, "and one that floods is closed");
}
{
  const s = await simShow(5, 3);
  for (let i = 0; i < 20; i++) {
    s.room.go(i % 2 ? "puzzle" : "result", 30_000, i);
    s.seen();
    for (const p of s.phones) p.show.live(i, null);
    await s.clock.run(5_000);
  }
  check(s.show.counts.asks === 0 && s.show.counts.in === 5, `a room with no TV asks the app nothing, and its phones say only hello (${s.show.counts.asks}, ${s.show.counts.in})`);
}
check.report();
process.exit(0);
