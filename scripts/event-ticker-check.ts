/**
 * event-ticker-check (25 Dec 2026): the in-game event ticker (docs/live/ticker.md; signed Dec 2026, "standing still"): what it
 * says, what it never tells, the order lines come in, and that it only listens. No browser, a few seconds. The pictures
 * (nothing covered, no board smaller, frame times) are event-ticker-room-check's.
 *
 *   1. The lines: the signed words and no others; each proved by what is already sent, or silent; the stamps they hold from;
 *      place lines never in a ranked match.
 *   2. "Is out": from this phone's own stored result only, and only where the game really ended early.
 *   3. Privacy: the dark final round tells only who has finished; a ranked match's last fifth tells nothing of the other
 *      player; a finished player's score, which the room holds, changes nothing on screen (played out against many random rounds).
 *   4. The lead, the resting text and the order: yours first, 0.6 s apart, a crowd of finishes joined.
 *   5. The packet's `o`, both ways, and the race feed handing packets over.
 *   6. The switch: read through src/lib/data, off when missing, the migration, one answer held for a whole round.
 *   7. The look: 4.5:1 on all 32 colours, nothing under 10 px, no "…", Reduce Motion still; it imports nothing that writes to a
 *      run, and no game's sim or stage knows it exists.
 *
 *   bun scripts/event-ticker-check.ts
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import { decodePacket, encodePacket, type LivePacket } from "../src/lib/live/packet";
import { ghostQuietFrom } from "../src/lib/duel/raceGhosts";
import { ACTIVE_PUZZLE_TYPES } from "../src/lib/duel/catalogue";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";
import { startRaceFeed, type RaceFeedDeps, type RaceFeedInput } from "../src/lib/live/raceFeed";
import { FADE_MS, GATE_MS, JOIN_OVER, LIFE_MS, lineWho, SLIDE_MS, TickerQueue } from "../src/lib/live/ticker/queue";
import { endedOut, GAME_LINES, linesFor, mustHold, OUT_WORDS, topCorners, WORDS, type Reading } from "../src/lib/live/ticker/rules";
import { hasTickerRoom, TICKER_ROOM } from "../src/lib/live/ticker/room";
import { leadHoldMs, outWaitMs, SILENT_MS, TickerTracker, type TickerEvent, type TickerRound } from "../src/lib/live/ticker/tracker";

let passes = 0;
const failures: string[] = [];
function check(ok: boolean, label: string): void {
  if (ok) passes++;
  else {
    failures.push(label);
    console.log(`  FAIL ${label}`);
  }
}
const read = (p: string) => readFileSync(join(import.meta.dir, "..", p), "utf8");
const j = (v: unknown) => JSON.stringify(v);
/** Test input only: a small seeded stream. */
const stream = (seed: number) => () => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296);

/* ------------------------------------------------------------------ 1. the lines */
{
  const SIGNED: Partial<Record<PuzzleType, string[]>> = {
    hover: ["reached the final sprint"], racing: ["started the last lap"], swing: ["is near the finish"], ricochet: ["is near the summit"],
    vertigo: ["is near the finish"], orbit: ["reached the last checkpoint"], goldrush: ["banked a big haul"], bintoss: ["made a double"],
    freekick: ["hit the top corner"], alleyroll: ["hit the gold cup"], skyline: ["built 30 floors"], rummy: ["needs one card"],
  };
  check(j(Object.fromEntries(Object.entries(GAME_LINES).map(([t, l]) => [t, l!.map((x) => x.words)]))) === j(SIGNED), "the signed table's lines that phones can send today, word for word, and no others");
  check(j(WORDS) === j({ lead: "took the lead", done: "finished", out: "is out" }), "the shared words");
  check(j(OUT_WORDS) === j({ breaker: "is out", rally: "is out", wavefront: "is out", burst: "is out", snake: "is out", cross: "is out", pinball: "is out", skyline: "is out", swerve: "is out", stampede: "fell short at a wall", outpost: "is out", bastion: "lost the base", storm: "was struck down", reactor: "had a meltdown", landing: "crashed two planes", fragile: "broke four globes", tightfit: "hit one wall too many" }), "how a run that ends early reads, game by game");
  check([...Object.keys(GAME_LINES), ...Object.keys(OUT_WORDS)].every((t) => (ACTIVE_PUZZLE_TYPES as string[]).includes(t)), "every game named is a live one");
  const PLACES = ["hover", "racing", "swing", "ricochet", "vertigo", "orbit"];
  for (const t of Object.keys(GAME_LINES) as PuzzleType[]) {
    const newest = { type: t, hoverRev: 99, goldrushRev: 99, binRev: 99, freekickRev: 99, alleyRollRev: 99, skylineRev: 99, rummyRev: 99 } as unknown as PuzzleData;
    check(linesFor(newest, false).length === 1 && linesFor(newest, true).length === (PLACES.includes(t) ? 0 : 1), `${t}: ${PLACES.includes(t) ? "in rooms only (read from the course)" : "in rooms and ranked"}`);
    if (!["racing", "swing", "ricochet", "vertigo", "orbit"].includes(t)) check(linesFor({ type: t } as PuzzleData, false).length === 0, `${t}: an older round, whose points differ, says nothing`);
  }
  const at = (r: Partial<Reading>): Reading => ({ sc: null, prevSc: null, gapMs: 1000, pr: null, gx: null, ...r });
  const says = (t: PuzzleType, r: Partial<Reading>, mark: number | null = null) => GAME_LINES[t]![0]!.is(at(r), mark);
  check(says("swing", { pr: 900 }) && !says("swing", { pr: 899 }) && !says("swing", {}) && says("orbit", { pr: 875 }) && !says("orbit", { pr: 874 }), "a place line comes at its place, never without one");
  check(says("racing", { gx: 500 }, 500) && !says("racing", { gx: 499 }, 500) && !says("racing", { gx: 500 }, null) && !says("hover", { gx: 9e6 }, null), "a course's own point, once it is known");
  check(says("skyline", { sc: 150 }) && !says("skyline", { sc: 149 }) && says("rummy", { sc: 120 }) && !says("rummy", { sc: 119 }) && !says("rummy", { sc: 140 }), "30 floors; six of seven cards, not seven");
  check(says("goldrush", { prevSc: 20, sc: 80 }) && !says("goldrush", { prevSc: 20, sc: 70 }) && !says("goldrush", { sc: 80 }) && !says("goldrush", { prevSc: 0, sc: 70, gapMs: 4000 }), "a big haul: a rise one trip alone explains");
  // Top Bins: every total ten shots can make, with and without corners.
  let topOk = true;
  for (let goals = 0; goals <= 10; goals++) for (let c = 0; c <= Math.min(4, goals); c++) if (topCorners(16 * goals + 10 * c) !== c) topOk = false;
  check(topOk && topCorners(7) === null && says("freekick", { sc: 26 }) && !says("freekick", { sc: 160 }) && !says("freekick", { sc: 0 }), "Top Bins: every total ten shots can make names its corners");
  // A jump that holds the wanted value: against every way of making it, worked out here from scratch.
  for (const [name, want, values, apart] of [["bintoss", 25, [10, 15, 20, 25], 2150], ["alleyroll", 24, [2, 4, 6, 8, 10, 12, 20, 24], 2150]] as const) {
    let ok = true;
    let said = 0;
    for (const gap of [1000, 1250, 2000, 4000]) {
      const most = Math.ceil(((Math.floor(gap / 1000) + 1) * 1000) / apart);
      const ways = new Map<number, number[][]>();
      const grow = (used: number[]) => {
        const sum = used.reduce((a, b) => a + b, 0);
        ways.set(sum, [...(ways.get(sum) ?? []), used]);
        if (used.length < most) for (const v of values) grow([...used, v]);
      };
      grow([]);
      for (let jump = 0; jump <= 80; jump++) {
        const got = mustHold(jump, want, values, gap, apart);
        const w = ways.get(jump) ?? [];
        if (got !== (w.length > 0 && w.every((u) => (u as number[]).includes(want)))) ok = false;
        if (got) said++;
      }
    }
    check(ok && said > 0, `${name}: said only when every way of making the rise has one (${said} rises)`);
  }
}

/* ------------------------------------------------------------------ 2. is out */
{
  const crash = { reveal: { outcome: "crash" } };
  for (const t of Object.keys(OUT_WORDS) as PuzzleType[]) {
    const yes = t === "outpost" ? { hearts: 0, ...crash } : crash;
    const no = t === "outpost" ? { hearts: 1, ...crash } : { reveal: { outcome: "finish" } };
    check(endedOut(t, yes, 20_000) && !endedOut(t, no, 20_000) && !endedOut(t, yes, 2_999) && !endedOut(t, yes, Number.NaN) && !endedOut(t, null, 20_000), `${t}: out only when its stored result says so with time left`);
  }
  check((ACTIVE_PUZZLE_TYPES as PuzzleType[]).filter((t) => !OUT_WORDS[t]).every((t) => !endedOut(t, { hearts: 0, ...crash }, 20_000)), "every other game only finishes");
  // The game's own reveal can say it: a run that ends in a crash is one of the reveal's outcomes for each.
  const reveals = ["src/lib/arcade/reveal.ts", "src/lib/arcade/revealStdParts.ts"].map(read).join("\n");
  check(/"crash"/.test(reveals), "the stored reveal has a crash outcome");
}

/* ------------------------------------------------------------------ 3. privacy, 4. the lead and the rest */
const seats = (n: number) => Array.from({ length: n }, (_, i) => ({ slot: i + 1, name: i ? `Player number ${i + 1}` : "Me" }));
const roundOf = (over: Partial<TickerRound> = {}): TickerRound => ({ puzzle: { type: "breaker" } as PuzzleData, arcade: true, mySlot: 1, seats: seats(4), ranked: false, dark: false, quietFromMs: null, mark: null, ...over });
interface Beat { t: number; hear?: [number, Partial<LivePacket>]; mine?: number; end?: number[] }
/** A round played through: every line said, and the resting text at each step. */
function play(round: TickerRound, beats: Beat[], until: number): { said: (TickerEvent & { t: number })[]; rests: string[] } {
  const t = new TickerTracker(round);
  const said: (TickerEvent & { t: number })[] = [];
  const rests: string[] = [];
  const left = [...beats].sort((a, b) => a.t - b.t);
  const done: number[] = [];
  for (let now = 0; now <= until; now += 200) {
    while (left[0] && left[0].t <= now) {
      const b = left.shift()!;
      if (b.hear) t.hear(b.hear[0], { t: b.t, ...b.hear[1] } as LivePacket, now, now);
      if (b.mine !== undefined) t.score(b.mine);
      if (b.end) done.push(...b.end);
      if (b.end) t.finished(done, now);
    }
    said.push(...t.step(now, now).map((e) => ({ ...e, t: now })));
    rests.push(j(t.rest(now, now)));
  }
  return { said, rests };
}
{
  const dark = play(roundOf({ dark: true, puzzle: { type: "swing" } as PuzzleData }), [{ t: 1000, hear: [2, { sc: 90, pr: 950, o: 1 }] }, { t: 1000, mine: 5 }, { t: 9000, end: [2] }], 20_000);
  check(j(dark.said.map((e) => [e.slot, e.words])) === j([[2, "finished"]]) && dark.rests.every((r) => /Nobody’s finished yet|1 of 3 done/.test(r)), `the dark final round: only who has finished (${j(dark.said)})`);

  const two = roundOf({ seats: seats(2), ranked: true, quietFromMs: 60_000 });
  const beats: Beat[] = [{ t: 0, mine: 10 }, { t: 1000, hear: [2, { sc: 30 }] }, { t: 50_000, hear: [2, { sc: 44 }] }];
  const base = play(two, beats, 90_000);
  const late = play(two, [...beats, { t: 60_000, hear: [2, { sc: 150, o: 1 }] }, { t: 61_000, hear: [2, { sc: 170 }] }, { t: 65_000, end: [2] }], 90_000);
  check(j(base) === j(late) && base.said.some((e) => e.words === "took the lead"), "a ranked match's last fifth: whatever the other player does, a finish included, changes nothing");
  check(late.rests.slice(300).every((r) => r === j(["Scores hidden until you both finish", ""])), "…and says why");
  check(ghostQuietFrom(0, 90_000) === 72_000, "the last fifth is the ghosts' own rule");
  const edge = play(roundOf({ seats: seats(2), ranked: true, quietFromMs: 10_000, puzzle: { type: "puckrush" } as PuzzleData }), [{ t: 9_900, end: [2] }], 20_000);
  check(edge.said.every((e) => e.t < 10_000), "a finish still waiting when the last fifth begins is never said");

  // The held score: rounds played twice, the finished players' own last readings changed after they finish.
  let same = 0;
  let lines = 0;
  for (let seed = 1; seed <= 300; seed++) {
    const r = stream(seed);
    const n = [2, 4, 8, 16][seed % 4]!;
    const type = (["breaker", "skyline", "rummy", "flow", "goldrush"] as const)[seed % 5]!;
    const round = roundOf({ seats: seats(n), puzzle: { type, skylineRev: 99, rummyRev: 99, goldrushRev: 99 } as unknown as PuzzleData, arcade: type !== "flow" });
    const a: Beat[] = [];
    const b: Beat[] = [];
    for (let s = 1; s <= n; s++) {
      const end = r() < 0.5 ? Math.floor(5_000 + r() * 40_000) : Infinity;
      let sc = 0;
      for (let t = Math.floor(r() * 4000); t < 60_000; t += 4000) {
        sc = Math.min(200, sc + Math.floor(r() * 30));
        const beat = (v: number): Beat => (s === 1 ? { t, mine: v } : { t, hear: [s, { sc: v }] });
        a.push(beat(sc));
        b.push(beat(t > end ? Math.floor(r() * 200) : sc));
      }
      if (end < Infinity) for (const l of [a, b]) l.push({ t: end, end: [s] });
    }
    const [x, y] = [play(round, a, 60_000), play(round, b, 60_000)];
    if (j(x) === j(y)) same++;
    lines += x.said.length;
    const ends = new Map(a.filter((q) => q.end).map((q) => [q.end![0]!, q.t]));
    if (x.said.some((e) => e.words !== "finished" && e.t > (ends.get(e.slot) ?? Infinity) + 200)) check(false, `seed ${seed}: a line about a finished player's play`);
    const first = Math.min(...[...ends].filter(([s]) => s !== 1).map(([, t]) => t));
    if (x.rests.some((q, i) => i * 200 > first + 200 && /ahead|behind|Level|\d(st|nd|rd|th) of/.test(q))) check(false, `seed ${seed}: a place shown after the first finish`);
  }
  check(same === 300 && lines > 1000, `300 random rounds: a finished player's later readings change nothing (${same} the same, ${lines} lines)`);
}
{
  // The lead: lasting, strict, not said of or past a finished player.
  const n = 4;
  const hold = leadHoldMs(n);
  const quick = play(roundOf(), [{ t: 0, hear: [2, { sc: 10 }] }, { t: hold - 400, hear: [3, { sc: 10 }] }], 6000);
  check(quick.said.length === 0, "a lead that a tie ends in time is never said");
  const lasting = play(roundOf(), [{ t: 0, hear: [2, { sc: 10 }] }], 6000);
  check(j(lasting.said.map((e) => [e.slot, e.words, e.you])) === j([[2, "took the lead", false]]) && lasting.said[0]!.t >= hold, "a lead that lasts is said once");
  const mine = play(roundOf(), [{ t: 0, hear: [2, { sc: 10 }] }, { t: 5000, mine: 20 }], 12_000);
  check(j(mine.said.map((e) => [e.slot, e.you])) === j([[2, false], [1, true]]), "yours is yours");
  const past = play(roundOf(), [{ t: 0, hear: [2, { sc: 50 }] }, { t: 4000, end: [2] }, { t: 8000, hear: [3, { sc: 60 }] }], 20_000);
  check(!past.said.some((e) => e.slot === 3), "passing a finished player isn't said: it would tell their held score");
  const sixteen = leadHoldMs(16);
  check(sixteen > 4000 && outWaitMs(16) > 4000, "16 players: a lead and an end wait for everyone's next packet");

  // How it ended.
  const out = play(roundOf(), [{ t: 5000, end: [2] }, { t: 5600, hear: [2, { o: 1 }] }, { t: 9000, end: [3] }], 20_000);
  check(j(out.said.map((e) => [e.slot, e.words, e.done])) === j([[2, "is out", false], [3, "finished", true]]), "one end, one line: is out, or finished");
  const plain = play(roundOf({ puzzle: { type: "flow" } as PuzzleData, arcade: false }), [{ t: 5000, end: [2] }], 9000);
  check(plain.said[0]?.t === 5000, "a game that only finishes says it at once");
  const wrong = play(roundOf({ puzzle: { type: "flow" } as PuzzleData, arcade: false }), [{ t: 4000, hear: [2, { o: 1 }] }, { t: 5000, end: [2] }], 9000);
  check(j(wrong.said.map((e) => [e.words, e.done])) === j([["finished", true]]), "…and `o` in one says nothing: finished");
  const own = play(roundOf(), [{ t: 5000, end: [1] }], 20_000);
  check(own.said.length === 0, "your own finish is not news to you");

  // The resting text.
  const rest = (beats: Beat[], until: number, over: Partial<TickerRound> = {}) => play(roundOf(over), beats, until).rests.at(-1);
  const all = (a: number, b: number, c: number, me: number): Beat[] => [{ t: 0, hear: [2, { sc: a }] }, { t: 0, hear: [3, { sc: b }] }, { t: 0, hear: [4, { sc: c }] }, { t: 0, mine: me }];
  check(rest(all(30, 20, 10, 25), 1000) === j(["2nd of 4", "5 behind Player number 2"]) && rest(all(30, 20, 10, 34), 1000) === j(["1st of 4", "4 ahead of Player number 2"]) && rest(all(30, 20, 10, 30), 1000) === j(["1st of 4", "Level with Player number 2"]), "your place, and the gap to the one that matters");
  check(rest([{ t: 0, hear: [2, { sc: 5 }] }, { t: 0, mine: 9 }], 1000) === j(["Nobody’s finished yet", ""]) && rest([{ t: 0, hear: [2, { sc: 5 }] }, { t: 0, mine: 9 }], SILENT_MS + 1000) === j(["1st of 4", "4 ahead of Player number 2"]), "no place until everyone has been heard, or has had long enough");
  check(rest(all(0, 0, 0, 0), 1000) === j(["Nobody’s finished yet", ""]) && rest(all(1, 2, 3, 4), 1000, { arcade: false }) === j(["Nobody’s finished yet", ""]), "nobody has a point, or a puzzle: no place");
  check(rest([...all(30, 20, 10, 25), { t: 500, end: [3] }], 1000) === j(["1 of 3 done", ""]) && rest([{ t: 0, end: [2] }], 1000, { seats: seats(2) }) === j(["Player number 2 finished", ""]), "from the first finish: how many are done");
}
{
  const ev = (slot: number, done = true, you = false): TickerEvent => ({ slot, words: done ? "finished" : "took the lead", you, done });
  const q = new TickerQueue();
  q.add([ev(2, false), ev(3, false), ev(1, false, true)]);
  const got = [0, 100, GATE_MS, 2 * GATE_MS, 3 * GATE_MS].map((t) => q.take(t)?.slots[0] ?? null);
  check(j(got) === j([1, null, 2, 3, null]), `yours first, then as they happened, ${GATE_MS} ms apart (${j(got)})`);
  q.add([ev(2), ev(3), ev(4), ev(5), ev(6, false)]);
  const joined = q.take(10_000)!;
  check(j(joined.slots) === j([5, 4, 3, 2]) && lineWho(joined, (s) => `P${s}`) === "P5 and 3 more" && q.take(11_000)?.slots[0] === 6, "a crowd of finishes joins as one line, the newest named");
  q.add([ev(2), ev(3), ev(4)]);
  check(q.take(20_000)?.slots.length === 1 && JOIN_OVER === 3, "three or fewer come in one by one");
  q.clear();
  check(q.take(99_999) === null && LIFE_MS === 6000 && SLIDE_MS === 280 && FADE_MS === 180, "cleared; the signed times");
}

/* ------------------------------------------------------------------ 5. the wire */
{
  const ctx = { mySeat: "1", seats: new Set(["1", "2"]), scoreMax: 200, roundStartMs: 0, roundEndMs: 90_000 } as unknown as Parameters<typeof decodePacket>[1];
  const sent = encodePacket({ k: "2", t: 1000, sc: 5, o: 1 }, 200);
  check(sent.o === 1 && decodePacket(sent, ctx)?.o === 1, "`o` goes out and comes in");
  check(!("o" in encodePacket({ k: "2", t: 1000, sc: 5 }, 200)) && !("o" in decodePacket({ k: "2", t: 1000, sc: 5 }, ctx)!), "a packet without it is as it was");
  check([0, 2, true, "1", null].every((o) => decodePacket({ k: "2", t: 1000, sc: 5, o }, ctx) === null), "anything else in it is refused");

  const run = (over: Partial<RaceFeedDeps>, score: number | null) => {
    let deliver: ((m: { payload: unknown }) => void) | null = null;
    const out: LivePacket[] = [];
    let timers: { at: number; id: number; fn: () => void }[] = [];
    let ids = 1;
    let now = 1000;
    const channel = {
      on(_: string, __: unknown, cb: (m: { payload: unknown }) => void) {
        deliver = cb;
        return channel;
      },
      subscribe(cb?: (s: string) => void) {
        cb?.("SUBSCRIBED");
        return channel;
      },
      send: async (m: { payload: LivePacket }) => {
        out.push(m.payload);
        return "ok";
      },
    };
    const deps = {
      opener: { open: () => channel, close: () => undefined },
      clock: { now: () => now, setTimeout: (fn: () => void, ms: number) => (timers.push({ at: now + ms, id: ids, fn }), ids++), clearTimeout: (id: unknown) => void (timers = timers.filter((x) => x.id !== id)) },
      serverNow: () => now, readScore: () => score, wantScore: () => () => undefined, publish: () => undefined, publishSeats: () => undefined, publishWatchers: () => undefined, readFollowing: () => null,
      ...over,
    } as unknown as RaceFeedDeps;
    const input: RaceFeedInput = { roomId: "11111111-2222-4333-8444-555555555555", round: 1, roundCount: 4, me: { key: "1", colour: "c" }, seats: [{ key: "1", colour: "c" }, { key: "2", colour: "d" }], scoreMax: 200, roundStartMs: 0, roundEndMs: 90_000, quietFromMs: null };
    const stop = startRaceFeed(input, deps);
    return { out, deliver: (p: unknown) => deliver?.({ payload: p }), step: async (ms: number) => { for (const end = now + ms; ; ) { const next = timers.sort((x, y) => x.at - y.at || x.id - y.id)[0]; if (!next || next.at > end) { now = end; break; } timers.shift(); now = next.at; next.fn(); await Promise.resolve(); } }, stop };
  };
  const kept: LivePacket[] = [];
  const a = run({ onPacket: (p) => kept.push(p), readOut: () => false }, 7);
  a.deliver({ k: "2", t: 1000, sc: 5 });
  a.deliver({ k: "2", t: 900, sc: 9 });
  a.deliver({ k: "2", t: 1100, sc: 999 });
  a.deliver({ k: "1", t: 1100, sc: 9 });
  await a.step(4000);
  check(j(kept) === j([{ k: "2", t: 1000, sc: 5 }]), "the ticker hears exactly the packets the feed keeps");
  check(a.out.length > 0 && a.out.every((p) => !("o" in p)), "nothing new is sent while a run goes on");
  a.stop();
  const b = run({ onPacket: () => undefined, readOut: () => true }, null);
  await b.step(4000);
  check(b.out.length > 0 && b.out.every((p) => p.o === 1), "a run that ended early says so");
  b.stop();
}

/* ------------------------------------------------------------------ 6. the switch */
{
  const { readSwitch } = await import("../src/lib/data/switches.server");
  const db = (row: unknown, error: unknown = null) => ({ from: (t: string) => ({ select: (c: string) => ({ eq: (k: string, v: string) => ({ maybeSingle: async () => (t === "app_switches" && c === "is_on" && k === "name" && v === "event_ticker" ? { data: row, error } : { data: { is_on: true }, error: "wrong read" }) }) }) }) }) as never;
  const on = await readSwitch(db({ is_on: true }), "event_ticker");
  const off = await readSwitch(db({ is_on: false }), "event_ticker");
  const none = await readSwitch(db(null), "event_ticker");
  check(on.data === true && !on.error && off.data === false && none.data === false, "on, off, and a missing row reads as off");
  const fn = read("src/lib/live/ticker/switch.functions.ts");
  check(/middleware\(\[requireSupabaseAuth\]\)/.test(fn) && /withinRateLimit/.test(fn) && /catch[\s\S]*return \{ on: false \}/.test(fn), "signed in, limited, and off on any failure");
  const sql = read("supabase/migrations/20261225210000_event_ticker_switch.sql");
  const run = sql.split("\n").filter((l) => !l.startsWith("--")).join("\n").trim();
  check(run === "INSERT INTO public.app_switches (name, is_on) VALUES ('event_ticker', true) ON CONFLICT (name) DO NOTHING;", "the migration adds the one row and nothing else");
  const hook = read("src/lib/live/ticker/useTickerOn.ts");
  check(/kept\.current\?\.key !== roundKey\) kept\.current = \{ key: roundKey, on: \(forced \?\? on\) && fits\(\) \}/.test(hook), "a round keeps the answer it started with, so its game never moves");
}

/* ------------------------------------------------------------------ 7. the look, and only listening */
{
  const css = read("src/components/live/event-ticker.css");
  const strip = read("src/components/live/EventTicker.tsx");
  const tokens = read("src/design/tokens.css");
  const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const token = (n: string) => hex(new RegExp(`--${n}:\\s*(#[0-9A-Fa-f]{6})`).exec(tokens)![1]!);
  const lum = (c: number[]) => { const [r, g, b] = c.map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }) as [number, number, number]; return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contrast = (a: number[], b: number[]) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p) as [number, number]; return (x + 0.05) / (y + 0.05); };
  const mix = (a: number[], b: number[], p: number) => a.map((v, i) => v * p + b[i]! * (1 - p));
  const base = token("jz-ticker");
  const share = [...css.matchAll(/var\(--tick-c\) (\d+)%, var\(--jz-ticker\)\)(?: (\d+)(px|%))?/g)].map((m) => Number(m[1]) / 100);
  check(share.length === 3 && share[0]! >= share[1]! && share[1]! >= share[2]!, "a line's colour is strongest under the player's face");
  const worst = Math.min(...Array.from({ length: 32 }, (_, i) => contrast([255, 255, 255], mix(token(`jz-player-${i}`), base, share[1]!))));
  check(worst >= 4.5, `white words on every player's colour: at least ${worst.toFixed(2)}:1`);
  const ink = token("jz-ticker-you-ink");
  check(contrast(ink, token("jz-ticker-you-from")) >= 4.5 && contrast(ink, token("jz-ticker-you-to")) >= 4.5 && contrast([255, 255, 255], token("jz-ticker-top")) >= 4.5 && contrast(token("jz-ticker-quiet"), token("jz-ticker-top")) >= 4.5, "your own line, and the resting text");
  const sizes = [...css.matchAll(/font-size:\s*([\d.]+)px/g)].map((m) => Number(m[1]));
  check(sizes.length >= 2 && Math.min(...sizes) >= 10 && /MIN_FONT_PX = 10;/.test(strip), "no text under 10 px");
  check(!/text-overflow|ellipsis|line-clamp|truncate/.test(css + strip) && !/["'`>][^"'`<]*…/.test(strip), "no \"…\"");
  check(/pointer-events: none/.test(css) && /height: 30px/.test(css), "30 px, and it takes no tap");
  check(/@media \(prefers-reduced-motion: reduce\) \{\s*\.tick-line \{\s*animation: none;\s*transition: none;/.test(css), "Reduce Motion: lines appear and go in place");
  check(!/#[0-9A-Fa-f]{3,8}\b/.test(css.replace(/\/\*[\s\S]*?\*\//g, "")), "tokens only");

  const files = readdirSync(join(import.meta.dir, "../src/lib/live/ticker")).map((f) => `src/lib/live/ticker/${f}`).concat("src/components/live/EventTicker.tsx");
  const froms = files.flatMap((f) => [...read(f).matchAll(/(?:from|import)\s*\(?\s*"([^"]+)"/g)].map((m) => m[1]!));
  check(!froms.some((m) => /liveInput|inputLog|submit|grade|scoring|publish|@\/puzzles|renderer|ArcadeCanvasStage/i.test(m)), "it imports nothing that writes to a run, a grade or a stage");
  check(!files.some((f) => /publishLiveScore|setLiveScore|wantLiveScore|localStorage|Math\.random/.test(read(f).replace(/\/\*[\s\S]*?\*\//g, ""))), "it writes no score, keeps nothing on the device");
  const walk = (d: string): string[] => readdirSync(join(import.meta.dir, "..", d)).flatMap((f) => (statSync(join(import.meta.dir, "..", d, f)).isDirectory() ? walk(`${d}/${f}`) : [`${d}/${f}`]));
  const knows = [...walk("src/lib/arcade"), ...walk("src/puzzles"), ...walk("src/components/puzzles")].filter((f) => /\.tsx?$/.test(f) && /live\/ticker|EventTicker/.test(read(f)));
  check(knows.length === 0, `no game's sim, renderer or stage knows it exists (${knows.join(", ") || "none"})`);
  const route = read("src/routes/duel.$code.tsx");
  check(/finishedPings\.length && !standingsUp && !tickerOn/.test(route) && /quietFromMs = ratedMatchId && phaseStart !== null && puzzle \? ghostQuietFrom\(/.test(route), "the room shows one or the other, never both; the ranked rule is the ghosts'");
  check(/\{inArena \? null : ticker\}/.test(read("src/components/duel/PhoneShell.tsx")), "a strip of its own under the header");
  check([...TICKER_ROOM.keys()].every((t) => (ACTIVE_PUZZLE_TYPES as string[]).includes(t)) && !hasTickerRoom("sudoku", 390, 844) && !hasTickerRoom("a new game" as PuzzleType, 390, 844), "only the games measured to have room for it, all live ones");
  check([...TICKER_ROOM.keys()].every((t) => hasTickerRoom(t, 375, 667) && hasTickerRoom(t, 390, 844) && !hasTickerRoom(t, 375, 553) && !hasTickerRoom(t, 768, 1024)), "…on both phones, never on a screen too short for it");
  check(hasTickerRoom("breaker", 390, 664) && !hasTickerRoom("gravity", 390, 664), "Safari with its bars showing: only the games measured there");
}

console.log(`event-ticker-check: ${passes} passed, ${failures.length} failed`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
console.log("PASS event-ticker-check: the signed words, each proved or silent; nothing private told; the order; the packet; the switch; the look");
process.exit(0);
