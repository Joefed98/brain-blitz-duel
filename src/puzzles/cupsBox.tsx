/**
 * Three Cups' performance box, the signed "Footlit slate" (Dec 2026): a copper-framed slate with footlights along its lower
 * edge, hooked in from the side by a cane. Each stored part stands in a cup's own outline, and the run's twelve shuffles
 * stand as lamps either side of the score. Every figure comes from `usePerformanceBox()`; nothing is worked out here.
 */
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

/** The copper frame, the slate's chalk marks and its footlights (298 × 264). */
function SlateArt() {
  return (
    <svg className="cups-slate-art" viewBox="0 0 298 264" aria-hidden="true">
      <defs>
        <linearGradient id="cups-slate-face" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#31244C" />
          <stop offset="0.55" stopColor="#26173A" />
          <stop offset="1" stopColor="#221232" />
        </linearGradient>
        <linearGradient id="cups-slate-copper" x1="0" y1="0" x2="1" y2="0.12">
          <stop offset="0" stopColor="#8E4A2C" />
          <stop offset="0.5" stopColor="#D98144" />
          <stop offset="1" stopColor="#7A3A28" />
        </linearGradient>
        <radialGradient id="cups-slate-foot">
          <stop offset="0" stopColor="#FFE6B8" stopOpacity="0.95" />
          <stop offset="0.35" stopColor="#FF9A4A" stopOpacity="0.55" />
          <stop offset="1" stopColor="#FF8A3A" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="0.5" y="0.5" width="297" height="263" rx="4" fill="url(#cups-slate-copper)" stroke="#3A1620" />
      <rect x="3" y="3" width="292" height="258" rx="2.5" fill="none" stroke="#F0A868" strokeOpacity="0.8" strokeWidth="0.9" />
      <rect x="5" y="5" width="288" height="254" rx="2" fill="none" stroke="#5A2820" strokeOpacity="0.8" strokeWidth="1.2" />
      <rect x="6.8" y="6.8" width="284.4" height="250.4" rx="1.5" fill="none" stroke="#E08C50" strokeOpacity="0.75" strokeWidth="0.9" />
      <rect x="8.6" y="8.6" width="280.8" height="246.8" fill="none" stroke="#5A2222" strokeWidth="1.4" />
      <rect x="10.8" y="10.8" width="276.4" height="242.4" fill="url(#cups-slate-face)" />
      <g stroke="#8E84C0" strokeOpacity="0.13" strokeWidth="1.2" strokeLinecap="round">
        {Array.from({ length: 15 }, (_, i) => (
          <path key={i} d={`M${20 + ((i * 37) % 60)} ${20 + i * 9.6}l${120 + ((i * 53) % 90)} ${15 + (i % 4)}`} />
        ))}
      </g>
      <g fill="#C8BCE8" fillOpacity="0.2">
        {Array.from({ length: 90 }, (_, i) => (
          <circle key={i} cx={14 + ((i * 97) % 270)} cy={14 + ((i * 61 + (i % 7) * 13) % 236)} r={0.4 + (i % 3) * 0.14} />
        ))}
      </g>
      {[
        [5.8, 5.8],
        [292.2, 5.8],
        [5.8, 258.2],
        [292.2, 258.2],
      ].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r="2" fill="#FFD879" />
      ))}
      {Array.from({ length: 13 }, (_, i) => {
        const x = 35 + i * 19;
        const y = 258.6 - ((i - 6) / 6) ** 2 * 5;
        return (
          <g key={i}>
            <circle cx={x} cy={y} r="7.5" fill="url(#cups-slate-foot)" />
            <circle cx={x} cy={y} r="1.7" fill="#FFF4DC" />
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

const figure = (n: number | null) => (n === null ? "" : n < 0 ? `−${Math.abs(n)}` : `${n}`);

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
              <span className="cups-slate-cup" data-empty={part.shown === null ? "" : undefined}>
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
                <b>{figure(part.shown)}</b>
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
