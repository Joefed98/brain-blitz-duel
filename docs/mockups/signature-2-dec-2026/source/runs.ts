/**
 * The gallery's Node side (bun): plays a game's real sim with a skill-band bot on a real deal and keeps the states the
 * pictures need. The deal is the server's own (`generatePuzzle`), with Math.random seeded so a re-run deals and plays
 * the same. Each game's `games/<id>.node.ts` calls `botRun` and returns the data its page draws from; `capture.ts`
 * writes that to `.runs/<id>.json` (git-ignored), which `games/<id>.ts` fetches in the browser.
 *
 * Mockups only: nothing here is app code, and nothing is stored anywhere but the gallery's own folder.
 */
import "../../../../scripts/retro-render-lib"; // the browser globals some sims and renderers read at import

const R = "../../../../";

/** A seeded Math.random (mulberry32) for the deal, so `generatePuzzle` deals the same puzzle every run. */
export function seedRandom(seed: number): () => void {
  const real = Math.random;
  let a = seed >>> 0;
  Math.random = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return () => {
    Math.random = real;
  };
}

export interface BotRunOpts {
  /** The level dealt (Normal when left out). */
  level?: "easy" | "hard" | "expert";
  /** The deal's random seed (any number; the same number deals the same puzzle). */
  dealSeed?: number;
  /** A puzzle to play in place of a fresh deal. */
  puzzle?: Record<string, unknown>;
  /** The skill-band bot level: weak, average, good, great, near, elite, perfect. */
  bot?: string;
  /** Keep a state every `every` ticks (and the first and last). Default: the first and last only. */
  every?: number;
  /** Also keep these exact ticks. */
  ticks?: number[];
  /** Stop at this tick. */
  until?: number;
}

export interface BotRun {
  type: string;
  puzzle: Record<string, unknown>;
  rev: number | null;
  seed: number;
  runTicks: number;
  /** The kept states by tick. */
  states: Record<number, unknown>;
  /** The last state's tick. */
  lastTick: number;
  /** The run's score through the game's own grader, when the game has one on its spec. */
  score: number | null;
  /** The bot's event log (for a page that replays the sim itself). */
  events: unknown[];
}

const REV_FIELD: Record<string, string> = {
  wavefront: "wavRev",
  snake: "snakeRev",
  burst: "burstRev",
  matchup: "matchupRev",
  tripeaks: "tripeaksRev",
  fivehands: "fiveHandsRev",
};

/** Deals a real puzzle (the server's generator) and plays it with a skill-band bot, keeping the states asked for. */
export async function botRun(type: string, opts: BotRunOpts = {}): Promise<BotRun> {
  const { GAME_BY_TYPE } = await import(R + "scripts/arcade-skill-bands/games");
  const { Human } = await import(R + "scripts/arcade-skill-bands/human");
  const { generatePuzzle } = await import(R + "src/lib/duel/generate.server");
  const { withSeededRandom } = await import(R + "src/lib/duel/random");
  const spec = GAME_BY_TYPE.get(type as never) as any;
  let puzzle = opts.puzzle as Record<string, any> | undefined;
  if (!puzzle) {
    // The deal draws from the platform CSPRNG; the app's own `withSeededRandom` (the intro examples' hook) fixes every
    // draw, so the same dealSeed deals the same puzzle on every run.
    puzzle = withSeededRandom(opts.dealSeed ?? 1, () => generatePuzzle(type as never, opts.level ? { level: opts.level as never } : {})) as unknown as Record<string, any>;
  }
  const rev = (puzzle[REV_FIELD[type] ?? ""] as number | undefined) ?? null;
  const seed = puzzle.seed as number;
  const game = spec.gameForPuzzle ? spec.gameForPuzzle(puzzle) : spec.gameFor(rev, seed);
  const { bot } = (await import(R + `scripts/arcade-skill-bands/bots/${type}`)) as { bot: (ctx: unknown) => { events?: { t: number }[]; taps?: number[] } };
  const out = bot({ game, seed, rev, human: new Human(type as never, seed, (opts.bot ?? "near") as never), fixes: true, puzzle });
  const events = out.events ?? [];
  const by = new Map(events.map((e) => [e.t, e]));
  const taps = new Set(out.taps ?? []);
  const keep = new Set(opts.ticks ?? []);
  const states: Record<number, unknown> = {};
  let s = game.init(seed) as { tick: number };
  states[s.tick] = s;
  const stop = opts.until ?? Number.MAX_SAFE_INTEGER;
  while (!game.isOver(s as never) && s.tick < stop) {
    s = game.step(s as never, (spec.taps ? taps.has(s.tick + 1) : (by.get(s.tick + 1) ?? null)) as never) as { tick: number };
    if ((opts.every && s.tick % opts.every === 0) || keep.has(s.tick)) states[s.tick] = s;
  }
  states[s.tick] = s;
  let score: number | null = null;
  try {
    score = typeof game.score === "function" ? (game.score(s as never) as number) : null;
  } catch {
    score = null;
  }
  return { type, puzzle, rev, seed, runTicks: game.runTicks, states, lastTick: s.tick, score, events };
}

/** JSON with typed arrays and Maps kept (as plain arrays / entry lists, tagged so the page can rebuild them). */
export function toJson(value: unknown): string {
  return JSON.stringify(value, (_k, v) => {
    if (ArrayBuffer.isView(v) && !(v instanceof DataView)) return { __ta: v.constructor.name, a: Array.from(v as unknown as ArrayLike<number>) };
    if (v instanceof Map) return { __map: [...v.entries()] };
    if (v instanceof Set) return { __set: [...v.values()] };
    return v;
  });
}
