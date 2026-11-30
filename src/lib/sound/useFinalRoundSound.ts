/**
 * Mounts the final round's sound (Lane D, 30 Nov 2026; src/lib/sound/finalRound.ts): the room route and the Daily's run
 * call it once with "is this the final round". While true, round music plays `music_final_round` in place of the game's own
 * bed and the crowd's big layer stays up for the whole round. It sets a flag the sound engine reads when a round's music
 * starts, so a round already under way keeps the bed it began with. Switches itself off when the screen unmounts.
 */
import { useEffect, useLayoutEffect } from "react";

import { setFinalRoundBed } from "../sound";
import { setCrowdFinal } from "./crowd";

// A layout effect, so the flag is set before the round's intro screens (whose passive effects ask for the bed) run.
const useEarlyEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function useFinalRoundSound(isFinalRound: boolean): void {
  useEarlyEffect(() => {
    setFinalRoundBed(isFinalRound);
    setCrowdFinal(isFinalRound);
  }, [isFinalRound]);
  useEffect(
    () => () => {
      setFinalRoundBed(false);
      setCrowdFinal(false);
    },
    [],
  );
}
