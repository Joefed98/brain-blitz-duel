/**
 * The final round's music (Lane D, 30 Nov 2026; docs/sound-cues/final-round.md). On a room's or the Daily's final round the
 * round's own bed is swapped for one faster, more intense bed, `music_final_round`, for the whole round (the 3-2-1 to the
 * buzzer, as any round bed), and the crowd's big layer stays up (crowd.ts `setCrowdFinal`). Both go through the music and
 * effects settings and mute as the beds they replace do: the bed is on the music channel, the crowd on the effects channel
 * and held off while the music is muted or at zero.
 *
 * The one input is a boolean, `isFinalRound`, handed to `useFinalRoundSound` (useFinalRoundSound.ts).
 */
import type { SoundId } from "../fx/manifest";

export const FINAL_ROUND_MUSIC = "music_final_round" as const satisfies SoundId;

/**
 * The bed a round plays. A round with no bed of its own stays silent (Tempo's tick-locked track), and a final bed with
 * no file leaves the game's own bed. Pure.
 */
export function finalRoundTrack(track: SoundId | null, isFinalRound: boolean, hasFinalFile: boolean): SoundId | null {
  return isFinalRound && hasFinalFile && track ? FINAL_ROUND_MUSIC : track;
}
