/**
 * Swish's performance box (signed Dec 2026, finishes/sports/bintoss/performance-box): the office's red bin seen from the
 * throw. Its mouth carries the score between the two handles, its side a round badge for each part, the result line and the
 * way on. The same bin for a win and a loss. Every word and figure is the shared box's (the stored score, its stored
 * parts, the result line).
 */
import { useRef } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

import { scoreSize, storedCounts, useArrival, type Arrival } from "./arrive";

import "./swish-box.css";

const W = 312;
const H = 292;
const CREAM = "#fff3cc";

const ARRIVE: Readonly<Record<string, Arrival>> = {
  mouth: { from: { opacity: 0, transform: "translateY(-120px) scale(1.12)" }, via: [{ opacity: 1, transform: "translateY(6px) scale(0.985, 1.05)", offset: 0.7 }], delay: 0, ms: 380 },
  body: { from: { opacity: 0, transform: "scaleY(0.12)" }, via: [{ opacity: 1, transform: "scaleY(1.03)", offset: 0.78 }], delay: 340, ms: 380 },
  badge: { from: { opacity: 0, transform: "scale(0.4)" }, via: [{ opacity: 1, transform: "scale(1.06)", offset: 0.7 }], delay: 660, ms: 280 },
  words: { from: { opacity: 0, transform: "translateY(10px)" }, delay: 780, ms: 260 },
};

const at = (left: number, top: number, width: number, height: number) => ({ position: "absolute" as const, left, top, width, height });

export function SwishBox() {
  const box = usePerformanceBox();
  const root = useRef<HTMLDivElement | null>(null);
  useArrival(root, box.still, ARRIVE);
  // The stored part, then the signed counts the result holds: calls met, and the two-item calls among them.
  const counts = storedCounts(box, [["called", "Called"], ["doubles", "Pairs"]]);
  const parts = counts.length === 2 ? [...box.parts.slice(0, 1), ...counts] : box.parts.slice(0, 3);
  const badge = 78;
  const span = parts.length * badge + (parts.length - 1) * 8;
  return (
    <div ref={root} data-box="bintoss" style={{ position: "relative", width: W, height: H, color: CREAM, fontWeight: 700 }}>
      <svg data-arrive="body" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" style={{ ...at(0, 0, W, H), overflow: "visible", filter: "drop-shadow(0 10px 10px rgba(30,6,4,0.55))", transformOrigin: "156px 56px" }}>
        <defs>
          <linearGradient id="swb-side" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#7d0f14" />
            <stop offset="0.12" stopColor="#b8201a" />
            <stop offset="0.29" stopColor="#ef5a34" />
            <stop offset="0.42" stopColor="#c62a1c" />
            <stop offset="0.63" stopColor="#8a1020" />
            <stop offset="0.8" stopColor="#c02418" />
            <stop offset="0.93" stopColor="#b01c18" />
            <stop offset="1" stopColor="#6c0c12" />
          </linearGradient>
          <linearGradient id="swb-under" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3a0408" stopOpacity="0.5" />
            <stop offset="1" stopColor="#3a0408" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d="M4 58 L47 262 Q50 279 70 284 Q156 299 242 284 Q262 279 265 262 L308 58 Z" fill="url(#swb-side)" />
        <path d="M4 58 Q30 118 156 118 Q282 118 308 58 L300 98 Q262 132 156 132 Q50 132 12 98 Z" fill="url(#swb-under)" />
        {[229, 277].map((y) => (
          <g key={y}>
            <path d={`M${y === 229 ? 50 : 52} ${y} H${y === 229 ? 262 : 260}`} stroke="#5c0a10" strokeWidth="3" />
            <path d={`M${y === 229 ? 50 : 52} ${y + 2.4} H${y === 229 ? 262 : 260}`} stroke="#ff9a72" strokeOpacity="0.8" strokeWidth="1.2" />
          </g>
        ))}
      </svg>
      {parts.map((part, i) => (
        <div key={part.name} data-arrive="badge" style={{ ...at((W - span) / 2 + i * (badge + 8), parts.length === 3 && i !== 1 ? 108 : 116, badge, badge), borderRadius: 999, border: "2px solid #ffb27e", background: "#a5161a", boxShadow: "inset 0 3px 8px rgba(60,2,6,0.7)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4, textAlign: "center" }}>
          <span style={{ fontSize: 26, lineHeight: 1, fontWeight: 800, minHeight: 26, color: "#ffffff", fontVariantNumeric: "tabular-nums" }}>{part.text}</span>
          <span style={{ fontSize: 13, lineHeight: 1.05 }}>{part.name}</span>
        </div>
      ))}
      <p data-arrive="words" style={{ ...at(43, 198, 226, 28), margin: 0, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", fontSize: 14, lineHeight: 1.05 }}>{box.line}</p>
      <div data-arrive="words" style={at(68, 229, 176, 48)}>
        <button type="button" onClick={box.button.onPress} style={{ width: "100%", height: "100%", background: "transparent", border: 0, padding: "6px 3px", cursor: "pointer" }}>
          <span style={{ display: "flex", height: "100%", alignItems: "center", justifyContent: "center", borderRadius: 11, background: "linear-gradient(#ffe48c, #f8b62c)", boxShadow: "inset 0 -2px 0 #c9791a, 0 2px 3px rgba(60,6,4,0.5)", color: "#4a1408", fontWeight: 800, fontSize: 16, letterSpacing: "0.02em", textTransform: "uppercase" }}>{box.button.label}</span>
        </button>
      </div>
      <div data-arrive="mouth" style={at(0, 0, W, 112)}>
        <svg width={W} height="112" viewBox={`0 0 ${W} 112`} aria-hidden="true" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <defs>
            <linearGradient id="swb-in" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#4a0a10" />
              <stop offset="0.5" stopColor="#a51a18" />
              <stop offset="1" stopColor="#f07a34" />
            </linearGradient>
            <linearGradient id="swb-rim" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff1ea" />
              <stop offset="0.6" stopColor="#f0d0c6" />
              <stop offset="1" stopColor="#b98078" />
            </linearGradient>
          </defs>
          <ellipse cx="156" cy="56" rx="156" ry="56" fill="url(#swb-rim)" />
          <ellipse cx="156" cy="55.5" rx="148.5" ry="48.5" fill="url(#swb-in)" />
          {[45, 267].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy="55" rx="15" ry="25" fill="#7a1a22" />
              <ellipse cx={x} cy="55" rx="9.5" ry="19" fill="#360508" />
            </g>
          ))}
        </svg>
        <strong style={{ ...at(64, 14, 184, 86), display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", fontStretch: "90%", fontWeight: 800, fontSize: scoreSize(box.score.text, 66, 24), lineHeight: 1, textShadow: "0 2px 0 #5c0a10, 0 4px 7px rgba(50,4,6,0.6)", fontVariantNumeric: "tabular-nums" }}>{box.score.text}</strong>
      </div>
    </div>
  );
}
