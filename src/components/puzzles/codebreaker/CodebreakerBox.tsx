/**
 * Codebreaker's performance box: the peg reader (signed December 2026). A steel cabinet readout with four pegs along its
 * top: the round score over the last row's marks at the left, a line a part at the right, the result, and the brass
 * Continue. A lit scanner crosses it from left to right as it arrives. Every figure is the stored one from
 * usePerformanceBox(); the same reader for a win and a loss. Look: src/puzzles/codebreaker.css.
 */
import { useState } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { BoxAt, BoxButton, factOf, partsOf } from "@/components/puzzles/looksA/box";
import { lastRow } from "./lastRow";

const W = 302;
const H = 270;
const CASE = `M20 1H${W - 20}L${W - 1} 20V${H - 20}L${W - 20} ${H - 1}H20L1 ${H - 20}V20Z`;
const PINS = ["#f5305a", "#4a86f2", "#f7c227", "#25c77e"]; // design-lint-ignore: game art (the readout's pins)
/** The four pegs along the reader's top: brighter glass than the board's, in gold rims. */
const KNOBS = ["#ea2f57", "#357bdc", "#ffdc10", "#1cc987"]; // design-lint-ignore: game art (the reader's pegs)
/** The ruler the scanner reads before the figures light: each tick's length. */
const TICKS = [18, 34, 14, 20, 18, 12, 34, 28, 14, 34, 18, 12];

function Pin({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${r / 10})`}>
      <circle cy="1.6" r="10.8" fill="#020a16" fillOpacity="0.5" />{/* design-lint-ignore: game art (a pin) */}
      <circle r="10" fill={fill} />
      <circle r="10" fill="url(#cbr-ball)" />
      <circle cx="-3.4" cy="-4" r="2.5" fill="#fff" />{/* design-lint-ignore: game art (a pin) */}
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
        <defs>
          <linearGradient id="cbr-steel" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#a8d6ea" />{/* design-lint-ignore: game art (the reader's steel) */}
            <stop offset="0.12" stopColor="#6fa3bf" />{/* design-lint-ignore: game art (the reader's steel) */}
            <stop offset="0.42" stopColor="#27527a" />{/* design-lint-ignore: game art (the reader's steel) */}
            <stop offset="0.72" stopColor="#3f8496" />{/* design-lint-ignore: game art (the reader's steel) */}
            <stop offset="1" stopColor="#1d3a5c" />{/* design-lint-ignore: game art (the reader's steel) */}
          </linearGradient>
          <linearGradient id="cbr-screen" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#1f3a51" />{/* design-lint-ignore: game art (the reader's screen) */}
            <stop offset="0.16" stopColor="#0c2440" />{/* design-lint-ignore: game art (the reader's screen) */}
            <stop offset="0.5" stopColor="#0a172a" />{/* design-lint-ignore: game art (the reader's screen) */}
            <stop offset="0.72" stopColor="#152232" />{/* design-lint-ignore: game art (the reader's screen) */}
            <stop offset="1" stopColor="#2a3438" />{/* design-lint-ignore: game art (the reader's screen) */}
          </linearGradient>
          <radialGradient id="cbr-ball" cx="0.4" cy="0.36" r="0.66">
            <stop offset="0" stopColor="#fff" stopOpacity="0.24" />{/* design-lint-ignore: game art (light on a ball) */}
            <stop offset="0.45" stopColor="#fff" stopOpacity="0" />{/* design-lint-ignore: game art (light on a ball) */}
            <stop offset="0.7" stopColor="#04101f" stopOpacity="0.06" />{/* design-lint-ignore: game art (light on a ball) */}
            <stop offset="1" stopColor="#04101f" stopOpacity="0.5" />{/* design-lint-ignore: game art (light on a ball) */}
          </radialGradient>
          <linearGradient id="cbr-rim" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff3c0" />{/* design-lint-ignore: game art (a peg's gold rim) */}
            <stop offset="0.5" stopColor="#f3b33c" />{/* design-lint-ignore: game art (a peg's gold rim) */}
            <stop offset="1" stopColor="#fff0b4" />{/* design-lint-ignore: game art (a peg's gold rim) */}
          </linearGradient>
          <pattern id="cbr-lines" width="6" height="4" patternUnits="userSpaceOnUse">
            <rect width="6" height="1.4" fill="#04101f" fillOpacity="0.32" />{/* design-lint-ignore: game art (the reader's screen) */}
          </pattern>
        </defs>
        <path d={CASE} className="cbx-reader-shade" />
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
            return i < pins ? <Pin key={i} x={x} y={141} r={pinR} fill="#f5305a" /> : <circle key={i} cx={x} cy="141" r={pinR} fill="none" stroke="#ffe36a" strokeWidth={pinR * 0.34} />; // design-lint-ignore: game art (the last row's marks)
          })}
          {parts.map((part, k) => (
            <g key={part.name}>
              <rect x="131" y={y0 + (k + 0.5) * pitch - high / 2} width="148" height={high} rx="7" fill="#0e3451" fillOpacity="0.94" />{/* design-lint-ignore: game art (the reader's screen) */}
              <Pin x={147} y={y0 + (k + 0.5) * pitch} r={Math.min(10, pitch * 0.26)} fill={PINS[k % PINS.length]!} />
            </g>
          ))}
        </g>
        {[[17, 12], [W - 17, 12]].map(([x, y]) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <circle cy="0.5" r="4.5" fill="#2a1c0a" />{/* design-lint-ignore: game art (a screw) */}
            <circle r="3.3" fill="#e9b956" />{/* design-lint-ignore: game art (a screw) */}
            <path d="M-2 2L2 -2" stroke="#4a3310" strokeWidth="1.2" />{/* design-lint-ignore: game art (a screw) */}
          </g>
        ))}
        {[0, 1, 2, 3].map((c) => (
          <g key={c} transform={`translate(${54 + c * 64.6} 2)`}>
            <circle r="21" fill={KNOBS[c]!} fillOpacity="0.2" />
            <circle r="18.6" fill="#10141f" />{/* design-lint-ignore: game art (a peg's seat) */}
            <circle r="16.9" fill={KNOBS[c]!} stroke="url(#cbr-rim)" strokeWidth="2.3" />
            <circle r="15.7" fill="url(#cbr-ball)" stroke="#10141f" strokeWidth="1.2" />{/* design-lint-ignore: game art (a peg's seat) */}
            <circle cx="-5" cy="-6" r="3.4" fill="#fff" />{/* design-lint-ignore: game art (a glint) */}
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
