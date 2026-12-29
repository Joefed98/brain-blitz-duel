/**
 * Landing Lights' performance box, the signed "radar glass" (Dec 2026): a pane of teal radar glass on its dark ledge. The
 * scope sweeps large on arrival, then draws into the corner while a line of light runs down the pane and leaves each figure
 * behind it. Every figure comes from `usePerformanceBox()`; nothing is worked out here.
 */
import { boxFigure, boxRow } from "@/components/puzzles/attention/boxFigure";
import { useEffect, useState } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import "./landingBox.css";

const ARRIVE_MS = 900;
const CELLS = 10;
const RAYS = 40;

function Scope() {
  return (
    <svg className="radar-scope" viewBox="-51 -51 102 102" aria-hidden="true">
      <circle r={50} fill="#03191c" />
      <g className="radar-sweep">
        {Array.from({ length: RAYS }, (_, i) => {
          const wide = 78 / RAYS;
          const a = (n: number) => ((n * wide - 78) * Math.PI) / 180;
          return <path key={i} d={`M0 0L${49.5 * Math.cos(a(i))} ${49.5 * Math.sin(a(i))}A49.5 49.5 0 0 1 ${49.5 * Math.cos(a(i + 0.86))} ${49.5 * Math.sin(a(i + 0.86))}Z`} fill="#6fe8b4" opacity={0.1 + 0.86 * (i / RAYS) ** 0.8} />;
        })}
      </g>
      <g fill="none" stroke="#4fb795" strokeWidth={0.8}>
        <circle r={16.6} />
        <circle r={33.3} />
        <path d="M-50 0H50M-35.3 -35.3L35.3 35.3M-35.3 35.3L35.3 -35.3" opacity={0.55} />
      </g>
      <circle r={50} fill="none" stroke="#6fdcb2" strokeWidth={1.4} />
      <g className="radar-blips" fill="#c4ffe4">
        {[[-24, -25], [35, -9], [37, 0], [-15, 30]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={2} />)}
      </g>
      <path
        d="M17.8 0C17.8 -1.9 15.8 -3 12.6 -3L5.4 -3L-3.2 -15.4L-7.2 -15.4L-2.8 -3L-9.8 -3L-13.4 -7.8L-16.6 -7.8L-14.6 0L-16.6 7.8L-13.4 7.8L-9.8 3L-2.8 3L-7.2 15.4L-3.2 15.4L5.4 3L12.6 3C15.8 3 17.8 1.9 17.8 0Z"
        fill="#c9ffe9"
        transform="translate(9.5 -10.5) rotate(-56) scale(0.5)"
      />
    </svg>
  );
}

export function LandingBoxView() {
  const box = usePerformanceBox();
  const [arrived, setArrived] = useState(box.still);
  useEffect(() => {
    if (arrived) return;
    const id = window.setTimeout(() => setArrived(true), ARRIVE_MS);
    return () => window.clearTimeout(id);
  }, [arrived]);
  const words = !/^[−-]?\d+$/.test(box.score.text);
  const counted = box.parts.filter((p) => p.shown !== null).length;
  const counting = box.score.shown !== null && box.score.value !== null && box.score.shown !== box.score.value;
  return (
    <div className="radar-box" data-landing-box="" data-arriving={arrived ? undefined : ""} data-still={box.still ? "" : undefined} data-parts={box.parts.length} data-counting={counting ? "" : undefined}>
      <div className="radar-glass">
        <div className="radar-pane">
          <i className="radar-ticks" data-side="left" aria-hidden="true" />
          <i className="radar-ticks" data-side="right" aria-hidden="true" />
          <strong data-words={words ? "" : undefined}>{box.score.text}</strong>
          <Scope />
          <ul>
            {box.parts.map((part, i) => {
              const lit = part.shown !== null && part.max ? Math.round((CELLS * Math.max(0, part.shown)) / part.max) : 0;
              return (
                <li key={part.name} {...boxRow(part, box.stage)} data-last={i === counted - 1 ? "" : undefined}>
                  <span>{part.name}</span>
                  {part.max ? <em aria-hidden="true">{Array.from({ length: CELLS }, (_, n) => <i key={n} data-lit={n < lit ? "" : undefined} />)}</em> : <em />}
                  <b>{boxFigure(part, box.stage)}</b>
                </li>
              );
            })}
          </ul>
          <p>{box.line}</p>
          <button type="button" onClick={box.button.onPress}>
            <span>{box.button.label}</span>
          </button>
        </div>
      </div>
      <i className="radar-ledge" aria-hidden="true" />
    </div>
  );
}
