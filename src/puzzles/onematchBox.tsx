/**
 * One Match's performance box, the signed matchbox (Dec 2026): it slides up with its tray open, the matches used in it burnt,
 * and the score is printed on the lid. Every figure comes from `usePerformanceBox()`; nothing is worked out here.
 */
import { boxFigure, boxRow } from "@/components/puzzles/attention/boxFigure";
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

import "./onematchBox.css";

export function OneMatchBoxView() {
  const box = usePerformanceBox();
  const words = !/^[−-]?\d+$/.test(box.score.text);
  return (
    <div className="matchbox" data-onematch-box="" data-still={box.still ? "" : undefined} data-stage={box.stage}>
      <div className="matchbox-lid">
        <strong data-words={words ? "" : undefined}>{box.score.text}</strong>
        {words ? null : <small>out of 200</small>}
        <ul data-parts={box.parts.length}>
          {box.parts.map((part) => (
            <li key={part.name} {...boxRow(part, box.stage)}>
              <span>{part.name}</span>
              <b>
                {boxFigure(part, box.stage)}
                {part.max && part.shown !== null && box.stage !== "arriving" ? <em>{` / ${part.max}`}</em> : null}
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
  );
}
