import { isFinalRound } from "./lastRoundSignal";
import "./roundStrip.css";

/**
 * The round title's pip strip (lane B, PR 4, 30 Nov 2026; display only): one pip a round under the category line, the
 * rounds played filled, this round ringed in gold, the rest outlined, and the last round's pip bigger (the one to play
 * for), gold on the final round. Static (nothing moves, so nothing can end hidden) and decorative: the title above it
 * already says the round ("ROUND 3" / "FINAL ROUND"), so it is hidden from a screen reader.
 */
export function RoundStrip({ round, totalRounds }: { round: number; totalRounds: number }) {
  if (totalRounds < 2) return null;
  return (
    <span className="round-strip" data-round-strip="" data-final={isFinalRound(round, totalRounds) ? "" : undefined} aria-hidden="true">
      {Array.from({ length: totalRounds }, (_, i) => {
        const n = i + 1;
        const state = n < round ? "done" : n === round ? "now" : "next";
        return <span key={n} className="round-strip-pip" data-state={state} data-last={n === totalRounds ? "" : undefined} />;
      })}
    </span>
  );
}
