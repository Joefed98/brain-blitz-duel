/**
 * Chroma Lines' performance box (docs/build-dec-2026/, signed): glass tubes bent round the score, each part on a tube of
 * its own with a marble at both ends. Every figure is the shared hook's; nothing is worked out here.
 */
import { useId } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import type { FlowColour } from "@/lib/duel/types";

import { BoxFigure, boxTextSize } from "./boxKit";
import { CHROMA_HEX, ChromaPaints, Marble, chromaMix, tubePath } from "./chromaArt";
import "./chroma-box.css";

const ROWS: readonly FlowColour[] = ["YELLOW", "RED", "GREEN", "PURPLE"];

function Pipe({ id, colour, points, ends }: { id: string; colour: FlowColour; points: [number, number][]; ends: [number, number][] }) {
  const hex = CHROMA_HEX[colour], d = tubePath(points.map(([x, y]) => ({ x, y })), 3);
  return (
    <>
      <path d={d} stroke="#0b0e2c" strokeWidth="8.500" />
      <path d={d} stroke={hex} strokeWidth="6.500" />
      <path d={d} stroke={chromaMix(hex, 0.65)} strokeWidth="1.800" />
      {ends.map(([x, y]) => (
        <Marble key={`${x}`} id={id} colour={colour} x={x} y={y} r={9.5} />
      ))}
    </>
  );
}

export function ChromaBox() {
  const id = useId().replace(/[^A-Za-z0-9_-]/g, "");
  const { score, parts, line, button, still } = usePerformanceBox();
  const svg = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
  return (
    <div className="chroma-box" data-still={still ? "" : undefined}>
      <div className="chroma-box-top">
        <svg {...svg} width="166" height="70" viewBox="0 0 166 70">
          <ChromaPaints id={`${id}t`} colours={["TEAL", "PURPLE"]} />
          <Pipe id={`${id}t`} colour="TEAL" points={[[14, 54], [14, 6], [75, 6]]} ends={[[14, 56], [75, 6]]} />
          <Pipe id={`${id}t`} colour="PURPLE" points={[[92, 6], [152, 6], [152, 54]]} ends={[[92, 6], [152, 56]]} />
        </svg>
        <p data-words={score.shown === null ? "" : undefined}>{score.text}</p>
      </div>
      <div className="chroma-box-rows">
        {parts.map((part, i) => {
          const colour = ROWS[i % ROWS.length]!;
          return (
            <div key={part.name} className="chroma-box-row" data-turned={i % 2 ? "" : undefined} style={{ "--ink": colour === "RED" ? chromaMix(CHROMA_HEX.RED, 0.2) : CHROMA_HEX[colour] } as React.CSSProperties}>
              <svg {...svg} width="308" height="38" viewBox="0 0 308 38">
                <ChromaPaints id={`${id}${i}`} colours={[colour]} />
                <Pipe id={`${id}${i}`} colour={colour} points={[[14 + (i % 2) * 2, 12], [14 + (i % 2) * 2, 33], [282 + (i % 2) * 5, 33], [282 + (i % 2) * 5, 12]]} ends={[[14 + (i % 2) * 2, 10], [282 + (i % 2) * 5, 10]]} />
              </svg>
              <span style={{ fontSize: boxTextSize(part.name, 16, 20) }}>{part.name}</span>
              <b><BoxFigure part={part} /></b>
            </div>
          );
        })}
      </div>
      <div className="chroma-box-line">
        <svg {...svg} width="272" height="42" viewBox="0 0 272 42">
          <ChromaPaints id={`${id}l`} colours={["ORANGE", "TEAL"]} />
          <Pipe id={`${id}l`} colour="ORANGE" points={[[10, 8], [33, 8], [33, 36], [50, 36]]} ends={[[10, 8], [50, 36]]} />
          <Pipe id={`${id}l`} colour="TEAL" points={[[221, 36], [238, 36], [238, 8], [262, 8]]} ends={[[221, 36], [262, 8]]} />
        </svg>
        <p style={{ fontSize: boxTextSize(line, 15, 20) }}>{line}</p>
      </div>
      <div className="chroma-box-foot">
        <button type="button" onClick={button.onPress}>{button.label}</button>
      </div>
    </div>
  );
}
