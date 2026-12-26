/**
 * Ricochet round plumbing. The phone sends the seed it played, the sim ticks its
 * leaps applied on, the tick it reached and the score it believes it earned; the
 * server replays with the STORED seed and keeps its own score.
 */

import type { InputDiag } from "@/lib/arcade/engine";

import {
  ricoCheckpoint,
  ricoGame,
  ricoHeightPx,
  ricoSurvived,
  RICO_CHECKPOINT_INTERVAL,
  RICO_RUN_TICKS,
  type RicoCheckpoint,
  type RicoState,
} from "@/lib/arcade/ricochet";
import { checkInputLog, MAX_INPUT_TAPS, TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { makeArcadeRun, type FlatReplay } from "./arcadeRun";
import {
  ninjaCheckpoint,
  ninjaGame,
  ninjaMetres,
  NINJA_CHECKPOINT_INTERVAL,
  NINJA_CHECKPOINT_KEYS,
  NINJA_REV,
  moonBigGame,
  moonCheckpoint,
  moonGame,
  moonGameFor,
  moonLevelOf,
  moonMidGame,
  moonRevOf,
  type MoonLevel,
  MOON_BIG_REV,
  moonHasVines,
  MOON_GESTURE_REV,
  MOON_CHECKPOINT_KEYS,
  MOON_MID_REV,
  MOON_OC_REV,
  MOON_REV,
  type MoonCheckpoint,
  type MoonState,
  type NinjaCheckpoint,
  type NinjaState,
} from "@/lib/arcade/ricochetNinja";
import { isMoonRace, moonRaceGameFor, moonRaceLevelOf } from "@/lib/arcade/moonRace";

export interface RicoRun {
  seed: number;
  claimedScore: number;
  inputs: number[];
  endTick?: number;
  checkpoints?: RicoCheckpoint[];
}

export function encodeRicoRun(run: RicoRun): string {
  const checkpoints = (run.checkpoints ?? [])
    .map((item) =>
      [
        item.tick,
        item.wall,
        item.y,
        item.best,
        item.flight,
        item.fromY,
        item.toY,
        item.leaps,
        item.slide,
        item.checksum,
      ].join(":"),
    )
    .join(",");
  return `${run.seed}|${run.claimedScore}|${run.inputs.join(",")}|${run.endTick ?? 0}|${checkpoints}`;
}

export function decodeRicoRun(raw: string): RicoRun {
  const [seedPart = "", scorePart = "", tapPart = "", tickPart = "", checkpointPart = ""] = (
    String(raw ?? "").split("~")[0] ?? ""
  ).split("|");
  const inputs = tapPart
    .split(",")
    .map((part) => Number.parseInt(part, 10))
    .filter((tick) => Number.isInteger(tick))
    .slice(0, MAX_INPUT_TAPS + 1);
  const checkpoints = checkpointPart
    .split(",")
    .filter(Boolean)
    .slice(0, Math.ceil(RICO_RUN_TICKS / RICO_CHECKPOINT_INTERVAL))
    .map((encoded) => encoded.split(":").map((part) => Number.parseInt(part, 10)))
    .filter((values) => values.length === 10 && values.every(Number.isInteger))
    .map(([tick, wall, y, best, flight, fromY, toY, leaps, slide, sum]) => ({
      tick: tick ?? 0,
      wall: wall ?? 0,
      y: y ?? 0,
      best: best ?? 0,
      flight: flight ?? 0,
      fromY: fromY ?? 0,
      toY: toY ?? 0,
      leaps: leaps ?? 0,
      slide: slide ?? 0,
      checksum: (sum ?? 0) >>> 0,
    }));
  return {
    seed: Number.parseInt(seedPart, 10) || 0,
    claimedScore: Number.parseInt(scorePart, 10) || 0,
    inputs,
    endTick: Number.parseInt(tickPart, 10) || 0,
    checkpoints,
  };
}

export interface RicoResult {
  heightPx: number;
  leaps: number;
  survived: boolean;
  /** True when a spike ended the run rather than sliding to the floor. */
  spiked: boolean;
  endedSeconds: number;
  score: number;
  flagged: boolean;
  clientLag: boolean;
  clientTick: number;
  desyncTick: number | null;
  inputDiag: InputDiag;
  replayTick: number;
  checkpoints: RicoCheckpoint[];
  reason?: string;
  state: RicoState;
}

/** The single place a Ricochet score is worked out. */
export function replayRicoRun(seed: number, raw: string): RicoResult {
  const run = decodeRicoRun(raw);
  const endTick = run.endTick && run.endTick > 0 ? Math.min(run.endTick, RICO_RUN_TICKS) : 0;
  const clientLag = endTick > 0 && endTick < RICO_RUN_TICKS;
  const check = checkInputLog(run.inputs, RICO_RUN_TICKS);
  const taps = new Set(check.ticks);
  const lastTick = clientLag ? endTick : RICO_RUN_TICKS;
  const clientCheckpoints = new Map((run.checkpoints ?? []).map((item) => [item.tick, item]));

  let state = ricoGame.init(seed);
  let reached = 0;
  let desyncTick: number | null = null;
  const serverCheckpoints: RicoCheckpoint[] = [];
  for (let tick = 1; tick <= lastTick; tick++) {
    state = ricoGame.step(state, taps.has(tick));
    reached = tick;
    if (state.tick % RICO_CHECKPOINT_INTERVAL === 0) {
      const serverState = ricoCheckpoint(state);
      serverCheckpoints.push(serverState);
      const clientState = clientCheckpoints.get(state.tick);
      if ((!clientState || clientState.checksum !== serverState.checksum) && desyncTick === null) {
        desyncTick = state.tick;
        console.error("[ricochet] client/server desync", {
          tick: state.tick,
          client: clientState,
          server: serverState,
        });
      }
    }
    if (ricoGame.isOver(state)) break;
  }

  const replayScore = ricoGame.score(state);
  const mismatch = run.claimedScore !== replayScore || run.seed !== seed;
  const result: RicoResult = {
    heightPx: ricoHeightPx(state),
    leaps: state.leaps,
    survived: ricoSurvived(state),
    spiked: state.spiked,
    endedSeconds: Math.round((reached / TICKS_PER_SECOND) * 10) / 10,
    score: replayScore,
    flagged: !check.ok || mismatch || desyncTick !== null,
    clientLag,
    clientTick: endTick,
    desyncTick,
    inputDiag: check.diag,
    replayTick: reached,
    checkpoints: serverCheckpoints,
    state,
  };
  if (check.reason) result.reason = check.reason;
  else if (mismatch) result.reason = "score did not match the replay";
  return result;
}

export { RICO_RUN_TICKS };

/* ===================== ricoRev 2: the ninja wall-climb ===================== */

const ninjaRun = makeArcadeRun<NinjaState, NinjaCheckpoint>({
  tag: "ricochet",
  game: ninjaGame,
  checkpoint: ninjaCheckpoint,
  keys: NINJA_CHECKPOINT_KEYS,
  interval: NINJA_CHECKPOINT_INTERVAL,
});

export const encodeNinjaRun = ninjaRun.encode;
export const decodeNinjaRun = ninjaRun.decode;

export interface NinjaResult extends FlatReplay<NinjaState, NinjaCheckpoint> {
  metres: number;
  coins: number;
  lanterns: number;
  scrolls: number;
  hits: number;
  leaps: number;
  djs: number;
}

/** The single place a ricoRev 2 score is worked out (the stored seed; the phone's claim is only compared). */
export function replayNinjaRun(seed: number, raw: string): NinjaResult {
  const r = ninjaRun.replay(seed, raw);
  const s = r.state;
  return { ...r, metres: ninjaMetres(s), coins: s.coins, lanterns: s.lanterns, scrolls: s.scrolls, hits: s.hits, leaps: s.leaps, djs: s.djs };
}

/** True for a Ricochet puzzle dealt on the ninja climb. */
export function isNinjaRev(rev: number | null | undefined): boolean {
  return (rev ?? 1) >= NINJA_REV;
}

/* ===================== ricoRev 3: Moon Climb (3 Nov 2026) ===================== */

const moonRun = makeArcadeRun<MoonState, MoonCheckpoint>({
  tag: "ricochet",
  game: moonGame,
  checkpoint: moonCheckpoint,
  keys: MOON_CHECKPOINT_KEYS,
  interval: NINJA_CHECKPOINT_INTERVAL,
});

/** ricoRev 4 (the bigger ninja): the same run format, the tower dealt and played with the bigger body. */
const moonBigRun = makeArcadeRun<MoonState, MoonCheckpoint>({
  tag: "ricochet",
  game: moonBigGame,
  checkpoint: moonCheckpoint,
  keys: MOON_CHECKPOINT_KEYS,
  interval: NINJA_CHECKPOINT_INTERVAL,
});

/** ricoRev 5 (the 30 × 60 ninja): the same run format, the tower dealt and played with that body. */
const moonMidRun = makeArcadeRun<MoonState, MoonCheckpoint>({
  tag: "ricochet",
  game: moonMidGame,
  checkpoint: moonCheckpoint,
  keys: MOON_CHECKPOINT_KEYS,
  interval: NINJA_CHECKPOINT_INTERVAL,
});

export const encodeMoonRun = moonRun.encode;
export const decodeMoonRun = moonRun.decode;

export interface MoonResult extends FlatReplay<MoonState, MoonCheckpoint> {
  metres: number;
  rides: number;
  flow: number;
  bestFlow: number;
  scrolls: number;
  hits: number;
  leaps: number;
  djs: number;
  /** The race (ricoRev 9): the tick the summit was reached, or null. */
  finishTick?: number | null;
}

/**
 * The single place a ricoRev 3, 4 or 5 (Moon Climb) score is worked out (the stored seed and stamp; the phone's claim
 * is only compared). `rev` is the stored ricoRev (3 when absent).
 */
const moonLevelRuns = new Map<string, typeof moonRun>();
/** ricoRev 4 or 5 at a level (the puzzle's stored `level`): the same run format, the stamp's tower and the level's rules. */
function moonLevelRun(rev: number, level: MoonLevel): typeof moonRun {
  const key = `${rev}:${level}`;
  let run = moonLevelRuns.get(key);
  if (!run) {
    run = makeArcadeRun<MoonState, MoonCheckpoint>({ tag: "ricochet", game: moonGameFor(rev, level), checkpoint: moonCheckpoint, keys: MOON_CHECKPOINT_KEYS, interval: NINJA_CHECKPOINT_INTERVAL });
    moonLevelRuns.set(key, run);
  }
  return run;
}

const moonOcRuns = new Map<string, typeof moonRun>();
/** ricoRev 6's run at a level (null: Normal). */
function moonOcRun(level: MoonLevel | null): typeof moonRun {
  const key = level ?? "normal";
  let run = moonOcRuns.get(key);
  if (!run) {
    run = makeArcadeRun<MoonState, MoonCheckpoint>({ tag: "ricochet", game: moonGameFor(MOON_OC_REV, level), checkpoint: moonCheckpoint, keys: MOON_CHECKPOINT_KEYS, interval: NINJA_CHECKPOINT_INTERVAL });
    moonOcRuns.set(key, run);
  }
  return run;
}

const moonRaceRuns = new Map<string, typeof moonRun>();
/** ricoRev 9's run at a level (moonRace.ts): the race to the summit. */
function moonRaceRun(level: unknown, rev: number): typeof moonRun {
  const key = `${rev}:${moonRaceLevelOf(level)}`;
  let run = moonRaceRuns.get(key);
  if (!run) {
    run = makeArcadeRun<MoonState, MoonCheckpoint>({ tag: "ricochet", game: moonRaceGameFor(level, rev) as typeof moonGame, checkpoint: moonCheckpoint, keys: MOON_CHECKPOINT_KEYS, interval: NINJA_CHECKPOINT_INTERVAL, rejectInvalidInputs: true });
    moonRaceRuns.set(key, run);
  }
  return run;
}

export function replayMoonRun(seed: number, raw: string, rev: number | null | undefined = MOON_REV, level?: unknown): MoonResult {
  // A stored level (ricoRev 4 and 5; absent or Normal: that stamp's Normal run exactly).
  const m = moonRevOf(rev ?? MOON_REV);
  const lvl = moonLevelOf(m, level);
  // ricoRev 6 (Overcharge, stage 12 O3): ricoRev 5's run at its level, with the seeded window (moonGameFor wraps it).
  const run = isMoonRace(rev)
    ? moonRaceRun(level, rev!)
    : moonHasVines(rev)
    ? makeArcadeRun<MoonState, MoonCheckpoint>({
        tag: "ricochet", game: moonGameFor(rev, lvl), checkpoint: moonCheckpoint,
        keys: MOON_CHECKPOINT_KEYS, interval: NINJA_CHECKPOINT_INTERVAL,
        rejectInvalidInputs: rev === MOON_GESTURE_REV,
      })
    : rev === MOON_OC_REV ? moonOcRun(lvl) : lvl ? moonLevelRun(m, lvl) : m === MOON_MID_REV ? moonMidRun : m === MOON_BIG_REV ? moonBigRun : moonRun;
  const r = run.replay(seed, raw);
  const s = r.state;
  return { ...r, metres: ninjaMetres(s), rides: s.rides, flow: s.flow, bestFlow: s.bestStreak, scrolls: s.scrolls, hits: s.hits, leaps: s.leaps, djs: s.djs, ...(s.race ? { finishTick: s.ended === 2 ? s.tick : null } : {}) };
}

/** True for a Ricochet puzzle dealt on Moon Climb (ricoRev 3, or 4's bigger ninja). */
export function isMoonRev(rev: number | null | undefined): boolean {
  return (rev ?? 1) >= MOON_REV;
}
