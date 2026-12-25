/**
 * How the rated screens draw a tier (wave 3, session W3c), on W3a's tiers (src/lib/rated/tiers.ts, `TierView` from
 * src/lib/data/ratings.ts). Pure; nothing here decides a tier: the server's `TierView` says which tier and division a
 * player shows, the next step up and the points to it, a cap holding them back and the floor grace. This module only
 * turns that into the bar, the words and the emblem's props.
 */
import type { Tier } from "@/design/art/markup";
import type { Division as W3aDivision, TierId, TierLadderRung, TierView } from "@/lib/data/ratings";

import { TIER_DEFS, TIER_NAME } from "./tiers";

/** A standing as the screens draw it: W3a's tier view and the Joulz Rating it comes from. */
export type RankView = TierView & { rating: number };

/** The emblem's division (III = 3 … I = 1). */
export type Division = 1 | 2 | 3;
const DIV: Record<W3aDivision, Division> = { III: 3, II: 2, I: 1 };

/** The art's tier for a W3a tier (Top 500 wears Lightning's shield with its number). */
export function emblemTier(tier: TierId): Tier {
  return tier === "top500" ? "lightning" : tier;
}

export function emblemDivision(view: Pick<TierView, "division">): Division | undefined {
  return view.division ? DIV[view.division] : undefined;
}

/** "1,278": the grouping (even-width digits are the CSS's job). */
export function ratingText(n: number): string {
  return Math.round(n).toLocaleString("en-GB");
}

/** "+7", "−12", "0". */
export function changeText(n: number): string {
  const r = Math.round(n);
  if (r > 0) return `+${r}`;
  if (r < 0) return `−${Math.abs(r)}`;
  return "0";
}

export interface DivisionBar {
  /** 0 to 1 across the current division. */
  fraction: number;
  /** "Volt II". */
  here: string;
  /** "122 to Volt I", "Storm-rated, top 4%", "Kept for 2 more matches", "Top division". */
  next: string;
}

/** The floor of the division a view shows (Top 500: Lightning's top division). */
function divisionFloor(view: TierView): number | null {
  const def = TIER_DEFS.find((d) => d.tier === emblemTier(view.tier));
  if (!def) return null;
  const i = view.division ? ({ III: 0, II: 1, I: 2 } as const)[view.division] : 2;
  return def.at[i] ?? null;
}

/** The bar to the next division (mockups 01, 07, 13, 14), from the server's `next`. */
export function divisionBar(rank: RankView): DivisionBar {
  const here = rank.label;
  if (rank.heldBack) return { fraction: 1, here, next: rank.heldBack.label };
  if (rank.floorGrace) {
    const n = rank.floorGrace.matchesLeft;
    return { fraction: 0, here, next: `Kept for ${n} more ${n === 1 ? "match" : "matches"}` };
  }
  if (!rank.next) return { fraction: 1, here, next: "Top division" };
  const floor = divisionFloor(rank);
  const span = floor !== null ? rank.next.at - floor : 0;
  const fraction = span > 0 ? Math.max(0, Math.min(1, (Math.round(rank.rating) - floor!) / span)) : 0;
  return { fraction, here, next: `${ratingText(rank.next.pointsToGo)} to ${rank.next.label}` };
}

/** A rung's range: "1,100 to 1,499", "2,400 and up". */
export function rungRange(r: TierLadderRung): string {
  return r.to === null ? `${ratingText(r.from)} and up` : `${ratingText(r.from)} to ${ratingText(r.to)}`;
}

/** "III 1,100, II 1,250, I 1,400" (DESIGN.md: commas, never " · "). */
export function rungFloors(r: TierLadderRung): string {
  return r.divisions.map((d) => `${d.division} ${ratingText(d.at)}`).join(", ");
}

/** A share of players as the ladder writes it: "34%", "0.5%" (W3a gives 0–1). */
export function shareText(share: number): string {
  const pct = share * 100;
  if (pct > 0 && pct < 1) return `${Math.round(pct * 10) / 10}%`;
  return `${Math.round(pct)}%`;
}

/**
 * "Better than N% of players" from the ladder's real shares: the share of rated players in tiers below this one
 * (whole tiers only, never a guess inside a tier). Null without shares.
 */
export function betterThan(tier: TierId, rungs: readonly TierLadderRung[]): number | null {
  const order: TierId[] = ["spark", "charge", "volt", "surge", "storm", "lightning", "top500"];
  const at = order.indexOf(tier);
  const below = rungs.filter((r) => order.indexOf(r.tier) < at && r.tier !== "top500");
  if (!rungs.some((r) => r.share !== null)) return null;
  const sum = below.reduce((s, r) => s + (r.share ?? 0), 0);
  return Math.max(0, Math.min(99, Math.floor(sum * 100)));
}

/** The CSS colour of a tier's name (tokens.css `--jz-tier-*`). */
export function tierColour(tier: TierId): string {
  return `var(--jz-tier-${emblemTier(tier)})`;
}

export const PLACEMENT_MATCHES = 5;

/* ------------------------------------------------------------------ Stage 7 PR 3: the tier moments */

const TIER_ORDER: readonly TierId[] = ["spark", "charge", "volt", "surge", "storm", "lightning", "top500"];
const DIV_STEP: Record<W3aDivision, number> = { III: 0, II: 1, I: 2 };

/**
 * How a match moved a player's tier (Stage 7 PR 3, Joe's plan of 30 Nov 2026), from W3a's `tier.before` and
 * `tier.after`: a new tier ("promoted", the full-screen moment), a division up within it ("divisionUp", a quiet line),
 * a tier down ("demoted", the kind line), a division down ("divisionDown", nothing more than the bar). Null when the
 * tier and division are the same, or either is unknown (placement). The words come from the server's labels and
 * stage 8's tiers.ts; nothing here decides a tier.
 */
export type TierMoveKind = "promoted" | "divisionUp" | "demoted" | "divisionDown";
export interface TierMove {
  kind: TierMoveKind;
  before: TierView;
  after: TierView;
}

export function tierMove(before: TierView | null | undefined, after: TierView | null | undefined): TierMove | null {
  if (!before || !after) return null;
  const t = TIER_ORDER.indexOf(after.tier) - TIER_ORDER.indexOf(before.tier);
  if (t > 0) return { kind: "promoted", before, after };
  if (t < 0) return { kind: "demoted", before, after };
  const d = (after.division ? DIV_STEP[after.division] : 0) - (before.division ? DIV_STEP[before.division] : 0);
  if (d > 0) return { kind: "divisionUp", before, after };
  if (d < 0) return { kind: "divisionDown", before, after };
  return null;
}

/** A tier's word alone ("Surge"), from stage 8's tiers.ts through W3a's TIER_NAME. */
export function tierWord(tier: TierId): string {
  return TIER_NAME[tier];
}

/** "Up from Volt I": the quiet line on a result that moved a player up. */
export function upFromLine(move: TierMove): string {
  return `Up from ${move.before.label}`;
}

/**
 * The kind demotion (no red, never "demoted"): where you are, how close the way back is, what you keep. The points back
 * are the gap from this rating to the floor of the tier left (its III division); none for the Top 500, whose place is a
 * standing, not a floor.
 */
export function demotionLines(move: TierMove, rating: number): { title: string; body: string; back: string; keep: string } {
  const title = `You’re in ${move.after.label}`;
  const keep = "Your season peak stays on your profile.";
  if (move.before.tier === "top500") return { title, body: `Climb back into the Top 500. ${keep}`, back: "Climb back into the Top 500", keep };
  const floor = TIER_DEFS.find((d) => d.tier === move.before.tier)?.at[0];
  const back = floor !== undefined ? Math.max(1, floor - Math.round(rating)) : null;
  const away = back !== null ? `${ratingText(back)} ${back === 1 ? "point" : "points"} from ${tierWord(move.before.tier)} again` : "";
  return {
    title,
    back: away,
    keep,
    body: away ? `${away}. ${keep}` : keep,
  };
}

/**
 * Before the change (the floor grace's last match): "Your next match is your last at Surge: 38 points keep it." Null
 * unless the server says one grace match is left.
 */
export function lastGraceLine(rank: RankView): string | null {
  if (rank.floorGrace?.matchesLeft !== 1) return null;
  const pts = rank.next?.pointsToGo ?? null;
  const word = tierWord(rank.tier);
  return pts !== null && pts > 0
    ? `Your next match is your last at ${word}: ${ratingText(pts)} ${pts === 1 ? "point keeps" : "points keep"} it.`
    : `Your next match is your last at ${word}.`;
}
