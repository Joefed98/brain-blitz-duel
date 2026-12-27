/**
 * Swerve swerveRev 2's round plumbing (the comeback, 18 Dec 2026): the phone sends the seed it played, its steer and
 * Fire events on the sim tick each applied, the tick it reached, the score it believes and a checksum every
 * SV_CHECKPOINT_INTERVAL ticks; the server replays the stored seed at the stored level and keeps its own score.
 */
import { checkInputEvents, decodeInputEvents, encodeInputEvents, TICKS_PER_SECOND, type ArcadeInputEvent, type InputDiag } from "@/lib/arcade/engine";
import {
  swerveGame2, svCheckpoint, SWERVE_REV_COMEBACK, svLevelOf, svShieldsKept, SV_CHECKPOINT_INTERVAL, SV_INPUT_RANGES, SV_RUN_TICKS,
  type SvCheckpoint, type SvState,
} from "@/lib/arcade/swerve2";

export interface Swerve2Run {
  seed: number;
  claimedScore: number;
  events: ArcadeInputEvent[];
  endTick?: number;
  checkpoints?: SvCheckpoint[];
}

export function encodeSwerve2Run(run: Swerve2Run): string {
  const cps = (run.checkpoints ?? []).map((c) => `${c.tick}:${c.checksum >>> 0}`).join(",");
  return [run.seed, run.claimedScore, encodeInputEvents(run.events), run.endTick ?? 0, cps].join("|");
}

export function decodeSwerve2Run(raw: string): Swerve2Run {
  const [seedPart = "", scorePart = "", eventPart = "", tickPart = "", cpPart = ""] = (String(raw ?? "").split("~")[0] ?? "").split("|");
  const checkpoints = cpPart
    .split(",")
    .filter(Boolean)
    .slice(0, Math.ceil(SV_RUN_TICKS / SV_CHECKPOINT_INTERVAL))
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

export interface Swerve2Result {
  shards: number;
  near: number;
  lanceBreaks: number;
  /** swerveRev 5: the beams that cut enough to pay in full (absent on older rounds). */
  fullCuts?: number;
  hits: number;
  shieldsKept: number;
  /** Out of the field with a shield left. */
  survived: boolean;
  endedSeconds: number;
  score: number;
  flagged: boolean;
  clientLag: boolean;
  clientTick: number;
  desyncTick: number | null;
  inputDiag: InputDiag;
  replayTick: number;
  reason?: string;
  state: SvState;
  /** The server's own checkpoints, every SV_CHECKPOINT_INTERVAL ticks. */
  checkpoints: SvCheckpoint[];
}

/** The single place a swerveRev 2 to 5 score is worked out (`rev` is the round's stamp; 2 when left out). */
export function replaySwerve2Run(seed: number, raw: string, level?: string | null, rev?: number | null): Swerve2Result {
  const game = swerveGame2(svLevelOf(level), rev ?? SWERVE_REV_COMEBACK);
  const run = decodeSwerve2Run(raw);
  const endTick = run.endTick && run.endTick > 0 ? Math.min(run.endTick, SV_RUN_TICKS) : 0;
  const clientLag = endTick > 0 && endTick < SV_RUN_TICKS;
  const check = checkInputEvents(run.events, SV_RUN_TICKS, game.inputRanges ?? SV_INPUT_RANGES);
  const events = new Map<number, ArcadeInputEvent>();
  for (const e of check.events) events.set(e.t, e);
  const lastTick = clientLag ? endTick : SV_RUN_TICKS;
  const client = new Map((run.checkpoints ?? []).map((c) => [c.tick, c]));
  let state = game.init(seed);
  let reached = 0;
  let desyncTick: number | null = null;
  const mineList: SvCheckpoint[] = [];
  for (let tick = 1; tick <= lastTick; tick++) {
    state = game.step(state, events.get(tick) ?? null);
    reached = tick;
    if (state.tick % SV_CHECKPOINT_INTERVAL === 0) {
      const mine = svCheckpoint(state);
      mineList.push(mine);
      const theirs = client.get(state.tick);
      if ((!theirs || theirs.checksum !== mine.checksum) && desyncTick === null) desyncTick = state.tick;
    }
    if (game.isOver(state)) break;
  }
  const score = game.score(state);
  const mismatch = run.claimedScore !== score || run.seed !== seed;
  const result: Swerve2Result = {
    shards: state.shards,
    near: state.near,
    lanceBreaks: state.lanceBreaks,
    ...(state.fullCuts !== undefined ? { fullCuts: state.fullCuts } : {}),
    hits: state.hits,
    shieldsKept: svShieldsKept(state),
    survived: state.ended === 1,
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
