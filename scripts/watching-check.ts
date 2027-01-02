/**
 * watching-check (2 Jan 2027, docs/rooms-tv-jan2.md): watching a player's own screen, without a browser. What it looks like is
 * watching-board-check's (every puzzle's board) and the page's own shots.
 *
 *  1. Words: the order of the tabs, the gap line, the bar, the clock.
 *  2. The wire: a packet is checked whole, or dropped.
 *  3. Nothing is asked of a phone nobody is looking at; and an arcade game streamed over a poor line ends in the player's own state,
 *     never past the news, never backwards, a fifth of a second or so behind.
 *  4. Every active game can be watched, one way or the other.
 *  5. On a real database: who may look, and when; what a friend's page is told; that the topics hold to the same.
 *
 *   bun scripts/watching-check.ts
 */
import { readdirSync, readFileSync } from "node:fs";

import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { setCheckOverride } from "../src/lib/checkOverride";
import { ACTIVE_PUZZLE_TYPES, puzzleDef } from "../src/lib/duel/catalogue";
import { readStageValues } from "../src/lib/duel/stageState";
import type { PuzzleData } from "../src/lib/duel/types";
import type { ChannelLike, ChannelOpener, LiveClock } from "../src/lib/live/liveChannel";
import type { FollowLog } from "../src/lib/live/follow/log";
import { FollowSim } from "../src/lib/live/follow/watch";
import { LookFeed, type LookAnswer } from "../src/lib/live/look/feed";
import { noteFor, seatsToLookAt } from "../src/lib/live/look/page";
import { startLookStream } from "../src/lib/live/look/stream";
import { clockText, gapLine, lookOrder, tugAt, type LookRow } from "../src/lib/live/look/table";
import { decodeAsk, decodeLook, LOOK_ASK_MS, LOOK_MS, lookEveryMs } from "../src/lib/live/look/wire";
import type { LookRoomAnswer } from "../src/lib/live/look/view";
import { watchedAs } from "../src/lib/live/look/boards";
import { lobby, roomCheck, uid, withRoomHarness } from "./room-checks-lib";

const t = roomCheck("watching-check", "Watching: only who may, only a round being played, nothing asked of a phone nobody looks at, and the player's own game a moment behind.");
const { check, section } = t;
const say = (line: string) => void process.stdout.write(`  ${line}\n`);

/* ------------------------------------------------------------ 1. words */
{
  const row = (slot: number, name: string, value: number | null, more: Partial<LookRow> = {}): LookRow => ({ slot, name, value, finished: false, me: false, ...more });
  const two = [row(1, "Priya", 41), row(2, "Kez", 34)];
  check(gapLine(two, 1, "") === "1st, 7 ahead" && gapLine(two, 2, "") === "2nd, 7 behind Priya", "the gap, from each side");
  check(gapLine([row(1, "Priya", 41), row(2, "Kez", 41)], 2, "") === "2nd, level with Priya" || gapLine([row(1, "Priya", 41), row(2, "Kez", 41)], 2, "").includes("level with Priya"), "level is said as level");
  check(gapLine([row(1, "You", 41, { me: true }), row(2, "Kez", 30)], 2, "") === "2nd, 11 behind you", "you are you");
  const hidden = [row(1, "Priya", 41), row(2, "Kez", 34), row(3, "Sam", null, { finished: true })];
  check(gapLine(hidden, 2, "") === "7 behind Priya", "no place is claimed while somebody's score is still closed");
  check(gapLine(hidden, 3, "") === "", "and nothing is said of a finished player's");
  check(gapLine([row(1, "Priya", 62), row(2, "Kez", 50)], 2, "%") === "2nd, 12% behind Priya", "a puzzle in per cent");
  check(lookOrder([row(3, "c", null), row(4, "d", null, { finished: true }), row(1, "a", 5), row(2, "b", 9)]).map((r) => r.slot).join() === "2,1,3,4", "highest first, finished last");
  const bars = [[0, 0], [41, 34], [200, 0], [0, 200], [null, 4]].map(([a, b]) => tugAt(a!, b!, ""));
  check(bars[0] === 50 && bars[1] === 71 && bars[2] === 84 && bars[3] === 16 && bars[4] === 50, `the bar leans to the leader and never fills (${bars.join(", ")})`);
  check(clockText(61_200) === "1:02" && clockText(-5) === "0:00", "the clock");
  const notes = (["off", "closed", "friends", "dark", "playing"] as LookAnswer[]).map(noteFor);
  check(notes.every((n) => n !== null && !/…|error|invalid/i.test(n)) && noteFor("ok") === null && noteFor("busy") === null && noteFor("wait") === null, "every refusal has plain words, and a hiccup has none");
  const people = Array.from({ length: 6 }, (_, i) => ({ slot: i + 1, finished: i === 0 }));
  check(seatsToLookAt(people.slice(0, 4), 1, 3).join() === "2,3,4" && seatsToLookAt(people, 1, 3).join() === "3", "up to three are kept ready to switch to; in a crowd, just the one on screen");
}

/* ------------------------------------------------------------ 2. the wire */
{
  check(decodeAsk({ look: 1, n: 2, fresh: true, ms: 14_000 })?.n === 2, "the server's word is read");
  for (const bad of [null, {}, { look: 2, n: 1, ms: 5 }, { look: 1, n: 0, ms: 5 }, { look: 1, n: 1, ms: 1e9 }, { look: 1, n: 1.5, ms: 5 }]) check(decodeAsk(bad) === null, `and nothing else: ${JSON.stringify(bad)}`);
  const good = { k: "2", sc: 40, far: 500, b: { r: 3, f: 1, v: { a: "1" } } };
  check(JSON.stringify(decodeLook(good, "2")) === JSON.stringify(good), "a good packet is kept whole");
  for (const [bad, why] of [
    [{ ...good, k: "3" }, "another seat"],
    [{ ...good, sc: -1 }, "a score below 0"],
    [{ ...good, far: 1001 }, "further than done"],
    [{ ...good, b: { r: 3, f: 1, v: { a: 1 } } }, "a board of anything but text"],
    [{ ...good, b: { r: 3, f: 1, v: { a: "x".repeat(50_000) } } }, "a board too big"],
    [{ ...good, a: { k: "2" } }, "a broken log"],
  ] as const) check(decodeLook(bad, "2") === null, `dropped: ${why}`);
  check(!("extra" in (decodeLook({ ...good, extra: 1 }, "2") ?? {})), "what isn't known isn't carried");
}

/* ------------------------------------------------------------ 3. a line between two phones */
/** A clock that only moves when told, and a network with delay, jitter and loss, off one fixed stream of numbers. */
function world(seed: number, line: { delay: number; jitter: number; loss: number }) {
  let now = 0;
  let id = 0;
  let s = seed;
  const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  const jobs = new Map<number, { at: number; run: () => void }>();
  const clock: LiveClock = {
    now: () => now,
    setTimeout: (run, ms) => (jobs.set(++id, { at: now + Math.max(0, ms), run }), id),
    clearTimeout: (h) => void jobs.delete(h as number),
  };
  const rooms = new Map<string, Set<{ cb: (m: { payload?: unknown }) => void }>>();
  const sends: { at: number; topic: string; bytes: number }[] = [];
  const deliver = (topic: string, payload: unknown, from?: object) => {
    for (const l of rooms.get(topic) ?? [])
      if (l !== from && rnd() >= line.loss) {
        const wire = JSON.stringify(payload);
        clock.setTimeout(() => l.cb({ payload: JSON.parse(wire) }), line.delay + rnd() * line.jitter);
      }
  };
  const opener = (): ChannelOpener => {
    const mine = new Map<ChannelLike, [string, { cb: (m: { payload?: unknown }) => void }]>();
    return {
      open: (topic) => {
        const l = { cb: (_: { payload?: unknown }) => undefined as void };
        const ch: ChannelLike = {
          on: (_type, _filter, cb) => ((l.cb = cb), ch),
          subscribe: (cb) => {
            if (!rooms.has(topic)) rooms.set(topic, new Set());
            clock.setTimeout(() => (rooms.get(topic)!.add(l), cb?.("SUBSCRIBED")), line.delay);
          },
          send: async (m) => {
            sends.push({ at: now, topic, bytes: JSON.stringify(m.payload).length });
            deliver(topic, m.payload, l);
            return "ok";
          },
        };
        mine.set(ch, [topic, l]);
        return ch;
      },
      close: (ch) => {
        const [topic, l] = mine.get(ch)!;
        rooms.get(topic)?.delete(l);
      },
    };
  };
  /** Runs the clock on, letting answers that were awaited land. */
  const run = async (until: number) => {
    await new Promise((done) => setImmediate(done));
    for (;;) {
      let next: [number, { at: number; run: () => void }] | null = null;
      for (const job of jobs) if (!next || job[1].at < next[1].at) next = job;
      if (!next || next[1].at > until) break;
      jobs.delete(next[0]);
      now = Math.max(now, next[1].at);
      next[1].run();
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    }
    now = until;
  };
  return { clock, opener, run, sends, deliver, jobs, now: () => now };
}

const ROOM = "11111111-2222-4333-8444-555555555555";
const TOPIC = `room-look-${ROOM}:2:2`;
const demo = (type: string) => JSON.parse(readFileSync(`scripts/fixtures/staged-demos/${type}.json`, "utf8")) as { puzzle: PuzzleData };

await section("nobody looking", async () => {
  const w = world(5, { delay: 40, jitter: 0, loss: 0 });
  let reads = 0;
  const count = <T,>(v: T) => () => (reads++, v);
  const stop = startLookStream(
    { roomId: ROOM, round: 2, seat: 2, arcade: false },
    { opener: w.opener(), clock: w.clock, serverNow: w.clock.now, readLog: count(null), readBoard: count({ a: "1" }), readScore: count(1), readFar: count(0.5) },
  );
  await w.run(90_000);
  check(w.sends.length === 0 && reads === 0 && w.jobs.size === 0, `a phone nobody looks at sends nothing, reads nothing and runs no timer (${w.sends.length} sent, ${reads} read, ${w.jobs.size} timers)`);
  w.deliver(TOPIC, { look: 1, n: 1, fresh: true, ms: LOOK_MS });
  await w.run(90_000 + LOOK_MS + 2_000);
  const during = w.sends.length;
  check(during >= 3 && during <= 6, `a still board is only sent again every few seconds (${during} in ${LOOK_MS / 1000} s)`);
  await w.run(200_000);
  check(w.sends.length === during && w.jobs.size === 0, "and when they stop looking it stops, by itself");
  stop();
  check(w.sends.length === during, "its round ending then says nothing");
});

await section("a puzzle's board", async () => {
  for (const [name, line] of [["a good line", { delay: 40, jitter: 20, loss: 0 }], ["a poor one", { delay: 120, jitter: 260, loss: 0.15 }]] as const) {
    const w = world(11, line);
    const key = `check-${name}`;
    const board: Record<string, string> = { cells: "[]", pick: "null" };
    const phone = w.opener();
    const stop = startLookStream({ roomId: ROOM, round: 2, seat: 2, arcade: false }, { opener: phone, clock: w.clock, serverNow: w.clock.now, readLog: () => null, readBoard: () => ({ ...board }), readScore: () => null, readFar: () => 0.25 });
    const changedAt: number[] = [];
    const late: number[] = [];
    const feed = new LookFeed(
      { roomId: ROOM, round: 2, puzzle: demo("queens").puzzle, arcade: false },
      { opener: w.opener(), clock: w.clock, onChange: () => undefined, ask: async (_seats, fresh) => (w.deliver(TOPIC, { look: 1, n: 1, fresh, ms: LOOK_MS }), "ok") },
    );
    await w.run(1_000);
    feed.want([2]);
    await w.run(3_000);
    const seat = () => feed.seats.get(2)!;
    const shown = () => readStageValues(seat().boardKey);
    const cells: number[] = [];
    for (let i = 0; i < 40; i++) {
      cells.push(i);
      board["cells"] = JSON.stringify(cells);
      board["pick"] = String(i % 2 ? null : i);
      changedAt.push(w.now());
      const want = JSON.stringify(board);
      const from = w.now();
      while (w.now() < from + 700) {
        await w.run(w.now() + 20);
        const s = shown();
        if (JSON.stringify({ cells: s["cells"], pick: s["pick"] }) === want) {
          late.push(w.now() - from);
          break;
        }
      }
      await w.run(from + 700);
    }
    await w.run(w.now() + 5_000);
    const end = shown();
    check(end["cells"] === board["cells"] && end["pick"] === board["pick"] && seat().far === 0.25, `${name}: the watcher ends on the player's own board`);
    late.sort((a, b) => a - b);
    const mid = late[Math.floor(late.length / 2)] ?? Infinity;
    const shareKept = late.length / 40;
    check(mid <= (line.loss ? 600 : 300) && shareKept >= (line.loss ? 0.5 : 1), `${name}: a touch is seen in ${mid} ms (${late.length} of 40 before the next)`);
    say(`${name}: a puzzle's touch is seen in ${mid} ms, half the time or better; ${(w.sends.filter((s) => s.topic === TOPIC).reduce((sum, s) => sum + s.bytes, 0) / 1000 / 28).toFixed(2)} kB a second`);
    feed.stop();
    stop();
  }
});

await section("an arcade game", async () => {
  const { decodeInputEvents } = await import("../src/lib/arcade/engine");
  const { parseRun } = await import("../src/lib/replay/steppers");
  const runs = (JSON.parse(readFileSync("scripts/fixtures/replay-runs.json", "utf8")) as { runs: { type: string; puzzle: PuzzleData; answer: string }[] }).runs;
  const run = runs.filter((r) => r.type === "breaker").at(-1)!;
  const events = decodeInputEvents(parseRun(run.answer).inputField) as ArcadeInputEvent[];
  for (const [name, line, most] of [["a good line", { delay: 40, jitter: 20, loss: 0 }, 400], ["a poor one", { delay: 120, jitter: 260, loss: 0.1 }, 1_400]] as const) {
    const w = world(23, line);
    const tickNow = () => Math.floor((w.now() * 60) / 1_000);
    const readLog = (): FollowLog => ({ tick: tickNow(), events: events.filter((e) => e.t <= tickNow()) });
    const stop = startLookStream({ roomId: ROOM, round: 2, seat: 2, arcade: true }, { opener: w.opener(), clock: w.clock, serverNow: w.clock.now, readLog, readBoard: () => ({}), readScore: () => null, readFar: () => null });
    const feed = new LookFeed(
      { roomId: ROOM, round: 2, puzzle: run.puzzle, arcade: true },
      { opener: w.opener(), clock: w.clock, onChange: () => undefined, ask: async (_seats, fresh) => (w.deliver(TOPIC, { look: 1, n: 1, fresh, ms: LOOK_MS }), "ok") },
    );
    await w.run(10_000);
    feed.want([2]);
    await w.run(12_000);
    const behind: number[] = [];
    let back = 0;
    let still = 0;
    let leaps = 0;
    let was = 0;
    for (let at = 12_000; at < 45_000; at += 1000 / 60) {
      await w.run(at);
      const seat = feed.seats.get(2)!;
      seat.step(w.now());
      const ticks = seat.sim!.ticks;
      if (at > 15_000) {
        behind.push(((tickNow() - ticks) * 1000) / 60);
        if (ticks < was) back++;
        if (ticks === was) still++;
        if (ticks - was > 3) leaps++;
      }
      was = ticks;
    }
    const seat = feed.seats.get(2)!;
    const truth = FollowSim.for(run.puzzle)!;
    const { followChunks } = await import("../src/lib/live/follow/wire");
    for (const chunk of followChunks("2", { tick: 3_600, events: events.filter((e) => e.t <= 3_600) }, 0, 0)) truth.buffer.accept(chunk);
    truth.advanceTo(seat.sim!.ticks, Infinity);
    check(truth.ticks === seat.sim!.ticks && JSON.stringify(truth.state) === JSON.stringify(seat.sim!.state), `${name}: after ${seat.sim!.ticks} ticks the watcher's game is the player's own, to the last number`);
    behind.sort((a, b) => a - b);
    const mid = behind[Math.floor(behind.length / 2)]!;
    const worst = behind[Math.floor(behind.length * 0.99)]!;
    check(mid > 0 && mid <= most, `${name}: it runs ${Math.round(mid)} ms behind`);
    check(back === 0 && leaps === 0, `${name}: never backwards, never a leap (${back}, ${leaps})`);
    check(still / behind.length < 0.04, `${name}: and moves on nearly every frame (${((still / behind.length) * 100).toFixed(1)}% stood still)`);
    const sent = w.sends.filter((s) => s.topic === TOPIC);
    say(`${name}: Breaker runs ${Math.round(mid)} ms behind, ${Math.round(worst)} ms at worst; ${(sent.length / 35).toFixed(1)} messages and ${(sent.reduce((sum, s) => sum + s.bytes, 0) / 1000 / 35).toFixed(2)} kB a second from the player's phone`);
    feed.stop();
    stop();
  }
  check([1, 3, 7, 16].map(lookEveryMs).join() === "200,200,400,800" && LOOK_ASK_MS * 2 < LOOK_MS, "a crowd is sent to less often, and one lost ask never ends a look");
});

await section("switching and stopping", async () => {
  const w = world(3, { delay: 30, jitter: 0, loss: 0 });
  const asked: number[][] = [];
  let answer: LookAnswer = "ok";
  const feed = new LookFeed({ roomId: ROOM, round: 2, puzzle: demo("queens").puzzle, arcade: false }, { opener: w.opener(), clock: w.clock, onChange: () => undefined, ask: async (seats) => (asked.push(seats), answer) });
  feed.want([2, 3]);
  await w.run(1_000);
  const kept = feed.seats.get(3);
  feed.want([3, 4]);
  await w.run(2_000);
  check(feed.seats.get(3) === kept && !feed.seats.has(2) && feed.seats.has(4), "switching keeps who is still wanted, drops who isn't");
  answer = "friends";
  await w.run(10_000);
  check(feed.answer === "friends", "told no, it says so");
  feed.stop();
  const n = asked.length;
  await w.run(60_000);
  check(asked.length === n && w.jobs.size === 0, "and closed, it asks no more");
  const shut = new LookFeed({ roomId: ROOM, round: 2, puzzle: demo("queens").puzzle, arcade: false }, { opener: w.opener(), clock: w.clock, onChange: () => undefined, ask: async () => "playing" });
  shut.want([2]);
  await w.run(70_000);
  check(shut.seats.size === 0, "nobody's channel is opened before the server says yes");
  shut.stop();
});

/* ------------------------------------------------------------ 4. every game */
{
  const held = new Set(readdirSync("scripts/fixtures/staged-demos").map((f) => f.replace(".json", "")));
  let [arcade, boards] = [0, 0];
  for (const type of ACTIVE_PUZZLE_TYPES) {
    if (!held.has(type)) {
      check(false, `${type} has a recorded round`);
      continue;
    }
    const { puzzle } = demo(type);
    const as = watchedAs(puzzle);
    const isArcade = puzzleDef(type).category === "arcade" || Boolean(puzzleDef(type).arcadeRun);
    check(as === (isArcade ? "arcade" : "board"), `${type} can be watched (${as})`);
    if (as === "arcade") check(FollowSim.for(puzzle) !== null, `${type} can be played again from its inputs`);
    if (as === "arcade") arcade++;
    else if (as) boards++;
  }
  say(`${arcade} arcade games are played again from the inputs, ${boards} puzzles show the player's own board`);
}

/* ------------------------------------------------------------ 5. on the database */
const [JOE, BO, CY, PAL, FOE, STRANGER, ELSE] = [uid(1), uid(2), uid(3), uid(4), uid(5), uid(6), uid(7)];
await withRoomHarness(t, "watching-check", [JOE, BO, CY, PAL, FOE, STRANGER, ELSE], async (h) => {
  const { q, call, token, duel } = h;
  const fns = await import("../src/lib/live/look/look.functions");
  const look = async (by: string, roomId: string, seats: number[], fresh = true) => (await call(fns.lookOnFn, { roomId, seats, fresh }, token(by))) as LookAnswer;
  const page = async (by: string, code: string, cards = false) => (await call(fns.lookRoomFn, { code, cards }, token(by))) as LookRoomAnswer;
  const open = async (by: string, codes: string[]) => (await call(fns.watchableRoomsFn, { codes }, token(by))) as string[];
  const told = () => q(`SELECT coalesce(string_agg(topic || ' ' || (payload ->> 'n') || ' ' || (payload ->> 'fresh'), ',' ORDER BY id), '') FROM realtime.messages WHERE event = 'look'`).replaceAll("room-look-", "");
  const hush = () => q(`DELETE FROM realtime.messages`);
  const may = (u: string, topic: string, write = false) =>
    q(`BEGIN; SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claims', '{"sub":"${u}","role":"authenticated"}', true); SELECT set_config('request.jwt.claim.sub', '${u}', true); SELECT public.room_topic_allowed('${topic}', ${write}); COMMIT;`).split("\n").filter((l) => l === "t" || l === "f").at(-1) === "t";
  const friends = (a: string, b: string) => q(`INSERT INTO public.friendships (user_low, user_high) VALUES (least('${a}'::uuid, '${b}'::uuid), greatest('${a}'::uuid, '${b}'::uuid))`);
  const done = (roomId: string, slot: number, round = 1) =>
    q(`INSERT INTO public.round_results (duel_id, player_slot, round_number, answer, is_correct, ms_remaining, score) VALUES ('${roomId}', ${slot}, ${round}, '', true, 1000, 77)`);

  for (const [u, name] of [[JOE, "JoeTest"], [BO, "BoTest"], [CY, "CyTest"], [PAL, "PalTest"], [FOE, "FoeTest"], [STRANGER, "StrTest"], [ELSE, "ElseTest"]] as const) {
    q(`UPDATE auth.users SET is_anonymous = false, email = '${name}@example.test' WHERE id = '${u}'`);
    q(`SELECT public.create_profile('${u}', '${name}', 3::smallint, DATE '1990-01-01', NULL)`);
  }
  friends(BO, PAL);
  friends(BO, FOE);
  const { roomId, roomCode } = await lobby(h, JOE, [BO, CY]);
  check(((await call(duel.startRoomFn, { roomId }, token(JOE))) as { ok?: boolean }).ok !== false, "the room starts");
  const seatTopic = (slot: number, round = 1) => `room-look-${roomId}:${round}:${slot}`;
  const play = () => q(`UPDATE public.duels SET phase = 'puzzle', phase_started_at = now() - interval '5 seconds', round_started_at = now() - interval '5 seconds' WHERE id = '${roomId}'`);

  await section("shut", async () => {
    play();
    done(roomId, 1);
    check((await look(JOE, roomId, [2])) === "off" && (await open(PAL, [roomCode])).length === 0 && !(await page(PAL, roomCode)).ok, "the switch off: nobody looks");
    setCheckOverride("__DUELZ_ROOM_FEATURES__", ["watch"]);
    check((await look(JOE, roomId, [2])) === "off" && (await open(PAL, [roomCode])).length === 0 && told() === "", "the switch on and the door shut: nobody looks, and no phone is told");
    q(`UPDATE public.room_features SET open = true WHERE feature = 'watch'`);
    check((await look(JOE, roomId, [2])) === "off", "the door open to nobody: nobody looks");
    q(`UPDATE public.live_door SET open = true, hosts = ARRAY['${ELSE}']::uuid[]`);
    check((await look(JOE, roomId, [2])) === "off", "nor in a room somebody else hosts");
    q(`UPDATE public.live_door SET open = true, hosts = ARRAY['${JOE}']::uuid[]`);
  });

  await section("a player of the room", async () => {
    check((await look(BO, roomId, [3])) === "playing" && told() === "", "still playing, they can't look at anyone");
    check(!may(BO, seatTopic(3)) && !may(JOE, seatTopic(2)), "and no screen can be listened to before the server says yes");
    check((await look(JOE, roomId, [2, 3])) === "ok", "their own result in, they can");
    check(told() === `${roomId}:1:2 1 true,${roomId}:1:3 1 true`, `and just those two phones are told (${told()})`);
    check(may(JOE, seatTopic(2)) && may(JOE, seatTopic(3)) && !may(JOE, seatTopic(2), true), "they may listen, never speak");
    check(may(BO, seatTopic(2)) && may(BO, seatTopic(2), true) && !may(BO, seatTopic(3)) && !may(BO, seatTopic(3), true), "a player has their own line and nobody else's");
    check(!may(JOE, seatTopic(1), true) && !may(JOE, seatTopic(1)), "and it closes with their result");
    check(!may(JOE, seatTopic(2, 2)) && !may(BO, seatTopic(2, 2)), "there is none for a round to come");
    hush();
    await look(JOE, roomId, [3], false);
    check(told() === `${roomId}:1:3 1 false` && !may(JOE, seatTopic(2)), "switching tells only the one looked at now, and lets go of the other");
    q(`UPDATE public.room_lookers SET expires_at = now() - interval '1 second'`);
    check(!may(JOE, seatTopic(3)), "a look runs out by itself");
    hush();
  });

  await section("a friend", async () => {
    check((await look(STRANGER, roomId, [2])) === "friends" && !(await page(STRANGER, roomCode)).ok && !may(STRANGER, seatTopic(2)), "a stranger sees nothing");
    check((await open(PAL, [roomCode, "ZZZZ"])).join() === roomCode && (await open(STRANGER, [roomCode])).length === 0, "a friend's row offers it, a stranger's doesn't");
    const seen = await page(PAL, roomCode);
    check(seen.ok && seen.room.play !== null && seen.room.players.length === 3 && seen.room.round === 1, "a friend of one player sees the round and who is in it");
    const names = async (by: string) => {
      const a = await page(by, roomCode, true);
      return a.ok ? `${a.room.players.map((p) => p.name).join()} ${Object.keys(a.room.cards ?? {}).join()} ${a.room.host}` : a.reason;
    };
    const open3 = await names(PAL);
    check(/ 1,2,3 /.test(open3) && !/Hidden/.test(open3) && seen.ok && seen.room.cards === undefined, `with their cards when asked for (${open3})`);
    q(`INSERT INTO public.leaderboard_settings (user_id, show_on_boards) VALUES ('${JOE}', false), ('${BO}', false) ON CONFLICT (user_id) DO UPDATE SET show_on_boards = false`);
    const shut3 = await names(PAL);
    const who = (slot: number) => q(`SELECT display_name FROM public.duel_players WHERE duel_id = '${roomId}' AND player_slot = ${slot}`);
    check(shut3 === `Hidden player,${who(2)},${who(3)} 2,3 Hidden player`, `a player who is hidden outside their room (an under-18 by default) is "Hidden player" to somebody looking on, and named to their own friend (${shut3})`);
    q(`DELETE FROM public.leaderboard_settings WHERE user_id IN ('${JOE}', '${BO}')`);
    if (seen.ok) {
      const text = JSON.stringify(seen);
      check(![JOE, BO, CY, PAL].some((id) => text.includes(id)) && !/"(score|answer|solution|user_id|puzzles_private|puzzles_public)"/.test(text), "never an account's id, a result or a score");
      const sent = (await h.device(BO).from("duel_round_puzzles" as never).select("puzzle, round_number").eq("duel_id", roomId)).data as { puzzle: unknown; round_number: number }[] | null;
      const sorted = (v: unknown) => JSON.stringify(v, (_k, x: unknown) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([m], [n]) => (m < n ? -1 : 1))) : x));
      check(sent?.length === 1 && sorted(sent[0]!.puzzle) === sorted(seen.room.play?.puzzle), "only the puzzle being played, just as a player's own phone is sent it");
    }
    check((await look(PAL, roomId, [2, 3])) === "ok" && may(PAL, seatTopic(2)) && may(PAL, seatTopic(3)) && !may(PAL, seatTopic(2), true), "and can look at each of them");
    check(may(PAL, `room-live-${roomId}:1`) && !may(PAL, `room-live-${roomId}:1`, true) && !may(PAL, `room-live-${roomId}:2`) && !may(PAL, `room-watch-${roomId}:1`) && !may(PAL, `room-follow-${roomId}:1:2`) && !may(PAL, `duel-${roomCode}`) && !may(PAL, `room-chat-${roomId}`), "with the live scores of that round, and nothing else of the room");
    hush();
    await look(JOE, roomId, [2], false);
    check(told() === `${roomId}:1:2 2 false`, "two looking are counted as two");
    q(`INSERT INTO public.player_blocks (blocker_id, blocked_id) VALUES ('${CY}', '${FOE}')`);
    check((await look(FOE, roomId, [2])) === "friends" && !(await page(FOE, roomCode)).ok, "a friend of one whom another has blocked sees nothing");
    q(`INSERT INTO public.friend_settings (user_id, show_online) VALUES ('${BO}', false) ON CONFLICT (user_id) DO UPDATE SET show_online = false`);
    check((await look(PAL, roomId, [2])) === "friends" && (await open(PAL, [roomCode])).length === 0, "nor a friend of one who doesn't show friends when they're playing");
    q(`UPDATE public.friend_settings SET show_online = true WHERE user_id = '${BO}'`);
    q(`DELETE FROM public.friendships WHERE '${PAL}' IN (user_low, user_high)`);
    check((await look(PAL, roomId, [2])) === "friends", "nor somebody no longer a friend");
    friends(BO, PAL);
  });

  await section("rounds", async () => {
    hush();
    done(roomId, 2);
    await look(JOE, roomId, [2, 3]);
    check(told() === `${roomId}:1:3 1 true` || told() === `${roomId}:1:3 2 true`, `a player who has finished isn't asked for anything (${told()})`);
    q(`UPDATE public.duels SET phase = 'intermission' WHERE id = '${roomId}'`);
    const between = await page(PAL, roomCode);
    check((await look(JOE, roomId, [3])) === "wait" && between.ok && between.room.play === null, "between rounds there is nothing to see, and a friend isn't told what comes next");
    q(`UPDATE public.duels SET phase = 'puzzle', current_round = 3 WHERE id = '${roomId}'`);
    done(roomId, 1, 3);
    const last = await page(PAL, roomCode);
    check((await look(JOE, roomId, [3])) === "dark" && (await look(PAL, roomId, [3])) === "dark" && last.ok && last.room.dark && last.room.play === null, "the last round is dark, to friends too");
    q(`UPDATE public.duels SET selected_categories = '["retro", "party:room"]'::jsonb WHERE id = '${roomId}'`);
    check((await look(JOE, roomId, [3])) === "ok", "but for a party room, which shows it");
    q(`UPDATE public.duels SET selected_categories = '["retro", "party:room", "party:dark"]'::jsonb WHERE id = '${roomId}'`);
    check((await look(JOE, roomId, [3])) === "dark", "unless its host said not");
    q(`UPDATE public.duels SET selected_categories = '["retro"]'::jsonb, current_round = 1 WHERE id = '${roomId}'`);
    q(`INSERT INTO public.mm_matches (id, duel_id, format, choice, kind) VALUES (gen_random_uuid(), '${roomId}', 'bo3', 'arcade', 'live')`);
    check((await look(JOE, roomId, [3])) === "closed" && !(await page(PAL, roomCode)).ok && (await open(PAL, [roomCode])).length === 0, "a rated match is never watched");
    q(`DELETE FROM public.mm_matches WHERE duel_id = '${roomId}'`);
  });

  await section("kept to itself", async () => {
    const { data, error } = await h.device(JOE).from("room_lookers" as never).select("*");
    check(!!error || (data ?? []).length === 0, "phones can't read who is looking");
    const mine = await h.device(JOE).rpc("room_look_on" as never, { p_user: BO, p_duel_id: roomId, p_seats: [3], p_fresh: true, p_ms: 1000 } as never);
    const ask = await h.device(JOE).rpc("room_look_access" as never, { p_user: BO, p_duel_id: roomId } as never);
    check(!!mine.error && !!ask.error, "nor ask the database themselves");
    const before = q(`SELECT md5(string_agg(r::text, '|' ORDER BY r.round_number, r.player_slot)) || md5((SELECT d::text FROM public.duels d WHERE d.id = '${roomId}')) FROM public.round_results r WHERE duel_id = '${roomId}'`);
    for (let i = 0; i < 5; i++) await look(JOE, roomId, [3], i === 0);
    const after = q(`SELECT md5(string_agg(r::text, '|' ORDER BY r.round_number, r.player_slot)) || md5((SELECT d::text FROM public.duels d WHERE d.id = '${roomId}')) FROM public.round_results r WHERE duel_id = '${roomId}'`);
    check(before === after, "looking changes nothing of the room or its results");
    setCheckOverride("__DUELZ_ROOM_FEATURES__", []);
    hush();
    check((await look(JOE, roomId, [3])) === "off" && told() === "", "switched off again, no phone is told");
    setCheckOverride("__DUELZ_ROOM_FEATURES__", undefined);
  });
});

t.finish();
