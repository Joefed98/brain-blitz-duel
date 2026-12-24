/**
 * Bomb Defusal's performance box, the signed "timer module" (Dec 2026): the case lets its timer module down, and each wire
 * plugged through it powers one part of the score. Every figure comes from `usePerformanceBox()`; nothing is worked out here.
 */
import { boxFigure, boxRow } from "@/components/puzzles/attention/boxFigure";
import { useEffect, useState } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import "./bombBox.css";

const ARRIVE_MS = 700;
const HEAD = 88;
const ROW = 27;

/** Three tracks on the module's board, ending in lit pads. */
function Tracks({ flip = false }: { flip?: boolean }) {
  return (
    <svg className="module-tracks" data-side={flip ? "right" : "left"} viewBox="0 0 36 62" width={36} height={62} aria-hidden="true">
      <g transform={flip ? "translate(36 0) scale(-1 1)" : undefined} fill="none" stroke="currentColor" strokeWidth={1.4}>
        <path d="M4 0V16L15 28V55M10 0V13L21 25V55M16 0V10L27 22V55" />
        <g fill="currentColor" stroke="none">
          <circle cx={15} cy={57} r={2.4} />
          <circle cx={21} cy={57} r={2.4} />
          <circle cx={27} cy={57} r={2.4} />
        </g>
      </g>
    </svg>
  );
}

export function BombBox() {
  const box = usePerformanceBox();
  const [arrived, setArrived] = useState(box.still);
  useEffect(() => {
    if (arrived) return;
    const id = window.setTimeout(() => setArrived(true), ARRIVE_MS);
    return () => window.clearTimeout(id);
  }, [arrived]);
  const words = !/^[−-]?\d+$/.test(box.score.text);
  const counting = box.score.shown !== null && box.score.value !== null && box.score.shown !== box.score.value;
  const n = box.parts.length;
  const open = HEAD + ROW * Math.max(3, n) + 93;
  const h = box.still || (arrived && !counting) ? open : arrived ? HEAD - 4 + ROW * n : HEAD;
  return (
    <div className="timer-module" data-bomb-box="" data-result={box.outcome.result} data-still={box.still ? "" : undefined} data-counting={counting ? "" : undefined} style={{ height: open }}>
      <div className="module-case" style={{ height: h }}>
        <i className="module-clip" data-side="left" />
        <i className="module-clip" data-side="right" />
        <div className="module-face">
          <div className="module-head">
            <Tracks />
            <Tracks flip />
            <strong data-words={words ? "" : undefined}>{box.score.text}</strong>
          </div>
          <ul data-parts={n}>
            {box.parts.map((part, i) => (
              <li key={part.name} data-wire={i % 4} {...boxRow(part, box.stage)}>
                <span>
                  <em>{part.name}</em>
                </span>
                <b>{boxFigure(part, box.stage)}</b>
                <i />
                <i />
              </li>
            ))}
          </ul>
          <p>{box.line}</p>
          <button type="button" onClick={box.button.onPress}>
            <span>{box.button.label}</span>
          </button>
        </div>
        <i className="module-hazard" />
        {["tl", "tr", "bl", "br"].map((c) => (
          <i key={c} className="module-screw" data-at={c} />
        ))}
      </div>
    </div>
  );
}
