/**
 * Island Link's performance box: the harbour notice board (signed December 2026). Five planks hang on two ropes from the
 * top of the screen: the round score between two anchors, a plank a part, the result, and the Continue plate. It swings in
 * and settles. Every figure is the stored one from usePerformanceBox(); the same board for a win and a loss.
 * Look: src/polish-logic/bridges.css.
 */
import { useLayoutEffect, useRef, useState } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { BoxAt, BoxButton, factOf } from "@/components/puzzles/looksA/box";

const W = 298;
const ROW = 33;
const HEAD = 91;
/** The planks under the head: the parts (three at least), the result line and the button's. */
const rows = (parts: number) => Math.max(3, parts);

/** A plank's grain: fine dark and lit streaks and a knot, laid differently on each so no two planks match. */
const GRAIN = [
  "M248 30.4q50 -0.7 101 0.1M103 17.4q18 -0.5 35 -0.1M44 15.1q13 -0.7 26 0.3M102 16.9q44 -0.2 87 -0.5M207 19.3q40 0.2 81 0.6M85 24.6q28 0.1 56 0.2M71 3.7q32 0.3 65 0.1M110 20.9q20 -0.5 40 -0.2M217 7.1q17 -0.6 34 -0.6M60 18.8q47 -0.3 95 -0.2M64 10.4q45 0.1 91 -0.3M11 25.3q42 0.5 85 -0.3M138 29.5q37 0.7 75 -0.4M263 2.7q30 -0.8 60 0.4M179 31.2q47 0.7 93 0.0M267 24.2q27 0.8 54 -0.1M36 3.4q32 -0.5 64 0.5M256 7.7q16 0.0 33 -0.4M138 26.2q23 -0.1 46 0.5M109 11.6q50 0.5 101 0.5M179 13.8q42 0.5 84 0.2M49 10.2q30 0.4 59 0.1M139 26.6q17 0.2 33 -0.2M142 26.9q23 0.7 45 -0.5M143 17.8q22 0.1 44 -0.0M110 23.3q12 -0.2 24 0.3M21 27.9q21 0.3 42 -0.4M110 14.1q16 0.3 31 -0.0M180 17.7q36 0.0 72 -0.2M241 3.7q50 0.6 99 -0.0M205 21.9q38 -0.3 76 -0.2M81 10.4q53 -0.3 107 -0.1M102 26.3q33 0.1 65 -0.3M61 3.8q21 -0.4 43 0.4M126 4.4q32 -0.6 64 0.1M108 27.6q23 0.6 46 -0.3M265 20.7q14 0.5 28 -0.3M85 5.5q48 -0.7 96 0.3M95 22.1q25 -0.7 49 0.5M170 6.3q54 0.7 108 -0.4M-14 19.9q18 0.4 36 -0.0M186 18.7q45 0.5 90 0.1M152 11.1q18 -0.7 36 0.4M40 14.2q26 0.2 51 0.0",
  "M229 14.5q28 0.2 55 0.3M248 10.7q50 0.8 100 0.6M17 12.8q45 0.5 91 -0.6M95 23.4q45 0.1 89 -0.3M98 2.8q26 -0.1 51 0.4M151 13.8q23 -0.3 45 0.2M109 6.4q47 0.1 95 0.6M136 20.3q30 0.2 61 0.5M265 21.5q31 -0.7 61 0.4M94 12.9q14 -0.7 29 -0.1M263 24.0q42 0.3 85 -0.3M29 19.7q15 0.1 29 0.0M137 4.8q15 -0.0 30 -0.4M166 10.6q39 0.4 77 0.1M134 7.1q27 0.8 54 -0.3M62 16.3q35 0.5 71 -0.2M259 1.7q46 0.1 92 0.5M24 22.4q53 0.3 105 -0.5M247 31.1q17 0.5 34 -0.5M4 25.7q43 0.7 86 0.2M128 9.4q37 0.8 73 0.2M234 7.1q44 0.4 87 -0.5M218 6.5q21 -0.7 43 0.2M21 31.2q12 0.5 24 0.3M145 18.7q46 0.2 93 -0.4M211 12.0q37 0.0 74 0.5M100 27.5q16 -0.3 31 0.2M157 26.8q21 0.5 42 0.4M21 5.3q37 0.8 74 0.1M104 16.7q47 0.0 94 0.0M152 29.9q46 0.5 93 -0.3M154 26.5q43 0.7 86 0.5M17 16.8q27 -0.5 55 0.0M265 24.8q16 -0.4 33 -0.2M237 15.2q19 0.1 38 -0.3M-9 19.4q55 0.4 109 0.3M24 18.4q39 0.4 79 -0.1M-5 29.8q23 0.4 47 -0.0M206 11.5q16 -0.1 32 -0.0M210 13.5q41 -0.2 81 0.3M31 28.3q53 -0.8 105 0.4M206 22.5q17 0.4 33 0.3M162 30.9q53 0.2 105 0.5M22 10.2q35 0.0 70 0.5",
  "M164 20.3q39 0.7 77 -0.1M194 19.6q29 -0.3 59 -0.4M-17 11.4q25 -0.7 50 -0.0M82 29.7q46 0.3 91 0.4M60 4.6q38 -0.4 76 0.6M103 28.5q23 -0.7 45 0.2M181 8.9q52 0.8 104 0.2M265 31.5q18 0.4 37 0.3M192 11.5q35 0.1 71 0.4M-5 12.6q26 0.5 51 -0.5M-2 4.6q17 -0.1 34 0.4M83 4.1q41 -0.3 82 0.1M197 15.1q44 0.2 87 0.4M201 28.9q44 -0.3 88 0.0M204 25.3q43 0.5 87 0.4M137 20.9q14 -0.0 28 0.3M245 27.3q31 -0.4 62 0.5M171 6.9q14 0.6 27 0.1M12 31.7q37 0.4 75 0.4M54 17.2q19 0.2 39 -0.1M209 4.6q21 -0.2 42 -0.6M98 30.8q49 -0.5 98 0.4M45 8.4q39 -0.3 79 -0.4M5 6.5q20 0.7 41 -0.5M137 7.6q43 -0.8 86 -0.2M194 1.8q30 -0.3 59 -0.0M162 3.5q49 -0.4 98 0.3M19 3.9q20 -0.7 41 -0.3M20 3.7q49 0.0 97 -0.0M127 26.1q14 -0.7 28 0.2M-18 16.7q39 0.6 78 -0.6M97 10.7q37 -0.7 74 0.3M258 18.0q41 0.5 81 0.4M218 16.1q16 0.5 32 0.4M183 10.8q54 0.2 108 -0.2M208 7.9q22 0.6 45 -0.5M232 13.3q37 0.3 73 0.5M44 3.9q34 -0.4 68 -0.1M12 3.8q36 -0.7 73 -0.3M93 3.9q47 0.6 93 -0.6M214 6.5q43 -0.7 87 0.3M250 9.0q19 -0.3 38 0.4M206 5.9q51 0.4 102 0.5M262 5.9q43 -0.8 87 -0.4",
  "M136 8.2q21 -0.2 43 -0.0M246 19.0q36 0.4 72 -0.4M213 24.6q47 -0.1 94 0.1M2 15.2q40 0.7 79 0.5M78 24.4q49 0.7 98 0.2M76 28.1q13 0.1 25 -0.1M236 20.3q21 -0.5 41 -0.6M198 25.3q28 -0.4 56 0.1M37 17.3q27 -0.3 54 0.2M52 11.3q36 0.7 72 -0.4M69 9.5q26 -0.0 51 0.4M33 23.3q31 0.1 61 0.0M155 6.6q38 -0.2 77 0.3M153 13.6q54 -0.5 109 -0.6M16 22.4q16 0.4 32 -0.5M66 20.3q13 -0.1 26 0.6M191 13.1q51 0.1 102 0.4M80 12.8q42 0.4 84 0.2M24 14.1q26 -0.4 51 -0.5M197 5.4q27 -0.8 54 0.2M161 3.4q53 0.8 106 0.3M214 22.8q13 -0.4 26 -0.3M-14 20.8q37 -0.2 75 0.3M48 9.7q17 -0.4 34 0.4M122 23.8q49 0.3 99 -0.2M261 3.5q30 0.6 60 0.2M83 26.6q45 0.4 89 -0.3M177 21.3q48 0.0 96 0.5M189 7.5q37 -0.5 74 0.1M74 31.9q27 0.5 53 0.4M88 19.3q22 -0.2 44 -0.1M186 16.8q19 0.2 38 0.0M132 14.8q49 0.2 99 0.2M125 13.5q30 0.3 61 -0.1M0 7.8q14 -0.7 29 -0.2M90 15.1q21 -0.4 41 -0.1M64 9.1q33 0.4 66 -0.5M-16 14.9q50 0.2 101 -0.2M262 22.0q47 0.5 95 -0.6M37 25.5q29 0.6 58 -0.5M252 20.2q30 0.5 59 0.0M113 6.7q46 -0.6 91 -0.2M6 1.5q25 -0.7 50 -0.0M81 1.6q32 -0.3 64 -0.3",
];
const LIT = [
  "M137 11.3q12 0.7 23 0.6M49 21.4q28 -0.4 55 0.0M57 9.5q24 -0.7 47 -0.3M265 24.9q20 0.8 40 -0.2M227 11.0q37 -0.1 74 0.4M20 13.2q20 0.5 41 0.4M19 13.7q15 -0.7 30 -0.4M1 10.4q23 0.6 46 0.2M201 11.2q20 -0.1 39 -0.3M-14 9.5q38 -0.7 76 0.0M47 24.6q11 0.0 22 0.3M114 5.4q37 -0.8 73 0.5M217 28.4q36 -0.2 72 0.2M116 19.1q21 0.6 43 -0.2M143 3.1q12 0.6 24 -0.2M89 31.6q32 -0.6 63 0.1M120 19.7q18 -0.4 36 0.5M153 18.1q31 0.4 62 -0.4M207 16.0q15 -0.3 29 0.6M225 29.0q25 0.2 50 -0.1M193 17.6q21 0.8 41 0.0M-8 26.2q13 -0.4 26 -0.1",
  "M41 14.9q23 0.0 46 0.2M179 2.6q17 -0.6 34 -0.2M113 27.4q10 0.5 21 -0.4M195 27.3q40 0.1 79 -0.5M63 14.5q30 0.7 60 0.5M-2 5.0q30 -0.5 59 0.1M128 17.9q20 0.7 41 -0.2M85 6.0q19 -0.6 37 0.2M-14 8.5q34 0.6 68 -0.2M193 26.1q30 0.2 59 0.3M73 11.3q18 -0.4 35 0.0M136 6.9q13 -0.8 25 -0.3M25 20.3q34 0.1 69 0.2M102 3.3q32 0.4 65 -0.4M70 22.2q31 -0.5 62 -0.1M92 17.9q35 -0.6 69 -0.1M248 6.5q15 0.5 31 0.1M118 15.2q12 0.2 24 -0.3M108 29.8q25 -0.2 50 -0.2M63 20.2q31 -0.6 63 -0.6M95 6.1q28 -0.5 56 0.0M118 31.2q20 -0.4 39 -0.2",
  "M171 8.5q17 0.3 35 0.0M1 27.2q14 -0.3 28 0.1M112 24.7q14 0.2 29 -0.4M14 22.7q33 -0.6 67 -0.6M38 18.8q11 0.7 22 -0.6M195 26.0q22 0.5 43 -0.4M205 18.8q36 0.5 71 0.3M231 8.9q11 -0.5 22 0.3M130 16.3q24 -0.8 48 0.5M145 19.1q25 0.6 50 -0.0M136 25.8q14 0.5 29 0.1M76 5.6q25 -0.3 51 -0.6M219 24.2q37 0.4 74 -0.1M245 8.4q18 -0.1 35 0.2M9 2.8q38 -0.8 76 0.3M116 30.8q36 -0.1 72 0.1M182 9.1q11 0.8 21 0.1M212 17.7q12 -0.6 25 -0.3M260 26.3q19 -0.1 38 0.6M127 10.8q26 -0.5 52 0.1M1 17.1q13 -0.7 27 0.3M126 6.0q22 0.6 44 -0.2",
  "M59 15.9q37 0.2 74 -0.0M162 11.9q38 -0.4 76 -0.3M121 25.8q33 0.3 66 -0.6M212 29.3q14 -0.5 28 -0.3M18 5.5q25 0.3 50 -0.0M137 22.3q35 0.8 69 0.2M124 2.7q19 -0.5 38 0.6M191 5.0q20 -0.1 40 0.2M263 11.3q31 -0.1 62 0.5M125 24.8q27 0.4 55 0.3M93 14.8q29 0.3 57 0.1M84 16.2q25 -0.2 51 -0.2M-1 3.1q15 -0.7 29 -0.2M261 13.4q37 0.3 75 0.5M169 30.7q34 -0.7 68 -0.6M259 11.6q30 0.7 59 0.6M132 11.2q28 0.3 55 -0.5M213 1.1q22 0.5 43 0.5M230 27.8q24 -0.1 47 -0.0M130 7.7q21 -0.0 42 -0.6M146 3.0q27 -0.7 54 -0.4M113 24.6q40 0.4 79 0.4",
];
const KNOTS = ["M150 9q18-5 36 0t-36 0M158 9q10-2.4 20 0t-20 0", "M206 21q18-5 36 0t-36 0M214 21q10-2.4 20 0t-20 0", "M44 24q18-5 36 0t-36 0", "M118 12q18-5 36 0t-36 0M126 12q10-2.4 20 0t-20 0"];

function Plank({ x, y, w, h, k }: { x: number; y: number; w: number; h: number; k: number }) {
  return (
    <g>
      <rect x={x} y={y + 2} width={w} height={h} rx="3" fill="#2A0F07" />{/* design-lint-ignore: game art (the board's planks) */}
      <rect x={x} y={y} width={w} height={h - 1} rx="3" fill={`url(#il-plank-${k % 2})`} />
      <g transform={`translate(${x} ${y})`}>
        <rect width={w} height={h - 1} rx="3" fill={`url(#il-grain-${k % 4})`} />
        <path d={KNOTS[k % 4]} fill="none" stroke="#2A1008" strokeOpacity="0.4" strokeWidth="0.7" />{/* design-lint-ignore: game art (grain) */}
      </g>
      <path d={`M${x + 2} ${y + 0.8}H${x + w - 2}`} stroke="#D08A55" strokeOpacity="0.75" strokeWidth="1.2" />{/* design-lint-ignore: game art (a plank's lit edge) */}
    </g>
  );
}

function Screw({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle cy="0.7" r="4.1" fill="#200B05" />{/* design-lint-ignore: game art (a screw) */}
      <circle r="3.1" fill="#F2C552" />{/* design-lint-ignore: game art (a screw) */}
      <path d="M-1.9 1.9L1.9 -1.9" stroke="#5E3A08" strokeWidth="1.2" />{/* design-lint-ignore: game art (a screw) */}
    </g>
  );
}

function Anchor({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke="#FFE3A8" fill="none" strokeWidth="1.9" strokeLinecap="round">{/* design-lint-ignore: game art (an anchor) */}
      <circle r="22" strokeWidth="1.6" />
      <circle cy="-12.5" r="3.4" />
      <path d="M0 -9V13M-8 -4.5H8M-11.5 5Q-9 13 0 14Q9 13 11.5 5" />
      <path d="M-14.5 9L-13.6 1.6L-7.6 6Z M14.5 9L13.6 1.6L7.6 6Z" fill="#FFE3A8" stroke="none" />{/* design-lint-ignore: game art (an anchor) */}
    </g>
  );
}

function Ropes({ x }: { x: number }) {
  return (
    <g>
      <path d={`M${x} -900V14`} stroke="#4A2A12" strokeWidth="8" />{/* design-lint-ignore: game art (rope) */}
      <path d={`M${x} -900V14`} stroke="#D9A867" strokeWidth="6" />{/* design-lint-ignore: game art (rope) */}
      <path d={`M${x} -900V14`} stroke="url(#il-twist)" strokeWidth="6" />{/* design-lint-ignore: game art (rope) */}
      <circle cx={x} cy="16" r="9.4" fill="#2A0F07" />{/* design-lint-ignore: game art (an eyelet) */}
      <circle cx={x} cy="16" r="7" fill="#1A0A05" stroke="#F0CE7A" strokeWidth="2.6" />{/* design-lint-ignore: game art (an eyelet) */}
      <path d={`M${x} 6V16`} stroke="#D9A867" strokeWidth="6" strokeLinecap="round" />{/* design-lint-ignore: game art (rope) */}
      <path d={`M${x} 6V18`} stroke="url(#il-twist)" strokeWidth="6" />{/* design-lint-ignore: game art (rope) */}
    </g>
  );
}

const WAVE = "M0 0q5-5 10 0t10 0t10 0t12 0M0 6q5-5 10 0t10 0t10 0t12 0";

export function IslandLinkBox() {
  const box = usePerformanceBox();
  // The ropes hang from the header's foot: nothing of the board is drawn above it, however it swings.
  const hung = useRef<HTMLElement | null>(null);
  const [drop, setDrop] = useState(240);
  useLayoutEffect(() => {
    const el = hung.current;
    const region = el?.closest("[data-game-region]");
    if (!el || !region) return;
    const d = Math.round(el.getBoundingClientRect().top - region.getBoundingClientRect().top);
    if (d > 20) setDrop(d);
  }, []);
  const n = rows(box.parts.length);
  const lineY = HEAD + n * ROW;
  const footY = lineY + 40;
  const H = footY + 58;
  return (
    <section ref={hung} className="la-box il-board-hang" data-still={box.still || undefined} style={{ width: W, height: H, clipPath: `inset(${-drop}px -80px -80px)` }} aria-label="Round score">
     <div className="il-board-box" style={{ width: W, height: H }}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        <defs>
          <linearGradient id="il-plank-0" x1="0" y1="0" x2="0.12" y2="1">
            <stop offset="0" stopColor="#96562F" />{/* design-lint-ignore: game art (the board's planks) */}
            <stop offset="0.5" stopColor="#7A4020" />{/* design-lint-ignore: game art (the board's planks) */}
            <stop offset="1" stopColor="#5A2D1A" />{/* design-lint-ignore: game art (the board's planks) */}
          </linearGradient>
          <linearGradient id="il-plank-1" x1="0" y1="0" x2="1" y2="0.3">
            <stop offset="0" stopColor="#884C28" />{/* design-lint-ignore: game art (the board's planks) */}
            <stop offset="0.5" stopColor="#64351F" />{/* design-lint-ignore: game art (the board's planks) */}
            <stop offset="1" stopColor="#824826" />{/* design-lint-ignore: game art (the board's planks) */}
          </linearGradient>
          {GRAIN.map((d, k) => (
            <pattern key={k} id={`il-grain-${k}`} width={W} height="33" patternUnits="userSpaceOnUse" fill="none">
              <path d={d} stroke="#2C1108" strokeOpacity="0.46" strokeWidth="0.8" />{/* design-lint-ignore: game art (grain) */}
              <path d={LIT[(k + 1) % 4]} stroke="#C98A5C" strokeOpacity="0.42" strokeWidth="0.6" />{/* design-lint-ignore: game art (grain) */}
            </pattern>
          ))}
          <linearGradient id="il-plate" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFEFA8" />{/* design-lint-ignore: game art (the brass plate) */}
            <stop offset="0.5" stopColor="#F0A526" />{/* design-lint-ignore: game art (the brass plate) */}
            <stop offset="1" stopColor="#FFE07A" />{/* design-lint-ignore: game art (the brass plate) */}
          </linearGradient>
          <pattern id="il-twist" width="6" height="4.4" patternUnits="userSpaceOnUse">
            <path d="M-1 4.4L7 0M-1 8.8L7 4.4M-1 0L7 -4.4" stroke="#6E431C" strokeWidth="1.7" />{/* design-lint-ignore: game art (the rope's twist) */}
          </pattern>
        </defs>
        <path className="il-board-shade" d={`M4 8H${W - 4}V${H + 2}H4Z`} />
        <path d={`M14 ${H - 4}h18v9h-14zM${W - 32} ${H - 4}h18l-4 9h-14z`} fill="#4A1F0E" />{/* design-lint-ignore: game art (the board's back battens) */}
        <path d={`M16 -3h42v6h-42zM${W - 56} -3h42v6h-42z`} fill="#6B341A" />{/* design-lint-ignore: game art (the board's back battens) */}
        <Plank x={0} y={0} w={W} h={HEAD - 1} k={0} />
        {Array.from({ length: n }, (_, k) => (
          <Plank key={k} x={k % 2 ? 0 : 2} y={HEAD + k * ROW} w={k % 2 ? W : W - 3} h={ROW - 1} k={k + 1} />
        ))}
        <Plank x={0} y={lineY} w={W} h={39} k={n + 1} />
        <Plank x={2} y={footY} w={W - 3} h={56} k={n + 2} />
        {[67, ...Array.from({ length: n }, (_, k) => HEAD + k * ROW + 13.5), lineY + 13.5, footY + 14].map((y) => (
          <g key={y}>
            <Screw x={11.5} y={y} />
            <Screw x={W - 12} y={y} />
          </g>
        ))}
        <Anchor x={49} y={46} />
        <Anchor x={W - 49} y={46} />
        <Ropes x={34} />
        <Ropes x={W - 34} />
        <g stroke="#E9A56C" strokeWidth="1.5" fill="none" strokeLinecap="round">{/* design-lint-ignore: game art (waves on an empty plank) */}
          {Array.from({ length: n - box.parts.length }, (_, k) => (
            <g key={k} transform={`translate(${W / 2 - 54} ${HEAD + (box.parts.length + k) * ROW + 12})`}>
              <path d={WAVE} />
              <path d={WAVE} transform="translate(67 0)" />
            </g>
          ))}
        </g>
        <g transform={`translate(${W / 2} ${footY + 27})`}>
          <path d="M-82 -21H82L92 -11V11L82 21H-82L-92 11V-11Z" fill="url(#il-plate)" stroke="#FFF3B8" strokeWidth="1.4" />{/* design-lint-ignore: game art (the brass plate) */}
          <Screw x={-78} y={1} />
          <Screw x={78} y={1} />
        </g>
      </svg>
      <BoxAt x={W / 2} y={16} className="il-box-title">
        Round score
      </BoxAt>
      <BoxAt x={W / 2} y={50} w={136} className={`il-box-score${box.score.pending ? " il-box-wait" : ""}`}>
        {box.score.text}
      </BoxAt>
      {box.parts.map((part, k) => (
        <p key={part.name} className="il-box-part" style={{ top: HEAD + k * ROW, height: ROW }}>
          <span>{part.name}</span>
          <b data-fact={factOf(part)}>{part.text}</b>
        </p>
      ))}
      <BoxAt x={W / 2} y={lineY + 17.5} w={W - 44} className="il-box-line">
        {box.line}
      </BoxAt>
      <BoxButton box={box} x={W / 2} y={footY + 27} w={184} h={42} className="il-box-button" />
     </div>
    </section>
  );
}
