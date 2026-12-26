/**
 * The agreed gameplay changes of 22 Dec 2026 for the Speed games (docs/gameplay/games/<type>.md, docs/gameplay/README.md
 * "Puzzles · Speed"): each game's change is on the next number of its own stamp, and every older stamp deals, replays
 * and scores exactly as before. The trial values are named constants beside each game's rules.
 *
 * Checks written for the stamps before pin new deals to them with `pinSpeedPreAgreed(true)`. Pure, shared.
 */
import { dealPinned, setDealPin } from "./dealEra";
import { speedPreRedesignPinned } from "./speedRedesign";

/** Checks written for the Speed stamps before the agreed gameplay changes deal them; returns the previous setting. */
export function pinSpeedPreAgreed(on: boolean): boolean {
  return setDealPin("speedPreAgreed", on);
}

/** True while the stamps before the agreed changes are dealt (a check pinned them, or an older era). */
export function speedPreAgreedPinned(): boolean {
  return dealPinned("speedPreAgreed") || speedPreRedesignPinned();
}

/**
 * A score part rounded once, with its maximum kept for the run that earned all of it: 29.6 of 30 is 29, never 30, so a
 * 200 always means every full-credit condition was met (docs/gameplay/platform-rules.md "Reserve 200").
 */
export function fullOnlyWhenEarned(points: number, max: number): number {
  if (!(points > 0)) return 0;
  return points >= max - 1e-9 ? max : Math.min(max - 1, Math.round(points));
}
