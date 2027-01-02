/**
 * What a live game for a whole room must provide (docs/live/server-plan.md section 12): one shared field, up to 16 seats,
 * players coming late, dropping and coming back, and a TV that only looks on. The two-seat games keep their own contract
 * (../field/game.ts) and nothing here touches them.
 *
 * The rules are the arcade engine's: 60 ticks a second, whole numbers only, randomness seeded and carried in the state,
 * `step` never changes the state it is given. What is different from two seats:
 *
 *  - **Who is in the field is part of the game's input**, like a press. The server says on which tick a seat came in or
 *    left, that goes in the record, and the replay sees the same comings and goings.
 *  - **What one player may know and the others not** is never in the state (../match/secrets.ts), or the state is never sent
 *    (`view`). Most games have nothing of the kind and say neither.
 *  - **The state is sent as it is** to a phone that comes back and to a TV, so nobody replays the match to catch up. It
 *    must be plain data: numbers, strings, lists and objects.
 *
 * The record and its replay are here too. Pure: no React, no Supabase, no Cloudflare.
 */
import { checkInputEvents, decodeInputEvents, type ArcadeInputEvent, type InputRange } from "@/lib/arcade/engine";
import type { Level } from "@/lib/levels/levels";
import { decodeLiveLog, encodeLiveLog, liveLogCap, liveLogFault } from "../field/codec";
import { fieldChecksum } from "../field/game";
import { decodeOpenings, encodeOpenings, RecordOpenings, type Opening, type Revealed, type SecretRules } from "../match/secrets";
import { liveNoResult, type LiveRules } from "../match/rules";

/** The room's own limit (MAX_PLAYERS). A seat is the player's slot less one, so it never moves. */
export const CROWD_SEATS = 16;

/** How this match is set up, fixed when the round is dealt and the same for everybody. */
export interface CrowdSetup {
  level: Level;
  /** The dealt round's own numbers, copied from the stored puzzle (Hundred Metres: its hurdles). The game says what they mean. */
  deal: number[];
  /** The rules for how it ends (../match/rules.ts); left out for a match dealt before them. */
  rules?: LiveRules;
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
  /** In a game that `minds`: the seats whose line has just gone quiet, and those heard again. They are in the field until they leave it. */
  away?: readonly number[];
  back?: readonly number[];
  /** In a game with `secrets`: what they said opens on this tick, or null. */
  opened?: Opening | null;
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
  /** The most inputs one player's log may hold, when whatever grades it reads fewer than a live match may have. The server refuses the rest before they are played. */
  logMax?: number;
  /**
   * Nobody's play can touch anybody else's, so the others may see an input the moment it is in. Left out: they see it once it
   * is settled, never while they could still answer it in time.
   */
  apart?: true;
  /** The field with nobody in it. Seats come in by `enter`, those there at the start on tick 1. */
  init: (seed: number, setup: CrowdSetup) => S;
  step: (state: S, turn: CrowdTurn) => S;
  isOver: (state: S) => boolean;
  standing: (state: S) => CrowdStanding;
  /** What players notice and must never see undone (who has finished, who is out): each change is stored before anybody hears of it. */
  marks: (state: S) => number[];
  /** Whether somebody has already won (the first is home), so that it stands even if everybody then goes. Left out: only the end decides. */
  won?: (state: S) => boolean;
  /** Every number that decides play, for the checksum two copies compare. */
  sums: (state: S) => number[];
  /** Whether an input about to be played on `state` still counts, given the tick its player made it on (somebody else's turn, an answer too soon). One that doesn't is dropped before the game and the record see it. Never with `apart`. */
  counts?: (state: S, seat: number, input: ArcadeInputEvent, made: number) => boolean;
  /** It passes over a player whose line has gone at once, and doesn't wait the ten seconds until they leave. */
  minds?: true;
  /** What one player knows and the others must not. Never with `apart`. */
  secrets?: SecretRules<S>;
  /**
   * The state as one seat may see it (-1: the TV), the same shape with what they may not know left out. With it nobody is
   * ever sent the state, the seed or anybody's input: each phone and the TV gets its own picture ten times a second, and
   * draws between two of them. For a game where watching what a press moves would give a player away. Its secrets go to
   * the game alone, as it asks for them, so its state may hold them.
   */
  view?: (state: S, seat: number) => S;
}

/** Any game, its state opaque to the framework and the wire. */
export type AnyCrowdGame = CrowdGame<{ tick: number }>;
export type CrowdGameLookup = (id: string, rev: number) => AnyCrowdGame | null;

/** Seat `seat` came in (1) or left (0) on tick `t`: [t, seat, 1 or 0]. In a game that `minds`, also its line gone quiet (2) and heard again (3). */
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

/** Why a finished match has no result, or null (../match/rules.ts). `stopped`: it ended because the last of them went. */
export function crowdNoResult<S extends { tick: number }>(game: CrowdGame<S>, { rules }: CrowdSetup, ranked: boolean, state: S, stopped: boolean, { seats, places }: CrowdResult, moves: readonly CrowdMove[], logs: readonly (readonly unknown[])[]): string | null {
  const field = new Set<number>();
  for (const [t, seat, here] of moves) if (t <= state.tick && here < 2) here ? field.add(seat) : field.delete(seat);
  // Without `won`, a match played to its end is won there, whoever has gone since.
  const won = game.won ? game.won(state) : game.isOver(state);
  return liveNoResult({ rules, ranked, allGone: stopped || !field.size, won, winnersPlayed: seats.filter((seat) => places[seat] === 1).map((seat) => logs[seat]!.length > 0), rivalsCame: seats.length > 1 });
}

/** One tick of a match from its logs, each `cursor` moved on. The server, the phone and the replay all step through here. */
export function crowdTick<S extends { tick: number }>(game: CrowdGame<S>, state: S, at: (seat: number, tick: number) => ArcadeInputEvent | null, moves: readonly CrowdMove[], opened: Opening | null = null): S {
  const tick = state.tick + 1;
  const now = moves.filter(([t]) => t === tick);
  const seats = (kind: number): number[] => now.filter(([, , here]) => here === kind).map(([, seat]) => seat);
  return game.step(state, {
    inputs: Array.from({ length: CROWD_SEATS }, (_, seat) => at(seat, tick)),
    enter: seats(1),
    leave: seats(0),
    ...(game.minds ? { away: seats(2), back: seats(3) } : {}),
    ...(game.secrets ? { opened } : {}),
  });
}

/** `field`, the seats in it, brought on to tick `tick`. */
export function crowdField(field: Set<number>, moves: readonly CrowdMove[], tick: number): void {
  for (const [t, seat, here] of moves) if (t === tick && here < 2) here ? field.add(seat) : field.delete(seat);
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
  final?: { checksum: number; places: number[] };
  /** In a game with secrets: what opened, in order. */
  opened?: Opening[];
}

/** How many inputs one player may make in a match. */
export const crowdLogCap = ({ logMax = Infinity, runTicks }: Pick<AnyCrowdGame, "logMax" | "runTicks">): number => Math.min(logMax, liveLogCap(runTicks));

/**
 * `crowd2|seed|endTick|stopped|t.seat.here,…|seat=log;…|tick:sum,…|final|place.place…`: the same string for every player. The
 * last two are the checksum of the state it ended in and each seat's place. `crowd1` (before 26 Dec 2026, never stored) had
 * neither, and is read as it always was. A game with secrets has one part more: what opened.
 */
export function encodeCrowdRecord(r: CrowdRecord): string {
  const logs = r.logs.flatMap((log, seat) => (log.length ? [`${seat}=${encodeLiveLog(log)}`] : [])).join(";");
  const parts = [r.seed, r.endTick, r.stopped ? 1 : 0, r.moves.map((m) => m.join(".")).join(","), logs, r.checkpoints.map((c) => c.join(":")).join(",")];
  return (r.final ? ["crowd2", ...parts, r.final.checksum, r.final.places.join("."), ...(r.opened ? [encodeOpenings(r.opened)] : [])] : ["crowd1", ...parts]).join("|");
}

const int = (text: string | undefined): number => Number.parseInt(text ?? "", 10) || 0;

/** Never throws: anything unreadable comes back empty, and the replay flags it. */
export function decodeCrowdRecord(raw: string, runTicks = Number.MAX_SAFE_INTEGER): CrowdRecord {
  const [version, seed, endTick, stopped, moves = "", events = "", checkpoints = "", checksum, places = "", opened] = String(raw ?? "").split("|");
  const two = version === "crowd2";
  const logs: ArcadeInputEvent[][] = Array.from({ length: CROWD_SEATS }, () => []);
  for (const part of events.split(";")) {
    const cut = part.indexOf("=");
    const seat = int(part.slice(0, cut));
    if (cut > 0 && seat >= 0 && seat < CROWD_SEATS) logs[seat] = two ? decodeLiveLog(part.slice(cut + 1), runTicks) : decodeInputEvents(part.slice(cut + 1));
  }
  return {
    seed: int(seed),
    endTick: int(endTick),
    stopped: stopped === "1",
    moves: moves.split(",").filter(Boolean).map((m) => m.split(".").map(int)).filter((m): m is CrowdMove => m.length === 3 && m[0]! > 0 && m[1]! >= 0 && m[1]! < CROWD_SEATS && m[2]! >= 0 && m[2]! <= 3),
    logs,
    checkpoints: checkpoints.split(",").filter(Boolean).map((c) => [int(c.split(":")[0]), int(c.split(":")[1]) >>> 0]),
    ...(two ? { final: { checksum: int(checksum) >>> 0, places: places.split(".").map(int) } } : {}),
    ...(opened === undefined ? {} : { opened: decodeOpenings(opened) }),
  };
}

export interface CrowdReplay<S> {
  result: CrowdResult;
  state: S;
  /** The record, its logs as the replay read them. */
  record: CrowdRecord;
  /** True when the record isn't exactly what the replay gives. */
  flagged: boolean;
  /** What opened in it, for the main app to hold against the key. */
  revealed: readonly Revealed[];
  reason?: string;
}

/** The match replayed from the stored seed and setup and the record's inputs. The arbiter, here as everywhere. */
export function replayCrowdRecord<S extends { tick: number }>(game: CrowdGame<S>, seed: number, setup: CrowdSetup, raw: string): CrowdReplay<S> {
  const record = decodeCrowdRecord(raw, game.runTicks);
  const { final } = record;
  const checked = final ? null : record.logs.map((log) => checkInputEvents(log, game.runTicks, game.inputRanges));
  const logs = checked ? checked.map((c) => c.events) : record.logs;
  const byTick = logs.map((log) => new Map(log.map((e) => [e.t, e])));
  const fault = checked
    ? checked.some((c) => !c.ok) ? "input log repaired" : logs.some((log, i) => byTick[i]!.size !== log.length) ? "two inputs on one tick" : null
    : (logs.map((log) => (log.length > crowdLogCap(game) ? "more inputs than a match can take" : liveLogFault(log, game.runTicks, game.inputRanges))).find(Boolean) ?? null);
  const stop = record.stopped ? Math.min(Math.max(0, record.endTick), game.runTicks) : game.runTicks;
  let state = game.init(seed, setup);
  const checkpoints: [number, number][] = [];
  const field = new Set<number>();
  let outside = false;
  const openings = new RecordOpenings(game.secrets, record.opened);
  while (!game.isOver(state) && state.tick < stop) {
    crowdField(field, record.moves, state.tick + 1);
    state = crowdTick(game, state, (seat, tick) => {
      const e = byTick[seat]!.get(tick) ?? null;
      outside ||= !!e && !field.has(seat);
      return e;
    }, record.moves, openings.after(state));
    if (state.tick % CROWD_CHECKPOINT_TICKS === 0) checkpoints.push([state.tick, fieldChecksum(game.sums(state))]);
  }
  const result = crowdResult(game, state, record.moves);
  const why =
    !/^crowd[12]\|/.test(String(raw)) ? "not a crowd record"
    : record.seed !== seed ? "another seed"
    : fault ? fault
    : openings.fault ? openings.fault
    : final && outside ? "an input from outside the field"
    : record.endTick !== state.tick ? "another end tick"
    : JSON.stringify(record.checkpoints) !== JSON.stringify(checkpoints) ? "checkpoints did not match the replay"
    : final && final.checksum !== fieldChecksum(game.sums(state)) ? "it ended in another state"
    : final && final.places.join() !== result.places.join() ? "another finishing order"
    : null;
  return { result, state, record: { ...record, logs }, revealed: openings.revealed, flagged: why !== null, ...(why ? { reason: why } : {}) };
}
