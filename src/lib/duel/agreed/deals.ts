/**
 * The agreed gameplay build, second half of Logic (22 Dec 2026; the decisions are docs/gameplay/games/<id>.md): nine
 * games, each on the next number of its own stamp, each with its own check pin (dealEra.ts) for the deal before it.
 * A deal is on the new rules only when nothing older of that game is pinned, so a check written for any earlier stamp
 * still gets the deal it was written for. Pure; shared by phone and server.
 */
import { dealPinned, pinnedPuzzleScoreRev, type DealPin } from "../dealEra";

export const AGREED_PINS = {
  queens: "queensPreAgreed",
  roundtrip: "roundtripPreAgreed",
  codebreaker: "codebreakerPreAgreed",
  tower: "towerPreAgreed",
  fillomino: "fillominoPreAgreed",
  fences: "fencesPreAgreed",
  tubes: "tubesPreAgreed",
  flood: "floodPreAgreed",
  balltrack: "balltrackPreAgreed",
} as const satisfies Record<string, DealPin>;

export type AgreedType = keyof typeof AGREED_PINS;

/** Every older era that changes one of these games' deals or their scoring. */
const OLDER_ERAS: readonly DealPin[] = [
  "preStandard",
  "preTopup",
  "depth4Off",
  "d5LegacyDeal",
  "preParMoves",
  "preParStrict",
  "prePartialCredit",
  "prePuzzleNotes",
  "prePhoneNotes",
  "preGameReviewNov15",
  "preNotesFree",
  "preLogicOverhaul1",
  "preLogic2",
  "preTowerScatter",
  "preRegionsGiven",
];

/** Eras that change one game's boards only. */
const OLDER_OF: Partial<Record<AgreedType, readonly DealPin[]>> = { flood: ["floodPreWide", "preLogicDeadline"] };

export const isAgreedType = (type: string): type is AgreedType => Object.hasOwn(AGREED_PINS, type);

/** True when this game deals its agreed rules now (nothing older pinned). */
export function dealsAgreed(type: AgreedType): boolean {
  return !dealPinned(AGREED_PINS[type]) && pinnedPuzzleScoreRev() === null && ![...OLDER_ERAS, ...(OLDER_OF[type] ?? [])].some((p) => dealPinned(p));
}
