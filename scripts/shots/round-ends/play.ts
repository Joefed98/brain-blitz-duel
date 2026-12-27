/**
 * Played runs for the Retro part A recipes (hover, breaker, snake, blockfall, goldrush, touchdown): the 200 proofs' own
 * bots on the intro deal, some stopped part way, so each picture is an end the game really reaches. The page replays the
 * log tick by tick, as a player's own (src/lib/arcade/auditInput.ts).
 */
import type { ArcadeGame, ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import type { AuditInput, DriverCtx, FullPuzzle } from "../driver";

type Events = readonly ArcadeInputEvent[];
type Bot<S> = (state: S, tick: number) => ArcadeInputEvent | null;

export const seedOf = (puzzle: FullPuzzle): number => (puzzle as unknown as { seed: number }).seed;

export const press = (t: number, k: number, a: number, b = 0): ArcadeInputEvent => ({ t, k, a, b, c: 0, d: 0 });

/** A log played as recorded up to `until` (a tick, or the state that stops it), then by `after` to the end of the run. */
export function playedOut<S>(
  game: Pick<ArcadeGame<S, ArcadeInputEvent | null>, "init" | "step" | "isOver">,
  seed: number,
  log: Events,
  until: number | ((state: S) => boolean) = Infinity,
  after: Bot<S> = () => null,
): { events: ArcadeInputEvent[]; state: S } {
  const at = new Map(log.map((e) => [e.t, e]));
  const events: ArcadeInputEvent[] = [];
  let state = game.init(seed);
  let own = true;
  for (let t = 1; t < 20_000 && !game.isOver(state); t++) {
    own &&= typeof until === "number" ? t <= until : !until(state);
    const event = own ? (at.get(t) ?? null) : after(state, t);
    if (event) events.push(event);
    state = game.step(state, event);
  }
  return { events, state };
}

/** The latest stop, stepping back from `from`, whose run the game ends the way `fits` wants. */
export function stoppedAt<S>(from: number, back: number, play: (until: number) => { events: ArcadeInputEvent[]; state: S }, fits: (state: S) => boolean): Events | null {
  for (let until = from; until > 0; until -= back) {
    const run = play(until);
    if (fits(run.state)) return run.events;
  }
  return null;
}

/** Once a deal: a proof takes seconds and the tool asks once a size. */
export function kept(play: (seed: number) => Events | null): (puzzle: FullPuzzle) => AuditInput {
  const runs = new Map<number, AuditInput>();
  return (puzzle) => {
    const seed = seedOf(puzzle);
    let run = runs.get(seed);
    if (!run) {
      const events = play(seed);
      if (!events) throw new Error(`no such run on deal ${seed}`);
      runs.set(seed, (run = { events: [...events] }));
    }
    return run;
  };
}

/**
 * Mid-play at a level: the deal the page was given, played by the proof's own log to the first moment `pick` wants. The run up
 * to `lead` ticks before it is replayed here and put on the stage; the page then plays the rest a tick a frame, so whatever
 * the moment sets off is on screen, and stands still there for the picture.
 */
export function mid<S extends { tick: number }>(
  gameOf: (seed: number) => Pick<ArcadeGame<S, ArcadeInputEvent | null>, "init" | "step" | "isOver">,
  proof: (seed: number) => Events | null,
  pick: (state: S, before: S) => boolean,
  lead = 90,
): (ctx: DriverCtx) => Promise<void> {
  return async ({ page }) => {
    // The stage's own run: the ref that holds the ticking state, the ref that holds its log, and the deal's seed.
    const seed = await page.evaluate(async () => {
      type Fiber = { return: Fiber | null; memoizedProps: Record<string, unknown> | null; memoizedState: Hook | null };
      type Hook = { memoizedState: unknown; next: Hook | null };
      type Ref = { current: unknown };
      type Page = { __stage?: { state: Ref; events: Ref; frames: FrameRequestCallback[]; until: number; real: typeof requestAnimationFrame } };
      const find = () => {
        for (const canvas of document.querySelectorAll("canvas")) {
          const key = Object.keys(canvas).find((k) => k.startsWith("__reactFiber$"));
          for (let f = key ? (canvas as unknown as Record<string, Fiber>)[key]! : null; f; f = f.return) {
            const refs: Ref[] = [];
            for (let h = f.memoizedState; h && typeof h === "object" && "next" in h; h = h.next) {
              const m = h.memoizedState as Ref | null;
              if (m && typeof m === "object" && "current" in m) refs.push(m);
            }
            const at = refs.findIndex((r) => r.current && typeof (r.current as { tick?: unknown }).tick === "number");
            const log = refs.slice(at + 1).find((r) => Array.isArray(r.current));
            if (at >= 0 && log) return { state: refs[at]!, events: log, fiber: f };
          }
        }
        return null;
      };
      for (let i = 0; i < 200; i++) {
        const got = find();
        if (got && (got.state.current as { tick: number }).tick > 0) {
          const w = window as unknown as Page;
          const stage = { state: got.state, events: got.events, frames: [] as FrameRequestCallback[], until: 0, real: window.requestAnimationFrame.bind(window) };
          w.__stage = stage;
          window.requestAnimationFrame = (cb) => stage.frames.push(cb);
          for (let f: Fiber | null = got.fiber; f; f = f.return) {
            const p = f.memoizedProps as { seed?: unknown; puzzle?: { seed?: unknown } } | null;
            const own = typeof p?.seed === "number" ? p.seed : p?.puzzle?.seed;
            if (typeof own === "number") return own;
          }
          throw new Error("no seed on the stage");
        }
        await new Promise((done) => setTimeout(done, 50));
      }
      throw new Error("the run never started");
    });
    const game = gameOf(seed);
    const log = proof(seed);
    if (!log) throw new Error(`no proof on deal ${seed}`);
    const at = new Map(log.map((e) => [e.t, e]));
    const past: S[] = [];
    let state = game.init(seed);
    let found = 0;
    for (let t = 1; t < 20_000 && !found && !game.isOver(state); t++) {
      const before = state;
      past.push(before);
      if (past.length > lead) past.shift();
      state = game.step(state, at.get(t) ?? null);
      if (pick(state, before)) found = t;
    }
    if (!found) throw new Error(`no such moment on deal ${seed}`);
    const from = past[0]!;
    await page.evaluate(
      async ({ from, log, until }) => {
        const w = window as unknown as { __stage: { state: { current: unknown }; events: { current: unknown }; frames: FrameRequestCallback[] }; __DUELZ_AUDIT_INPUT__?: unknown };
        const { state, events, frames } = w.__stage;
        state.current = from;
        events.current = log.filter((e) => e.t <= from.tick);
        w.__DUELZ_AUDIT_INPUT__ = { events: log };
        let time = performance.now();
        // The first frame only settles the loop's own clock; from then on a frame is a tick.
        for (let i = 0; i < 4000 && (state.current as { tick: number }).tick < until; i++) {
          for (const cb of frames.splice(0)) cb(time);
          time += 1000 / 60 + 0.001;
          await new Promise((done) => setTimeout(done, 1));
        }
      },
      { from: from as unknown as { tick: number }, log: [...log], until: found },
    );
  };
}

/**
 * Lets a 2D run play out to its end with nothing painted on the screen on the way (a whole round of software drawing takes
 * minutes): the game, its rules and its own off-screen pictures all run, and the painting is back on before the end is shot.
 */
export function quietToTheEnd(type: string): (ctx: DriverCtx) => Promise<void> {
  return async ({ page }) => {
    await page.evaluate(() => {
      const P = CanvasRenderingContext2D.prototype as unknown as Record<string, (...a: unknown[]) => unknown>;
      const w = window as unknown as { __QUIET_2D__: boolean };
      w.__QUIET_2D__ = true;
      for (const n of ["drawImage", "fill", "stroke", "fillRect", "strokeRect", "fillText", "strokeText"]) {
        const draw = P[n]!;
        P[n] = function (this: CanvasRenderingContext2D, ...a: unknown[]) {
          if (!w.__QUIET_2D__ || !this.canvas.isConnected) return draw.apply(this, a);
        };
      }
    });
    const ended = () =>
      page.evaluate(
        async (id) => ((await import(/* @vite-ignore */ "/src/lib/roundEnd/moment.ts" as string)) as { roundEndNow: (type: string) => unknown }).roundEndNow(id) !== null,
        type,
      );
    for (let i = 0; i < 400 && !(await ended()); i++) await page.clock.runFor(250);
    await page.evaluate(() => void ((window as unknown as { __QUIET_2D__: boolean }).__QUIET_2D__ = false));
  };
}
