/**
 * Tight Fit's performance box, the signed cut-out (Dec 2026): a piece of the wall with its own stepped outline lit all round,
 * and the figures on the dark glass in it. Every figure comes from `usePerformanceBox()`; nothing is worked out here.
 */
import { boxFigure, boxRow } from "@/components/puzzles/attention/boxFigure";
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

import "./tightfitBox.css";

export function TightFitBoxView() {
  const box = usePerformanceBox();
  const words = !/^[−-]?\d+$/.test(box.score.text);
  return (
    <div className="cutout-box" data-tightfit-box="" data-still={box.still ? "" : undefined} data-stage={box.stage}>
      <div className="cutout-steel">
        <div className="cutout-glass">
          <strong data-words={words ? "" : undefined}>{box.score.text}</strong>
          <ul>
            {box.parts.map((part) => (
              <li key={part.name} {...boxRow(part, box.stage)}>
                <span>{part.name}</span>
                <b>
                  {boxFigure(part, box.stage)}
                  {part.max && part.shown !== null && box.stage !== "arriving" ? <em>{` of ${part.max}`}</em> : null}
                </b>
              </li>
            ))}
          </ul>
          <p>{box.line}</p>
          <button type="button" onClick={box.button.onPress}>
            {box.button.label}
          </button>
        </div>
      </div>
    </div>
  );
}
