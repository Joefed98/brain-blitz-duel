/**
 * The underdog's pick and the Mystery round, shared half (stage 9 PR 3; docs/stage9-rooms-tournaments/README.md): what
 * their rooms' phones read in `duels.format_state`, and the timings phones and the server both keep. Room formats are
 * switched off (ROOM_FORMATS_ON), so no live room has either.
 *
 * Joe's answers (4 Dec 2026):
 *  5. A tie for last place before the underdog's pick: the lower score in the latest round chooses; then the seed.
 *  6. The underdog doesn't choose in time: after 10 s the wheel chooses from the three, seeded, shown the same way.
 *  7. One Mystery round a room, a seeded round never the first or the last.
 *  8. No underdog's pick in knockout rooms.
 *
 * Phones never see the underdog's three options until the wheel stops (only the chooser's phone asks the server for
 * them, underdogOptionsFn); the others see three face-down cards with their categories. A Mystery round's game is masked
 * in `duels.round_order` ("mystery") by the database until its reveal.
 */
import { ARCADE_GROUPS, arcadeGroupOf } from "../arcadeGroups";
import { puzzleDef } from "../catalogue";
import type { PuzzleCategory, PuzzleType } from "../types";

/** The round_order entry a Mystery round shows until its reveal (supabase/migrations/20261205120000_…sql). */
export const MYSTERY_TOKEN = "mystery";

export interface UnderdogState {
  /** The final round's three options' categories (face down for everyone but the chooser). */
  backs: string[];
  /** Who chooses: the player's slot, once the second-last round's standings are done. */
  chooser?: number;
  /** Once chosen: the game, and who chose it ("player", or "wheel" when the 10 s ran out). */
  chosen?: PuzzleType;
  by?: "player" | "wheel";
  /** The options in wheel order, once chosen (the reveal's wheel). */
  wheel?: PuzzleType[];
}

export interface MysteryState {
  /** The Mystery round (1-based). */
  round: number;
  /** True from its reveal (the database shows its game in round_order from then). */
  revealed?: boolean;
  /** The reveal's wheel: the round's game and two decoys, in wheel order, once revealed. */
  wheel?: PuzzleType[];
  /** The round's game, once revealed. */
  game?: PuzzleType;
  /**
   * A 1v1 draft's decider (stage 9 PR 5): round 3, its wheel the two games the draft left (set at the draft's close, both
   * already public), spun only if the match is still open after game 2.
   */
  decider?: boolean;
}

/** 10 s to choose (question 6). */
export const UNDERDOG_MS = 10_000;
/** A pick reaching the server this long after the bar runs out still counts. */
export const UNDERDOG_GRACE_MS = 500;
/** The server falls back to the wheel only after the grace has passed. */
export const UNDERDOG_CLOSE_MS = UNDERDOG_MS + UNDERDOG_GRACE_MS + 300;

/** The wheel's spin and the hold on the game it stopped on (the underdog's and the Mystery round's reveals). */
export const WHEEL_SPIN_MS = 2_600;
export const WHEEL_HOLD_MS = 2_600;
export const WHEEL_REVEAL_MS = WHEEL_SPIN_MS + WHEEL_HOLD_MS;

export function underdogStateOf(formatState: unknown): UnderdogState | null {
  const u = (formatState as { underdog?: UnderdogState } | null | undefined)?.underdog;
  return u && Array.isArray(u.backs) ? u : null;
}

export function mysteryStateOf(formatState: unknown): MysteryState | null {
  const m = (formatState as { mystery?: MysteryState } | null | undefined)?.mystery;
  return m && typeof m.round === "number" ? m : null;
}

/** The underdog may be closed: the window (and grace) has passed. */
export function underdogDue(elapsedMs: number): boolean {
  return elapsedMs >= UNDERDOG_CLOSE_MS;
}

/** True for the masked Mystery round entry of a room's round order. */
export const isMysteryToken = (value: unknown): boolean => value === MYSTERY_TOKEN;

/**
 * What a face-down card shows for a game: its arcade group for an arcade game (Sports, Retro, Cards & Board, Action,
 * Strategy; Joe, 5 Dec 2026), else its category. Stored in `UnderdogState.backs` by the server.
 */
export function familyOf(type: PuzzleType): string {
  return arcadeGroupOf(type) ?? puzzleDef(type).category;
}

/** A family's name on screen ("Sports", "Cards & Board", "Logic"). */
export function familyLabel(family: string): string {
  const group = ARCADE_GROUPS.find((g) => g.id === family);
  if (group) return group.label;
  return CATEGORY_LABELS[family as PuzzleCategory] ?? "Game";
}

const CATEGORY_LABELS: Record<PuzzleCategory, string> = {
  word: "Word",
  number: "Number",
  speed: "Speed",
  attention: "Attention",
  pattern: "Pattern",
  logic: "Logic",
  arcade: "Arcade",
};
