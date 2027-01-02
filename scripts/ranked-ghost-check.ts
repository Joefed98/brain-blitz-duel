/**
 * ranked-ghost-check (2 Jan 2027; docs/rated/ghosts.md): the opponent's ghost in a ranked race, and the seconds between the two.
 * No browser, no network.
 *
 *  1. The race games are the Ranked roster's, each with its reading, and each game's screen publishes its own.
 *  2. The ghost only watches: for all nine, a stored run played with its places read every tick off a frozen state, published and
 *     drawn from, ends in the same state, with the same log and the same score, as the run played alone.
 *  3. It moves every frame: each game's run sent as the room's channel sends it (batches, late, uneven and some lost) never stands
 *     still while its player moves, never jumps, and is close to where they are; a recorded run's the same.
 *  4. What the server and the room hold back: the hidden last fifth, the dark last game, another player's match, a game not reached.
 *  5. The gap: who is ahead and by how many seconds, against runs set a known time apart; quiet when there is nothing to say.
 *  6. The wire: inside the room's message budget, small, and a bad trail is left out with the rest of its packet kept.
 *  7. The drawing: nothing new without a ranked ghost, a small see-through figure in the opponent's colour with one, no name; and
 *     no ghost of the player's own best run anywhere.
 *
 *   bun scripts/ranked-ghost-check.ts
 */
import { createCanvas, Path2D as NapiPath2D } from "@napi-rs/canvas";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

(globalThis as unknown as { Path2D: unknown }).Path2D = NapiPath2D;
(globalThis as unknown as { OffscreenCanvas: unknown }).OffscreenCanvas = class {
  constructor(w: number, h: number) {
    return createCanvas(Math.max(1, w), Math.max(1, h));
  }
};

let passed = 0;
const failed: string[] = [];
function check(ok: boolean, label: string): void {
  if (ok) passed += 1;
  else failed.push(label);
  console.log(`  ${ok ? "ok" : "FAIL"} ${label}`);
}

const NINE = ["hover", "downhill", "slipstream", "racing", "swing", "ricochet", "orbit", "vertigo", "swerve"] as const;
type Game = (typeof NINE)[number];
type Run = { type: string; label: string; answer: string; score: number; puzzle: Record<string, unknown> & { type: string } };
const runs = (JSON.parse(readFileSync("scripts/fixtures/replay-runs.json", "utf8")) as { runs: Run[] }).runs;
const latest = (type: string): Run => runs.filter((r) => r.puzzle?.type === type).at(-1)!;
const TICK = 1000 / 60;

const { RANKED_ROSTER } = await import("../src/lib/duel/rankedRoster");
const { RIVAL_RACES, rivalRulesOf, RIVAL_SAMPLE_MS, RIVAL_DELAY_MS } = await import("../src/lib/live/rival/rules");
const { rivalReadOf } = await import("../src/lib/live/rival/readsAll");
const { courseProgressGame } = await import("../src/lib/live/courseProgress");
const { ghostRulesOf } = await import("../src/lib/live/ghostRules");
const { makeStepper, replayToEnd } = await import("../src/lib/replay/steppers");
type Sample = import("../src/lib/live/rival/rules").RivalSample;

/* ------------------------------------------------------------------ 1. the race games */
{
  check(JSON.stringify([...RIVAL_RACES].sort()) === JSON.stringify([...NINE].sort()), `the Ranked roster's races: ${RIVAL_RACES.join(", ")}`);
  check(RIVAL_RACES.every((t) => RANKED_ROSTER.includes(t)), "every one is on the Ranked roster");
  // The Storm is run about a field that closes in: places, but no course, so nobody in it is seconds ahead.
  const missed = RANKED_ROSTER.filter((t) => (ghostRulesOf(t) || courseProgressGame(t)) && !rivalRulesOf(t) && t !== "storm");
  check(!courseProgressGame("storm"), "The Storm has no course to be ahead on");
  check(missed.length === 0, `no game on the roster that is run along a course is left out (${missed.join(", ") || "none"})`);
  check(rivalRulesOf("flip") === null && rivalRulesOf("breaker") === null && rivalRulesOf("anagram") === null, "no other game is one");
  const screens: Record<Game, string> = { hover: "hoverSkim", downhill: "downhill", slipstream: "slipstream", racing: "racing", swing: "swing", ricochet: "ricochet", orbit: "orbit", vertigo: "vertigo", swerve: "swerveRace" };
  for (const [type, file] of Object.entries(screens)) {
    const src = readFileSync(`src/puzzles/${file}.tsx`, "utf8");
    check(new RegExp(`import \\{ ${type} as rivalRead \\} from "@/lib/live/rival/read`).test(src) && /rival=\{rivalRead\}/.test(src), `${type}: its screen gives its own place`);
  }
}

/* ------------------------------------------------------------------ 2. it only watches, and the runs for the rest */
const { OwnRun } = await import("../src/lib/live/rival/own");
const { setCourseGhostSource } = await import("../src/lib/arcade/courseGhosts.renderer");
const sum = (state: unknown): string => createHash("sha1").update(JSON.stringify(state)).digest("hex");
/** Any write to what it is given throws. */
function frozen<T>(v: T, seen = new WeakSet<object>()): T {
  if (v === null || typeof v !== "object" || seen.has(v)) return v;
  seen.add(v);
  return new Proxy(v as object, {
    get: (o, k, r) => {
      const q = Reflect.get(o, k, r) as unknown;
      const d = Object.getOwnPropertyDescriptor(o, k);
      return q !== null && typeof q === "object" && !(d && !d.configurable && !d.writable) && !ArrayBuffer.isView(q) && !(q instanceof Map) && !(q instanceof Set) ? frozen(q, seen) : q;
    },
    set: (_o, k) => {
      throw new Error(`wrote ${String(k)}`);
    },
    deleteProperty: (_o, k) => {
      throw new Error(`deleted ${String(k)}`);
    },
  }) as T;
}
/** Each game's stored run: its place at every tick. */
const truth = new Map<Game, Sample[]>();
{
  for (const type of NINE) {
    const run = latest(type), read = rivalReadOf(type)!, answer = run.answer;
    const alone: string[] = [];
    const a = replayToEnd(makeStepper(run.puzzle as never, answer)!, (state, tick) => void (tick % 120 === 0 && alone.push(sum(state))));
    const own = new OwnRun(), places: Sample[] = [], beside: string[] = [];
    let finite = true, wrote = "";
    const stepper = makeStepper(run.puzzle as never, answer)!;
    const b = replayToEnd(stepper, (state, tick) => {
      try {
        const at = read(frozen(state));
        if (!at || at.some((v) => !Number.isSafeInteger(v) || Math.abs(v) >= 1 << 24)) finite = false;
        else {
          places.push([Math.round(tick * TICK), ...at]);
          if (tick % 6 === 0) own.note(at, tick, tick * TICK + 40);
        }
      } catch (e) {
        wrote = (e as Error).message;
      }
      if (tick % 120 === 0) beside.push(sum(state));
    });
    truth.set(type, places);
    check(finite && places.length > 600, `${type}: a whole-number place at every tick of the stored run (${places.length}, ${String(Object.entries(run.puzzle).find(([k]) => /Rev$/.test(k) && k !== "puzzleScoreRev"))})`);
    check(wrote === "", `${type}: reading it writes nothing (${wrote || "a frozen state"})`);
    const score = (s: unknown, t: number) => JSON.stringify([sum(s), t]);
    check(alone.length > 4 && alone.join() === beside.join() && score(a.state, a.ticks) === score(b.state, b.ticks) && run.answer === answer && own.samples.length > 50, `${type}: the same state all run long, the same end, tick and log with the ghost as without (${alone.length} looks)`);
    const along = places.map((p) => p[4]);
    check(along.at(-1)! > along[0]! && Math.max(...along) - along[0]! > 0, `${type}: further along at the end than at the start`);
  }
}

/* ------------------------------------------------------------------ 3. it moves every frame */
const { LiveRival, viewAt } = await import("../src/lib/live/rival/track");
const { packTrail, unpackTrail } = await import("../src/lib/live/rival/wire");
/** A seeded chance, the same every run. */
const dice = (seed: number) => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
const far = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);
const at3 = (s: Sample) => [s[1], s[2], s[3]] as const;
/** What a viewer sees: how long it ever stood while its player moved, its longest single frame against theirs, and how far out it is. */
function watched(type: Game, view: (ms: number) => { at: readonly number[] } | null, from: number, to: number, late = RIVAL_DELAY_MS) {
  const list = truth.get(type)!, rules = rivalRulesOf(type)!, place = (ms: number) => list[Math.max(0, Math.min(list.length - 1, Math.round(ms / TICK) - 1))]!;
  // The player's own fastest frame anywhere on the run, jumps (a restart, a fall's set back) left out.
  const jump = (a: Sample, b: Sample) => [1, 2, 3].some((i) => Math.abs(b[i]! - a[i]!) > rules.snap / 4);
  let top = 0;
  for (let i = 1; i < list.length; i++) if (!jump(list[i - 1]!, list[i]!)) top = Math.max(top, far(at3(list[i - 1]!), at3(list[i]!)));
  const calm = (ms: number, span: number) => {
    for (let t = ms - span; t <= ms + 150; t += TICK) if (jump(place(t), place(t + TICK))) return false;
    return true;
  };
  let was: readonly number[] | null = null, still = 0, worstStill = 0, biggest = 0, frames = 0, moved = 0;
  const out: number[] = [];
  for (let ms = from; ms < to; ms += TICK) {
    const v = view(ms);
    if (!v) {
      was = null;
      continue;
    }
    frames += 1;
    const moving = far(at3(place(ms - late - 120)), at3(place(ms - late + 20))) > 24 && far(at3(place(ms - late - 1_000)), at3(place(ms - late - 850))) > 24;
    if (was && calm(ms, 1_600)) {
      const step = far(was, v.at);
      biggest = Math.max(biggest, step);
      if (step > 0) moved += 1;
      still = step < 0.01 && moving ? still + TICK : 0;
      worstStill = Math.max(worstStill, still);
      if (rules.lead !== null) out.push(Math.abs(v.at[rules.lead]! - at3(place(ms))[rules.lead]!) / Math.max(1e-9, Math.abs(at3(place(ms))[rules.lead]! - at3(place(ms - 1_000))[rules.lead]!)));
    }
    was = v.at;
  }
  out.sort((a, b) => a - b);
  return { top, biggest, worstStill, frames, moved, behind: out.length ? out[Math.floor(out.length / 2)]! : null };
}
{
  for (const type of NINE) {
    const rules = rivalRulesOf(type)!, list = truth.get(type)!, rnd = dice(77 + NINE.indexOf(type)), limit = list.at(-1)![0];
    // Their phone: a reading every 100 ms or so on the tick it finds, a packet every half second with the last second or so in it.
    const own = new OwnRun(), rival = new LiveRival(rules, RIVAL_DELAY_MS), mail: { at: number; batch: Sample[] }[] = [];
    let sent = 0, lost = 0, size = 0;
    for (let ms = 0, next = 500; ms < limit; ms += RIVAL_SAMPLE_MS) {
      const when = ms + rnd() * 16, tick = Math.floor(when / TICK);
      const p = list[tick - 1];
      if (p) own.note([p[1], p[2], p[3], p[4]], tick, when);
      if (ms < next) continue; // a packet every half second
      next += 500;
      const wire = JSON.parse(JSON.stringify(packTrail(own.samples))) as number[];
      if (!wire.length) continue;
      sent += 1;
      size = Math.max(size, JSON.stringify(wire).length);
      if (rnd() < 0.08) lost += 1;
      else mail.push({ at: when + 50 + rnd() * 180, batch: unpackTrail(wire, limit + 1_000)! });
    }
    mail.sort((a, b) => a.at - b.at);
    let post = 0;
    const seen = watched(type, (ms) => {
      for (; post < mail.length && mail[post]!.at <= ms; post++) rival.hear(mail[post]!.batch, ms);
      return rival.samples.length ? rival.view(ms) : null;
    }, 1_500, limit);
    check(seen.frames > 300 && seen.worstStill < 50, `${type}, live: a new place every frame, never stood for a packet to come (longest still ${Math.round(seen.worstStill)} ms, ${seen.frames} frames, ${sent} packets, ${lost} lost)`);
    check(seen.biggest <= seen.top * 2.5 + 32, `${type}, live: no step in it (longest frame ${Math.round(seen.biggest)}, its player's own ${Math.round(seen.top)})`);
    if (seen.behind !== null) check(seen.behind < 0.2, `${type}, live: level on the course is level on the screen, within a fifth of a second (half the time within ${seen.behind.toFixed(3)} s)`);
    check(size < 700, `${type}: a packet's places are ${size} characters at most`);

    const { packRival, rivalPart, unpackRival, RIVAL_TRACK_STEP } = await import("../src/lib/rated/rivalTrack");
    const kept = list.filter((_, i) => (i + 1) % RIVAL_TRACK_STEP === 0), run = unpackRival(rivalPart(packRival([[...at3(list[0]!), list[0]![4]] as never, ...kept.map((s) => [s[1], s[2], s[3], s[4]] as const)]), 1e9));
    const again = watched(type, (ms) => viewAt(run, ms, rules), 1_000, run.at(-1)![0], 0);
    check(again.worstStill < 50 && again.biggest <= again.top * 1.6 + 32, `${type}, recorded: a new place every frame and no step (longest still ${Math.round(again.worstStill)} ms, frame ${Math.round(again.biggest)} against ${Math.round(again.top)})`);
  }
}

/* ------------------------------------------------------------------ 4. what is held back */
{
  const { runTracks } = await import("../src/lib/rated/ghostTrack.server");
  const { opponentRun } = await import("../src/lib/rated/rated.server");
  const { unpackRival } = await import("../src/lib/rated/rivalTrack");
  const { puzzleTimeLimitMs } = await import("../src/lib/duel/registry");
  const { HIDDEN_FINISH_SHARE } = await import("../src/lib/rated/matchmaking");
  const stand = (tables: Record<string, unknown[]>) => ({
    from: (table: string) => {
      const rows = () => tables[table] ?? [];
      const q: Record<string, unknown> = {};
      for (const k of ["select", "eq", "in", "order", "limit", "is", "gt", "lt"]) q[k] = () => q;
      q["maybeSingle"] = q["single"] = async () => ({ data: rows()[0] ?? null, error: null });
      q["then"] = (ok: (v: unknown) => unknown) => Promise.resolve({ data: rows(), error: null }).then(ok);
      return q;
    },
  });
  const ask = (type: Game, o: { phase?: string; round?: number; kind?: string; user?: string; games?: unknown[] } = {}) => {
    const run = latest(type), tracks = runTracks(run.puzzle as never, run.answer)!;
    const game = { type, score: 1, limitMs: 1, timeMs: 1, ...(tracks.run ? { run: tracks.run } : {}), ...(tracks.ghost ? { ghost: tracks.ghost } : {}) };
    const db = stand({
      mm_matches: [{ id: "m", duel_id: "d", kind: o.kind ?? "recorded", recorded_games: { games: o.games ?? [game, game, game, game, game] } }],
      mm_match_players: [{ match_id: "m", user_id: "me", slot: 1 }],
      duels: [{ id: "d", phase: o.phase ?? "puzzle", current_round: o.round ?? 2, round_count: 5, puzzles_public: Array(5).fill(run.puzzle), status: "in_progress" }],
    });
    return opponentRun(db as never, o.user ?? "me", "m");
  };
  for (const type of NINE) {
    const got = await ask(type), limit = puzzleTimeLimitMs(latest(type).puzzle as never), cut = limit * (1 - HIDDEN_FINISH_SHARE), list = got ? unpackRival(got.run) : [];
    const real = truth.get(type)!, right = list.slice(1).every((s) => {
      const r = real[Math.round(s[0] / TICK) - 1]!;
      return s[1] === r[1] && s[2] === r[2] && s[3] === r[3] && s[4] === r[4];
    });
    check(!!got && got.round === 2 && list.length > 60 && right && list.at(-1)![0] < cut, `${type}: the server gives the run's own places, none from the hidden last fifth (last ${list.at(-1)?.[0]} ms of ${limit}, hidden from ${cut})`);
  }
  check((await ask("racing", { round: 5 })) === null, "nothing in the match's dark last game");
  check((await ask("racing", { phase: "intro" })) !== null && (await ask("racing", { phase: "round_title" })) !== null, "known before the race starts");
  check((await ask("racing", { phase: "round_complete" })) === null && (await ask("racing", { phase: "starting" })) === null, "nothing once it is over, nor before its game is named");
  check((await ask("racing", { user: "else" })) === null && (await ask("racing", { kind: "live" })) === null, "nothing for anyone not in the match, nor in a live one");
  const old = latest("racing"), ghost = runTracks(old.puzzle as never, old.answer)!.ghost!, earlier = { type: "racing", score: 1, limitMs: 1, timeMs: 1, ghost };
  const was = await ask("racing", { games: Array(5).fill(earlier) });
  check(!!was && was.run.d.length > 100, "a match made before these tracks still has its ghost, from the one it kept");
  check((await ask("vertigo", { games: Array(5).fill({ type: "vertigo", score: 1, limitMs: 1, timeMs: 1 }) })) === null, "and a game that kept none has none");

  const { startRaceFeed } = await import("../src/lib/live/raceFeed");
  const { PER_PLAYER_MESSAGES, RANKED_RACE_HZ } = await import("../src/lib/live/budget");
  const room = (round: number, o: { rival?: boolean; quiet?: number; seats?: number } = {}) => {
    let now = 0, id = 1, timers: { at: number; fn: () => void; id: number }[] = [], wantTrail = 0;
    const open: { sent: Record<string, unknown>[]; closed: boolean; deliver?: (m: { payload?: unknown }) => void }[] = [], heard: number[] = [];
    const seats = Array.from({ length: o.seats ?? 2 }, (_, i) => ({ key: String(i + 1), colour: "#123456", name: `P${i}` }));
    const stop = startRaceFeed(
      { roomId: "0d6f3c2a-1b2c-4d5e-8f90-1234567890ab", round, roundCount: 5, me: seats[0]!, seats, scoreMax: 200, roundStartMs: 1_000_000, roundEndMs: 1_090_000, quietFromMs: o.quiet ?? null, ghosts: null, ...(o.rival === false ? {} : { rival: true }) },
      {
        opener: {
          open() {
            const rec: (typeof open)[number] = { sent: [], closed: false };
            open.push(rec);
            const ch = { on: (_t: unknown, _f: unknown, cb: (m: { payload?: unknown }) => void) => ((rec.deliver = cb), ch), subscribe: (cb?: (s: string) => void) => (cb?.("SUBSCRIBED"), ch), send: async (m: { payload: Record<string, unknown> }) => (rec.sent.push(m.payload), "ok") };
            return ch as never;
          },
          close: () => void (open.at(-1)!.closed = true),
        },
        clock: { now: () => now, setTimeout: (fn: () => void, ms: number) => (timers.push({ at: now + ms, fn, id: id++ }), id - 1), clearTimeout: (h: unknown) => void (timers = timers.filter((t) => t.id !== h)) },
        serverNow: () => 1_000_000 + now,
        readScore: () => 40,
        wantScore: () => () => undefined,
        readGhost: () => null,
        wantGhost: () => () => undefined,
        publishGhosts: () => undefined,
        publish: () => undefined,
        readTrail: () => ((wantTrail += 1), [now, 10, 20, 0, 30]),
        hearTrail: (t: readonly number[]) => void heard.push(t.length),
      } as never,
    );
    const advance = async (ms: number) => {
      const end = now + ms;
      for (;;) {
        timers.sort((a, b) => a.at - b.at || a.id - b.id);
        const t = timers[0];
        if (!t || t.at > end) break;
        timers.shift();
        now = t.at;
        t.fn();
        await Promise.resolve();
      }
      now = end;
      await Promise.resolve();
    };
    return { stop, advance, open, heard, asked: () => wantTrail };
  };
  const pair = room(2);
  await pair.advance(10_000);
  const sends = pair.open[0]!.sent;
  check(pair.open.length === 1 && sends.every((p) => Array.isArray(p["tr"])) && sends.length >= 17 && sends.length <= 10 * RANKED_RACE_HZ + 1, `a live pair: places with each packet, on the room's one channel (${sends.length} in 10 s)`);
  check(RANKED_RACE_HZ * 2 <= PER_PLAYER_MESSAGES, `sent and received together: ${RANKED_RACE_HZ * 2} messages a second each, the agreed most being ${PER_PLAYER_MESSAGES}`);
  pair.open[0]!.deliver?.({ payload: { k: "2", t: 1_009_900, sc: 9, tr: [9_800, 1, 2, 0, 3] } });
  check(pair.heard.join() === "5", "the opponent's places reach the ghost");
  pair.open[0]!.deliver?.({ payload: { k: "7", t: 1_009_950, tr: [9_850, 1, 2, 0, 3] } });
  check(pair.heard.length === 1, "nobody else's do");
  pair.stop();
  const dark = room(5);
  await dark.advance(4_000);
  check(dark.open.length === 0 && dark.asked() === 0, "the dark last game: no channel, no place sent");
  dark.stop();
  const quiet = room(2, { quiet: 1_005_000 });
  await quiet.advance(5_600);
  const held = quiet.open[0]!.sent.length;
  await quiet.advance(4_000);
  check(quiet.open[0]!.closed && quiet.open[0]!.sent.length === held && quiet.open[0]!.sent.every((p) => Number(p["t"]) < 1_005_000), "from the hidden last fifth: the channel closes and no place leaves the phone");
  quiet.stop();
  const plain = room(2, { rival: false }), three = room(2, { seats: 3 });
  await plain.advance(6_000);
  await three.advance(6_000);
  check(plain.open[0]!.sent.length <= 7 && plain.open[0]!.sent.every((p) => !("tr" in p)) && three.open[0]!.sent.every((p) => !("tr" in p)), "an ordinary room, or more than two: one packet a second and no places, as before");
  plain.stop();
  three.stop();

  const { setRivalRace, rivalRaceNow, recordedSource } = await import("../src/lib/live/rival/store");
  let ms = 1_000;
  const list = truth.get("racing")!;
  setRivalRace({ source: recordedSource(rivalRulesOf("racing")!, list, () => 0), clock: () => ms, mine: () => list, quietFrom: 48_000 });
  const before = rivalRaceNow();
  ms = 48_000;
  check(before !== null && before.source.view(1_000) !== null && rivalRaceNow() === null, "on the phone the ghost and the gap stop together where the hidden last fifth starts");
  setRivalRace(null);
  check(rivalRaceNow() === null, "and there is none with no race on");
}

/* ------------------------------------------------------------------ 5. the gap */
{
  const { raceGap } = await import("../src/lib/rated/raceGap");
  const steady = (speed: number, from = 0): Sample[] => Array.from({ length: 300 }, (_, i) => [i * 100 + from, 0, 0, 0, i * 100 * speed] as const);
  const a = raceGap(steady(10), steady(8), 10_000)!;
  check(a.side === "me" && a.seconds === 2, `a quicker player is ahead by the time it takes the other to come there (${a.seconds} s, ${a.side})`);
  const b = raceGap(steady(8), steady(10), 10_000)!;
  check(b.side === "them" && b.seconds === 2, `and the other sees the same seconds the other way round (${b.seconds} s, ${b.side})`);
  for (const type of NINE) {
    const mine = truth.get(type)!.filter((_, i) => i % 6 === 0), by = 1_500, theirs = mine.map(([ms, ...p]) => [ms + by, ...p] as unknown as Sample), end = mine.at(-1)![0];
    const off = { me: 0, them: 0 };
    let n = 0;
    for (let ms = 6_000; ms < end; ms += 500) {
      // A run that stood still, or went back, came to its furthest place a while ago: the seconds are honestly more.
      const climbs = (t: number) => {
        const before = mine.filter((q) => q[0] <= t - 500), then = mine.filter((q) => q[0] > t - 500 && q[0] <= t + 200);
        return then.every((q, i) => q[4] > (i ? then[i - 1]![4] : Math.max(...before.map((r) => r[4]))));
      };
      if (!climbs(ms) || !climbs(ms - by)) continue;
      const me = raceGap(mine, theirs, ms), them = raceGap(theirs, mine, ms);
      n += 1;
      if (me?.side !== "me" || Math.abs(me.seconds - 1.5) > 0.11) off.me += 1;
      if (them?.side !== "them" || Math.abs(them.seconds - 1.5) > 0.11) off.them += 1;
    }
    check(n > 10 && off.me === 0 && off.them === 0, `${type}: one run against itself 1.5 s later is 1.5 s ahead all the way, and behind seen from the other side (${n} looks, ${off.me + off.them} out)`);
  }
  check(raceGap([], steady(1), 5_000) === null && raceGap(steady(1), [], 5_000) === null && raceGap(steady(1), steady(1), -1) === null, "nothing to say before either has a place");
  const line = readFileSync("src/components/rated/useRaceGap.ts", "utf8");
  check(/rivalRaceNow\(\)/.test(line) && !/submit|publish|score\(/.test(line), "the line reads the two runs and gives nothing back");
}

/* ------------------------------------------------------------------ 6. the wire */
{
  const { decodePacket, encodePacket } = await import("../src/lib/live/packet");
  const ctx = { seats: new Set(["1", "2"]), selfKey: "1", roundStartMs: 1_000_000, roundEndMs: 1_090_000, scoreMax: 200 } as never;
  const good = { k: "2", t: 1_010_000, sc: 12, tr: [9_000, 5, 6, 7, 8, 100, 1, 1, 1, 1] };
  check(JSON.stringify(decodePacket(encodePacket(good as never, 200), ctx)?.tr) === JSON.stringify(good.tr), "places go out and come in as they were");
  const bad: unknown[] = [[1, 2, 3], [9_000, 5, 6, 7, 8.5], [9_000, 5, 6, 7, 1 << 25], [9_000, 1, 1, 1, 1, -5, 1, 1, 1, 1], [200_000, 1, 1, 1, 1], "x", Array(500).fill(1), [Number.NaN, 1, 1, 1, 1]];
  check(bad.every((tr) => { const p = decodePacket({ ...good, tr }, ctx); return p !== null && p.sc === 12 && p.tr === undefined; }), `a list that is not a run's places is left out and the packet's score kept (${bad.length} kinds)`);
  check(decodePacket({ k: "2", t: 1_010_000, sc: 12 }, ctx)?.tr === undefined, "a page from before them sends none, and is heard as ever");
}

/* ------------------------------------------------------------------ 7. the drawing */
{
  const page = globalThis as { document?: unknown };
  page.document ??= { createElement: () => createCanvas(1, 1), documentElement: { dataset: {} } };
  const size = { width: 390, height: 730 };
  performance.now = () => 123_456;
  const { drawSvrWorld, svrNewView, svrSee } = await import("../src/lib/arcade/swerveRace.renderer");
  const { drawSlipstreamDay } = await import("../src/lib/arcade/slipstream2.renderer");
  const { drawVertigoRoll } = await import("../src/lib/arcade/vertigoRoll.renderer");
  const { drawHoverSkim } = await import("../src/lib/arcade/hoverSkim.renderer");
  const { drawGrapplerRace } = await import("../src/lib/arcade/grapplerRaceEnd.renderer");
  const { moonArtGameFor } = await import("../src/lib/arcade/ricochetNinja.renderer");
  const { orbitRev3ArtGame } = await import("../src/lib/arcade/orbit.renderer");
  type C = CanvasRenderingContext2D;
  const draws: Partial<Record<Game, (c: C, s: never) => void>> = {
    hover: (c, s) => drawHoverSkim(c, s, size),
    slipstream: (c, s) => drawSlipstreamDay(c, s, { x0: 0, y0: 0, x1: size.width, y1: size.height }),
    swing: (c, s) => drawGrapplerRace(c, s, size, true),
    ricochet: (c, s) => (moonArtGameFor(latest("ricochet").puzzle["ricoRev"] as number) as { draw: (c: C, s: never, z: unknown) => void }).draw(c, s, size),
    orbit: (c, s) => (orbitRev3ArtGame as unknown as { draw: (c: C, s: never, z: unknown) => void }).draw(c, s, size),
    vertigo: (c, s) => drawVertigoRoll(c, s, size, null),
    swerve: (c, s) => {
      const v = svrNewView(true);
      v.size = size;
      svrSee(v, s, 0);
      drawSvrWorld(c, v, size);
    },
  };
  /** A place a little way from the player, in the game's own units. */
  const near: Partial<Record<Game, readonly [number, number, number]>> = { hover: [40 * 256, 0, 0], slipstream: [0, 0, 0], swing: [40 * 256, 0, 0], ricochet: [60, 60, 0], orbit: [40 * 256, 0, 0], vertigo: [0, 0, 0], swerve: [1_500, 300, 0] };
  for (const [type, draw] of Object.entries(draws) as [Game, (c: C, s: never) => void][]) {
    const run = latest(type), stepper = makeStepper(run.puzzle as never, run.answer)!, read = rivalReadOf(type)!;
    const mid = Math.floor(stepper.lastTick / 3);
    let state = stepper.init(), ahead: unknown = null;
    for (let t = 1; t <= mid; t++) state = stepper.step(state, t);
    ahead = state;
    for (let t = mid + 1; t <= mid + 30; t++) ahead = stepper.step(structuredClone(ahead) as never, t);
    const before = sum(state);
    const frame = (colour: string | null): Uint8ClampedArray => {
      const at = read(type === "slipstream" || type === "vertigo" ? ahead : state)!, d = near[type]!;
      setCourseGhostSource(colour === null ? null : () => [{ key: "rival", name: "", colour, character: null, gx: at[0] + d[0], gy: at[1] + d[1], gz: at[2] + d[2], vel: [0, 0, 0], recorded: false, rival: true }], colour === null ? null : { colour, character: null });
      const canvas = createCanvas(size.width, size.height);
      draw(canvas.getContext("2d") as unknown as C, state as never);
      setCourseGhostSource(null);
      return canvas.getContext("2d").getImageData(0, 0, size.width, size.height).data as unknown as Uint8ClampedArray;
    };
    try {
      const none = frame(null), one = frame("#FF2020"), two = frame("#2040FF"), again = frame(null);
      let changed = 0, lean = 0;
      for (let i = 0; i < none.length; i += 4) if (none[i] !== one[i] || none[i + 1] !== one[i + 1] || none[i + 2] !== one[i + 2]) {
        changed += 1;
        lean += one[i]! - one[i + 2]! - (two[i]! - two[i + 2]!);
      }
      const share = changed / (none.length / 4);
      check(Buffer.from(none.buffer).equals(Buffer.from(again.buffer)), `${type}: with no ranked ghost, every pixel as before`);
      check(changed > 20 && share < 0.06 && lean > 0, `${type}: with one, a figure the player's own size in the opponent's colour (${changed} pixels, ${(share * 100).toFixed(2)} % of the frame)`);
      check(sum(state) === before, `${type}: drawing it leaves the state as it was`);
    } catch (e) {
      setCourseGhostSource(null);
      check(false, `${type}: drawn without error (${(e as Error).stack?.split("\n").slice(0, 3).join(" ")})`);
    }
  }
  // Grappler's ghost swings on its rope (the signed picture): the ring as it was sent, and a line to it while it is near.
  {
    const run = latest("swing"), stepper = makeStepper(run.puzzle as never, run.answer)!, read = rivalReadOf("swing")!, list = truth.get("swing")!;
    const rings = new Set(list.map((s) => s[3]));
    let between = 0;
    for (let ms = 0; ms < list[list.length - 1]![0]; ms += 7) if (!rings.has(viewAt(list.filter((_, i) => i % 6 === 0), ms, rivalRulesOf("swing")!)!.held)) between += 1;
    check(rings.size > 10 && between === 0, `swing: the ghost's ring is always one it held, never one between (${rings.size - 1} rings)`);
    let state = stepper.init();
    // (The first moment past tick 48 when he hangs from a ring: the forest of swingRev 24 starts on his feet.)
    for (let t = 1; t <= 48 || (t < 600 && read(state)![2] === 0); t++) state = stepper.step(state, t);
    const at = read(state)!;
    const inked = (held: number): number => {
      setCourseGhostSource(() => [{ key: "rival", name: "", colour: "#FF2020", character: null, gx: at[0] + 60 * 256, gy: at[1], gz: 0, held, vel: [0, 0, 0], recorded: false, rival: true }], { colour: "#FF2020", character: null });
      const canvas = createCanvas(size.width, size.height);
      draws.swing!(canvas.getContext("2d") as unknown as C, state as never);
      setCourseGhostSource(null);
      const d = canvas.getContext("2d").getImageData(0, 0, size.width, size.height).data;
      let red = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i]! > d[i + 1]! + 60 && d[i]! > d[i + 2]! + 60) red += 1;
      return red;
    };
    const [free, holding, far] = [inked(0), inked(at[2]), inked(40)];
    check(at[2] > 0 && holding > free + 40 && far === free, `swing: a rope to the ring it holds, none in the air or to a ring too far to be held (${free}, ${holding}, ${far} pixels)`);
  }
  const src = (f: string) => readFileSync(f, "utf8");
  const views = ["racing6View", "downhillMtnView", "slipstreamDayView", "vertigoStone3d", "swerverace3d"];
  check(views.every((v) => /new RivalGhost3d\(/.test(src(`src/lib/three/games/${v}.ts`)) && /ghost\??\.see\(/.test(src(`src/lib/three/games/${v}.ts`))), `the 3D views draw it: ${views.join(", ")}`);
  check(/raceGhost\(ctx, at, s0, z0, put\)/.test(src("src/lib/arcade/downhill3.renderer.ts")) && /drawGhostFigure\(g, rv\.ghost/.test(src("src/lib/arcade/racing6Flat.renderer.ts")), "and Downhill's and Apex's flat views");
  const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : /\.(ts|tsx)$/.test(e.name) ? [join(dir, e.name)] : []));
  const files = walk("src");
  const callers = files.filter((f) => /useRivalGhost\(/.test(src(f)) && !f.endsWith("useRivalGhost.ts"));
  check(callers.join() === "src/routes/duel.$code.tsx", `only the room's screen asks for it, so Practice has no ghost of anyone, the player's own best run included (${callers.join()})`);
  const givers = files.filter((f) => /giveRivalGhost\(/.test(src(f)) && !f.endsWith("useGhostLayer.ts"));
  check(givers.join() === "src/lib/live/rival/useRivalGhost.ts", "and nothing else hands the views a ranked ghost");
  const route = src("src/routes/duel.$code.tsx"), when = /const rivalRace = ([^;]+);/.exec(route)?.[1] ?? "";
  check(["!!ratedMatchId", "!isMulti", "!roundDark", "rivalRulesOf(puzzle.type)", "!isLiveRound(puzzle)"].every((q) => when.includes(q)), `a ranked match between two only, never its dark last game, and never a live server's round (${when.slice(0, 60)}…)`);
  const rival = walk("src/lib/live/rival");
  check(rival.every((f) => !/onSubmit|recordInput|\.step\(|submitAnswer/.test(src(f))), "nothing of the ghost's reaches an input log, a step or an answer");
}

console.log(`ranked-ghost-check: ${passed} passed, ${failed.length} failed`);
if (failed.length) {
  console.log(`FAIL: ${failed.join("; ")}`);
  process.exit(1);
}
console.log("PASS: the ranked ghost moves every frame, only watches, shows nothing the server hides, and the gap between the two is right");
