/**
 * A room's format (stage 9 PR 1; docs/stage9-rooms-tournaments/README.md): Classic or Knockout, plus four extras.
 * Room setup only: these rules say what a host may choose and how it is stored. Nothing deals, times or scores from
 * them until the flows land (PRs 2–5), and while `ROOM_FORMATS_ON` is false the server refuses every token, so no
 * room stores one.
 *
 * Stored like the level (roomSettings.ts): tokens in `duels.selected_categories` after the others, so no migration.
 * A room with none (every room today) reads as Classic with no extras and encodes exactly as before.
 *
 *   format:knockout   the lowest scores drop out each round (knockout.ts)
 *   extra:veto        8 games shown, everyone vetoes one, the most-vetoed drop out (veto.ts)
 *   extra:underdog    last place chooses the final round from three (underdog.ts)
 *   extra:mystery     one middle round's game kept secret till its round title (mystery.ts)
 *   extra:draft       a room of two drafts its games instead (draft.ts)
 */
import { ROOM_FORMATS_ON } from "@/config/roomFormatsConfig";
import { checkOverride } from "@/lib/checkOverride";

export type RoomMode = "classic" | "knockout";
export type RoomExtra = "veto" | "underdog" | "mystery" | "draft";

export interface RoomFormat {
  mode: RoomMode;
  /** The extras switched on, in EXTRAS order. */
  extras: RoomExtra[];
}

export const ROOM_MODES: readonly RoomMode[] = ["classic", "knockout"];
/** The sheet's order and the stored order. */
export const EXTRAS: readonly RoomExtra[] = ["veto", "underdog", "mystery", "draft"];
export const CLASSIC: RoomFormat = { mode: "classic", extras: [] };

/** The veto deals this many games to choose from (fewer only when the picks hold fewer). */
export const VETO_SHOWN = 8;
/** The veto is offered for rooms of this many rounds (open question 1's recommendation). */
export const VETO_MIN_ROUNDS = 3;
export const VETO_MAX_ROUNDS = 8;
/** The underdog chooses from this many games. */
export const UNDERDOG_OPTIONS = 3;
/** The draft's pool. */
export const DRAFT_POOL = 6;

const MODE_TOKEN = "format:";
const EXTRA_TOKEN = "extra:";

/** Formats on for this device or server: the config, or a check's stand-in (never in production). */
export function roomFormatsOn(): boolean {
  const stand = checkOverride<boolean>("__DUELZ_ROOM_FORMATS__");
  return typeof stand === "boolean" ? stand : ROOM_FORMATS_ON;
}

export const isRoomMode = (v: unknown): v is RoomMode => typeof v === "string" && (ROOM_MODES as readonly string[]).includes(v);
export const isRoomExtra = (v: unknown): v is RoomExtra => typeof v === "string" && (EXTRAS as readonly string[]).includes(v);

/** Classic with no extras: what every room today is. */
export function isClassic(format: RoomFormat | undefined): boolean {
  return !format || (format.mode === "classic" && format.extras.length === 0);
}

/** Extras in the stored order, unknowns and duplicates dropped. */
export function orderExtras(values: readonly unknown[]): RoomExtra[] {
  return EXTRAS.filter((e) => values.includes(e));
}

/** The stored tokens: none for Classic with no extras (so every existing room's tokens are unchanged). */
export function encodeFormat(format: RoomFormat | undefined): string[] {
  if (!format || isClassic(format)) return [];
  return [
    ...(format.mode === "knockout" ? [`${MODE_TOKEN}knockout`] : []),
    ...orderExtras(format.extras).map((e) => `${EXTRA_TOKEN}${e}`),
  ];
}

/** A room's stored format (no tokens: Classic with no extras; unknown tokens ignored). */
export function readFormat(values: readonly unknown[]): RoomFormat {
  const strings = values.filter((v): v is string => typeof v === "string");
  const mode = strings.some((v) => v === `${MODE_TOKEN}knockout`) ? "knockout" : "classic";
  const extras = orderExtras(strings.filter((v) => v.startsWith(EXTRA_TOKEN)).map((v) => v.slice(EXTRA_TOKEN.length)));
  return { mode, extras };
}

/** True for a format token (so other readers of selected_categories can pass them by). */
export function isFormatToken(value: unknown): boolean {
  return typeof value === "string" && (value.startsWith(MODE_TOKEN) || value.startsWith(EXTRA_TOKEN));
}

export const hasExtra = (format: RoomFormat | undefined, extra: RoomExtra) => !!format?.extras.includes(extra);

/** The rounds the deal fills before the final: all of them, less the final when the underdog chooses it. */
export function roundsBeforeFinal(format: RoomFormat, rounds: number): number {
  return hasExtra(format, "underdog") ? rounds - 1 : rounds;
}

/** How many games the veto shows for these picks: 8, or every game the picks hold when that is fewer. */
export function vetoShown(cap: number): number {
  return Math.min(VETO_SHOWN, cap);
}

/** How many games the veto drops: the shown games less the rounds they fill. */
export function vetoDrops(format: RoomFormat, rounds: number, eligible: number): number {
  return vetoShown(eligible) - roundsBeforeFinal(format, rounds);
}

export type FormatCheck = { ok: true } | { ok: false; message: string };

/**
 * Whether a format fits a room of these rounds over picks holding `eligible` different games. The sheet uses the
 * same answers to grey a switch out and say why; the server refuses anything else.
 */
export function checkFormat(format: RoomFormat, rounds: number, eligible: number): FormatCheck {
  const extras = new Set(format.extras);
  if (format.mode === "knockout" && extras.has("underdog"))
    return { ok: false, message: "Knockout rooms have no underdog’s pick: last place is already out." };
  if (extras.has("veto")) {
    if (rounds < VETO_MIN_ROUNDS || rounds > VETO_MAX_ROUNDS)
      return { ok: false, message: `The veto is for rooms of ${VETO_MIN_ROUNDS} to ${VETO_MAX_ROUNDS} rounds.` };
    if (vetoDrops(format, rounds, eligible) < 1)
      return { ok: false, message: "Not enough games in your picks for a veto. Add a category." };
  }
  if (extras.has("underdog")) {
    // The three options are games the earlier rounds didn't use.
    const before = extras.has("veto") ? vetoShown(eligible) : rounds - 1;
    if (eligible < before + UNDERDOG_OPTIONS)
      return { ok: false, message: "Not enough games in your picks for the underdog’s pick. Add a category." };
  }
  if (extras.has("draft") && eligible < DRAFT_POOL)
    return { ok: false, message: `The draft needs ${DRAFT_POOL} games in your picks. Add a category.` };
  return { ok: true };
}

/**
 * The sheet's short reason an extra can't be switched on beside the other extras that fit (null when it can), as
 * checkFormat would refuse it: "Not in knockout rooms", "For 3 to 8 rounds", "Up to 7 rounds, 8 with the
 * underdog’s pick", "Needs more games: add a category".
 */
export function extraUnavailable(format: RoomFormat, extra: RoomExtra, rounds: number, eligible: number): string | null {
  const others = fittingExtras({ mode: format.mode, extras: format.extras.filter((e) => e !== extra) }, rounds, eligible);
  if (checkFormat({ mode: format.mode, extras: [...others, extra] }, rounds, eligible).ok) return null;
  if (extra === "underdog" && format.mode === "knockout") return "Not in knockout rooms";
  if (extra === "veto" && (rounds < VETO_MIN_ROUNDS || rounds > VETO_MAX_ROUNDS)) return `For ${VETO_MIN_ROUNDS} to ${VETO_MAX_ROUNDS} rounds`;
  if (extra === "veto" && eligible >= VETO_SHOWN && rounds === VETO_MAX_ROUNDS && !others.includes("underdog"))
    return "Up to 7 rounds, 8 with the underdog’s pick";
  return "Needs more games: add a category";
}

/** The extras that fit together, in order: each one kept only while it still fits with those before it. */
export function fittingExtras(format: RoomFormat, rounds: number, eligible: number): RoomExtra[] {
  // All of them, when they fit together (the veto at 8 rounds fits only beside the underdog's pick).
  const all = orderExtras(format.extras);
  if (checkFormat({ mode: format.mode, extras: all }, rounds, eligible).ok) return all;
  const out: RoomExtra[] = [];
  for (const e of orderExtras(format.extras))
    if (checkFormat({ mode: format.mode, extras: [...out, e] }, rounds, eligible).ok) out.push(e);
  return out;
}

/** Server-side reading of a phone's format (absent: Classic). A message for anything it refuses. */
export function validateFormat(
  input: unknown,
): { ok: true; format: RoomFormat } | { ok: false; message: string } {
  if (input === undefined || input === null) return { ok: true, format: CLASSIC };
  const value = input as { mode?: unknown; extras?: unknown };
  if (typeof value !== "object" || !isRoomMode(value.mode) || !Array.isArray(value.extras))
    return { ok: false, message: "Choose Classic or Knockout." };
  if (value.extras.length > EXTRAS.length || !value.extras.every(isRoomExtra) || new Set(value.extras).size !== value.extras.length)
    return { ok: false, message: "Some of those extras don’t exist." };
  return { ok: true, format: { mode: value.mode, extras: orderExtras(value.extras) } };
}

/**
 * What the room actually plays with this many players at the start (open questions 8 and 11): a room of two with the
 * draft on drafts and nothing else; knockout needs three or more players and is Classic below that.
 */
export function formatAtStart(format: RoomFormat, players: number): RoomFormat {
  if (players === 2 && hasExtra(format, "draft")) return { mode: "classic", extras: ["draft"] };
  const mode = format.mode === "knockout" && players < 3 ? "classic" : format.mode;
  return { mode, extras: format.extras.filter((e) => e !== "draft") };
}

const MODE_LABEL: Record<RoomMode, string> = { classic: "Classic", knockout: "Knockout" };
const EXTRA_LABEL: Record<RoomExtra, string> = {
  veto: "Veto",
  underdog: "Underdog’s pick",
  mystery: "Mystery round",
  draft: "1v1 draft",
};
const EXTRA_DETAIL: Record<RoomExtra, string> = {
  veto: "8 games shown, everyone vetoes one",
  underdog: "Last place chooses the final round",
  mystery: "One round’s game kept secret till it starts",
  draft: "Rooms of two ban and pick their games",
};
export const modeLabel = (m: RoomMode) => MODE_LABEL[m];
export const extraLabel = (e: RoomExtra) => EXTRA_LABEL[e];
export const extraDetail = (e: RoomExtra) => EXTRA_DETAIL[e];

/** The lobby's line: null for Classic with no extras, else "Knockout, veto, mystery round". */
export function formatFact(format: RoomFormat | undefined): string | null {
  if (!format || isClassic(format)) return null;
  const parts = [
    ...(format.mode === "knockout" ? [MODE_LABEL.knockout] : []),
    ...orderExtras(format.extras).map((e) => EXTRA_LABEL[e]),
  ];
  return parts.map((p, i) => (i === 0 ? p : p.charAt(0).toLowerCase() + p.slice(1))).join(", ");
}
