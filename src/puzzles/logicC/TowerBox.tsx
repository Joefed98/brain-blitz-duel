import type { CSSProperties } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { boxFigure } from "./boxFigure";
import "@/polish-logic/tower-box.css";

/**
 * Hanoi's performance box: a small stepped tower of carved stones on its own gold post. The foot and the capstone stand
 * first, the stones between drop in one by one, and the capstone seats last. The same tower for a win and a loss. Every
 * figure is the server's (usePerformanceBox). Look in src/polish-logic/tower-box.css.
 */
export function TowerBox() {
  const box = usePerformanceBox();
  const parts = box.parts;
  // Three stones between the capstone and the line at least, as signed: one with nothing to say carries its carving.
  const rows = [...parts, ...Array.from({ length: Math.max(0, 3 - parts.length) }, () => null)];
  return (
    <div className="twb" data-result={box.outcome.result} data-still={box.still ? "" : undefined} data-many={rows.length > 3 ? "" : undefined} style={{ "--rows": rows.length } as CSSProperties}>
      <span aria-hidden="true" className="twb-post" />
      <div className="twb-stone twb-cap">
        <svg aria-hidden="true" viewBox="0 0 24 28">
          <use href="#twb-pile" />
          <defs>
            <g id="twb-pile">
              <circle cx="12" cy="3.4" r="3.1" />
              <path d="M4.8 9H19.2V12H4.8ZM2.6 16H21.4V19H2.6ZM.6 23H23.4V26H.6Z" />
            </g>
          </defs>
        </svg>
        <strong data-wait={box.score.pending ? "" : undefined}>{box.score.text}</strong>
        <svg aria-hidden="true" viewBox="0 0 24 28">
          <use href="#twb-pile" />
        </svg>
      </div>
      {rows.map((part, i) => (
        <div key={part?.name ?? `carved-${i}`} className="twb-stone twb-part" data-row={i} style={{ "--i": i } as CSSProperties}>
          {part ? (
            <>
              <span>{part.name}</span>
              <b {...boxFigure(part)} />
            </>
          ) : (
            <svg aria-hidden="true" className="twb-carving" viewBox="0 0 66 12">
              <path d="M3 3 6 6 3 9 0 6ZM18 3 21 6 18 9 15 6ZM33 0 39 6 33 12 27 6ZM48 3 51 6 48 9 45 6ZM63 3 66 6 63 9 60 6Z" />
            </svg>
          )}
        </div>
      ))}
      <p className="twb-stone twb-line" style={{ "--i": rows.length } as CSSProperties}>
        <span>{box.line}</span>
      </p>
      <div className="twb-stone twb-base">
        <button type="button" onClick={box.button.onPress}>
          {box.button.label}
        </button>
      </div>
      <span aria-hidden="true" className="twb-stone twb-foot" />
    </div>
  );
}
