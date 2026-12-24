/**
 * Labyrinth's performance box, the signed "garden sign" (Dec 2026): two shoots grow out of the hedge, lift a green garden
 * sign between them and come into bloom round its frame. Every figure comes from `usePerformanceBox()`; nothing is worked
 * out here.
 */
import { useEffect, useState } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import "./mazeBox.css";

const ARRIVE_MS = 850;
const W = 296;
const ROW = 27;

const PETALS = [0, 72, 144, 216, 288];
function Flower({ x, y, r, pink = false }: { x: number; y: number; r: number; pink?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${r / 10})`} className="sign-flower">
      {PETALS.map((a) => (
        <ellipse key={a} cy={-5.8} rx={4.6} ry={5.4} transform={`rotate(${a})`} fill={pink ? "#ff6d92" : "#ffe27d"} stroke={pink ? "#c42a58" : "#a8720f"} strokeWidth={1} />
      ))}
      <circle r={3} fill={pink ? "#ffd34d" : "#c8741b"} stroke={pink ? "#a8364e" : "#8a4c0c"} strokeWidth={0.8} />
    </g>
  );
}
function Leaf({ x, y, turn, size = 1 }: { x: number; y: number; turn: number; size?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
      <path d="M0 0C3 -9 12 -11 19 -6C15 2 6 5 0 0Z" fill="#6cae36" stroke="#2c6a22" strokeWidth={0.9} />
      <path d="M1 -0.6C7 -4 12 -5.4 17 -5.6" fill="none" stroke="#3f8428" strokeWidth={0.8} />
    </g>
  );
}

/** One of the two shoots that lift the sign. */
function Shoot({ pink }: { pink: boolean }) {
  return (
    <svg className="sign-shoot" data-side={pink ? "right" : "left"} viewBox="-24 -108 48 110" width={48} height={110} aria-hidden="true">
      <path d="M0 0C-3 -28 4 -52 0 -84" fill="none" stroke="#2f7426" strokeWidth={4} />
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <Leaf x={0} y={-6 - i * 20} turn={-14} size={1.05} />
          <g transform="scale(-1 1)">
            <Leaf x={0} y={-14 - i * 20} turn={-14} size={1.05} />
          </g>
        </g>
      ))}
      <g transform="scale(-1 1)">
        <Leaf x={0} y={-88} turn={-32} size={1.2} />
      </g>
      <Flower x={0} y={-80} r={15} pink={pink} />
    </svg>
  );
}

/** The sign's board, its arched frame and the vine round it, `h` px tall. */
function Board({ h }: { h: number }) {
  // The frame `i` px in from the sign's edge: a flat-shouldered arch over straight sides.
  const arch = (i: number) => `M${8 + i} ${h - i}Q${i} ${h - i} ${i} ${h - 8 - i}V${41 + i}Q${i} ${31 + i} ${11 + i} ${30 + i}Q${46 + i} ${30 + i} 76 ${17 + i * 0.8}Q${W / 2} ${-17 + i * 1.1} ${W - 76} ${17 + i * 0.8}Q${W - 46 - i} ${30 + i} ${W - 11 - i} ${30 + i}Q${W - i} ${31 + i} ${W - i} ${41 + i}V${h - 8 - i}Q${W - i} ${h - i} ${W - 8 - i} ${h - i}Z`;
  const down = (share: number) => 58 + (h - 84) * share;
  const side = (
    <>
      <path d={`M13 ${h - 22}C17 ${down(0.7)} 9 ${down(0.45)} 14 ${down(0.2)}C15 48 20 40 40 34`} fill="none" stroke="#5f9d3a" strokeWidth={2.4} />
      <Leaf x={32} y={30} turn={-66} size={1.25} />
      <Leaf x={20} y={down(0.24)} turn={-150} size={0.9} />
      <Leaf x={9} y={down(0.62)} turn={6} size={0.8} />
      <Leaf x={19} y={down(0.96)} turn={-150} size={0.95} />
      <Flower x={42} y={32} r={13.5} pink />
      <Flower x={62} y={26} r={9.5} />
      <Flower x={13} y={down(0.01)} r={10} />
      <Flower x={13} y={down(0.4)} r={11} pink />
      <Flower x={13} y={down(0.82)} r={11} />
    </>
  );
  return (
    <svg className="sign-board" viewBox={`0 0 ${W} ${h}`} width={W} height={h} aria-hidden="true">
      <defs>
        <linearGradient id="maze-sign-wood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe3a8" />
          <stop offset="0.5" stopColor="#e6a551" />
          <stop offset="1" stopColor="#c67a2c" />
        </linearGradient>
        <linearGradient id="maze-sign-green" x1="0.2" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor="#1f6247" />
          <stop offset="0.55" stopColor="#124a37" />
          <stop offset="1" stopColor="#0b3327" />
        </linearGradient>
        <pattern id="maze-sign-grain" width="23" height="31" patternUnits="userSpaceOnUse">
          <path d="M3 4v5M11 17v4M18 8v3M7 25v4M20 24v5" stroke="#ffffff" strokeOpacity={0.05} strokeWidth={1} />
        </pattern>
      </defs>
      <path d={arch(0)} fill="#5d3410" />
      <path d={arch(1)} fill="url(#maze-sign-wood)" />
      <path d={arch(4.4)} fill="#0a2a20" />
      <path d={arch(5.4)} fill="url(#maze-sign-green)" />
      <path d={arch(5.4)} fill="url(#maze-sign-grain)" />
      <g className="sign-bloom">
        {side}
        <g transform={`translate(${W} 0) scale(-1 1)`}>{side}</g>
      </g>
    </svg>
  );
}

export function MazeBox() {
  const box = usePerformanceBox();
  const [arrived, setArrived] = useState(box.still);
  useEffect(() => {
    if (arrived) return;
    const id = window.setTimeout(() => setArrived(true), ARRIVE_MS);
    return () => window.clearTimeout(id);
  }, [arrived]);
  const words = !/^[−-]?\d+$/.test(box.score.text);
  const counting = box.score.shown !== null && box.score.value !== null && box.score.shown !== box.score.value;
  const h = 270 + Math.max(0, box.parts.length - 3) * ROW;
  return (
    <div className="garden-sign" data-maze-box="" data-arriving={arrived ? undefined : ""} data-still={box.still ? "" : undefined} data-counting={counting ? "" : undefined} style={{ height: h }}>
      <Shoot pink={false} />
      <Shoot pink />
      <div className="sign-face">
        <Board h={h} />
        <strong data-words={words ? "" : undefined}>{box.score.text}</strong>
        <ul data-parts={box.parts.length}>
          {box.parts.map((part) => (
            <li key={part.name} data-empty={part.shown === null ? "" : undefined}>
              <span>{part.name}</span>
              <b>{part.shown === null ? "" : part.shown < 0 ? `−${Math.abs(part.shown)}` : part.shown}</b>
            </li>
          ))}
        </ul>
        <p>{box.line}</p>
        <button type="button" onClick={box.button.onPress}>
          <span>{box.button.label}</span>
        </button>
      </div>
    </div>
  );
}
