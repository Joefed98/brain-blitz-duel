/**
 * Who this player's own Captain is on the live stage (display only). In a room it is the seat's stored character, the same
 * value every phone in it reads (duel_players.character_id); anywhere else what they have equipped. Captain Joulz until the
 * answer is here, and in every game that doesn't draw the cast.
 */
import { useEffect, useMemo, useRef } from "react";

import { characterEquipped } from "@/lib/skins/equipped";
import { CAST_3D, CAST_GAMES, characterIn, characterOf, type CharacterId } from "@/lib/arcade/cast/cast";
import { loadModelColours } from "@/lib/arcade/cast/castModel";
import { loadSuits } from "@/lib/arcade/cast/castSuit.renderer";

/** The room's word on this player's character while its game plays; undefined outside one. */
let seat: { who: CharacterId | null } | undefined;

/** Asks for the art a game needs to draw a character. */
export function loadCharacter(game: string, who: CharacterId | null): void {
  const mine = characterIn(game, who);
  if (!mine) return;
  loadSuits(game, mine);
  if (CAST_3D.includes(game)) void loadModelColours(mine);
}

/** A room's round on screen: the seats' characters, this player's first (it is what their own stage draws). */
export function useSeatCharacters(game: string | null, mine: string | null, others: readonly (string | null)[]): void {
  const all = others.join();
  useEffect(() => {
    if (!game) return;
    seat = { who: characterOf(mine) };
    for (const item of new Set([mine, ...all.split(",")])) loadCharacter(game, characterOf(item));
    return () => {
      seat = undefined;
    };
  }, [game, mine, all]);
}

/** The live stage's: read by each frame, so an answer arriving never rebuilds the game. */
export function useCharacterRef(game: string): { readonly current: CharacterId | null } {
  const own = useRef<CharacterId | null>(null);
  useEffect(() => {
    let live = true;
    own.current = null;
    if (!(game in CAST_GAMES)) return;
    void characterEquipped().then((item) => {
      if (!live) return;
      own.current = characterOf(item);
      if (!seat) loadCharacter(game, own.current);
    });
    return () => {
      live = false;
    };
  }, [game]);
  // The room is asked on every frame: its effect runs after this stage's.
  return useMemo(() => ({ get current() { return characterIn(game, seat ? seat.who : own.current); } }), [game]); // prettier-ignore
}
