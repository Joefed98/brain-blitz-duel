/**
 * The live games' own screens, by `<id>@<rev>`: loaded only when a round needs one. A game's match screen and its result
 * (with the replay) are added here, and to `LIVE_STAGES` (gate.ts), by one change; live-deal-check holds the lists together.
 */
import type { ComponentType } from "react";
import { LIVE_RACES_ON } from "@/config/liveRacesConfig";
import { LIVE_RALLY_ENABLED } from "@/config/liveRallyConfig";
import type { PuzzleData } from "@/lib/duel/types";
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
  ...Object.fromEntries(LIVE_RACES_ON.map((key) => [key, () => import("../games/race/Race")])),
};
/** Each game's picture on the round's intro. */
export const LIVE_STILLS: Readonly<Record<string, () => Promise<{ default: ComponentType }>>> = {
  "rallylive@1": () => import("../games/rally/Still"),
};
/** The same for a race of the whole room. Its picture on the TV is components/tv/race, which draws any of them (TV_GAMES is the matches for two). */
export const RACE_STILLS: typeof LIVE_STILLS = {
  "hoverlive@1": async () => (await import("../games/race/stills")).raceStill("hover"),
  "downhilllive@1": async () => (await import("../games/race/stills")).raceStill("downhill"),
  "vertigolive@1": async () => (await import("../games/race/stills")).raceStill("vertigo"),
  "swervelive@1": async () => (await import("../games/race/stills")).raceStill("swerve"),
  "slipstreamlive@1": async () => (await import("../games/race/stills")).raceStill("slipstream"),
  "apexlive@1": async () => (await import("../games/race/stills")).raceStill("racing"),
  "moonlive@1": async () => (await import("../games/race/stills")).raceStill("ricochet"),
  "orbitlive@1": async () => (await import("../games/race/stills")).raceStill("orbit"),
};
export const LIVE_RESULTS: Readonly<Record<string, () => Promise<{ Result: ComponentType<LiveResultProps>; Replay: ComponentType<LiveReplayProps> }>>> = {
  "rallylive@1": () => import("../games/rally/after"),
  "hoverlive@1": () => import("../games/race/after"),
  "downhilllive@1": () => import("../games/race/after"),
  "vertigolive@1": () => import("../games/race/after"),
  "swervelive@1": () => import("../games/race/after"),
  "slipstreamlive@1": () => import("../games/race/after"),
  "apexlive@1": () => import("../games/race/after"),
  "moonlive@1": () => import("../games/race/after"),
  "orbitlive@1": () => import("../games/race/after"),
};
