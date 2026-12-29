/**
 * D3's Normal scoring stamps (the polish plan's difficulty session D3, 22 Nov 2026; plan section 8.2 and Joe's answers
 * of 22 Nov 2026): the Speed games' Normal scoring moved so a realistic elite under the human limits (about 0.25 s to
 * react, 0.15 s to move) can reach 200, each under its own new stamp, before the levels were tuned on it.
 *
 *   - Flash `tapRev 8` (TAP_REV_FLASH_FAST, depth/flash.ts FLASH_REV8_CURVE): 200 by 240 ms, 188 at 260, 150 at 320.
 *   - Bonk `whackRev 5` (WHACK_REV_QUICK, arcade/whack.ts): the combo's quick window full to 0.4 s, none from 0.6 s, and
 *     97 % of the targets count as hitting them all (Joe's option A, 22 Nov 2026).
 *   - Don't Break the Chain `chainDepthRev 4` (standard/attention.ts CHAIN_V4_FULL_BY_S): speed full by 33 s (was 30).
 *   - Tenfall `tenRev 7` (TEN_DROP_REACH_REV, arcade/tenDrop.ts): speed full by 70 s (was 60), gold in full at 3 gold
 *     tens of ten (was 2 a gold ten up to 20).
 *   - Pull! `clayRev 11` (CLAY_REV_FULL, arcade/clayShoot.ts): the quick credit counts in full from 85 % of a run's most.
 *
 * Every older stamp deals, grades and reads exactly as before (scripts/fixtures/d3-speed-legacy.json.gz, recorded on
 * the stamps before). Checks written for the stamps before pin new deals to them with `pinPreD3Speed(true)`. Shared by
 * phone and server, pure.
 */
import { dealPinned, setDealPin } from "./dealEra";
import { TAP_REV_FLASH_FAST, TAP_REV_PER_ITEM } from "./tapLog";
import { WHACK_REV_LAWN, WHACK_REV_NOTES, WHACK_REV_OC, WHACK_REV_QUICK } from "@/lib/arcade/whack";
import { CLAY_REV_BARREL, CLAY_REV_FULL, CLAY_REV_OC, CLAY_REV_WIDE } from "@/lib/arcade/clayShoot";
import { CHAIN_DEPTH_REV_D3 } from "./standard/attention";
import { TEN_DROP_LANE_REV, TEN_DROP_REACH_REV, TEN_DROP_RESET_REV } from "@/lib/arcade/tenDrop";
import { CHAIN_DEPTH_REV_RECOVER } from "./chain";
import { speedPreAgreedPinned } from "./speedGameplay";
import { speedPreRedesignPinned } from "./speedRedesign";

/** Checks written for the stamps before D3's Normal stamps deal them; returns the previous setting. */
export function pinPreD3Speed(on: boolean): boolean {
  return setDealPin("preD3Speed", on);
}

/** True while the stamps before D3 are dealt (a check pinned them). */
export function preD3SpeedPinned(): boolean {
  return dealPinned("preD3Speed");
}

/** Each Speed game's D3 stamp over the one dealt before it (any other stamp, or with the pin, unchanged). */
export function dealD3Speed<T extends { type: string }>(puzzle: T): T {
  if (dealPinned("preD3Speed")) return puzzle;
  if (puzzle.type === "reaction") {
    const p = puzzle as { tapRev?: number };
    return p.tapRev === TAP_REV_PER_ITEM ? { ...puzzle, tapRev: TAP_REV_FLASH_FAST } : puzzle;
  }
  if (puzzle.type === "whack") {
    const p = puzzle as { whackRev?: number };
    // whackRev 6 (Overcharge, stage 12 O4, 4 Dec 2026): whackRev 5's play with one seeded 8 s window of double hits, at every
    // level (whackPreOvercharge: whackRev 5 as before).
    // whackRev 7 (the Speed redesign, 14 Dec 2026): whackRev 6 on the gallery's portrait lawns (speedPreRedesign: 6).
    return p.whackRev === WHACK_REV_NOTES
      ? { ...puzzle, whackRev: dealPinned("whackPreOvercharge") ? WHACK_REV_QUICK : speedPreRedesignPinned() ? WHACK_REV_OC : WHACK_REV_LAWN }
      : puzzle;
  }
  if (puzzle.type === "chain") {
    const p = puzzle as { chainDepthRev?: number };
    if (p.chainDepthRev !== CHAIN_DEPTH_REV_D3 - 1) return puzzle;
    const chain = { ...puzzle, chainDepthRev: CHAIN_DEPTH_REV_D3 };
    // Keep the finish-bonus stamp independent of the live clock used to record taps.
    if (speedPreAgreedPinned()) return speedPreRedesignPinned() ? chain : { ...chain, chainClockRev: 1 };
    // chainDepthRev 5 (the agreed gameplay, 22 Dec 2026): breaks restart the board; Easy's forgiven tap goes with it.
    const { spare: _spare, ...level } = (chain as { chainLevel?: { spare?: number } }).chainLevel ?? {};
    return { ...chain, chainDepthRev: CHAIN_DEPTH_REV_RECOVER, chainClockRev: 1, ...("chainLevel" in chain ? { chainLevel: level } : {}) };
  }
  if (puzzle.type === "tendrop") {
    const p = puzzle as { tenRev?: number };
    // The Speed redesign (14 Dec 2026): tenRev 8, tenRev 7's play with taps naming their tile (the lanes drawn down to
    // the controls); with speedPreRedesign pinned, tenRev 7 as before.
    return p.tenRev === TEN_DROP_RESET_REV ? { ...puzzle, tenRev: speedPreRedesignPinned() ? TEN_DROP_REACH_REV : TEN_DROP_LANE_REV } : puzzle;
  }
  if (puzzle.type === "clayshoot") {
    const p = puzzle as { clayRev?: number };
    // clayRev 12 (Overcharge, stage 12 O4, 4 Dec 2026): clayRev 11's play with one seeded 8 s window of double clays, at every
    // level (clayPreOvercharge: clayRev 11 as before).
    // clayRev 13 (the Speed redesign, 14 Dec 2026): clayRev 12 with the double barrel's two shells and the reload
    // (speedPreRedesign: clayRev 12 as before).
    return p.clayRev === CLAY_REV_WIDE
      ? { ...puzzle, clayRev: dealPinned("clayPreOvercharge") ? CLAY_REV_FULL : speedPreRedesignPinned() ? CLAY_REV_OC : CLAY_REV_BARREL }
      : puzzle;
  }
  return puzzle;
}

/** Bonk's combo line in the help: whackRev 5's window, or (pinned) the older one's ("none slower than about N ms"). */
export function bonkComboText(olderZeroMs: number): string {
  return preD3SpeedPinned() ? `long unbroken runs of very quick hits (none slower than about ${olderZeroMs} ms)` : "long unbroken runs of quick hits (each within 0.4 s of its pop for all of it, none after 0.6 s)";
}

/** Bonk's hits line in the help: whackRev 5 counts nearly all the targets (97 %; Hard and Expert 98 %) as all of them. */
export function bonkHitsText(): string {
  return preD3SpeedPinned() ? "more for every target hit, 15 more for hitting them all; wrong taps come off this part" : "more for every target hit, 15 more for hitting nearly all of them; wrong taps come off this part";
}

/** Pull!'s quick-hit line in the help: clayRev 11 counts the part in full once most hits are quick. */
export function clayQuickHitsText(window: { full: string; none: string }): string {
  return preD3SpeedPinned() ? `hit each clay within ${window.full} of its launch (none after ${window.none})` : `hit clays within ${window.full} of their launch (none after ${window.none}); most of them quick earns all of it`;
}
