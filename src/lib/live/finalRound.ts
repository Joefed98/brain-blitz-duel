/**
 * The dark final round (stage 3 PR 2; Joe, 30 Nov 2026): in a room's last round nothing live about rivals is sent or shown, in
 * every room: no rival dots on the race strip, no live scores, no ghosts and no room moments, until the winner reveal. The one
 * final-round rule is Lane B's signal (`isFinalRound`, src/components/moments/lastRoundSignal.ts); this module only says what
 * the live features do with it, so they never keep a second rule. The database refuses the live topics in the same round
 * (public.room_topic_allowed, PR 1), so a modified phone can't open them either. Pure.
 */
import { isFinalRound } from "@/components/moments/lastRoundSignal";

/** Whether the live features (the race strip's rivals, ghosts, moments) are dark for this round. */
export function liveDark(round: number, roundCount: number): boolean {
  return isFinalRound(round, roundCount);
}
