/**
 * Pinball's performance box (signed December 2026: docs/design/signed-dec-2026/pinball/box): the machine's backglass. The
 * score runs on three neon numerals between two bolts, four bumpers below light up one after another with the stored
 * parts, and the result line and the button sit in the neck. Every figure comes from `usePerformanceBox()`.
 */
import { usePerformanceBox } from "../performanceBox";
import { PINBALL_BOX_INK as INK } from "./boxInk.data";
import { boxCount, useBoxOpen } from "./boxKit";

const W = 317;
const H = 333;
const PLATE = "M127 1H191L207 17H256L316 76V198L255 259V299L223 332H95L62 299V259L1 198V76L61 17H110Z";
const LEFT = "M132 10L117 25H64L10 79V194L71 255V295L102 324";
const RIGHT = "M185 10L200 25H253L307 79V194L246 255V295L215 324";
const BOLT = "M12 0L0 17H7L4 32L18 13H10Z";
/** Where the bumpers stand, and their light. */
const SEATS = [
  { x: 55, y: 141, ink: INK.CYAN },
  { x: 117, y: 194, ink: INK.GOLD },
  { x: 201, y: 194, ink: INK.PINK },
  { x: 263, y: 141, ink: INK.CYAN },
] as const;
/** Seven tubes a numeral: top, upper right, lower right, foot, lower left, upper left, middle. */
const TUBES = ["M7 3H39", "M43 7V34", "M43 41V68", "M7 72H39", "M3 41V68", "M3 7V34", "M7 37.5H39"] as const;
const LIT = ["1111110", "0110000", "1101101", "1111001", "0110011", "1011011", "1011111", "1110000", "1111111", "1111011"] as const;

export function PinballBox() {
  const box = usePerformanceBox();
  const open = useBoxOpen(box);
  const count = boxCount(box);
  const waiting = box.score.value === null;
  // The stored line counts every hit the table paid ("28 bumper hits, 14 slingshot hits, …"): two lines of the neck.
  const long = box.line.length > 24;
  const digits = String(Math.min(999, box.score.shown ?? 0)).padStart(3, "0");
  return (
    <div className="relative select-none" style={{ width: W, height: H, filter: `drop-shadow(0 10px 16px ${INK.SHADOW})` }}>
      <svg className="absolute inset-0" width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={box.score.text}>
        <defs>
          <linearGradient id="pinball-box-plate" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={INK.PLATE_TOP} /><stop offset="0.36" stopColor={INK.PLATE} /><stop offset="0.72" stopColor={INK.PLATE_FOOT} /><stop offset="1" stopColor={INK.PLATE} />
          </linearGradient>
          <linearGradient id="pinball-box-rim" x1="0" y1="0" x2="0.4" y2="1">
            <stop offset="0" stopColor={INK.RIM_LIT} /><stop offset="1" stopColor={INK.RIM} />
          </linearGradient>
          <linearGradient id="pinball-box-cell" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={INK.CELL_TOP} /><stop offset="1" stopColor={INK.CELL} />
          </linearGradient>
        </defs>
        <path d={PLATE} fill="url(#pinball-box-plate)" stroke="url(#pinball-box-rim)" strokeWidth="3" />
        {Array.from({ length: 15 }, (_, i) => <path key={i} d={`M159 66L${19 + i * 20} ${190 + (i % 2) * 4}`} stroke={INK.RAY} strokeWidth="0.8" opacity="0.38" />)}
        {[{ d: LEFT, ink: INK.CYAN }, { d: RIGHT, ink: INK.PINK }].map(({ d, ink }) => (
          <g key={ink} fill="none" stroke={ink}><path d={d} strokeWidth="6" opacity="0.22" /><path d={d} strokeWidth="2" /></g>
        ))}
        <path d={BOLT} transform="translate(46 53)" fill={INK.CYAN} opacity={count > 0 || open ? 1 : 0.5} />
        <path d={BOLT} transform="translate(254 53)" fill={INK.PINK} opacity={count > 0 || open ? 1 : 0.5} />
        {waiting ? null : [...digits].map((d, i) => (
          <g key={i} transform={`translate(${84 + i * 51} 21)`} fill="none" strokeLinecap="round">
            {TUBES.map((path, tube) => LIT[Number(d)]![tube] === "1" ? (
              <g key={tube}><path d={path} stroke={INK.GOLD} strokeWidth="9" opacity="0.28" /><path d={path} stroke={INK.GOLD} strokeWidth="5.4" /><path d={path} stroke={INK.CORE} strokeWidth="2.2" /></g>
            ) : <path key={tube} d={path} stroke={INK.OFF} strokeWidth="3" opacity="0.55" />)}
          </g>
        ))}
        {box.parts.slice(0, 4).map((part, i) => {
          const { x, y, ink } = SEATS[i]!;
          const lit = open || count >= (i + 1) / 4;
          return (
            <g key={part.name} opacity={lit ? 1 : 0.42} style={{ transition: box.still ? "none" : "opacity 180ms" }}>
              {lit ? <circle cx={x} cy={y} r="38" fill="none" stroke={ink} strokeWidth="7" opacity="0.24" /> : null}
              <circle cx={x} cy={y} r="38" fill="url(#pinball-box-cell)" stroke={ink} strokeWidth="2.6" />
            </g>
          );
        })}
      </svg>
      {waiting ? <p className="absolute flex items-center justify-center text-center" style={{ left: 74, top: 24, width: 169, height: 72, color: INK.GOLD, fontSize: 19, lineHeight: "21px", fontWeight: 800 }}>{box.score.text}</p> : null}
      {box.parts.slice(0, 4).map((part, i) => {
        const { x, y } = SEATS[i]!;
        const lit = open || count >= (i + 1) / 4;
        return (
          <div key={part.name} className="absolute flex flex-col items-center justify-center text-center" style={{ left: x - 37, top: y - 37, width: 74, height: 72, color: INK.TEXT, opacity: lit ? 1 : 0.45 }}>
            <span style={{ fontSize: 21, lineHeight: "21px", minHeight: 21, fontWeight: 650, fontStretch: "80%", fontVariantNumeric: "tabular-nums" }}>{part.shown ?? ""}</span>
            <span style={{ fontSize: 12, lineHeight: "13px", fontWeight: 750, fontStretch: "80%", textTransform: "uppercase", maxWidth: 64 }}>{part.name}</span>
          </div>
        );
      })}
      <div className="absolute" style={{ left: 66, top: 240, width: 185, height: 78, opacity: open ? 1 : 0, transition: box.still ? "none" : "opacity 160ms" }} inert={!open}>
        <p className="absolute flex items-center justify-center text-center" style={{ left: 1, top: long ? 4 : 2, width: 183, height: long ? 28 : 34, color: INK.TEXT, fontSize: long ? 12 : 15, lineHeight: long ? "14px" : "16px", fontWeight: 600, textTransform: "uppercase", fontStretch: long ? "70%" : "78%", letterSpacing: long ? "0.01em" : "0.03em", textWrap: "balance" }}>{box.line}</p>
        <button
          type="button"
          onClick={box.button.onPress}
          className="absolute flex items-center justify-center before:absolute before:-inset-x-2 before:-inset-y-1"
          style={{ left: 14, top: 39, width: 157, height: 37, paddingLeft: 26, background: INK.CYAN, color: INK.NIGHT, borderRadius: 19, fontSize: 16, fontWeight: 800, textTransform: "uppercase", boxShadow: `0 0 12px ${INK.CYAN}` }}
        >
          <svg className="absolute" style={{ left: 5, top: 5 }} width={27} height={27} viewBox="0 0 27 27" aria-hidden="true">
            <circle cx="13.5" cy="13.5" r="13.5" fill={INK.NIGHT} />
            <path d={BOLT} transform="translate(7.4 4) scale(0.62)" fill={INK.GOLD} />
          </svg>
          {box.button.label}
        </button>
      </div>
    </div>
  );
}
