/**
 * Hover's performance box (the signed December 2026 pictures): a violet flying saucer. Its dome carries the score, the two
 * dark windows in its hull the stored parts, and its tractor beam the result line and the button. It is put together in
 * three steps: dome, hull, beam. Every figure comes from `usePerformanceBox()`.
 */
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { BOX_TOP, FitText, settle, useAssembly } from "./retroBoxKit";

const EDGE = "#B98CFF";
/** The signed names of the two stored parts. */
const NAMES: Record<string, string> = { Distance: "Race distance", Speed: "Time bonus" };
const LABEL = ["#4DE8FF", "#FF4FA0", "#4DE8FF", "#FF4FA0"];

export function HoverBox() {
  const { score, parts, line, button, still } = usePerformanceBox();
  const step = useAssembly(3, still);
  const windows = parts.slice(0, 2);
  return (
    <div data-hover-box="" style={{ position: "relative", top: BOX_TOP, width: 338, height: 272, fontFamily: "var(--jz-font)", filter: "drop-shadow(0 6px 10px rgba(3,2,14,0.6))" }}>
      <div style={{ position: "absolute", inset: 0, ...settle(step >= 3, still, "translateY(-46px) scaleY(0.4)"), transformOrigin: "50% 176px" }}>
        <svg width="338" height="272" viewBox="0 0 338 272" aria-hidden="true" style={{ position: "absolute", inset: 0 }}>
          <defs>
            <linearGradient id="hv-beam" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#5A1AA0" />
              <stop offset="0.5" stopColor="#3A1278" />
              <stop offset="1" stopColor="#55309C" />
            </linearGradient>
          </defs>
          <path d="M84 172 L252 172 L287 270 L50 270 Z" fill="url(#hv-beam)" />
          <path d="M84 176 L51 268 M252 176 L286 268" stroke="#F0D8FF" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M84 176 L51 268 M252 176 L286 268" stroke="#C48CFF" strokeWidth="6" strokeLinecap="round" opacity="0.35" />
        </svg>
        <div style={{ position: "absolute", left: 84, width: 169, top: 182, height: 34, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", color: "#FFFFFF", fontWeight: 800, lineHeight: 1.05, textTransform: "uppercase" }}>
          <FitText px={14.5}>{line}</FitText>
        </div>
        <button
          type="button"
          onClick={button.onPress}
          style={{ position: "absolute", left: 74, top: 218, width: 188, height: 48, borderRadius: "50%", background: "#FFC94F", color: "#120C08", fontWeight: 800, fontSize: 18, textTransform: "uppercase", border: 0 }}
        >
          {button.label}
        </button>
      </div>
      <div style={{ position: "absolute", inset: 0, ...settle(step >= 1, still, "translateY(14px) scale(0.86)"), transformOrigin: "50% 92px", pointerEvents: "none" }}>
        <svg width="338" height="100" viewBox="0 0 338 100" aria-hidden="true" style={{ position: "absolute", left: 0, top: 0 }}>
          <defs>
            <linearGradient id="hv-dome" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#9088F2" />
              <stop offset="0.5" stopColor="#5D58B4" />
              <stop offset="1" stopColor="#332E6A" />
            </linearGradient>
          </defs>
          <path d="M66 96 A102.500 95 0 0 1 271 96 Z" fill="url(#hv-dome)" stroke={EDGE} strokeWidth="3" />
        </svg>
        <div
          style={{ position: "absolute", left: 80, width: 177, top: 28, height: 62, display: "flex", alignItems: "center", justifyContent: "center", color: "#FFFFFF", fontWeight: 800, fontVariantNumeric: "tabular-nums", textAlign: "center", lineHeight: 1 }}
        >
          <FitText px={score.pending ? 22 : 57} style={score.pending ? undefined : { transform: "scaleX(0.91)" }}>{score.text}</FitText>
        </div>
      </div>
      <div style={{ position: "absolute", inset: 0, ...settle(step >= 2, still, "translateY(-10px) scaleX(0.5)"), transformOrigin: "50% 132px", pointerEvents: "none" }}>
        <svg width="338" height="182" viewBox="0 0 338 182" aria-hidden="true" style={{ position: "absolute", left: 0, top: 0 }}>
          <defs>
            <linearGradient id="hv-hull" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#E6D2FF" />
              <stop offset="0.22" stopColor="#8E5CD8" />
              <stop offset="0.55" stopColor="#3A2468" />
              <stop offset="1" stopColor="#8A5CE0" />
            </linearGradient>
          </defs>
          <path d="M80 89 L258 89 L336 132 L276 177 L62 177 L2 132 Z" fill="url(#hv-hull)" stroke={EDGE} strokeWidth="3" strokeLinejoin="round" />
          {Array.from({ length: 44 }, (_, i) => {
            const col = i % 22;
            const row = i < 22 ? 0 : 1;
            return (col + row) % 2 ? null : <rect key={i} x={63.4 + col * 9.6} y={96 + row * 6.2} width="9.700" height="6.300" fill="#FFFFFF" />;
          })}
          <ellipse cx="97" cy="138" rx="68" ry="29" fill="#0F0C22" />
          <ellipse cx="239" cy="138" rx="68" ry="29" fill="#0F0C22" />
        </svg>
        {windows.map((part, i) => (
          <div key={part.name} style={{ position: "absolute", left: (windows.length === 1 ? 168 : i ? 239 : 97) - 58, width: 116, top: 113, height: 52, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2, lineHeight: 1 }}>
            <span style={{ width: "100%", textAlign: "center", color: LABEL[i], fontWeight: 800, textTransform: "uppercase" }}>
              <FitText px={15}>{NAMES[part.name] ?? part.name}</FitText>
            </span>
            <span style={{ color: "#FFC94F", fontWeight: 700, fontSize: 23, transform: "scaleX(0.89)", fontVariantNumeric: "tabular-nums", minHeight: 20 }}>{part.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
