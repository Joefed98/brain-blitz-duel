import { useMemo, type CSSProperties } from "react";

import { FullCard, MiniPlayerCard, StepCard, miniWidthFor, type CardPlayer } from "@/design/identity/card";
import { FULL_H, FULL_W } from "@/design/identity/card/rules";

/**
 * CardSlot (stage 8 PR 1): where a player card stands in a show moment, and how it arrives. The card is stage 6's
 * `MiniPlayerCard` at the slot's `height` (its blank state and its landing included), so the blank and the landed card
 * are always the same size and shape and the name lands exactly on the blank. Every motion moves the slot's outline,
 * never the card's insides.
 *
 * - `arrive`: "left" / "right" slide in from that side (versus, the lineup), "drop" falls 20 px onto a podium block,
 *   "none" is already there. Each carries 2 px past its place and comes back (SHOW_SETTLE_PX): a settle, never a
 *   bounce. `delayMs` waits first.
 * - `blank`: stage 6's blank card, no name, avatar or player colour (the winner reveal's silver and gold until the
 *   names drop; the same on every phone, the two players' own included). Clearing `blank` with `nameDrop` lands the
 *   player's card on it (stage 6's landing: the art fades in, the avatar drops, the name lands) as the blank fades out
 *   beneath it (kept in the DOM, hidden).
 * - Reduced motion: every arrival is a fade in place (the landing is stage 6's calm crossfade). `play` false: at rest,
 *   no arrival and no landing.
 *
 * `label` names a blank slot for screen readers ("Second place, name to come").
 */
export type CardSlotProps = {
  player?: CardPlayer;
  /** The mini card's height, 40–150 px (its width follows, stage 6's `miniWidthFor`). */
  height?: number;
  arrive?: "left" | "right" | "drop" | "none";
  delayMs?: number;
  blank?: boolean;
  nameDrop?: boolean;
  play?: boolean;
  label?: string;
  /**
   * Stage 6's full card at this width in place of the mini card (the room TV's winner, 5 Dec 2026): the same blank, landing
   * and arrival, the slot the full card's portrait shape. `height` is then ignored.
   */
  full?: number;
  /** The podium step's card (24 Dec 2026, the winner reveal) in place of the mini card: `width` wide, `height` tall. */
  step?: { width: number; edge?: string | undefined; you?: boolean };
  className?: string;
  style?: CSSProperties;
};

/** The blank card names nobody: no name, avatar or colour reaches it. */
const NOBODY: CardPlayer = { kind: "guest", name: "" };

export function CardSlot({ player, height = 72, arrive = "none", delayMs = 0, blank = false, nameDrop = false, play = true, label, full, step, className, style }: CardSlotProps) {
  const box = useMemo(
    () =>
      ({
        "--show-delay": `${delayMs}ms`,
        width: `${full ?? step?.width ?? miniWidthFor(height)}px`,
        height: `${full ? Math.round((full * FULL_H) / FULL_W) : height}px`,
        ...style,
      }) as CSSProperties,
    [delayMs, height, full, step?.width, style],
  );
  return (
    <div
      data-jz="card-slot"
      data-arrive={arrive}
      data-play={play && arrive !== "none" ? "" : undefined}
      data-blank={blank ? "" : undefined}
      className={`jz-card-slot${className ? ` ${className}` : ""}`}
      style={box}
    >
      {blank || nameDrop ? (
        <div className="jz-card-slot-blank" role={blank && label ? "img" : undefined} aria-label={blank && label ? label : undefined} aria-hidden={blank ? undefined : true}>
          {full ? <FullCard player={NOBODY} width={full} blank /> : step ? <StepCard player={NOBODY} height={height} blank /> : <MiniPlayerCard player={NOBODY} height={height} blank />}
        </div>
      ) : null}
      {blank || !player ? null : (
        <div className="jz-card-slot-card" data-full-landing={full && nameDrop && play ? "" : undefined}>
          {full ? <FullCard player={player} width={full} /> : step ? <StepCard player={player} height={height} edge={step.edge} you={step.you ?? false} landing={nameDrop && play} /> : <MiniPlayerCard player={player} height={height} landing={nameDrop && play} />}
        </div>
      )}
    </div>
  );
}
