/**
 * The Number games' agreed gameplay (docs/gameplay/README.md, "Puzzles · Number", 22 Dec 2026): what the six games
 * share. Each game's own rules and Trial numbers live in its own file (ballparkLines.ts, checkoutWedges.ts,
 * kakuroSupply.ts, balanceShared.ts, pyramidPairs.ts, exactParRounds.ts). Shared by phone and server, pure.
 *
 * A live deal (nothing pinned, dealEra.ts) is dealt on each game's new stamp by numberGameplay.server.ts; with any era
 * pinned the deal is the one from before, so checks written for an older stamp keep dealing it. `preNumberDec22` pins
 * exactly the deal before this change.
 */
import { activeDealPins, dealPinned, setDealPin } from "./dealEra";
import { STANDARD_FINISH, STANDARD_MAX } from "./standard/shape";

/** The changes after this one (puzzlesA.ts, puzzlesB.ts): the deal before each is this one's. */
const LATER: readonly string[] = ["prePuzzlesA", "prePuzzlesB", "preLevelPace", "preLevelPace2"];

/** Checks written for the deals before 22 Dec 2026 pin them (returns the previous setting). */
export function pinPreNumberDec22(on: boolean): boolean {
  return setDealPin("preNumberDec22", on);
}

/** True while new rounds are dealt on the agreed gameplay (the help and intro texts follow it). */
export function numberDec22Dealt(): boolean {
  return !dealPinned("preNumberDec22") && activeDealPins().every((pin) => LATER.includes(pin));
}

/** Any era pinned other than this change's own: the level switches from November read this. */
export function olderEraPinned(): boolean {
  return activeDealPins().some((pin) => pin !== "preNumberDec22" && !LATER.includes(pin));
}

/**
 * A finish's parts, rounded once (platform rules: keep precision until the final score). The total is rounded, held at
 * 199 unless every full-credit condition is met (`full`), and shared out so the whole-number parts add up to it.
 */
export function roundFinishOnce(f: { base?: number; speed: number; bonus: number }, full: boolean): { base: number; speed: number; bonus: number } {
  const parts = [f.base ?? STANDARD_FINISH, f.speed, f.bonus].map((v) => (Number.isFinite(v) ? Math.max(0, v) : 0));
  const exact = parts.reduce((a, b) => a + b, 0);
  const total = full ? STANDARD_MAX : Math.min(STANDARD_MAX - 1, Math.round(exact + 1e-9));
  const whole = parts.map((v) => Math.floor(v + 1e-9));
  let left = total - whole.reduce((a, b) => a + b, 0);
  // Largest remainder first (the base, then speed, then the bonus on a tie); a held 199 takes its point off the last.
  const order = [0, 1, 2].sort((a, b) => parts[b]! - whole[b]! - (parts[a]! - whole[a]!) || a - b);
  for (let k = 0; left > 0; k = (k + 1) % 3, left--) whole[order[k]!]!++;
  for (let k = 2; left < 0; k--) {
    const take = Math.min(whole[k]!, -left);
    whole[k]! -= take;
    left += take;
  }
  return { base: whole[0]!, speed: whole[1]!, bonus: whole[2]! };
}
