/**
 * The formats' server half (stage 9 PRs 2–4): what a format room deals at its start, and the veto's close. Called from startRoomFn
 * and advancePhaseFn (duel.functions.ts); every write goes through the data layer (src/lib/data/roomChoices.server.ts).
 * Room formats are switched off (ROOM_FORMATS_ON), so `formatStartFor` answers null for every live room, which then
 * starts exactly as before.
 */
import type { Db } from "@/lib/data/db.server";
import { asJson } from "@/lib/data/db.server";
import { closeRoomVeto, readFormatPrivate, readRoomVetoes } from "@/lib/data/roomChoices.server";
import { roomFormatOf, type RoomSettings } from "../roomSettings";
import type { RecentRounds } from "../selection";
import type { PuzzleType } from "../types";
import { dealFormat } from "./deal";
import { UNDERDOG_OPTIONS, formatAtStart, roomFormatsOn } from "./format";
import { familyOf, type MysteryState, type UnderdogState } from "./extras";
import type { KnockoutState } from "./knockout";
import { vetoOutcome } from "./rules";
import type { FormatState, VetoState } from "./veto";

export interface FormatStart {
  /**
   * The games to build, in order: the held rounds (or the veto's shown games), then the underdog's three options, whose
   * halves stay in duel_secrets.format_private until the pick.
   */
  build: PuzzleType[];
  /** How many of `build` are held rounds (the rest are the underdog's options). */
  held: number;
  /** The phase the room opens on: the veto, or Prepare to Duel. */
  phase: "veto" | "starting";
  formatState: FormatState;
  /** The seed the format's ties, fallbacks and wheels draw on (duel_secrets.format_private). */
  seed: number;
}

/**
 * A format room's start: null for any other room (no format, formats off, or nothing of PRs 2–4's to play), which then
 * starts exactly as before. Until PR 5 lands, the draft is left out of the deal.
 */
export function formatStartFor(
  settings: RoomSettings,
  options: { seed: number; players: number; recent?: RecentRounds },
): FormatStart | null {
  if (!roomFormatsOn()) return null;
  const atStart = formatAtStart(roomFormatOf(settings), options.players);
  const extras = atStart.extras.filter((e) => e === "veto" || e === "underdog" || e === "mystery");
  const knockout = atStart.mode === "knockout";
  if (!extras.length && !knockout) return null;
  const deal = dealFormat(settings, { mode: atStart.mode, extras }, options);
  const finals = deal.finalOptions && deal.finalOptions.length === UNDERDOG_OPTIONS ? deal.finalOptions : null;
  const before = finals ? deal.rounds - 1 : deal.rounds;
  const shown = deal.vetoShown;
  const drops = shown ? shown.length - before : 0;
  const veto: VetoState | null = shown && drops >= 1 ? { shown, drops, locked: 0 } : null;
  const held = veto ? veto.shown : (deal.roundsBefore ?? shown?.slice(0, before) ?? []);
  const formatState: FormatState = {
    ...(veto ? { veto } : {}),
    ...(finals ? { underdog: { backs: finals.map(familyOf) } satisfies UnderdogState } : {}),
    ...(deal.mystery ? { mystery: { round: deal.mystery } satisfies MysteryState } : {}),
    ...(knockout ? { knockout: { out: [] } satisfies KnockoutState } : {}),
  };
  if (!Object.keys(formatState).length) return null;
  return {
    build: [...held, ...(finals ?? [])],
    held: held.length,
    phase: veto ? "veto" : "starting",
    formatState,
    seed: options.seed >>> 0,
  };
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
