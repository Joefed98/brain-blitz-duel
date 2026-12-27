/**
 * Hundred Metres' signed December 2026 words and performance box (docs/build-dec-2026): the metres run, the finish's
 * figures and the trackside flip board that swings up on its axle. Imported by sprint.tsx (and its pictures) alone.
 */
import type { CSSProperties } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { boxRows, type PartWords } from "./speedBoxParts";
import "@/polish-speed/sprint-look.css";

/** Bold white on the night sky: how far he has run. */
export function SprintDistance({ metres }: { metres: number }) {
  return (
    <div className="spl-metres" data-play-count="">
      {metres} m
    </div>
  );
}

/** A win's saving at the tape, below his feet; a loss's metres still to run, over the stands. */
export function SprintFinishWords({ won, dip, short, now }: { won: boolean; dip: string | null; short: number; /** No entrance (reduced motion, the box is up, or a picture). */ now: boolean }) {
  if (won) return dip ? <div className="spl-dip" data-sprint-dip="" data-now={now || undefined}>−{dip} s</div> : null;
  return (
    <div className="spl-short" data-now={now || undefined}>
      <b>{short} m</b>
      <span>to the line</span>
    </div>
  );
}

const TICKS = Array.from({ length: 16 }, (_, i) => i);

/**
 * The picture's names for the stored parts: a finish's, or the credit for the distance. The picture splits the hurdles from
 * the rhythm; the server stores the two as one figure, so they share a row.
 */
const SPRINT_PARTS: PartWords = [["Finish", "Finish"], ["Speed", "Adjusted time"], ["Clean", "Hurdles and rhythm"], ["Finishing order", "Finishing order"], ["Progress", "Distance"]];

/** The performance box: a flip board on the axle across the track. It arrives edge on and swings up to face you. */
export function SprintBox() {
  const box = usePerformanceBox();
  const settled = box.still || box.stage === "ready";
  const rows = boxRows(box, SPRINT_PARTS);
  const digits = /^\d{1,3}$/.test(box.score.text) ? box.score.text.padStart(3, settled ? " " : "0") : null;
  const done = box.score.value ? Math.round((16 * (box.score.shown ?? 0)) / box.score.value) : 16;
  return (
    <section className="spl-box" data-still={box.still || undefined} data-ready={box.stage === "ready" || undefined} data-result={box.outcome.result} aria-label="Your round">
      <i className="spl-axle" aria-hidden="true" />
      {box.still ? null : <div className="spl-edge" aria-hidden="true"><i /><i /><i /></div>}
      <div className="spl-board">
        <i className="spl-clamp" data-side="left" aria-hidden="true" />
        <i className="spl-clamp" data-side="right" aria-hidden="true" />
        {["tl", "tr", "bl", "br"].map((at) => <i key={at} className="spl-screw" data-at={at} aria-hidden="true" />)}
        <div className="spl-face">
          <strong className="spl-score" aria-label={box.score.text}>
            {digits ? [...digits].map((d, i) => <span key={i} aria-hidden="true">{d === " " ? "" : d}</span>) : <em>{box.score.text}</em>}
          </strong>
          <ul className="spl-rows" data-count={rows.length}>
            {rows.map((row, i) => (
              <li key={row.key} style={{ "--i": i } as CSSProperties}>
                <span>{row.name}</span>
                <b>{row.text}</b>
              </li>
            ))}
          </ul>
          <p className="spl-line">{box.line}</p>
          {settled ? null : <div className="spl-ticks" aria-hidden="true">{TICKS.map((i) => <i key={i} data-on={i < done || undefined} />)}</div>}
          <button type="button" className="spl-button" onClick={box.button.onPress}>{box.button.label}</button>
        </div>
      </div>
    </section>
  );
}
