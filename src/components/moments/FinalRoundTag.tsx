import "./roundStrip.css";

/**
 * The in-round header's "FINAL ROUND" (lane B, PR 4, 30 Nov 2026; display only): gold, in the place of "Round 6 of 6" in
 * the game frame's context line for the whole final round (passed as GameLayout's `label`). Eleven characters, no wider than
 * the longest "Round 12 of 12" it replaces. The header's fine gold line under it is `html[data-final-round]` (roundStrip.css).
 */
export function FinalRoundTag({ short = false }: { short?: boolean }) {
  // The live header's short form (Hybrid A, Dec 2026): "FINAL" in 50 px of the round line, read as "Final round".
  if (short) {
    return (
      <span className="final-round-tag" data-final-round-tag="" data-final-short="" aria-label="Final round">
        FINAL
      </span>
    );
  }
  return (
    <span className="final-round-tag" data-final-round-tag="">
      FINAL ROUND
    </span>
  );
}
