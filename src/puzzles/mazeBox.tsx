/**
 * Labyrinth's performance box, the signed "garden sign" (Dec 2026): two shoots grow out of the hedge, lift a green garden
 * sign between them and come into bloom round its frame. Every figure comes from `usePerformanceBox()`; nothing is worked
 * out here.
 */
import { boxFigure, boxRow } from "@/components/puzzles/attention/boxFigure";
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
        <ellipse key={a} cy={-5.9} rx={3.9} ry={5.1} transform={`rotate(${a})`} fill={pink ? "#ff5f8a" : "#ffe27d"} />
      ))}
      <circle r={3.3} fill="#a3482a" />
      <circle cx={0.5} cy={-0.3} r={2.6} fill="#ffb83f" />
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
      <path d={`M13 ${h - 14}V${down(0.02)}L42 34`} fill="none" stroke="#7fb93f" strokeWidth={4.2} strokeLinecap="round" strokeLinejoin="round" />
      <path d={`M13.8 ${h - 14}V${down(0.02)}`} fill="none" stroke="#5a9334" strokeWidth={1.2} />
      {/* Two blades stand up behind the big flower. */}
      <path d="M26 36C25 24 30 12 34 6C37 14 37 24 36 34Z" fill="#3f9238" stroke="#1d4f22" strokeWidth={1.6} strokeLinejoin="round" />
      <path d="M32 34C34 26 38 18 42 14C43 20 42 28 40 34Z" fill="#5fae40" stroke="#1d4f22" strokeWidth={1.4} strokeLinejoin="round" />
      {[0.2, 0.6, 0.99].map((at) => (
        <ellipse key={at} cx={13} cy={down(at)} rx={11} ry={4.6} transform={`rotate(47 13 ${down(at)})`} fill="#6bb03a" />
      ))}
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
          <stop offset="0.5" stopColor="#f6cd84" />
          <stop offset="1" stopColor="#f0bd6c" />
        </linearGradient>
        <linearGradient id="maze-sign-green" x1="0.2" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor="#205c49" />
          <stop offset="0.55" stopColor="#134838" />
          <stop offset="1" stopColor="#0b3327" />
        </linearGradient>
        {/* Fine painted flecks and the boards' seams. */}
        <pattern id="maze-sign-grain" width="87" height="95" patternUnits="userSpaceOnUse">
          <path d="M0.5 0V95M34.5 0V95M61.5 0V95" stroke="#04140e" strokeOpacity={0.16} strokeWidth={1} />
          <path d="M21 10l1.3 0.4M7 38l2.3 1.0M65 21l1.6 0.5M16 11l1.0 1.1M71 75l2.0 0.4M27 59l1.9 1.1M75 9l1.7 0.9M44 17l1.5 0.3M80 81l1.6 0.5M77 54l2.2 1.0M44 39l1.7 0.6M15 29l2.1 0.2M5 59l1.1 0.7M41 33l2.4 0.4M36 20l1.7 0.5M31 70l1.2 0.8M77 10l0.7 0.4M65 58l1.0 0.5M16 43l0.7 0.9M76 89l1.9 1.2M3 28l2.3 1.0M35 88l1.7 1.0M26 19l1.4 0.3M33 89l1.2 0.2M5 17l2.0 0.6M25 10l2.4 0.6M18 6l0.7 0.4M58 15l0.7 0.7M22 93l0.8 0.7M66 39l2.4 0.7M21 39l0.7 0.6M22 83l2.1 0.7M4 24l1.0 0.4M20 81l0.9 0.3M79 53l2.4 0.6M77 61l2.0 0.9M43 10l1.0 1.1M77 86l1.2 0.9M68 60l2.1 0.7M56 64l1.1 1.1M81 8l2.3 1.2M57 5l2.2 0.3M82 62l0.7 0.4M54 53l1.9 1.1M19 1l2.3 0.2M75 12l2.1 1.0M75 52l2.2 0.4M57 31l2.2 1.0M41 49l0.6 0.2M51 46l2.2 0.8M13 34l2.0 0.7M2 78l2.1 0.3M47 36l2.0 0.5M21 46l2.3 0.3M11 58l2.2 0.7M37 80l2.0 0.3M75 19l1.1 1.0M36 74l0.9 1.1M16 15l1.5 0.5M47 84l1.9 0.2M27 51l1.5 0.9M42 8l1.0 1.0M31 72l2.4 0.8M58 57l1.2 1.1M40 85l1.2 1.1M67 57l1.4 0.3M66 34l1.8 0.3M8 14l2.1 0.4M77 35l1.6 0.6M53 10l1.3 1.1" stroke="#cfeedd" strokeOpacity={0.13} strokeWidth={0.8} strokeLinecap="round" />
        </pattern>
      </defs>
      <path d={arch(0)} fill="#5d3410" />
      <path d={arch(1)} fill="#d08a45" />
      <path d={arch(3)} fill="url(#maze-sign-wood)" />
      <path d={arch(5.2)} fill="#0a2a20" />
      <path d={arch(6.2)} fill="url(#maze-sign-green)" />
      <path d={arch(6.2)} fill="url(#maze-sign-grain)" />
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
            <li key={part.name} {...boxRow(part, box.stage)}>
              <span>{part.name}</span>
              <b>{boxFigure(part, box.stage)}</b>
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
