/**
 * A player card fitted to a box (stage 6 PR 9, the stage 8 hand-off): the full card where the box holds a portrait card
 * at least 240 px wide, else the mini card at the tallest height the box allows (rules.ts `cardForBox`), centred in the
 * box. `blank` draws stage 8's blank card at the same size (no name, avatar or player colour); turning it off with
 * `landing` lands the mini card's name and avatar on it. A box too small for any card draws nothing (a chip or disc
 * belongs there). Stage 8's own CardSlot (src/components/moments/show) moves the slot; this decides what stands in it.
 * The share canvas paints the same card at any size with `paintCard` (paintCard.ts).
 */
import { useMemo, type CSSProperties } from "react";

import { FullCard, MiniPlayerCard, type CardPlayer } from "./PlayerCards";
import { cardForBox } from "./rules";

export function CardInBox({
  player,
  width,
  height,
  size,
  blank = false,
  landing = false,
  className,
}: {
  player: CardPlayer;
  /** The box, px. */
  width: number;
  height: number;
  /** Ask for one size (still refused where it can't fit). */
  size?: "full" | "mini";
  blank?: boolean;
  landing?: boolean;
  className?: string;
}) {
  const fit = cardForBox(width, height, { size });
  const style = useMemo<CSSProperties>(() => ({ width: `${width}px`, height: `${height}px` }), [width, height]);
  return (
    <div className={`jzcard-box${className ? ` ${className}` : ""}`} style={style} data-card-box={fit.size}>
      {fit.size === "full" ? (
        <FullCard player={player} width={fit.width} blank={blank} />
      ) : fit.size === "mini" ? (
        <MiniPlayerCard player={player} height={fit.height} blank={blank} landing={landing} />
      ) : null}
    </div>
  );
}
