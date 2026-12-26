/**
 * Skid's performance box (docs/build-dec-2026/, signed): a slab of jagged ice, the figures frosted into its face. Every
 * figure is the shared hook's; nothing is worked out here.
 */
import type { CSSProperties } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

import { BoxFigure, boxTextSize } from "./boxKit";
import "./skid-box.css";

const EDGE = "M1 34 26 10 110 2 136 12 156 1 272 6 307 32 302 144 308 202 284 256 210 264 183 258 166 267 32 262 3 230 9 164 2 148Z";
/** Six frost cracks at the corners: where each springs from, its arms' length. */
const FROST = [[29, 52, 24], [18, 201, 20], [284, 210, 22], [262, 26, 16]] as const;

export function SkidBox() {
  const { score, parts, line, button, still } = usePerformanceBox();
  return (
    <div className="skid-box" data-still={still ? "" : undefined}>
      <svg width="309" height="270" viewBox="0 0 309 270" fill="none" strokeLinejoin="round" aria-hidden="true">
        <defs>
          <linearGradient id="skid-slab" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a9defa" /><stop offset="0.24" stopColor="#f0fcff" /><stop offset="0.42" stopColor="#bfe8fb" /><stop offset="0.6" stopColor="#a4daf6" /><stop offset="0.76" stopColor="#eefcff" /><stop offset="1" stopColor="#8fcdf0" /></linearGradient>
        </defs>
        {/* The frost threads that pull the slab up, gone once it stands. */}
        <path className="skid-box-threads" d="M74 12 30-86M150 8 104-98M222 8 206-84" stroke="#fff" strokeWidth="1.800" strokeLinecap="round" />
        <path d={EDGE} fill="url(#skid-slab)" />
        <path d="M26 10 1 34 24 54ZM156 1 250 5 156 23ZM3 52 29 147 4 150ZM36 261 165 246 167 266ZM283 192 307 203 285 250Z" fill="#62b4e6" />
        <path d="M305 37 283 51 301 133ZM8 172 30 214 3 228ZM113 5 133 12 118 24ZM184 258 205 246 212 263Z" fill="#8be7ff" />
        <path d="M26 10 110 2 102 12 47 33ZM272 6 306 31 260 23 254 28ZM3 230 54 238 33 262ZM214 262 262 234 284 256Z" fill="#fff" />
        <path d="M276 142 301 146 304 190ZM139 28 154 4 146 34Z" fill="#fff" fillOpacity="0.45" />
        <path d="M155 67 180 26 200 47 229 20 269 62M4 149 35 159" stroke="#fff" strokeWidth="2.400" strokeLinecap="round" />
        <g stroke="#fff" strokeWidth="1.300" strokeLinecap="round">
          {FROST.map(([x, y, long]) => (
            <path key={`${x}`} d={Array.from({ length: 6 }, (_, i) => `M${x} ${y}l${(Math.cos(i * 1.05 + x) * long * 0.55).toFixed(1)} ${(Math.sin(i * 1.05 + x) * long * 0.55).toFixed(1)}l${(Math.cos(i * 1.05 + x + 0.5) * long * 0.5).toFixed(1)} ${(Math.sin(i * 1.05 + x + 0.5) * long * 0.5).toFixed(1)}`).join("")} />
          ))}
        </g>
        <path d={EDGE} stroke="#fff" strokeWidth="2.400" />
      </svg>
      <p className="skid-box-score" data-words={score.shown === null ? "" : undefined}>{score.text}</p>
      <div className="skid-box-rows" data-parts={parts.length}>
        {parts.map((part, i) => (
          <p key={part.name} style={{ marginLeft: (i * 57) / Math.max(2, parts.length), "--i": i } as CSSProperties}>
            <span className="box-fill" style={{ fontSize: boxTextSize(part.name, 15, 18) }}>{part.name}</span>
            <b className="box-fill"><BoxFigure part={part} /></b>
          </p>
        ))}
      </div>
      <p className="skid-box-line box-fill--line" style={{ fontSize: boxTextSize(line, 15, 30) }}>{line}</p>
      <button type="button" onClick={button.onPress}>{button.label}</button>
    </div>
  );
}
