/**
 * The stored record of a live match: one string, the same for both players, with the shape every arcade answer has,
 *
 *   seed | points | events | endTick | checkpoints | left | 2 | final | winner
 *
 * so it fits `round_results.answer` and replays from the stored seed like every other round. Two fields hold a list, one
 * entry a seat: `points` is `p1:p2`, `events` is `log1;log2`, each log in the engine's own encoding. `left` names the seats
 * (0-based, `0` or `1` or `0:1`) that had left when the server ended the match; empty for one played out. Only the server
 * knows that, and only the server writes a record.
 *
 * The last three came on 26 Dec 2026, before any match was stored: the record's own version, the checksum of the state the
 * match ended in, and the winner's seat (`-` for a draw). A version 2 log may be as long as a live match allows (codec.ts).
 * A record that stops at `left` is version 1 and is read exactly as it always was.
 *
 * A game with secrets (../match/secrets.ts) has one field more: what opened, in order. No other game's record has it.
 *
 * `replayFieldRecord` is the arbiter: the result always comes from the replay, never from the string's own claim.
 */
import { checkInputEvents, decodeInputEvents, type ArcadeInputEvent } from "@/lib/arcade/engine";
import { decodeLiveLog, encodeLiveLog, liveLogFault } from "./codec";
import { decodeOpenings, encodeOpenings, RecordOpenings, type Opening, type Revealed } from "../match/secrets";
import { fieldChecksum, fieldResult, type FieldGame, type FieldResult, type FieldSetup } from "./game";

/** A checkpoint every five seconds, as Rally's. */
export const FIELD_CHECKPOINT_TICKS = 300;
export const FIELD_RECORD_VERSION = 2;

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
  left: number[];
  /** Version 2: the checksum of the state it ended in, and who won. */
  final?: { checksum: number; winner: number | null };
  /** In a game with secrets: what opened, in order. */
  opened?: Opening[];
}

export function encodeFieldRecord(r: FieldRecord): string {
  const parts = [r.seed, r.points.join(":"), r.logs.map(encodeLiveLog).join(";"), r.endTick, r.checkpoints.map((c) => `${c.tick}:${c.checksum}`).join(","), r.left.join(":")];
  return [...parts, ...(r.final ? [FIELD_RECORD_VERSION, r.final.checksum, r.final.winner ?? "-"] : []), ...(r.opened ? [encodeOpenings(r.opened)] : [])].join("|");
}

const int = (text: string | undefined): number => Number.parseInt(text ?? "", 10) || 0;

/** The game's `runTicks` bounds what is read of a version 2 log; a version 1 record is read by the engine's reader. */
export function decodeFieldRecord(raw: string, seats: number, runTicks = Number.MAX_SAFE_INTEGER): FieldRecord {
  const [seed, points = "", events = "", endTick, checkpoints = "", left = "", version, checksum, winner, opened] = String(raw ?? "").split("|");
  const logs = events.split(";");
  const two = version === String(FIELD_RECORD_VERSION);
  return {
    seed: int(seed),
    points: points.split(":").map(int),
    logs: Array.from({ length: seats }, (_, i) => (two ? decodeLiveLog(logs[i] ?? "", runTicks) : decodeInputEvents(logs[i] ?? ""))),
    endTick: int(endTick),
    checkpoints: checkpoints.split(",").filter(Boolean).map((c) => ({ tick: int(c.split(":")[0]), checksum: int(c.split(":")[1]) >>> 0 })),
    left: [...new Set(left.split(":").filter(Boolean).map(int))].filter((seat) => seat >= 0 && seat < seats),
    ...(two ? { final: { checksum: int(checksum) >>> 0, winner: winner === "-" ? null : int(winner) } } : {}),
    ...(opened === undefined ? {} : { opened: decodeOpenings(opened) }),
  };
}

export interface FieldReplay<S> {
  result: FieldResult;
  state: S;
  /** Each seat's inputs. */
  logs: ArcadeInputEvent[][];
  checkpoints: FieldCheckpoint[];
  /** True when the record isn't exactly what the replay gives. The replay's result stands either way. */
  flagged: boolean;
  /** What opened in it, for the main app to hold against the key. */
  revealed: readonly Revealed[];
  reason?: string;
}

/** The match replayed from the stored seed and setup and the record's inputs. */
export function replayFieldRecord<S extends { tick: number }>(game: FieldGame<S>, seed: number, setup: FieldSetup, raw: string): FieldReplay<S> {
  const record = decodeFieldRecord(raw, game.seats, game.runTicks);
  const { final } = record;
  const checked = final ? null : record.logs.map((log) => checkInputEvents(log, game.runTicks, game.inputRanges));
  const logs = checked ? checked.map((c) => c.events) : record.logs;
  const byTick = logs.map((log) => new Map(log.map((e) => [e.t, e])));
  const fault = checked
    ? checked.some((c) => !c.ok) ? "input log repaired" : logs.some((log, i) => byTick[i]!.size !== log.length) ? "two inputs on one tick" : null
    : (logs.map((log) => liveLogFault(log, game.runTicks, game.inputRanges)).find(Boolean) ?? null);
  // Ended by the server because somebody left: only then does the record's own end tick stop the replay.
  const stop = record.left.length ? Math.min(Math.max(0, record.endTick), game.runTicks) : game.runTicks;
  let state = game.init(seed, setup);
  const checkpoints: FieldCheckpoint[] = [];
  const openings = new RecordOpenings(game.secrets, record.opened);
  while (!game.isOver(state) && state.tick < stop) {
    const tick = state.tick + 1;
    state = game.step(state, byTick.map((m) => m.get(tick) ?? null), openings.after(state));
    if (tick % FIELD_CHECKPOINT_TICKS === 0) checkpoints.push({ tick, checksum: fieldChecksum(game.sums(state)) });
  }
  const result = fieldResult(game, state, record.left);
  const why =
    record.seed !== seed ? "another seed"
    : fault ? fault
    : openings.fault ? openings.fault
    : record.endTick !== result.endTick ? "another end tick"
    : record.points.join() !== result.points.join() ? "points did not match the replay"
    : JSON.stringify(record.checkpoints) !== JSON.stringify(checkpoints) ? "checkpoints did not match the replay"
    : final && final.checksum !== fieldChecksum(game.sums(state)) ? "it ended in another state"
    : final && final.winner !== result.winner ? "another winner"
    : null;
  return { result, state, logs, checkpoints, revealed: openings.revealed, flagged: why !== null, ...(why ? { reason: why } : {}) };
}
