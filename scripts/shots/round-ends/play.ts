/**
 * Played runs for the Retro part A recipes (hover, breaker, snake, blockfall, goldrush, touchdown): the 200 proofs' own
 * bots on the intro deal, some stopped part way, so each picture is an end the game really reaches. The page replays the
 * log tick by tick, as a player's own (src/lib/arcade/auditInput.ts).
 */
import type { ArcadeGame, ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import type { AuditInput, FullPuzzle } from "../driver";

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
