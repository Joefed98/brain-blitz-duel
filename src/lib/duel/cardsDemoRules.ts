import { dealPinned, type DealPin } from "./dealEra";

/**
 * Base stamps of the archived Normal recordings. Keep reading those demos on
 * their own rules. New recordings can also use the explicit revisions below.
 */
export const CARDS_DEMO_STAMPS: Readonly<Record<string, { field: string; rev: number }>> = {
  freecell: { field: "freecellRev", rev: 6 },
  mahjong: { field: "mahjongRev", rev: 2 },
  tripeaks: { field: "tripeaksRev", rev: 4 },
  fivehands: { field: "fiveHandsRev", rev: 4 },
  pyramid: { field: "pyramidRev", rev: 4 },
};

/**
 * Stage 12 O4 (4 Dec 2026): Mahjong mahjongRev 4, Summit tripeaksRev 5 and Thirteen pyramidRev 5 are the stamps above
 * (mahjongRev 2, tripeaksRev 4, pyramidRev 4) with one seeded Overcharge window, the same play: a demo recorded on either
 * plays.
 */
export const CARDS_DEMO_OVERCHARGE: Readonly<Record<string, number>> = { mahjong: 4, tripeaks: 5, pyramid: 5 };

// Current Normal table deals. A recording carries its own seed, scoring and layout.
export const CARDS_DEMO_TABLE: Readonly<Partial<Record<string, number>>> = {
  freecell: 9,
  mahjong: 8,
  tripeaks: 9,
  fivehands: 6,
};

/**
 * The stamps of the recordings made before the difficulty pass (2 Jan 2027). That pass moved clocks, deals and weights and left
 * the play alone, so these recordings still play and still teach.
 */
export const CARDS_DEMO_PRE_DIFFICULTY: Readonly<Partial<Record<string, number>>> = { freecell: 8, mahjong: 7, tripeaks: 8, fivehands: 5 };

/** A recording on a stamp before today's still plays, on its own rules (Free Cell: only the points moved). */
const CARDS_DEMO_BEFORE: Readonly<Partial<Record<string, readonly number[]>>> = { freecell: [7], tripeaks: [7], mahjong: [5, 6] };
/** The stamp the intro taught under the arcadePreB pin (mahjongRev 6, before the two bridges of 26 Dec 2026). */
const CARDS_DEMO_PRE_B: Readonly<Partial<Record<string, number>>> = { mahjong: 6 };

/**
 * Games whose rules have changed since their archived recording (22 Dec 2026, docs/gameplay/): the recording still
 * plays on its own stamp (cardsDemoPlays), but it would teach another game, so the intro shows its still until one is
 * recorded on today's stamp (CARDS_DEMO_TABLE). Under the pin named, the rules before are the ones dealt.
 */
const CARDS_DEMO_CHANGED: Readonly<Partial<Record<string, DealPin>>> = { fivehands: "fivehandsPreDraft", tripeaks: "tripeaksPrePark", mahjong: "mahjongPreBridges" };

/** Whether the intro may show a saved demo for `type`: one the rule plays, on the game as it is now. */
export function cardsDemoTeaches(type: string, puzzle: unknown): boolean {
  if (!cardsDemoPlays(type, puzzle)) return false;
  const pin = CARDS_DEMO_CHANGED[type];
  if (!pin || dealPinned(pin)) return true;
  const today = (dealPinned("arcadePreB") ? CARDS_DEMO_PRE_B[type] : undefined) ?? CARDS_DEMO_TABLE[type];
  const rev = (puzzle as Record<string, unknown>)[CARDS_DEMO_STAMPS[type]!.field];
  return rev === today || (!dealPinned("arcadePreB") && rev === CARDS_DEMO_PRE_DIFFICULTY[type]);
}

/** Whether a saved demo's puzzle may play for `type` (always true for any other game). */
export function cardsDemoPlays(type: string, puzzle: unknown): boolean {
  const stamp = CARDS_DEMO_STAMPS[type];
  if (!stamp) return true;
  if (!puzzle || typeof puzzle !== "object") return false;
  const p = puzzle as Record<string, unknown>;
  const rev = p[stamp.field];
  return p["type"] === type && p["level"] === undefined && typeof rev === "number" &&
    (rev === stamp.rev || rev === CARDS_DEMO_OVERCHARGE[type] || rev === CARDS_DEMO_TABLE[type] || rev === CARDS_DEMO_PRE_DIFFICULTY[type] || Boolean(CARDS_DEMO_BEFORE[type]?.includes(rev)));
}
