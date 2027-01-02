/** Who is in a race, by seat, in their own colours (the room's wheel, playerLook.ts). */
import { PLAYER_COLOURS } from "@/lib/duel/playerLook";
import type { LivePerson } from "../../match/people";
import type { RaceRacer } from "./hud";

export interface RacePerson extends RaceRacer {
  who: LivePerson;
}
/** A lane whose player isn't known yet. */
export const NO_INK = PLAYER_COLOURS[0]!.hex;
export const inkOf = (colour: number | undefined, slot: number): string => (PLAYER_COLOURS[colour ?? (slot - 1) % PLAYER_COLOURS.length] ?? PLAYER_COLOURS[0]!).hex;
/** A player's seat is their room slot less one (crowd/settle.server.ts). */
export const racersOf = (people: readonly LivePerson[]): RacePerson[] =>
  people.map((who) => ({ seat: who.slot - 1, name: who.name, ink: inkOf(who.colour ?? who.player.guestColour, who.slot), who })).sort((a, b) => a.seat - b.seat);
