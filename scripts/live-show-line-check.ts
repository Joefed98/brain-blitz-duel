/**
 * live-show-line-check: findings 12 and 13 of the live server's audit (docs/live/audit-fixes-dec26.md), on the show channel's
 * simulated network and clock (live-show-sim.ts). Two screens of one player don't take the line from one another; a TV is
 * shown nothing on another TV's code; and what the TV is told is of this game and round, in order, never lost and never old.
 *
 *   bun scripts/live-show-line-check.ts
 */
import { openShowLine } from "../src/lib/live/show/client";
import { REFUSED, ShowHost, type ShowOut, type ShowScreen, type ShowTicket } from "../src/lib/live/show/host";
import type { ShowAnswer, ShowRace, ShowServerMessage } from "../src/lib/live/show/protocol";
import { readShowFeed, showFeedHealth, takeShowMessage } from "../src/lib/live/show/tvFeed";
import type { TvView } from "../src/lib/tv/tv";
import { checker, same } from "./live-field-prove";
import { SIM_ROOM, SIM_SECRET } from "./live-field-sim";
import { SimClock, SimRoom, T0 } from "./live-show-sim";

const check = checker("live-show-line-check");

/* 12. Two screens of one player. */
{
  const clock = new SimClock();
  let holder: { close(code: number): void } | null = null;
  let connects = 0;
  const screen = () => {
    const health: boolean[] = [];
    let tickets = 0;
    const line = openShowLine({
      clock, ticket: async () => (tickets++, { room: SIM_ROOM, ticket: `t${tickets}` }), onMessage: () => {}, onHealth: (h) => health.push(h),
      open: (_room, on) => {
        const me = { close: (code: number) => void clock.setTimeout(() => on.close(code), 5) };
        clock.setTimeout(() => on.open(), 5);
        return {
          send: (text) => {
            if (text === "p") return void clock.setTimeout(() => on.message("q"), 5);
            if (!text.includes("hello")) return;
            connects++;
            if (holder && holder !== me) holder.close(4000);
            holder = me;
            clock.setTimeout(() => on.message(JSON.stringify({ v: 1, m: "tv", on: true, sound: false })), 5);
          },
          close: () => {},
        };
      },
    });
    return { line, health, tickets: () => tickets };
  };
  const first = screen();
  await clock.run(1_000);
  const second = screen();
  await clock.run(120_000);
  check(connects === 2 && second.health.at(-1) === true && first.health.at(-1) === false, `two tabs: the newer one has the line and the older one stops (${connects} connections in two minutes)`);
  (first.line as { again?: () => void }).again?.();
  await clock.run(120_000);
  check(connects === 3 && first.health.at(-1) === true && second.health.at(-1) === false, `and takes it back only when its player does (${connects})`);
  (first.line as { again?: () => void }).again?.();
  await clock.run(5_000);
  check(connects === 3, "a screen that has the line doesn't connect again");
  second.line.stop();
  // A ticket is asked for again once the one it holds is old.
  const before = first.tickets();
  await clock.run(10 * 60_000);
  holder!.close(1006);
  await clock.run(3_000);
  check(first.tickets() === before + 1 && first.health.at(-1) === true, `a line lost after ten minutes comes back on a new ticket (${first.tickets() - before} more)`);
  first.line.stop();
}

/** A host by hand: its room, and an app that says what `codes` and `seats` say. */
function desk(n = 3) {
  const clock = new SimClock();
  const room = new SimRoom(n, clock);
  const host = new ShowHost({ room: SIM_ROOM, secret: SIM_SECRET });
  const desk = {
    clock, room, host, codes: ["ABC234"] as string[], gi: 0, seats: { 1: "ann", 2: "bea", 3: "cat" } as Record<number, string>,
    sent: [] as (ShowOut & { at: number })[], asked: [] as string[],
    put(out: ShowOut[]) { desk.sent.push(...out.map((o) => ({ ...o, at: clock.at }))); },
    /** The app is asked for as long as the host wants it. */
    ask(most = 8): void {
      for (let i = 0; i < most; i++) {
        clock.at += 250;
        if (!host.wants(clock.at)) return;
        const asking = host.asking()!;
        host.asked(clock.at);
        desk.asked.push(asking.code);
        const good = desk.codes.includes(asking.code);
        const answer: ShowAnswer = good ? { ...room.answer(), gi: desk.gi, seats: desk.seats } : { answer: { ok: false, reason: "code" }, lit: false, crowd: null };
        const out = host.answered(answer, clock.at);
        desk.put(out);
        // As the object does: a TV told that its code opens nothing is closed.
        for (const { to, msg } of out) if (msg.m === "end" && to !== "tvs") desk.put(host.leave(to));
      }
    },
    tv: (id: string, code = "ABC234", sound = false) => desk.put(host.join({ id, role: "tv", slot: 0, code, sound })),
    phone: (id: string, slot: number, who = desk.seats[slot]!) => desk.put(host.join({ id, role: "phone", slot, code: "", who, sound: false } as ShowScreen)),
    say: async (id: string, msg: object) => {
      const out = await host.receive(id, JSON.stringify({ v: 1, ...msg }), clock.at);
      if (out !== "flood") desk.put(out);
    },
    /** What one screen was sent. */
    got: (id: string, role: "tvs" | "phones" = "tvs") => desk.sent.filter((o) => o.to === id || o.to === role).map((o) => o.msg),
  };
  return desk;
}
const ms = <M extends ShowServerMessage["m"]>(list: ShowServerMessage[], m: M) => list.filter((g) => g.m === m) as Extract<ShowServerMessage, { m: M }>[];

/* 12. A code that no longer opens the room. */
{
  const d = desk();
  d.room.go("puzzle", 90_000, 2);
  d.room.live = true;
  d.phone("p1", 1);
  d.tv("tv1");
  d.ask();
  check(ms(d.got("tv1"), "view").length === 1, "a TV is shown the room once its code has been asked about");
  d.sent.length = 0;
  d.tv("old", "OLDOLD", true);
  check(d.sent.every((o) => o.to !== "old" && o.msg.m !== "view"), "a TV that joins on another code is shown nothing the room has already");
  await d.say("p1", { m: "live", sc: 40 });
  check(d.sent.every((o) => o.to !== "tvs" && o.to !== "old"), "nor anything live meanwhile");
  check(!ms(d.got("p1", "phones"), "tv").some((m) => m.sound), "and its sound doesn't quieten the phones");
  d.ask();
  check(same(d.sent.filter((o) => o.msg.m === "end").map((o) => o.to), ["old"]), `its code is no good: it alone is told so (${d.sent.filter((o) => o.msg.m === "end").map((o) => o.to).join()})`);
  await d.say("p1", { m: "live", sc: 41 });
  d.clock.at += 600;
  d.put(d.host.held(d.clock.at));
  check(ms(d.got("tv1"), "live").length > 0, "and the TV that was right goes on");

  // The host makes a new code: a TV brings it, and the first TV's is asked about again.
  d.sent.length = 0;
  d.codes = ["NEW234"];
  d.tv("tv2", "NEW234");
  d.ask();
  check(ms(d.got("tv2", "phones"), "view").length === 1, "a new code works for the TV that brings it");
  check(d.sent.some((o) => o.to === "tv1" && o.msg.m === "end"), "and the old code's TV is let go at once, not in half a minute");
}

/* 12. A seat that is somebody else's now. */
{
  const d = desk();
  d.room.go("puzzle", 90_000, 2);
  d.room.live = true;
  d.phone("p1", 1);
  d.phone("p2", 2);
  d.tv("tv1");
  d.ask();
  d.sent.length = 0;
  d.seats = { ...d.seats, 2: "dan" };
  await d.say("p1", { m: "moved", at: "in_progress:puzzle", r: 2, f: false, who: true });
  d.clock.at += 1_500;
  d.ask();
  await d.say("p2", { m: "live", sc: 66 });
  d.clock.at += 600;
  d.put(d.host.held(d.clock.at));
  check(!ms(d.got("tv1"), "live").some((m) => m.s.some(([slot]) => slot === 2)), "a player who has left says nothing for whoever has their seat");
  const seated = (d.host as { seated?: (s: Partial<ShowTicket>) => boolean }).seated?.bind(d.host);
  check(seated?.({ role: "phone", slot: 2, who: "bea" }) === false && seated({ role: "phone", slot: 2, who: "dan" }) === true, `nor can their old ticket take that seat's line (closed ${REFUSED}, so the phone asks for its own)`);
  const { seatMark } = (await import("../src/lib/live/show/app.server")) as { seatMark?: (room: string, user: string) => Promise<string> };
  const [a, b, c] = seatMark ? await Promise.all([seatMark("r1", "u1"), seatMark("r1", "u2"), seatMark("r2", "u1")]) : ["", "", ""];
  check(!!a && new Set([a, b, c]).size === 3 && !a.includes("u1"), "who holds a seat is said without naming an account");
}

/* 13. Scores: the last word arrives, late ones don't, and old ones go. */
{
  const d = desk();
  d.room.go("puzzle", 30_000, 2);
  d.room.live = true;
  d.phone("p1", 1);
  d.phone("p2", 2);
  d.tv("tv1");
  d.ask();
  d.sent.length = 0;
  await d.say("p1", { m: "live", sc: 10 });
  d.clock.at += 100;
  await d.say("p2", { m: "live", sc: 20 });
  d.clock.at += 100;
  await d.say("p1", { m: "live", sc: 30 });
  const wake = d.host.nextWake();
  check(wake !== null && wake - d.clock.at <= 500, "a score held back has a time to go out");
  d.clock.at += 500;
  d.put(d.host.held(d.clock.at));
  const scores = Object.fromEntries(ms(d.got("tv1"), "live").flatMap((m) => m.s.map(([slot, sc]) => [slot, sc])));
  check(same(scores, { 1: 30, 2: 20 }), `so everybody's last score arrives, though nobody speaks again (${JSON.stringify(scores)})`);
  d.sent.length = 0;
  d.clock.at += 600;
  await d.say("p1", { m: "live", sc: 99, r: 1 });
  d.clock.at += 600;
  d.put(d.host.held(d.clock.at));
  check(ms(d.got("tv1"), "live").length === 0, "a score of another round isn't shown in this one");
  await d.say("p1", { m: "live", sc: 31, r: 2 });
  check(ms(d.got("tv1"), "live").length === 1, "this round's is");
  // The round is due to end, and the app is slow to say what came after it.
  d.sent.length = 0;
  d.clock.at = d.room.due! + 2_000;
  await d.say("p1", { m: "live", sc: 55 });
  d.put((d.host.race as (r: ShowRace, now: number) => ShowOut[])({ round: 2, seats: [0], points: [1], places: [1], marks: [], over: false }, d.clock.at));
  check(d.sent.length === 0, `nothing live is shown once the round was due to end (${d.sent.length})`);
}

/* 13. The match's own word. */
{
  const d = desk();
  d.gi = 1;
  d.room.go("puzzle", 90_000, 2);
  Object.assign(d.room, { live: true, crowd: true });
  d.phone("p1", 1);
  d.tv("tv1");
  d.ask();
  d.sent.length = 0;
  const race = (over: Partial<ShowRace>) => d.put((d.host.race as (r: ShowRace, now: number) => ShowOut[])({ gi: 1, tick: 100, round: 2, seats: [0, 1], points: [10, 20], places: [2, 1], marks: [], over: false, ...over }, d.clock.at));
  race({ gi: 0 });
  check(ms(d.got("tv1"), "race").length === 0, "a race of the room's last game isn't shown in this one");
  race({ tick: 160 });
  race({ tick: 100, points: [1, 2] });
  check(same(ms(d.got("tv1"), "race").map((m) => m.tick), [160]), `an update that lands late doesn't replace a newer one (${ms(d.got("tv1"), "race").map((m) => m.tick).join()})`);
  await d.say("p1", { m: "live", sc: 150 });
  d.clock.at += 600;
  d.put(d.host.held(d.clock.at));
  check(ms(d.got("tv1"), "live").length === 0, "in a match on one field the match says how it stands, never a phone");
}

/* 13. The TV's own store. */
{
  const view = (over: Partial<TvView>) => ({ v: 1, m: "view", crowd: null, view: { ok: true, phase: "puzzle", round: 2, live: { topic: "t" }, players: [1, 2].map((slot) => ({ slot, finished: false })), ...over } }) as unknown as ShowServerMessage;
  const race = (over: object) => ({ v: 1, m: "race", gi: 0, tick: 100, round: 2, seats: [0, 1], points: [10, 20], places: [2, 1], marks: [], over: false, ...over }) as unknown as ShowServerMessage;
  showFeedHealth(true);
  takeShowMessage(view({}), T0);
  takeShowMessage(race({ tick: 200 }), T0);
  takeShowMessage(race({ tick: 100, points: [1, 1] }), T0);
  check(same(readShowFeed().race?.points, [10, 20]), "the TV keeps the newer of two");
  takeShowMessage(race({ round: 1, tick: 900 }), T0);
  check(readShowFeed().race?.round === 2, "and none of another round");
  takeShowMessage({ v: 1, m: "live", s: [[1, 40, 5]] }, T0);
  check(same(readShowFeed().scores, { 1: 40 }), "a score is up");
  await Bun.sleep(2_800);
  check(same(readShowFeed().scores, {}) && same(readShowFeed().risks, {}) && readShowFeed().race === null, "and goes by itself when nothing more is heard");
  takeShowMessage(view({ phase: "reveal", live: null }), T0 + 5_000);
  takeShowMessage({ v: 1, m: "live", s: [[1, 41]] }, T0 + 5_100);
  check(same(readShowFeed().scores, {}), "one that comes after the round doesn't come up over the results");
  showFeedHealth(false);
}
check.report();
process.exit(0);
