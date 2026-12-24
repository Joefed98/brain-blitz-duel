/**
 * Touchdown's performance box (the signed December 2026 pictures): the lander's own instrument panel, let down on two
 * legs. The score is on its green screen beside a gauge, each stored part is a column of cells, the result line runs on a
 * strip under them and the button stands in its foot. Every figure comes from `usePerformanceBox()`.
 */
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { BOX_TOP, FitText, settle, useAssembly } from "./retroBoxKit";

const MINT = "#58FFB0";
const AMBER = "#FFCB5C";
const SHELL = "#120E26";
const cut = (n: number) => `polygon(${n}px 0, calc(100% - ${n}px) 0, 100% ${n}px, 100% calc(100% - ${n}px), calc(100% - ${n}px) 100%, ${n}px 100%, 0 calc(100% - ${n}px), 0 ${n}px)`;
/** The stored parts' names as they are lettered on the panel (a column is 48 px wide). */
const LETTERED: Record<string, string> = { Landings: "Pads", Precision: "Aim", Efficiency: "Fuel" };
const CELLS = 9;
const SWEEP = 210;

function Gauge({ share, still }: { share: number; still: boolean }) {
  const long = 2 * Math.PI * 20 * (SWEEP / 360);
  const round = 2 * Math.PI * 20;
  const move = still ? undefined : { transition: "transform 700ms cubic-bezier(0.2, 0.8, 0.3, 1), stroke-dashoffset 700ms cubic-bezier(0.2, 0.8, 0.3, 1)" };
  return (
    <svg aria-hidden="true" width={58} height={58} viewBox="-29 -29 58 58" style={{ position: "absolute", left: 207, top: 27 }}>
      <defs>
        <radialGradient id="td-gauge-glass" cx="45%" cy="0%" r="85%">
          <stop stopColor="#4C5F86" />
          <stop offset="1" stopColor="#120F2C" />
        </radialGradient>
      </defs>
      <circle r={27} fill="url(#td-gauge-glass)" stroke={MINT} strokeWidth={1.8} />
      <g fill="none" strokeWidth={3} transform={`rotate(${90 + (360 - SWEEP) / 2})`}>
        <circle r={20} stroke="#3A3C5C" strokeDasharray={`${long} ${round}`} />
        <circle r={20} stroke={MINT} strokeDasharray={`${long} ${round}`} strokeDashoffset={long * (1 - share)} style={move} />
      </g>
      <g style={{ transform: `rotate(${-SWEEP / 2 + SWEEP * share}deg)`, ...move }}>
        <path d="M0 0V-17" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" />
      </g>
    </svg>
  );
}

const PANEL = (
  <svg aria-hidden="true" width={334} height={328} viewBox="0 0 334 328" style={{ position: "absolute", left: 0, top: 0, filter: "drop-shadow(0 6px 10px rgba(4,1,14,0.6))" }}>
    <defs>
      <linearGradient id="td-box-edge" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#B4DCF0" />
        <stop offset="0.45" stopColor="#4A5580" />
        <stop offset="1" stopColor="#E08AC0" />
      </linearGradient>
    </defs>
    <path d="M65 1H269L285 17V286L269 302H65L49 286V17Z" fill={SHELL} stroke="url(#td-box-edge)" strokeWidth={2} />
    {[57, 270].map((x) => Array.from({ length: 16 }, (_, i) => <rect key={`${x}.${i}`} x={x} y={115 + i * 7} width={7} height={2.6} fill="#7C82A0" opacity={0.75} />))}
  </svg>
);
const LEGS = (
  <svg aria-hidden="true" width={334} height={328} viewBox="0 0 334 328" style={{ position: "absolute", left: 0, top: 0 }}>
    <path d="M54 190L18 286M280 190L316 286" stroke={MINT} strokeWidth={6} strokeLinecap="round" opacity={0.25} />
    <path d="M54 190L18 286M280 190L316 286" stroke={MINT} strokeWidth={2.6} strokeLinecap="round" />
    <path d="M0 284H32V293H0ZM302 284H334V293H302Z" fill="#E487C2" />
  </svg>
);

export function TouchdownBox() {
  const { score, parts, line, button, still } = usePerformanceBox();
  const step = useAssembly(6, still, 180);
  const lit = step >= 2;
  const share = Math.max(0, Math.min(1, (score.value ?? 0) / (score.max || 200)));
  return (
    <div data-touchdown-box="" style={{ position: "relative", top: BOX_TOP, width: 334, height: 328, fontFamily: "var(--jz-font)", ...settle(step >= 1, still, "translateY(-90px)", 420) }}>
      <div style={{ position: "absolute", inset: 0, transformOrigin: "50% 58%", ...settle(step >= 2, still, "scaleX(0.72)", 260) }}>{LEGS}</div>
      {PANEL}
      <div style={{ position: "absolute", left: 59, top: 10, width: 216, height: 92, clipPath: cut(13), background: "linear-gradient(180deg, #A9D2E6, #4C5F86 70%, #2E3A60)" }}>
        <div style={{ position: "absolute", inset: 4, clipPath: cut(11), background: "repeating-linear-gradient(180deg, #06251F 0 2px, #0B3A30 2px 4px)" }} />
      </div>
      <div aria-label={score.text} style={{ position: "absolute", left: 69, top: 18, width: 136, height: 76, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", color: MINT, fontWeight: 700, lineHeight: 1, fontVariantNumeric: "tabular-nums", textShadow: "0 0 10px rgba(88,255,176,0.2)" }}>
        <FitText px={score.pending ? 20 : 56} style={score.pending ? undefined : { transform: "scaleX(0.9)" }}>{score.text}</FitText>
      </div>
      <Gauge share={lit ? share : 0} still={still} />
      <div style={{ position: "absolute", left: 69, top: 102, width: 196, display: "flex", justifyContent: "space-evenly" }}>
        {parts.slice(0, 4).map((part, i) => {
          const amber = i === 2;
          const n = part.value !== null && part.max ? (part.value > 0 ? Math.max(1, Math.round((CELLS * part.value) / part.max)) : 0) : 0;
          const on = step >= 3;
          return (
            <div key={part.name} style={{ width: 49, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", lineHeight: 1 }}>
              <div aria-hidden="true" style={{ width: 28, display: "flex", flexDirection: "column-reverse", gap: 2 }}>
                {Array.from({ length: CELLS }, (_, k) => (
                  <i key={k} style={{ height: 5, background: on && k < n ? (amber ? AMBER : MINT) : "#262C4C", ...(still ? null : { transition: `background 60ms linear ${k * 45 + i * 60}ms` }) }} />
                ))}
              </div>
              <div style={{ width: 49, height: 22, marginTop: 7, display: "grid", placeItems: "center", color: MINT, fontWeight: 800, fontVariantNumeric: "tabular-nums", ...settle(on, still, "none", 200) }}>
                <FitText px={20} style={{ transform: "scaleX(0.87)" }}>{part.text}</FitText>
              </div>
              <div style={{ width: 47, height: 20, display: "grid", placeItems: "center", color: "#FFFFFF", fontWeight: 800, textTransform: "uppercase" }}>
                <FitText px={13.5}>{LETTERED[part.name] ?? part.name}</FitText>
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", left: 56, top: 224, width: 222, height: 42, background: "#06231C", display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", color: AMBER, fontWeight: 800, lineHeight: 1.1, textTransform: "uppercase", ...settle(step >= 5, still, "translateY(-8px)") }}>
        <div style={{ width: 208 }}>
          <FitText px={15.5} style={{ letterSpacing: "0.04em", transform: "scaleX(0.9)" }}>{line}</FitText>
        </div>
      </div>
      <button
        type="button"
        onClick={button.onPress}
        style={{ position: "absolute", left: 90, top: 276, width: 154, height: 52, padding: "5px 7px 7px", border: 0, clipPath: cut(9), background: "linear-gradient(180deg, #E08FC6, #8A4A80)", color: "#07211B", fontWeight: 800, fontSize: 17, textTransform: "uppercase", ...settle(step >= 6, still, "translateY(16px)") }}
      >
        <span style={{ display: "grid", placeItems: "center", width: "100%", height: "100%", clipPath: cut(6), background: MINT }}><FitText px={17} style={{ transform: "scaleX(0.86)" }}>{button.label}</FitText></span>
      </button>
    </div>
  );
}
