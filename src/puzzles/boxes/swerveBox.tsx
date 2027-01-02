/**
 * Swerve's performance box (December 2026): the ship's own instrument console, a winged navy shield edged in gold and blue.
 * It comes up edge on and opens. The same console for a win and a loss; every figure is the stored one
 * (`usePerformanceBox`).
 */
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

import { digitsOf, FitText, twoRows, useArrival } from "./boxKit";

const GOLD = "#ffd166";
const CYAN = "#6ff1ff";
const MINT = "#b6fff0";

/** The seven bars of a digit in a 30 × 60 cell, cut at the corners as the console's are. */
const SEGMENTS: readonly string[] = [
  "M6 1h18l4 4-3 3H5L2 5z",
  "M29 6l-6 4v14l3 4 3-3z",
  "M29 54l-6-4V36l3-4 3 3z",
  "M6 59h18l4-4-3-3H5l-3 3z",
  "M1 54l6-4V36l-3-4-3 3z",
  "M1 6l6 4v14l-3 4-3-3z",
  "M5 30l3-3.5h14l3 3.5-3 3.5H8z",
];
const LIT: Readonly<Record<string, string>> = { "0": "012345", "1": "12", "2": "01346", "3": "01236", "4": "1256", "5": "02356", "6": "023456", "7": "012", "8": "0123456", "9": "012356" };

/** Four plates: gold for what the hull keeps, cyan for what it did. */
const PLATES = [
  { d: "M10 62l87 8-7 45-34 20-38-12z", x: 53, y: 93, colour: GOLD },
  { d: "M336 62l-87 8 7 45 34 20 38-12z", x: 293, y: 93, colour: CYAN },
  { d: "M40 135l86 7-8 44-38 21-31-13z", x: 82, y: 167, colour: CYAN },
  { d: "M306 135l-86 7 8 44 38 21 31-13z", x: 264, y: 167, colour: GOLD },
] as const;
/** The signed badges' words for the stored parts, short enough for a badge. "Untouched" is ten points a shield still up. */
const SHORT: Readonly<Record<string, string>> = { "Lance breaks": "Lance", "Near misses": "Near miss", Untouched: "Shields" };
/** Which plate a stored part sits on: shards, Lance, near misses, shields (the signed console). */
const PLACE: Readonly<Record<string, number>> = { Shards: 0, "Lance breaks": 1, "Near misses": 2, Untouched: 3, Course: 0, Time: 1 };

export function SwerveBox() {
  const box = usePerformanceBox();
  // The stored line counts the shards, which the first plate has; the signed shield says how it ended. Any other line is said as it is.
  const line = /^\d+ shards?$/i.test(box.line) ? (box.outcome.result === "win" ? "Storm cleared" : "Last shield lost") : box.line;
  const ref = useArrival<HTMLDivElement>(
    box.still,
    [
      { transform: "translateY(70px) scaleY(0.02)", opacity: 0, filter: "brightness(2)" },
      { transform: "translateY(0) scaleY(0.1)", opacity: 1, filter: "brightness(1.6)", offset: 0.42 },
      { transform: "translateY(0) scaleY(0.1)", filter: "brightness(1.6)", offset: 0.55, easing: "cubic-bezier(.2,.9,.3,1)" },
      { transform: "none", opacity: 1, filter: "brightness(1)" },
    ],
    { duration: 620, easing: "cubic-bezier(.3,.7,.3,1)" },
  );
  const digits = digitsOf(box.score.text);
  const cells = digits ? digits.padStart(3, " ").split("") : [" ", " ", " "];
  const taken = new Set<number>();
  const placed = box.parts.slice(0, 4).map((part) => {
    let at = PLACE[part.name] ?? -1;
    if (at < 0 || taken.has(at)) at = [0, 1, 2, 3].find((i) => !taken.has(i))!;
    taken.add(at);
    return { part, plate: PLATES[at]! };
  });
  return (
    <div ref={ref} data-box="swerve" style={{ position: "relative", width: "min(348px, 92.5vw)", aspectRatio: "346 / 284", transformOrigin: "50% 47%" }}>
      <svg viewBox="0 0 346 284" width="100%" height="100%" style={{ display: "block", overflow: "visible", filter: "drop-shadow(0 10px 22px rgba(4,0,24,.6))" }}>
        <defs>
          <linearGradient id="swb-hull" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#12284e" />
            <stop offset=".45" stopColor="#081833" />
            <stop offset="1" stopColor="#040c1e" />
          </linearGradient>
          <radialGradient id="swb-glow" cx=".5" cy=".36" r=".5">
            <stop stopColor="#0f6d86" stopOpacity=".55" />
            <stop offset="1" stopColor="#0f6d86" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="swb-plate" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#1b3a66" />
            <stop offset="1" stopColor="#0d213f" />
          </linearGradient>
          <filter id="swb-grain" x="0" y="0" width="1" height="1">
            <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4" />
            <feColorMatrix values="0 0 0 0 .5  0 0 0 0 .66  0 0 0 0 .86  0 0 0 .9 -.36" />
            <feComposite operator="in" in2="SourceGraphic" />
          </filter>
        </defs>
        <path d="M0 18L101 52l31-16L173 2l41 34 31 16L346 18l-34 128-33 0-39 74-67 62-67-62-39-74-33 0z" fill="url(#swb-hull)" stroke={GOLD} strokeWidth="3" strokeLinejoin="round" />
        <path d="M8 26L101 58l34-17L173 9l38 32 34 17L338 26l-30 114-33 0-39 76-63 58-63-58-39-76-33 0z" fill="none" stroke="#24548c" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M14 33L101 63l36-18L173 15l36 30 36 18L332 33l-27 102" fill="none" stroke="#071229" strokeWidth="2" />
        <path d="M10 28L101 58l34-17L173 10l38 31 34 17L336 28l-30 112-33 0-39 76-61 57-61-57-39-76-33 0z" fill="#fff" filter="url(#swb-grain)" opacity=".34" />
        <ellipse cx="173" cy="108" rx="96" ry="62" fill="url(#swb-glow)" />
        <path d="M152 38l21-17 21 17M158 42l15-12 15 12" fill="none" stroke={CYAN} strokeWidth="1.2" strokeLinecap="round" />
        {PLATES.slice(0, Math.max(2, box.parts.length)).map((p, i) => (
          <path key={i} d={p.d} fill="url(#swb-plate)" stroke={p.colour} strokeWidth="0.9" strokeLinejoin="round" />
        ))}
        {cells.map((c, i) => (
          <g key={i} transform={`translate(${107 + i * 44} 70) scale(1.44 1.05)`}>
            {SEGMENTS.map((d, k) => (
              <path key={k} d={d} fill={LIT[c]?.includes(String(k)) ? MINT : "#1d4a4c"} opacity={LIT[c]?.includes(String(k)) ? 1 : 0.78} />
            ))}
          </g>
        ))}
        {placed.map(({ part, plate }) => (
          <g key={part.name}>
            <text x={plate.x} y={plate.y} textAnchor="middle" style={{ fontFamily: "Archivo, system-ui, sans-serif", fontWeight: 800, fontSize: 24, fill: plate.colour, fontVariantNumeric: "tabular-nums" }}>
              {part.shown === null ? "" : part.shown}
            </text>
            <FitText x={plate.x} y={plate.y + 18} size={13} max={74} style={{ fill: "#ffffff" }}>{SHORT[part.name] ?? part.name}</FitText>
          </g>
        ))}
        {digits === null && box.score.text ? <FitText x={173} y={152} size={15} max={92} style={{ fill: MINT, fontWeight: 800 }}>{box.score.text}</FitText> : null}
        {twoRows(line).map((row, i, all) => (
          <FitText key={i} x={173} y={204 - (all.length - 1 - i) * 17} size={15} max={all.length > 1 && i === 0 ? 100 : 128} style={{ fill: CYAN, fontWeight: 800 }}>{row}</FitText>
        ))}
      </svg>
      <button
        type="button"
        onClick={box.button.onPress}
        style={{
          position: "absolute", left: "28.6%", top: "75%", width: "42.8%", height: "14.6%", minHeight: 40, border: 0, padding: 0, cursor: "pointer",
          background: CYAN, clipPath: "polygon(0 0, 100% 0, 79% 100%, 21% 100%)", color: "#04162a", fontFamily: "Archivo, system-ui, sans-serif", fontWeight: 800, fontSize: 18,
        }}
      >
        {box.button.label}
      </button>
    </div>
  );
}
export { SwerveBox as Box };
