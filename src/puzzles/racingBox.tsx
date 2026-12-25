/**
 * Apex's performance box (signed, December 2026): trackside marker boards bolted to two steel posts. The score's board
 * carries the chequered plate; the stored parts' boards stand staggered under it, then the result line and the button.
 * The same boards won or lost.
 */
import "./racingBox.css";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { racingOutcome } from "@/lib/arcade/racing6End";
import type { RacingState } from "@/lib/arcade/racing";
import { storedTime } from "@/lib/arcade/storedTime";
import type { StoredRun } from "@/lib/roundEnd/storedRun";
import type { ArcadeRoundEnd } from "@/lib/roundEnd/types";
import { RACING6_FINISH_MS } from "@/lib/three/games/racing6Layout";

import { BoxVeil } from "./boxVeil";

export function RacingBox() {
  const box = usePerformanceBox();
  const figures = /^\d{1,3}$/.test(box.score.text);
  return (
    <>
      <BoxVeil still={box.still} />
      <section className="apex-box" data-still={box.still || undefined} aria-label="Trackside boards">
        <span className="apex-box-posts" aria-hidden="true">
          <i />
          <i />
        </span>
        <div className="apex-box-board apex-box-top">
          <i className="apex-box-flag" aria-hidden="true" />
          <b data-wait={figures ? undefined : ""}>{box.score.text}</b>
        </div>
        {box.parts.map((part, i) => (
          <p key={part.name} className="apex-box-board apex-box-part" data-side={i % 2 ? "left" : "right"}>
            <b data-words={part.value === null || undefined}>{part.text}</b>
            <span>{part.name}</span>
          </p>
        ))}
        <p className="apex-box-board apex-box-line">{box.line}</p>
        <button type="button" className="apex-box-go" onClick={box.button.onPress}>
          {box.button.label}
        </button>
      </section>
    </>
  );
}

/** The signed line, as far as the server stores it: the race's time, or the lap the clock ran out on. No place is stored. */
export function racingBoxLine(run: StoredRun): string | null {
  const time = storedTime(run, "Finish time"), far = /^(\d+)% of 2 laps$/.exec(run.line);
  if (time) return `Both laps · ${time}`;
  return far ? `Time ran out on lap ${Number(far[1]) >= 50 ? "two" : "one"}` : null;
}

/** The finish is drawn by the 3D view (racing6View.ts) and by the 2D renderer's own ending, on the race's own camera. */
export const racingRoundEnd: Omit<ArcadeRoundEnd<RacingState>, "kind"> = {
  outcome: racingOutcome,
  finishMs: { win: RACING6_FINISH_MS.win, loss: { clock: RACING6_FINISH_MS.clock, overtaken: RACING6_FINISH_MS.overtaken } },
  Box: RacingBox,
  line: racingBoxLine,
};
