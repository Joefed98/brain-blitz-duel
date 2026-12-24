/**
 * What the six Logic A performance boxes share: the button and a piece placed on the object. Each box is its game's own
 * object; every figure comes from usePerformanceBox() (src/components/roundEnd/performanceBox.tsx). Look: look-a.css.
 */
import type { CSSProperties, ReactNode } from "react";

import "@/polish-logic/look-a.css";
import type { PerformanceBox } from "@/components/roundEnd/performanceBox";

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

/** A part's figure as it stands: the count up, or nothing while the score is on its way. */
export const partFigure = (shown: number | null): string => (shown === null ? "" : String(shown));
