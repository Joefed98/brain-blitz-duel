/**
 * Topsy-Turvy's performance box (docs/build-dec-2026/, signed): a small gold-hinged tray that folds open, a marble in a
 * cup beside each line. Every figure is the shared hook's; nothing is worked out here.
 */
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

import { BoxFigure, boxTextSize } from "./boxKit";
import { TOPSY_HUES } from "./topsyPaint";
import "./topsy-box.css";

export function TopsyBox() {
  const { score, parts, line, button, still } = usePerformanceBox();
  return (
    <div className="topsy-box" data-still={still ? "" : undefined}>
      <div className="topsy-box-wood">
        {["tl", "tr", "bl", "br"].map((k) => <i key={k} className="topsy-box-stud" data-at={k} />)}
        {["l", "r", "f"].map((k) => <i key={k} className="topsy-box-hinge" data-at={k} />)}
        <div className="topsy-box-floor">
          {TOPSY_HUES.map((hue, i) => (
            <i key={hue} className="topsy-box-marble" style={{ "--ball": hue, "--row": i % 4, [i < 4 ? "left" : "right"]: 7 } as React.CSSProperties} />
          ))}
          <p className="topsy-box-score" data-words={score.shown === null ? "" : undefined}>{score.text}</p>
          <div className="topsy-box-rows">
            {parts.map((part, i) => (
              <p key={part.name} style={{ "--i": i } as React.CSSProperties}>
                <span className="box-fill" style={{ fontSize: boxTextSize(part.name, 15, 20) }}>{part.name}</span>
                <b className="box-fill"><BoxFigure part={part} /></b>
              </p>
            ))}
          </div>
          <p className="topsy-box-line box-fill--line" style={{ fontSize: boxTextSize(line, 15, 25) }}>{line}</p>
          <button type="button" onClick={button.onPress}>{button.label}</button>
        </div>
      </div>
    </div>
  );
}
