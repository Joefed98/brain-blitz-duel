/**
 * Moon Climb's performance box (December 2026): one of the temple's own paper lanterns, let down on its ring and swinging to
 * rest, with a small one at each side for the parts and a gold plate hung beneath it. Lit for a summit, burned low for a loss;
 * the same lantern for both. Every figure is the stored one (`usePerformanceBox`).
 */
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

import { digitsOf, FitText, twoRows, useArrival } from "./boxKit";

const WOOD = "#521530";
const DEEP = "#3a0d24";
const GOLD = "#ffd86b";
const PALE = "#fff3a8";
const FONT = "Archivo, system-ui, sans-serif";
const PLEATS = Array.from({ length: 13 }, (_, i) => 141.5 + i * 9);
/** The two small lanterns: centre, and how far down the first part's hangs against the second's. */
const SIDES = [{ x: 72, y: 205 }, { x: 318, y: 228 }] as const;

export function RicochetBox() {
  const box = usePerformanceBox();
  const ref = useArrival<HTMLDivElement>(
    box.still,
    [
      { transform: "translateY(-105vh) rotate(-9deg)" },
      { transform: "translateY(0) rotate(-8deg)", offset: 0.5, easing: "ease-in-out" },
      { transform: "rotate(5deg)", offset: 0.7, easing: "ease-in-out" },
      { transform: "rotate(-2deg)", offset: 0.87, easing: "ease-in-out" },
      { transform: "none" },
    ],
    { duration: 1250, easing: "cubic-bezier(.2,.7,.3,1)" },
  );
  const digits = digitsOf(box.score.text);
  const win = box.outcome.result === "win";
  const paper = win ? ["#ce461e", "#af221c", "#871422"] : ["#922831", "#7c1f33", "#60132a"];
  const small = win ? "#b9252a" : "#7f1f35";
  // The stored line is the climb in metres ("167 of 190 m"); the signed lantern says how it ended. Any other line is said as it is.
  const said = box.outcome.result === "win" ? "Summit reached" : box.outcome.cause === "blade" ? "Blade hit" : "Time ran out";
  const line = twoRows(/^\d+ of \d+|^the summit/i.test(box.line) ? said : box.line, 20);
  return (
    <div ref={ref} data-box="ricochet" style={{ position: "relative", width: "min(334px, 89vw, 47dvh)", aspectRatio: "334 / 348", transformOrigin: "50% 5%" }}>
      <svg viewBox="28 14 334 348" width="100%" height="100%" style={{ display: "block", overflow: "visible", filter: "drop-shadow(0 6px 7px rgba(4,6,24,.6))" }}>
        <defs>
          <radialGradient id="rcb-paper" cx="0.5" cy="0.52" r="0.56">
            <stop offset="0" stopColor={paper[0]} />
            <stop offset="0.55" stopColor={paper[1]} />
            <stop offset="1" stopColor={paper[2]} />
          </radialGradient>
          <linearGradient id="rcb-plate" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffdc78" />
            <stop offset="1" stopColor="#f8cd60" />
          </linearGradient>
          <filter id="rcb-grain" x="0" y="0" width="1" height="1">
            <feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="5" />
            <feColorMatrix values="0 0 0 0 .22  0 0 0 0 .02  0 0 0 0 .08  0 0 0 1.2 -.5" />
            <feComposite operator="in" in2="SourceGraphic" />
          </filter>
          <clipPath id="rcb-in">
            <rect x="80" y="60" width="230" height="212" />
          </clipPath>
        </defs>
        <circle cx="195" cy="31" r="12.4" fill="none" stroke={GOLD} strokeWidth="4" />
        <path d="M300 141L318 154" stroke={GOLD} strokeWidth="2" />
        <path d="M318 148V164M72 134V142" stroke={WOOD} strokeWidth="5" />
        <g clipPath="url(#rcb-in)">
          <ellipse cx="196.500" cy="166" rx="110" ry="121" fill={DEEP} />
          <ellipse cx="195" cy="166" rx="105.500" ry="118" fill="url(#rcb-paper)" stroke={GOLD} strokeWidth="3.4" />
          {[98, 92, 76].map((rx) => (
            <ellipse key={rx} cx="195" cy="166" rx={rx} ry={rx === 76 ? 128 : 120} fill="none" stroke={DEEP} strokeOpacity="0.7" strokeWidth="1.1" />
          ))}
          <ellipse cx="195" cy="166" rx="104" ry="116.500" filter="url(#rcb-grain)" opacity=".4" />
        </g>
        {[37, 268].map((y) => (
          <g key={y}>
            <path d={`M138 ${y}H252L258 ${y + 6}V${y + 21}L252 ${y + 27}H138L132 ${y + 21}V${y + 6}z`} fill={WOOD} stroke={DEEP} strokeWidth="1" />
            <path d={`M137 ${y + 4.7}H253`} stroke={GOLD} strokeWidth="2.6" />
            <path d={`M137 ${y + 22}H253`} stroke={GOLD} strokeWidth="1.3" />
            <path d={PLEATS.map((x) => `M${x} ${y + 9}V${y + 19}`).join("")} stroke="#d9923a" strokeWidth="2.6" />
          </g>
        ))}
        <text x="195" y="106" textAnchor="middle" style={{ fontFamily: FONT, fontWeight: 700, fontSize: 15, fill: PALE }}>CLIMB</text>
        {digits ? (
          <text x="195" y="184" textAnchor="middle" style={{ fontFamily: FONT, fontWeight: 800, fontSize: 68, fontStretch: "88%", fill: "#fff6ae", stroke: "#f6b53c", strokeWidth: 1.4, paintOrder: "stroke", fontVariantNumeric: "tabular-nums" }}>{digits}</text>
        ) : (
          <FitText x={195} y={168} size={21} max={150} style={{ fill: "#fff6ae", fontWeight: 800 }}>{box.score.text}</FitText>
        )}
        {line.map((row, i) => (
          <FitText key={row} x={195} y={228 + (i - (line.length - 1) / 2) * 17} size={14.5} max={138} style={{ fill: "#fffaf0" }}>{row}</FitText>
        ))}
        {box.parts.slice(0, 2).map((part, i) => {
          const { x, y } = SIDES[i]!;
          return (
            <g key={part.name}>
              <rect x={x - 26} y={y - 68} width="52" height="136" rx="4" fill={WOOD} />
              <ellipse cx={x} cy={y} rx="42.500" ry="60.500" fill={DEEP} />
              <ellipse cx={x} cy={y} rx="39.800" ry="57.500" fill={small} stroke={GOLD} strokeWidth="2" />
              <FitText x={x} y={y - 4} size={25} max={62} style={{ fill: PALE, fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>{part.text || "–"}</FitText>
              <FitText x={x} y={y + 18.5} size={14} max={64} style={{ fill: "#fffaf0" }}>{part.name === "Climb" ? (win ? "Summit" : "Height") : part.name}</FitText>
              <path d={`M${x - 3} ${y + 79}h6l4.300 22-3-1.500-1.300 4-2-2.500-2 5-2-5-2 2.500-1.300-4-3 1.500z`} fill="#ee3f35" />
              <circle cx={x} cy={y + 74} r="6" fill={GOLD} />
            </g>
          );
        })}
        <path d="M162 295V316M228 295V316" stroke={GOLD} strokeWidth="3" />
      </svg>
      <button
        type="button"
        onClick={box.button.onPress}
        style={{ position: "absolute", left: "26.3%", top: "85.5%", width: "47.6%", height: "14%", minHeight: 46, border: 0, padding: 0, background: "transparent", cursor: "pointer" }}
      >
        <svg viewBox="0 0 159 48" width="100%" height="100%" aria-hidden="true" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <path d="M16 0H143L159 15V34L143 48H16L0 34V15z" fill={DEEP} />
          <path d="M16.500 1H142L156.500 15V30L142 43.500H16.500L2 30V15z" fill="url(#rcb-plate)" />
        </svg>
        <span style={{ position: "relative", color: "#4a1230", fontFamily: FONT, fontWeight: 700, fontSize: 17.5, top: -2 }}>{box.button.label}</span>
      </button>
    </div>
  );
}
export { RicochetBox as Box };
