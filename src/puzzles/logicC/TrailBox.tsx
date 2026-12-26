import type { CSSProperties } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { boxFigure } from "./boxFigure";
import "@/polish-logic/trail-box.css";

/**
 * Trail's performance box: a waymarker cut from the board's own region tiles, pointing on. The path runs round its edge as
 * the score counts, and the parts are cream number stones joined by it. The same sign for a win and a loss. Every figure
 * is the server's (usePerformanceBox). Look in src/polish-logic/trail-box.css.
 */

/** Each stone's centre across and down the sign, for two, three and four parts. */
const PLACES: Record<number, readonly (readonly [number, number])[]> = {
  1: [[138, 145]],
  2: [[84, 136], [189, 157]],
  3: [[66, 133], [137, 156], [207, 133]],
  4: [[58, 133], [112, 156], [166, 133], [220, 156]],
};
const EDGE = "M17 275 35.5 154 17 33.6H224.5L284.5 154 224.5 274.5H17";

export function TrailBox() {
  const box = usePerformanceBox();
  const places = PLACES[Math.min(4, Math.max(1, box.parts.length))]!;
  return (
    <div className="trs" data-result={box.outcome.result} data-still={box.still ? "" : undefined} data-many={box.parts.length > 3 ? "" : undefined}>
      <svg aria-hidden="true" className="trs-sign" viewBox="0 0 300 307">
        <defs>
          <clipPath id="trs-cut">
            <path d="M0 24H225V0L300 154 225 307V284H0L22.5 154Z" />
          </clipPath>
          <linearGradient id="trs-plum" x2="0" y2="1">
            <stop className="trs-plum-a" />
            <stop offset="1" className="trs-plum-b" />
          </linearGradient>
          <linearGradient id="trs-pine" x2="0" y2="1">
            <stop className="trs-pine-a" />
            <stop offset="1" className="trs-pine-b" />
          </linearGradient>
        </defs>
        <g clipPath="url(#trs-cut)">
          <path className="trs-bed" d="M0 0H300V307H0Z" />
          {[-1, 0, 1, 2].flatMap((row) =>
            [0, 1, 2, 3, 4].map((col) => (
              <rect key={`${row}:${col}`} x={col * 60 + 1} y={76 + row * 77 + 1} width={58} height={75} rx={6} fill={col < 3 ? "url(#trs-plum)" : "url(#trs-pine)"} />
            )),
          )}
          <path className="trs-seam" d="M180 24V284" />
        </g>
        <path className="trs-rim" d="M0 24H225V0L300 154 225 307V284H0L22.5 154Z" />
        <path className="trs-way trs-way-glow" d={EDGE} pathLength={100} />
        <path className="trs-way trs-way-glow trs-way-mid" d={EDGE} pathLength={100} />
        <path className="trs-way trs-way-glow trs-way-near" d={EDGE} pathLength={100} />
        <path className="trs-way" d={EDGE} pathLength={100} />
        <path className="trs-link" data-bed="" d={`M${places.map((p) => p.join(" ")).join("L")}`} />
        <path className="trs-link" d={`M${places.map((p) => p.join(" ")).join("L")}`} />
        {[[35.5, 154], [224.5, 33.6], [284.5, 154], [224.5, 274.5]].map(([x, y], i) => (
          <circle key={i} className="trs-dot" cx={x} cy={y} r={5.4} style={{ "--i": i } as CSSProperties} />
        ))}
      </svg>
      <strong className="trs-score" data-wait={box.score.pending ? "" : undefined}>
        {box.score.text}
      </strong>
      {box.parts.map((part, i) => {
        const place = places[Math.min(i, places.length - 1)]!;
        return (
          <div key={part.name} className="trs-part" style={{ left: place[0], top: place[1], "--i": i } as CSSProperties}>
            <span>{part.name}</span>
            <b {...boxFigure(part)} />
          </div>
        );
      })}
      <p className="trs-line">{box.line}</p>
      <button type="button" className="trs-go" onClick={box.button.onPress}>
        <span>{box.button.label}</span>
      </button>
    </div>
  );
}
