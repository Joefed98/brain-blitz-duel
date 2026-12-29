/**
 * Slipstream's performance box (signed, December 2026): the judges' photo-finish screen. The strip at the top is the
 * picture taken on the line, over its ruler; under it the score, a row for each stored part, the result line, and the
 * button in the screen's own foot. The same screen won or lost.
 */
import "./slipstreamBox.css";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import type { SlipstreamState } from "@/lib/arcade/slipstream";
import { SLIPSTREAM2_FINISH_MS, slipstreamOutcome } from "@/lib/arcade/slipstream2End";
import { storedTime } from "@/lib/arcade/storedTime";
import type { StoredRun } from "@/lib/roundEnd/storedRun";
import type { ArcadeRoundEnd } from "@/lib/roundEnd/types";

import { BoxVeil } from "./boxVeil";

/** The stored parts the score is made of. A race nobody rode is stored as 0 with the ride's own parts beside it: figures the score never counted are left out. */
export const slipstreamBoxParts = <P extends { value: number | null }>(score: number | null, parts: readonly P[]): readonly P[] =>
  score === 0 && parts.some((p) => (p.value ?? 0) > 0) ? [] : parts;

export function SlipstreamBox() {
  const box = usePerformanceBox();
  const figures = /^\d{1,3}$/.test(box.score.text), end = box.outcome.result === "win" ? "win" : box.outcome.cause === "clock" ? "clock" : "out";
  const parts = slipstreamBoxParts(box.score.value, box.parts);
  return (
    <>
      <BoxVeil still={box.still} />
      <section className="ss-box" data-still={box.still || undefined} aria-label="Photo finish">
        <div className="ss-box-screen">
          <span className="ss-box-frame" aria-hidden="true" />
          <span className="ss-box-photo" data-end={end} aria-hidden="true" />
          <span className="ss-box-ruler" aria-hidden="true" />
          <div className="ss-box-read">
            <b className="ss-box-score" data-wait={figures ? undefined : ""}>
              {box.score.text}
            </b>
            {parts.length > 0 && (
              <div className="ss-box-parts">
                {parts.map((part) => (
                  <p key={part.name}>
                    <span>{part.name}</span>
                    <b data-words={part.value === null || undefined}>{part.text}</b>
                  </p>
                ))}
              </div>
            )}
          </div>
          <p className="ss-box-line">{box.line}</p>
        </div>
        <div className="ss-box-foot">
          <button type="button" className="ss-box-go" onClick={box.button.onPress}>
            {box.button.label}
          </button>
        </div>
      </section>
    </>
  );
}

const PLACE = ["", "1st", "2nd", "3rd", "4th", "5th", "6th"];
/** The signed line from the stored place and time: "Outsprinted" only where the race was lost at the line. */
export function slipstreamBoxLine(run: StoredRun): string | null {
  const { finished, place } = run.extra, time = storedTime(run, "Finish time"), at = PLACE[Number(place)];
  if (finished !== true || !at) return null;
  return `${place !== 1 && run.score < 150 ? "Outsprinted" : `${at} place`}${time ? ` · ${time}` : ""}`;
}

/** The finish is drawn by the 3D view (slipstreamDayView.ts) and by the 2D renderer's own ending, on the race's own camera. */
export const slipstreamRoundEnd: Omit<ArcadeRoundEnd<SlipstreamState>, "kind"> = {
  outcome: slipstreamOutcome,
  finishMs: { win: SLIPSTREAM2_FINISH_MS.win, loss: { clock: SLIPSTREAM2_FINISH_MS.clock, outsprinted: SLIPSTREAM2_FINISH_MS.outsprinted } },
  Box: SlipstreamBox,
  line: slipstreamBoxLine,
};
