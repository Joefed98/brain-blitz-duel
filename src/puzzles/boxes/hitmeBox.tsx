/**
 * Hit Me's performance box (27 Dec 2026): the mockup's own object, the dealer's table with the score on one great chip and
 * the three parts as cards. The table slides up and the cards are dealt onto it. The same object for a win and a loss; every
 * figure is the stored one (`usePerformanceBox`).
 */
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { ACTION_ART } from "@/lib/arcade/actionArt.data";

import { BoxVeil, digitsOf, FitText, useArrival } from "./boxKit";

const RED = "#c8102e";
const INK = "#14161f";
/** The cards' suits: spade, heart, club (24 px paths about 0,0). */
const SUITS = [
  { colour: INK, d: "M0-9C3-5 9-2 9 3a4.6 4.6 0 0 1-7.6 3.4L3 10h-6l1.6-3.600A4.6 4.6 0 0 1-9 3c0-5 6-8 9-12z" },
  { colour: RED, d: "M0 9C-4 5-9 2-9-3a4.7 4.7 0 0 1 9-2 4.7 4.7 0 0 1 9 2C9 2 4 5 0 9z" },
  { colour: INK, d: "M0-9a4.3 4.3 0 0 1 3.9 6.100A4.3 4.3 0 1 1 1.5 4.200L3 10h-6l1.5-5.800A4.3 4.3 0 1 1-3.9-2.9 4.3 4.3 0 0 1 0-9z" },
] as const;

export function HitmeBox() {
  const box = usePerformanceBox();
  const ref = useArrival<HTMLDivElement>(
    box.still,
    [
      { transform: "translateY(110%)", opacity: 0 },
      { transform: "translateY(-10px)", opacity: 1, offset: 0.75 },
      { transform: "none" },
    ],
    { duration: 520, easing: "cubic-bezier(.2,.8,.3,1)" },
  );
  const digits = digitsOf(box.score.text);
  return (
    <>
      <BoxVeil still={box.still} shade={0.55} />
      <div ref={ref} data-box="hitme" style={{ position: "relative", width: "min(388px, 99vw)", aspectRatio: "400 / 508" }}>
        <svg viewBox="0 0 400 508" width="100%" height="100%" style={{ display: "block", overflow: "visible" }}>
          <path d="M26 420V110C40 40 130 16 200 16s160 24 174 94v310z" fill="#0b5b3f" stroke="#4a1f14" strokeWidth="14" />
          <image href={`/action/hitme/box.webp?v=${ACTION_ART["hitme/box"]}`} width="400" height="440" />
          <FitText x={200} y={digits ? 127 : 117} size={digits ? 50 : 18} max={106} style={{ fill: "#fff3d0", fontWeight: 900, fontVariantNumeric: "tabular-nums" }}>{box.score.text}</FitText>
          {box.parts.slice(0, 3).map((part, i) => {
            const suit = SUITS[i]!;
            return (
              <g key={part.name} transform={`translate(${200 + (i - 1) * 104} ${i === 1 ? 281 : 287}) rotate(${(i - 1) * 4.5})`}>
                <rect x={-50} y={-69} width={104} height={146} rx={9} fill="rgba(0,20,10,.4)" />
                <rect x={-52} y={-73} width={104} height={146} rx={9} fill="#fbf7ea" stroke="rgba(60,45,25,.5)" />
                <path d={suit.d} transform="translate(-37 -56) scale(.8)" fill={suit.colour} />
                <path d={suit.d} transform="translate(37 56) rotate(180) scale(.8)" fill={suit.colour} />
                <FitText x={0} y={6} size={42} max={94} style={{ fill: suit.colour, fontWeight: 900, fontVariantNumeric: "tabular-nums" }}>{part.shown === null ? part.text : String(part.shown)}</FitText>
                {part.shown !== null && part.max !== null ? <FitText x={0} y={25} size={13} max={90} style={{ fill: "#4a4436", fontWeight: 700 }}>{`of ${part.max}`}</FitText> : null}
                <FitText x={0} y={45} size={14} max={96} style={{ fill: suit.colour, fontWeight: 800 }}>{part.name}</FitText>
              </g>
            );
          })}
          <FitText x={200} y={388} size={15} max={330} style={{ fill: "#ffffff", fontWeight: 700 }}>{box.line}</FitText>
        </svg>
        <button
          type="button"
          onClick={box.button.onPress}
          style={{ position: "absolute", left: "28.5%", top: "90.6%", width: "43%", height: "9.2%", minHeight: 44, border: 0, padding: 0, cursor: "pointer", borderRadius: 12, background: "linear-gradient(180deg, #F2D9A0, #D9B46A)", color: "#2a1500", fontFamily: "Archivo, system-ui, sans-serif", fontWeight: 800, fontSize: 17 }}
        >
          {box.button.label}
        </button>
      </div>
    </>
  );
}
export { HitmeBox as Box };
