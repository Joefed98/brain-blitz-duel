import "./roundStrip.css";

/**
 * The in-round header's "FINAL ROUND" (lane B, PR 4, 30 Nov 2026; display only): gold, in the place of "Round 6 of 6" in
 * the game frame's context line for the whole final round (passed as GameLayout's `label`). Eleven characters, no wider than
 * the longest "Round 12 of 12" it replaces. The header's fine gold line under it is `html[data-final-round]` (roundStrip.css).
 */
export function FinalRoundTag() {
  return (
    <span className="final-round-tag" data-final-round-tag="">
      FINAL ROUND
    </span>
  );
}
