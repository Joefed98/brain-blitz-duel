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
  /** The end of the match: who won it, said at the foot of the picture with their marks. */
  win?: readonly number[];
  places?: readonly number[];
}
export interface PartyTv<S extends PartyState = PartyState> {
  call(s: S, name: (seat: number) => string): PartyCall | null;
  /** The cue for each thing that happens (fx/manifest.ts), and how loud. */
  sounds: Readonly<Record<number, readonly [cue: string, volume: number]>>;
}
export const PARTY_TV: Readonly<Record<PartyType, () => Promise<{ tv: PartyTv }>>> = {
  offbalance: () => import("./tv/offBalance") as unknown as Promise<{ tv: PartyTv }>,
  ringout: () => import("./tv/ringOut") as unknown as Promise<{ tv: PartyTv }>,
  joinstorm: () => import("./tv/storm") as unknown as Promise<{ tv: PartyTv }>,
  jumpstart: () => import("./tv/jumpStart") as unknown as Promise<{ tv: PartyTv }>,
  lastfloor: () => import("./tv/lastFloor") as unknown as Promise<{ tv: PartyTv }>,
  hotpotato: () => import("./tv/hotPotato") as unknown as Promise<{ tv: PartyTv }>,
  brink: () => import("./tv/brink") as unknown as Promise<{ tv: PartyTv }>,
  goldgrab: () => import("./tv/goldGrab") as unknown as Promise<{ tv: PartyTv }>,
  deadstill: () => import("./tv/deadStill") as unknown as Promise<{ tv: PartyTv }>,
  deflect: () => import("./tv/deflect") as unknown as Promise<{ tv: PartyTv }>,
  blastmaze: () => import("./tv/blastMaze") as unknown as Promise<{ tv: PartyTv }>,
  spitfire: () => import("./tv/spitfire") as unknown as Promise<{ tv: PartyTv }>,
  goingup: () => import("./tv/goingUp") as unknown as Promise<{ tv: PartyTv }>,
  bluff: () => import("./tv/bluff") as unknown as Promise<{ tv: PartyTv }>,
  decoys: () => import("./tv/decoys") as unknown as Promise<{ tv: PartyTv }>,
};
/** The last line of every game: "Ada wins". */
export const winCall = (seats: readonly number[], name: (seat: number) => string): PartyCall => ({
  big: `${namesOf(seats, name)} ${seats.length === 1 ? "wins" : "win"}`,
  win: seats,
  ...(seats.length === 1 ? { seat: seats[0]! } : {}),
});
/** "Ada", "Ada and Ben", "Ada, Ben and Cy", "5 players". */
export const namesOf = (seats: readonly number[], name: (seat: number) => string): string =>
  seats.length > 3
    ? `${seats.length} players`
    : seats
        .map(name)
        .reduce(
          (a, b, i) => (i === 0 ? b : `${a}${i === seats.length - 1 ? " and " : ", "}${b}`),
          "",
        );

/** Only after the match has revealed its results. Ties keep the server's places. */
export function finishCall(places: readonly number[], name: (seat: number) => string): PartyCall {
  const first = places.flatMap((place, seat) => (place === 1 ? [seat] : []));
  return { ...winCall(first, name), places };
}
