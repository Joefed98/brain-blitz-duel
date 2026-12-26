/**
 * Top Bins' performance box (signed, December 2026): the stadium's own scoreboard under two little floodlights, the
 * score in amber segments, two navy plates for the stored parts and one line under them. The same board won or lost.
 */
import "./freekickBox.css";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import type { ArcadeRoundEnd } from "@/lib/roundEnd/types";
import { fk8Outcome } from "@/lib/arcade/freekickV8.end";
import type { Fk8State } from "@/lib/arcade/freekickV8";

import { BoxVeil } from "./boxVeil";

/** The segments each figure lights: a top, b and c the right side, d the foot, e and f the left, g the middle. */
const LIT = ["abcdef", "bc", "abged", "abgcd", "fgbc", "afgcd", "afgedc", "abc", "abcdefg", "abcdfg"];
const BAR: Readonly<Record<string, string>> = {
  a: "M7 4 11 0H27L31 4 27 8H11Z",
  g: "M7 32 11 28H27L31 32 27 36H11Z",
  d: "M7 60 11 56H27L31 60 27 64H11Z",
  f: "M4 7 8 11V25L4 29 0 25V11Z",
  b: "M34 7 38 11V25L34 29 30 25V11Z",
  e: "M4 35 8 39V53L4 57 0 53V39Z",
  c: "M34 35 38 39V53L34 57 30 53V39Z",
};

function Figure({ n }: { n: string }) {
  const on = n === " " ? "" : LIT[Number(n)]!;
  return (
    <svg viewBox="-3 -3 44 70" className="fk-box-figure" aria-hidden="true">
      {Object.entries(BAR).map(([k, d]) => (
        <path key={k} d={d} data-on={on.includes(k) || undefined} />
      ))}
    </svg>
  );
}

function Lights() {
  return (
    <span className="fk-box-lights" aria-hidden="true">
      {Array.from({ length: 18 }, (_, i) => (
        <i key={i} />
      ))}
    </span>
  );
}

/** The signed plates' own words, from the stored counts ("10 goals", "1 top corner"); the part's name until they are in. */
function plate(name: string, stored: Readonly<Record<string, unknown>>): string {
  const n = name === "Goals" ? stored["goals"] : name === "Top corners" ? stored["corners"] : null;
  if (typeof n !== "number") return name;
  return `${n} ${name === "Goals" ? "goal" : "top corner"}${n === 1 ? "" : "s"}`;
}

export function FreekickBox() {
  const box = usePerformanceBox();
  const figures = /^\d{1,3}$/.test(box.score.text);
  return (
    <>
      <BoxVeil still={box.still} />
      <section className="fk-box" data-still={box.still || undefined} data-lost={box.outcome.result === "loss" || undefined} aria-label="Scoreboard">
        <div className="fk-box-masts" aria-hidden="true">
          <Lights />
          <Lights />
        </div>
        <div className="fk-box-board">
          <div className="fk-box-row">
            <div className="fk-box-score" role="img" aria-label={box.score.text}>
              {figures ? box.score.text.padStart(3, " ").split("").map((n, i) => <Figure key={i} n={n} />) : <span className="fk-box-wait">{box.score.text}</span>}
            </div>
            {box.parts.map((part) => (
              <p key={part.name} className="fk-box-part">
                <b data-words={part.value === null || undefined}>{part.text}</b>
                <span>{plate(part.name, box.stored)}</span>
              </p>
            ))}
          </div>
          <p className="fk-box-line">{box.line}</p>
        </div>
        <button type="button" className="fk-box-go" onClick={box.button.onPress}>
          {box.button.label}
        </button>
      </section>
    </>
  );
}

/** The finish is drawn by the stage's own renderers (freekick10View.ts, freekickV8.renderer.ts) on the kick's own camera. */
export const freekickRoundEnd: Omit<ArcadeRoundEnd<Fk8State>, "kind"> = {
  outcome: fk8Outcome,
  finishMs: { win: 3600, loss: { clock: 3000, save: 3200, woodwork: 3400 } },
  Box: FreekickBox,
};
