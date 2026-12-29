/**
 * Breaker's performance box (the signed December 2026 pictures): a small Breaker board. Its wall steps down to the right
 * with a ball coming off it; the score stands on the dark board under the wall, each stored part is a brick of its own,
 * and the button is the paddle with the ball on it. Every figure comes from `usePerformanceBox()`.
 */
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { BOX_TOP, FitText, settle, useAssembly } from "./retroBoxKit";

/** The signed names of the stored parts. */
const NAMES: Record<string, string> = { Bricks: "Brick damage", "Wall cleared": "Wall clear", Speed: "Speed bonus" };
const WALL = [["#FF5064", 4], ["#FF9A47", 3], ["#FFCE54", 2], ["#4DFFB0", 1]] as const;
const PARTS = [["#FF4FA0", 0], ["#FFCE54", 17], ["#4DF6FF", 0]] as const;
const STRIP = ["#FF5064", "#FF9A47", "#FFCE54", "#4DFFB0", "#4DF6FF"];
const BEVEL = "inset 0 3px 0 rgba(255,255,255,0.72), inset 3px 0 0 rgba(255,255,255,0.25), inset -3px 0 0 rgba(52,20,96,0.2), inset 0 -4px 0 rgba(52,20,96,0.42), 0 0 0 1px rgba(10,6,28,0.8)";
const PIXEL = '"Press Start 2P", var(--jz-font)';

function Ball({ x, y }: { x: number; y: number }) {
  return <span aria-hidden="true" style={{ position: "absolute", left: x - 8.5, top: y - 8.5, width: 17, height: 17, borderRadius: "50%", background: "radial-gradient(circle, #FFFFFF 0 32%, #FFC94F 40%)", boxShadow: "0 0 7px rgba(255,201,79,0.75)" }} />;
}

export function BreakerBox() {
  const { score, parts, line, button, still } = usePerformanceBox();
  const step = useAssembly(5, still, 200);
  return (
    <div data-breaker-box="" style={{ position: "relative", top: BOX_TOP, width: 320, height: 326, fontFamily: "var(--jz-font)", filter: "drop-shadow(0 6px 8px rgba(3,2,14,0.55))" }}>
      <div style={{ position: "absolute", inset: 0, ...settle(step >= 1, still, "translateY(-26px)") }}>
        {WALL.map(([col, n], row) =>
          Array.from({ length: n }, (_, i) => (
            <span key={`${row}.${i}`} aria-hidden="true" style={{ position: "absolute", left: 1 + i * 42, top: 1 + row * 28, width: 40, height: 23.5, background: col, boxShadow: BEVEL }} />
          )),
        )}
        {Array.from({ length: 7 }, (_, i) => (
          <span key={i} aria-hidden="true" style={{ position: "absolute", left: 50 + i * 18 - (4 + i * 0.6) / 2, top: 98 - i * 11 - (4 + i * 0.6) / 2, width: 4 + i * 0.6, height: 4 + i * 0.6, borderRadius: "50%", background: "#7DF3FF", boxShadow: "0 0 4px #25DAFF" }} />
        ))}
        <Ball x={161} y={31} />
        <div style={{ position: "absolute", left: 1, top: 115, width: 174, height: 88, background: "#0E0A26", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ width: 154, textAlign: "center", color: "#FFC94F", lineHeight: 1.1, ...(score.pending ? { fontWeight: 800 } : { padding: "15px 0 0 5px", fontFamily: PIXEL, textShadow: "0 0 8px rgba(255,201,79,0.4)" }) }}>
            <FitText px={score.pending ? 20 : 45} style={score.pending ? undefined : { letterSpacing: "-0.04em" }}>{score.text}</FitText>
          </div>
        </div>
      </div>
      {parts.slice(0, 3).map((part, i) => (
        <div
          key={part.name}
          style={{ position: "absolute", left: 181 + PARTS[i]![1], top: 8 + i * 71, width: 119, height: 59, background: PARTS[i]![0], boxShadow: BEVEL, color: "#14101F", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2, lineHeight: 1, ...settle(step >= 2 + i, still, "translateX(36px)", 240) }}
        >
          <span style={{ fontWeight: 700, fontSize: 29, transform: "scaleX(0.89)", fontVariantNumeric: "tabular-nums", minHeight: 27 }}>{part.text}</span>
          <span style={{ width: 105, textAlign: "center", fontWeight: 800, textTransform: "uppercase" }}>
            <FitText px={13}>{NAMES[part.name] ?? part.name}</FitText>
          </span>
        </div>
      ))}
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", ...settle(step >= 5, still, "translateY(22px)") }}>
        {STRIP.map((col, i) => (
          <span key={col} aria-hidden="true" style={{ position: "absolute", left: 6 + i * 60, top: 212, width: 58, height: 9, background: col, boxShadow: "inset 0 2px 0 rgba(255,255,255,0.45), inset 0 -2px 0 rgba(20,10,42,0.3)" }} />
        ))}
        <div style={{ position: "absolute", left: 22, top: 226, width: 268, height: 33, background: "#100D22", display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", color: "#FFC94F", fontWeight: 700, lineHeight: 1.05, textTransform: "uppercase" }}>
          <div style={{ width: 246 }}>
            <FitText px={16} style={{ letterSpacing: "0.025em", transform: "scaleX(0.86)" }}>{line}</FitText>
          </div>
        </div>
        <svg width="320" height="60" viewBox="0 0 320 60" aria-hidden="true" style={{ position: "absolute", left: 0, top: 264 }}>
          <path d="M7 5 L27 30 L51 4 M262 5 L286 30 L306 5" fill="none" stroke="#FF5A9A" strokeWidth="2" strokeLinecap="round" style={{ filter: "drop-shadow(0 0 3px #FF5A9A)" }} />
        </svg>
        <button
          type="button"
          onClick={button.onPress}
          style={{ pointerEvents: "auto", position: "absolute", left: 48, top: 280, width: 216, height: 44, borderRadius: 22, border: 0, padding: "4px 19px 6px", background: "linear-gradient(180deg, #DDFDFF 0, #4DF6FF 22%, #4DF6FF 66%, #2A7FE0 100%)" }}
        >
          <span style={{ display: "flex", height: 34, alignItems: "center", justifyContent: "center", borderRadius: 17, background: "#100D22", color: "#FFFFFF", fontWeight: 700, fontSize: 18, textTransform: "uppercase", letterSpacing: "0.02em" }}><FitText px={18} style={{ transform: "scaleX(0.87)" }}>{button.label}</FitText></span>
        </button>
        <Ball x={156} y={272} />
      </div>
    </div>
  );
}
