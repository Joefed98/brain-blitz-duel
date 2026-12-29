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
      <g className="chroma-box-pipe">
        <path pathLength="1" d={d} stroke="#0b0e2c" strokeWidth="9" />
        <path pathLength="1" d={d} stroke={chromaMix(hex, -0.1)} strokeWidth="7.200" />
        <path pathLength="1" d={d} stroke={hex} strokeWidth="5.500" />
        <path pathLength="1" d={d} stroke={chromaMix(hex, 0.85)} strokeWidth="1.900" />
      </g>
      {ends.map(([x, y]) => (
        <g key={`${x}`}>
          <circle cx={x} cy={y} r="16" fill={`url(#${id}-${colour}-glow)`} />
          <Marble id={id} colour={colour} x={x} y={y} r={9.5} />
        </g>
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
          <ChromaPaints id={`${id}t`} colours={["TEAL", "PURPLE"]} glow />
          <Pipe id={`${id}t`} colour="TEAL" points={[[14, 54], [14, 6], [75, 6]]} ends={[[14, 56], [75, 6]]} />
          <Pipe id={`${id}t`} colour="PURPLE" points={[[92, 6], [152, 6], [152, 54]]} ends={[[92, 6], [152, 56]]} />
        </svg>
        <p data-words={score.shown === null ? "" : undefined}>{score.text}</p>
      </div>
      <div className="chroma-box-rows">
        {parts.map((part, i) => {
          const colour = ROWS[i % ROWS.length]!;
          return (
            <div key={part.name} className="chroma-box-row" data-turned={i % 2 ? "" : undefined} style={{ "--i": i, "--ink": colour === "RED" ? chromaMix(CHROMA_HEX.RED, 0.2) : CHROMA_HEX[colour] } as React.CSSProperties}>
              <svg {...svg} className="chroma-box-tube" width="308" height="38" viewBox="0 0 308 38">
                <ChromaPaints id={`${id}${i}`} colours={[colour]} glow />
                <Pipe id={`${id}${i}`} colour={colour} points={[[14 + (i % 2) * 2, 12], [14 + (i % 2) * 2, 33], [282 + (i % 2) * 5, 33], [282 + (i % 2) * 5, 12]]} ends={[[14 + (i % 2) * 2, 10], [282 + (i % 2) * 5, 10]]} />
              </svg>
              <span className="box-fill" style={{ fontSize: boxTextSize(part.name, 16, 20) }}>{part.name}</span>
              <b className="box-fill"><BoxFigure part={part} /></b>
            </div>
          );
        })}
      </div>
      <div className="chroma-box-line">
        <svg {...svg} width="272" height="42" viewBox="0 0 272 42">
          <ChromaPaints id={`${id}l`} colours={["ORANGE", "TEAL"]} glow />
          <Pipe id={`${id}l`} colour="ORANGE" points={[[10, 8], [33, 8], [33, 36], [50, 36]]} ends={[[10, 8], [50, 36]]} />
          <Pipe id={`${id}l`} colour="TEAL" points={[[221, 36], [238, 36], [238, 8], [262, 8]]} ends={[[221, 36], [262, 8]]} />
        </svg>
        <p className="box-fill--line" style={{ fontSize: boxTextSize(line, 15.5, 20) }}>{line}</p>
      </div>
      <div className="chroma-box-foot">
        <button type="button" onClick={button.onPress}>{button.label}</button>
      </div>
    </div>
  );
}
