/**
 * You's badges and stars by game (stage 10 PR 10.5, Joe 3–4 Dec 2026; docs/stage10-tab-pages/README.md and the gallery's
 * You band): which badges the page shows, and which families and games "Stars by game" lists. Pure: the screens give it
 * the server's answers (the badges answer, practice progress); nothing here is stored or decides a rule.
 */
import { BADGES, type BadgeDef } from "@/lib/badges/catalogue";
import type { EarnedBadge } from "@/lib/badges/types";
import { homeShelves, type Shelf } from "@/components/games/gameMeta";
import { levelStarsOf, starCountOf, type PracticeProgressView } from "@/lib/practice/progress";
import { STAR_LEVELS, STAR_SCORE, type PracticeLevel } from "@/lib/practice/progressRules";
import { ACTIVE_PUZZLE_TYPES } from "@/lib/duel/catalogue";
import type { PuzzleType } from "@/lib/duel/types";

/** Badges four across, two rows at most. */
export const YOU_BADGES_ACROSS = 4;
export const YOU_BADGES_MAX = 8;

export interface ShownBadge {
  slug: string;
  earned: boolean;
}

/**
 * Earned badges first, newest first; then, to fill the last row of four, locked badges the player can earn now, those
 * with progress first (the most done first), then in the catalogue's order. `all`: the badges this player is shown
 * (components/badges/shownBadges.ts). At most two rows; no earned badge, no list.
 */
export function shownBadges(earned: readonly EarnedBadge[], progress: Readonly<Record<string, number>> = {}, all: readonly BadgeDef[] = BADGES): ShownBadge[] {
  const known = new Set(BADGES.map((b) => b.slug));
  const mine = [...earned].filter((b) => known.has(b.slug)).sort((a, b) => b.earnedAt.localeCompare(a.earnedAt));
  if (mine.length === 0) return [];
  const shown: ShownBadge[] = mine.slice(0, YOU_BADGES_MAX).map((b) => ({ slug: b.slug, earned: true }));
  const want = Math.min(YOU_BADGES_MAX, Math.ceil(shown.length / YOU_BADGES_ACROSS) * YOU_BADGES_ACROSS);
  const have = new Set(mine.map((b) => b.slug));
  const share = (slug: string) => {
    const target = BADGES.find((b) => b.slug === slug)?.target;
    return target && progress[slug] !== undefined ? progress[slug]! / target.need : 0;
  };
  const locked = all.filter((b) => b.status === "earnable" && !have.has(b.slug))
    .map((b, i) => ({ slug: b.slug, share: share(b.slug), i }))
    .sort((a, b) => b.share - a.share || a.i - b.i);
  for (const b of locked) {
    if (shown.length >= want) break;
    shown.push({ slug: b.slug, earned: false });
  }
  return shown;
}

/** "5 of 54": the badges earned out of the ones this player is shown. */
export function badgeCountLine(earned: readonly EarnedBadge[], all: readonly BadgeDef[] = BADGES): string {
  const known = new Set(BADGES.map((b) => b.slug));
  return `${earned.filter((b) => known.has(b.slug)).length} of ${all.length}`;
}

/** Whether a game has any counted run, on any level. */
export function gameStarted(progress: PracticeProgressView | null | undefined, type: string): boolean {
  const levels = progress?.games[type];
  return !!levels && Object.values(levels).some((l) => !!l);
}

/** Expert's crown: 175 or more on Expert (never a star). */
export function crownOf(progress: PracticeProgressView | null | undefined, type: string): boolean {
  const best = progress?.games[type]?.expert?.best;
  return typeof best === "number" && best >= STAR_SCORE;
}

export interface StarFamily extends Shelf {
  /** Stars earned across the family's games. */
  stars: number;
}

/**
 * The families the player has started (Joe's answer: only those, one at a time on a chip row), each a Games shelf (a
 * puzzle category or an arcade group, every game on its home shelf once), in the Games page's order.
 */
export function startedFamilies(progress: PracticeProgressView | null | undefined): StarFamily[] {
  return homeShelves()
    .filter((shelf) => shelf.games.some((type) => gameStarted(progress, type)))
    .map((shelf) => ({ ...shelf, stars: shelf.games.reduce((n, type) => n + starCountOf(progress, type), 0) }));
}

/** The family shown first: the one with the most stars (the Games page's order among equals). */
export function firstFamily(families: readonly StarFamily[]): string | null {
  let best: StarFamily | null = null;
  for (const f of families) if (!best || f.stars > best.stars) best = f;
  return best?.id ?? null;
}

/** Stars by game's Closest list: how many games. */
export const CLOSEST_MAX = 3;

export interface NextStar {
  type: PuzzleType;
  level: PracticeLevel;
  best: number;
  toGo: number;
}

/** The stars nearest to being earned (24 Dec 2026): each started game's best level without its star, fewest points to go first. */
export function closestStars(progress: PracticeProgressView | null | undefined): NextStar[] {
  if (!progress) return [];
  const out: NextStar[] = [];
  for (const type of ACTIVE_PUZZLE_TYPES) {
    let next: NextStar | null = null;
    for (const level of STAR_LEVELS) {
      const entry = progress.games[type]?.[level];
      if (!entry || entry.star || entry.best <= 0 || entry.best >= STAR_SCORE) continue;
      if (!next || entry.best > next.best) next = { type, level, best: entry.best, toGo: STAR_SCORE - entry.best };
    }
    if (next) out.push(next);
  }
  return out.sort((a, b) => a.toGo - b.toGo).slice(0, CLOSEST_MAX);
}

/** One game's row: its three stars by level and Expert's crown. */
export function gameStars(progress: PracticeProgressView | null | undefined, type: string) {
  return { levels: levelStarsOf(progress, type), crown: crownOf(progress, type), started: gameStarted(progress, type) };
}
