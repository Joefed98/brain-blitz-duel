/**
 * box-sounds-check: the performance box's sounds (docs/sound-cues/round-end.md), on a virtual clock with the real box, the
 * real cue listener and a stand-in for Web Audio.
 *
 *  1. For every score from 0 to 200 the landing starts in the very frame that first draws the final figure, once, and the
 *     count-up's last tick ends on it, at 60 frames a second and with dropped frames.
 *  2. One voice: no box sound is ever over another, none plays twice, every take takes its turn.
 *  3. A win, a loss, a 200, a late score, reduced motion, an offline round, Continue, and a box that leaves early.
 *  4. The sound setting is respected, and the box and its count draw exactly the same with sound on and off.
 *  5. Every game's finish, at its own lengths: its sound, then its category's sting, then the box, never over each other;
 *     the board's older end sounds stay out of it; the box, reduced motion and leaving each cut it short.
 */
import { readFileSync, statSync } from "node:fs";
import { Window } from "happy-dom";

const failures = new Set<string>();
let passes = 0;
const ok = (cond: boolean, message: string) => {
  if (cond) passes++;
  else if (!failures.has(message)) {
    failures.add(message);
    console.log(`FAIL ${message}`);
  }
};

/* ------------------------------------------------------------------ the page, its clock and its audio */

const window = new Window({ width: 390, height: 844 });
Object.assign(globalThis, {
  window,
  document: window.document,
  navigator: window.navigator,
  localStorage: window.localStorage,
  Event: window.Event,
  CustomEvent: window.CustomEvent,
  HTMLElement: window.HTMLElement,
  IS_REACT_ACT_ENVIRONMENT: true,
});
(window as unknown as { matchMedia: unknown }).matchMedia = () => ({
  matches: false,
  addEventListener() {},
  removeEventListener() {},
});

type Start = { url: string; at: number; from: number; stop: number; fadeFrom: number };
let clock = 0;
let sources: Start[] = [];
const param = (own?: (from: number) => void) => ({
  value: 1,
  setValueAtTime(_v: number, at: number) {
    own?.(at * 1000);
  },
  linearRampToValueAtTime() {},
  cancelScheduledValues() {},
  setTargetAtTime() {},
});
const lengthOf = new Map<string, number>();
class FakeContext {
  state = "running";
  destination = {};
  get currentTime() {
    return clock / 1000;
  }
  resume = async () => {};
  suspend = async () => {};
  addEventListener() {}
  createOscillator = () => ({
    connect: (n: unknown) => n,
    start() {},
    stop() {},
    frequency: param(),
    addEventListener() {},
  });
  createBuffer = () => ({
    duration: 0,
    length: 1,
    numberOfChannels: 1,
    sampleRate: 44100,
    getChannelData: () => new Float32Array(1),
  });
  decodeAudioData = async (bytes: ArrayBuffer) => {
    const url = new TextDecoder().decode(bytes);
    const seconds = (lengthOf.get(url) ?? 500) / 1000;
    return {
      url,
      duration: seconds,
      length: Math.round(seconds * 44100),
      numberOfChannels: 1,
      sampleRate: 44100,
      getChannelData: () => new Float32Array(1),
    };
  };
  createGain() {
    const node = {
      row: null as Start | null,
      gain: param((from) => node.row && (node.row.fadeFrom = from)),
      connect: (n: unknown) => n,
    };
    return node;
  }
  createBufferSource() {
    let row: Start | null = null;
    let out: ReturnType<FakeContext["createGain"]> | null = null;
    const source = {
      buffer: null as { url?: string; duration: number } | null,
      playbackRate: param(),
      connect: (n: ReturnType<FakeContext["createGain"]>) => ((out = n), n),
      start(at = clock / 1000, from = 0) {
        if (!source.buffer?.url) return;
        row = {
          url: source.buffer.url,
          at: at * 1000,
          from: from * 1000,
          stop: Infinity,
          fadeFrom: Infinity,
        };
        row.stop = row.at + source.buffer.duration * 1000 - row.from;
        if (out) out.row = row;
        sources.push(row);
      },
      stop(at = clock / 1000) {
        if (row) row.stop = Math.min(row.stop, at * 1000);
      },
      addEventListener() {},
    };
    return source;
  }
}
Object.assign(window, { AudioContext: FakeContext });
Object.assign(globalThis, {
  AudioContext: FakeContext,
  fetch: async (url: string) => ({
    ok: true,
    arrayBuffer: async () => new TextEncoder().encode(String(url)).buffer,
  }),
});

const { act, createElement: h } = await import("react");
const { createRoot } = await import("react-dom/client");
const { SOUND_MANIFEST } = await import("../src/lib/fx/manifest");
const { SOUND_CUE_EVENT } = await import("../src/lib/fx/soundCues");
const sound = await import("../src/lib/sound");
const S = await import("../src/lib/roundEnd/boxSounds");
const T = await import("../src/lib/roundEnd/timing");
const { default: RoundEndBox } = await import("../src/components/roundEnd/RoundEndBox");
const { usePerformanceBox } = await import("../src/components/roundEnd/performanceBox");
const { puzzleRoundEnd } = await import("../src/lib/roundEnd/types");
type Result = import("../src/lib/roundEnd/result").RoundEndResult;
type PuzzleData = import("../src/lib/duel/types").PuzzleData;

const slots = Object.entries(SOUND_MANIFEST).filter(([id]) => id.startsWith("shared.box."));
for (const e of Object.values(SOUND_MANIFEST)) if (e.url) lengthOf.set(e.url, e.ms);
const cueOf = new Map(slots.map(([id, e]) => [e.url!, id]));

sound.installSoundCueBridge();
sound.unlockAudio();
sound.loadAllSounds();
for (let i = 0; i < 200 && !slots.every(([id]) => sound.cueHasFile(id)); i++)
  await new Promise((r) => setTimeout(r, 10));
ok(
  slots.length === 21 && slots.every(([id]) => sound.cueHasFile(id)),
  `the box's 21 files are loaded before it needs them (${slots.length})`,
);
for (const [id, e] of slots) ok(statSync(`public${e.url}`).size > 1000, `${id}: its file is there`);

// From here the page's clock is ours.
const real = { now: performance.now.bind(performance), setTimeout, clearTimeout };
let jobs: { id: number; at: number; run: () => void }[] = [];
let ids = 1;
const later = (run: () => void, ms = 0) => (jobs.push({ id: ids, at: clock + ms, run }), ids++);
const drop = (id: unknown) => void (jobs = jobs.filter((j) => j.id !== id));
function virtual(on: boolean) {
  clock = on ? 0 : clock;
  jobs = [];
  performance.now = on ? () => clock : real.now;
  Object.assign(globalThis, {
    setTimeout: on ? later : real.setTimeout,
    clearTimeout: on ? drop : real.clearTimeout,
    requestAnimationFrame: (run: (t: number) => void) =>
      later(() => run(clock), frame() - (clock % 1)),
    cancelAnimationFrame: drop,
  });
}
let frame = () => 1000 / 60;

/* ------------------------------------------------------------------ one box, played through */

let said: { cue: string; at: number }[] = [];
window.addEventListener(SOUND_CUE_EVENT, (e) => {
  const { cue } = (e as unknown as CustomEvent<{ cue: string }>).detail;
  said.push({ cue, at: clock });
});
let drawn: { at: number; score: number | null; stage: string; text: string }[] = [];
let press = () => {};
const Box = () => {
  const box = usePerformanceBox();
  press = box.button.onPress;
  drawn.push({
    at: clock,
    score: box.score.shown,
    stage: box.stage,
    text: JSON.stringify([box.score, box.parts, box.line, box.stage]),
  });
  return null;
};
const definition = puzzleRoundEnd({ finishMs: { win: 3000, loss: 2500 }, Box });
const puzzle = { type: "sudoku" } as unknown as PuzzleData;
const result = (score: number, base = Math.min(score, 150)): Result => ({
  correct: score >= 150,
  score,
  msRemaining: 40_000,
  answer: "x",
  extra: { parts: { kind: "finish", base, speed: score - base } },
  errors: 0,
});
interface Play {
  score: number | Result;
  win?: boolean;
  still?: boolean;
  /** When the score arrives, ms after the box. */
  scoreAt?: number;
  pressAt?: number[];
  leaveAt?: number;
  type?: string;
}
function play({
  score,
  win,
  still = false,
  scoreAt = 0,
  pressAt = [],
  leaveAt = 4000,
  type,
}: Play) {
  virtual(true);
  said = [];
  sources = [];
  drawn = [];
  let pressed = 0;
  const stored = typeof score === "number" ? result(score) : score;
  const root = createRoot(document.createElement("div"));
  const render = (r: Result | null) =>
    void act(() =>
      root.render(
        h(RoundEndBox, {
          puzzle: type ? ({ type } as unknown as PuzzleData) : puzzle,
          definition,
          outcome:
            (win ?? (stored.score ?? 0) >= 150)
              ? { result: "win" }
              : { result: "loss", cause: "clock" },
          result: r,
          still,
          onNext: () => void pressed++,
        }),
      ),
    );
  render(scoreAt > 0 ? null : stored);
  if (scoreAt > 0) later(() => render(stored), scoreAt);
  for (const at of pressAt) later(() => void act(() => press()), at);
  later(() => void act(() => root.unmount()), leaveAt);
  while (jobs.length && clock < 8000) {
    jobs.sort((a, b) => a.at - b.at || a.id - b.id);
    const job = jobs.shift()!;
    clock = Math.max(clock, job.at);
    act(() => void job.run());
  }
  virtual(false);
  const heard = sources
    .filter((s) => cueOf.has(s.url))
    .map((s) => ({ ...s, cue: cueOf.get(s.url)! }));
  return { said, heard, drawn, pressed, cues: said.map((s) => s.cue) };
}
type Played = ReturnType<typeof play>;
const family = (cue: string) => cue.replace(/^shared\.box\./, "").replace(/\d$/, "");
const names = (p: Played) => p.cues.map(family).join(" ");
/** Never two at once: each sound is on its way out by the time the next begins, and gone a handover later. */
function oneVoice(p: Played, name: string) {
  p.heard.forEach((s, i) => {
    const next = p.heard[i + 1];
    if (!next) return;
    ok(
      s.stop <= next.at + 0.01 ||
        (s.fadeFrom <= next.at + 0.01 && s.stop <= next.at + sound.BOX_HANDOVER_MS + 0.01),
      `${name}: ${family(s.cue)} makes way for ${family(next.cue)}`,
    );
  });
}

/* ------------------------------------------------------------------ 1. every score */

const frames: [string, () => number][] = [
  ["60 frames a second", () => 1000 / 60],
  [
    "dropped frames",
    (() => {
      let i = 0;
      return () => [17, 17, 50, 17, 33, 84, 17][i++ % 7]!;
    })(),
  ],
];
let worst = 0;
for (const [pace, next] of frames) {
  frame = next;
  for (let score = 0; score <= 200; score++) {
    const p = play({ score });
    const name = `score ${score}, ${pace}`;
    const counting = p.drawn.filter((d) => d.stage !== "arriving");
    const final = counting.find((d) => d.score === score)!;
    const land = p.said.filter((s) => /land|perfect/.test(s.cue));
    ok(
      land.length === 1 && land[0]!.at === final.at,
      `${name}: lands once, in the frame that first draws it (${land.map((l) => l.at)} / ${final.at})`,
    );
    ok(
      !!land[0] && family(land[0].cue) === (score === 200 ? "perfect" : "land"),
      `${name}: 200 has its own landing`,
    );
    const count = p.heard.find((s) => family(s.cue) === "count");
    ok(!!count === score > 0, `${name}: it counts up unless there is nothing to count`);
    if (count) {
      const take = S.COUNT_TAKES.find((t) => t.cue === count.cue)!;
      const start = counting[0]!.at;
      const ends = count.at + take.ticks * take.tickMs - count.from;
      ok(
        Math.abs(ends - (start + S.scoreLandsAt(score))) < 0.01,
        `${name}: the last tick ends as the figure lands`,
      );
      ok(
        count.at >= start - 0.01 && count.at - start < take.tickMs,
        `${name}: the climb starts with the count`,
      );
      const tick = count.from / take.tickMs;
      ok(Math.abs(tick - Math.round(tick)) < 1e-6, `${name}: it starts on a tick`);
      worst = Math.max(worst, final.at - ends);
      ok(
        final.at >= ends - 0.01 && final.at - ends <= 84.01,
        `${name}: the landing is the next frame after it (${(final.at - ends).toFixed(1)} ms)`,
      );
      const heard = p.heard.find((s) => /land|perfect/.test(s.cue))!;
      ok(
        count.stop <= heard.at + sound.BOX_HANDOVER_MS + 0.01,
        `${name}: the count-up is over when it lands`,
      );
    }
    ok(
      new Set(p.said.map((s) => `${s.cue}@${s.at}`)).size === p.said.length,
      `${name}: nothing plays twice`,
    );
    const paid = (score > 0 ? 1 : 0) + (score > 150 ? 1 : 0);
    ok(
      names(p) ===
        [
          score >= 150 ? "win" : "loss",
          ...(score ? ["count"] : []),
          score === 200 ? "perfect" : "land",
          ...Array(paid).fill("part"),
          "line",
        ].join(" "),
      `${name}: arrival, count, landing, a sound a paid part, the line (${names(p)})`,
    );
    oneVoice(p, name);
  }
}
frame = frames[0]![1];
for (let v = 0; v <= 200; v++) {
  let first = 0;
  while (S.counted(v, first, T.BOX_SCORE_MS) !== v) first += 0.25;
  ok(
    Math.abs(first - S.scoreLandsAt(v)) <= 0.25,
    `${v}: scoreLandsAt is when the figure first shows (${first} / ${S.scoreLandsAt(v)})`,
  );
}
console.log(
  `landing: in the frame that draws the figure for all 201 scores; the climb ends at most ${worst.toFixed(1)} ms before it (one dropped frame)`,
);

/* ------------------------------------------------------------------ 2. taking turns */

for (const kind of Object.keys(S.TURNS) as (keyof typeof S.TURNS)[]) {
  const all = S.TURNS[kind].length;
  const takes = Array.from({ length: all * 3 }, () => S.nextTake(kind));
  ok(all === (kind === "loss" ? 2 : 3), `${kind}: the takes Joe asked for (${all})`);
  ok(
    new Set(takes).size === all && takes.every((t, i) => i === 0 || t !== takes[i - 1]),
    `${kind}: its takes in turn (${takes.map((t) => t.at(-1)).join("")})`,
  );
}
for (let i = 0; i < 4; i++) {
  const p = play({ score: 200, type: "snake" });
  ok(
    p.cues.includes("shared.box.count3") && p.cues.includes("shared.box.perfect2"),
    `a Retro game: its own count-up and 200 every time (${p.cues})`,
  );
}

/* ------------------------------------------------------------------ 3. the other ways a box goes */

{
  const late = play({ score: 184, scoreAt: 1500 });
  ok(
    names(late) === "win count land part part line",
    `a late score: the count waits for it (${names(late)})`,
  );
  ok(late.heard[0]!.stop >= 1300, "a late score: the arrival plays out");
  oneVoice(late, "a late score");
  const still = play({ score: 184, still: true });
  ok(
    names(still) === "win part part line",
    `reduced motion, score in: the arrival is the landing (${names(still)})`,
  );
  const top = play({ score: 200, still: true });
  ok(
    names(top) === "perfect part part line",
    `reduced motion, a 200: its own landing at once (${names(top)})`,
  );
  const stillLate = play({ score: 90, still: true, scoreAt: 900 });
  ok(
    names(stillLate) === "loss land part line" && stillLate.said[1]!.at === 900,
    `reduced motion, a late score: lands as it is drawn (${names(stillLate)})`,
  );
  for (const p of [still, top, stillLate]) oneVoice(p, "reduced motion");
  const offline = play({
    score: {
      ...result(0),
      score: null,
      correct: null,
      offline: { status: "pending", score: null },
    } as unknown as Result,
    win: true,
  });
  ok(names(offline) === "win", `offline with no score: the arrival alone (${names(offline)})`);

  const four = play({ score: 200, leaveAt: 350 + T.ROOM_BOX_MS });
  ok(
    family(four.said.at(-1)!.cue) === "line" && four.said.at(-1)!.at < T.ROOM_BOX_MS,
    "a room's own box length holds the whole sequence",
  );

  for (const at of [0, 100, 400, 700, 1000, 1300, 1700]) {
    const p = play({ score: 184, pressAt: [at, at + 60], leaveAt: 3000 });
    const after = p.said.filter((s) => s.at >= at && !(at === 0 && family(s.cue) === "win"));
    ok(
      after.length === 1 && family(after[0]!.cue) === "continue",
      `Continue at ${at} ms: its one sound, and nothing after it (${after.map((s) => s.cue)})`,
    );
    ok(p.pressed === 2, "every press still reaches the round");
    oneVoice(p, `Continue at ${at} ms`);
    const left = play({ score: 184, leaveAt: at });
    ok(
      left.said.every((s) => s.at <= at) &&
        left.heard.every((s) => s.stop <= Math.max(at, s.at) + 90.01),
      `the box leaves at ${at} ms: everything stops`,
    );
  }
  const gone = play({ score: 184, pressAt: [1000], leaveAt: 1001 });
  const last = gone.heard.at(-1)!;
  ok(
    family(last.cue) === "continue" &&
      last.stop - last.at >= SOUND_MANIFEST[last.cue as keyof typeof SOUND_MANIFEST].ms - 1,
    "Continue's sound finishes over the reveal",
  );
  ok(gone.pressed === 1, "Continue is not held up by its sound");

  const slot = SOUND_MANIFEST["sudoku.box"];
  slot.url = "/sounds/shared.box.win1.mp3";
  const own = play({ score: 184 });
  slot.url = null;
  ok(
    names(own).startsWith("count "),
    `a game with its own box sound keeps it alone (${names(own)})`,
  );
}

/* ------------------------------------------------------------------ 4. the setting, and the picture */

{
  const picture = (p: Played) => p.drawn.map((d) => `${d.at.toFixed(2)} ${d.text}`).join("\n");
  for (const score of [0, 7, 149, 150, 200]) {
    const on = play({ score });
    sound.setMuted(true);
    const off = play({ score });
    sound.setMuted(false);
    ok(on.heard.length > 0 && off.heard.length === 0, `score ${score}: sound off is silent`);
    ok(
      picture(on) === picture(off),
      `score ${score}: the box draws the same, frame for frame, with sound on and off`,
    );
  }
  const hook =
    readFileSync("src/components/roundEnd/useBoxSounds.ts", "utf8") +
    readFileSync("src/lib/roundEnd/boxSounds.ts", "utf8");
  ok(
    !/haptic|vibrat|Math\.random|recordInput|onSubmit|localStorage|supabase|fetch\(/.test(hook),
    "sounds only: no haptics, nothing written",
  );
}

/* ------------------------------------------------------------------ 5. every game's finish */

{
  const F = await import("../src/lib/roundEnd/finishSounds");
  const { soundCue } = await import("../src/lib/fx/soundCues");
  const { ACTIVE_PUZZLE_TYPES } = await import("../src/lib/duel/registry");
  const { loadGameDef } = await import("../src/lib/duel/gameLoader");
  type Entry = import("../src/lib/fx/manifest").SoundEntry;
  type Definition = import("../src/lib/roundEnd/types").RoundEndDefinition;
  const manifest = SOUND_MANIFEST as Record<string, Entry | undefined>;
  const games = ACTIVE_PUZZLE_TYPES.filter((t) => t !== "reaction");
  const files = Object.entries(manifest).filter(
    ([id, e]) => /^[a-z0-9]+\.(finish|sting)\.(win|loss)$/.test(id) && e!.url,
  );
  for (const [id, e] of files)
    ok(statSync(`public${e!.url}`).size > 1000, `${id}: its file is there`);

  /** One finish on the page's clock: `ms` before the box, which is announced then (unless the screen is left first). */
  const run = (
    cue: string,
    ms: number,
    o: {
      still?: boolean;
      leaveAt?: number;
      muted?: boolean;
      also?: [number, string][];
      before?: string;
    } = {},
  ) => {
    virtual(true);
    sources = [];
    said = [];
    sound.setMuted(o.muted ?? false);
    if (o.before) soundCue(o.before);
    F.announceFinish(cue, ms, o.still ?? false);
    for (const [at, other] of o.also ?? []) later(() => soundCue(other), at);
    if (o.leaveAt !== undefined) later(() => (F.cancelSting(), sound.stopFinishSound()), o.leaveAt);
    else later(() => (F.cancelSting(), soundCue("shared.box.win2")), ms);
    while (jobs.length && clock < 9000) {
      jobs.sort((a, b) => a.at - b.at || a.id - b.id);
      const job = jobs.shift()!;
      clock = Math.max(clock, job.at);
      job.run();
    }
    virtual(false);
    sound.setMuted(false);
    return [...sources];
  };
  const url = (id: string) => manifest[id]?.url ?? null;
  const box = url("shared.box.win2")!;
  let stings = 0;
  let cut = 0;
  for (const type of games) {
    // Its files as its round has them (buffers are held by slot; nothing here waits on a network).
    sound.loadGameSounds(type);
    const mine = files.filter(([id]) => id.startsWith(`${type}.`)).map(([id]) => id);
    for (let i = 0; i < 200 && !mine.every((id) => sound.cueHasFile(id)); i++)
      await new Promise((r) => setTimeout(r, 5));
    ok(
      mine.every((id) => sound.cueHasFile(id)),
      `${type}: its finish sounds load with the game`,
    );
    const definition = ((await loadGameDef(type as never)) as { roundEnd?: Definition }).roundEnd;
    for (const how of ["win", "loss"] as const) {
      const finish = `${type}.finish.${how}`;
      const sting = `${type}.sting.${how}`;
      const own = url(finish);
      const lengths = !definition
        ? [T.ROUND_END_FINISH_MIN_MS, T.ROUND_END_FINISH_MAX_MS]
        : typeof definition.finishMs[how] === "number"
          ? [definition.finishMs[how] as number]
          : Object.values(definition.finishMs[how] as Record<string, number>);
      for (const finishMs of lengths) {
        const ms = finishMs + (definition?.marquee ? T.ROUND_END_MARQUEE_MS : 0);
        const name = `${finish} (${ms} ms)`;
        const heard = run(finish, ms);
        const fits = !!url(sting) && (manifest[sting]!.afterMs ?? 0) + manifest[sting]!.ms <= ms;
        const want = [...(own ? [own] : []), ...(fits ? [url(sting)] : []), box];
        ok(
          heard.map((s) => s.url).join() === want.join(),
          `${name}: its sound, its sting, the box (${heard.map((s) => s.url)})`,
        );
        if (definition && url(sting)) ok(fits, `${name}: its sting fits before the box`);
        if (fits) stings++;
        heard.forEach((s, i) => {
          const next = heard[i + 1];
          if (!next) return;
          ok(
            s.stop <= next.at + 0.01 ||
              (s.fadeFrom <= next.at + 0.01 && s.stop <= next.at + sound.BOX_HANDOVER_MS + 0.01),
            `${name}: ${s.url} makes way for ${next.url}`,
          );
          if (s.url === url(sting))
            ok(
              s.stop <= ms + 0.01 || s.at + manifest[sting]!.ms <= ms + 0.01,
              `${name}: the sting is heard whole`,
            );
        });
        if (own) ok(heard[0]!.at === 0, `${name}: it starts with the finish`);
        ok(heard.at(-1)!.at === ms, `${name}: the box is not held up`);
        const still = run(finish, T.ROUND_END_STILL_MS, { still: true });
        ok(
          still.map((s) => s.url).join() === [...(own ? [own] : []), box].join(),
          `${name}: reduced motion plays no sting`,
        );
        if (still.length === 2 && still[0]!.fadeFrom < Infinity) cut++;
        for (const leaveAt of [300, manifest[sting]?.afterMs ?? 900, ms - 200]) {
          const left = run(finish, ms, { leaveAt });
          ok(
            left.every((s) => s.at <= leaveAt && s.stop <= leaveAt + 90.01),
            `${name}: left at ${leaveAt} ms, everything stops`,
          );
        }
        ok(run(finish, ms, { muted: true }).length === 0, `${name}: sound off is silent`);
      }
    }
  }
  // The board's own older end sounds: out while the finish plays, back afterwards, and untouched in a game with no file.
  sound.loadGameSounds("freecell");
  sound.loadGameSounds("laser");
  for (
    let i = 0;
    i < 200 && !(sound.cueHasFile("laser.boardWin") && sound.cueHasFile("freecell.win"));
    i++
  )
    await new Promise((r) => setTimeout(r, 5));
  const beam = url("laser.boardWin")!;
  ok(
    !run("laser.finish.win", 3400, { also: [[200, "laser.boardWin"]] }).some((s) => s.url === beam),
    "a board's older win chime stays out of its finish sound",
  );
  ok(
    run("laser.finish.win", 9000, { also: [[8000, "laser.boardWin"]] }).some((s) => s.url === beam),
    "once the finish sounds are over the game's own sounds play again",
  );
  const slot = manifest["laser.finish.win"]!;
  const kept = slot.url;
  slot.url = null;
  ok(
    run("laser.finish.win", 1000, { also: [[200, "laser.boardWin"]] }).some((s) => s.url === beam),
    "a game with no finish file keeps the sounds it had",
  );
  slot.url = kept;
  const over = run("freecell.finish.win", 3400, { before: "freecell.win" });
  const old = over.find((s) => s.url === url("freecell.win"));
  ok(!!old && old.stop <= 120.01, "a long win sound from the last move gives way to the finish");
  console.log(
    `finishes: ${games.length} games, ${files.filter(([id]) => id.includes(".finish.")).length} finish sounds, ${files.filter(([id]) => id.includes(".sting.")).length} stings (${stings} finishes play one); reduced motion hands ${cut} on early`,
  );
}

console.log(`box-sounds-check: ${passes} passed, ${failures.size} failed`);
console.log(failures.size ? "FAIL box-sounds-check" : "PASS box-sounds-check");
process.exit(failures.size ? 1 : 0);
