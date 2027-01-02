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
import { LIVE_RACES_ON } from "@/config/liveRacesConfig";
import type { PuzzleData, PuzzleType } from "@/lib/duel/types";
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
  /** This player's stored result: `extra.live`, and the record of a match for two (a room's is `record`). Null when the round has none. */
  mine: { extra: unknown; answer: string } | null;
  /** A room's match: everybody's, whole. Undefined while it is on its way, null when there is none to be had. */
  record?: string | null | undefined;
  /** How this phone's own line ended, when it knows. */
  ending: LiveEnding | null;
  people: readonly LivePerson[];
  /** Everybody's stored score for the round, by slot. */
  scores?: Readonly<Record<number, number>>;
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
  mine: { extra: unknown; answer: string } | null;
  record?: string | null | undefined;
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
  ...Object.fromEntries(LIVE_RACES_ON.map((key) => [key, () => import("../games/race/Race")])),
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
/** Every race of the whole room, and the solo game it is: their screens are one (games/race), and so is their TV (components/tv/race). */
export const RACE_TYPES: Readonly<Record<string, PuzzleType>> = {
  "hoverlive@1": "hover",
  "downhilllive@1": "downhill",
  "vertigolive@1": "vertigo",
  "swervelive@2": "swerve",
  "slipstreamlive@1": "slipstream",
  "apexlive@1": "racing",
  "moonlive@1": "ricochet",
  "orbitlive@1": "orbit",
};
const everyRace = <T,>(of: (type: PuzzleType) => T): Record<string, T> => Object.fromEntries(Object.entries(RACE_TYPES).map(([key, type]) => [key, of(type)]));
/** A race's picture on the round's intro: the solo game's own. */
export const RACE_STILLS: typeof LIVE_STILLS = everyRace((type) => async () => (await import("../games/race/stills")).raceStill(type));
export const LIVE_RESULTS: Readonly<Record<string, () => Promise<{ Result: ComponentType<LiveResultProps>; Replay: ComponentType<LiveReplayProps> }>>> = {
  "rallylive@1": () => import("../games/rally/after"),
  "puckrushlive@1": () => import("../games/puckrush/after"),
  "cueball@1": () => import("../games/cueball/after"),
  "curlchamp@2": () => import("../games/curlchamp/after"),
  "blockzonelive@2": () => import("../games/blockzone/after"),
  "stormlive@1": () => import("../games/storm/after"),
  ...everyRace(() => () => import("../games/race/after")),
};
