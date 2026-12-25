import type { CSSProperties } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { boxFigure } from "./boxFigure";
import "@/polish-logic/tubes-box.css";

/**
 * Polypotions' performance box: one squat corked flask from the rack. It fills as the score counts and the parts light up
 * through the glass, a layer at a time. The same flask for a win and a loss. Every figure is the server's
 * (usePerformanceBox). Look in src/polish-logic/tubes-box.css.
 */
const BODY = "M95 40V49L28 68 10 82 1 105V290L7 309 23 318H263L279 309 285 290V105L276 84 257 68 190 49V40Z";
const BUBBLES = [[54, 26, 4.2], [215, 25, 3], [18, 45, 3], [36, 59, 3.4], [66, 62, 3.4], [99, 53, 4.2], [130, 54, 4], [250, 44, 4.4], [225, 52, 4], [179, 61, 4], [220, 59, 4], [9, 109, 3.6], [268, 111, 3.8], [23, 166, 2.8], [60, 192, 4], [42, 205, 4], [205, 188, 4], [251, 170, 3.4], [262, 188, 4], [243, 188, 3], [170, 195, 3.6], [216, 201, 2.4], [248, 214, 4], [56, 224, 2.8], [64, 236, 4], [15, 245, 4], [35, 252, 3.4], [190, 236, 3], [106, 214, 3], [140, 244, 3.4], [8, 78, 1.8], [30, 128, 2], [276, 96, 1.8], [272, 140, 2.2], [81, 168, 1.6], [92, 200, 1.8], [118, 178, 2], [152, 224, 1.8], [196, 172, 1.8], [232, 204, 2.2], [236, 178, 1.6], [270, 202, 1.8], [82, 230, 2.2], [214, 246, 2], [12, 186, 1.8], [150, 60, 1.8]] as const;

export function PotionBox() {
  const box = usePerformanceBox();
  const full = box.score.max > 0 ? Math.min(1, (box.score.shown ?? 0) / Math.max(1, box.score.value ?? box.score.max)) : 0;
  return (
    <div className="ptb" data-result={box.outcome.result} data-still={box.still ? "" : undefined} data-many={box.parts.length > 3 ? "" : undefined} style={{ "--full": box.score.pending ? 0 : full } as CSSProperties}>
      <span aria-hidden="true" className="ptb-cork">
        <svg viewBox="0 0 90 26">
          <path d="M8 9h2M18 5h3M28 11h2M39 5h3M52 4h2M61 8h2M72 6h3M80 10h2M14 15h3M24 18h2M34 13h3M45 16h2M55 12h3M66 16h2M76 15h2M42 9h2M57 18h2M31 7h2" />
        </svg>
      </span>
      <span aria-hidden="true" className="ptb-collar">
        <i />
        <i />
      </span>
      <svg aria-hidden="true" className="ptb-glass" viewBox="0 0 286 320">
        <defs>
          <clipPath id="ptb-cut">
            <path d={BODY} />
          </clipPath>
          <linearGradient id="ptb-air">
            <stop className="ptb-air-a" />
            <stop offset="0.24" className="ptb-air-b" />
            <stop offset="0.45" className="ptb-air-c" />
            <stop offset="0.72" className="ptb-air-b" />
            <stop offset="1" className="ptb-air-d" />
          </linearGradient>
          <linearGradient id="ptb-bar">
            <stop className="ptb-bar-a" />
            <stop offset="0.5" className="ptb-bar-b" />
            <stop offset="1" className="ptb-bar-a" />
          </linearGradient>
          <linearGradient id="ptb-liq" x2="0" y2="1">
            <stop className="ptb-liq-a" />
            <stop offset="0.24" className="ptb-liq-b" />
            <stop offset="0.46" className="ptb-liq-c" />
            <stop offset="0.66" className="ptb-liq-d" />
            <stop offset="0.82" className="ptb-liq-b" />
            <stop offset="1" className="ptb-liq-a" />
          </linearGradient>
        </defs>
        <g clipPath="url(#ptb-cut)">
          <path fill="url(#ptb-air)" d="M0 0H286V320H0Z" />
          <g>
            <path className="ptb-liquid" fill="url(#ptb-liq)" d="M0 71H286V320H0Z" />
            <ellipse className="ptb-top" cx="143" cy="71" rx="152" ry="7" />
            {BUBBLES.map(([x, y, r]) => (
              <g key={`${x}:${y}`} className="ptb-rise" style={{ "--y": (1 - y / 249).toFixed(3) } as CSSProperties}>
                <circle className="ptb-bubble" cx={x} cy={71 + y} r={r} />
                <circle className="ptb-bubble-lit" cx={x - r * 0.25} cy={71 + y - r * 0.25} r={r * 0.36} />
              </g>
            ))}
          </g>
          <rect fill="url(#ptb-bar)" x="12.5" y="78" width="7.5" height="218" rx="3.5" />
          <rect fill="url(#ptb-bar)" x="265.5" y="78" width="7.5" height="218" rx="3.5" />
        </g>
        <path className="ptb-edge" d={BODY} />
      </svg>
      <strong className="ptb-score" data-wait={box.score.pending ? "" : undefined}>
        {box.score.text}
      </strong>
      <div className="ptb-rows">
        {box.parts.map((part, i) => (
          <div key={part.name} className="ptb-row" style={{ "--i": i } as CSSProperties}>
            <svg aria-hidden="true" viewBox="0 0 14 12">
              <circle cx="2.5" cy="2.5" r="2" />
              <circle cx="11" cy="2.5" r="2" />
              <circle cx="6.8" cy="9.5" r="2" />
            </svg>
            <span>{part.name}</span>
            <b {...boxFigure(part)} />
          </div>
        ))}
      </div>
      <p className="ptb-line">{box.line}</p>
      <button type="button" className="ptb-go" onClick={box.button.onPress}>
        {box.button.label}
      </button>
    </div>
  );
}
