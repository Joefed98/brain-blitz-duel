/**
 * The rating box at the top left of the career page (25 Dec 2026; docs/rated/career.md), on its own so the treatment Joe
 * picks drops in here and nowhere else. It is given everything a richer one could draw: the rating as shown, the tier
 * (null in placement) and the page's season.
 */
import type { TierView } from "@/lib/data/ratings";
import { ratingText } from "@/lib/rated/tierDisplay";

import { CareerFigure } from "./CareerParts";

export interface CareerRatingBoxProps {
  /** Null in placement: a dash. */
  rating: number | null;
  tier: TierView | null;
  season: string | null;
}

export function CareerRatingBox({ rating, tier }: CareerRatingBoxProps) {
  return (
    <CareerFigure
      name="rating"
      tone={rating === null ? "none" : "gold"}
      value={rating === null ? "–" : ratingText(rating)}
      label="Rating"
      spoken={rating === null ? "Rating, not placed yet" : `Rating ${ratingText(rating)}${tier ? `, ${tier.label}` : ""}`}
    />
  );
}
