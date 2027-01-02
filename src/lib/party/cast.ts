/**
 * Who plays the party games. For now every player is Captain Joulz in their own colour (Joe, 2 Jan 2027: no cast is approved yet).
 * **A cast is swapped in here and in three/party/cast.ts alone**: a game, its rules, its scene and the phone never say who a
 * player is, only how they stand (`PartyPoseName`).
 */
export type PartyPoseName =
  | "stand" | "ready" | "run" | "brace" | "flail" | "fall" | "land" | "jump" | "duck" | "windup" | "shove" | "hit" | "ride" | "hang" | "aim" | "carry" | "cheer" | "proud" | "sad" | "still";

export interface PartyCast {
  /** Their head and shoulders on the phone, for a room colour. */
  portrait(colour: number): string;
}
export const PARTY_CAST: PartyCast = { portrait: (colour) => `/party/captain/${colour}.webp` };
