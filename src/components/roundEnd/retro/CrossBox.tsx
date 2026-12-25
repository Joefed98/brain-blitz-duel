/**
 * Spacewalk's performance box (signed December 2026: docs/design/signed-dec-2026/cross/box): a docking rack. The five
 * bays' signs stand along its top, the score turns over on three hatches, five cargo plates swing out with the parts (the
 * two decks side by side where the picture has one plate for both: they are stored apart, and the box adds nothing up), and
 * its ramp lowers with the result and the button. Every figure comes from `usePerformanceBox()`.
 */
import { usePerformanceBox } from "../performanceBox";
import { CROSS_BOX_INK } from "./boxInk.data";
import { boxCount, useBoxOpen } from "./boxKit";

const { CYAN, PINK, GOLD, GREEN, VIOLET, STEEL, STEEL_DEEP, PLATE, CELL, CELL_EDGE, SCREW, RAIL, FLAP, FLAP_DEEP, WHITE, NIGHT, LINE_EDGE, BUTTON, SHADOW } = CROSS_BOX_INK;
const W = 292;
const H = 322;
const PLATES = [
  { x: 0, y: 84, w: 72, ink: CYAN },
  { x: 78, y: 84, w: 108, ink: CYAN },
  { x: 192, y: 84, w: 100, ink: PINK },
  { x: 0, y: 157, w: 140, ink: GOLD },
  { x: 152, y: 157, w: 140, ink: GREEN },
] as const;
const PH = 68;
const SIGNS = [
  { ink: CYAN, d: "M0-10L3-3L10 0L3 3L0 10L-3 3L-10 0L-3-3Z" },
  { ink: PINK, d: "M0-9A9 9 0 1 1-.01-9ZM0-5A5 5 0 1 0 .01-5Z" },
  { ink: GOLD, d: "M0-10L2.7-3.6L9.6-3L4.4 1.5L6 8.2L0 4.6L-6 8.2L-4.4 1.5L-9.6-3L-2.7-3.6Z" },
  { ink: VIOLET, d: "M0-9L9 8H-9Z" },
  { ink: GREEN, d: "M-3.4-9H3.4V-3.4H9V3.4H3.4V9H-3.4V3.4H-9V-3.4H-3.4Z" },
] as const;

export function CrossBox() {
  const box = usePerformanceBox();
  const open = useBoxOpen(box);
  const count = boxCount(box);
  const waiting = box.score.value === null;
  const digits = String(Math.min(999, box.score.shown ?? 0)).padStart(3, "0");
  // The plates swing out over the first third of the count.
  const out = open ? 1 : Math.min(1, count * 3);
  const drop = box.still ? "none" : "transform 300ms cubic-bezier(0.2, 0.9, 0.3, 1), opacity 160ms";
  return (
    <div className="relative select-none" style={{ width: W, height: H, filter: `drop-shadow(0 8px 14px ${SHADOW})` }}>
      <svg className="absolute inset-0" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        <defs>
          <linearGradient id="cross-box-steel" x2="0" y2="1"><stop offset="0" stopColor={STEEL} /><stop offset="1" stopColor={STEEL_DEEP} /></linearGradient>
          <linearGradient id="cross-box-flap" x2="0" y2="1"><stop offset="0" stopColor={FLAP_DEEP} /><stop offset="1" stopColor={FLAP} /></linearGradient>
        </defs>
        {/* The ramp: folded behind the plates, then lowered. */}
        <g style={{ opacity: out > 0.6 ? 1 : 0, transition: box.still ? "none" : "opacity 160ms" }}>
          <path d={open ? "M46 150H246V260H232V274H218V288H74V274H60V260H46Z" : "M46 150H246V286H240V296H52V286H46Z"} fill="url(#cross-box-flap)" />
          {!open ? [232, 246, 260, 274, 288].map((y) => <rect key={y} x="54" y={y} width="184" height="2" fill={CYAN} />) : null}
        </g>
        <path d={`M46 38H246V${out > 0.4 ? 190 : 80}H46Z`} fill={PLATE} />
        <path d="M46 80V38H246V80H237V47H55V80Z" fill="url(#cross-box-steel)" />
        {SIGNS.map(({ ink, d }, i) => (
          <g key={ink} transform={`translate(${66 + i * 40} 15)`}>
            <rect x="-17" y="-14" width="34" height="28" rx="4" fill={PLATE} stroke={ink} strokeWidth="2" />
            <path d={d} fill={ink} fillRule="evenodd" transform="scale(0.92)" />
          </g>
        ))}
        {[0, 1, 2].map((i) => (
          <path key={i} d="M12 0H32L44 12V38L32 50H12L0 38V12Z" transform={`translate(${74 + i * 50} 31)`} fill={CELL} stroke={CELL_EDGE} strokeWidth="2" />
        ))}
      </svg>
      {waiting ? (
        <p className="absolute flex items-center justify-center text-center" style={{ left: 74, top: 31, width: 144, height: 50, background: CELL, color: CYAN, fontSize: 15, lineHeight: "17px", fontWeight: 800 }}>{box.score.text}</p>
      ) : (
        <div role="img" aria-label={box.score.text}>
          {[...digits].map((digit, i) => (
            <span
              key={i}
              aria-hidden="true"
              className="absolute text-center"
              style={{ left: 74 + i * 50, top: 32, width: 44, height: 50, lineHeight: "50px", color: CELL, WebkitTextStroke: `2.4px ${CYAN}`, paintOrder: "stroke fill", fontSize: 38, fontWeight: 900, fontStretch: "84%", fontVariantNumeric: "tabular-nums", filter: `drop-shadow(0 0 5px ${CYAN})` }}
            >
              {digit}
            </span>
          ))}
        </div>
      )}
      {box.parts.slice(0, PLATES.length).map((part, i) => {
        const { x, y, w, ink } = PLATES[i]!;
        const left = x + w / 2 < W / 2;
        // A narrow plate has slim rails, so its words keep their size.
        const rail = w < 140 ? { at: 5, w: 6, screw: 2.4 } : { at: 6, w: 12, screw: 4 };
        return (
          <div
            key={part.name}
            className="absolute"
            style={{ left: x, top: y, width: w, height: PH, opacity: out > 0.02 ? 1 : 0, transform: out < 1 ? `scaleX(${(0.12 + 0.88 * out).toFixed(3)})` : "none", transformOrigin: left ? "right center" : "left center" }}
          >
            <svg className="absolute inset-0" width={w} height={PH} viewBox={`0 0 ${w} ${PH}`} aria-hidden="true">
              <path d={`M8 1H${w - 8}L${w - 1} 8V60L${w - 8} 67H8L1 60V8Z`} fill={PLATE} stroke={ink} strokeWidth="2" />
              {[rail.at, w - rail.at - rail.w].map((rx) => (
                <g key={rx}>
                  <rect x={rx} y="8" width={rail.w} height="52" fill={RAIL} />
                  {[14, 54].map((cy) => <circle key={cy} cx={rx + rail.w / 2} cy={cy} r={rail.screw} fill={SCREW} />)}
                </g>
              ))}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center" style={{ paddingInline: rail.at + rail.w }}>
              <span style={{ color: ink, fontSize: 25, lineHeight: "25px", minHeight: 25, fontWeight: 700, fontStretch: "80%", fontVariantNumeric: "tabular-nums" }}>{part.shown ?? ""}</span>
              <span style={{ color: WHITE, fontSize: 12, lineHeight: "13px", fontWeight: 800, fontStretch: "88%", textTransform: "uppercase" }}>{part.name}</span>
            </div>
          </div>
        );
      })}
      <div className="absolute" style={{ left: 20, top: 230, width: 252, height: 92, opacity: open ? 1 : 0, transform: open ? "none" : "translateY(-24px)", transition: drop }} inert={!open}>
        <p className="absolute flex items-center justify-center text-center" style={{ left: 0, top: 0, width: 252, height: 36, background: PLATE, border: `2px solid ${LINE_EDGE}`, borderRadius: 6, color: GREEN, fontSize: 14, lineHeight: "15px", fontWeight: 800, textTransform: "uppercase", fontStretch: "88%" }}>{box.line}</p>
        <button
          type="button"
          onClick={box.button.onPress}
          className="absolute flex items-center justify-center"
          style={{ left: 58, top: 47, width: 136, height: 45, background: BUTTON, color: NIGHT, borderRadius: 6, fontSize: 17, fontWeight: 700, textTransform: "uppercase" }}
        >
          {box.button.label}
        </button>
      </div>
    </div>
  );
}
