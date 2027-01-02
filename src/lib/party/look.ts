/**
 * How a player is known in a party game, on the TV and on their own phone: their room colour, and a mark under their feet that
 * tells apart colours some eyes read alike. By the colour itself, so every screen says the same with nothing sent. Pure.
 */
import { PLAYER_COLOURS } from "@/lib/duel/playerLook";

export type PartyMark = "ring" | "diamond" | "triangle";
/** The first ten colours are told apart by every eye (playerLook.ts); the next share the field with them on other shapes. */
export const markOf = (colour: number): PartyMark => (colour < 10 ? "ring" : colour < 21 ? "diamond" : "triangle");
export const inkOf = (colour: number): string => (PLAYER_COLOURS[colour] ?? PLAYER_COLOURS[0]!).hex;
/** The room's own colour for a player, whatever it was given as. */
export const colourOf = (colour: number | null | undefined): number => (Number.isInteger(colour) && PLAYER_COLOURS[colour!] ? colour! : 0);
