/**
 * Codebreaker's performance box: the peg reader (signed December 2026). A steel cabinet readout with four pegs along its
 * top: the round score over the last row's marks at the left, a line a part at the right, the result, and the brass
 * Continue. A lit scanner crosses it from left to right as it arrives. Every figure is the stored one from
 * usePerformanceBox(); the same reader for a win and a loss. Look: src/puzzles/codebreaker.css.
 */
import { useState } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { BoxAt, BoxButton, factOf, partsOf } from "@/components/puzzles/looksA/box";
import { CB_GLASS, CodeDefs, CodePeg } from "./CodeBoard";
import { lastRow } from "./lastRow";

const W = 302;
const H = 270;
const CASE = `M20 1H${W - 20}L${W - 1} 20V${H - 20}L${W - 20} ${H - 1}H20L1 ${H - 20}V20Z`;
const PINS = ["#f21f45", "#3f7dff", "#f5c21a", "#17c06a"]; // design-lint-ignore: game art (the readout's pins)
/** The ruler the scanner reads before the figures light: each tick's length. */
const TICKS = [18, 34, 14, 20, 18, 12, 34, 28, 14, 34, 18, 12];

function Pin({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${r / 10})`}>
      <circle r="10" fill={fill} />
      <circle r="9.4" fill="none" stroke="#04101f" strokeOpacity="0.28" strokeWidth="1.4" />{/* design-lint-ignore: game art (a pin) */}
      <circle cx="-3" cy="-3.4" r="2.8" fill="#fff" fillOpacity="0.85" />{/* design-lint-ignore: game art (a pin) */}
    </g>
  );
}

export function CodebreakerBox() {
  const box = usePerformanceBox();
  const [row] = useState(lastRow);
  const won = box.outcome.result === "win";
  const pegs = row?.pegs ?? 3;
  const [pins, rings] = won ? [pegs, 0] : (row?.marks ?? [0, 0]);
  const shown = pins + rings;
  const gap = Math.min(26, 92 / Math.max(1, shown));
  const pinR = Math.min(8, gap * 0.36);
  const parts = partsOf(box);
  const n = Math.max(1, parts.length);
  // Two parts stand further apart, as the picture has them.
  const pitch = n === 2 ? 73 : Math.min(48, 144 / n);
  const high = Math.min(41, pitch - 7);
  const y0 = 101 - (n * pitch) / 2;
  return (
    <section className="la-box cbx-reader" data-still={box.still || undefined} style={{ width: W, height: H }} aria-label="Round score">
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        <CodeDefs id="cbr" />
        <defs>
          <linearGradient id="cbr-steel" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#a8d6ea" />{/* design-lint-ignore: game art (the reader's steel) */}
            <stop offset="0.12" stopColor="#6fa3bf" />{/* design-lint-ignore: game art (the reader's steel) */}
            <stop offset="0.42" stopColor="#2f5a80" />{/* design-lint-ignore: game art (the reader's steel) */}
            <stop offset="0.72" stopColor="#3f8496" />{/* design-lint-ignore: game art (the reader's steel) */}
            <stop offset="1" stopColor="#1d3a5c" />{/* design-lint-ignore: game art (the reader's steel) */}
          </linearGradient>
          <linearGradient id="cbr-screen" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#0b2440" />{/* design-lint-ignore: game art (the reader's screen) */}
            <stop offset="0.6" stopColor="#0c2a44" />{/* design-lint-ignore: game art (the reader's screen) */}
            <stop offset="1" stopColor="#26323c" />{/* design-lint-ignore: game art (the reader's screen) */}
          </linearGradient>
          <pattern id="cbr-lines" width="6" height="4" patternUnits="userSpaceOnUse">
            <rect width="6" height="1.4" fill="#04101f" fillOpacity="0.4" />{/* design-lint-ignore: game art (the reader's screen) */}
          </pattern>
        </defs>
        <path d={CASE} fill="url(#cbr-steel)" stroke="#c6f0ff" strokeWidth="1.4" />{/* design-lint-ignore: game art (the reader's steel) */}
        <rect x="11" y="19" width={W - 22} height={H - 35} rx="3" fill="url(#cbr-screen)" />
        <rect x="11" y="19" width={W - 22} height={H - 35} rx="3" fill="url(#cbr-lines)" />
        <g className="cbx-ticks">
          {TICKS.map((t, k) => (
            <rect key={k} x="20" y={33 + k * 17} width={t} height="3.4" rx="1.7" fill="#3fc6ff" /> // design-lint-ignore: game art (the scanner's ruler)
          ))}
        </g>
        <g className="cbx-lit">
          <rect x="23" y="29" width="102" height="145" rx="7" fill="#040c1c" fillOpacity="0.86" />{/* design-lint-ignore: game art (the reader's screen) */}
          {Array.from({ length: shown }, (_, i) => {
            const x = 74 + (i - (shown - 1) / 2) * gap;
            return i < pins ? <Pin key={i} x={x} y={141} r={pinR} fill="#f21f45" /> : <circle key={i} cx={x} cy="141" r={pinR} fill="none" stroke="#ffe36a" strokeWidth={pinR * 0.34} />; // design-lint-ignore: game art (the last row's marks)
          })}
          {parts.map((part, k) => (
            <g key={part.name}>
              <rect x="131" y={y0 + (k + 0.5) * pitch - high / 2} width="148" height={high} rx="7" fill="#113a5a" fillOpacity="0.85" />{/* design-lint-ignore: game art (the reader's screen) */}
              <Pin x={147} y={y0 + (k + 0.5) * pitch} r={Math.min(10, pitch * 0.26)} fill={PINS[k % PINS.length]!} />
            </g>
          ))}
        </g>
        {[[17, 12], [W - 17, 12]].map(([x, y]) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <circle r="4.2" fill="#3a2a10" />{/* design-lint-ignore: game art (a screw) */}
            <circle r="3.3" fill="#e9b956" />{/* design-lint-ignore: game art (a screw) */}
            <path d="M-2 2L2 -2" stroke="#4a3310" strokeWidth="1.2" />{/* design-lint-ignore: game art (a screw) */}
          </g>
        ))}
        {[0, 1, 2, 3].map((c) => (
          <g key={c} transform={`translate(${54 + c * 64.6} 2)`}>
            <circle r="20" fill={CB_GLASS[c]![1]} fillOpacity="0.25" />
            <CodePeg id="cbr" c={c} d={36} />
          </g>
        ))}
        <g className="cbx-scan">
          <rect x="-7" y="18" width="14" height={H - 33} fill="#2fd8ff" fillOpacity="0.14" />{/* design-lint-ignore: game art (the scanner) */}
          <rect x="-1.8" y="18" width="3.6" height={H - 33} rx="1.8" fill="#8df3ff" />{/* design-lint-ignore: game art (the scanner) */}
          <rect x="-6" y="14" width="12" height="8" rx="2.4" fill="#ffc445" />{/* design-lint-ignore: game art (the scanner) */}
          <rect x="-6" y={H - 19} width="12" height="8" rx="2.4" fill="#ffc445" />{/* design-lint-ignore: game art (the scanner) */}
        </g>
      </svg>
      <div className="cbx-lit">
        <BoxAt x={74} y={50} className="cbx-title">
          Round score
        </BoxAt>
        <BoxAt x={74} y={91} w={100} className={`cbx-score${box.score.pending ? " cbx-wait" : ""}`}>
          {box.score.text}
        </BoxAt>
        {parts.map((part, k) => (
          <p key={part.name} className="cbx-part" style={{ top: y0 + k * pitch, height: pitch }}>
            <span>{part.name}</span>
            <b data-fact={factOf(part)}>{part.text}</b>
          </p>
        ))}
        <BoxAt x={W / 2} y={194} w={W - 40} className="cbx-line">
          {box.line}
        </BoxAt>
        <BoxButton box={box} x={W / 2} y={231} w={200} h={36} className="cbx-continue" />
      </div>
    </section>
  );
}
