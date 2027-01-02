/**
 * The live games the room's TV can show as they are played, by `<id>@<rev>` (docs/live/server-plan.md section 21). A game not here,
 * or a line that doesn't open, leaves the TV on its usual screen for the round.
 */
import type { ReactNode } from "react";
import type { PartySpec } from "../games/party/spec";
import type { LiveFieldExtra } from "../field/round";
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
  "puckrushlive@1": () => import("../games/puckrush/tvView"),
  "cueball@1": () => import("../games/cueball/tvView"),
  "curlchamp@2": () => import("../games/curlchamp/tvView"),
  "blockzonelive@2": () => import("../games/blockzone/tvView"),
  "stormlive@1": () => import("../games/storm/tvView"),
  "dividelive@1": () => import("../games/divide/tv"),
  "circuitlive@1": () => import("../games/circuit/tv"),
  "commonlive@1": () => import("../games/common/tv"),
  "triolive@1": () => import("../games/trio/tv"),
  "thieflive@1": () => import("../games/thief/tv"),
};
/** How a stored match is told at the round's results: from the winner's end (a draw's: the first seat's), and never "you". */
export interface TvResult {
  /** "5–3". */
  points: string;
  /** What the chart is, and the chart. */
  key: string;
  story: ReactNode;
  /** One line on how it was won. */
  why: string;
}
/** A game not here shows the round's usual scores on the TV. `names`: the winner's and the other's. */
export const TV_RESULTS: Readonly<Record<string, () => Promise<{ tvResult(seed: number, live: LiveFieldExtra, record: string, names: readonly [string, string]): TvResult }>>> = {
  "rallylive@1": () => import("../games/rally/tvResult"),
  "puckrushlive@1": () => import("../games/puckrush/tvResult"),
  "cueball@1": () => import("../games/cueball/tvResult"),
  "curlchamp@2": () => import("../games/curlchamp/tvResult"),
  "blockzonelive@2": () => import("../games/blockzone/tvResult"),
  "stormlive@1": () => import("../games/storm/tvResult"),
  "dividelive@1": () => import("../games/divide/tv"),
  "circuitlive@1": () => import("../games/circuit/tv"),
  "commonlive@1": () => import("../games/common/tv"),
  "triolive@1": () => import("../games/trio/tv"),
  "thieflive@1": () => import("../games/thief/tv"),
};
/** The games a whole room plays at one table, as the TV shows them while they are played (components/tv/versus/TvParty.tsx). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const TV_ROOMS: Readonly<Record<string, () => Promise<{ spec: PartySpec<any> }>>> = {
  "commonparty@1": () => import("../games/common/room.spec").then(({ commonRoomSpec: spec }) => ({ spec })),
  "trioparty@1": () => import("../games/trio/room.spec").then(({ trioRoomSpec: spec }) => ({ spec })),
};
