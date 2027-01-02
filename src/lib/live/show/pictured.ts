/**
 * Which games a room's TV may show being played, and when (docs/live/tv-show.md "Live pictures"; the notes' section 9). Joe's
 * rule: never a live puzzle, and an arcade picture only once it can help nobody.
 *
 *  - "clock": the same thing comes to everybody at the same tick, so a tick is nobody's news once everyone still playing has
 *    passed it.
 *  - "place": everybody runs the same course at their own speed. What a tick shows hangs on the spot they had reached by it
 *    (and on the tick, where something on the course moves), so both must have been passed by everyone still playing.
 *
 * A game not named here has no live picture: a board or a hand, where one player's view is another's answer, and every game
 * whose next wave comes to whoever clears the last one first. Pure, and nothing heavy: a phone loads it with its line.
 */
import type { PuzzleType } from "@/lib/duel/types";

export type PictureKind = "clock" | "place";

interface Pictured {
  kind: PictureKind;
  /** The first rules it holds for (the stored stamp). */
  rev: string;
  from: number;
  /** How far along the course a state has got: whole, never less than nothing, and the same measure for everybody. */
  place?: (s: Record<string, unknown>) => number | null;
}

const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : null);
/** Heights that go down from nought as the player climbs. */
const UP = 2 ** 30;
const climbed = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? num(UP - v) : null);

const PICTURED: Partial<Record<PuzzleType, Pictured>> = {
  beat: { kind: "clock", rev: "beatRev", from: 15 },
  storm: { kind: "clock", rev: "stormRev", from: 3 },
  bastion: { kind: "clock", rev: "bastionRev", from: 9 },
  chargebank: { kind: "clock", rev: "bankRev", from: 4 },
  hover: { kind: "place", rev: "hoverRev", from: 17, place: (s) => num(s["x"]) },
  flip: { kind: "place", rev: "flipRev", from: 19, place: (s) => num(s["z"]) },
  swing: { kind: "place", rev: "swingRev", from: 24, place: (s) => num(s["x"]) },
  ricochet: { kind: "place", rev: "ricoRev", from: 11, place: (s) => num(s["y"]) },
  orbit: { kind: "place", rev: "orbitRev", from: 21, place: (s) => climbed(s["y"]) },
  vertigo: { kind: "place", rev: "vertigoRev", from: 4, place: (s) => num(s["best"]) },
  downhill: { kind: "place", rev: "downhillRev", from: 5, place: (s) => num(s["py"]) },
  slipstream: { kind: "place", rev: "slipstreamRev", from: 3, place: (s) => num(s["pos"]) },
  racing: { kind: "place", rev: "racingRev", from: 6, place: (s) => num(s["s"]) },
};

const rulesOf = (puzzle: { type: string } | null | undefined): Pictured | null => {
  // A round played on the live server has its own view for the TV, and may hold what one player knows and the others must not.
  if (!puzzle || "liveField" in puzzle || "crowdField" in puzzle) return null;
  const rules = PICTURED[puzzle.type as PuzzleType];
  return rules && Number((puzzle as unknown as Record<string, unknown>)[rules.rev] ?? 0) >= rules.from ? rules : null;
};

/** How this round's pictures are held back, or null: it has none. */
export const pictureKind = (puzzle: { type: string } | null | undefined): PictureKind | null => rulesOf(puzzle)?.kind ?? null;

/** Where on the course this state is; null where there is no course, or it can't be read. */
export function placeIn(puzzle: { type: string }, state: unknown): number | null {
  const place = rulesOf(puzzle)?.place;
  return place && state && typeof state === "object" ? place(state as Record<string, unknown>) : null;
}

export const PICTURED_GAMES: readonly string[] = Object.keys(PICTURED);
