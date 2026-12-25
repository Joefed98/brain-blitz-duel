/**
 * follow-check (stage 3 PR 8, 4 Dec 2026): Follow in rooms, a finished player watching another player's game. No browser.
 *
 *  1. The watcher's sim (src/lib/live/follow/watch.ts): for every stored arcade run in scripts/fixtures/replay-runs.json whose
 *     game can be followed, the run's input log streamed in pieces (followChunks → JSON → decodeFollowChunk → FollowBuffer,
 *     chunks of random size, sent from random points, repeated, with the sender's tick moving on) and stepped by FollowSim in
 *     random-sized advances gives the same state at every tick as the server's replay (makeStepper), and the same final
 *     score as replayToEnd. Every game whose stage publishes a live score (LIVE_SCORE_GAMES) can be followed.
 *  2. The wire: refusals (another seat, both or neither of e and p, out-of-range numbers, junk), a gap held back until a
 *     chunk covers it, the sender's tick never moving backwards, followTarget 1.5 s behind.
 *  3. Who streams: watchersOf (a packet naming this seat, within FOLLOW_LINGER_MS, none in the dark final round), and the
 *     stream with a stand-in channel and clock: nothing opened without a watcher, the log from item 0 for a new watcher,
 *     then only what is new, closed when nobody watches, nothing in the final round or the hidden finish.
 *  4. The real FollowView and LiveStandings in happy-dom: the bar ("Watching Sam", the round, LIVE), waiting before the
 *     first chunk, the switch row and Back, the hidden finish's two lines, "Sam finished" then back to the standings; a
 *     still-playing row opens Follow (never a hidden one) with its line.
 *  5. The wiring: every live-score arcade stage registers its log (useFollowLog), the room streams only while this phone
 *     plays a followable round, Follow is drawn only over the finished player's standings and loads lazily.
 *
 *   bun scripts/follow-check.tsx
 */
import { readFileSync, readdirSync } from "node:fs";
import { Window } from "happy-dom";

import { decodeInputEvents, sanitizeTaps } from "../src/lib/arcade/engine";
import { LIVE_SCORE_GAMES } from "../src/lib/gameFrame/scoreBug";
import { RETIRED_TYPES } from "../src/lib/duel/catalogue";
import { FOLLOW_BUFFER_MS, FOLLOW_LINGER_MS } from "../src/lib/live/budget";
import { watchersOf } from "../src/lib/live/raceFeed";
import { setLiveSeats } from "../src/lib/live/liveSeats";
import { FollowSim, FOLLOW_BUFFER_TICKS, followTarget } from "../src/lib/live/follow/watch";
import { decodeFollowChunk, FollowBuffer, followChunks, type FollowChunk } from "../src/lib/live/follow/wire";
import { startFollowStream } from "../src/lib/live/follow/stream";
import type { FollowLog } from "../src/lib/live/follow/log";
import { followSourceFor, makeStepper, parseRun } from "../src/lib/replay/steppers";
import type { PuzzleData } from "../src/lib/duel/types";

const failures: string[] = [];
let passes = 0;
function check(ok: boolean, message: string): void {
  if (ok) passes++;
  else failures.push(message);
  if (!ok || process.env.FOLLOW_VERBOSE) console.log(`  ${ok ? "ok" : "FAIL"} ${message}`);
}

// A seeded PRNG, so a run of the check is the same every time.
let seed = 0x5eed;
const rand = (n: number) => {
  seed = (seed * 1103515245 + 12345) >>> 0;
  return seed % n;
};

/* ------------------------------------------------------------ 1. the watcher's sim against the server's replay */
const runs = (JSON.parse(readFileSync("scripts/fixtures/replay-runs.json", "utf8")) as { runs: { type: string; puzzle: PuzzleData; answer: string }[] }).runs;
let followed = 0;
let ticksCompared = 0;
const types = new Set<string>();
for (const [i, run] of runs.entries()) {
  const source = followSourceFor(run.puzzle);
  const stepper = makeStepper(run.puzzle, run.answer);
  if (!source || !stepper) continue;
  const parsed = parseRun(run.answer);
  const log: FollowLog = { tick: 0 };
  if (source.taps) {
    const ticks = parsed.inputField.split(",").map((p) => Number.parseInt(p, 10)).filter((t) => Number.isInteger(t));
    log.taps = sanitizeTaps(ticks, stepper.runTicks).ticks;
  } else log.events = decodeInputEvents(parsed.inputField);
  const sim = FollowSim.for(run.puzzle);
  if (!sim) {
    check(false, `${run.type} #${i}: no follower though it has a follow source`);
    continue;
  }
  // The server's replay, tick by tick.
  const expected: string[] = [];
  let state = stepper.init();
  let last = 0;
  for (let tick = 1; tick <= stepper.lastTick; tick++) {
    state = stepper.step(state, tick);
    expected.push(JSON.stringify(state));
    last = tick;
    if (stepper.isOver(state)) break;
  }
  const finalScore = stepper.score(state);
  check(JSON.stringify(sim.state) === JSON.stringify(stepper.init()), `${run.type} #${i}: the same start state`);
  // The sender's log grows as its sim runs: at each send it holds the items before its tick.
  const items = (log.taps ?? log.events ?? []) as readonly (number | { t: number })[];
  const itemTick = (x: number | { t: number }) => (typeof x === "number" ? x : x.t);
  let senderTick = 0;
  let sentItems = 0;
  let mismatch = -1;
  while (sim.ticks < last && mismatch < 0) {
    senderTick = Math.min(last, senderTick + 1 + rand(180));
    const heldItems = items.filter((x) => itemTick(x) <= senderTick).length;
    const partial: FollowLog = { tick: senderTick, ...(log.taps ? { taps: log.taps.slice(0, heldItems) } : { events: log.events!.slice(0, heldItems) }) };
    // Sometimes from the start (a new watcher or the periodic resend), sometimes a lost chunk (a gap), else what is new.
    // Once the run is over the sender keeps resending the whole log (FOLLOW_RESEND_MS), so a lost last chunk is made good.
    const end = senderTick >= last;
    const from = end || rand(5) === 0 ? 0 : rand(7) === 0 ? Math.min(heldItems, sentItems + 1 + rand(3)) : sentItems;
    for (const chunk of followChunks("3", partial, from, 1000 + senderTick, end)) {
      const got = decodeFollowChunk(JSON.parse(JSON.stringify(chunk)), "3");
      if (got) sim.buffer.accept(got);
    }
    if (from <= sentItems) sentItems = heldItems;
    // The watcher steps one tick at a time up to what the sender reported, every state compared with the replay's.
    while (sim.ticks < sim.buffer.tick && sim.stepOne()) {
      ticksCompared++;
      if (mismatch < 0 && JSON.stringify(sim.state) !== expected[sim.ticks - 1]) mismatch = sim.ticks;
    }
  }
  check(mismatch < 0, `${run.type} #${i}: the watcher's state equals the server replay's at every tick${mismatch >= 0 ? ` (first difference at tick ${mismatch})` : ""}`);
  check(sim.ticks === last, `${run.type} #${i}: the watcher reaches the replay's last tick (${sim.ticks} of ${last})`);
  check(sim.score() === finalScore, `${run.type} #${i}: the same final score (${sim.score()} vs ${finalScore})`);
  followed++;
  types.add(run.type);
}
// advanceTo in random amounts (the view's frame loop) ends on the same state and score as the replay, never passing the
// sender's reported tick.
for (const run of runs.filter((_, i) => i % 3 === 0)) {
  const stepper = makeStepper(run.puzzle, run.answer);
  const source = followSourceFor(run.puzzle);
  const sim = FollowSim.for(run.puzzle);
  if (!stepper || !source || !sim) continue;
  const parsed = parseRun(run.answer);
  let state = stepper.init();
  let last = 0;
  for (let tick = 1; tick <= stepper.lastTick; tick++) {
    state = stepper.step(state, tick);
    last = tick;
    if (stepper.isOver(state)) break;
  }
  const log: FollowLog = { tick: last };
  if (source.taps) log.taps = sanitizeTaps(parsed.inputField.split(",").map((p) => Number.parseInt(p, 10)).filter(Number.isInteger), stepper.runTicks).ticks;
  else log.events = decodeInputEvents(parsed.inputField);
  for (const c of followChunks("2", log, 0, 0, true)) sim.buffer.accept(decodeFollowChunk(c, "2")!);
  let passed = false;
  while (sim.ticks < last) {
    if (sim.advanceTo(sim.ticks + 1 + rand(400), 1 + rand(300)) === 0) break;
    if (sim.ticks > sim.buffer.tick) passed = true;
  }
  check(!passed && sim.ticks === last && JSON.stringify(sim.state) === JSON.stringify(state) && sim.score() === stepper.score(state), `${run.type}: advancing in random amounts ends on the replay's state and score`);
}
check(followed >= 200, `${followed} stored runs followed over ${types.size} games (${ticksCompared} ticks compared)`);
// Rooms deal only active games (a retired one, Letterfall among them, is never in a room round).
const ROOM_LIVE_GAMES = [...LIVE_SCORE_GAMES].filter((t) => !RETIRED_TYPES.has(t));
for (const type of ROOM_LIVE_GAMES) {
  const run = runs.find((r) => r.type === type);
  if (run) check(followSourceFor(run.puzzle) !== null, `${type}: a live-score game can be followed`);
}
check(ROOM_LIVE_GAMES.every((t) => runs.some((r) => r.type === t)), "every live-score game has a stored run here");

/* ------------------------------------------------------------ 2. the wire */
{
  const ok: FollowChunk = { k: "3", n: 0, tk: 10, t: 5, e: "" };
  check(decodeFollowChunk(ok, "3") !== null, "a well-formed chunk is read");
  check(decodeFollowChunk({ ...ok, k: "4" }, "3") === null, "another seat's chunk is refused");
  check(decodeFollowChunk({ ...ok, p: "1,2" }, "3") === null, "a chunk with both events and taps is refused");
  check(decodeFollowChunk({ k: "3", n: 0, tk: 1, t: 1 }, "3") === null, "a chunk with neither is refused");
  check(decodeFollowChunk({ ...ok, n: -1 }, "3") === null && decodeFollowChunk({ ...ok, tk: 1.5 }, "3") === null, "out-of-range numbers are refused");
  check(decodeFollowChunk({ ...ok, t: Number.NaN }, "3") === null && decodeFollowChunk("junk", "3") === null && decodeFollowChunk([ok], "3") === null, "junk is refused");
  check(decodeFollowChunk({ k: "3", n: 0, tk: 1, t: 1, p: "1,x" }, "3") === null, "taps other than numbers are refused");
  const buf = new FollowBuffer(true);
  check(!buf.accept({ k: "3", n: 2, tk: 50, t: 0, p: "40" }) && buf.length === 0 && buf.tick === 0, "a chunk past a gap is held back");
  check(buf.accept({ k: "3", n: 0, tk: 30, t: 0, p: "5,9" }) && buf.taps.join() === "5,9" && buf.tick === 30, "the gap filled, its tick stands");
  buf.accept({ k: "3", n: 0, tk: 20, t: 0, p: "5" });
  check(buf.tick === 30 && buf.length === 2, "an older resend never moves the tick back or drops items");
  check(!new FollowBuffer(true).accept({ k: "3", n: 0, tk: 1, t: 0, e: "" }), "a tap game refuses an events chunk");
  check(FOLLOW_BUFFER_TICKS === Math.round((FOLLOW_BUFFER_MS * 60) / 1000) && followTarget(600, 0, 0) === 600 - FOLLOW_BUFFER_TICKS, "the view plays FOLLOW_BUFFER_MS behind the newest tick");
  check(followTarget(600, 0, 1000) === 660 - FOLLOW_BUFFER_TICKS && followTarget(10, 0, 0) === 0, "carried on by the time since it arrived, never below 0");
  const long: FollowLog = { tick: 999, events: Array.from({ length: 1000 }, (_, i) => ({ t: i + 1, k: 1, a: 0, b: 0, c: 0, d: 0 })) };
  const parts = followChunks("1", long, 0, 0);
  check(parts.length === 3 && parts.map((p) => p.n).join() === "0,400,800", "a long log goes in chunks of 400");
}

/* ------------------------------------------------------------ 3. who streams */
{
  const packet = (f?: number) => ({ packet: { k: "x", f } as never, at: 0 });
  const heard = new Map([["2", packet(3)], ["4", packet(3)], ["5", packet(2)], ["6", packet()]]);
  check(watchersOf("3", heard, 100, false).join() === "2,4", "the seats whose packets name this seat watch it");
  check(watchersOf("3", heard, FOLLOW_LINGER_MS + 1, false).length === 0, "not after FOLLOW_LINGER_MS without a packet");
  check(watchersOf("3", heard, 100, true).length === 0, "nobody in the dark final round");

  let now = 0;
  const timers: { at: number; fn: () => void }[] = [];
  const clock = { now: () => now, setTimeout: (fn: () => void, ms: number) => timers.push({ at: now + ms, fn }), clearTimeout: () => {} };
  const run = (until: number) => {
    while (true) {
      timers.sort((a, b) => a.at - b.at);
      const next = timers[0];
      if (!next || next.at > until) break;
      timers.shift();
      now = next.at;
      next.fn();
    }
    now = until;
  };
  const opened: { topic: string; sent: FollowChunk[]; closed: boolean; status?: (s: string) => void }[] = [];
  const opener = {
    open(topic: string) {
      const rec = { topic, sent: [] as FollowChunk[], closed: false } as (typeof opened)[number];
      opened.push(rec);
      const ch = {
        on: () => ch,
        subscribe: (cb?: (s: string) => void) => {
          rec.status = cb;
          queueMicrotask(() => cb?.("SUBSCRIBED"));
          return ch;
        },
        send: async (m: { payload: unknown }) => {
          rec.sent.push(m.payload as FollowChunk);
          return "ok";
        },
      };
      return ch;
    },
    close(ch: unknown) {
      void ch;
      const rec = opened[opened.length - 1];
      if (rec) rec.closed = true;
    },
  };
  let watchers: string[] = [];
  const log: FollowLog = { tick: 0, events: [] };
  let quietFromMs: number | null = null;
  const stop = startFollowStream(
    { roomId: "00000000-0000-4000-8000-000000000001", round: 2, roundCount: 6, seat: 3, quietFromMs: null },
    { opener, clock, serverNow: () => now, readLog: () => log, watchers: () => watchers },
  );
  run(3000);
  check(opened.length === 0, "no channel while nobody watches");
  watchers = ["2"];
  log.events!.push({ t: 5, k: 1, a: 1, b: 0, c: 0, d: 0 }, { t: 40, k: 1, a: 2, b: 0, c: 0, d: 0 });
  log.tick = 60;
  run(4000);
  await Promise.resolve();
  run(5000);
  await Promise.resolve();
  check(opened.length === 1 && /room-follow-.*:2:3$/.test(opened[0]!.topic), `a watcher opens this seat's Follow topic (${opened[0]?.topic})`);
  const first = opened[0]!.sent;
  check(first.length >= 1 && first[0]!.n === 0, "a new watcher gets the log from item 0");
  log.events!.push({ t: 90, k: 1, a: 3, b: 0, c: 0, d: 0 });
  log.tick = 120;
  const before = first.length;
  run(6000);
  await Promise.resolve();
  check(first.length === before + 1 && first[first.length - 1]!.n === 2, "then only what is new");
  watchers = [];
  run(7000);
  check(opened[0]!.closed, "closed when nobody watches");
  stop();
  void quietFromMs;
  // The final round and the hidden finish: nothing opens.
  for (const [label, input] of [
    ["the final round", { round: 6, roundCount: 6, quietFromMs: null }],
    ["the hidden finish", { round: 2, roundCount: 6, quietFromMs: 0 }],
  ] as const) {
    const count = opened.length;
    timers.length = 0;
    const s = startFollowStream(
      { roomId: "00000000-0000-4000-8000-000000000001", seat: 3, ...input },
      { opener, clock, serverNow: () => now, readLog: () => log, watchers: () => ["2"] },
    );
    run(now + 5000);
    check(opened.length === count, `nothing streams in ${label}`);
    s();
  }
}

/* ------------------------------------------------------------ 4. the real components */
const win = new Window({ url: "https://joulz.uk/duel/ABCD" });
for (const key of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "Event", "localStorage", "sessionStorage", "location", "getComputedStyle", "matchMedia", "requestAnimationFrame", "cancelAnimationFrame", "MutationObserver", "CustomEvent"] as const) {
  const value = (win as unknown as Record<string, unknown>)[key];
  Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: typeof value === "function" && !["HTMLElement", "Element", "Node", "Event", "MutationObserver", "CustomEvent"].includes(key) ? (value as (...a: unknown[]) => unknown).bind(win) : value });
}
// Automation: the follower opens no channel (the race feed's rule), so the view waits for the first chunk.
Object.defineProperty(navigator, "webdriver", { configurable: true, value: true });
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const React = await import("react");
const { act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { FollowView, FOLLOW_FINISHED_MS } = await import("../src/components/live/FollowView");
const { LiveStandings } = await import("../src/components/live/LiveStandings");
{
  const breaker = runs.find((r) => r.type === "breaker")!.puzzle;
  const player = (slot: number, name: string, submitted: number | null) => ({ player_slot: slot, display_name: name, status: "active", submitted_round: submitted });
  let players = [player(1, "You", 2), player(2, "Ali", 2), player(3, "Sam", null), player(4, "Kit", null), player(5, "Jo", null)];
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host as unknown as HTMLElement);
  let switched: number | null = null;
  let backs = 0;
  const draw = async (seat = 3) => {
    await act(async () => {
      root.render(
        React.createElement(FollowView, {
          roomId: "00000000-0000-4000-8000-000000000001",
          round: 2,
          roundCount: 6,
          puzzle: breaker,
          players: players as never,
          mySlot: 1,
          seat,
          looks: new Map(),
          context: "Breaker · Round 2 of 6",
          onSwitch: (s: number) => {
            switched = s;
          },
          onBack: () => {
            backs++;
          },
        }),
      );
    });
    await act(async () => new Promise((r) => setTimeout(r, 30)));
  };
  await draw();
  check(host.querySelector("[data-follow-name]")?.textContent === "Watching Sam", "the bar says who is followed");
  check(/Breaker · Round 2 of 6/.test(host.querySelector("[data-follow-view]")?.textContent ?? "") && !!host.querySelector("[data-jz='live-tag']"), "the game and round, marked LIVE");
  check(/Waiting for Sam’s screen/.test(host.querySelector("[data-follow-waiting]")?.textContent ?? ""), "waiting before the first chunk");
  check(!!host.querySelector("[data-follow-stage].live-follow-in canvas"), "the screen is a canvas that fades in");
  const chips = [...host.querySelectorAll("[data-follow-chip]")];
  // Changed with Joe's approval, 5 Dec 2026 (#600's disc writes the player's initial, so a chip's text starts with it; the name is its own span)
  check(chips.map((c) => c.querySelector("[data-follow-chip-name]")?.textContent).join() === "Sam,Kit,Jo" && chips[0]!.getAttribute("aria-pressed") === "true", "the switch row lists everyone still playing, the followed one pressed");
  check(/<FitText min=\{10\} className="live-follow-chip-name" data-follow-chip-name="">/.test(readFileSync("src/components/live/FollowView.tsx", "utf8")) && !/className="truncate"/.test(readFileSync("src/components/live/FollowView.tsx", "utf8")), "a chip's name shrinks to 10 px, then takes two lines; never cut with \"…\"");
  await act(async () => (chips[1] as unknown as HTMLElement).click());
  check(switched === 4, "a chip switches to that player");
  await act(async () => (host.querySelector("[data-follow-back]") as unknown as HTMLElement).click());
  check(backs === 1, "Back returns to the standings");
  await act(async () => setLiveSeats({ readings: [], hidden: true }));
  await draw();
  check(/The last 20 % is hidden/.test(host.querySelector("[data-follow-hidden]")?.textContent ?? "") && /The reveal shows how it ends\./.test(host.querySelector("[data-follow-hidden]")?.textContent ?? ""), "the hidden finish holds with its two lines");
  await act(async () => setLiveSeats(null));
  players = players.map((p) => (p.player_slot === 3 ? { ...p, submitted_round: 2 } : p));
  backs = 0;
  await draw();
  check(host.querySelector("[data-follow-finished]")?.textContent === "Sam finished", "Sam finished");
  check(backs === 0, "not back at once");
  await act(async () => new Promise((r) => setTimeout(r, FOLLOW_FINISHED_MS + 50)));
  check(backs === 1, "then back to the standings");
  await act(async () => root.unmount());

  // The live standings: a still-playing row opens Follow, never a hidden one.
  const host2 = document.createElement("div");
  document.body.appendChild(host2);
  const root2 = createRoot(host2 as unknown as HTMLElement);
  players = [player(1, "You", 2), player(2, "Ali", 2), player(3, "Sam", null), player(4, "Kit", null)];
  let followedSeat: number | null = null;
  const drawStandings = async (onFollow?: (s: number) => void) => {
    await act(async () => {
      root2.render(React.createElement(LiveStandings, { players: players as never, round: 2, mySlot: 1, myScore: 118, msLeft: 24_000, looks: new Map(), onFollow }));
    });
    await act(async () => new Promise((r) => setTimeout(r, 30)));
  };
  await drawStandings((s) => {
    followedSeat = s;
  });
  const buttons = [...host2.querySelectorAll("[data-live-follow]")];
  check(buttons.map((b) => b.getAttribute("data-live-follow")).sort().join() === "3,4", "only the players still playing open Follow");
  check(buttons.every((b) => (b.getAttribute("aria-label") ?? "").startsWith("Watch ")), "each named for whom it watches");
  await act(async () => (buttons.find((b) => b.getAttribute("data-live-follow") === "3") as unknown as HTMLElement).click());
  check(followedSeat === 3, "a tap follows that player");
  check(host2.querySelector("[data-live-follow-note]")?.textContent === "Tap a player still playing to watch their screen.", "the line under the rows");
  check(/won’t see chat until they finish/.test(host2.querySelector("[data-live-note]")?.textContent ?? ""), "the chat line is unchanged");
  await act(async () => setLiveSeats({ readings: [], hidden: true }));
  await drawStandings(() => {});
  check(host2.querySelectorAll("[data-live-follow]").length === 0 && !host2.querySelector("[data-live-follow-note]"), "nobody to follow in the hidden finish");
  await act(async () => setLiveSeats(null));
  await drawStandings(undefined);
  check(host2.querySelectorAll("[data-live-follow]").length === 0 && !host2.querySelector("[data-live-follow-note]"), "no Follow where the round can't be followed");
  await act(async () => root2.unmount());
}

/* ------------------------------------------------------------ 5. the wiring */
{
  // Changed under Joe's rule of 24 Dec 2026: the signed looks' folders inside src/puzzles are read too (a folder's name alone crashed it).
  const scoreStages = (readdirSync("src/puzzles", { recursive: true }) as string[]).filter((f) => /\.\w+$/.test(f) && /useLiveScorePublisher\(/.test(readFileSync(`src/puzzles/${f}`, "utf8")));
  const missing = scoreStages.filter((f) => !/useFollowLog\(/.test(readFileSync(`src/puzzles/${f}`, "utf8")));
  check(missing.length === 0 && scoreStages.length >= 14, `every live-score stage registers its log (${scoreStages.length}; missing ${missing.join(", ") || "none"})`);
  const canvasStage = readFileSync("src/components/puzzles/ArcadeCanvasStage.tsx", "utf8");
  check(/useFollowLog\(/.test(canvasStage), "the shared arcade canvas stage registers its log");
  const route = readFileSync("src/routes/duel.$code.tsx", "utf8");
  check(/const followable = raceInput !== null && !liveDark\(round, raceInput\.roundCount\)/.test(route), "followable: a race-feed round outside the final round");
  check(/useFollowStream\(\s*followable && raceInput && !myResult/.test(route), "the room streams only while this phone plays a followable round");
  check(/lazy\(\(\) => import\("@\/components\/live\/FollowView"\)/.test(route), "the Follow view loads lazily");
  const overlay = route.slice(route.indexOf("finishedWatching ? ("), route.indexOf("finishedWatching ? (") + 4000);
  check(/<LiveStandings[\s\S]*covered=\{followSeat !== null\}[\s\S]*\{followSeat !== null && puzzle && duel \? \([\s\S]*<FollowView/.test(overlay), "Follow is drawn over the finished player's standings, which stay mounted and covered");
  check(/onFollow=\{followable \?/.test(route), "the standings offer Follow only where the round can be followed");
}

console.log(failures.length ? `FAIL: ${failures.length} of ${passes + failures.length} follow checks failed` : `PASS: ${passes} follow checks (the watcher's sim equals the server replay on every stored run, the wire, who streams, the view and its wiring)`);
process.exit(failures.length ? 1 : 0);
