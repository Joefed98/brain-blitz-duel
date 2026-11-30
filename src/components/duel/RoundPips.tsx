import { useRichMoments } from "@/components/fx/useMomentEnter";
import { isFinalRound } from "@/components/moments/lastRoundSignal";
import { TOTAL_ROUNDS } from "@/lib/duel/types";

interface RoundPipsProps {
  currentRound: number;
  /** One entry per finished round: did I win it? */
  outcomes: ("win" | "loss" | "draw")[];
  /** The room's own round count (1–7); older rooms default to six. */
  totalRounds?: number;
}

/**
 * One pip a round: gold for rounds won, teal for lost, outlined for the current. The last round's pip is drawn bigger (a transform, 1.5×; lane B, PR 4:
 * the final round is the one to play for) and, once it is the current round, ringed in gold.
 */
export function RoundPips({ currentRound, outcomes, totalRounds = TOTAL_ROUNDS }: RoundPipsProps) {
  // The bigger last pip is part of the room moments (the switch off: the pips exactly as before).
  const rich = useRichMoments();
  return (
    <div className="flex items-center gap-1.5" aria-label="Round progress">
      {Array.from({ length: totalRounds }, (_, i) => {
        const round = i + 1;
        const outcome = outcomes[i];
        const cls =
          outcome === "win"
            ? "bg-me border-me"
            : outcome === "loss"
              ? "bg-opponent border-opponent"
              : outcome === "draw"
                ? "bg-muted-foreground border-muted-foreground"
                : round === currentRound
                  ? "border-primary"
                  : "border-border";
        const last = rich && round === totalRounds && isFinalRound(round, totalRounds) && totalRounds > 1;
        return (
          <span
            key={round}
            data-final-pip={last ? "" : undefined}
            className={`h-2 w-2 rounded-full border ${cls}`}
            // Bigger by a transform, so the header's widths never change (the panel's context text is tight at 1024 px).
            style={last ? { transform: "scale(1.5)" } : undefined}
          />
        );
      })}
    </div>
  );
}
