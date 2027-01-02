/**
 * All-Rounder's performance box (2 Jan 2027, the signed mock-up's own object): the stadium's steel scoreboard, dropped in on
 * its cables, with the meeting's total on the lamps and a row for each event. The same board for a win and a loss; every
 * figure is the stored one (`usePerformanceBox`).
 */
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { AR_EVENT_MAX, arMark } from "@/lib/arcade/allrounder";
import { AR_ICONS } from "@/lib/arcade/allrounder.hud";

import { BoxVeil, digitsOf, FitText, useArrival } from "./boxKit";

/** The stored name of each event's best mark (grade.ts), by event id. */
const MARKS = ["sprint", "long", "high", "hammer", "vault"] as const;
/** The board's own drawing is 356 wide. */
const W = 356;
const H = 500;

function Sign({ ev, y }: { ev: number; y: number }) {
  return (
    <g transform={`translate(39 ${y + 9}) scale(1.04)`} fill="none" stroke="#9db4e8" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      {AR_ICONS[ev]!.map((q) => (
        <path key={q.d} d={q.d} strokeDasharray={q.dash?.join(" ")} {...(q.fill ? { fill: "#9db4e8", stroke: "none" } : null)} />
      ))}
    </g>
  );
}

export function AllrounderBox() {
  const box = usePerformanceBox();
  const ref = useArrival<HTMLDivElement>(
    box.still,
    [
      { transform: "translateY(-120%)" },
      { transform: "translateY(3%)", offset: 0.62 },
      { transform: "translateY(-1%)", offset: 0.82 },
      { transform: "none" },
    ],
    { duration: 620, easing: "cubic-bezier(.3,.7,.4,1)" },
  );
  const digits = digitsOf(box.score.text);
  const won = box.outcome.result === "win";
  return (
    <>
      <BoxVeil still={box.still} shade={0.46} />
      <div ref={ref} data-box="allrounder" style={{ position: "relative", width: `min(${W}px, 92vw)`, aspectRatio: `${W} / ${H}` }}>
        <img src="/sports/allrounder/board.webp" alt="" style={{ position: "absolute", left: 0, top: 0, width: "100%", display: "block" }} />
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: "relative", display: "block", overflow: "visible" }}>
          <FitText x={W / 2} y={digits ? 110 : 98} size={digits ? 68 : 26} max={280} style={{ fill: won ? "#E2C07A" : "#EEF2FF", fontWeight: 900, fontStretch: "125%", fontVariantNumeric: "tabular-nums" }}>{box.score.text}</FitText>
          <FitText x={W / 2} y={137} size={15} max={284} style={{ fill: "#d8e3fa", fontWeight: 700 }}>{box.line}</FitText>
          {box.parts.slice(0, 5).map((part, ev) => {
            const y = 157 + ev * 50;
            const mark = box.stored[MARKS[ev]!];
            const none = part.value === 0;
            return (
              <g key={part.name} opacity={none ? 0.75 : 1}>
                <Sign ev={ev} y={y} />
                <FitText x={77} y={y + 27} size={16} max={108} anchor="start" style={{ fill: "#EEF2FF", fontWeight: 800 }}>{part.name}</FitText>
                {typeof mark === "number" ? <FitText x={264} y={y + 27} size={14} max={84} anchor="end" style={{ fill: none ? "#ff7f92" : "#b9c9e8", fontVariantNumeric: "tabular-nums" }}>{arMark(ev, mark)}</FitText> : null}
                <FitText x={314} y={y + 29} size={22} max={44} anchor="end" style={{ fill: none ? "#ff7f92" : "#EEF2FF", fontWeight: 900, fontStretch: "118%", fontVariantNumeric: "tabular-nums" }}>{part.shown === null ? part.text : String(part.shown)}</FitText>
                {part.shown ? <rect x={30} y={y + 40} width={(296 * Math.min(AR_EVENT_MAX, part.shown)) / AR_EVENT_MAX} height={3} rx={1.5} fill="#22E4FF" /> : null}
              </g>
            );
          })}
        </svg>
        <button
          type="button"
          onClick={box.button.onPress}
          style={{ position: "absolute", left: `${(30 / W) * 100}%`, top: `${(418 / H) * 100}%`, width: `${(296 / W) * 100}%`, height: 50, border: 0, padding: "0 0 4px", cursor: "pointer", clipPath: "polygon(12px 0,100% 0,100% calc(100% - 12px),calc(100% - 12px) 100%,0 100%,0 12px)", background: "linear-gradient(#EFD79A 0 46px,#A8843E 46px)", color: "#06080F", fontFamily: "Archivo, system-ui, sans-serif", fontWeight: 800, fontSize: 17 }}
        >
          {box.button.label}
        </button>
      </div>
    </>
  );
}
export { AllrounderBox as Box };
