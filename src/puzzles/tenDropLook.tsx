/**
 * Tenfall's strip, Clear button and performance box (tenRev 9, the signed December 2026 look). The board itself is
 * drawn by src/lib/arcade/tenDropLook.renderer.ts. Presentation only.
 */
import type { CSSProperties, Ref } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { boxRows, runSays, type PartWords } from "./speedBoxParts";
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
    <div ref={stripRef} className="tdl-strip" data-td-strip="" data-flash={flash || undefined} data-wide={total >= 100 || target >= 100 ? "" : undefined}>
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

/** The box's timber: lines down the face that fan out round five hearts at the top and straighten towards the foot. */
const BOX_GRAIN = Array.from({ length: 62 }, (_, i) => {
  const x = 11 + i * 4.55;
  const heart = 26 + Math.floor((x - 0.001) / 60) * 62;
  const off = Math.sin((Math.PI * (x - heart)) / 62);
  const at = (y: number) => (x + off * 7 * Math.exp(-y / 38) - off * 6 * Math.exp(-(((y - 80) / 60) ** 2)) + 1.6 * Math.sin(y / 34 + i * 0.35)).toFixed(1);
  return `M${at(0)} 24${Array.from({ length: 21 }, (_, k) => `L${at((k + 1) * 12)} ${24 + (k + 1) * 12}`).join("")}`;
}).join("");

const TD_PARTS: PartWords = [["Targets", "Targets"], ["Speed", "Speed"], ["Efficiency", "Efficiency"]];

/** The performance box: the last target's gold tile swings up to full size and the scoring tiles slot into its face. */
export function TenDropBox() {
  const box = usePerformanceBox();
  const says = runSays(box, "Targets");
  const rows = boxRows(box, TD_PARTS, says);
  return (
    <section className="tdl-box" data-still={box.still || undefined} data-ready={box.stage === "ready" || undefined} data-result={box.outcome.result} aria-label="Your round">
      <svg className="tdl-box-grain" viewBox="0 0 300 300" aria-hidden="true"><path d={BOX_GRAIN} /></svg>
      {box.still ? null : <span className="tdl-box-was" aria-hidden="true">{tdBoxTile.target}</span>}
      <strong className="tdl-box-score" data-words={/^\d*$/.test(box.score.text) ? undefined : ""}>{box.score.text}</strong>
      <ul className="tdl-box-wells" data-count={rows.length}>
        {rows.map((row, i) => (
          <li key={row.key} data-fact={row.fact ? "" : undefined} data-empty={row.text ? undefined : ""} style={{ "--tdl-i": i } as CSSProperties}>
            <span>
              <b>{row.text}</b>
              <small>{row.name}</small>
            </span>
          </li>
        ))}
      </ul>
      <p className="tdl-box-line">{says?.line ?? box.line}</p>
      <button type="button" className="tdl-box-button" onClick={box.button.onPress}>{box.button.label}</button>
    </section>
  );
}
