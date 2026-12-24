/**
 * What the six Logic A performance boxes share: the button and a piece placed on the object. Each box is its game's own
 * object; every figure comes from usePerformanceBox() (src/components/roundEnd/performanceBox.tsx). Look: look-a.css.
 */
import type { CSSProperties, ReactNode } from "react";

import "@/polish-logic/look-a.css";
import type { BoxPart, PerformanceBox } from "@/components/roundEnd/performanceBox";

/** A piece of the box, centred on (x, y) in the object's own px. */
export function BoxAt({ x, y, w, className, children, style }: { x: number; y: number; w?: number; className?: string; children: ReactNode; style?: CSSProperties }) {
  return (
    <div className={`la-box-at${className ? ` ${className}` : ""}`} style={{ left: x, top: y, ...(w !== undefined ? { width: w } : {}), ...style }}>
      {children}
    </div>
  );
}

export function BoxButton({ box, x, y, w, h, className }: { box: PerformanceBox; x: number; y: number; w: number; h: number; className: string }) {
  return (
    <button type="button" className={`la-box-button ${className}`} style={{ left: x, top: y, width: w, height: h }} onClick={box.button.onPress}>
      {box.button.label}
    </button>
  );
}

/** Marks a part that is a stored fact in words ("53 s of 120") rather than a figure, so each box can set it smaller. */
export const factOf = (part: BoxPart): "" | undefined => (part.value === null && part.text ? "" : undefined);

/** The same fact on two lines for a small round place: "53 s", "of 120". */
export const factLines = (text: string): string => text.replace(" of ", "\nof ");

/**
 * The parts to draw. An unfinished round is stored with no time left, so a loss that came before the clock ran out (out of
 * tries, out of moves) would read "Time 90 s of 90" after ten seconds: that fact is left out rather than shown wrong.
 */
export const partsOf = (box: PerformanceBox): readonly BoxPart[] =>
  box.outcome.result === "loss" && box.outcome.cause !== "clock" ? box.parts.filter((p) => !(p.name === "Time" && factOf(p) !== undefined)) : box.parts;
