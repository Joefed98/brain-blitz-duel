/**
 * Pull!'s performance box (signed, December 2026): the range's scoreboard rises from between the trap houses, its strip
 * lamps come on, and a pip lights for each clay hit. Every figure is usePerformanceBox()'s.
 */
import { useBoxCounting } from "@/components/puzzles/boxCounting";
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

/** The stored parts in the signed picture's words, and its order. */
const PARTS: readonly (readonly [stored: string, shown: string])[] = [["Clays", "Clays hit"], ["Reactions", "Reaction"], ["Accuracy", "Accuracy"]];

/** The clays this round dealt (a level has its own number), told by the stage the box stands over. */
export const pullRound = { clays: 25 };

export function PullBox() {
  const box = usePerformanceBox();
  const counting = useBoxCounting(box);
  const parts = PARTS.map(([stored, shown]) => ({ shown, part: box.parts.find((p) => p.name === stored) }));
  const clays = parts[0]?.part, lit = clays?.shown && clays.max ? Math.round((clays.shown / clays.max) * pullRound.clays) : 0;
  return (
    <div className="pull-box" data-still={box.still ? "" : undefined} data-counting={counting ? "" : undefined} data-result={box.outcome.result}>
      <i className="pull-post" aria-hidden="true" /><i className="pull-post is-right" aria-hidden="true" />
      <div className="pull-board">
        <div className="pull-slats">
          <i className="pull-lamp" aria-hidden="true" /><i className="pull-lamp is-right" aria-hidden="true" />
          <strong className="pull-score" data-words={box.score.shown === null ? "" : undefined}>{box.score.text}</strong>
          <div className="pull-parts">
            {parts.map(({ shown, part }) => <span key={shown}><b data-words={part?.value === null ? "" : undefined}>{part?.text ?? ""}</b>{shown}</span>)}
          </div>
          <div className="pull-pips" data-many={pullRound.clays > 25 ? "" : undefined} aria-hidden="true">
            {Array.from({ length: pullRound.clays }, (_, i) => <i key={i} data-lit={i < lit ? "" : undefined} />)}
          </div>
          <p className="pull-line">{box.line}</p>
          <button type="button" className="pull-button" onClick={box.button.onPress}>{box.button.label}</button>
        </div>
      </div>
      <svg className="pull-roof" viewBox="0 0 330 46" aria-hidden="true">
        <path d="M2 45.5V37L165 3l163 34v8.500L165 13Z" fill="#772f2a" /><path d="M0 36.5 165 0l165 36.5-1 3.500L165 4.2 1 40Z" fill="#ffb866" />
      </svg>
    </div>
  );
}
