/**
 * The bragging line: the first line on every share card (stage 8 PR 6; Joe's plan v5, 30 Nov 2026). The first rule that
 * applies wins; the number follows it. Presentation only: built from what the result screen already shows the sharer.
 *
 *  1. You beat a friend, or a challenger, by a margin worth saying (stage 4's margin rule: 1–5, the photo-finish
 *     margin), or any win over a named challenger: "Beat Sam by 2".
 *  2. A new personal best on the game: "New best on Breaker: 188".
 *  3. A tier 3 or 4 result (stage 4's result tiers, Overload 190 and Lightning 200; the tier words are under review,
 *     so the line names the tier by number as the player card's pill does): "Tier 4 on Breaker".
 *  4. Rated: a weekly rank in the top 500, or the top 10 % of a board: "Top 500 this week" / "Top 10 % this week".
 *  5. A room podium place, naming who you beat next: "Beat Priya by 78".
 *  6. A Daily streak of 3 or more ("Day 12 streak"), or a star (175 or more) on a Daily game ("A star on Labyrinth").
 *  7. Otherwise the result itself: "194 on Gemstone".
 */
import { PHOTO_FINISH_PLACING, PHOTO_FINISH_POINTS } from "@/lib/fx/roomVoices";
import { TIERS, topTier } from "@/lib/results/tiers";

/** A star on a game: 175 or more (practice's star, the Daily grid's ★). */
export const STAR_SCORE = 175;
/** The tiers that earn a line of their own (stage 4's third and fourth). */
const BRAG_TIERS = TIERS.slice(2);

export interface BragFacts {
  /** Who this result beat and by how much (a friend, or a challenger by name). */
  /** `placing`: the margin is in placing points (a position points room), where only 1 is a photo finish. */
  beat?: { name: string; by: number; challenger?: boolean; placing?: boolean } | null;
  /** A new personal best on the game. */
  newBest?: { game: string; score: number } | null;
  /** One game's stored score (rules 3 and 7). */
  game?: { game: string; score: number } | null;
  /** Rated: this week's rank. */
  weekly?: { rank: number | null; topPercent?: number | null } | null;
  /** A room place (1–3), and who is next below. */
  podium?: { place: number; next: { name: string; by: number } | null } | null;
  /** The Daily: the streak, and the best game score today. */
  daily?: { streak: number; best?: { game: string; score: number } | null } | null;
  /** Rule 7 when no game score applies ("963 in Room KQ7D"). */
  fallback?: string;
}

const fmt = (n: number) => Math.round(n).toLocaleString("en-GB");

/** Whether a margin is worth saying: stage 4's margin rule (1–5; 1 on placing points). */
export function marginWorthSaying(by: number, placing = false): boolean {
  return by >= 1 && by <= (placing ? PHOTO_FINISH_PLACING : PHOTO_FINISH_POINTS);
}

/** The rule that applies (1–7), with its line. */
export function bragRule(f: BragFacts): { rule: number; line: string } {
  const beat = f.beat;
  if (beat && beat.by > 0 && (beat.challenger || marginWorthSaying(beat.by, beat.placing)))
    return { rule: 1, line: `Beat ${beat.name} by ${fmt(beat.by)}` };
  if (f.newBest) return { rule: 2, line: `New best on ${f.newBest.game}: ${fmt(f.newBest.score)}` };
  const tier = f.game ? topTier(f.game.score) : null;
  if (f.game && tier && BRAG_TIERS.includes(tier)) return { rule: 3, line: `Tier ${TIERS.indexOf(tier) + 1} on ${f.game.game}` };
  const w = f.weekly;
  if (w && w.rank !== null && w.rank <= 500) return { rule: 4, line: "Top 500 this week" };
  if (w && w.topPercent !== null && w.topPercent !== undefined && w.topPercent <= 10) return { rule: 4, line: "Top 10 % this week" };
  const pod = f.podium;
  if (pod && pod.place >= 1 && pod.place <= 3 && pod.next && pod.next.by > 0)
    return { rule: 5, line: `Beat ${pod.next.name} by ${fmt(pod.next.by)}` };
  const d = f.daily;
  if (d && d.streak >= 3) return { rule: 6, line: `Day ${d.streak} streak` };
  if (d?.best && d.best.score >= STAR_SCORE) return { rule: 6, line: `A star on ${d.best.game}` };
  if (f.game) return { rule: 7, line: `${fmt(f.game.score)} on ${f.game.game}` };
  return { rule: 7, line: f.fallback ?? "" };
}

/** The bragging line alone. */
export function bragLine(f: BragFacts): string {
  return bragRule(f).line;
}
