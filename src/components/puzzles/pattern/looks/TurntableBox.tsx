/** Turntable's performance box: a jewelled brass dial the small wheel drives into place, turning upright as it grows. */
import type { CSSProperties } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

const point = (r: number, a: number) => `${(158 + Math.cos(a) * r).toFixed(1)} ${(158 + Math.sin(a) * r).toFixed(1)}`;
const TEETH = (() => {
  const n = 32, p = (Math.PI * 2) / n;
  let d = "";
  for (let k = 0; k < n; k++)
    for (const [r, o] of [[143, -0.5], [143, -0.29], [156.5, -0.23], [156.5, 0.23], [143, 0.29]] as const) d += `${d ? "L" : "M"}${point(r, (k + o) * p)}`;
  return `${d}Z`;
})();
const TICKS = Array.from({ length: 64 }, (_, k) => `M${point(131, (k * Math.PI) / 32)}L${point(k % 2 ? 136 : 140, (k * Math.PI) / 32)}`).join("");
const STONES = [[158, 25, "#1fdc97"], [291, 158, "#e8285e"], [158, 291, "#f0733a"], [25, 158, "#2ea6ee"]] as const;

export function TurntableBox() {
  const box = usePerformanceBox(), n = box.parts.length;
  return (
    <div className="tt-box" data-still={box.still || undefined} data-parts={n}>
      <svg viewBox="0 0 316 316" aria-hidden="true">
        <defs>
          <linearGradient id="tt-brass" x1=".15" y1=".05" x2=".85" y2=".95"><stop stopColor="#c98c33" /><stop offset=".5" stopColor="#b8782a" /><stop offset="1" stopColor="#9c5f20" /></linearGradient>
          <linearGradient id="tt-rim" x1=".15" y1=".05" x2=".85" y2=".95"><stop stopColor="#f0b44c" /><stop offset=".3" stopColor="#e2a03c" /><stop offset=".6" stopColor="#eeb14b" /><stop offset="1" stopColor="#d18a30" /></linearGradient>
          <linearGradient id="tt-foot" x1=".2" y1=".1" x2=".75" y2=".95"><stop stopOpacity="0" /><stop offset=".45" stopOpacity="0" /><stop offset="1" stopOpacity=".5" /></linearGradient>
          <radialGradient id="tt-shine" cx=".34" cy=".28" r=".42"><stop stopColor="#fff" stopOpacity=".95" /><stop offset=".45" stopColor="#fff" stopOpacity=".35" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
        </defs>
        <path d={TEETH} fill="url(#tt-brass)" stroke="#5b300f" strokeWidth="4" strokeLinejoin="round" />
        <path d={TEETH} fill="url(#tt-brass)" stroke="#ffe08a" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="158" cy="158" r="146" fill="#4c240d" />
        <circle cx="158" cy="158" r="144" fill="url(#tt-rim)" />
        <circle cx="158" cy="158" r="142.5" fill="none" stroke="#ffd67e" strokeWidth="2.5" />
        <circle cx="158" cy="158" r="136" fill="none" stroke="#b56f26" strokeWidth="3.4" />
        <path d={TICKS} stroke="#7a4415" strokeWidth="1.3" />
        <circle cx="158" cy="158" r="131" fill="#ffd987" />
        <circle cx="158" cy="158" r="127.5" fill="#6b3a18" />
        <circle cx="158" cy="158" r="126" fill="#31150a" />
        {STONES.map(([x, y, c]) => (
          <g key={c}>
            <circle cx={x} cy={y} r="15" fill="#3a1a0a" />
            <circle cx={x} cy={y} r="13.4" fill="#d9a05a" />
            <circle cx={x} cy={y} r="12.4" fill="#2a120a" />
            <circle cx={x} cy={y} r="11.8" fill={c} />
            <circle cx={x} cy={y} r="11.8" fill="url(#tt-foot)" />
            <circle cx={x} cy={y} r="11.8" fill="url(#tt-shine)" />
          </g>
        ))}
      </svg>
      <div className="tt-box-in">
        <strong className="tt-box-score" data-pending={box.score.pending || undefined}>{box.score.text}</strong>
        <i className="tt-box-rule" aria-hidden="true" />
        <div className="tt-box-parts">
          {box.parts.map((part, k) => (
            <p key={part.name} style={{ "--drop": n === 3 && k === 1 ? "21px" : n === 4 && (k === 1 || k === 2) ? "16px" : "0px" } as CSSProperties}>
              <b data-words={part.value === null || undefined}>{part.value === null ? part.text.replace(" of ", "\nof ") : part.text}</b>
              <span>{part.name}</span>
            </p>
          ))}
        </div>
        <p className="tt-box-line">{box.line}</p>
        <button type="button" className="tt-box-button" onClick={box.button.onPress}>
          {box.button.label}
        </button>
      </div>
    </div>
  );
}
