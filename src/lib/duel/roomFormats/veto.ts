/**
 * The veto's shared half (stage 9 PR 2; docs/stage9-rooms-tournaments/README.md): what a veto room's phones read in
 * `duels.format_state`, and the timings the phones and the server both keep. Room formats are switched off
 * (ROOM_FORMATS_ON), so no live room has a format state.
 *
 * Open questions, as Joe answered them on 4 Dec 2026:
 *  1. Show 8 (or every game the picks hold); drop enough to leave the rounds the room needs. Rooms of 3 to 8 rounds.
 *  2. A tie at the cut: a seeded wheel holding the tied games; the game it lands on stays in (changed by Joe). At most
 *     two spins; any further tied games kept are the seed's, shown together; no vetoes at all, no wheel (Joe's review of
 *     #612, 4 Dec 2026).
 *  3. Counts only, during and after: never who vetoed what (room_choices is deleted when the veto closes).
 *  4. 15 seconds, then anyone who hasn't vetoed abstains. No auto-veto.
 */
import type { PuzzleType } from "../types";

export interface VetoState {
  /** The games shown, in the dealt order. */
  shown: PuzzleType[];
  /** How many drop out. */
  drops: number;
  /** Players locked in so far (the count only). */
  locked: number;
  /** Once closed: votes per shown game, in the shown order. */
  counts?: number[];
  /** Once closed: the games that dropped out. */
  dropped?: PuzzleType[];
  /** Once closed: the tie at the cut and the wheel's landings, or null. */
  tie?: { games: PuzzleType[]; stays: PuzzleType[] } | null;
}

/** A room's format state (`duels.format_state`; null for every room without a format). */
export interface FormatState {
  veto?: VetoState;
  underdog?: import("./extras").UnderdogState;
  mystery?: import("./extras").MysteryState;
  knockout?: import("./knockout").KnockoutState;
  draft?: import("./draft").DraftRoomState | import("./groupDraft").GroupDraftState;
}

/** The veto's window: everyone vetoes at once for 15 s (question 4). */
export const VETO_MS = 15_000;
/** A cast reaching the server this long after the window still counts (the bar's last moment, a slow network). */
export const VETO_CAST_GRACE_MS = 500;
/** The server closes the veto only after the cast grace has passed (so a counted cast never arrives after it). */
export const VETO_CLOSE_MS = VETO_MS + VETO_CAST_GRACE_MS + 300;

/** The reveal's beats: the tiles turn one by one, the wheel spins once for each tied game that stays, then a hold. */
export const VETO_TILE_STEP_MS = 220;
export const VETO_TILES_SETTLE_MS = 600;
export const VETO_WHEEL_SPIN_MS = 2_600;
/** The stopped wheel stays up this long, so everyone sees where it landed. */
export const VETO_WHEEL_REST_MS = 1_500;
export const VETO_REVEAL_HOLD_MS = 2_600;

/** When the reveal's wheel starts (after the tiles have turned). */
export function vetoWheelAt(state: VetoState): number {
  return state.shown.length * VETO_TILE_STEP_MS + VETO_TILES_SETTLE_MS;
}

/** At most this many wheel spins (Joe, 4 Dec 2026); any further tied games kept are the seed's, shown together. */
export const VETO_MAX_SPINS = 2;

/** True when nobody vetoed anything: no wheel, the room's draw decides at once ("No vetoes, so the room picked"). */
export function vetoNoVotes(state: VetoState): boolean {
  return !!state.counts && state.counts.every((n) => n === 0);
}

/** The number of wheel spins: one for each tied game that stays, at most two, none when nobody vetoed. */
export function vetoSpins(state: VetoState): number {
  return vetoWheelSpins(state).length;
}

/** The tied games the room's draw kept without a spin (beyond the wheel's two, or all of them with no vetoes). */
export function vetoSeededStays(state: VetoState): PuzzleType[] {
  const stays = state.tie?.stays ?? [];
  return vetoNoVotes(state) ? stays : stays.slice(VETO_MAX_SPINS);
}

/** The reveal's length, the same on every phone and the server. */
export function vetoRevealMs(state: VetoState): number {
  return vetoWheelAt(state) + vetoSpins(state) * (VETO_WHEEL_SPIN_MS + VETO_WHEEL_REST_MS) + VETO_REVEAL_HOLD_MS;
}

/** A room's veto state, or null (read defensively: format_state is jsonb). */
export function vetoStateOf(formatState: unknown): VetoState | null {
  const veto = (formatState as FormatState | null | undefined)?.veto;
  if (!veto || !Array.isArray(veto.shown)) return null;
  return {
    shown: veto.shown,
    drops: typeof veto.drops === "number" ? veto.drops : 0,
    locked: typeof veto.locked === "number" ? veto.locked : 0,
    ...(Array.isArray(veto.counts) ? { counts: veto.counts } : {}),
    ...(Array.isArray(veto.dropped) ? { dropped: veto.dropped } : {}),
    ...(veto.tie !== undefined ? { tie: veto.tie } : {}),
  };
}

/** Whether the veto may close: its window has passed, or every player still in has locked in. */
export function vetoDue(state: VetoState, elapsedMs: number, activePlayers: number): boolean {
  return elapsedMs >= VETO_CLOSE_MS || (activePlayers > 0 && state.locked >= activePlayers);
}

/**
 * The wheel's spins, each one's segments (the tied games not yet landed on) and the game it lands on, in order.
 * Display only: the server decided the games.
 */
export function vetoWheelSpins(state: VetoState): { games: PuzzleType[]; lands: PuzzleType }[] {
  const tie = state.tie;
  if (!tie || vetoNoVotes(state)) return [];
  // The games the seed keeps beyond the wheel's spins never go on it.
  const seeded = new Set(tie.stays.slice(VETO_MAX_SPINS));
  const left = tie.games.filter((g) => !seeded.has(g));
  return tie.stays.slice(0, VETO_MAX_SPINS).map((lands) => {
    const games = [...left];
    left.splice(left.indexOf(lands), 1);
    return { games, lands };
  });
}

/** The reveal's line: "Box Six and Flash are out." */
export function vetoOutLine(names: string[]): string {
  if (!names.length) return "Every game stays in.";
  const list = names.length === 1 ? names[0]! : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
  return `${list} ${names.length === 1 ? "is" : "are"} out.`;
}
