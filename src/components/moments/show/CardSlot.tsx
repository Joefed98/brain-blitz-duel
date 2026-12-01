import type { CSSProperties, ReactNode } from "react";

/**
 * CardSlot (stage 8 PR 1): where a player card stands in a show moment, and how it arrives. The card itself is the
 * slot's child (today's card or nameplate; stage 6's player card when it lands): every motion moves the slot's outline,
 * never the card's insides, so the motion carries over unchanged when the card is redesigned.
 *
 * - `arrive`: "left" / "right" slide in from that side (versus, the lineup), "drop" falls 20 px onto a podium block,
 *   "none" is already there. Each carries 2 px past its place and comes back (SHOW_SETTLE_PX): a settle, never a
 *   bounce. `delayMs` waits first.
 * - `blank`: the card's outline only, no name, avatar or player colour (the winner reveal's silver and gold until the
 *   names drop; the same on every phone, the two players' own included). Clearing `blank` with `nameDrop` drops the
 *   card onto the blank (10 px, 360 ms) as the blank fades out beneath it (kept in the DOM, hidden).
 * - Reduced motion: every arrival is a fade in place. `play` false: at rest, no arrival.
 *
 * `label` names a blank slot for screen readers ("Second place, name to come").
 */
export type CardSlotProps = {
  arrive?: "left" | "right" | "drop" | "none";
  delayMs?: number;
  blank?: boolean;
  nameDrop?: boolean;
  play?: boolean;
  label?: string;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
};

export function CardSlot({ arrive = "none", delayMs = 0, blank = false, nameDrop = false, play = true, label, className, style, children }: CardSlotProps) {
  return (
    <div
      data-jz="card-slot"
      data-arrive={arrive}
      data-play={play && arrive !== "none" ? "" : undefined}
      data-blank={blank ? "" : undefined}
      className={`jz-card-slot${className ? ` ${className}` : ""}`}
      style={{ "--show-delay": `${delayMs}ms`, ...style } as CSSProperties}
    >
      {blank || nameDrop ? (
        <div className="jz-card-slot-blank pcard" role={blank ? "img" : undefined} aria-label={blank ? (label ?? "A player, name to come") : undefined} aria-hidden={blank ? undefined : true}>
          <span className="jz-card-slot-blank-face" />
          <span className="jz-card-slot-blank-lines">
            <span />
            <span />
          </span>
        </div>
      ) : null}
      {blank ? null : (
        <div className="jz-card-slot-card" data-name-drop={nameDrop && play ? "" : undefined}>
          {children}
        </div>
      )}
    </div>
  );
}
