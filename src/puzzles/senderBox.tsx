/**
 * Return to Sender's performance box (the signed pictures, docs/design/new-games-dec26 stage 2): the city's own dome on its
 * plinth, the score in its sky and the parts in the plinth. Every figure comes from `usePerformanceBox()`.
 */
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { ACTION_ART } from "@/lib/arcade/actionArt.data";
import { BOX_TOP, FitText, settle, useAssembly } from "./retroBoxKit";

const SKY = "#E9FFC2";

export function SenderBox() {
  const { score, parts, line, button, still } = usePerformanceBox();
  const step = useAssembly(4, still, 200);
  // senderRev 3 pays in four parts: the rows close up a little and the line under them moves down, clear of the fourth.
  const four = parts.length > 3;
  return (
    <div data-sender-box="" style={{ position: "relative", top: BOX_TOP, width: 352, height: 448, fontFamily: "var(--jz-font)", ...settle(step >= 1, still, "translateY(80px)", 460) }}>
      <img alt="" aria-hidden="true" src={`/action/sender/box.webp?v=${ACTION_ART["sender/box"]}`} width={366} height={393} style={{ position: "absolute", left: -7, top: 0, maxWidth: "none", filter: "drop-shadow(0 10px 26px rgba(0,14,10,0.75))" }} />
      <div aria-label={score.text} style={{ position: "absolute", left: 66, top: 54, width: 220, height: 84, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", color: SKY, fontWeight: 850, lineHeight: 1, fontVariantNumeric: "tabular-nums", textShadow: "0 0 18px rgba(214,255,140,0.35)", ...settle(step >= 2, still, "scale(0.8)") }}>
        <FitText px={score.pending ? 22 : 78} style={score.pending ? undefined : { fontStretch: "118%" }}>{score.text}</FitText>
      </div>
      <div style={{ position: "absolute", left: 44, top: four ? 241 : 244, width: 264, ...settle(step >= 3, still, "translateY(10px)") }}>
        {parts.slice(0, 4).map((part) => (
          <div key={part.name} style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", height: four ? 23 : 25, color: "#F2FBEE" }}>
            <span style={{ fontSize: 15, fontWeight: 650, whiteSpace: "nowrap" }}>{part.name}</span>
            <span style={{ whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
              <b style={{ color: SKY, fontSize: 19, fontWeight: 850, fontStretch: "118%" }}>{part.text}</b>
              {part.max !== null ? <span style={{ fontSize: 13, fontWeight: 600, color: "#B2CBB5" }}> of {part.max}</span> : null}
            </span>
          </div>
        ))}
      </div>
      <div style={{ position: "absolute", left: 40, top: four ? 335 : 324, width: 272, height: four ? 32 : 38, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", color: "#F2FBEE", fontWeight: 700, lineHeight: 1.2, ...settle(step >= 3, still, "none") }}>
        <FitText px={14.5}>{line}</FitText>
      </div>
      <button type="button" onClick={button.onPress} style={{ position: "absolute", left: 90, top: 400, width: 172, height: 46, border: 0, borderRadius: 12, background: "linear-gradient(180deg, #F0D392, #D9B061)", color: "#14100A", fontWeight: 800, display: "grid", placeItems: "center", padding: "0 10px", ...settle(step >= 4, still, "translateY(12px)") }}>
        <FitText px={17}>{button.label}</FitText>
      </button>
    </div>
  );
}
