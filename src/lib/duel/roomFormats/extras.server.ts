/**
 * The underdog's pick and the Mystery round, server half (stage 9 PR 3): the step out of a round's standings into
 * either, and the underdog's close (the player's pick or the wheel's fallback). Called from roomPhase.server.ts,
 * advancePhaseFn and pickUnderdogFn (duel.functions.ts); every write goes through the data layer
 * (src/lib/data/roomChoices.server.ts). Nothing here runs for a room without a format state.
 */
import type { Db } from "@/lib/data/db.server";
import { asJson } from "@/lib/data/db.server";
import { readPlayers } from "@/lib/data/players.server";
import { readRoom } from "@/lib/data/rooms.server";
import { readRoomResults } from "@/lib/data/results.server";
import { closeRoomUnderdog, readFormatPrivate, roomFormatStep, roomKnockoutDrop } from "@/lib/data/roomChoices.server";
import { puzzleTimeLimitMs } from "../catalogue";
import { inRoomsEra, readRoomSettings, roomPickTypes } from "../roomSettings";
import { liveVerdict } from "../roundRank";
import { standings } from "../scoring";
import { roomScoringMode } from "../scoringMode";
import { roomTieRounds } from "../tieBreak";
import type { DuelRow, PuzzleData, PuzzleType } from "../types";
import { isKnockedOut, knockoutDropsFor, knockoutStateOf } from "./knockout";
import { mysteryStateOf, underdogStateOf, type UnderdogState } from "./extras";
import { knockoutOut, mysteryWheel, underdogChoice, underdogOf } from "./rules";

interface FinalOptions {
  types: PuzzleType[];
}

/** The format's private half: its seed and the underdog's options (types only; their halves stay in the database). */
async function formatPrivate(client: Db, roomId: string): Promise<{ seed: number; final: FinalOptions | null }> {
  const { data, error } = await readFormatPrivate(client, roomId);
  if (error) throw new Error(`format private: ${error.message}`);
  const seed = typeof data?.["seed"] === "number" ? (data["seed"] as number) : 0;
  const final = data?.["final"] as { types?: unknown } | undefined;
  return { seed, final: Array.isArray(final?.types) ? { types: final.types as PuzzleType[] } : null };
}

/**
 * Leaves a round's standings for the underdog's pick (the next round is the final one and it hasn't been chosen) or
 * the Mystery reveal (the next round is the Mystery round). True when the room is a format room whose next step is one
 * of them (whether this call moved it or another did); false leaves the plain step to the next round's title.
 */
export async function formatStepFromStandings(client: Db, roomId: string, round: number, at: string): Promise<boolean> {
  const { data: room, error } = await readRoom(client, roomId);
  if (error) throw new Error(`room: ${error.message}`);
  if (!room || room.status !== "in_progress" || room.phase !== "standings" || room.current_round !== round) return false;
  const next = round + 1;
  const underdog = underdogStateOf(room.format_state);
  const mystery = mysteryStateOf(room.format_state);
  const base = (room.format_state ?? {}) as Record<string, unknown>;

  if (underdog && !underdog.chosen && next === room.round_count) {
    const { seed } = await formatPrivate(client, roomId);
    const chooser = await lastPlace(client, room, round, seed);
    if (chooser === null) return false;
    const state: UnderdogState = { ...underdog, chooser };
    await roomFormatStep(client, { roomId, round, phase: "underdog", formatState: asJson({ ...base, underdog: state }), at });
    return true;
  }

  if (mystery && !mystery.revealed && next === mystery.round) {
    const held = (room.puzzles_public ?? []) as { type?: string }[];
    const game = held[next - 1]?.type as PuzzleType | undefined;
    if (!game) return false;
    const { seed } = await formatPrivate(client, roomId);
    const { settings } = readRoomSettings(room.selected_categories);
    const { picks, joulz } = settings;
    const picksTypes = [...new Set(inRoomsEra(settings, () => picks.flatMap((p) => roomPickTypes(p, picks, joulz))))];
    // A draft's decider spins on the two games the draft left; any other Mystery round on the game and two decoys.
    const wheel = mystery.decider && mystery.wheel?.includes(game) ? mystery.wheel : mysteryWheel(game, picksTypes, held.map((p) => String(p.type)), seed);
    await roomFormatStep(client, {
      roomId,
      round,
      phase: "mystery_reveal",
      formatState: asJson({ ...base, mystery: { ...mystery, revealed: true, wheel, game } }),
      at,
    });
    return true;
  }
  return false;
}

/** Last place after `round` among players still in (question 5: the lower latest round, then the seed). */
async function lastPlace(client: Db, room: DuelRow, round: number, seed: number): Promise<number | null> {
  const { data: players, error } = await readPlayers(client, room.id);
  if (error) throw new Error(`players: ${error.message}`);
  const { data: results, error: resultsError } = await readRoomResults(client, room.id);
  if (resultsError) throw new Error(`results: ${resultsError.message}`);
  const table = standings(
    [...(players ?? [])],
    [...(results ?? [])],
    round,
    undefined,
    roomTieRounds(room.puzzles_public) ?? undefined,
    roomScoringMode(room),
  );
  return underdogOf(
    table.map((row) => ({ slot: row.slot, place: row.position, lastRound: row.roundScore })),
    seed,
  );
}

/** The underdog's options, for the chooser's phone only (types; null for anyone else or outside the pick). */
export async function underdogOptionsFor(client: Db, room: DuelRow, slot: number): Promise<PuzzleType[] | null> {
  const underdog = underdogStateOf(room.format_state);
  if (room.phase !== "underdog" || !underdog || underdog.chooser !== slot) return null;
  return (await formatPrivate(client, room.id)).final?.types ?? null;
}

/**
 * Closes the underdog's pick: the chooser's game, or (no valid pick: the 10 s ran out) the wheel's seeded fallback
 * (question 6). True when this call closed it.
 */
export async function closeUnderdog(client: Db, roomId: string, chosen: unknown, at: string): Promise<boolean> {
  const { seed, final } = await formatPrivate(client, roomId);
  if (!final) return false;
  const game = underdogChoice(final.types, chosen, seed);
  const by = game === chosen ? "player" : "wheel";
  const { data, error } = await closeRoomUnderdog(client, {
    roomId,
    index: final.types.indexOf(game),
    result: asJson({ chosen: game, by, wheel: final.types }),
    at,
  });
  if (error) throw new Error(`underdog close: ${error.message}`);
  return data === true;
}

/**
 * A knockout room's drop after `round` (stage 9 PR 4), written once as the round's results close: the lowest round
 * scores among the players still in go out (`knockoutOut`: on the line, a live match's loser, then more time used, goes first, then the room's
 * seed), as many as `knockoutDropsFor` spreads so one player is left after the last round. Worked out from the stored
 * results only. True when this call wrote it; nothing for any other room.
 */
export async function knockoutDropAfter(client: Db, roomId: string, round: number): Promise<boolean> {
  const { data: room, error } = await readRoom(client, roomId);
  if (error) throw new Error(`room: ${error.message}`);
  if (!room || room.phase !== "result" || room.current_round !== round) return false;
  const state = knockoutStateOf(room.format_state);
  if (!state || state.out.some((o) => o.round === round)) return false;
  const { data: players, error: playersError } = await readPlayers(client, roomId);
  if (playersError) throw new Error(`players: ${playersError.message}`);
  const stillIn = (players ?? []).filter((p) => p.status !== "left" && !isKnockedOut(state, p.player_slot));
  const drops = knockoutDropsFor(stillIn.length, round, room.round_count ?? round);
  const { data: results, error: resultsError } = await readRoomResults(client, roomId);
  if (resultsError) throw new Error(`results: ${resultsError.message}`);
  const limit = puzzleTimeLimitMs((room.puzzles_public ?? [])[round - 1] as PuzzleData | undefined);
  const rows = stillIn.map((p) => {
    const r = (results ?? []).find((x) => x.player_slot === p.player_slot && x.round_number === round);
    return { slot: p.player_slot, score: r?.score ?? 0, timeMs: r ? Math.max(0, limit - r.ms_remaining) : limit, match: liveVerdict(r?.extra) };
  });
  const { seed } = await formatPrivate(client, roomId);
  const out = knockoutOut(rows, drops, seed, round).map((slot) => ({ slot, round }));
  const { data, error: dropError } = await roomKnockoutDrop(client, { roomId, round, out: asJson(out) });
  if (dropError) throw new Error(`knockout drop: ${dropError.message}`);
  return data === true;
}
