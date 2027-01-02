/**
 * The live games the room's TV can show as they are played, by `<id>@<rev>` (docs/live/server-plan.md section 21). A game not here,
 * or a line that doesn't open, leaves the TV on its usual screen for the round.
 */
import type { Watched } from "../field/watch";

export interface TvGameRead {
  points: readonly [number, number];
  clock: string;
  /** The last of it: the clock turns red. */
  last: boolean;
  /** One line on how it stands. */
  line: string;
  /** The seat whose point was just won. */
  won: 0 | 1 | null;
}
export interface TvGameView {
  read(seen: Watched<{ tick: number }>, now: number): TvGameRead;
  /** In the canvas's own pixels. */
  draw(ctx: CanvasRenderingContext2D, seen: Watched<{ tick: number }>, now: number, size: { width: number; height: number }): void;
}
/** `names` and `inks`: the two players, by their seats in the match. */
export const TV_GAMES: Readonly<Record<string, () => Promise<{ tvView(names: readonly [string, string], inks: readonly [string, string]): TvGameView }>>> = {
  "rallylive@1": () => import("../games/rally/tvView"),
};
