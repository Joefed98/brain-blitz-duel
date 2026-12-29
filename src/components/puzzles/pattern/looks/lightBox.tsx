/**
 * Lightbender's performance box (docs/build-dec-2026/, signed): a cut glass plate, the score's light split into one
 * diamond a part, cyan for a win and amber for a loss. Every figure is the shared hook's; nothing is worked out here.
 */
import type { CSSProperties } from "react";

import { useRoundEnd } from "@/lib/roundEnd/moment";
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

import { BoxFigure, boxTextSize } from "./boxKit";
import "./light-box.css";

const PLATE = "M36 2H264L298 36V232L264 266H36L2 232V36Z", INNER = "M39 10H261L290 39V229L261 258H39L10 229V39Z";
const GEMS = [[24, 64], [24, 132], [24, 200], [276, 64], [276, 132], [276, 200]] as const;

export function LightBox() {
  const { score, parts, line, button, still } = usePerformanceBox();
  const loss = useRoundEnd("laser")?.outcome.result === "loss";
  const n = Math.max(1, parts.length), gap = n > 3 ? 62 : 79, xs = parts.map((_, i) => 150 + (i - (n - 1) / 2) * gap), half = n > 3 ? 29 : 34;
  return (
    <div className="light-box-host" data-loss={loss ? "" : undefined} data-still={still ? "" : undefined}>
      {/* The light that cuts the plate open: gone once it stands. */}
      <svg className="light-box-rays" width="300" height="268" viewBox="0 0 300 268" fill="none" stroke="var(--light-ink)" strokeLinecap="round" aria-hidden="true">
        {[[14, 0.08], [9, 0.16], [3.6, 1]].map(([wide, see]) => <path key={wide} d="M150 102 6 198M150 102 294 198M1 60 150 102 299 60" strokeWidth={wide} strokeOpacity={see} />)}
      </svg>
    <div className="light-box" data-loss={loss ? "" : undefined} data-still={still ? "" : undefined}>
      <svg width="300" height="268" viewBox="0 0 300 268" fill="none" strokeLinejoin="round" aria-hidden="true">
        <defs>
          <linearGradient id="light-plate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#33879e" /><stop offset="0.14" stopColor="#256a85" /><stop offset="0.38" stopColor="#0d2745" /><stop offset="0.72" stopColor="#0c2644" /><stop offset="1" stopColor="#154a6d" /></linearGradient>
          <clipPath id="light-plate-in"><path d={INNER} /></clipPath>
        </defs>
        <path d={PLATE} fill="url(#light-plate)" />
        <path clipPath="url(#light-plate-in)" d="M150 266 268 20 292 42 184 266ZM196 266 292 72V110L216 266Z" fill="#78c6de" fillOpacity="0.4" />
        <path d={PLATE} stroke="var(--light-ink)" strokeWidth="3.200" />
        <path d={INNER} stroke="var(--light-ink)" strokeWidth="1.300" />
        {GEMS.map(([x, y]) => (
          <g key={`${x}${y}`} transform={`translate(${x} ${y})`}>
            <path d="M0-11 11 0 0 11-11 0Z" fill="#8cf6ff" />
            <path d="M0-11V11L-11 0Z" fill="#0f5f95" /><path d="M0-11-11 0 0 1Z" fill="#fff" /><path d="M0 0 11 0 0 11Z" fill="var(--light-ink)" />
            <path d="M0-11 11 0 0 11-11 0Z" stroke="#effdff" strokeWidth="1.300" />
          </g>
        ))}
        <path d={xs.map((x) => `M150 74 ${x} ${x === 150 ? 86 : 91}`).join("")} stroke="var(--light-ink)" strokeWidth="1.800" />
        {xs.map((x) => <path key={x} d={`M${x} ${112 - half * 0.78}L${x + half} 112 ${x} ${112 + half * 0.78} ${x - half} 112Z`} fill="#0a1d3c" stroke="var(--light-ink)" strokeWidth="1.800" />)}
      </svg>
      <p className="light-box-score" data-words={score.shown === null ? "" : undefined}>{score.text}</p>
      <div className="light-box-parts" style={{ gridTemplateColumns: `repeat(${n}, ${gap}px)` }}>
        {parts.map((part, i) => (
          <p key={part.name} style={{ "--i": i } as CSSProperties}>
            <b className="box-fill"><BoxFigure part={part} /></b>
            <span className="box-fill" style={{ fontSize: boxTextSize(part.name, 13, 16) }}>{part.name}</span>
          </p>
        ))}
      </div>
      <p className="light-box-line box-fill--line" style={{ fontSize: boxTextSize(line, 15, 29) }}>{line}</p>
      <button type="button" onClick={button.onPress}>{button.label}</button>
    </div>
    </div>
  );
}
