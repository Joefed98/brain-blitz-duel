/**
 * Rally's performance box (signed December 2026: docs/design/signed-dec-2026/rally/box): the table's scoreboard. The score
 * runs on a lamp panel in the middle, two side boards slide out from behind it with the four parts in their hexagons,
 * then the result plate and the button drop below. Every figure comes from `usePerformanceBox()`.
 */
import { usePerformanceBox } from "../performanceBox";
import { RALLY_BOX_INK } from "./boxInk.data";
import { boxCount, useBoxOpen } from "./boxKit";

const { CYAN, GOLD, PLATE, CELL, RIB, EDGE, LAMP, DARK_LAMP, PINK, WHITE, SHADOW } = RALLY_BOX_INK;
const W = 315;
const H = 308;
/** The lamp panel's numerals, five lamps by seven. */
const DIGITS = [
  "11111 10001 10001 10001 10001 10001 11111",
  "00110 01110 00110 00110 00110 00110 01111",
  "11111 00001 00001 11111 10000 10000 11111",
  "11111 00001 00001 01111 00001 00001 11111",
  "10001 10001 10001 11111 00001 00001 00001",
  "11111 10000 10000 11111 00001 00001 11111",
  "11111 10000 10000 11111 10001 10001 11111",
  "11111 00001 00001 00010 00100 00100 00100",
  "11111 10001 10001 11111 10001 10001 11111",
  "11111 10001 10001 11111 00001 00001 11111",
].map((d) => d.split(" "));
const HEX = "M20 0H73L93 36.5L73 73H20L0 36.5Z";
/** Where the stored parts stand: blue returns and setups on the left board, gold returns and finishes on the right. */
const SEATS = [
  { side: 0, y: 12 },
  { side: 1, y: 12 },
  { side: 0, y: 146 },
  { side: 1, y: 146 },
] as const;

export function RallyBox() {
  const box = usePerformanceBox();
  const open = useBoxOpen(box);
  const count = boxCount(box);
  const waiting = box.score.value === null;
  const digits = String(Math.min(999, box.score.shown ?? 0)).padStart(3, "0");
  // The boards are out by a third of the count.
  const k = open ? 1 : Math.min(1, count * 3);
  const out = 1 - (1 - k) ** 3;
  const drop = box.still ? "none" : "transform 280ms cubic-bezier(0.2, 0.9, 0.3, 1), opacity 160ms";
  return (
    <div className="relative select-none" style={{ width: W, height: H, filter: `drop-shadow(0 8px 14px ${SHADOW})` }}>
      {[0, 1].map((side) => {
        const ink = side ? GOLD : CYAN;
        return (
          <div
            key={side}
            className="absolute"
            style={{ left: side ? 183 : 0, top: 0, width: 132, height: 231, opacity: out > 0.02 ? 1 : 0, transform: out < 1 ? `translateX(${((side ? -1 : 1) * 91 * (1 - out)).toFixed(1)}px)` : "none" }}
          >
            <svg className="absolute inset-0" width={132} height={231} viewBox="0 0 132 231" aria-hidden="true">
              <path d="M21 1H111L131 19V212L111 230H21L1 212V19Z" fill={PLATE} stroke={ink} strokeWidth="2" />
              {Array.from({ length: 11 }, (_, i) => <rect key={i} x="13" y={26 + i * 18} width="106" height="1.5" fill={RIB} />)}
              {[12, 146].map((y) => <path key={y} d={HEX} transform={`translate(19.5 ${y})`} fill={PLATE} stroke={ink} strokeWidth="2" />)}
            </svg>
            {box.parts.slice(0, 4).map((part, i) => {
              const seat = SEATS[i]!;
              if (seat.side !== side) return null;
              return (
                <div key={part.name} className="absolute flex flex-col items-center justify-center text-center" style={{ left: 19.5, top: seat.y, width: 93, height: 73 }}>
                  <span style={{ color: ink, fontSize: 25, lineHeight: "24px", minHeight: 24, fontWeight: 700, fontStretch: "78%", fontVariantNumeric: "tabular-nums" }}>{part.shown ?? ""}</span>
                  <span style={{ color: WHITE, fontSize: 12.5, lineHeight: "13px", fontWeight: 800, fontStretch: "86%", textTransform: "uppercase", maxWidth: 72 }}>{part.name}</span>
                </div>
              );
            })}
          </div>
        );
      })}
      <div className="absolute" style={{ left: 79, top: 83, width: 158, height: 72 }}>
        <svg className="absolute inset-0" width={158} height={72} viewBox="0 0 158 72" role="img" aria-label={box.score.text}>
          <defs>
            <pattern id="rally-box-lit" width="3.5" height="3.5" patternUnits="userSpaceOnUse"><rect width="2.6" height="2.6" fill={LAMP} /></pattern>
            <pattern id="rally-box-out" width="3.5" height="3.5" patternUnits="userSpaceOnUse"><rect width="2.6" height="2.6" fill={DARK_LAMP} /></pattern>
          </defs>
          <path d="M12 1H146L157 11V58L146 70H12L1 58V11Z" fill={CELL} stroke={EDGE} strokeWidth="2" />
          <rect x="12" y="66" width="134" height="3" fill={PINK} />
          {waiting ? null : [...digits].map((d, i) => (
            <g key={i} transform={`translate(${17.5 + i * 42} 10.5)`}>
              <rect width="35" height="52.5" fill="url(#rally-box-out)" opacity="0.5" />
              <path d={DIGITS[Number(d)]!.flatMap((row, y) => [...row].map((on, x) => (on === "1" ? `M${x * 7} ${y * 7.5}h7v7.5h-7z` : ""))).join("")} fill="url(#rally-box-lit)" />
            </g>
          ))}
        </svg>
        {waiting ? <p className="absolute inset-0 flex items-center justify-center text-center" style={{ paddingInline: 12, color: LAMP, fontSize: 15, lineHeight: "17px", fontWeight: 800 }}>{box.score.text}</p> : null}
      </div>
      <div className="absolute" style={{ left: 29, top: 229, width: 257, height: 79, opacity: open ? 1 : 0, transform: open ? "none" : "translateY(-22px)", transition: drop }} inert={!open}>
        <svg className="absolute" style={{ left: 0, top: 0 }} width={257} height={38} viewBox="0 0 257 38" aria-hidden="true">
          <path d="M10 1H247L256 9V28L247 37H10L1 28V9Z" fill={PLATE} stroke={PINK} strokeWidth="2" />
        </svg>
        <p className="absolute flex items-center justify-center text-center" style={{ left: 8, top: 0, width: 241, height: 38, color: WHITE, fontSize: 15, lineHeight: "16px", fontWeight: 700, textTransform: "uppercase", fontStretch: "84%" }}>{box.line}</p>
        <button
          type="button"
          onClick={box.button.onPress}
          className="absolute flex items-center justify-center before:absolute before:-inset-x-2 before:-bottom-2 before:top-0"
          style={{ left: 31, top: 39, width: 196, height: 40, background: PLATE, color: CYAN, border: `3px solid ${CYAN}`, borderRadius: 20, fontSize: 16, fontWeight: 800, textTransform: "uppercase" }}
        >
          {box.button.label}
        </button>
      </div>
    </div>
  );
}
