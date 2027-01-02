/**
 * The round end (the December 2026 looks build; docs/build-dec-2026/README.md): play ends, the game's own finish, its
 * performance box, then the answer reveal, inside the time each mode already has. Proved with a stub finish and box:
 *
 *  1. the order and the times, walked on a virtual clock in every mode (Practice, offline, a room's first and last
 *     finisher, an arcade run with and without RUN BANKED, a run cut off, reduced motion);
 *  2. the live hook in a test DOM: the finish, then the box counting up to the stored figures, then done on its button;
 *  3. a game with nothing registered is exactly as it was: no moment, no hold, no layer, no cue, its stage's own hold and
 *     every shared beat (every live game's own code is read for this);
 *     The box's parts are the stored ones for every game on the arcade standard, on recorded and no-input runs, and a
 *     game's own result line shows only figures the server stored;
 *  4. every arcade stage holds through the one line, every game has its cue slots, and nothing here writes to a round.
 */
import { readFileSync } from "node:fs";
import { Window } from "happy-dom";

const window = new Window({ width: 390, height: 844 });
let reduced = false;
(window as unknown as { matchMedia: (q: string) => unknown }).matchMedia = (q: string) => ({
  matches: /reduce/.test(q) && reduced,
  addEventListener() {},
  removeEventListener() {},
});
Object.assign(globalThis, {
  window,
  document: window.document,
  CustomEvent: window.CustomEvent,
  HTMLElement: window.HTMLElement,
  requestAnimationFrame: (f: (t: number) => void) => setTimeout(() => f(performance.now()), 16),
  cancelAnimationFrame: (id: number) => clearTimeout(id),
  IS_REACT_ACT_ENVIRONMENT: true,
});

let passes = 0;
const failures: string[] = [];
const ok = (cond: boolean, message: string) => {
  if (cond) passes++;
  else {
    failures.push(message);
    console.log(`FAIL ${message}`);
  }
};

const { act, createElement: h } = await import("react");
const { createRoot } = await import("react-dom/client");
const { renderToStaticMarkup } = await import("react-dom/server");
const run = await import("../src/lib/roundEnd/run");
const moment = await import("../src/lib/roundEnd/moment");
const T = await import("../src/lib/roundEnd/timing");
const { nextRoundEndAt, ROUND_END_START, stepRoundEnd } =
  await import("../src/lib/roundEnd/sequence");
const { arcadeRoundEnd, puzzleRoundEnd, runScoreOutcome, scoreOutcome, storedScoreOutcome } =
  await import("../src/lib/roundEnd/types");
const { OPEN_OUTCOMES, OUTCOMES } = await import("../src/lib/roundEnd/outcomes.data");
const { usePerformanceBox } = await import("../src/components/roundEnd/performanceBox");
const { useRoundEndSequence } = await import("../src/components/roundEnd/useRoundEndSequence");
const { boxValues } = await import("../src/components/roundEnd/boxValues");
const { ARCADE_STANDARD } = await import("../src/lib/arcade/standard");
const { SOUND_CUE_EVENT } = await import("../src/lib/fx/soundCues");
const { SOUND_MANIFEST } = await import("../src/lib/fx/manifest");
const { RETRO_PAYOFF_MS } = await import("../src/lib/arcade/retroFx.renderer");
const { loadGameDef } = await import("../src/lib/duel/gameLoader");
const { ACTIVE_PUZZLE_TYPES, puzzleDef } = await import("../src/lib/duel/registry");
const { roomRevealMs } = await import("../src/lib/duel/catalogue");
const { playTimeoutFinish } = await import("../src/lib/fx/finishMoment");
type Facts = import("../src/lib/roundEnd/sequence").RoundEndFactsNow;
type State = import("../src/lib/roundEnd/sequence").RoundEndState;
type PuzzleData = import("../src/lib/duel/types").PuzzleData;
type Result = import("../src/lib/roundEnd/result").RoundEndResult;

const cues: string[] = [];
window.addEventListener(SOUND_CUE_EVENT, (e) =>
  cues.push((e as unknown as CustomEvent<{ cue: string }>).detail.cue),
);

/* ------------------------------------------------------------------ 1. order and times */

const Box = () => null;
const puzzleStub = puzzleRoundEnd({
  finishMs: { win: 3000, loss: { clock: 2500, answer: 2600 } },
  Box,
});
const arcadeStub = arcadeRoundEnd<{ won: boolean }>({
  finishMs: { win: 4000, loss: { clock: 3000, crash: 2800 } },
  outcome: (s) => (s.won ? { result: "win" } : { result: "loss", cause: "crash" }),
  Box,
});
const sudoku = { type: "sudoku" } as unknown as PuzzleData;

/** Walks the stepper on a virtual clock: `at(now)` is what is known then. Returns when each phase began. */
function walk(
  at: (now: number) => Partial<Facts>,
  until = 40_000,
): { seen: Record<string, number>; end: State } {
  let s: State = ROUND_END_START;
  const seen: Record<string, number> = {};
  for (let now = 0; now <= until && s.phase !== "done"; now += 10) {
    const facts: Facts = {
      now,
      definition: puzzleStub,
      puzzle: sudoku,
      still: false,
      run: null,
      ended: null,
      correct: null,
      score: null,
      landed: false,
      offline: false,
      closesAt: undefined,
      needsResult: false,
      tapped: false,
      ...at(now),
    };
    const next = stepRoundEnd(s, facts);
    if (next.phase !== s.phase) seen[next.phase] = now;
    s = next;
    const due = nextRoundEndAt(s, facts);
    ok(
      due === null || due > now - 11,
      `a timer is never set in the past (${s.phase} at ${now}, ${due})`,
    );
  }
  return { seen, end: s };
}
const order = (seen: Record<string, number>) => Object.keys(seen).join(" > ");
const ended = (by: "submit" | "clock" = "submit") => ({ answer: "x", by });

{
  // Practice, a win: graded 400 ms after the answer, tapped at 9 s.
  const { seen } = walk((now) => ({
    ended: now >= 1000 ? ended() : null,
    correct: now >= 1400 ? true : null,
    landed: now >= 1400,
    needsResult: true,
    tapped: now >= 9000,
  }));
  ok(
    order(seen) === "wait > finish > box > done",
    `practice plays finish, box, reveal in order (${order(seen)})`,
  );
  ok(
    seen.finish === 1400 && seen.box === 4400 && seen.done === 9000,
    `practice waits for its tap (${JSON.stringify(seen)})`,
  );
  const never = walk(
    (now) => ({
      ended: now >= 1000 ? ended() : null,
      correct: now >= 1000 ? true : null,
      landed: now >= 1000,
    }),
    60_000,
  );
  ok(
    never.end.phase === "box",
    "Practice, the Daily and a challenge never leave the box by themselves",
  );
  const early = walk((now) => ({
    ended: ended(),
    correct: true,
    landed: now >= 12_000,
    needsResult: true,
    tapped: now >= 4000,
  }));
  ok(early.seen.done === 12_000, "a press before Practice's grade is in counts as soon as it is");
}
{
  const { seen, end } = walk((now) => ({
    ended: now >= 1000 ? ended("clock") : null,
    correct: now >= 1300 ? false : null,
    landed: now >= 1300,
    tapped: now >= 6000,
  }));
  ok(
    end.outcome?.result === "loss" && end.outcome.cause === "clock" && seen.box === 3800,
    "a loss on the clock takes its own cause's length",
  );
  const wrong = walk((now) => ({
    ended: ended(),
    correct: false,
    landed: true,
    tapped: now >= 6000,
  }));
  ok(
    wrong.end.outcome?.result === "loss" && wrong.end.outcome.cause === "answer",
    "a wrong answer is a loss by answer",
  );
}
{
  // Offline: no verdict comes, so a game that needs one goes to today's screen at once; one that knows its outcome plays.
  const { seen } = walk((now) => ({
    ended: now >= 500 ? ended() : null,
    offline: now >= 600,
    landed: now >= 600,
  }));
  ok(!seen.finish && seen.done === 600, "offline with no outcome known: today's screen, at once");
  const known = puzzleRoundEnd({
    finishMs: { win: 3000, loss: 2500 },
    Box,
    outcome: () => ({ result: "win" }),
  });
  const own = walk((now) => ({
    definition: known,
    ended: ended(),
    offline: true,
    landed: true,
    tapped: now >= 5000,
  }));
  ok(
    order(own.seen) === "wait > finish > box > done" || order(own.seen) === "finish > box > done",
    "offline with its outcome known: the finish and the box",
  );
}
{
  // A room. First home: the box gives way to the live standings; the reveal is then at once.
  const waiting = walk((now) => ({
    closesAt: null,
    ended: now >= 1000 ? ended() : null,
    correct: now >= 1300 ? true : null,
    landed: now >= 1300,
  }));
  ok(
    waiting.seen.done === 4300 + T.ROOM_BOX_WAIT_MS,
    "in a room still playing, the box leaves by itself after its wait",
  );
  // The whole-app audit's finding 4 (26 Dec 2026): a room whose grading is slow. The box is the only thing saying so, so
  // neither its own wait nor a tap uncovers the finished board; the tap is kept, and goes straight to the reveal.
  for (const still of [false, true]) {
    const slow = (tapAt: number, by: "submit" | "clock", gradedAt = 14_000, revealAt = Infinity) =>
      walk((now) => ({
        still,
        closesAt: now >= revealAt ? revealAt + 12_000 : null,
        ended: now >= 1000 ? ended(by) : null,
        picture: { result: "loss" },
        landed: now >= gradedAt,
        tapped: now >= tapAt,
      })).seen;
    const said = still ? " (Reduce Motion)" : "";
    ok(slow(Infinity, "submit").done === 14_000 + T.ROOM_BOX_MS, `a slow grade: the box stays until its score has been read${said}`);
    ok(slow(5000, "submit").done === 14_000, `Continue while it scores: kept, and followed as the score lands${said}`);
    ok(slow(5000, "clock", 14_000, 14_500).done === 14_500, `Continue on a round the clock ended: straight to the reveal, no board between${said}`);
    ok(slow(5000, "clock").done === 14_000 + T.ROOM_BOX_MS, `and if the reveal is slow too, the box still leaves by itself${said}`);
    ok(slow(5000, "submit", Infinity, 20_000).done! <= 32_000 - T.ROOM_REVEAL_MIN_MS, `a score that never lands holds nothing up once the reveal begins${said}`);
    ok(slow(7500, "submit", 6000).done === 7500, `a tap once the score is in moves on at once, as before${said}`);
  }
  // Last home (the reveal phase begins as the answer lands), for every live game's own reveal length and longest finish.
  let least = Infinity;
  for (const type of ACTIVE_PUZZLE_TYPES) {
    const reveal = roomRevealMs({ type } as unknown as PuzzleData);
    const arcade = puzzleDef(type).category === "arcade";
    const longest = puzzleRoundEnd({ finishMs: { win: 4000, loss: 4000 }, Box });
    const { seen } = walk((now) =>
      arcade
        ? // Its finish played in the stage's own hold, before the run was sent.
          {
            definition: arcadeStub,
            run: { outcome: { result: "win" }, at: 0, finishMs: 4000, marqueeMs: 1600 },
            ended: now >= 5600 ? ended() : null,
            closesAt: now >= 5700 ? 5700 + reveal : null,
            landed: now >= 6100,
          }
        : {
            definition: longest,
            ended: ended(),
            closesAt: now >= 100 ? 100 + reveal : null,
            correct: now >= 500 ? true : null,
            landed: now >= 500,
          },
    );
    const from = arcade ? 5700 : 100;
    const left = from + reveal - seen.done!;
    ok(
      seen.box !== undefined &&
        seen.done! - seen.box >= T.ROOM_BOX_MIN_MS &&
        left >= T.ROOM_REVEAL_MIN_MS - 10,
      `${type}: the longest finish, a box and the reveal fit the room's ${reveal} ms (box ${seen.done! - seen.box!} ms, reveal ${left} ms)`,
    );
    least = Math.min(least, left);
  }
  console.log(
    `last finisher in a room: at least ${least} ms of the reveal phase is left for the reveal`,
  );
  // A verdict that comes too late, and one that never comes: the reveal is never swallowed.
  for (const correctAt of [4000, Infinity]) {
    const { seen } = walk((now) => ({
      closesAt: 9000,
      ended: ended(),
      correct: now >= correctAt ? true : null,
      landed: now >= correctAt,
    }));
    ok(
      !seen.finish && seen.done! <= 9000 - T.ROOM_REVEAL_MIN_MS,
      `a verdict ${correctAt} ms into the reveal phase: today's reveal, at once`,
    );
  }
  // Answered on another phone, or before a reload.
  ok(
    walk(() => ({ closesAt: null, landed: true, correct: true })).seen.done === 0,
    "a result this phone never sent has no end to draw",
  );
}
{
  const banked = walk((now) => ({
    definition: arcadeStub,
    run:
      now >= 1000
        ? { outcome: { result: "loss", cause: "crash" }, at: 1000, finishMs: 2800, marqueeMs: 1600 }
        : null,
    landed: now >= 6000,
    tapped: now >= 8000,
  }));
  ok(
    order(banked.seen) === "finish > marquee > box > done" &&
      banked.seen.marquee === 3800 &&
      banked.seen.box === 5400,
    `Retro: finish, RUN BANKED, box, reveal (${JSON.stringify(banked.seen)})`,
  );
  const cut = walk((now) => ({
    definition: arcadeStub,
    ended: now >= 1000 ? ended("clock") : null,
    correct: true,
    landed: true,
  }));
  ok(
    !cut.seen.finish && cut.end.phase === "done",
    "a run cut off before its sim ended ends as today",
  );
}

/* ------------------------------------------------------------------ win and loss (Joe, 24 Dec 2026) */

{
  const cause = (o: ReturnType<typeof scoreOutcome> | null) =>
    o === null ? "wait" : o.result === "win" ? "win" : o.cause;
  ok(
    cause(scoreOutcome(150, "rock")) === "win" &&
      cause(scoreOutcome(149, "rock")) === "rock" &&
      cause(scoreOutcome(0)) === "clock",
    "a page with no win: 150 or more, else the ended state's cause",
  );
  const end = (answer: string, score: number | null) => ({
    puzzle: sudoku,
    answer,
    by: "submit" as const,
    correct: null,
    score,
  });
  ok(
    cause(runScoreOutcome(end("7|150|x|1|y", null))) === "win" &&
      cause(runScoreOutcome(end("7|149|x|1|y", null))) === "clock",
    "Bonk and Pull! read their own run's score",
  );
  ok(
    cause(storedScoreOutcome(end("", null))) === "wait" &&
      cause(storedScoreOutcome(end("", 150))) === "win",
    "Number Line waits for the stored score",
  );
  const numline = puzzleRoundEnd({
    finishMs: { win: 3000, loss: 2500 },
    Box,
    outcome: storedScoreOutcome,
  });
  // Its stored verdict and score land together; the score is what decides.
  const { seen, end: last } = walk((now) => ({
    definition: numline,
    ended: ended(),
    correct: now >= 700 ? true : null,
    score: now >= 700 ? 140 : null,
    landed: now >= 700,
    tapped: now >= 9000,
  }));
  ok(
    seen.finish === 700 && last.outcome?.result === "loss",
    "the finish waits for that score as the box does",
  );
  ok(OPEN_OUTCOMES.length === 0, `nothing is left open (${OPEN_OUTCOMES.join()})`);
  const rules = Object.entries(
    OUTCOMES as Record<string, import("../src/lib/roundEnd/outcomes.data").OutcomeRule>,
  );
  ok(
    rules.every(([, r]) => r.win.length > 0 && r.losses.length > 0),
    "every game has a win and a loss in words",
  );
  ok(
    rules
      .filter(([, r]) => r.readFrom === "stored score")
      .map(([t]) => t)
      .join() === "numline",
    "only Number Line needs the server for its 150",
  );
  // The seven setbacks, on frozen ended states made by each sim's own init: untouched is the clock, and nothing is written.
  const S = await import("../src/lib/roundEnd/setbacks");
  const { downhillSetback } = await import("../src/lib/roundEnd/downhillSetback");
  const D = await import("../src/lib/arcade/downhill");
  const { racingInit } = await import("../src/lib/arcade/racing");
  const { nsInit } = await import("../src/lib/arcade/nightshift");
  const heist = Object.freeze(nsInit(7));
  const race = Object.freeze(racingInit(7));
  ok(
    S.nightshiftSetback(heist) === "clock" && S.nightshiftSetback({ ...heist, seen: 2 }) === "beam",
    "Night Shift: seen",
  );
  ok(
    S.racingSetback(race) === "clock" && S.racingSetback({ ...race, contacts: 1 }) === "overtaken",
    "Apex: off the tarmac",
  );
  ok(
    S.ricochetSetback({ hits: 0 }) === "clock" && S.ricochetSetback({ hits: 1 }) === "blade",
    "Moon Climb: hit",
  );
  ok(
    S.swingSetback({}) === "clock" && S.swingSetback({ restarts: 1 }) === "grip",
    "Grappler: put back",
  );
  ok(
    S.vertigoSetback({}) === "clock" && S.vertigoSetback({ falls: 1 }) === "edge",
    "Vertigo: fell",
  );
  ok(
    S.puckrushSetback({ saves: 0 }) === "clock" && S.puckrushSetback({ saves: 3 }) === "save",
    "Puck Rush: saved",
  );
  const hill = Object.freeze(D.downhillInit(7, "normal", D.DOWNHILL_REV_V4));
  const [first] = D.downhillSplitGates(hill.plan.gates.length);
  const par = D.downhillSplitPar(hill.plan, 0);
  const all = (n: number) => ({
    gmask: n >= 30 ? 0x3fffffff : (1 << n) - 1,
    gmaskHi: n > 30 ? (1 << (n - 30)) - 1 : 0,
    next: n,
  });
  ok(
    downhillSetback(hill) === "clock" &&
      downhillSetback({ ...hill, ...all(first), splits: [par] }) === "clock",
    "Downhill: clean and on par is the clock",
  );
  ok(
    downhillSetback({ ...hill, ...all(first), splits: [par + 1] }) === "slower",
    "Downhill: a split behind par",
  );
  ok(
    downhillSetback({
      ...hill,
      ...all(first + 2),
      gmask: all(first + 2).gmask & ~(1 << first),
      splits: [par + 1],
    }) === "penalty",
    "Downhill: a gate missed after it is the later setback",
  );
  ok(
    downhillSetback({ ...hill, ...all(first), gmask: all(first).gmask & ~1, splits: [par + 1] }) ===
      "slower",
    "Downhill: a gate missed before it is not",
  );
  // The race (downhillRev 5): read along the way he took, against where each part ended.
  const race5 = Object.freeze(D.downhillInit(1, "normal", 5, [600, 1200, 1800, 2400, 3000, 3600]));
  const dealt = race5.plan.race!;
  const after = dealt.gates.findIndex((g) => g.y > dealt.parts[0]!.y1);
  const at = (n: number) => ({ ...all(n), ski: { ...race5.ski!, next: n } });
  ok(after > 0 && !dealt.gates[after]!.way, "Downhill's race: a gate in its second part to read");
  ok(
    downhillSetback(race5) === "clock" &&
      downhillSetback({ ...race5, ...at(after), splits: [600] }) === "clock",
    "Downhill's race: every gate taken and the part on par is the clock",
  );
  ok(
    downhillSetback({ ...race5, ...at(after), splits: [601] }) === "slower",
    "Downhill's race: a part behind par",
  );
  ok(
    downhillSetback({
      ...race5,
      ...at(after + 1),
      gmask: all(after + 1).gmask & ~(1 << after),
      splits: [601],
    }) === "penalty",
    "Downhill's race: a gate missed after it is the later setback",
  );
  ok(
    downhillSetback({ ...race5, ...at(after), gmask: all(after).gmask & ~1, splits: [601] }) ===
      "slower",
    "Downhill's race: a gate missed before it is not",
  );
}

/* ------------------------------------------------------------------ 2 and 3. run.ts */

ok(T.ROUND_END_MARQUEE_MS === RETRO_PAYOFF_MS, "the marquee's room is Retro's own payoff");
ok(
  T.ROUND_END_FINISH_MAX_MS + T.ROUND_END_MARQUEE_MS <= T.ARCADE_END_HOLD_MAX_MS,
  "the longest finish and RUN BANKED fit the slack every mode already gives a run",
);
for (const today of [0, 1500, 2550])
  ok(
    run.holdRoundEnd({ won: true }, today) === today,
    `nothing armed: the stage's own hold (${today} ms)`,
  );
ok(
  !run.roundEndArmed("sudoku") &&
    !run.roundEndRunning() &&
    run.roundEndMarqueeAge(0) === undefined &&
    moment.roundEndNow("snake") === null,
  "nothing armed: no moment, plaque or marquee is touched",
);
{
  const state = Object.freeze({ won: false });
  const out = run.armRoundEnd(
    "k",
    "snake",
    { ...arcadeStub, marquee: true },
    false,
    () => undefined,
  );
  ok(
    run.holdRoundEnd(state, 1600) === 2800 + 1600,
    "armed: the hold is the finish and the marquee",
  );
  ok(run.holdRoundEnd(state, 777) === 777, "one finish a run");
  ok(
    moment.roundEndNow("snake")?.phase === "finish" && moment.roundEndNow("pinball") === null,
    "only that game sees its moment",
  );
  ok(
    run.roundEndMarqueeAge(performance.now()) === null && run.roundEndRunning(),
    "RUN BANKED waits for its turn, and no plaque draws",
  );
  ok(cues.join() === "snake.finish.loss", `the loss cue plays once (${cues.join()})`);
  out();
  ok(moment.roundEndNow("snake") === null && !run.roundEndRunning(), "disarmed with the round");
  const broken = arcadeRoundEnd({
    finishMs: { win: 3000, loss: 3000 },
    Box,
    outcome: () => {
      throw new Error("x");
    },
  });
  const off = run.armRoundEnd("k", "snake", broken, false, () => undefined);
  ok(
    run.holdRoundEnd(state, 1234) === 1234,
    "a finish that cannot read its run leaves today's hold",
  );
  off();
  const still = run.armRoundEnd("k", "snake", arcadeStub, true, () => undefined);
  ok(
    run.holdRoundEnd(state, 0) === T.ROUND_END_STILL_MS &&
      moment.roundEndNow("snake")?.still === true,
    "reduced motion: the settled frame, briefly",
  );
  still();
}

/* ------------------------------------------------------------------ the live hook */

const view = {
  holding: false,
  finished: false,
  layer: null as unknown,
  clockMs: null as number | null,
};
let boxSeen: ReturnType<typeof usePerformanceBox>[] = [];
const StubBox = () => {
  const box = usePerformanceBox();
  boxSeen.push(box);
  return h("button", { type: "button", onClick: box.button.onPress }, box.button.label);
};
// One prop: React keeps a prop named `key` for itself.
const Screen = ({ input }: { input: Parameters<typeof useRoundEndSequence>[0] }) => {
  const v = useRoundEndSequence(input);
  Object.assign(view, v);
  return h("div", { "data-host": "" }, v.layer);
};
// In small steps: React draws a test's updates as each act ends, and the count is one update a frame.
const wait = async (ms: number) => {
  for (const to = performance.now() + ms; performance.now() < to;)
    await act(async () => void (await new Promise((r) => setTimeout(r, 20))));
};
const won: Result = {
  correct: true,
  score: 184,
  msRemaining: 40_000,
  answer: "x",
  extra: { parts: { kind: "finish", base: 150, speed: 34 }, wrong: 2 },
  errors: 3,
};

type Input = Parameters<typeof useRoundEndSequence>[0];

const shown = { ...puzzleStub, Box: StubBox };

async function mount(type: string, stub: typeof puzzleStub | null) {
  const def = (await loadGameDef(type as never)) as { roundEnd?: unknown };
  const before = def.roundEnd;
  def.roundEnd = stub ?? undefined;
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host as unknown as Element);
  const base: Input = {
    key: `check-${type}`,
    puzzle: { type } as unknown as PuzzleData,
    playing: true,
    result: null,
  };
  return {
    host,
    render: (props: Partial<Input> = {}) =>
      act(async () => root.render(h(Screen, { input: { ...base, ...props } }))),
    close: async () => {
      await act(async () => root.unmount());
      host.remove();
      def.roundEnd = before;
    },
  };
}

{
  // Registered: the finish, the box (its figures ending on the stored ones), then done on its button.
  cues.length = 0;
  const game = await mount("sudoku", shown);
  await game.render();
  ok(
    !view.holding && !view.finished && view.layer === null && run.roundEndArmed("sudoku"),
    "while the round is played: armed, nothing held or drawn",
  );
  ok(
    playTimeoutFinish("sudoku", "", "round-end-check") === false,
    "a registered finish replaces the buzzer's tally",
  );
  await act(async () => run.noteRoundEnded("sudoku", { answer: "x", by: "submit" }));
  ok(
    view.holding && moment.roundEndNow("sudoku") === null,
    "answered: the board is held while the verdict comes",
  );
  await game.render({ playing: false, result: won });
  const at = moment.roundEndNow("sudoku");
  ok(
    at?.phase === "finish" && at.outcome.result === "win" && at.ms === 3000,
    "the verdict starts the win finish",
  );
  ok(
    view.layer === null && game.host.querySelector("[data-round-end-box]") === null,
    "no box over the finish",
  );
  await wait(2600);
  ok(
    view.layer === null && moment.roundEndNow("sudoku")?.phase === "finish",
    "the finish runs its own length",
  );
  await wait(700);
  ok(
    moment.roundEndNow("sudoku")?.phase === "box" &&
      game.host.querySelector("[data-round-end-box]") !== null,
    "then the box",
  );
  await wait(1600);
  const last = boxSeen.at(-1)!;
  ok(
    last.stage === "ready" && last.score.shown === 184 && last.score.value === 184,
    `the count ends on the stored score (${last.score.text})`,
  );
  ok(
    last.parts.map((p) => `${p.name} ${p.shown}`).join() === "Finish 150,Speed 34",
    `its parts are the stored parts (${last.parts.map((p) => `${p.name} ${p.text}`).join()})`,
  );
  ok(
    boxSeen.every((b, i) => i === 0 || (b.score.shown ?? 0) >= (boxSeen[i - 1]!.score.shown ?? 0)),
    "the count only rises",
  );
  ok(
    boxSeen[0]!.stage === "arriving" && boxSeen.some((b) => b.stage === "counting"),
    "arriving, counting, ready",
  );
  ok(
    last.line.length > 0 && last.button.label === "Continue",
    `one result line and one button (${last.line})`,
  );
  ok(view.holding && !view.finished, "the reveal waits for the button");
  ok(
    last.stored["speed"] === undefined &&
      last.stored["wrong"] === 2 &&
      last.stored["errors"] === 3 &&
      JSON.stringify(last.stored["parts"]) === JSON.stringify(won.extra!["parts"]) &&
      !("answer" in last.stored),
    "every stored figure reaches the box by its stored name, and never the answer",
  );
  ok(
    last.count("wrong") === 2 && last.count("errors") === 3 && last.count("nothing") === null,
    "a stored count ends on the stored figure, and one the server never stored is null",
  );
  ok(
    boxSeen.every((b) => b.score.value !== null || Object.keys(b.stored).length === 0),
    "nothing stored is shown before the score is in",
  );
  await act(async () =>
    (game.host.querySelector("button") as unknown as { click(): void }).click(),
  );
  ok(
    view.finished && !view.holding && view.layer === null && moment.roundEndNow("sudoku") === null,
    "the button leads on to the reveal",
  );
  ok(
    cues.join() ===
      "sudoku.finish.win,sudoku.sting.win,sudoku.box,shared.box.win2,shared.box.count1,shared.box.land1,shared.box.part1,shared.box.part2,shared.box.line1,shared.box.continue",
    `the finish and the box each play their cue once (${cues.join()})`,
  );
  await game.close();
  ok(!run.roundEndArmed("sudoku"), "nothing is left armed");
}
{
  // A reload into the reveal: this phone never had the play screen, so there is nothing to play.
  const game = await mount("sudoku", shown);
  await game.render({ playing: false, result: won, revealLeftMs: 8000 });
  ok(
    !view.holding && !view.finished && view.layer === null,
    "a reload into the reveal shows the reveal",
  );
  await game.close();
}
for (const stays of [true, false]) {
  // The sting follows the finish sound; a screen left in between never plays it.
  cues.length = 0;
  const game = await mount("sudoku", shown);
  const lost = { ...won, correct: false, score: 40 } as Result;
  await game.render();
  await act(async () => run.noteRoundEnded("sudoku", { answer: "x", by: "submit" }));
  await game.render({ playing: false, result: lost });
  await wait(300);
  ok(cues.join() === "sudoku.finish.loss", `the loss finish plays its cue (${cues.join()})`);
  if (!stays) await game.close();
  await wait(SOUND_MANIFEST["sudoku.sting.loss"].afterMs);
  ok(
    cues.join() === (stays ? "sudoku.finish.loss,sudoku.sting.loss" : "sudoku.finish.loss"),
    `${stays ? "then its category's sting" : "left before the sting: it never plays"} (${cues.join()})`,
  );
  if (stays) await game.close();
}
{
  // Nothing registered: the same facts, and nothing happens.
  cues.length = 0;
  const game = await mount("sudoku", null);
  await game.render();
  await act(async () => run.noteRoundEnded("sudoku", { answer: "x", by: "submit" }));
  ok(
    !run.roundEndArmed("sudoku") && run.holdRoundEnd({}, 900) === 900,
    "unregistered: nothing is armed",
  );
  await game.render({ playing: false, result: won, revealLeftMs: 9000 });
  await wait(100);
  ok(
    !view.holding &&
      !view.finished &&
      view.layer === null &&
      game.host.innerHTML === '<div data-host=""></div>',
    "unregistered: no hold, no layer, the reveal at once",
  );
  ok(
    moment.roundEndNow("sudoku") === null && cues.length === 0,
    "unregistered: no moment and no cue",
  );
  await game.close();
}

/* ------------------------------------------------------------------ the clock while the round's end is held */

{
  const { TimerBar } = await import("../src/components/duel/TimerBar");
  const clock = await import("../src/lib/arcade/clock");
  const rooms: [string, Partial<Input>, Partial<Input>][] = [
    ["Practice, the Daily and challenges", {}, {}],
    ["a room still being played", { revealLeftMs: null }, { revealLeftMs: null }],
    ["a room's reveal phase", { revealLeftMs: null }, { revealLeftMs: 12_000 }],
  ];
  for (const [mode, playing, after] of rooms) {
    for (const [by, held] of [
      ["submit", 47_300],
      ["clock", 0],
    ] as const) {
      const game = await mount("sudoku", shown);
      await game.render({ ...playing, msLeft: 60_000 });
      ok(view.clockMs === null, `${mode}: the timer is the screen's own while the round is played`);
      await game.render({ ...playing, msLeft: 47_300 });
      await act(async () => run.noteRoundEnded("sudoku", { answer: "x", by }));
      await game.render({ ...playing, msLeft: 46_100 });
      await game.render({ ...after, playing: false, result: won, msLeft: 0 });
      ok(
        view.holding && view.clockMs === held,
        `${mode}: ended by ${by}, the finish holds the timer at ${held} ms (${view.clockMs})`,
      );
      await game.close();
    }
  }
  const plain = await mount("sudoku", null);
  await plain.render({ msLeft: 47_300 });
  await plain.render({ playing: false, result: won, msLeft: 0 });
  ok(view.clockMs === null, "unregistered: the timer is the screen's own, always");
  await plain.close();

  // A run: its own ticks, whose live reading drops to 0 the moment it is over.
  clock.reportArcadeTick(1800, true);
  ok(
    clock.arcadeMsRemaining(60_000) === 0 && Math.round(clock.arcadeTimeLeft(60_000)) === 30_000,
    "a finished run still knows the time it had left",
  );
  clock.resetArcadeClock();
  const timer = (msRemaining: number) => {
    const html = renderToStaticMarkup(
      h(TimerBar, { msRemaining, totalMs: 90_000, active: false, endedEarly: true }),
    );
    return html.match(/data-timer-step="([^"]*)"/)?.[1];
  };
  ok(
    timer(47_300) !== timer(0) && timer(47_300) === timer(47_000),
    `held with time left the timer keeps its colour for that time (${timer(47_300)}, not ${timer(0)})`,
  );
  for (const file of [
    "src/routes/practice.tsx",
    "src/routes/duel.$code.tsx",
    "src/components/async/AsyncRun.tsx",
  ]) {
    const source = readFileSync(file, "utf8");
    ok(
      source.includes("msRemaining={roundEnd.clockMs !== null ? roundEnd.clockMs :") &&
        /msLeft: \w+ !== null \? arcadeTimeLeft\(\w+\) : msRemaining/.test(source),
      `${file}: its timer shows the held clock`,
    );
  }
}

/* ------------------------------------------------------------------ the answers, for a finish that shows what was missed */

{
  const answered = { type: "sudoku", solution: [1, 2, 3] } as unknown as PuzzleData;
  const seen = () => moment.roundEndRevealed("sudoku") as unknown;
  const play = async (input: Partial<Input>, result: Result = won) => {
    const game = await mount("sudoku", shown);
    // Whatever a screen passes, and however early, nothing is handed over before the round is over and stored.
    await game.render({ ...input, answered });
    const early = seen();
    await act(async () => run.noteRoundEnded("sudoku", { answer: "x", by: "submit" }));
    const sent = seen();
    await game.render({ ...input, answered, playing: false, result });
    return { game, early, sent, finish: seen() };
  };
  const own = await play({});
  ok(own.early === null && own.sent === null, "no answers while the round is played or graded");
  ok(
    own.finish === answered && moment.roundEndNow("sudoku")?.phase === "finish",
    "Practice, the Daily and challenges: the finish has the round's answers from its start",
  );
  ok(moment.roundEndRevealed("wordsearch") === null, "only that game is given them");
  await own.game.close();
  ok(seen() === null, "and they go with the round");
  for (const revealLeftMs of [null, 12_000]) {
    const room = await play({ revealLeftMs });
    ok(
      room.early === null && room.sent === null && room.finish === null,
      `a room never hands its answers to a finish (${revealLeftMs === null ? "still being played" : "in its reveal phase"})`,
    );
    await room.game.close();
  }
  const queued = await play(
    {},
    { ...won, score: null, extra: null, offline: { status: "queued", score: 90 } },
  );
  ok(queued.finish === null, "offline: there are none to give");
  await queued.game.close();
}

/* ------------------------------------------------------------------ the shared buttons keep their own paint */

{
  const rules = readFileSync("src/styles.css", "utf8")
    .split("\n")
    .filter((line) =>
      /\[data-puzzle-action[^{]*\{[^}]*(?:background|color|border-radius|box-shadow)/.test(line),
    );
  ok(
    rules.length >= 2 && rules.every((line) => line.includes(":not(:where(.play-button))")),
    `the app's rules for a puzzle's actions leave PlayButton and WordButton alone (${rules.length} rules)`,
  );
}

/* ------------------------------------------------------------------ the box's figures */

{
  const read = (result: Result | null) => boxValues(sudoku, result, undefined);
  ok(
    read(null).score === null && read(null).waiting === "Scoring…",
    "no result yet: the app's own waiting words",
  );
  const queued = read({
    ...won,
    score: null,
    extra: null,
    offline: { status: "queued", score: null },
  });
  ok(
    queued.score === null && queued.waiting === "Score pending" && queued.parts.length === 0,
    "offline: the score is pending, as today's screen says",
  );
  const provisional = read({
    ...won,
    score: null,
    extra: null,
    offline: { status: "queued", score: 120 },
  });
  ok(
    provisional.score === 120 && provisional.line === "Provisional score",
    "offline with a provisional score: shown as provisional",
  );
  // The stored score stands whatever its parts add up to: the phone never works one out.
  const odd = read({ ...won, score: 7 });
  ok(
    odd.score === 7 && odd.parts.every((p) => [150, 34].includes(p.value ?? -1)),
    "the score and its parts are shown as stored",
  );
}

/* ------------------------------------------------------------------ the stored parts and the game's own line */

{
  const { gradeAnswer, generatePuzzle } = await import("../src/lib/duel/generate.server");
  const { withSeededRandom } = await import("../src/lib/duel/random");
  const { standardSpecParts } = await import("../src/lib/duel/arcadeBandStd");
  const { BOX_PARTS_MAX, BOX_PARTS_PLAIN } = await import("../src/components/roundEnd/boxValues");
  const { figuresStored } = await import("../src/lib/roundEnd/storedRun");
  type Graded = { score: number; isCorrect: boolean; extra: Record<string, unknown> | null };
  const quiet = console.warn;
  const quietError = console.error;
  console.warn = console.error = () => undefined;
  const boxOf = (puzzle: PuzzleData, answer: string, line?: Parameters<typeof boxValues>[4]) => {
    const g = gradeAnswer(puzzle, answer, 0) as Graded;
    const result = { correct: g.isCorrect, score: g.score, msRemaining: 0, answer, extra: g.extra };
    return { g, box: boxValues(puzzle, result, undefined, undefined, line) };
  };
  // The newest recorded run of each game, graded by the server, and a run with no input on every arcade-standard game.
  const recorded = new Map<string, { puzzle: PuzzleData; answer: string }>();
  for (const r of JSON.parse(readFileSync("scripts/fixtures/replay-runs.json", "utf8")).runs)
    recorded.set(r.type, r);
  const standard = ACTIVE_PUZZLE_TYPES.filter((t) => t in ARCADE_STANDARD).map((type) => {
    const puzzle = withSeededRandom(41, () => generatePuzzle(type)) as PuzzleData & {
      seed: number;
    };
    return { puzzle, answer: `${puzzle.seed}|0||60|` };
  });
  for (const { puzzle, answer } of [...recorded.values(), ...standard]) {
    if (!ACTIVE_PUZZLE_TYPES.includes(puzzle.type)) continue;
    const { g, box } = boxOf(puzzle, answer);
    const what = `${puzzle.type} at ${g.score}`;
    const names = box.parts.map((p) => p.name);
    ok(box.score === g.score, `${what}: the box's score is the stored one`);
    ok(
      names.length >= 1 && names.length <= BOX_PARTS_PLAIN && new Set(names).size === names.length,
      `${what}: one to four parts, none twice (${names.join(", ") || "none"})`,
    );
    const want = standardSpecParts(puzzle as never)
      .filter((p) => typeof g.extra?.[`part_${p.key}`] === "number")
      .slice(0, BOX_PARTS_PLAIN);
    ok(
      want.every((p) => box.parts.some((b) => b.value === g.extra![`part_${p.key}`])),
      `${what}: every stored part shows its stored figure (${JSON.stringify(box.parts)})`,
    );
  }
  const shows = (type: string, parts: string) => {
    const { box } = boxOf(recorded.get(type)!.puzzle, recorded.get(type)!.answer);
    const got = box.parts.map((p) => `${p.name} ${p.value}`).join();
    ok(got === parts, `${type}: its box shows ${parts} (${got})`);
  };
  // A signed five-part box: a game that names five stored parts gets five, in its order; no sixth.
  ok(BOX_PARTS_PLAIN === 4 && BOX_PARTS_MAX === 5, "four parts unless a game names five");
  {
    const { puzzle, answer } = standard.find((s) => s.puzzle.type === "divide")!;
    const stored = standardSpecParts(puzzle as never).map((p) => p.label);
    const g = gradeAnswer(puzzle, answer, 0) as Graded;
    const result = {
      correct: g.isCorrect,
      score: g.score,
      msRemaining: 0,
      answer,
      extra: g.extra,
    };
    const named = (names?: string[]) =>
      boxValues(puzzle, result, undefined, names)
        .parts.map((p) => p.name)
        .join();
    ok(stored.length === 5, `divide stores five parts (${stored.join()})`);
    ok(named(stored) === stored.join(), `divide: five named, five shown (${named(stored)})`);
    ok(named() === stored.slice(0, 4).join(), "divide: none named, the first four as before");
    ok(
      named([...stored, "Time"]) === stored.join(),
      `divide: never a sixth (${named([...stored, "Time"])})`,
    );
  }
  // Changed 2 Jan 2027 (routine consequence of stormRev 4): the newest recorded Storm run is its; before: Survived 90, Gold cells 90, Untouched 20.
  shows("storm", "Survived 77,Gold cells 84,Untouched 0");
  // Changed 2 Jan 2027: the newest recorded Tenfall run is the level pace's; before: Efficiency 14.
  shows("tendrop", "Targets 150,Speed 30,Efficiency 16");

  // A game's own line, on both kinds of reveal: stored figures show; one the server never stored does not.
  for (const type of ["storm", "reactor", "sudoku"]) {
    const { puzzle, answer } = recorded.get(type) ?? {
      puzzle: withSeededRandom(41, () => generatePuzzle("sudoku")) as PuzzleData,
      answer: "",
    };
    const own = boxOf(puzzle, answer).box.line;
    const say = (line: Parameters<typeof boxValues>[4]) => boxOf(puzzle, answer, line).box.line;
    ok(say(() => "Every cell held.") === "Every cell held.", `${type}: its own words show`);
    ok(
      say((r) => `Scored ${r.score}.`) === `Scored ${boxOf(puzzle, answer).g.score}.`,
      `${type}: a stored figure shows`,
    );
    ok(say(() => "Won by 98,765.") === own, `${type}: a figure nobody stored never shows`);
    ok(say(() => null) === own, `${type}: no line of its own is the reveal's`);
    ok(
      say(() => {
        throw new Error("x");
      }) === own,
      `${type}: a line that fails is the reveal's`,
    );
    ok(
      say((r) => ("answer" in r ? "answer" : "none")) === "none",
      `${type}: the line is never handed the answer log`,
    );
  }
  const run = {
    puzzle: sudoku,
    score: 180,
    correct: true,
    msRemaining: 12_340,
    extra: { banked: 16000, goldMs: 20529, secs: 62.53 },
    parts: [],
    line: "",
  };
  ok(
    ["Took you to 16,000.", "12.3 s left", "Gold in 20.5 s", "62.5 s"].every((l) =>
      figuresStored(l, run),
    ),
    "a stored figure may be written with commas, in seconds or to one decimal",
  );
  ok(
    !figuresStored("16,001 banked", run) && !figuresStored("62.6 s", run),
    "and no nearby figure passes",
  );
  console.warn = quiet;
  console.error = quietError;
}

/* ------------------------------------------------------------------ 3 and 4. every live game */

// Flash (`reaction`) is agreed for full retirement (docs/gameplay/games/reaction.md) and has no signed end: today's, always.
const active = ACTIVE_PUZZLE_TYPES.filter((t) => t !== "reaction").sort();
ok(
  Object.keys(OUTCOMES).sort().join() === active.join(),
  "every live game has its win and loss written down",
);
// Reaching the buzzer is the win in both (Dec 2026): their signed "time" loss cannot happen.
for (const type of ["circuit"] as const)
  ok(
    !(OUTCOMES[type].losses as readonly string[]).includes("clock") &&
      /^time: /.test(OUTCOMES[type].unreachable),
    `${type}: no loss on the clock`,
  );
for (const type of active) {
  for (const slot of [`${type}.finish.win`, `${type}.finish.loss`, `${type}.box`])
    ok(slot in SOUND_MANIFEST, `${slot} is a cue slot`);
  const { roundEnd } = puzzleDef(type) as {
    roundEnd?: import("../src/lib/roundEnd/types").RoundEndDefinition;
  };
  if (!roundEnd) continue;
  // A game that has landed its own: the shared rules it must keep.
  const lengths = [
    roundEnd.finishMs.win,
    ...(typeof roundEnd.finishMs.loss === "number"
      ? [roundEnd.finishMs.loss]
      : Object.values(roundEnd.finishMs.loss)),
  ];
  ok(
    lengths.every((ms) => ms >= T.ROUND_END_FINISH_MIN_MS && ms <= T.ROUND_END_FINISH_MAX_MS),
    `${type}: each finish runs 2.5 to 4 s (${lengths.join()})`,
  );
  ok(
    !roundEnd.boxParts || (roundEnd.boxParts.length >= 2 && roundEnd.boxParts.length <= 5),
    `${type}: the box names two to five parts`,
  );
}
const modules = readFileSync("src/lib/duel/gameModules.ts", "utf8");
for (const type of active.filter((t) => puzzleDef(t).category === "arcade")) {
  const file = new RegExp(`\\b${type}: \\(\\) => import\\("@/puzzles/([^"]+)"\\)`).exec(
    modules,
  )?.[1];
  const read = (name: string, depth = 0): string => {
    const text = readFileSync(`src/puzzles/${name}.tsx`, "utf8");
    if (/ArcadeCanvasStage|holdRoundEnd\(/.test(text) || depth > 1) return text;
    return (
      text +
      [...text.matchAll(/from "\.\/([A-Za-z0-9]+)"/g)]
        .map((m) => {
          try {
            return read(m[1]!, depth + 1);
          } catch {
            return "";
          }
        })
        .join("")
    );
  };
  ok(
    !!file && /ArcadeCanvasStage|holdRoundEnd\(/.test(read(file)),
    `${type}: its stage holds through holdRoundEnd`,
  );
}
ok(
  /holdRoundEnd\(state\.current, propsRef\.current\.endHoldMs/.test(
    readFileSync("src/components/puzzles/ArcadeCanvasStage.tsx", "utf8"),
  ),
  "the shared arcade stage holds through holdRoundEnd",
);
for (const file of ["run", "sequence", "moment", "timing", "types", "result"]) {
  const text = readFileSync(`src/lib/roundEnd/${file}.ts`, "utf8").replace(
    /\/\*[\s\S]*?\*\/|\/\/.*$/gm,
    "",
  );
  ok(
    !/Math\.random|recordInput|onSubmit|localStorage|supabase|fetch\(/.test(text),
    `lib/roundEnd/${file}.ts only observes`,
  );
}
for (const file of [
  "src/routes/practice.tsx",
  "src/routes/duel.$code.tsx",
  "src/components/async/AsyncRun.tsx",
]) {
  const text = readFileSync(file, "utf8");
  ok(
    /useRoundEndSequence\(\{/.test(text) &&
      /\{roundEnd\.layer\}/.test(text) &&
      (text.match(/noteRoundEnded\(/g) ?? []).length === 2,
    `${file} plays the round end from its submit and its time-out`,
  );
}

console.log(`round-end-check: ${passes} passed, ${failures.length} failed`);
if (failures.length) {
  console.log("FAIL round-end-check");
  process.exit(1);
}
console.log("PASS round-end-check");
process.exit(0);
