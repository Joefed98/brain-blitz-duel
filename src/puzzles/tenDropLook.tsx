/**
 * Tenfall's strip, Clear button and performance box (tenRev 9, the signed December 2026 look). The board itself is
 * drawn by src/lib/arcade/tenDropLook.renderer.ts. Presentation only.
 */
import type { CSSProperties, Ref } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import "@/polish-speed/tendrop-look.css";

/** The strip over the board: the total, its target, the target after it and a dash for each target. No words, no pills. */
export function TdStrip({ total, target, nextTarget, cleared, targets, flash, totalRef, incoming, stripRef }: {
  total: number;
  target: number;
  nextTarget: number | null;
  cleared: number;
  targets: number;
  flash: "" | "red" | "gold";
  /** The total's own text node, which counts up to its new value. */
  totalRef?: Ref<HTMLSpanElement>;
  /** The next tiles in words, for a screen reader (the board shows them as ghosts). */
  incoming: string;
  stripRef?: Ref<HTMLDivElement>;
}) {
  return (
    <div ref={stripRef} className="tdl-strip" data-td-strip="" data-flash={flash || undefined} data-wide={total >= 1000 || target >= 1000 ? "" : undefined}>
      <span role="group" aria-label={`Running total ${total}, target ${target}`}>
        <span className="tdl-num tdl-total">
          <span key={total} ref={totalRef}>{total}</span>
        </span>
        <svg className="tdl-arrow" viewBox="0 0 30 20" aria-hidden="true">
          <path d="M2 10H27M18.5 1.8L27.4 10L18.5 18.2" />
        </svg>
        <span className="tdl-num tdl-target">{target}</span>
      </span>
      {nextTarget !== null ? (
        <span data-td-next-target="" aria-label={`Then ${nextTarget}`}>
          <svg className="tdl-chevrons" viewBox="0 0 24 18" aria-hidden="true">
            <path d="M2 1.6L10 9L2 16.4M14 1.6L22 9L14 16.4" />
          </svg>
          <span className="tdl-num tdl-then" aria-hidden="true">{nextTarget}</span>
        </span>
      ) : null}
      <span className="tdl-pips" role="img" aria-label={`Targets cleared ${cleared} of ${targets}`}>
        {Array.from({ length: targets }, (_, i) => (
          <i key={i} data-on={i < cleared ? "" : undefined} />
        ))}
      </span>
      <span data-td-next="" className="tdl-words">{incoming}</span>
    </div>
  );
}

/** Clear: the running total back to 0, on the board's own wood at its bottom right. */
export function TdClear({ disabled, onClear }: { disabled: boolean; onClear: () => void }) {
  return (
    <button type="button" className="tdl-clear" data-td-clear="" disabled={disabled} onClick={onClear}>
      Clear
    </button>
  );
}

/** The target on the falling tile that becomes the box: the round's last one in play (the stage sets it as it ends). */
export const tdBoxTile = { target: "" };

/** The performance box: the last target's gold tile swings up to full size and the scoring tiles slot into its face. */
export function TenDropBox() {
  const box = usePerformanceBox();
  return (
    <section className="tdl-box" data-still={box.still || undefined} data-ready={box.stage === "ready" || undefined} data-result={box.outcome.result} aria-label="Your round">
      {box.still ? null : <span className="tdl-box-was" aria-hidden="true">{tdBoxTile.target}</span>}
      <strong className="tdl-box-score" data-words={/^\d*$/.test(box.score.text) ? undefined : ""}>{box.score.text}</strong>
      <ul className="tdl-box-wells" data-count={box.parts.length}>
        {box.parts.map((part, i) => (
          <li key={part.name} data-fact={part.max === null && part.value === null && part.text ? "" : undefined} style={{ "--tdl-i": i } as CSSProperties}>
            <span>
              <b>{part.text}</b>
              <small>{part.name}</small>
            </span>
          </li>
        ))}
      </ul>
      <p className="tdl-box-line">{box.line}</p>
      <button type="button" className="tdl-box-button" onClick={box.button.onPress}>{box.button.label}</button>
    </section>
  );
}
