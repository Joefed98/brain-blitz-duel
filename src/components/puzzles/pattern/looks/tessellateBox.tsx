/**
 * Tessellate's performance box (docs/build-dec-2026/, signed): a mosaic drawer that rises from the tray, its chunky rows
 * clicking against the gold stops. Every figure is the shared hook's; nothing is worked out here.
 */
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

import { BoxFigure, boxTextSize } from "./boxKit";
import "./tessellate-box.css";

const LEFT = ["#25d5e0", "#ff635f", "#b678ff", "#f7d91c", "#4fe68d"];
const RIGHT = ["#ff84f2", "#66aaff", "#ffa751", "#9fa7bb", "#25d5e0"];

export function TessellateBox() {
  const { score, parts, line, button, still } = usePerformanceBox();
  return (
    <div className="tess-box" data-still={still ? "" : undefined} data-parts={parts.length}>
      <i className="tess-box-brass" /><i className="tess-box-brass" /><i className="tess-box-brass" /><i className="tess-box-brass" />
      <span className="tess-box-side" aria-hidden="true">{LEFT.map((c) => <i key={c} style={{ backgroundColor: c }} />)}</span>
      <div className="tess-box-rows">
        <p className="tess-box-score" data-words={score.shown === null ? "" : undefined}>{score.text}</p>
        {parts.map((part, i) => (
          <div key={part.name} className="tess-box-row" style={{ "--i": i } as React.CSSProperties}>
            <span className="box-fill" style={{ fontSize: boxTextSize(part.name, 15.5, 16) }}>{part.name}</span>
            <b className="box-fill"><BoxFigure part={part} /></b>
          </div>
        ))}
        <p className="tess-box-line box-fill--line" style={{ fontSize: boxTextSize(line, 15, 27) }}>{line}</p>
        <button type="button" onClick={button.onPress}>{button.label}</button>
      </div>
      <span className="tess-box-side" aria-hidden="true">{RIGHT.map((c) => <i key={c} style={{ backgroundColor: c }} />)}</span>
    </div>
  );
}
