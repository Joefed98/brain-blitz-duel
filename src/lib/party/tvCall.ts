/** What a party game says on the TV and how it sounds. The picture is its scene's (three/party/scenes/). Pure. */
import type { PartyState } from "@/lib/live/games/party/kit";
import type { PartyType } from "./catalogue";

/** The TV stays clean while they play: a word is said only when it is needed, and goes. */
export interface PartyCall {
  /** One short line, large. */
  big?: string;
  small?: string;
  /** Its colour is this seat's. */
  seat?: number;
}
export interface PartyTv<S extends PartyState = PartyState> {
  call(s: S, name: (seat: number) => string): PartyCall | null;
  /** The cue for each thing that happens (fx/manifest.ts), and how loud. */
  sounds: Readonly<Record<number, readonly [cue: string, volume: number]>>;
}
export const PARTY_TV: Readonly<Record<PartyType, () => Promise<{ tv: PartyTv }>>> = {
  offbalance: () => import("./tv/offBalance") as unknown as Promise<{ tv: PartyTv }>,
  ringout: () => import("./tv/ringOut") as unknown as Promise<{ tv: PartyTv }>,
};
/** "Ada", "Ada and Ben", "Ada, Ben and Cy", "5 players". */
export const namesOf = (seats: readonly number[], name: (seat: number) => string): string =>
  seats.length > 3 ? `${seats.length} players` : seats.map(name).reduce((a, b, i) => (i === 0 ? b : `${a}${i === seats.length - 1 ? " and " : ", "}${b}`), "");
