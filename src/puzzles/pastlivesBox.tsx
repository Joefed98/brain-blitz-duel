/**
 * Past Lives' performance box (the signed pictures, docs/design/new-games-dec26 stage 2): the last power cell, stood on end,
 * its glass lit with the run's figures. Every figure comes from `usePerformanceBox()`.
 */
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { ACTION_ART } from "@/lib/arcade/actionArt.data";
import { BOX_TOP, FitText, settle, useAssembly } from "./retroBoxKit";

const LIT = "#5FE6FF";

export function PastLivesBox() {
  const { score, parts, line, button, still } = usePerformanceBox();
  const step = useAssembly(4, still, 200);
  return (
    <div data-pastlives-box="" style={{ position: "relative", top: BOX_TOP, width: 290, height: 530, fontFamily: "var(--jz-font)", ...settle(step >= 1, still, "translateY(70px) scale(0.94)", 420) }}>
      <img alt="" aria-hidden="true" src={`/action/pastlives/box.webp?v=${ACTION_ART["pastlives/box"]}`} width={290} height={530} style={{ position: "absolute", inset: 0, filter: "drop-shadow(0 10px 26px rgba(0,2,20,0.75))" }} />
      <div aria-label={score.text} style={{ position: "absolute", left: 41, top: 118, width: 208, height: 78, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", color: LIT, fontWeight: 850, lineHeight: 1, fontVariantNumeric: "tabular-nums", textShadow: "0 0 18px rgba(47,230,255,0.45)", ...settle(step >= 2, still, "scale(0.8)") }}>
        <FitText px={score.pending ? 22 : 74} style={score.pending ? undefined : { fontStretch: "118%" }}>{score.text}</FitText>
      </div>
      <div style={{ position: "absolute", left: 43, top: 208, width: 204, ...settle(step >= 3, still, "translateY(10px)") }}>
        {parts.slice(0, 4).map((part) => (
          <div key={part.name} style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", height: 26, color: "#EEF2FF" }}>
            <span style={{ fontSize: 15, fontWeight: 650, whiteSpace: "nowrap" }}>{part.name}</span>
            <span style={{ whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
              <b style={{ color: LIT, fontSize: 19, fontWeight: 850, fontStretch: "118%" }}>{part.text}</b>
              {part.max !== null ? <span style={{ fontSize: 13, fontWeight: 600, color: "#A9C3DA" }}> of {part.max}</span> : null}
            </span>
          </div>
        ))}
      </div>
      <div style={{ position: "absolute", left: 43, top: 298, width: 204, height: 38, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", color: "#EEF2FF", fontWeight: 700, lineHeight: 1.2, ...settle(step >= 3, still, "none") }}>
        <FitText px={14.5}>{line}</FitText>
      </div>
      <button type="button" onClick={button.onPress} style={{ position: "absolute", left: 59, top: 346, width: 172, height: 46, border: 0, borderRadius: 12, background: "linear-gradient(180deg, #F0D392, #D9B061)", color: "#14100A", fontWeight: 800, display: "grid", placeItems: "center", padding: "0 10px", ...settle(step >= 4, still, "translateY(12px)") }}>
        <FitText px={17}>{button.label}</FitText>
      </button>
    </div>
  );
}
