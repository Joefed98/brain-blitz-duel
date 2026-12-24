/**
 * Ringer's performance box (signed Dec 2026, finishes/sports/alleyroll/performance-box): three fair tickets off the
 * cabinet's own roll, dealt one over another. The first carries the score by its star, the second the parts, the third the
 * result line and the way on. The same tickets for a win and a loss. Every word and figure is the shared box's (the stored
 * score, its stored parts, the result line).
 */
import { useRef, type ReactNode } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

import { scoreSize, storedCounts, useArrival, type Arrival } from "./arrive";

import "./ringer-box.css";

const W = 318;
const H = 330;
const INK = "#8a1a12";
const DARK = "#43120a";

const deal = (delay: number): Arrival => ({ from: { opacity: 0, transform: "translate(-30px, 150px) rotate(-16deg) scale(0.5)" }, via: [{ opacity: 1, transform: "translate(0, -7px) rotate(1.4deg) scale(1.03)", offset: 0.72 }], delay, ms: 420 });
const ARRIVE: Readonly<Record<string, Arrival>> = {
  one: deal(0),
  two: deal(170),
  three: deal(340),
  words: { from: { opacity: 0, transform: "translateY(8px)" }, delay: 760, ms: 260 },
};

const at = (left: number, top: number, width: number, height: number) => ({ position: "absolute" as const, left, top, width, height });

const starPath = (r: number, inner: number) =>
  Array.from({ length: 10 }, (_, i) => {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const q = i % 2 ? inner : r;
    return `${i ? "L" : "M"}${(q * Math.cos(a)).toFixed(2)} ${(q * Math.sin(a)).toFixed(2)}`;
  }).join("") + "Z";

/** One ticket: chamfered card stock, its rules, and the punched holes down both ends. */
function Ticket({ name, x, y, w, h, turn, children }: { name: string; x: number; y: number; w: number; h: number; turn: number; children: ReactNode }) {
  const c = 11;
  const edge = (d: number) => `M${c + d * 0.6} ${d}H${w - c - d * 0.6}L${w - d} ${c + d * 0.6}V${h - c - d * 0.6}L${w - c - d * 0.6} ${h - d}H${c + d * 0.6}L${d} ${h - c - d * 0.6}V${c + d * 0.6}Z`;
  const holes = Math.max(4, Math.round((h - 30) / 13));
  return (
    <div style={{ ...at(x, y, w, h), transform: `rotate(${turn}deg)` }}>
      <div data-arrive={name} style={{ position: "absolute", inset: 0 }}>
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" style={{ position: "absolute", inset: 0, overflow: "visible", filter: "drop-shadow(0 7px 7px rgba(40,6,4,0.6))" }}>
          <defs>
            <linearGradient id={`rgb-${name}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffe07c" />
              <stop offset="0.34" stopColor="#ffbe45" />
              <stop offset="0.72" stopColor="#ff9d2c" />
              <stop offset="1" stopColor="#ffb647" />
            </linearGradient>
            <radialGradient id={`rgg-${name}`}>
              <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
              <stop offset="0.4" stopColor="#fff3c4" stopOpacity="0.5" />
              <stop offset="1" stopColor="#fff3c4" stopOpacity="0" />
            </radialGradient>
          </defs>
          <path d={edge(0)} fill="#a3200f" />
          <path d={edge(2)} fill={`url(#rgb-${name})`} />
          <path d={edge(3.4)} fill="none" stroke="#fff0b4" strokeOpacity="0.8" strokeWidth="1.2" />
          <path d={edge(8)} fill="none" stroke="#a3300f" strokeWidth="1.4" />
          {Array.from({ length: holes }, (_, i) => {
            const cy = 19 + (i * (h - 38)) / (holes - 1);
            return (
              <g key={i} fill="#5c140a">
                <circle cx="5.6" cy={cy} r="1.9" />
                <circle cx={w - 5.6} cy={cy} r="1.9" />
              </g>
            );
          })}
          <ellipse cx={w * 0.74} cy="6" rx={w * 0.17} ry="13" fill={`url(#rgg-${name})`} />
        </svg>
        {children}
      </div>
    </div>
  );
}

function Star({ size, fill, ring }: { size: number; fill: string; ring?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="-24 -24 48 48" aria-hidden="true" style={{ display: "block", flex: "none" }}>
      {ring ? (
        <>
          <path d={starPath(23, 10.4)} fill={INK} />
          <path d={starPath(18.5, 8.2)} fill="#ffe9a8" />
          <path d={starPath(14.5, 6.3)} fill={fill} />
        </>
      ) : (
        <path d={starPath(22, 9.4)} fill={fill} />
      )}
    </svg>
  );
}

const middle = { display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center" as const };

export function RingerBox() {
  const box = usePerformanceBox();
  const root = useRef<HTMLDivElement | null>(null);
  useArrival(root, box.still, ARRIVE);
  // The stored part, then the signed counts the result holds: balls in a gold cup, and balls in off the back cushion.
  const counts = storedCounts(box, [["called", "Gold cups"], ["banks", "Bank shots"]]);
  const parts = counts.length === 2 ? [...box.parts.slice(0, 1), ...counts] : box.parts.slice(0, 3);
  return (
    <div ref={root} data-box="alleyroll" style={{ position: "relative", width: W, height: H, color: DARK, fontWeight: 700 }}>
      <Ticket name="one" x={2} y={9} w={238} h={98} turn={5}>
        <div style={{ ...at(18, 24, 52, 50), ...middle }}>
          <Star size={48} fill={INK} ring />
        </div>
        <span style={{ ...at(76, 9, 1.5, 80), background: "#a3300f" }} />
        <strong style={{ ...at(80, 10, 148, 78), ...middle, color: INK, fontStretch: "80%", fontWeight: 800, fontSize: scoreSize(box.score.text, 66, 22), lineHeight: 1, fontVariantNumeric: "tabular-nums", textShadow: "0 1px 0 rgba(255,240,180,0.8)" }}>{box.score.text}</strong>
      </Ticket>
      <Ticket name="two" x={66} y={117} w={246} h={96} turn={-3.6}>
        <div style={{ ...at(16, 9, 214, 78), display: "flex" }}>
          {parts.map((part, i) => (
            <div key={part.name} style={{ flex: 1, minWidth: 0, borderLeft: i ? "1.5px solid #a3300f" : undefined, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 5, textAlign: "center" }}>
              <span style={{ fontStretch: "80%", fontSize: 30, lineHeight: 1, minHeight: 30, fontWeight: 800, color: INK, fontVariantNumeric: "tabular-nums" }}>{part.text}</span>
              <span style={{ fontSize: 14, lineHeight: 1.05, padding: parts.length > 2 ? "0 8px" : undefined }}>{part.name}</span>
            </div>
          ))}
        </div>
      </Ticket>
      <Ticket name="three" x={30} y={226} w={232} h={98} turn={2.4}>
        <p data-arrive="words" style={{ ...at(17, 11, 198, 32), ...middle, margin: 0, fontSize: 14.5, lineHeight: 1.05 }}>{box.line}</p>
        <button type="button" onClick={box.button.onPress} style={{ ...at(17, 42, 198, 48), background: "transparent", border: 0, padding: "5px 0 5px", cursor: "pointer" }}>
          <span style={{ display: "flex", height: "100%", alignItems: "center", justifyContent: "space-between", padding: "0 9px", background: "#9c1c16", boxShadow: "inset 0 2px 4px rgba(60,2,4,0.6)", color: "#fff0c4", fontWeight: 800, fontSize: 16, letterSpacing: "0.02em", textTransform: "uppercase" }}>
            <Star size={16} fill="#ffd27a" />
            <span>{box.button.label}</span>
            <Star size={16} fill="#ffd27a" />
          </span>
        </button>
      </Ticket>
    </div>
  );
}
