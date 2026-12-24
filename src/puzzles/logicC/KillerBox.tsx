import type { CSSProperties } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { boxFigure } from "./boxFigure";
import "@/polish-logic/killer-box.css";

/**
 * Box Six's performance box: a lacquered plum case, two rows of three sockets like one box of its own grid. The score's
 * three digits are gold coins in the top row, each part of the score a coin below, one socket each. The same case for a
 * win and a loss. Every figure is the server's (usePerformanceBox). Look in src/polish-logic/killer-box.css.
 */
export function KillerBox() {
  const box = usePerformanceBox();
  const digits = box.score.pending ? null : box.score.text.padStart(3, "0").split("");
  const slots = box.parts.length || 3;
  return (
    <div className="kbox" data-result={box.outcome.result} data-still={box.still ? "" : undefined}>
      <div className="kbox-row" role="img" aria-label={box.score.text}>
        {[0, 1, 2].map((i) => (
          <span key={i} className="kbox-slot">
            {digits ? (
              <span className="kbox-coin kbox-coin-big" style={{ "--i": i } as CSSProperties}>
                <b>{digits[i]}</b>
              </span>
            ) : null}
          </span>
        ))}
        {digits ? null : <strong className="kbox-wait">{box.score.text}</strong>}
      </div>
      <div className="kbox-row" data-slots={slots} style={slots < 3 ? undefined : { gridTemplateColumns: `repeat(${slots}, minmax(0, 1fr))` }}>
        {Array.from({ length: slots }, (_, i) => {
          const part = box.parts[i];
          return (
            <span key={part?.name ?? `empty${i}`} className="kbox-slot">
              {part ? (
                <span className="kbox-coin" style={{ "--i": i + 3 } as CSSProperties}>
                  <span className="kbox-name" data-long={part.name.length > 7 ? "" : undefined}>
                    {part.name}
                  </span>
                  <b {...boxFigure(part)} />
                </span>
              ) : null}
            </span>
          );
        })}
      </div>
      <p className="kbox-line">{box.line}</p>
      <button type="button" className="kbox-go" onClick={box.button.onPress}>
        {box.button.label}
      </button>
    </div>
  );
}
