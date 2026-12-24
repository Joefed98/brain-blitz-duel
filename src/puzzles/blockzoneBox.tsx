/**
 * Blockzone's performance box (the signed December 2026 pictures): a small settled stack. The score stands on the long
 * piece at the top, each stored part is a piece of its own and any piece without one stays plain blocks; the result line
 * is a cleared row and the button is the last piece under it. Every figure comes from `usePerformanceBox()`.
 */
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { BOX_TOP, FitText, settle, useAssembly } from "./retroBoxKit";

const BEVEL = "inset 0 3px 0 rgba(255,255,255,0.75), inset 3px 0 0 rgba(255,255,255,0.22), inset -3px 0 0 rgba(52,20,96,0.2), inset 0 -4px 0 rgba(52,20,96,0.48), 0 4px 8px rgba(3,2,14,0.7)";
const PIXEL = '"Press Start 2P", var(--jz-font)';
const VIOLET = "#BA8CFF";
const CYAN = "#4DF6FF";
const GOLD = "#FFCE54";
/** Where each part's piece stands, its colour, and the plain blocks that belong to it. */
const PIECES = [
  { x: 176, y: 47, col: VIOLET, plain: [[0, 142]] },
  { x: 59, y: 94, col: CYAN, plain: [] },
  { x: 176, y: 142, col: GOLD, plain: [[0, 189], [59, 189], [117, 189]] },
] as const;

const square = (x: number, y: number, col: string) => (
  <span key={`${x}.${y}`} aria-hidden="true" style={{ position: "absolute", left: x, top: y, width: 57, height: 41.5, background: col, boxShadow: BEVEL }} />
);

export function BlockzoneBox() {
  const { score, parts, line, button, still } = usePerformanceBox();
  const step = useAssembly(6, still, 170);
  const shown = score.pending ? score.text : score.text.padStart(3, "0");
  return (
    <div data-blockzone-box="" style={{ position: "relative", top: BOX_TOP, width: 293, height: 328, fontFamily: "var(--jz-font)", color: "#14101F" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 174, height: 89, background: "#14101F", border: "4px solid #FF4FA0", borderTopColor: "#FFC2E0", borderBottomColor: "#A82C6C", boxShadow: "0 4px 8px rgba(3,2,14,0.7), inset 0 2px 0 #FF4FA0, inset 0 -2px 0 #FF4FA0, inset 0 0 0 3px rgba(5,3,14,0.9)", display: "flex", alignItems: "center", justifyContent: "center", ...settle(step >= 1, still, "translateY(-40px)") }}>
        <div aria-label={score.text} style={{ width: 150, textAlign: "center", color: "#FFFFFF", lineHeight: 1.1, paddingTop: score.pending ? 0 : 17, ...(score.pending ? { fontWeight: 800 } : { fontFamily: PIXEL, textShadow: "0 0 7px rgba(255,255,255,0.55)" }) }}>
          <FitText px={score.pending ? 20 : 40} style={score.pending ? undefined : { fontWeight: 900, letterSpacing: "0.15em", marginRight: "-0.15em", WebkitTextStroke: "1.6px #FFFFFF" }}>{shown}</FitText>
        </div>
      </div>
      {PIECES.map((piece, i) => {
        const part = parts[i];
        return (
          <div key={piece.col} style={{ position: "absolute", inset: 0, pointerEvents: "none", ...settle(step >= 2 + i, still, "translateY(-46px)", 260) }}>
            {piece.plain.map(([x, y]) => square(x, y, piece.col))}
            {part ? (
              <div style={{ position: "absolute", left: piece.x, top: piece.y, width: 116, height: 89, background: piece.col, boxShadow: BEVEL, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 3, lineHeight: 1.05 }}>
                <span style={{ fontWeight: 700, fontSize: 31, transform: "scaleX(0.91)", lineHeight: 1, minHeight: 30, fontVariantNumeric: "tabular-nums" }}>{part.text}</span>
                <span style={{ width: 100, textAlign: "center", fontWeight: 800, textTransform: "uppercase" }}>
                  <FitText px={15}>{part.name}</FitText>
                </span>
              </div>
            ) : (
              <span aria-hidden="true" style={{ position: "absolute", left: piece.x, top: piece.y, width: 116, height: 89, background: piece.col, boxShadow: BEVEL }} />
            )}
          </div>
        );
      })}
      <div style={{ position: "absolute", left: 0, top: 236, width: 233, height: 42, background: "#59FFB4", boxShadow: BEVEL, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", fontWeight: 800, lineHeight: 1.05, textTransform: "uppercase", ...settle(step >= 5, still, "translateX(-40px)") }}>
        <div style={{ width: 213 }}>
          <FitText px={15}>{line}</FitText>
        </div>
      </div>
      <button
        type="button"
        onClick={button.onPress}
        style={{ position: "absolute", left: 118, top: 283, width: 175, height: 44, border: 0, borderRadius: 0, padding: "5px 0 0", background: VIOLET, boxShadow: BEVEL, color: "#14101F", fontFamily: PIXEL, fontSize: 12.5, fontWeight: 900, letterSpacing: "0.17em", WebkitTextStroke: "0.5px #14101F", textTransform: "uppercase", ...settle(step >= 6, still, "translateY(26px)") }}
      >
        {button.label}
      </button>
    </div>
  );
}
