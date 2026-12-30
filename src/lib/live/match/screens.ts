/**
 * The live games' own screens, by `<id>@<rev>`: loaded only when a round needs one. **None yet.** A game's screen is added
 * here and to `LIVE_STAGES` (gate.ts) by the one change that also adds its replay and its TV view; live-deal-check holds the
 * two lists together.
 */
import type { ComponentType } from "react";
import type { PuzzleData } from "@/lib/duel/types";
import type { MatchLineState } from "./line";
import type { LiveSeat } from "./seat.browser";

export interface LiveScreenProps {
  seat: LiveSeat;
  state: MatchLineState;
  /** Why there is no match here, when `state` is "refused". */
  why: string;
  puzzle: PuzzleData;
  mySlot: number;
}
export const LIVE_SCREENS: Readonly<Record<string, () => Promise<{ default: ComponentType<LiveScreenProps> }>>> = {};
