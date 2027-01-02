/** The party games' screens for the live lists (live/match/screens.ts): every game shares them, so a game adds only its pad here. */
import type { ComponentType } from "react";
import type { LiveReplayProps, LiveResultProps, LiveScreenProps } from "@/lib/live/match/screens";
import { PARTY_TYPES, partyGamesOn, partyKey, type PartyType } from "./catalogue";
import type { PadOf } from "./pad";

/** Each game's words and buttons on the phone. */
export const PARTY_PADS: Readonly<Record<PartyType, () => Promise<{ pad: PadOf }>>> = {
  offbalance: () => import("./pads/offBalance") as unknown as Promise<{ pad: PadOf }>,
  ringout: () => import("./pads/ringOut") as unknown as Promise<{ pad: PadOf }>,
  joinstorm: () => import("./pads/storm") as unknown as Promise<{ pad: PadOf }>,
  jumpstart: () => import("./pads/jumpStart") as unknown as Promise<{ pad: PadOf }>,
  lastfloor: () => import("./pads/lastFloor") as unknown as Promise<{ pad: PadOf }>,
  hotpotato: () => import("./pads/hotPotato") as unknown as Promise<{ pad: PadOf }>,
  brink: () => import("./pads/brink") as unknown as Promise<{ pad: PadOf }>,
  goldgrab: () => import("./pads/goldGrab") as unknown as Promise<{ pad: PadOf }>,
  deadstill: () => import("./pads/deadStill") as unknown as Promise<{ pad: PadOf }>,
  deflect: () => import("./pads/deflect") as unknown as Promise<{ pad: PadOf }>,
  blastmaze: () => import("./pads/blastMaze") as unknown as Promise<{ pad: PadOf }>,
  spitfire: () => import("./pads/spitfire") as unknown as Promise<{ pad: PadOf }>,
  goingup: () => import("./pads/goingUp") as unknown as Promise<{ pad: PadOf }>,
  bluff: () => import("./pads/bluff") as unknown as Promise<{ pad: PadOf }>,
  decoys: () => import("./pads/decoys") as unknown as Promise<{ pad: PadOf }>,
};
export const PARTY_SCREENS: Readonly<Record<string, () => Promise<{ default: ComponentType<LiveScreenProps> }>>> = Object.fromEntries(partyGamesOn().map((type) => [partyKey(type), () => import("@/components/party/PartyPad")]));
export const PARTY_RESULTS: Readonly<Record<string, () => Promise<{ Result: ComponentType<LiveResultProps>; Replay: ComponentType<LiveReplayProps> }>>> = Object.fromEntries(PARTY_TYPES.map((type) => [partyKey(type), () => import("@/components/party/PartyAfter")]));
/** The party game played as `<id>@<rev>`. */
export const partyTypeOfKey = (key: string): PartyType | null => PARTY_TYPES.find((type) => partyKey(type) === key) ?? null;
