/**
 * Meteor's performance box (the signed December 2026 pictures): the comet flies one ring round a disc of deep space, its
 * beads lighting along the spectrum behind it. The gold star carries the score, a smaller star each stored part. Every
 * figure comes from `usePerformanceBox()`.
 */
import type { CSSProperties } from "react";
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { BOX_TOP, FitText, settle, useAssembly } from "./retroBoxKit";

/** The signed name of the stored part that goes by another. */
const NAMES: Record<string, string> = { "Enclosed stars": "Loop bonus" };
const SIZE = 330;
const C = SIZE / 2;
const RING = 155;
const BEADS = 60;
const ARCS = ["#9A66FF", "#C44BFF", "#FF45B0", "#FF655C", "#FF9A20", "#FFDD2E"] as const;
const PARTS = [
  { x: -98, y: -28, col: "#59F1FF", star: "#59F1FF" },
  { x: 0, y: 17, col: "#FFC44E", star: "#FFC44E" },
  { x: 98, y: -28, col: "#E3CBFF", star: "#A97BFF" },
] as const;
/** snakeRev 19 (the rush) scores two parts: the stars and the gold stars, side by side under the big star. */
const PAIR = [
  { x: -68, y: 2, col: "#59F1FF", star: "#59F1FF" },
  { x: 68, y: 2, col: "#FFC44E", star: "#FFC44E" },
] as const;
const round = (v: number) => Math.round(v * 100) / 100;
const star = (cx: number, cy: number, r: number, inner = 0.5) =>
  Array.from({ length: 10 }, (_, i) => {
    const q = -Math.PI / 2 + (i * Math.PI) / 5;
    const d = i % 2 ? r * inner : r;
    return [round(cx + Math.cos(q) * d), round(cy + Math.sin(q) * d)] as const;
  });
const points = (L: readonly (readonly [number, number])[]) => L.map((p) => p.join(",")).join(" ");
/** The score's star, drawn a little flat (74 px of rise to 85 of reach), as the signed box has it. */
const HEART = C - 54.5;
const BIG = star(C, 0, 85, 0.49).map(([x, y]) => [x, round(HEART + y * 0.87)] as const);
const DOTS = Array.from({ length: 34 }, (_, i) => {
  const q = i * 2.399;
  const d = 22 + 116 * Math.sqrt((i + 0.5) / 34);
  return [round(C + Math.cos(q) * d), round(C + Math.sin(q) * d), i % 3 ? 0.8 : 1.3] as const;
});
const placed = (x: number, y: number, w: number): CSSProperties => ({ position: "absolute", left: C + x - w / 2, top: C + y, width: w, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" });

export function SnakeBox() {
  const { score, parts, line, button, still } = usePerformanceBox();
  // The ring is the clock everything else follows: twelve steps round, then the line and the button.
  const step = useAssembly(14, still, 65);
  const lit = Math.min(BEADS, step * 5);
  const spots = parts.length === 2 ? PAIR : PARTS;
  const lead = (lit / BEADS) * Math.PI * 2 - Math.PI / 2 - (lit === BEADS ? 0.105 : 0);
  return (
    <div data-snake-box="" style={{ position: "relative", top: BOX_TOP, width: SIZE, height: SIZE, fontFamily: "var(--jz-font)" }}>
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <defs>
          <radialGradient id="snake-box-space" cx="42%" cy="34%" r="75%">
            <stop offset="0" stopColor="#5A1C94" />
            <stop offset="0.5" stopColor="#331066" />
            <stop offset="1" stopColor="#170736" />
          </radialGradient>
          <radialGradient id="snake-box-halo">
            <stop offset="0.8" stopColor="#B04BFF" stopOpacity="0" />
            <stop offset="0.9" stopColor="#B04BFF" stopOpacity="0.45" />
            <stop offset="1" stopColor="#B04BFF" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="snake-box-sheen" x2="0" y2="1">
            <stop stopColor="white" stopOpacity="0.8" />
            <stop offset="0.42" stopColor="white" stopOpacity="0.05" />
            <stop offset="1" stopColor="black" stopOpacity="0.18" />
          </linearGradient>
          {ARCS.map((col, i) => (
            <radialGradient key={col} id={`snake-box-lit-${i}`}>
              <stop offset="0.3" stopColor={col} stopOpacity="0.32" />
              <stop offset="0.65" stopColor={col} stopOpacity="0.11" />
              <stop offset="1" stopColor={col} stopOpacity="0" />
            </radialGradient>
          ))}
        </defs>
        <circle cx={C} cy={C} r={RING + 2} fill="url(#snake-box-space)" />
        <circle cx={C} cy={C} r={RING + 18} fill="url(#snake-box-halo)" />
        {DOTS.map(([x, y, r]) => (
          <circle key={`${x}.${y}`} cx={x} cy={y} r={r} fill="#FFFFFF" opacity="0.6" />
        ))}
        {Array.from({ length: BEADS }, (_, i) => {
          const q = ((i + 0.5) / BEADS) * Math.PI * 2 - Math.PI / 2;
          const x = round(C + Math.cos(q) * RING);
          const y = round(C + Math.sin(q) * RING);
          const arc = Math.floor((i / BEADS) * ARCS.length);
          const col = ARCS[arc]!;
          return i < lit ? (
            <g key={i}>
              <circle cx={x} cy={y} r="24" fill={`url(#snake-box-lit-${arc})`} />
              <circle cx={x} cy={y} r="8" fill={col} />
              <circle cx={x} cy={y} r="8" fill="url(#snake-box-sheen)" />
            </g>
          ) : (
            <circle key={i} cx={x} cy={y} r="4.6" fill="none" stroke="#B592FF" strokeWidth="1.2" />
          );
        })}
        {step > 0 ? <polygon points={points(star(round(C + Math.cos(lead) * RING), round(C + Math.sin(lead) * RING), 12))} fill="#FFFFFF" style={{ filter: "drop-shadow(0 0 5px #FFFFFF)" }} /> : null}
        <g style={{ filter: "drop-shadow(0 0 9px rgba(255,190,60,0.45))" }}>
          <polygon points={points(BIG)} fill="#FFE070" stroke="#FFF0A8" strokeWidth="3" strokeLinejoin="round" />
          {BIG.map((p, i) => {
            const n = BIG[(i + 1) % 10]!;
            return i % 2 ? <polygon key={i} points={points([p, n, [C, HEART]])} fill="#FFB520" /> : null;
          })}
        </g>
      </svg>
      <div style={{ ...placed(0, -79, 104), color: "#35104F", lineHeight: 1, height: 44, justifyContent: "center" }}>
        <div style={{ width: 104 }}>
          <FitText px={score.pending ? 17 : 42} style={{ fontWeight: 800, transform: score.pending ? undefined : "scaleX(0.93)", fontStyle: score.pending ? "normal" : "italic", fontVariantNumeric: "tabular-nums" }}>{score.text}</FitText>
        </div>
      </div>
      {parts.slice(0, 3).map((part, i) => {
        const at = spots[i]!;
        const wide = parts.length === 2 ? 118 : i === 1 ? 128 : 84;
        return (
          <div key={part.name} style={{ ...placed(at.x, at.y - 9, wide), lineHeight: 1, ...settle(step >= 3 + i * 3, still, "scale(0.6)", 220) }}>
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" style={{ filter: `drop-shadow(0 0 4px ${at.star})` }}>
              <polygon points={points(star(9, 9.6, 8.6))} fill={at.star} />
            </svg>
            <span style={{ marginTop: 1, fontWeight: 700, fontSize: 24, transform: "scaleX(0.9)", color: at.col, fontVariantNumeric: "tabular-nums", minHeight: 23, textShadow: "0 1px 3px rgba(16,4,40,0.7)" }}>{part.text}</span>
            <span style={{ marginTop: 3, width: wide, color: "#FFFFFF", fontWeight: 800, fontSize: 13, lineHeight: 1.05, textTransform: "uppercase" }}>{NAMES[part.name] ?? part.name}</span>
          </div>
        );
      })}
      <div style={{ ...placed(0, 72, 206), height: 27, justifyContent: "center", color: "#FFEFC2", fontWeight: 800, lineHeight: 1.05, textTransform: "uppercase", ...settle(step >= 13, still, "translateY(8px)") }}>
        <div style={{ width: 206 }}>
          <FitText px={15}>{line}</FitText>
        </div>
      </div>
      <div style={{ ...placed(0, 95, 128), ...settle(step >= 14, still, "translateY(10px)") }}>
        <button type="button" onClick={button.onPress} style={{ width: 128, height: 44, padding: "5px 0", border: 0, background: "none" }}>
          <span style={{ display: "flex", height: 34, alignItems: "center", justifyContent: "center", borderRadius: 17, background: "#FFC94F", color: "#14101F", fontWeight: 800, fontSize: 14, textTransform: "uppercase" }}>{button.label}</span>
        </button>
      </div>
    </div>
  );
}
