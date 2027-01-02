/**
 * Grappler's performance box (December 2026): the trail's own signpost, let down on its two rope-wrapped posts and swinging
 * to rest. A slice of log carries the score, a plank for each part and one for how it ended, and a painted green arrow is
 * the way on. The same post for a win and a loss. Every figure is the stored one (`usePerformanceBox`).
 */
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

import { digitsOf, FitText, twoRows, useArrival } from "./boxKit";

const EDGE = "#E08B3A";
const FACE = "#6E3A1F";
const INK = "#2A160C";
const CREAM = "#FFF6E0";
const GOLD = "#FFD566";
const FONT = "Archivo, system-ui, sans-serif";
/** The planks: the first part's, the second's and the line's, then the short one behind the button. */
const PLANKS = ["M120 66L263 65L297 93L262 118L120 120z", "M154 130L296 129L291 158L296 185L69 188L34 158L52 147z", "M110 200L305 197L341 224L306 248L111 251L115 226z", "M24 286L59 267L268 265L263 284L268 308L59 308z"] as const;
const GRAIN = ["M140 82H172M196 78H226M166 101H196M232 108H256", "M160 142H190M214 138H250M178 169H222M96 180H140M236 176H276", "M142 214H190M214 208H262M132 237H176M224 240H280M186 244H212", "M44 290H60"] as const;
const POSTS = [{ x: 104, y0: 180, y1: 340 }, { x: 229.500, y0: 22, y1: 340 }] as const;

export function SwingBox() {
  const box = usePerformanceBox();
  const ref = useArrival<HTMLDivElement>(
    box.still,
    [
      { transform: "translateY(-105vh) rotate(-12deg)" },
      { transform: "translateY(0) rotate(-9deg)", offset: 0.5, easing: "ease-in-out" },
      { transform: "rotate(4.5deg)", offset: 0.72, easing: "ease-in-out" },
      { transform: "rotate(-1.6deg)", offset: 0.88, easing: "ease-in-out" },
      { transform: "none" },
    ],
    { duration: 1200, easing: "cubic-bezier(.2,.7,.3,1)" },
  );
  const digits = digitsOf(box.score.text);
  const win = box.outcome.result === "win";
  // The stored line is the race's own ("Over the line in 41.20 s"; "finished" and "62% of the way" since swingRev 24); the signed post says how it ended. Any other line is said as it is.
  const said = box.outcome.result === "win" ? "Flag reached" : box.outcome.cause === "grip" ? "Missed the last grip" : "Canopy closed";
  const line = twoRows(/^over the line|of the (course|way)$|^finished$/i.test(box.line) ? said : box.line, 24);
  const named = (name: string) => (name === "Course" ? (win ? "Finish" : "Progress") : name === "Speed" || name === "Time" ? "Speed bonus" : name);
  return (
    <div ref={ref} data-box="swing" style={{ position: "relative", width: "min(340px, 90vw)", aspectRatio: "340 / 340", transformOrigin: "62% 0%" }}>
      <svg viewBox="4 4 340 340" width="100%" height="100%" style={{ display: "block", overflow: "visible", filter: "drop-shadow(0 6px 6px rgba(3,18,14,.5))" }}>
        <defs>
          <radialGradient id="swb-log" cx="0.45" cy="0.42" r="0.62">
            <stop offset="0" stopColor="#8A4B27" />
            <stop offset="1" stopColor="#6A361B" />
          </radialGradient>
          <linearGradient id="swb-leaf" x1="0" y1="0" x2="0.3" y2="1">
            <stop offset="0" stopColor="#CFEC65" />
            <stop offset="1" stopColor="#84C342" />
          </linearGradient>
          <filter id="swb-wood" x="0" y="0" width="1" height="1">
            <feTurbulence type="fractalNoise" baseFrequency=".035 .55" numOctaves="3" seed="9" />
            <feColorMatrix values="0 0 0 0 .2  0 0 0 0 .07  0 0 0 0 .02  0 0 0 2.4 -1.05" />
            <feComposite operator="in" in2="SourceGraphic" />
          </filter>
          <filter id="swb-paint" x="0" y="0" width="1" height="1">
            <feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="2" seed="3" />
            <feColorMatrix values="0 0 0 0 .16  0 0 0 0 .32  0 0 0 0 .1  0 0 0 1.3 -.55" />
            <feComposite operator="in" in2="SourceGraphic" />
          </filter>
          <pattern id="swb-rope" width="12" height="9" patternUnits="userSpaceOnUse">
            <rect width="12" height="9" fill="#C98645" />
            <path d="M-2 1L14 7.500" stroke="#5E3417" strokeWidth="3" />
          </pattern>
        </defs>
        {POSTS.map((p) => (
          <rect key={p.x} x={p.x} y={p.y0} width="11.500" height={p.y1 - p.y0} fill="url(#swb-rope)" stroke={INK} strokeWidth="1.6" />
        ))}
        {PLANKS.map((d, i) => (
          <g key={d}>
            <path d={d} fill={EDGE} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
            <path d={d} fill={FACE} stroke={EDGE} strokeWidth="2.200" strokeLinejoin="round" />
            <path d={d} filter="url(#swb-wood)" opacity="0.55" />
            <path d={GRAIN[i]} stroke="#9A5630" strokeOpacity="0.4" strokeWidth="1" />
          </g>
        ))}
        {[[251, 76], [285, 140], [121, 208], [295, 208], [70, 276], [257, 276]].map(([x, y]) => (
          <circle key={`${x}:${y}`} cx={x} cy={y} r="3.300" fill="#EFA65A" stroke={INK} strokeWidth="1.4" />
        ))}
        <circle cx="87.500" cy="90" r="77.500" fill={INK} />
        <circle cx="87.500" cy="90" r="75.300" fill={EDGE} />
        <circle cx="87.500" cy="90" r="70.300" fill="url(#swb-log)" stroke="#A85A2A" strokeWidth="1.2" />
        <circle cx="87.500" cy="90" r="69.700" filter="url(#swb-wood)" opacity="0.4" />
        {[64, 58, 53, 46, 41, 34, 27, 19, 11].map((r) => (
          <circle key={r} cx="87.500" cy="90" r={r} fill="none" stroke="#A35A30" strokeOpacity="0.5" strokeWidth="1" />
        ))}
        <path d="M6 66L18 36L106 7L92 34L72 46L78 32L62 50L66 37L46 53L52 40L32 57L39 44L20 61L25 49z" fill="url(#swb-leaf)" stroke="#3E6B22" strokeWidth="1.2" strokeLinejoin="round" />
        <text x="87.500" y="67.500" textAnchor="middle" style={{ fontFamily: FONT, fontWeight: 700, fontSize: 13.5, fill: "#C4EE78" }}>TRAIL</text>
        {digits ? (
          <text x="87.500" y="121" textAnchor="middle" style={{ fontFamily: FONT, fontWeight: 800, fontSize: 58, fill: "#FFE58C", stroke: "#4A230F", strokeWidth: 2.4, paintOrder: "stroke", fontVariantNumeric: "tabular-nums" }}>{digits}</text>
        ) : (
          <FitText x={87.5} y={108} size={20} max={116} style={{ fill: "#FFE58C", fontWeight: 800 }}>{box.score.text}</FitText>
        )}
        {box.parts.slice(0, 2).map((part, i) => {
          const [x, y] = ([[217, 88], [225, 152]] as const)[i]!;
          return (
            <g key={part.name}>
              <FitText x={x} y={y} size={14.5} max={i ? 104 : 78} style={{ fill: CREAM }}>{named(part.name)}</FitText>
              <FitText x={x} y={y + 24} size={23} max={90} style={{ fill: GOLD, fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>{part.text || "–"}</FitText>
            </g>
          );
        })}
        {line.map((row, i) => (
          <FitText key={row} x={217} y={229 + (i - (line.length - 1) / 2) * 17} size={14.8} max={172} style={{ fill: CREAM }}>{row}</FitText>
        ))}
      </svg>
      <button
        type="button"
        onClick={box.button.onPress}
        style={{ position: "absolute", left: "20.200%", top: "78.600%", width: "61%", height: "19.200%", minHeight: 48, border: 0, padding: 0, background: "transparent", cursor: "pointer" }}
      >
        <svg viewBox="0 0 207 65" width="100%" height="100%" preserveAspectRatio="none" aria-hidden="true" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <path d="M1 1H162L206 32.500L162 64H1z" fill="#86C75C" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M2 2H161.500L205 32.500L161.500 63H2z" filter="url(#swb-paint)" opacity="0.4" />
          <path d="M3.500 3.500H161L202 32.500L161 61.500H3.500z" fill="none" stroke="#C9F08C" strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
        <span style={{ position: "relative", left: "-7%", color: "#123026", fontFamily: FONT, fontWeight: 700, fontSize: 17.5 }}>{box.button.label}</span>
      </button>
    </div>
  );
}
export { SwingBox as Box };
