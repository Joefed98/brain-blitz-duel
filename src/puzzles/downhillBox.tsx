/**
 * Downhill's performance box (signed, December 2026): the snow-capped finish gantry. Its navy board holds the score and
 * two rows of little gate flags: the course's own gates, lit for each one taken clean (downhillRev 4), or lit as far down the
 * course as the stored finish part says on the older stamps; a pennant hangs from it for
 * each stored part, then the result line and the button between its striped posts. The same gantry won or lost.
 */
import "./downhillBox.css";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import type { DownhillState } from "@/lib/arcade/downhill";
import { downhillOutcome, DOWNHILL3_FINISH_MS } from "@/lib/arcade/downhill3End";
import { storedTime } from "@/lib/arcade/storedTime";
import type { StoredRun } from "@/lib/roundEnd/storedRun";
import type { ArcadeRoundEnd } from "@/lib/roundEnd/types";

import { BoxVeil } from "./boxVeil";

const FLAGS = 26;

/** A ledge of snow with its icicles, `w` wide: the same every time. */
function ledge(w: number, high: number, drip: number): { snow: string; ice: string } {
  const at = (i: number, k: number) => {
    const v = Math.sin((i + 1) * k) * 4375.85;
    return v - Math.floor(v);
  };
  const n = Math.round(w / 9), top: string[] = [], ice: string[] = [];
  for (let i = 0; i <= n; i++) top.push(`${((i / n) * w).toFixed(1)} ${(high * (0.15 + 0.6 * at(i, 7.31))).toFixed(1)}`);
  for (let x = 4, i = 0; x < w - 5; i++) {
    const r = 1.4 + at(i, 3.7) * 1.8, l = drip * (0.25 + 0.75 * at(i, 9.13) ** 2);
    ice.push(`M${x.toFixed(1)} ${high - 1}h${(r * 2).toFixed(1)}l${(-r).toFixed(1)} ${l.toFixed(1)}z`);
    x += r * 2 + 1 + at(i, 5.9) * 6;
  }
  return { snow: `M0 ${high}L${top.join("L")}L${w} ${high}z`, ice: ice.join("") };
}
const CAP = ledge(248, 14, 22), FOOT = ledge(44, 13, 13);
function Snow({ of, w, h, name }: { of: { snow: string; ice: string }; w: number; h: number; name: string }) {
  return (
    <svg className={name} width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <path className="dh-box-ice" d={of.ice} />
      <path className="dh-box-snow" d={of.snow} />
    </svg>
  );
}

export function DownhillBox() {
  const box = usePerformanceBox();
  const figures = /^\d{1,3}$/.test(box.score.text);
  // The part the flags stand for: the clean gates where they pay, else the course.
  const part = box.parts.find((p) => p.name === "Clean gates") ?? box.parts[0];
  const way = Number(part?.shown ?? 0), most = part?.max ?? 150, lit = Number.isFinite(way) ? Math.round((FLAGS * Math.max(0, Math.min(most, way))) / most) : 0;
  return (
    <>
      <BoxVeil still={box.still} />
      <section className="dh-box" data-still={box.still || undefined} aria-label="Finish gantry">
        <span className="dh-box-post" aria-hidden="true" />
        <span className="dh-box-post" data-side="right" aria-hidden="true" />
        <Snow of={FOOT} w={44} h={27} name="dh-box-foot" />
        <Snow of={FOOT} w={44} h={27} name="dh-box-foot dh-box-foot-right" />
        <div className="dh-box-beam">
          <div className="dh-box-board">
            <b data-wait={figures ? undefined : ""}>{box.score.text}</b>
            <span className="dh-box-flags" aria-hidden="true">
              {Array.from({ length: FLAGS }, (_, i) => (
                <i key={i} data-lit={i < lit || undefined} />
              ))}
            </span>
          </div>
          <Snow of={CAP} w={248} h={38} name="dh-box-cap" />
        </div>
        <div className="dh-box-parts">
          {box.parts.map((part) => (
            <p key={part.name} className="dh-box-part">
              <b data-words={part.value === null || undefined}>{part.text}</b>
              <span>{part.name}</span>
            </p>
          ))}
        </div>
        <p className="dh-box-line">{box.line}</p>
        <button type="button" className="dh-box-go" onClick={box.button.onPress}>
          {box.button.label}
        </button>
      </section>
    </>
  );
}

/** The signed line, as far as the server stores it: the time, a missed gate, or the clock. No place is stored. */
export function downhillBoxLine(run: StoredRun): string | null {
  const { finished, missed } = run.extra, time = storedTime(run, "Time");
  if (finished === false) return "Time ran out on the slope";
  if (!time || typeof missed !== "number") return null;
  return missed ? `${missed === 1 ? "Missed gate" : `${missed} missed gates`} · ${time} adjusted` : `Finished · ${time}`;
}

/** The finish is drawn by the 3D view (downhillMtnView.ts) and by the 2D renderer's own ending, on the run's own camera. */
export const downhillRoundEnd: Omit<ArcadeRoundEnd<DownhillState>, "kind"> = {
  outcome: downhillOutcome,
  finishMs: { win: DOWNHILL3_FINISH_MS.win, loss: { clock: DOWNHILL3_FINISH_MS.clock, penalty: DOWNHILL3_FINISH_MS.penalty, slower: DOWNHILL3_FINISH_MS.slower } },
  Box: DownhillBox,
  line: downhillBoxLine,
};
