import { KitArt } from "@/components/shop/KitArt";
import { useEffect, type CSSProperties, type ReactNode } from "react";

import { FitText } from "@/components/app/FitText";
import { Icon } from "@/design/components";
import { GameMotif } from "@/design/components/GameMotif";
import { puzzleInfo, puzzleName } from "@/lib/duel/catalogue";
import { playCueSlot } from "@/lib/sound";
import type { PuzzleType } from "@/lib/duel/types";

/** A score at or over this draws its bar in gold with a star (a Classic mastery star's line). */
export const DAILY_STAR_SCORE = 175;
const MAX = 200;

/** The streak under the total ("4-day streak"), from 2 days, as the Play tab's Daily card says it; none below. */
export function dailyStreakLine(streak: number): string | null {
  return streak >= 2 ? `${streak}-day streak` : null;
}

/** When tile `i`'s bar has finished charging (daily.css: 620 ms + 80 ms a tile, then 600 ms). */
export const dailyBarDoneMs = (i: number) => 620 + i * 80 + 600;

export interface DailyGridRound {
  round: number;
  type: string;
  score: number | null;
  missed: boolean;
}

/**
 * The Daily's results as a grid (stage 8 PR 11; plan v5, "as approved in v2"): a tile a game, each with its category's
 * motif, the game's name (never cut: it shrinks to 10 px, then takes two lines), the score and a thin bar charging to
 * it out of 200, gold with a star at 175 and over. Tiles rise in turn, 80 ms apart, and their bars charge after them
 * (daily.css; reduced motion draws them in place). A tap opens that game's breakdown under its row (`detail`), the
 * rest of the grid filling round it. Six games in two columns on a phone; the Daily Arcade's three in one row.
 */
export function DailyGrid({
  rounds,
  open,
  onToggle,
  detail,
}: {
  rounds: readonly DailyGridRound[];
  open: number | null;
  onToggle: (round: number) => void;
  /** The breakdown of the open tile's game. */
  detail: (round: number) => ReactNode;
}) {
  const three = rounds.length === 3;
  // `show.daily.star` as each star tile's bar lands, once, when the grid first opens (silent until its file is set;
  // under reduced motion nothing charges, so nothing sounds). A tap opening a tile never repeats it.
  useEffect(() => {
    if (typeof window === "undefined" || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const timers = rounds.flatMap((round, i) =>
      !round.missed && (round.score ?? 0) >= DAILY_STAR_SCORE
        ? [window.setTimeout(() => playCueSlot("show.daily.star"), dailyBarDoneMs(i))]
        : [],
    );
    return () => timers.forEach((t) => window.clearTimeout(t));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, as the grid opens
  }, []);
  return (
    <ol className="jz-daily-grid" data-daily-grid={rounds.length} data-three={three ? "" : undefined} aria-label="Games">
      {rounds.map((round, i) => {
        const type = round.type as PuzzleType;
        const score = round.score ?? 0;
        const star = !round.missed && score >= DAILY_STAR_SCORE;
        const expanded = open === round.round;
        const style = {
          "--i": i,
          "--daily-cat": `var(--category-${puzzleInfo(type).category})`,
          "--daily-fill": String(Math.max(0, Math.min(1, score / MAX))),
        } as CSSProperties;
        return [
          <li key={`t${round.round}`} data-async-round={round.round} data-daily-tile="" data-star={star ? "" : undefined} className="jz-daily-cell" style={style}>
            <button type="button" aria-expanded={expanded} onClick={() => onToggle(round.round)} className="jz-daily-tile jz-card press">
              <span className="jz-daily-head">
                {/* Stage 12's motif in the game's family colour, where the v2 mockup drew a plain category diamond. */}
                <GameMotif type={type} size={16} className="shrink-0" data-daily-motif="" />
                <FitText min={10} className="jz-daily-game">
                  {puzzleName(type)}
                </FitText>
              </span>
              <span className="jz-daily-score-row">
                <span className="jz-daily-score tabular-nums" data-daily-score="" data-missed={round.missed ? "" : undefined}>
                  {round.missed ? "Missed" : score}
                </span>
                {star ? <span className="jz-daily-star" aria-label="Star"><KitArt name="star" size={18} /></span> : null}
              </span>
              <span className="jz-daily-foot">
                <span className="jz-daily-bar" aria-hidden="true">
                  <span className="jz-daily-bar-fill" />
                </span>
                <Icon name="chevron-down" size={18} tone="text-3" className={`shrink-0 transition-transform ${expanded ? "rotate-180" : ""}`} />
              </span>
            </button>
          </li>,
          expanded ? (
            <li key={`d${round.round}`} className="jz-daily-detail" data-daily-detail={round.round}>
              {detail(round.round)}
            </li>
          ) : null,
        ];
      })}
    </ol>
  );
}
