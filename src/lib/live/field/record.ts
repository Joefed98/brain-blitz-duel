/**
 * The stored record of a shared-field match: one string with the shape every arcade answer has,
 *
 *   seed | points | events | endTick | checkpoints
 *
 * so it fits `round_results.answer` and replays from the stored seed like every other round. Two fields hold a list, one
 * entry a seat: `points` is `p1:p2`, `events` is `log1;log2`, each log in the engine's own encoding. A log a seat keeps
 * the engine's rule of one event a tick, and keeps two busy seats clear of its 6,000-event cap (one shared log of a
 * 60-second match could pass it).
 *
 * `replayFieldRecord` is the arbiter: the result always comes from the replay, never from the string's own claim.
 */
import { checkInputEvents, decodeInputEvents, encodeInputEvents, type ArcadeInputEvent } from "@/lib/arcade/engine";
import { fieldChecksum, type FieldGame, type FieldResult } from "./game";

/** A checkpoint every five seconds, as Rally's. */
export const FIELD_CHECKPOINT_TICKS = 300;

export interface FieldCheckpoint {
  tick: number;
  checksum: number;
}

export interface FieldRecord {
  seed: number;
  points: number[];
  logs: ArcadeInputEvent[][];
  endTick: number;
  checkpoints: FieldCheckpoint[];
}

export function encodeFieldRecord(r: FieldRecord): string {
  return [r.seed, r.points.join(":"), r.logs.map(encodeInputEvents).join(";"), r.endTick, r.checkpoints.map((c) => `${c.tick}:${c.checksum}`).join(",")].join("|");
}

const int = (text: string | undefined): number => Number.parseInt(text ?? "", 10) || 0;

/** Never throws: anything unreadable comes back empty, and the replay flags it. */
export function decodeFieldRecord(raw: string, seats: number): FieldRecord {
  const [seed, points = "", events = "", endTick, checkpoints = ""] = String(raw ?? "").split("|");
  const logs = events.split(";");
  return {
    seed: int(seed),
    points: points.split(":").map(int),
    logs: Array.from({ length: seats }, (_, i) => decodeInputEvents(logs[i] ?? "")),
    endTick: int(endTick),
    checkpoints: checkpoints.split(",").filter(Boolean).map((c) => ({ tick: int(c.split(":")[0]), checksum: int(c.split(":")[1]) >>> 0 })),
  };
}

export interface FieldReplay<S> {
  result: FieldResult;
  state: S;
  checkpoints: FieldCheckpoint[];
  /** True when the record isn't exactly what the replay gives. The replay's result stands either way. */
  flagged: boolean;
  reason?: string;
}

/** The match replayed from the stored seed and the record's inputs. */
export function replayFieldRecord<S extends { tick: number }>(game: FieldGame<S>, seed: number, raw: string): FieldReplay<S> {
  const record = decodeFieldRecord(raw, game.seats);
  const checked = record.logs.map((log) => checkInputEvents(log, game.runTicks, game.inputRanges));
  const byTick = checked.map((c) => new Map(c.events.map((e) => [e.t, e])));
  let state = game.init(seed);
  const checkpoints: FieldCheckpoint[] = [];
  while (!game.isOver(state)) {
    const tick = state.tick + 1;
    state = game.step(state, byTick.map((m) => m.get(tick) ?? null));
    if (tick % FIELD_CHECKPOINT_TICKS === 0) checkpoints.push({ tick, checksum: fieldChecksum(game.sums(state)) });
  }
  const result = game.result(state);
  const why =
    record.seed !== seed ? "another seed"
    : checked.some((c) => !c.ok) ? "input log repaired"
    : checked.some((c, i) => byTick[i]!.size !== c.events.length) ? "two inputs on one tick"
    : record.endTick !== result.endTick ? "another end tick"
    : record.points.join() !== result.points.join() ? "points did not match the replay"
    : JSON.stringify(record.checkpoints) !== JSON.stringify(checkpoints) ? "checkpoints did not match the replay"
    : null;
  return { result, state, checkpoints, flagged: why !== null, ...(why ? { reason: why } : {}) };
}
