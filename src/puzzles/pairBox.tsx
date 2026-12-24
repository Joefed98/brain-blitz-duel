/**
 * Matchmaker's performance box, the signed enamel tile (Dec 2026): one of the table's plum cards lifts off the grid, grows
 * and stands as a single piece of patterned enamel, the round's last picture in its medallion. Every figure comes from
 * `usePerformanceBox()`; nothing is worked out here.
 */
import { boxFigure, boxRow } from "@/components/puzzles/attention/boxFigure";
import { useEffect, useState, type ReactNode } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import "./pairBox.css";

/** The medallion's picture: the last pair found, or one never found (the stage says which; display only). */
let medallion: ReactNode = null;
export function showPairMedallion(art: ReactNode): void {
  medallion = art;
}

const ARRIVE_MS = 860;

export function PairBox() {
  const box = usePerformanceBox();
  const [arrived, setArrived] = useState(box.still);
  useEffect(() => {
    if (arrived) return;
    const id = window.setTimeout(() => setArrived(true), ARRIVE_MS);
    return () => window.clearTimeout(id);
  }, [arrived]);
  const words = !/^[−-]?\d+$/.test(box.score.text);
  return (
    <div className="pair-tile" data-pair-box="" data-arriving={arrived ? undefined : ""} data-still={box.still ? "" : undefined} data-outcome={box.outcome.result}>
      <div className="pair-tile-body">
        <div className="pair-tile-head">
          <span className="pair-tile-medal">{medallion}</span>
          <strong data-words={words ? "" : undefined}>{box.score.text}</strong>
        </div>
        <ul>
          {box.parts.map((part) => (
            <li key={part.name} {...boxRow(part, box.stage)}>
              <span>{part.name}</span>
              <b>{boxFigure(part, box.stage)}</b>
            </li>
          ))}
        </ul>
        <p>{box.line}</p>
        <button type="button" onClick={box.button.onPress}>
          {box.button.label}
        </button>
      </div>
      <span className="pair-tile-card" aria-hidden="true">
        <span className="pair-tile-medal">{medallion}</span>
      </span>
    </div>
  );
}
