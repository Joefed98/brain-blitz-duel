/**
 * The live games' own screens, by `<id>@<rev>`: loaded only when a round needs one. A game's match screen and its result
 * (with the replay) are added here, and to `LIVE_STAGES` (gate.ts), by one change; live-deal-check holds the lists together.
 */
import type { ComponentType } from "react";
import { LIVE_PUCK_RUSH_ENABLED } from "@/config/livePuckRushConfig";
import { LIVE_CUE_BALL_ENABLED } from "@/config/liveCueBallConfig";
import { LIVE_CURL_CHAMP_ENABLED } from "@/config/liveCurlChampConfig";
import { LIVE_RALLY_ENABLED } from "@/config/liveRallyConfig";
import { LIVE_STORM_ENABLED } from "@/config/liveStormConfig";
import { PARTY_RESULTS, PARTY_SCREENS } from "@/lib/party/screens";
import type { PuzzleData } from "@/lib/duel/types";
import { BLOCKZONE_LIVE_ENABLED } from "../games/blockzone/switch";
import type { MatchLineState } from "./line";
import type { LiveEnding, LivePerson } from "./people";
import type { LiveSeat } from "./seat.browser";

export interface LiveScreenProps {
  seat: LiveSeat;
  state: MatchLineState;
  /** Why there is no match here, when `state` is "refused". */
  why: string;
  puzzle: PuzzleData;
  mySlot: number;
  people: readonly LivePerson[];
  /** Where the header goes: the play screen's own place for one. */
  head: HTMLElement | null;
  /** The room's last round. */
  final: boolean;
  /** Opens the game's help. */
  onHelp?: (() => void) | undefined;
}
/** The round's result, in the reveal's place. */
export interface LiveResultProps {
  puzzle: PuzzleData;
  /** This player's stored result: `extra.live` and the record. Null when the round has none. */
  mine: { extra: unknown; answer: string } | null;
  /** How this phone's own line ended, when it knows. */
  ending: LiveEnding | null;
  people: readonly LivePerson[];
  mySlot: number;
  /** "Round 2 of 6". */
  label: string;
  /** Seconds until the room moves on, and to what. */
  secondsLeft: number;
  next: string;
  onReplay(): void;
}
/** The match again, over everything until it is closed. */
export interface LiveReplayProps {
  puzzle: PuzzleData;
  mine: { extra: unknown; answer: string };
  people: readonly LivePerson[];
  mySlot: number;
  onClose(): void;
}
/** The same games as `LIVE_STAGES` (gate.ts), by the same switches. */
export const LIVE_SCREENS: Readonly<Record<string, () => Promise<{ default: ComponentType<LiveScreenProps> }>>> = {
  ...(LIVE_RALLY_ENABLED ? { "rallylive@1": () => import("../games/rally/RallyLive") } : {}),
  ...(LIVE_PUCK_RUSH_ENABLED ? { "puckrushlive@1": () => import("../games/puckrush/PuckRushLive") } : {}),
  ...(LIVE_CUE_BALL_ENABLED ? { "cueball@1": () => import("../games/cueball/CueBallLive") } : {}),
  ...(LIVE_CURL_CHAMP_ENABLED ? { "curlchamp@2": () => import("../games/curlchamp/CurlChampLive") } : {}),
  ...(BLOCKZONE_LIVE_ENABLED ? { "blockzonelive@2": () => import("../games/blockzone/BlockzoneLive") } : {}),
  ...(LIVE_STORM_ENABLED ? { "stormlive@1": () => import("../games/storm/StormLive") } : {}),
  ...PARTY_SCREENS,
};
/** Each game's picture on the round's intro. */
export const LIVE_STILLS: Readonly<Record<string, () => Promise<{ default: ComponentType }>>> = {
  "rallylive@1": () => import("../games/rally/Still"),
  "puckrushlive@1": () => import("../games/puckrush/Still"),
  "cueball@1": () => import("../games/cueball/Still"),
  "curlchamp@2": () => import("../games/curlchamp/Still"),
  "blockzonelive@2": () => import("../games/blockzone/Still"),
  "stormlive@1": () => import("../games/storm/Still"),
};
export const LIVE_RESULTS: Readonly<Record<string, () => Promise<{ Result: ComponentType<LiveResultProps>; Replay: ComponentType<LiveReplayProps> }>>> = {
  "rallylive@1": () => import("../games/rally/after"),
  "puckrushlive@1": () => import("../games/puckrush/after"),
  "cueball@1": () => import("../games/cueball/after"),
  "curlchamp@2": () => import("../games/curlchamp/after"),
  "blockzonelive@2": () => import("../games/blockzone/after"),
  "stormlive@1": () => import("../games/storm/after"),
  ...PARTY_RESULTS,
};
