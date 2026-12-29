/**
 * Wavefront's performance box (signed December 2026: docs/design/signed-dec-2026/wavefront/box): the fighter seen from
 * above. The score runs in its nose, the wings swing open with the four parts in their bays, then the result plate and
 * the thrust-shaped button come out of its tail. Every figure comes from `usePerformanceBox()`.
 */
import { usePerformanceBox } from "../performanceBox";
import { WAVEFRONT_BOX_INK } from "./boxInk.data";
import { boxCount, LAMP_DIGITS, useBoxOpen } from "./boxKit";

const { PINK, CYAN, LILAC, ICE, STEEL, PLATE, CELL, WING, WING_DEEP, PALE, ROSE, WHITE, NIGHT, SPINE, SHADOW } = WAVEFRONT_BOX_INK;
const W = 350;
const H = 336;
const BAY = "M14 1H65L78 14V55L65 68H14L1 55V14Z";
/** Where the stored parts stand: waves, gunship, mothership, speed. */
const SEATS = [
  { x: 19, y: 100, ink: PINK, wing: 0 },
  { x: 94, y: 148, ink: CYAN, wing: 0 },
  { x: 177, y: 148, ink: PINK, wing: 1 },
  { x: 252, y: 100, ink: CYAN, wing: 1 },
] as const;

export function WavefrontBox() {
  const box = usePerformanceBox();
  const open = useBoxOpen(box);
  const count = boxCount(box);
  const waiting = box.score.value === null;
  const digits = String(Math.min(999, box.score.shown ?? 0)).padStart(3, "0");
  // Folded at first, the ship is open by a third of the count.
  const k = open ? 1 : Math.min(1, count * 3);
  const out = 1 - (1 - k) ** 3;
  const fold = out < 1 ? `scaleX(${(0.56 + 0.44 * out).toFixed(3)})` : "none";
  const drop = box.still ? "none" : "transform 280ms cubic-bezier(0.2, 0.9, 0.3, 1), opacity 160ms";
  return (
    <div className="relative select-none" style={{ width: W, height: H, filter: `drop-shadow(0 8px 14px ${SHADOW})` }}>
      {[0, 1].map((side) => (
        <div
          key={side}
          className="absolute inset-0"
          style={{ transform: fold }}
        >
          <svg className="absolute inset-0" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
            <defs>
              <linearGradient id={`wave-box-wing-${side}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={WING_DEEP} />
                <stop offset="0.6" stopColor={WING} />
                <stop offset="1" stopColor={WING_DEEP} />
              </linearGradient>
              <linearGradient id={`wave-box-rim-${side}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={ICE} />
                <stop offset="0.5" stopColor={STEEL} />
                <stop offset="1" stopColor={SPINE} />
              </linearGradient>
            </defs>
            <g transform={side ? `translate(${W} 0) scale(-1 1)` : undefined}>
              <path d="M16 9L83 71H175V290L140 273L87 223L37 171L8 127Z" fill={`url(#wave-box-wing-${side})`} stroke={`url(#wave-box-rim-${side})`} strokeWidth="3" strokeLinejoin="round" />
              {[0, 1, 2, 3].map((i) => <path key={i} d={`M21 ${42 + i * 13}L62 ${74 + i * 9}L21 ${52 + i * 13}Z`} fill={PINK} />)}
              <path d="M48 172L62 194L110 229" fill="none" stroke={CYAN} strokeWidth="2" />
              <path d="M174 150V290" stroke={SPINE} strokeWidth="2" />
            </g>
          </svg>
          {box.parts.slice(0, 4).map((part, i) => {
            const seat = SEATS[i]!;
            if (seat.wing !== side) return null;
            return (
              <div key={part.name} className="absolute flex flex-col items-center justify-center text-center" style={{ left: seat.x, top: seat.y, width: 79, height: 69 }}>
                <svg className="absolute inset-0" width={79} height={69} viewBox="0 0 79 69" aria-hidden="true">
                  <path d={BAY} fill={CELL} stroke={seat.ink} strokeWidth="2" />
                </svg>
                <span className="relative" style={{ color: seat.ink, fontSize: 23, lineHeight: "24px", minHeight: 24, fontWeight: 700, fontStretch: "78%", fontVariantNumeric: "tabular-nums" }}>{out > 0.5 ? (part.shown ?? "") : ""}</span>
                <span className="relative" style={{ color: WHITE, fontSize: 12, lineHeight: "13px", fontWeight: 800, fontStretch: "76%", textTransform: "uppercase", maxWidth: 73, opacity: out > 0.5 ? 1 : 0 }}>{part.name}</span>
              </div>
            );
          })}
        </div>
      ))}
      <svg className="absolute" style={{ left: 88, top: 0, transform: fold }} width={174} height={148} viewBox="0 0 174 148" role="img" aria-label={box.score.text}>
        <defs>
          <linearGradient id="wave-box-ink" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="46">
            <stop offset="0.38" stopColor={PALE} />
            <stop offset="0.5" stopColor={ROSE} />
          </linearGradient>
          <pattern id="wave-box-gaps" width="60" height="6.6" patternUnits="userSpaceOnUse"><rect y="5.4" width="60" height="1.2" fill={PLATE} opacity="0.75" /></pattern>
        </defs>
        <path d="M87 3L171.5 92L159 143H15L2.5 92Z" fill={PLATE} stroke={LILAC} strokeWidth="3" strokeLinejoin="round" />
        {waiting ? null : [...digits].map((d, i) => {
          const path = LAMP_DIGITS[Number(d)]!.flatMap((row, y) => [...row].map((on, x) => (on === "1" ? `M${x * 6.6} ${y * 6.6}h6.7v6.7h-6.7z` : ""))).join("");
          return (
            <g key={i} transform={`translate(${35 + i * 38} 73) skewX(-11)`}>
              <path d={path} fill="url(#wave-box-ink)" />
              <path d={path} fill="url(#wave-box-gaps)" />
            </g>
          );
        })}
      </svg>
      {waiting ? <p className="absolute flex items-center justify-center text-center" style={{ left: 118, top: 66, width: 114, height: 72, color: PALE, fontSize: 14, lineHeight: "16px", fontWeight: 800 }}>{box.score.text}</p> : null}
      <div className="absolute" style={{ left: 47, top: 224, width: 256, height: 112, opacity: open ? 1 : 0, transform: open ? "none" : "translateY(-22px)", transition: drop }} inert={!open}>
        <svg className="absolute" style={{ left: 0, top: 0 }} width={256} height={36} viewBox="0 0 256 36" aria-hidden="true">
          <path d="M10 1H246L255 9V27L246 35H10L1 27V9Z" fill={PLATE} stroke={LILAC} strokeWidth="2" />
        </svg>
        <p className="absolute flex items-center justify-center text-center" style={{ left: 8, top: 0, width: 240, height: 36, color: CYAN, fontSize: 15, lineHeight: "16px", fontWeight: 700, textTransform: "uppercase", fontStretch: "84%", wordSpacing: 4 }}>{box.line}</p>
        <button
          type="button"
          onClick={box.button.onPress}
          className="absolute flex justify-center"
          style={{ left: 41, top: 46, width: 174, height: 64, paddingTop: 11, color: NIGHT, fontSize: 18, lineHeight: "26px", fontWeight: 800, textTransform: "uppercase" }}
        >
          <svg className="absolute inset-0" width={174} height={64} viewBox="0 0 174 64" aria-hidden="true">
            <defs>
              <linearGradient id="wave-box-go" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={PALE} />
                <stop offset="0.35" stopColor={PINK} />
                <stop offset="1" stopColor={ROSE} />
              </linearGradient>
            </defs>
            <path d="M0 1H174L139 45L87 63L35 45Z" fill="url(#wave-box-go)" />
          </svg>
          <span className="relative">{box.button.label}</span>
        </button>
      </div>
    </div>
  );
}
