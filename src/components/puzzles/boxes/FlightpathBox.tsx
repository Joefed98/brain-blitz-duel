/**
 * Flightpath's performance box (signed Dec 2026, finishes/sports/bullseye/performance-box): the shooting marker's board, a
 * cut wooden panel pinned over the field, its target face carrying the score in the gold. The same board for a win and a
 * loss. Every word and figure is the shared box's (the stored score, its stored parts, the result line).
 */
import { useRef } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { BULLSEYE_REV_BUILD, BULLSEYE_REV_SETS } from "@/lib/arcade/flight10";

import { scoreSize, useArrival, type Arrival } from "./arrive";

import "./flightpath-box.css";

const W = 315;
const H = 268;
const EDGE = "84.5,1.5 177,1.5 177,18.5 313,18.5 313,221 200,221 200,266.5 45,266.5 45,220 1.5,173.5 1.5,85.5 32,29";
const FACE = [[84.7, "#ffffff"], [75, "#26212a"], [65, "#1288c0"], [55, "#d82e28"], [45, "#ffd02f"]] as const;
const INK = "#16382f";
const PARTS_AT = [[47, "#f0dcab"], [123, "#e4d9bd"]] as const;

const ARRIVE: Readonly<Record<string, Arrival>> = {
  face: { from: { opacity: 0, transform: "scale(1.35)" }, via: [{ opacity: 1, transform: "scale(0.97)", offset: 0.75 }], delay: 0, ms: 340 },
  board: { from: { opacity: 0, transform: "translateX(-46px) scaleX(0.6)" }, delay: 300, ms: 360 },
  panel: { from: { opacity: 0, transform: "translateX(-18px)" }, delay: 520, ms: 280 },
  tab: { from: { opacity: 0, transform: "translateY(-26px)" }, delay: 720, ms: 300 },
};

const at = (left: number, top: number, width: number, height: number) => ({ position: "absolute" as const, left, top, width, height });

function Pin({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <ellipse cx={x + 0.4} cy={y + 3.4} rx="8" ry="7.2" fill="#4a0f14" />
      <circle cx={x} cy={y} r="7.6" fill="#cc3227" />
      <circle cx={x - 2.4} cy={y - 3} r="2" fill="#ffffff" opacity="0.75" />
    </g>
  );
}

export function FlightpathBox() {
  const box = usePerformanceBox();
  const root = useRef<HTMLDivElement | null>(null);
  useArrival(root, box.still, ARRIVE);
  // The signed second lines, from the stored rings and inner tens (bullRev 11: a ring counts one and a half times; bullRev 13 pays gold points, its own part's name).
  const { total, xs, bullRev } = box.stored;
  const sets = typeof bullRev === "number" && bullRev >= BULLSEYE_REV_SETS;
  const gold = sets && (bullRev as number) >= BULLSEYE_REV_BUILD;
  const under = [sets && !gold && typeof total === "number" ? `${total} × 1.5` : null, sets && typeof xs === "number" ? `${xs} inner X` : null];
  const parts = box.parts.slice(0, 2);
  return (
    <div ref={root} data-box="bullseye" style={{ position: "relative", width: W, height: H, color: INK, fontWeight: 700 }}>
      <svg data-arrive="board" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" style={{ ...at(0, 0, W, H), overflow: "visible", filter: "drop-shadow(0 9px 9px rgba(4,20,8,0.5))", transformOrigin: "95px 119px" }}>
        <defs>
          <linearGradient id="fpb-wood" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#e2d6b8" />
            <stop offset="0.16" stopColor="#fdf0cf" />
            <stop offset="1" stopColor="#fdf0cf" />
          </linearGradient>
        </defs>
        <polygon points={EDGE} fill="url(#fpb-wood)" stroke="#c8965c" strokeWidth="3.6" strokeLinejoin="miter" />
        <path d="M181 22 H309 V217" fill="none" stroke="#8a6a3a" strokeOpacity="0.16" strokeWidth="6" />
        <Pin x={84.5} y={33} />
        <Pin x={281.5} y={32} />
      </svg>
      <div data-arrive="tab" style={at(49, 224, 147, 39.5)}>
        <button type="button" onClick={box.button.onPress} style={{ ...at(0, -5, 147, 48), background: "transparent", border: 0, padding: "5px 0 3.5px", cursor: "pointer", borderRadius: 0 }}>
          <span style={{ display: "flex", height: "100%", alignItems: "center", justifyContent: "center", background: INK, boxShadow: "inset 0 -2px 0 #6f7568", color: "#fdf0cf", fontWeight: 800, fontSize: 16, letterSpacing: "0.01em", textTransform: "uppercase" }}>{box.button.label}</span>
        </button>
      </div>
      <div data-arrive="face" style={at(10.8, 34.3, 169.4, 169.4)}>
        <svg width="169.4" height="169.4" viewBox="-84.7 -84.7 169.4 169.4" aria-hidden="true" style={{ position: "absolute", inset: 0 }}>
          {FACE.map(([r, fill]) => <circle key={r} r={r} fill={fill} />)}
        </svg>
        <strong style={{ ...at(42, 42, 85.4, 85.4), display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", letterSpacing: "0.04em", fontWeight: 700, fontSize: scoreSize(box.score.text, 38, 14), lineHeight: 1.1, fontVariantNumeric: "tabular-nums" }}>{box.score.text}</strong>
      </div>
      {parts.map((part, i) => (
        <div key={part.name} data-arrive="panel" style={{ ...at(191.5, PARTS_AT[i]![0], 110.5, 64), background: PARTS_AT[i]![1], display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6, textAlign: "center" }}>
          <span style={{ color: "#8c1d1c", fontSize: 24, letterSpacing: "0.06em", lineHeight: 1, fontWeight: 700, minHeight: 25, fontVariantNumeric: "tabular-nums" }}>{part.text}</span>
          <span style={{ fontSize: 14, lineHeight: 1.05 }}>{under[i] ?? part.name}</span>
        </div>
      ))}
      <p data-arrive="panel" style={{ ...at(38, 200, 268, 19), margin: 0, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", fontSize: 14, lineHeight: 1.1 }}>{box.line}</p>
    </div>
  );
}
