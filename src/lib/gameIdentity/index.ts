/**
 * The identity slot (stage 12, PR 1; docs/stage12-game-identity/README.md): one entry a game holding every part of its
 * identity, the one place each family PR (F1–F6) fills: its motif (docs/design/game-motifs/, drawn by GameMotif), its
 * family (the colour), its finish (a pointer to the payoff the game already has, or the gap its family PR fills), its
 * perfect moment's name (src/lib/words/moments.ts), its feel line, its two silent sound slots (`<game>.signature`,
 * `<game>.finish` in src/lib/fx/manifest.ts, `url: null` until Joe records them; docs/sound-cues/stage12-elevenlabs.md),
 * its Overcharge line (Joe's list) and Joe's note. game-identity-check proves an entry for every active game and none for
 * a retired one. Presentation and data only: nothing here touches a sim, deal, grade or score.
 */
import { ACTIVE_PUZZLE_TYPES } from "@/lib/duel/catalogue";
import type { PuzzleType } from "@/lib/duel/types";
import { motifFamily, type MotifFamily } from "@/lib/gameFrame/motif";
import { PERFECT_MOMENTS } from "@/lib/words/moments";
import type { MotifKey } from "@/design/game-motifs/motifs.data";

import { GAME_IDENTITY_DATA } from "./games.data";
import type { GameIdentityEntry } from "./types";

export type { GameIdentityEntry };
export type IdentityGame = keyof typeof GAME_IDENTITY_DATA;

export interface GameIdentity extends GameIdentityEntry {
  type: IdentityGame;
  motif: MotifKey;
  family: MotifFamily;
  /** The perfect moment's name (moments.ts). */
  moment: string;
  /** The two silent sound slots every game owns. */
  sounds: { signature: `${IdentityGame}.signature`; finish: `${IdentityGame}.finish` };
}

/** The two sound slot names a game owns (manifest.ts). */
export function identitySoundSlots(type: string): [string, string] {
  return [`${type}.signature`, `${type}.finish`];
}

export const IDENTITY_GAMES = Object.keys(GAME_IDENTITY_DATA) as IdentityGame[];

export const GAME_IDENTITY: Readonly<Record<IdentityGame, GameIdentity>> = Object.fromEntries(
  IDENTITY_GAMES.map((type) => {
    const entry: GameIdentityEntry = GAME_IDENTITY_DATA[type];
    const [signature, finish] = identitySoundSlots(type);
    return [
      type,
      {
        ...entry,
        type,
        motif: type as MotifKey,
        family: motifFamily(type) as MotifFamily,
        moment: PERFECT_MOMENTS[type as keyof typeof PERFECT_MOMENTS].name,
        sounds: { signature, finish },
      } as GameIdentity,
    ];
  }),
) as Record<IdentityGame, GameIdentity>;

/** A game's identity, or null for a game with none (a retired or removed game). */
export function gameIdentity(type: string | undefined): GameIdentity | null {
  return type && Object.prototype.hasOwnProperty.call(GAME_IDENTITY, type) ? GAME_IDENTITY[type as IdentityGame] : null;
}

/** The active games the slot is meant to cover (main's registry less RETIRED_TYPES). */
export function activeIdentityTypes(): PuzzleType[] {
  return [...ACTIVE_PUZZLE_TYPES];
}
