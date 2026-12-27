/**
 * One Bolt's performance box (27 Dec 2026): the mockup's own object, six of the hall's rubber posts with a live rail between
 * each two. It drops in and its rails flare. The same object for a win and a loss; every figure is the stored one
 * (`usePerformanceBox`).
 */
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { ACTION_ART } from "@/lib/arcade/actionArt.data";

import { BoxVeil, digitsOf, FitText, useArrival } from "./boxKit";

const GOLD = "#ffe94a";
const SHORT: Readonly<Record<string, string>> = { "First bolt": "First go" };

export function OneboltBox() {
  const box = usePerformanceBox();
  const ref = useArrival<HTMLDivElement>(
    box.still,
    [
      { transform: "scale(1.5) rotate(18deg)", opacity: 0, filter: "brightness(2.4)" },
      { transform: "scale(0.97) rotate(0deg)", opacity: 1, filter: "brightness(1.7)", offset: 0.6 },
      { transform: "none", filter: "brightness(1)" },
    ],
    { duration: 560, easing: "cubic-bezier(.2,.8,.3,1)" },
  );
  const digits = digitsOf(box.score.text);
  return (
    <>
      <BoxVeil still={box.still} shade={0.42} />
      <div ref={ref} data-box="onebolt" style={{ position: "relative", width: "min(384px, 98vw)", aspectRatio: "400 / 460" }}>
        <svg viewBox="0 0 400 460" width="100%" height="100%" style={{ display: "block", overflow: "visible" }}>
          <path d="M200 46L340 128V332L200 414L60 332V128z" fill="#1b1d1f" stroke="#ffdf1a" strokeWidth="4" />
          <image href={`/action/onebolt/box.webp?v=${ACTION_ART["onebolt/box"]}`} width="400" height="460" />
          <FitText x={200} y={digits ? 164 : 152} size={digits ? 82 : 24} max={196} style={{ fill: GOLD, fontWeight: 900, fontVariantNumeric: "tabular-nums" }}>{box.score.text}</FitText>
          {box.parts.slice(0, 3).map((part, i) => (
            <g key={part.name}>
              <FitText x={84} y={202 + i * 25} size={15} max={124} anchor="start" style={{ fill: "#ffffff", fontWeight: 600 }}>{SHORT[part.name] ?? part.name}</FitText>
              <text x={316} y={202 + i * 25} textAnchor="end" style={{ fontFamily: "Archivo, system-ui, sans-serif", fontVariantNumeric: "tabular-nums", fontSize: 13, fontWeight: 600, fill: "#d3d6d9" }}>
                <tspan style={{ fontSize: 19, fontWeight: 850, fill: GOLD }}>{part.shown === null ? part.text : part.shown}</tspan>
                {part.shown !== null && part.max !== null ? ` of ${part.max}` : ""}
              </text>
            </g>
          ))}
          <FitText x={200} y={282} size={14} max={236} style={{ fill: "#ffffff", fontWeight: 700 }}>{box.line}</FitText>
        </svg>
        <button
          type="button"
          onClick={box.button.onPress}
          style={{ position: "absolute", left: "28.5%", top: "63.7%", width: "43%", height: "10%", minHeight: 44, border: 0, padding: 0, cursor: "pointer", borderRadius: 12, background: "linear-gradient(180deg, #F2D9A0, #D9B46A)", color: "#1A1430", fontFamily: "Archivo, system-ui, sans-serif", fontWeight: 800, fontSize: 17 }}
        >
          {box.button.label}
        </button>
      </div>
    </>
  );
}
export { OneboltBox as Box };
