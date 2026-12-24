/**
 * Puck Rush's performance box (signed Dec 2026, finishes/sports/puckrush/performance-box): the hall's own scoreboard over the
 * table, a steel-blue cabinet with the score in neon tube on its middle screen and a part on each wing, and the dark puck
 * under it that is the way on. The puck slides in first and the board lights up behind it. The same board for a win and a
 * loss. Every word and figure is the shared box's (the stored score, its stored parts, the result line).
 */
import { useRef, type ReactNode } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

import "./puckrush-box.css";
import { scoreSize, useArrival, type Arrival } from "./arrive";

const W = 324;
const H = 284;
const CYAN = "#7df6f4";
const PINK = "#ff6cc4";

const ARRIVE: Readonly<Record<string, Arrival>> = {
  puck: { from: { opacity: 0, transform: "translate(0, -120px) scale(0.72)" }, via: [{ opacity: 1, transform: "translate(0, 7px) scale(1.03)", offset: 0.74 }], delay: 0, ms: 460 },
  board: { from: { opacity: 0, transform: "translateY(26px) scale(0.9)" }, via: [{ opacity: 1, transform: "translateY(-4px) scale(1.015)", offset: 0.7 }], delay: 260, ms: 420 },
  left: { from: { opacity: 0, transform: "translateX(26px)" }, delay: 470, ms: 320 },
  right: { from: { opacity: 0, transform: "translateX(-26px)" }, delay: 470, ms: 320 },
  words: { from: { opacity: 0, transform: "none" }, delay: 700, ms: 260 },
};

const at = (left: number, top: number, width: number, height: number) => ({ position: "absolute" as const, left, top, width, height });
const middle = { display: "flex", flexDirection: "column" as const, alignItems: "center", justifyContent: "center", textAlign: "center" as const };
const figure = { fontStretch: "84%", color: CYAN, fontWeight: 800, lineHeight: 1, fontVariantNumeric: "tabular-nums" as const, textShadow: "0 0 9px rgba(90,240,240,0.5)" };

function Part({ part, side }: { part: { name: string; text: string } | undefined; side: "left" | "right" }) {
  if (!part) return null;
  return (
    <div data-arrive={side} style={{ ...at(side === "left" ? 15 : W - 79, 62, 64, 82), ...middle, gap: 7 }}>
      <span style={{ ...figure, fontSize: 25, minHeight: 25 }}>{part.text}</span>
      <span style={{ fontSize: 12, lineHeight: 1.05, letterSpacing: "-0.01em" }}>{part.name}</span>
    </div>
  );
}

/** The cabinet: its frame, its two wing screens, the middle screen with its scan lines, and the plate for the result line. */
function Cabinet({ children }: { children: ReactNode }) {
  const wing = "M10 46L77 14V166L64 177L22 168Z";
  return (
    <div data-arrive="board" style={{ position: "absolute", inset: 0 }}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" style={{ position: "absolute", inset: 0, overflow: "visible", filter: "drop-shadow(0 12px 12px rgba(2,4,30,0.62))" }}>
        <defs>
          <linearGradient id="prb-steel" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7ea4f2" />
            <stop offset="0.12" stopColor="#5372cf" />
            <stop offset="0.5" stopColor="#2c3a8c" />
            <stop offset="1" stopColor="#1a1b52" />
          </linearGradient>
          <linearGradient id="prb-foot" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1b1744" />
            <stop offset="1" stopColor="#3a2a5e" />
          </linearGradient>
          <pattern id="prb-scan" width="4" height="4" patternUnits="userSpaceOnUse">
            <rect width="4" height="4" fill="#0d0e30" />
            <rect width="4" height="1.3" fill="#191b46" />
          </pattern>
        </defs>
        <path d={`M48 2H${W - 48}L${W - 2} 44L${W - 15} 178L${W - 62} 221H62L15 178L2 44Z`} fill="url(#prb-steel)" stroke="#0a0c30" strokeWidth="5" strokeLinejoin="round" />
        <path d={`M48 2H${W - 48}L${W - 2} 44L${W - 15} 178L${W - 62} 221H62L15 178L2 44Z`} fill="none" stroke={CYAN} strokeOpacity="0.3" strokeWidth="5" strokeLinejoin="round" />
        <path d={`M48 2H${W - 48}L${W - 2} 44L${W - 15} 178L${W - 62} 221H62L15 178L2 44Z`} fill="none" stroke="#8ff2ff" strokeWidth="1.8" strokeLinejoin="round" />
        <path d={`M40 196H${W - 40}L${W - 64} 218H64Z`} fill="url(#prb-foot)" />
        {[undefined, `translate(${W} 0) scale(-1 1)`].map((turn, i) => (
          <g key={i} transform={turn}>
            <path d={wing} fill="#11123a" stroke={PINK} strokeOpacity="0.28" strokeWidth="5.5" strokeLinejoin="round" />
            <path d={wing} fill="none" stroke={PINK} strokeWidth="1.8" strokeLinejoin="round" />
          </g>
        ))}
        <rect x="84" y="13" width={W - 168} height="158" fill="url(#prb-scan)" stroke="#070820" strokeWidth="3" />
        <path d={`M91 103H${W - 91}`} stroke={PINK} strokeOpacity="0.3" strokeWidth="5" />
        <path d={`M91 103H${W - 91}`} stroke={PINK} strokeWidth="1.8" />
        <rect x="24" y="173" width={W - 48} height="36" fill="#0c0d2c" />
        <path d={`M24 173H${W - 24}`} stroke="#6f7fc0" strokeOpacity="0.5" />
      </svg>
      {children}
    </div>
  );
}

export function PuckRushBox() {
  const box = usePerformanceBox();
  const root = useRef<HTMLDivElement | null>(null);
  useArrival(root, box.still, ARRIVE);
  const [goals, right, under] = box.parts;
  const n = box.count("goals");
  const left = goals && n !== null ? { ...goals, name: `${n} ${n === 1 ? "goal" : "goals"}` } : goals;
  const figures = /^\d+$/.test(box.score.text);
  return (
    <div ref={root} data-box="puckrush" style={{ position: "relative", width: W, height: H, color: "#ffffff", fontWeight: 700 }}>
      <Cabinet>
        <strong
          style={{
            ...at(84, 16, W - 168, 84),
            ...middle,
            ...figure,
            fontSize: scoreSize(box.score.text, 67, 24),
            letterSpacing: "0.02em",
            textShadow: "0 0 13px rgba(70,230,240,0.75)",
            ...(figures ? { color: "#123058", WebkitTextStroke: `2px ${CYAN}` } : {}),
          }}
        >
          {box.score.text}
        </strong>
        <Part part={left} side="left" />
        <Part part={right} side="right" />
        {under ? (
          <div style={{ ...at(84, 108, W - 168, 60), ...middle, gap: 5 }}>
            <span style={{ fontSize: 14, lineHeight: 1.05 }}>{under.name}</span>
            <span style={{ ...figure, fontSize: 23, minHeight: 23 }}>{under.text}</span>
          </div>
        ) : null}
        <p data-arrive="words" style={{ ...at(28, 175, W - 56, 32), ...middle, margin: 0, fontSize: 14, lineHeight: 1.05 }}>{box.line}</p>
      </Cabinet>
      <button type="button" data-arrive="puck" onClick={box.button.onPress} style={{ ...at(W / 2 - 76, 211, 152, 72), background: "transparent", border: 0, padding: 0, cursor: "pointer" }}>
        <svg width="152" height="72" viewBox="0 0 152 72" aria-hidden="true" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <defs>
            <radialGradient id="prb-puck" cy="0.72">
              <stop offset="0" stopColor="#3a1d4c" />
              <stop offset="0.7" stopColor="#191338" />
              <stop offset="1" stopColor="#100d2c" />
            </radialGradient>
          </defs>
          <ellipse cx="76" cy="42" rx="74" ry="29" fill="#05061c" />
          <ellipse cx="76" cy="37" rx="73.5" ry="28.5" fill={PINK} />
          <ellipse cx="76" cy="31.5" rx="74" ry="28.8" fill="#0f1036" />
          <ellipse cx="76" cy="30.5" rx="70" ry="26.5" fill="url(#prb-puck)" stroke={CYAN} strokeWidth="2" />
        </svg>
        <span style={{ ...at(0, 0, 152, 61), ...middle, color: CYAN, fontWeight: 800, fontSize: 16, letterSpacing: "0.03em", textTransform: "uppercase" }}>{box.button.label}</span>
      </button>
    </div>
  );
}
