/**
 * Bomb Defusal's performance box, the signed "timer module" (Dec 2026): the case lets its timer module down, and each wire
 * plugged through it powers one part of the score. Every figure comes from `usePerformanceBox()`; nothing is worked out here.
 */
import { boxFigure, boxRow } from "@/components/puzzles/attention/boxFigure";
import { useEffect, useState } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import "./bombBox.css";

const ARRIVE_MS = 700;
const HEAD = 90;
const ROW = 27;
/** Fewer than three parts sit in the middle of the three rows' room. */
const PAD = [0, 27, 11, 0] as const;

/** Three tracks on the module's board, ending in lit pads. */
function Tracks({ flip = false }: { flip?: boolean }) {
  return (
    <svg className="module-tracks" data-side={flip ? "right" : "left"} viewBox="-14 0 58 70" width={58} height={70} aria-hidden="true">
      <g transform={flip ? "translate(30 0) scale(-1 1)" : undefined} fill="none" stroke="currentColor" strokeWidth={1.4}>
        <path d="M1 0V28.4L11 38.6V56M10.3 0V23L20 32.4V56M19.3 0V17L29 27V56" opacity={0.72} />
        {[11, 20, 29].map((x) => (
          <g key={x} fill="currentColor" stroke="none">
            <circle className="module-pad" cx={x} cy={56} r={2.6} fill="#e6fff6" />
          </g>
        ))}
      </g>
    </svg>
  );
}

/** A part's wire through the module: a brass plug at each side, and the slack where it goes under its name. */
function Wire() {
  const run = "M6.4 10H33C38 10 38 12.7 43 12.7H60M60 10H293.6";
  const plug = (
    <>
      <rect x={-4} y={3} width={15.6} height={14} rx={1.6} fill="#343c46" stroke="#0c0f14" />
      <path d="M-3 4H10.6" stroke="#76808d" strokeWidth={1.6} />
      <circle cx={5} cy={10} r={5} fill="#f0a83e" />
    </>
  );
  return (
    <svg className="module-wire" viewBox="-5 0 310 20" width={310} height={20} aria-hidden="true" fill="none">
      {plug}
      <g transform="translate(300 0) scale(-1 1)">{plug}</g>
      <path d={run} stroke="#07090d" strokeWidth={7.4} strokeLinecap="round" />
      <path d={run} stroke="var(--wire)" strokeWidth={4.8} strokeLinecap="round" />
      <path d={run} stroke="#fff" strokeOpacity={0.24} strokeWidth={1.4} transform="translate(0 -1.1)" />
    </svg>
  );
}

export function BombBox() {
  const box = usePerformanceBox();
  const [arrived, setArrived] = useState(box.still);
  useEffect(() => {
    if (arrived) return;
    const id = window.setTimeout(() => setArrived(true), ARRIVE_MS);
    return () => window.clearTimeout(id);
  }, [arrived]);
  const words = !/^[−-]?\d+$/.test(box.score.text);
  const counting = box.score.shown !== null && box.score.value !== null && box.score.shown !== box.score.value;
  const n = box.parts.length;
  const open = HEAD + ROW * Math.max(3, n) + 94;
  const h = box.still || (arrived && !counting) ? open : arrived ? HEAD + 2 + PAD[Math.min(3, n)]! + ROW * n : HEAD;
  return (
    <div className="timer-module" data-bomb-box="" data-result={box.outcome.result} data-still={box.still ? "" : undefined} data-counting={counting ? "" : undefined} style={{ height: open }}>
      <div className="module-case" style={{ height: h }}>
        <i className="module-clip" data-side="left" />
        <i className="module-clip" data-side="right" />
        <i className="module-gutter" />
        <div className="module-face">
          <div className="module-head">
            <Tracks />
            <Tracks flip />
            <strong data-words={words ? "" : undefined}>{box.score.text}</strong>
          </div>
          <ul style={{ paddingTop: PAD[Math.min(3, n)], minHeight: ROW * 3 }}>
            {box.parts.map((part, i) => (
              <li key={part.name} data-wire={i % 4} {...boxRow(part, box.stage)}>
                <Wire />
                <i />
                <span>
                  <em>{part.name}</em>
                </span>
                <b>{boxFigure(part, box.stage)}</b>
              </li>
            ))}
          </ul>
          <p>{box.line}</p>
          <button type="button" onClick={box.button.onPress}>
            <span>{box.button.label}</span>
          </button>
        </div>
        <i className="module-hazard" />
        {["tl", "tr", "bl", "br"].map((c) => (
          <i key={c} className="module-screw" data-at={c} />
        ))}
      </div>
    </div>
  );
}
