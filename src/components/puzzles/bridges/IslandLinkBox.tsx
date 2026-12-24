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

/** A plank's grain: fine dark and lit lines and a knot, laid differently on each so no two planks match. */
const GRAIN = [
  "M63 19.0q21 .6 42 -.8M124 19.9q17 1 34 .8M69 17.9q25 -.6 50 -.8M217 17.8q25 -1 51 0M165 7.1q46 -.6 92 -.8M6 21.1q17 -1 34 -.8M13 11.1q14 .6 29 .8M155 22.4q37 -.6 75 .8M189 24.6q41 -1 82 .8M27 4.0q44 -1 89 .8M175 14.8q53 .6 106 .8M132 25.5q49 .6 99 -.8M152 14.0q27 .6 55 -.8M10 26.1q51 -1 103 -.8M223 11.8q30 1 60 -.8M170 8.7q49 .6 99 .8M34 4.7q53 -.6 107 0",
  "M91 24.6q39 -1 78 0M78 14.5q39 1 79 0M157 19.6q15 -.6 31 -.8M153 11.9q30 -1 61 0M82 3.2q19 1 39 0M107 10.9q29 -1 59 -.8M13 29.5q34 .6 69 .8M38 27.2q37 -.6 74 .8M225 17.0q33 1 67 -.8M210 16.7q26 -1 53 .8M114 29.4q46 .6 92 -.8M89 3.3q39 .6 79 0M99 19.6q53 -1 106 0M165 19.9q42 .6 85 -.8M93 19.4q30 -.6 61 0M153 4.6q56 1 112 .8M67 20.0q32 .6 64 0",
  "M96 8.0q36 .6 73 .8M204 13.2q14 -1 29 .8M131 9.0q30 -1 60 .8M50 21.3q54 1 109 0M156 11.7q34 -1 68 .8M210 26.1q18 1 36 .8M192 20.6q49 -.6 98 .8M60 24.2q15 -1 30 .8M209 25.6q31 -1 62 .8M90 24.8q54 1 108 -.8M91 18.9q39 .6 79 -.8M206 25.9q27 .6 55 -.8M109 10.8q49 -.6 98 0M108 7.2q13 -.6 26 -.8M133 14.7q58 -1 117 0M193 15.3q46 .6 92 -.8M90 27.0q17 .6 34 0",
  "M210 9.6q14 -1 28 .8M150 4.3q43 1 87 0M131 11.1q55 1 110 -.8M140 14.2q52 1 104 .8M35 9.8q47 -.6 95 0M93 9.0q20 1 41 0M64 24.4q21 1 42 .8M163 18.4q38 1 77 .8M66 10.3q46 -.6 93 0M124 11.7q13 1 26 0M14 6.4q17 -.6 34 0M221 22.2q29 -.6 58 .8M43 11.5q35 -.6 70 -.8M102 18.8q36 .6 72 0M87 14.6q21 1 42 -.8M188 13.3q18 -1 36 0M98 15.4q54 -.6 109 -.8",
];
const LIT = [
  "M208 4.2q41 -.6 82 0M98 19.9q57 .6 115 .8M180 14.3q14 -1 28 0M140 10.3q50 1 101 .8M60 14.5q14 .6 29 .8M146 24.4q29 1 59 .8M179 6.3q55 -.6 110 -.8M30 22.8q49 1 98 -.8M186 3.1q22 -1 44 .8",
  "M14 17.2q49 1 98 -.8M228 13.1q13 .6 27 0M9 25.8q56 -.6 112 -.8M75 18.6q18 1 37 -.8M133 17.3q28 1 56 -.8M194 5.7q48 1 96 -.8M86 26.5q24 1 49 0M49 20.4q42 -.6 84 .8M97 19.2q35 -.6 70 0",
  "M99 16.5q39 -1 78 .8M179 18.3q50 -.6 100 0M167 13.8q22 -1 45 0M130 23.2q57 -.6 115 -.8M187 26.2q21 .6 43 0M40 18.8q33 -1 66 -.8M140 28.7q31 -.6 63 -.8M221 18.8q21 -1 43 .8M8 10.2q37 -1 74 0",
  "M148 12.7q33 -.6 67 0M110 29.8q43 -1 87 .8M151 25.5q54 1 109 .8M187 5.0q38 1 77 .8M61 27.1q54 1 108 0M221 9.9q19 .6 38 0M50 19.8q56 1 112 .8M46 26.4q33 -1 66 .8M26 22.7q18 1 36 0",
];
const KNOTS = ["M150 9q18-5 36 0t-36 0M158 9q10-2.4 20 0t-20 0", "M206 21q18-5 36 0t-36 0M214 21q10-2.4 20 0t-20 0", "M44 24q18-5 36 0t-36 0", "M118 12q18-5 36 0t-36 0M126 12q10-2.4 20 0t-20 0"];

function Plank({ x, y, w, h, k }: { x: number; y: number; w: number; h: number; k: number }) {
  return (
    <g>
      <rect x={x} y={y + 2} width={w} height={h} rx="3" fill="#2A0F07" />{/* design-lint-ignore: game art (the board's planks) */}
      <rect x={x} y={y} width={w} height={h - 1} rx="3" fill={`url(#il-plank-${k % 2})`} />
      <g transform={`translate(${x} ${y}) scale(${w / W} ${h / 33})`} fill="none">
        <path d={GRAIN[k % 4]} stroke="#34140A" strokeOpacity="0.55" strokeWidth="0.9" />{/* design-lint-ignore: game art (grain) */}
        <path d={LIT[(k + 1) % 4]} stroke="#C98A5C" strokeOpacity="0.4" strokeWidth="0.8" />{/* design-lint-ignore: game art (grain) */}
        <path d={KNOTS[k % 4]} stroke="#34140A" strokeOpacity="0.35" strokeWidth="0.8" />{/* design-lint-ignore: game art (grain) */}
      </g>
      <path d={`M${x + 2} ${y + 0.8}H${x + w - 2}`} stroke="#D08A55" strokeOpacity="0.75" strokeWidth="1.2" />{/* design-lint-ignore: game art (a plank's lit edge) */}
    </g>
  );
}

function Screw({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r="3.9" fill="#2A0F07" />{/* design-lint-ignore: game art (a screw) */}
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
            <stop offset="0" stopColor="#97552F" />{/* design-lint-ignore: game art (the board's planks) */}
            <stop offset="0.5" stopColor="#7A3E1F" />{/* design-lint-ignore: game art (the board's planks) */}
            <stop offset="1" stopColor="#5E2B14" />{/* design-lint-ignore: game art (the board's planks) */}
          </linearGradient>
          <linearGradient id="il-plank-1" x1="0" y1="0" x2="1" y2="0.3">
            <stop offset="0" stopColor="#8A4A28" />{/* design-lint-ignore: game art (the board's planks) */}
            <stop offset="0.5" stopColor="#6B341A" />{/* design-lint-ignore: game art (the board's planks) */}
            <stop offset="1" stopColor="#844524" />{/* design-lint-ignore: game art (the board's planks) */}
          </linearGradient>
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
