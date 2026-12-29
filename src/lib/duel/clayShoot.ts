/**
 * Clay Shoot round plumbing. The phone sends the seed, its shots with the sim
 * tick each applied on, the tick it reached and the score it believes it
 * earned; the server replays with the STORED seed and keeps its own score.
 */

import {
  clayCheckpoint,
  clayAgreedScore,
  clayDepthScore,
  clayOffShots,
  clayDoublesHit,
  clayCountOf,
  type ClayLevel,
  CLAY_DOUBLES,
  CLAY_CHECKPOINT_FIELDS,
  CLAY_CHECKPOINT_FIELDS_V2,
  CLAY_CHECKPOINT_INTERVAL,
  CLAY_COUNT,
  CLAY_INPUT_RANGES,
  CLAY_RUN_TICKS,
  clayHasBirds,
  clayGameFor,
  type ClayCheckpoint,
  type ClayState,
} from "@/lib/arcade/clayShoot";
import {
  checkInputEvents,
  decodeInputEvents,
  encodeInputEvents,
  TICKS_PER_SECOND,
  type ArcadeInputEvent,
  type InputDiag,
} from "@/lib/arcade/engine";

export interface ClayRun {
  seed: number;
  claimedScore: number;
  events: ArcadeInputEvent[];
  endTick?: number;
  checkpoints?: ClayCheckpoint[];
}

export function encodeClayRun(run: ClayRun, rev?: number | null): string {
  const fields = clayHasBirds(rev) ? CLAY_CHECKPOINT_FIELDS_V2 : CLAY_CHECKPOINT_FIELDS;
  const checkpoints = (run.checkpoints ?? [])
    .map((item) => [...fields.map((f) => item[f] ?? 0), item.checksum].join(":"))
    .join(",");
  return [run.seed, run.claimedScore, encodeInputEvents(run.events), run.endTick ?? 0, checkpoints].join("|");
}

export function decodeClayRun(raw: string, rev?: number | null): ClayRun {
  const [seedPart = "", scorePart = "", eventPart = "", tickPart = "", checkpointPart = ""] = (
    String(raw ?? "").split("~")[0] ?? ""
  ).split("|");
  const fields = clayHasBirds(rev) ? CLAY_CHECKPOINT_FIELDS_V2 : CLAY_CHECKPOINT_FIELDS;
  const width = fields.length + 1;
  const checkpoints = checkpointPart
    .split(",")
    .filter(Boolean)
    .slice(0, Math.ceil(CLAY_RUN_TICKS / CLAY_CHECKPOINT_INTERVAL))
    .map((encoded) => encoded.split(":").map((part) => Number.parseInt(part, 10)))
    .filter((values) => values.length === width && values.every(Number.isInteger))
    .map((values) => {
      const out = {} as Record<string, number>;
      fields.forEach((f, i) => (out[f] = values[i] ?? 0));
      out["checksum"] = (values[width - 1] ?? 0) >>> 0;
      return out as unknown as ClayCheckpoint;
    });
  return {
    seed: Number.parseInt(seedPart, 10) || 0,
    claimedScore: Number.parseInt(scorePart, 10) || 0,
    events: decodeInputEvents(eventPart),
    endTick: Number.parseInt(tickPart, 10) || 0,
    checkpoints,
  };
}

export interface ClayResult {
  hits: number;
  orangeHits: number;
  goldHits: number;
  birdHits: number;
  birdTotal: number;
  missed: number;
  shots: number;
  total: number;
  perfect: boolean;
  finished: boolean;
  endedSeconds: number;
  score: number;
  flagged: boolean;
  clientLag: boolean;
  clientTick: number;
  desyncTick: number | null;
  inputDiag: InputDiag;
  replayTick: number;
  checkpoints: ClayCheckpoint[];
  reason?: string;
  state: ClayState;
}

/** The single place a Clay Shoot score is worked out. */
export function replayClayRun(seed: number, raw: string, rev?: number | null, level?: ClayLevel | null): ClayResult {
  const game = clayGameFor(rev, level);
  const run = decodeClayRun(raw, rev);
  const endTick = run.endTick && run.endTick > 0 ? Math.min(run.endTick, CLAY_RUN_TICKS) : 0;
  const clientLag = endTick > 0 && endTick < CLAY_RUN_TICKS;
  const check = checkInputEvents(run.events, CLAY_RUN_TICKS, game.inputRanges ?? CLAY_INPUT_RANGES);
  const events = new Map<number, ArcadeInputEvent>();
  for (const event of check.events) events.set(event.t, event);
  const lastTick = clientLag ? endTick : CLAY_RUN_TICKS;
  const clientCheckpoints = new Map((run.checkpoints ?? []).map((item) => [item.tick, item]));

  let state = game.init(seed);
  let reached = 0;
  let desyncTick: number | null = null;
  const serverCheckpoints: ClayCheckpoint[] = [];
  for (let tick = 1; tick <= lastTick; tick++) {
    state = game.step(state, events.get(tick) ?? null);
    reached = tick;
    if (state.tick % CLAY_CHECKPOINT_INTERVAL === 0) {
      const serverState = clayCheckpoint(state);
      serverCheckpoints.push(serverState);
      const clientState = clientCheckpoints.get(state.tick);
      if ((!clientState || clientState.checksum !== serverState.checksum) && desyncTick === null) {
        desyncTick = state.tick;
        console.error("[clayshoot] client/server desync", { tick: state.tick, client: clientState, server: serverState });
      }
    }
    if (game.isOver(state)) break;
  }

  const replayScore = game.score(state);
  const mismatch = run.claimedScore !== replayScore || run.seed !== seed;
  const result: ClayResult = {
    hits: state.hits,
    orangeHits: state.orangeHits,
    goldHits: state.goldHits,
    birdHits: state.birdHits ?? 0,
    birdTotal: state.birds?.launch.length ?? 0,
    missed: state.missed,
    shots: state.shots,
    total: clayCountOf(state),
    perfect: state.hits >= clayCountOf(state) && (!clayHasBirds(rev) || (state.birdHits ?? 0) === 0),
    finished: state.tick >= CLAY_RUN_TICKS,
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

/** clayRev 14: the score's parts and the wasted shots, stored on the round (`extra.agreed`) for the reveal. */
export function clayAgreedDetail(state: ClayState) {
  const { hits, quick, accuracy } = clayAgreedScore(state);
  return { hits, quick, accuracy, off: clayOffShots(state) };
}

/** clayRev 9: the score's parts and the features' counts, stored on the round (`extra.depth`) for the reveal. */
export function clayDepthDetail(state: ClayState) {
  const parts = clayDepthScore(state);
  return {
    base: parts.base,
    doubles: parts.doubles,
    streak: parts.streak,
    doublesHit: clayDoublesHit(state),
    doublesTotal: state.lv ? state.lv.groups.length : CLAY_DOUBLES,
    streakBest: state.dp?.best ?? 0,
    // clayRev 12 (Overcharge, stage 12 O4): the clay points the window added once more (the base reads them).
    ...(state.oc ? { ocExtra: state.ocExtra ?? 0 } : {}),
  };
}
