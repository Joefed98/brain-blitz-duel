/**
 * What a live game for a whole room must provide (docs/live/server-plan.md section 12): one shared field, up to 16 seats,
 * players coming late, dropping and coming back, and a TV that only looks on. The two-seat games keep their own contract
 * (../field/game.ts) and nothing here touches them.
 *
 * The rules are the arcade engine's: 60 ticks a second, whole numbers only, randomness seeded and carried in the state,
 * `step` never changes the state it is given. Two things are different from two seats:
 *
 *  - **Who is in the field is part of the game's input**, like a press. The server says on which tick a seat came in or
 *    left, that goes in the record, and the replay sees the same comings and goings.
 *  - **The state is sent as it is** to a phone that comes back and to a TV, so nobody replays the match to catch up. It
 *    must be plain data: numbers, strings, lists and objects.
 *
 * The record and its replay are here too. Pure: no React, no Supabase, no Cloudflare.
 */
import { checkInputEvents, decodeInputEvents, encodeInputEvents, type ArcadeInputEvent, type InputRange } from "@/lib/arcade/engine";
import type { Level } from "@/lib/levels/levels";
import { fieldChecksum } from "../field/game";

/** The room's own limit (MAX_PLAYERS). A seat is the player's slot less one, so it never moves. */
export const CROWD_SEATS = 16;

/** How this match is set up, fixed when the round is dealt and the same for everybody. */
export interface CrowdSetup {
  level: Level;
  /** The dealt round's own numbers, copied from the stored puzzle (Hundred Metres: its hurdles). The game says what they mean. */
  deal: number[];
}

export interface CrowdStanding {
  /** Each seat's figure under the game's own rules (metres, hits, rounds survived); 0 for a seat nobody plays. */
  points: number[];
  /** Each seat's place, 1 for the best, shared when level; 0 for a seat nobody plays. */
  places: number[];
}

/** One tick's news. `inputs[seat]` is that seat's input, or null; `enter` and `leave` are the seats that came or went. */
export interface CrowdTurn {
  inputs: readonly (ArcadeInputEvent | null)[];
  enter: readonly number[];
  leave: readonly number[];
}

export interface CrowdGame<S extends { tick: number }> {
  /** The live game's id in tickets. Lower case letters and digits. */
  id: string;
  /** The rules' version stamp. */
  rev: number;
  /** The longest a match can run. */
  runTicks: number;
  /** The last tick somebody new may come in. Later than that they watch. Somebody who was in can always come back. */
  enterTicks: number;
  /** How far behind real time the server settles a tick: an input this late still counts on the tick it was made. */
  delayTicks: number;
  /** What becomes of a later one. "latest": the newest takes the next open tick. "queue": each takes the next open tick in turn. */
  late: "latest" | "queue";
  inputRanges: readonly InputRange[];
  /** The field with nobody in it. Seats come in by `enter`, those there at the start on tick 1. */
  init: (seed: number, setup: CrowdSetup) => S;
  step: (state: S, turn: CrowdTurn) => S;
  isOver: (state: S) => boolean;
  standing: (state: S) => CrowdStanding;
  /** What players notice and must never see undone (who has finished, who is out): each change is stored before anybody hears of it. */
  marks: (state: S) => number[];
  /** Every number that decides play, for the checksum two copies compare. */
  sums: (state: S) => number[];
}

/** Any game, its state opaque to the framework and the wire. */
export type AnyCrowdGame = CrowdGame<{ tick: number }>;
export type CrowdGameLookup = (id: string, rev: number) => AnyCrowdGame | null;

/** Seat `seat` came in (1) or left (0) on tick `t`: [t, seat, 1 or 0]. */
export type CrowdMove = [number, number, number];

export interface CrowdResult extends CrowdStanding {
  endTick: number;
  /** The seats that ever came in, in order. */
  seats: number[];
}

export function crowdResult<S extends { tick: number }>(game: CrowdGame<S>, state: S, moves: readonly CrowdMove[]): CrowdResult {
  const seats = [...new Set(moves.filter(([t]) => t <= state.tick).map(([, seat]) => seat))].sort((a, b) => a - b);
  return { ...game.standing(state), endTick: state.tick, seats };
}

/** One tick of a match from its logs, each `cursor` moved on. The server, the phone and the replay all step through here. */
export function crowdTick<S extends { tick: number }>(game: CrowdGame<S>, state: S, at: (seat: number, tick: number) => ArcadeInputEvent | null, moves: readonly CrowdMove[]): S {
  const tick = state.tick + 1;
  const now = moves.filter(([t]) => t === tick);
  return game.step(state, {
    inputs: Array.from({ length: CROWD_SEATS }, (_, seat) => at(seat, tick)),
    enter: now.filter(([, , here]) => here === 1).map(([, seat]) => seat),
    leave: now.filter(([, , here]) => here === 0).map(([, seat]) => seat),
  });
}

/* ------------------------------ The stored record ------------------------------ */

/** A checkpoint every five seconds, as the two-seat games'. */
export const CROWD_CHECKPOINT_TICKS = 300;

export interface CrowdRecord {
  seed: number;
  endTick: number;
  /** The server ended it because everybody had gone; else the game ended itself. */
  stopped: boolean;
  moves: CrowdMove[];
  /** Each seat's inputs, 16 lists. */
  logs: ArcadeInputEvent[][];
  /** [tick, checksum]. */
  checkpoints: [number, number][];
}

/** `crowd1|seed|endTick|stopped|t.seat.here,…|seat=log;…|tick:sum,…`: the same string for every player. */
export function encodeCrowdRecord(r: CrowdRecord): string {
  const logs = r.logs.flatMap((log, seat) => (log.length ? [`${seat}=${encodeInputEvents(log)}`] : [])).join(";");
  return ["crowd1", r.seed, r.endTick, r.stopped ? 1 : 0, r.moves.map((m) => m.join(".")).join(","), logs, r.checkpoints.map((c) => c.join(":")).join(",")].join("|");
}

const int = (text: string | undefined): number => Number.parseInt(text ?? "", 10) || 0;

/** Never throws: anything unreadable comes back empty, and the replay flags it. */
export function decodeCrowdRecord(raw: string): CrowdRecord {
  const [, seed, endTick, stopped, moves = "", events = "", checkpoints = ""] = String(raw ?? "").split("|");
  const logs: ArcadeInputEvent[][] = Array.from({ length: CROWD_SEATS }, () => []);
  for (const part of events.split(";")) {
    const cut = part.indexOf("=");
    const seat = int(part.slice(0, cut));
    if (cut > 0 && seat >= 0 && seat < CROWD_SEATS) logs[seat] = decodeInputEvents(part.slice(cut + 1));
  }
  return {
    seed: int(seed),
    endTick: int(endTick),
    stopped: stopped === "1",
    moves: moves.split(",").filter(Boolean).map((m) => m.split(".").map(int)).filter((m): m is CrowdMove => m.length === 3 && m[0]! > 0 && m[1]! >= 0 && m[1]! < CROWD_SEATS && (m[2] === 0 || m[2] === 1)),
    logs,
    checkpoints: checkpoints.split(",").filter(Boolean).map((c) => [int(c.split(":")[0]), int(c.split(":")[1]) >>> 0]),
  };
}

export interface CrowdReplay<S> {
  result: CrowdResult;
  state: S;
  /** The record, its logs as the replay read them. */
  record: CrowdRecord;
  /** True when the record isn't exactly what the replay gives. */
  flagged: boolean;
  reason?: string;
}

/** The match replayed from the stored seed and setup and the record's inputs. The arbiter, here as everywhere. */
export function replayCrowdRecord<S extends { tick: number }>(game: CrowdGame<S>, seed: number, setup: CrowdSetup, raw: string): CrowdReplay<S> {
  const record = decodeCrowdRecord(raw);
  const checked = record.logs.map((log) => checkInputEvents(log, game.runTicks, game.inputRanges));
  const byTick = checked.map((c) => new Map(c.events.map((e) => [e.t, e])));
  const stop = record.stopped ? Math.min(Math.max(0, record.endTick), game.runTicks) : game.runTicks;
  let state = game.init(seed, setup);
  const checkpoints: [number, number][] = [];
  while (!game.isOver(state) && state.tick < stop) {
    state = crowdTick(game, state, (seat, tick) => byTick[seat]!.get(tick) ?? null, record.moves);
    if (state.tick % CROWD_CHECKPOINT_TICKS === 0) checkpoints.push([state.tick, fieldChecksum(game.sums(state))]);
  }
  const why =
    !String(raw).startsWith("crowd1|") ? "not a crowd record"
    : record.seed !== seed ? "another seed"
    : checked.some((c) => !c.ok) ? "input log repaired"
    : checked.some((c, i) => byTick[i]!.size !== c.events.length) ? "two inputs on one tick"
    : record.endTick !== state.tick ? "another end tick"
    : JSON.stringify(record.checkpoints) !== JSON.stringify(checkpoints) ? "checkpoints did not match the replay"
    : null;
  return { result: crowdResult(game, state, record.moves), state, record: { ...record, logs: checked.map((c) => c.events) }, flagged: why !== null, ...(why ? { reason: why } : {}) };
}
