/**
 * Flightpath bullRev 10's round plumbing (the comeback, 18 Dec 2026): the phone sends the seed it played, its hold and
 * release events on the sim tick each applied, the tick it reached, the score it believes and a checksum every
 * FP_CHECKPOINT_INTERVAL ticks; the server replays the stored seed at the stored level and keeps its own score.
 */
import { checkInputEvents, decodeInputEvents, encodeInputEvents, TICKS_PER_SECOND, type ArcadeInputEvent, type InputDiag } from "@/lib/arcade/engine";
import {
  flightGame, fpCheckpoint, fpLevelOf, fpSets, BULLSEYE_REV_COMEBACK, BULLSEYE_REV_SETS, fpTotals, FP_ARROWS, FP_CHECKPOINT_INTERVAL, FP_INPUT_RANGES, FP_RUN_TICKS,
  type FpCheckpoint, type FpSet, type FpState,
} from "@/lib/arcade/flight10";

export interface Flight10Run {
  seed: number;
  claimedScore: number;
  events: ArcadeInputEvent[];
  endTick?: number;
  checkpoints?: FpCheckpoint[];
}

export function encodeFlight10Run(run: Flight10Run): string {
  const cps = (run.checkpoints ?? []).map((c) => `${c.tick}:${c.checksum >>> 0}`).join(",");
  return [run.seed, run.claimedScore, encodeInputEvents(run.events), run.endTick ?? 0, cps].join("|");
}

export function decodeFlight10Run(raw: string): Flight10Run {
  const [seedPart = "", scorePart = "", eventPart = "", tickPart = "", cpPart = ""] = (String(raw ?? "").split("~")[0] ?? "").split("|");
  const checkpoints = cpPart
    .split(",")
    .filter(Boolean)
    .slice(0, Math.ceil(FP_RUN_TICKS / FP_CHECKPOINT_INTERVAL))
    .map((c) => c.split(":").map((v) => Number.parseInt(v, 10)))
    .filter((v) => v.length === 2 && v.every(Number.isInteger))
    .map(([tick, sum]) => ({ tick: tick ?? 0, checksum: (sum ?? 0) >>> 0 }));
  return {
    seed: Number.parseInt(seedPart, 10) || 0,
    claimedScore: Number.parseInt(scorePart, 10) || 0,
    events: decodeInputEvents(eventPart),
    endTick: Number.parseInt(tickPart, 10) || 0,
    checkpoints,
  };
}

export interface Flight10Result {
  arrows: number;
  total: number;
  xs: number;
  hoops: number;
  calm: number;
  /** bullRev 11: each set's rings out of 30, X count and grouping. */
  sets?: Omit<FpSet, "arrows">[];
  finished: boolean;
  endedSeconds: number;
  score: number;
  flagged: boolean;
  clientLag: boolean;
  clientTick: number;
  desyncTick: number | null;
  inputDiag: InputDiag;
  replayTick: number;
  reason?: string;
  state: FpState;
  /** The server's own checkpoints, every FP_CHECKPOINT_INTERVAL ticks. */
  checkpoints: FpCheckpoint[];
}

/** The single place a bullRev 10 score is worked out. */
export function replayFlight10Run(seed: number, raw: string, level?: string | null, rev: number = BULLSEYE_REV_COMEBACK): Flight10Result {
  const game = flightGame(fpLevelOf(level), rev);
  const run = decodeFlight10Run(raw);
  const endTick = run.endTick && run.endTick > 0 ? Math.min(run.endTick, FP_RUN_TICKS) : 0;
  const clientLag = endTick > 0 && endTick < FP_RUN_TICKS;
  const check = checkInputEvents(run.events, FP_RUN_TICKS, FP_INPUT_RANGES);
  const events = new Map<number, ArcadeInputEvent>();
  for (const e of check.events) events.set(e.t, e);
  const lastTick = clientLag ? endTick : FP_RUN_TICKS;
  const client = new Map((run.checkpoints ?? []).map((c) => [c.tick, c]));
  let state = game.init(seed);
  let reached = 0;
  let desyncTick: number | null = null;
  const mineList: FpCheckpoint[] = [];
  for (let tick = 1; tick <= lastTick; tick++) {
    state = game.step(state, events.get(tick) ?? null);
    reached = tick;
    if (state.tick % FP_CHECKPOINT_INTERVAL === 0) {
      const mine = fpCheckpoint(state);
      mineList.push(mine);
      const theirs = client.get(state.tick);
      if ((!theirs || theirs.checksum !== mine.checksum) && desyncTick === null) desyncTick = state.tick;
    }
    if (game.isOver(state)) break;
  }
  const score = game.score(state);
  const mismatch = run.claimedScore !== score || run.seed !== seed;
  const t = fpTotals(state);
  const result: Flight10Result = {
    arrows: FP_ARROWS,
    total: t.total,
    xs: t.xs,
    hoops: t.hoops,
    calm: t.calm,
    ...(rev >= BULLSEYE_REV_SETS ? { sets: fpSets(state).map(({ rings, xs, group }) => ({ rings, xs, group })) } : {}),
    finished: state.ended === 1,
    endedSeconds: Math.round((reached / TICKS_PER_SECOND) * 10) / 10,
    score,
    flagged: !check.ok || mismatch || desyncTick !== null,
    clientLag,
    clientTick: endTick,
    desyncTick,
    inputDiag: check.diag,
    replayTick: reached,
    state,
    checkpoints: mineList,
  };
  if (check.reason) result.reason = check.reason;
  else if (mismatch) result.reason = "score did not match the replay";
  return result;
}
