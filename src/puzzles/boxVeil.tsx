/**
 * The signed sports boxes stand over their finish with the light turned down a little (Top Bins, Apex, Downhill and
 * Slipstream, December 2026). Each draws this first, over the play area alone; the round-end host itself draws nothing.
 */
import "./boxVeil.css";

export function BoxVeil({ still }: { still: boolean }) {
  return <span className="sports-box-veil" data-still={still || undefined} aria-hidden="true" />;
}
