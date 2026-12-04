/**
 * The veto's server half (stage 9 PR 2): what a veto room deals at its start, and its close. Called from startRoomFn
 * and advancePhaseFn (duel.functions.ts); every write goes through the data layer (src/lib/data/roomChoices.server.ts).
 * Room formats are switched off (ROOM_FORMATS_ON), so `vetoStartFor` answers null for every live room, which then starts
 * exactly as before.
 *
 * Until PRs 3 and 4 land, a veto room plays Classic with the veto alone: knockout and the underdog's pick are left out
 * of its deal (and a room of two with the draft is a draft room, PR 5, so it has no veto).
 */
import type { Db } from "@/lib/data/db.server";
import { asJson } from "@/lib/data/db.server";
import { closeRoomVeto, readFormatPrivate, readRoomVetoes } from "@/lib/data/roomChoices.server";
import { clampRounds, roomFormatOf, type RoomSettings } from "../roomSettings";
import type { RecentRounds } from "../selection";
import type { PuzzleType } from "../types";
import { dealFormat } from "./deal";
import { formatAtStart, hasExtra, roomFormatsOn } from "./format";
import { vetoOutcome } from "./rules";
import type { FormatState, VetoState } from "./veto";

export interface VetoStart {
  /** The games built and shown (the room's round order during the veto). */
  shown: PuzzleType[];
  formatState: FormatState;
  /** duel_secrets.format_private: the seed the tie wheel draws on. */
  formatPrivate: { seed: number };
}

/** A veto room's start (null for any other room: no format, formats off, no veto, or nothing that would drop). */
export function vetoStartFor(
  settings: RoomSettings,
  options: { seed: number; players: number; recent?: RecentRounds },
): VetoStart | null {
  if (!roomFormatsOn()) return null;
  const played = formatAtStart(roomFormatOf(settings), options.players);
  if (!hasExtra(played, "veto")) return null;
  const deal = dealFormat(settings, { mode: "classic", extras: ["veto"] }, options);
  const shown = deal.vetoShown ?? [];
  const drops = shown.length - clampRounds(settings.rounds, settings.picks);
  if (drops < 1) return null;
  const veto: VetoState = { shown, drops, locked: 0 };
  return { shown, formatState: { veto }, formatPrivate: { seed: options.seed >>> 0 } };
}

/**
 * Closes a veto: counts the vetoes of the players still in (`activeUserIds`), settles any tie at the cut on the seeded
 * wheel, keeps the rest in their dealt order and starts the reveal. True when this call closed it.
 */
export async function closeVeto(
  client: Db,
  input: { roomId: string; gameIndex: number; state: VetoState; activeUserIds: string[]; at: string },
): Promise<boolean> {
  const { data: rows, error } = await readRoomVetoes(client, input.roomId, input.gameIndex);
  if (error) throw new Error(`veto votes: ${error.message}`);
  const { data: priv, error: privError } = await readFormatPrivate(client, input.roomId);
  if (privError) throw new Error(`veto seed: ${privError.message}`);
  const seed = typeof priv?.["seed"] === "number" ? (priv["seed"] as number) : 0;
  const active = new Set(input.activeUserIds);
  const votes = rows.filter((r) => active.has(r.user_id)).map((r) => r.choice as PuzzleType);
  const out = vetoOutcome(input.state.shown, votes, input.state.drops, seed);
  const keep = out.kept.map((t) => input.state.shown.indexOf(t));
  const { data: closed, error: closeError } = await closeRoomVeto(client, {
    roomId: input.roomId,
    keep,
    result: asJson({ counts: out.counts, dropped: out.dropped, tie: out.tie }),
    at: input.at,
  });
  if (closeError) throw new Error(`veto close: ${closeError.message}`);
  return closed === true;
}
