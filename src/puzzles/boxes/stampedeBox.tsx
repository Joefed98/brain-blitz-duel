/**
 * Stampede's performance box: a sandstone gate in the canyon, the squad's own multiply gate standing open in it, with the score on
 * its glass and a line of glass for each stored part. The frame is a render (public/action/stampede/box.webp); every figure
 * is the stored one (`usePerformanceBox`). The same gate for a win and a loss.
 */
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

import { FitText, twoRows, useArrival } from "./boxKit";

const GOLD = "#ffd45e";
const SAND = "#ffdcae";
/** The stored parts' names, short enough for the gate. */
const SHORT: Readonly<Record<string, string>> = { "Men picked up": "Men" };

export function StampedeBox() {
  const box = usePerformanceBox();
  const ref = useArrival<HTMLDivElement>(
    box.still,
    [
      { transform: "translateY(90px) scaleY(0.2)", opacity: 0 },
      { transform: "translateY(-8px) scaleY(1.03)", opacity: 1, offset: 0.7 },
      { transform: "none", opacity: 1 },
    ],
    { duration: 520, easing: "cubic-bezier(.2,.8,.3,1)" },
  );
  const figure = /^\d+$/.test(box.score.text);
  const rows = twoRows(box.line, 24);
  return (
    <div ref={ref} data-box="stampede" style={{ position: "relative", width: "min(350px, 92vw, 54vh)", aspectRatio: "780 / 1190", transformOrigin: "50% 100%" }}>
      <img src="/action/stampede/box.webp" alt="" aria-hidden="true" draggable={false} style={{ position: "absolute", inset: 0, width: "100%", height: "auto" }} />
      <svg viewBox="0 0 312 476" width="100%" height="100%" style={{ position: "absolute", inset: 0, display: "block", overflow: "visible" }}>
        <FitText x={156} y={figure ? 172 : 158} size={figure ? 80 : 26} max={190} style={{ fill: "#fff1d6", filter: "drop-shadow(0 0 7px #ff9a2e)", fontWeight: 900, fontStretch: "110%", fontVariantNumeric: "tabular-nums" }}>{box.score.text}</FitText>
        {box.parts.slice(0, 4).map((part, i) => (
          <g key={part.name}>
            <rect x="62" y={196 + i * 34} width="188" height="30" rx="4" fill="#2b0f07" stroke={SAND} strokeOpacity="0.5" />
            <FitText x={71} y={216.5 + i * 34} size={15} max={118} anchor="start" style={{ fill: "#fff0dc" }}>{SHORT[part.name] ?? part.name}</FitText>
            <text x="241" y={217.5 + i * 34} textAnchor="end" style={{ fontFamily: "Archivo, system-ui, sans-serif", fontWeight: 850, fontSize: 19, fill: GOLD, fontVariantNumeric: "tabular-nums" }}>
              {part.shown === null ? "" : part.shown}
              {part.shown === null || part.max === null ? null : <tspan style={{ fontWeight: 650, fontSize: 11, fill: "#e0b894" }}>{` of ${part.max}`}</tspan>}
            </text>
          </g>
        ))}
        {rows.map((row, i) => (
          <FitText key={i} x={156} y={350 + i * 17 - (rows.length - 1) * 6} size={15} max={190} style={{ fill: SAND }}>{row}</FitText>
        ))}
      </svg>
      <button
        type="button"
        onClick={box.button.onPress}
        style={{
          position: "absolute", left: "24%", width: "52%", top: "77%", height: 44, border: 0, borderRadius: 8, padding: 0, cursor: "pointer",
          background: GOLD, color: "#1a1204", fontFamily: "Archivo, system-ui, sans-serif", fontWeight: 850, fontSize: 18,
        }}
      >
        {box.button.label}
      </button>
    </div>
  );
}
