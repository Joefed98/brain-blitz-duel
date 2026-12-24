/**
 * Three Cups' performance box, the signed "Footlit slate" (Dec 2026): a copper-framed slate with footlights along its lower
 * edge, hooked in from the side by a cane. Each stored part stands in a cup's own outline, and the run's twelve shuffles
 * stand as lamps either side of the score. Every figure comes from `usePerformanceBox()`; nothing is worked out here.
 */
import { boxFigure, boxRow } from "@/components/puzzles/attention/boxFigure";
import { useEffect, useState } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import "./cupsBox.css";

/** The run the slate's lamps repeat: which shuffles were won (display only; the stage writes it as the run is drawn). */
let run: readonly boolean[] = [];
let runOf = 12;
export function showCupsRun(won: readonly boolean[], of: number): void {
  run = won;
  runOf = of;
}

/** The slate slides in for this long (ms) before its figures take their places. */
const ARRIVE_MS = 720;

function Lamps({ from, to }: { from: number; to: number }) {
  return (
    <span className="cups-slate-lamps" aria-hidden="true">
      {Array.from({ length: to - from }, (_, i) => {
        const won = run[from + i];
        return <i key={i} data-lamp={won === undefined ? "open" : won ? "won" : "missed"} />;
      })}
    </span>
  );
}

/** The copper frame, the slate's chalk marks and its footlights (300 × 266). */
function SlateArt() {
  return (
    <svg className="cups-slate-art" viewBox="0 0 300 266" aria-hidden="true">
      <defs>
        <linearGradient id="cups-slate-face" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#31244C" />
          <stop offset="0.55" stopColor="#26173A" />
          <stop offset="1" stopColor="#221232" />
        </linearGradient>
        {/* Two coppers, lit along the lower left as in the signed picture: the ridges and the grooves between them. */}
        <linearGradient id="cups-slate-copper" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8A5540" />
          <stop offset="0.11" stopColor="#965F46" />
          <stop offset="0.26" stopColor="#CB8553" />
          <stop offset="0.43" stopColor="#E3965A" />
          <stop offset="0.65" stopColor="#B67F5E" />
          <stop offset="0.76" stopColor="#925947" />
          <stop offset="1" stopColor="#8A5040" />
        </linearGradient>
        <linearGradient id="cups-slate-groove" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0.1" stopColor="#73382A" />
          <stop offset="0.26" stopColor="#985434" />
          <stop offset="0.43" stopColor="#A75E38" />
          <stop offset="0.65" stopColor="#8E533F" />
          <stop offset="0.78" stopColor="#6F332B" />
        </linearGradient>
        <radialGradient id="cups-slate-foot">
          <stop offset="0" stopColor="#FFDF9A" stopOpacity="0.95" />
          <stop offset="0.35" stopColor="#F2A052" stopOpacity="0.45" />
          <stop offset="1" stopColor="#FF8A3A" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="300" height="266" rx="4" fill="url(#cups-slate-groove)" />
      <g fill="none" stroke="url(#cups-slate-copper)">
        <rect x="1.5" y="1.5" width="297" height="263" rx="3" strokeWidth="3" />
        <rect x="0.5" y="0.5" width="299" height="265" rx="3.6" stroke="#4A1E1A" strokeOpacity="0.55" />
        <rect x="6" y="6" width="288" height="254" strokeWidth="2" />
        <rect x="10" y="10" width="280" height="246" strokeWidth="2" />
      </g>
      <rect x="11" y="11" width="278" height="244" fill="url(#cups-slate-face)" />
      <g stroke="#8E84C0" strokeOpacity="0.09" strokeWidth="2.4" strokeLinecap="round">
        {Array.from({ length: 15 }, (_, i) => (
          <path key={i} d={`M${20 + ((i * 37) % 60)} ${20 + i * 9.6}l${120 + ((i * 53) % 90)} ${15 + (i % 4)}`} />
        ))}
      </g>
      <g fill="#C8BCE8" fillOpacity="0.2">
        {Array.from({ length: 330 }, (_, i) => (
          <circle key={i} cx={13 + ((i * 97.3) % 274)} cy={13 + ((i * 61.7 + (i % 7) * 13) % 240)} r={0.4 + (i % 3) * 0.14} />
        ))}
      </g>
      {[
        [6, 6],
        [294, 6],
        [6, 260],
        [294, 260],
      ].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r="1.9" fill="#FFD566" />
      ))}
      {Array.from({ length: 13 }, (_, i) => {
        const x = 36 + i * 19;
        const y = 261 - ((i - 6) / 6) ** 2 * 5;
        return (
          <g key={i}>
            <circle cx={x} cy={y} r="7.5" fill="url(#cups-slate-foot)" />
            <circle cx={x} cy={y} r="1.5" fill="#FFE9B0" />
          </g>
        );
      })}
    </svg>
  );
}

/** The hooked cane that draws the slate in, then lets go. */
function Cane() {
  const line = "M308 47H214C196 47 194 22 206 4";
  return (
    <svg className="cups-slate-cane" viewBox="0 0 310 60" aria-hidden="true">
      <path d={line} fill="none" stroke="#3A1620" strokeWidth="7.4" strokeLinecap="round" />
      <path d={line} fill="none" stroke="#C9873E" strokeWidth="5" strokeLinecap="round" />
      <path d={line} fill="none" stroke="#FFE3A0" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}


export function CupsBox() {
  const box = usePerformanceBox();
  const [arrived, setArrived] = useState(box.still);
  useEffect(() => {
    if (arrived) return;
    const id = window.setTimeout(() => setArrived(true), ARRIVE_MS);
    return () => window.clearTimeout(id);
  }, [arrived]);
  const half = Math.ceil(runOf / 2);
  const words = !/^[−-]?\d+$/.test(box.score.text);
  return (
    <div className="cups-slate" data-cups-box="" data-arriving={arrived ? undefined : ""} data-still={box.still ? "" : undefined} data-outcome={box.outcome.result}>
      <Cane />
      <div className="cups-slate-board">
        <SlateArt />
        <div className="cups-slate-score">
          <Lamps from={0} to={half} />
          <strong data-words={words ? "" : undefined}>{box.score.text}</strong>
          <Lamps from={half} to={runOf} />
          <svg className="cups-slate-cups" viewBox="0 0 86 36" aria-hidden="true">
            <g fill="none" stroke="#FFE39A" strokeWidth="1.5" strokeLinejoin="round">
              {[0, 31, 62].map((x) => (
                <path key={x} d={`M${x + 4} 1.5h14.5l3.6 24h-21.8zM${x + 1.6} 20.6h20`} />
              ))}
            </g>
            <circle cx="42.5" cy="31.6" r="3.4" fill="#FFD36A" />
          </svg>
        </div>
        <ul className="cups-slate-parts">
          {box.parts.map((part) => (
            <li key={part.name}>
              <span className="cups-slate-cup" {...boxRow(part, box.stage)}>
                <svg viewBox="0 0 76 36" preserveAspectRatio="none" aria-hidden="true">
                  <defs>
                    <linearGradient id="cups-slate-silver" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0" stopColor="#5B5078" />
                      <stop offset="0.32" stopColor="#837A98" />
                      <stop offset="0.7" stopColor="#4A3F66" />
                      <stop offset="1" stopColor="#2A1D44" />
                    </linearGradient>
                  </defs>
                  <path d="M7 1.2h62l6 33.6H1z" fill="url(#cups-slate-silver)" stroke="#FFF6E4" strokeWidth="1.4" strokeLinejoin="round" />
                  <path d="M2.4 30h71.2" stroke="#B9AFCB" strokeWidth="1.1" />
                </svg>
                <b>{boxFigure(part, box.stage)}</b>
              </span>
              <span className="cups-slate-name">{part.name}</span>
            </li>
          ))}
        </ul>
        <p className="cups-slate-line">{box.line}</p>
        <button type="button" className="cups-slate-go" onClick={box.button.onPress}>
          {box.button.label}
        </button>
      </div>
    </div>
  );
}
