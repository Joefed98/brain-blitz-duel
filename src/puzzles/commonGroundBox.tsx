/**
 * Common Ground's performance box, the signed "matching disc" (Dec 2026): a third disc, teal with the gold rim, slides in
 * between the two on the table and the matched picture carries each figure into its socket. Every figure comes from
 * `usePerformanceBox()`; nothing is worked out here.
 */
import { boxFigure, boxRow } from "@/components/puzzles/attention/boxFigure";
import { useEffect, useState, type ReactNode } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import "./commonGroundBox.css";

/** The picture the two cards on the table share (the stage says which; display only). */
let matched: ReactNode = null;
export function showGroundMatch(art: ReactNode): void {
  matched = art;
}

const ARRIVE_MS = 820;
const LAMPS = 24;

export function GroundBoxView() {
  const box = usePerformanceBox();
  const [arrived, setArrived] = useState(box.still);
  useEffect(() => {
    if (arrived) return;
    const id = window.setTimeout(() => setArrived(true), ARRIVE_MS);
    return () => window.clearTimeout(id);
  }, [arrived]);
  const words = !/^[−-]?\d+$/.test(box.score.text);
  const art = (size: number) => (
    <svg viewBox="-50 -50 100 100" width={size} height={size} aria-hidden="true">
      {matched}
    </svg>
  );
  return (
    <div className="ground-box" data-ground-box="" data-arriving={arrived ? undefined : ""} data-still={box.still ? "" : undefined} data-parts={box.parts.length}>
      <svg className="ground-box-rim" viewBox="-150 -150 300 300" aria-hidden="true">
        <radialGradient id="ground-box-lamp">
          <stop offset="0.2" stopColor="#FFDC84" stopOpacity="0.8" />
          <stop offset="1" stopColor="#FFDC84" stopOpacity="0" />
        </radialGradient>
        {Array.from({ length: LAMPS }, (_, i) => {
          const a = (i / LAMPS) * 2 * Math.PI - Math.PI / 2;
          const [cx, cy] = [Math.cos(a) * 142.6, Math.sin(a) * 142.6];
          return (
            <g key={i}>
              <circle cx={cx} cy={cy} r={9} fill="url(#ground-box-lamp)" />
              <circle cx={cx} cy={cy} r={3} fill="#FFF3C4" stroke="#C08A3C" strokeWidth={1.2} />
            </g>
          );
        })}
      </svg>
      <span className="ground-box-match" aria-hidden="true">
        {art(132)}
      </span>
      <div className="ground-box-body">
        <strong data-words={words ? "" : undefined}>
          <span>{box.score.text}</span>
        </strong>
        <ul>
          {box.parts.map((part) => (
            <li key={part.name} {...boxRow(part, box.stage)}>
              {box.stage === "arriving" ? (
                art(38)
              ) : (
                <>
                  <span>{part.name}</span>
                  <b>{boxFigure(part, box.stage)}</b>
                </>
              )}
            </li>
          ))}
        </ul>
        <p>
          {box.line ? <i data-side="left">{art(22)}</i> : null}
          {box.line}
          {box.line ? <i data-side="right">{art(22)}</i> : null}
        </p>
        <button type="button" onClick={box.button.onPress}>
          {box.button.label}
        </button>
      </div>
    </div>
  );
}
