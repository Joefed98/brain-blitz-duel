/**
 * Blueprint's performance box (docs/build-dec-2026/, signed): the drawing's title block, ruled out from its corner on
 * drafting paper of light. Every figure is the shared hook's; nothing is worked out here.
 */
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

import { BoxFigure, boxTextSize } from "./boxKit";
import "./blueprint-box.css";

function Cube() {
  return (
    <svg width="44" height="50" viewBox="0 0 44 50" aria-hidden="true">
      <path d="M22 3 41 14v22L22 47 3 36V14Z" fill="#1f5a8c" stroke="#b5e8fb" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M3 14 22 25v22L3 36Z" fill="#103a63" />
      <path d="M22 25 41 36 22 47 3 36Z" fill="#3c86b4" />
      <path d="M22 3v22M22 25 3 36M22 25l19 11M22 3 41 14v22L22 47 3 36V14Z" fill="none" stroke="#b5e8fb" strokeWidth="1.7" strokeLinejoin="round" />
    </svg>
  );
}

export function BlueprintBox() {
  const { score, parts, line, button, still } = usePerformanceBox();
  return (
    <div className="blue-box" data-still={still ? "" : undefined}>
      <i /><i /><i /><i />
      <div className="blue-box-block">
        <div className="blue-box-head">
          <Cube />
          <p data-words={score.shown === null ? "" : undefined}>{score.text}</p>
          <Cube />
        </div>
        {parts.map((part, i) => (
          <div key={part.name} className="blue-box-row" style={{ "--i": i } as React.CSSProperties}>
            <span className="box-fill" style={{ fontSize: boxTextSize(part.name, 15.5, 24) }}>{part.name}</span>
            <b className="box-fill"><BoxFigure part={part} /></b>
          </div>
        ))}
        <p className="blue-box-line box-fill--line" style={{ fontSize: boxTextSize(line, 15.5, 33) }}>{line}</p>
        <button type="button" onClick={button.onPress}>{button.label}</button>
      </div>
    </div>
  );
}
