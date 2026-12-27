/**
 * The Joulz cast (Dec 2026): who a player can play as in the Captain's place (docs/cast/README.md). Art only: a character is
 * the Captain himself (his pose, size, place, outline and brightness, pixel for pixel) in another suit's colours, so nothing
 * here can reach a sim, an input log, a grade or a score, and no character is easier or harder to see than another.
 *
 * Whoever draws a frame says whose Captain it is with `withCharacter`; the shared Captain drawers (captain2d.renderer.ts, a
 * flat sheet, three/captain3d.ts) ask `characterNow()`. With nobody named (an intro, a tile, a reveal, any check) it is him.
 */
export interface Character {
  /** The catalogue item (docs/art/wave-6/catalogue.json). */
  item: string;
  name: string;
  /** What the armour is made of (the signed sheets' words). */
  finish: string;
  /** His light: the visor's and the bolt's, and the tint his suit is lit by. */
  light: readonly [number, number, number];
  /** The tint his suit is lit by in play, where it is not his light: pearl alone would read as grey (the signed sheets' own). */
  tone?: readonly [number, number, number];
  /** Light moves in his armour, colour alone: drifting inside it (Dark matter), or a slow gleam across it (Struck gold). */
  flows?: "drift" | "gleam";
}
export const CAST: Readonly<Record<CharacterId, Character>> = {
  switch: { item: "character.switch", name: "Switch", finish: "Ruby carbon", light: [255, 100, 87] },
  relay: { item: "character.relay", name: "Relay", finish: "Jade titanium", light: [83, 239, 187] },
  luna: { item: "character.luna", name: "Luna", finish: "Pearl ceramic", light: [224, 241, 255], tone: [0, 192, 271] },
  surge: { item: "character.surge", name: "Surge", finish: "Sapphire steel", light: [92, 168, 255] },
  bank: { item: "character.bank", name: "Bank", finish: "Struck gold", light: [255, 189, 48], flows: "gleam" },
  veil: { item: "character.veil", name: "Veil", finish: "Dark matter", light: [192, 138, 255], flows: "drift" },
};
/** In the Squad page's order: earned, then the Shop's and the pass's by how rare they are. */
export const CHARACTER_IDS = ["switch", "relay", "luna", "surge", "bank", "veil"] as const;
export type CharacterId = (typeof CHARACTER_IDS)[number];

/** The tint a character's suit is lit by in play. */
export const toneOf = (who: CharacterId): RGB => CAST[who].tone ?? CAST[who].light;

/** The character an equipped item names, or null (nothing equipped, or nothing this app knows): the Captain. */
export function characterOf(item: unknown): CharacterId | null {
  return CHARACTER_IDS.find((id) => CAST[id].item === item) ?? null;
}

/** The games that draw the chosen character, and the Captain's drawings each uses (asked for as the stage opens). */
export const CAST_GAMES: Readonly<Record<string, readonly string[]>> = {
  swing: ["swing", "dangle", "soar", "coil", "ready", "run", "crouch", "victor", "celebrate", "danglelow"],
  ricochet: ["wall", "climb", "run", "dangle", "coil", "hang", "hanglow", "celebrate", "crouch", "victor"],
  inkbridge: ["threeQuarter", "celebrate", "soar", "crouch"],
  nightshift: ["aboveWalk", "aboveSack1", "aboveSack2", "aboveSack3", "aboveSpent"],
  flip: [],
  downhill: [],
  slipstream: [],
  minigolf: [],
  sprint: [],
};
/** The ones with a 3D view of him, which wants his model's colours. */
export const CAST_3D: readonly string[] = ["flip", "downhill", "slipstream", "minigolf"];

let now: CharacterId | null = null;
/** Whose Captain is being drawn. */
export const characterNow = (): CharacterId | null => now;

/** Draws with `who` in the Captain's place, in a game that has the cast; everyone else's draws are untouched. */
export function withCharacter<T>(who: CharacterId | null | undefined, draw: () => T): T {
  const was = now;
  now = who ?? null;
  try {
    return draw();
  } finally {
    now = was;
  }
}
/** Who `game` draws for a player who chose `who`. */
export const characterIn = (game: string, who: CharacterId | null | undefined): CharacterId | null => (who && game in CAST_GAMES ? who : null);

export type RGB = readonly [number, number, number];
/** How bright a colour is on the 0…255 scale (Rec. 601, the measure the signed sheets were made to). */
export const lumaOf = (r: number, g: number, b: number): number => 0.299 * r + 0.587 * g + 0.114 * b;
/** How much of the suit's own colour, and of its light, a character's colour takes (the signed sheets' own mix, display.py). */
export const SUIT_MIX = { suit: 1.36, light: 0.24 } as const;

/**
 * The fair play rule, one pixel of it: the suit's colour at exactly the Captain's brightness. The colour is held back
 * just enough to stay on the screen's scale, so the brightness never gives way to it.
 */
export function suited(luma: number, suit: RGB, light: RGB, out: [number, number, number] = [0, 0, 0]): [number, number, number] {
  const r = suit[0] * SUIT_MIX.suit + light[0] * SUIT_MIX.light;
  const g = suit[1] * SUIT_MIX.suit + light[1] * SUIT_MIX.light;
  const b = suit[2] * SUIT_MIX.suit + light[2] * SUIT_MIX.light;
  const y = lumaOf(r, g, b);
  const lo = Math.min(r, g, b) - y;
  const hi = Math.max(r, g, b) - y;
  const k = Math.min(1, lo < 0 ? luma / -lo : 1, hi > 0 ? (255 - luma) / hi : 1);
  out[0] = luma + (r - y) * k;
  out[1] = luma + (g - y) * k;
  out[2] = luma + (b - y) * k;
  return out;
}
