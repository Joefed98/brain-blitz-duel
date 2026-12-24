/**
 * Coral Pop's performance box (December 2026; signed: finishes/strategy/bubble/performance-box): a shut treasure chest
 * that opens, the score in gold on the inside of its lid, a stack of coins for each part with its points on the top coin,
 * and the closing line on the wood of its front. The same chest for a win and a loss. Every figure comes from the shared hook.
 */
import { useId, type CSSProperties } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { strategyArtUrl } from "@/lib/arcade/strategyArt";

import "./bubbleBox.css";

/** The stored parts in the box's order, and the signed words for them (the reveal keeps its own shorter names). */
export const BUBBLE_BOX_PARTS = ["Bubbles cleared", "Treasure", "Shots"] as const;
const WORDS: Readonly<Record<string, string>> = { Treasure: "Treasure rescued", Shots: "Shot efficiency" };

/** The chest in the signed picture's own units (342 × 296). */
const LID = "M20 134V79C20 27 92 1.5 171 1.5S322 27 322 79V134Z";
const LID_IN = "M30 134V80C30 35 98 11.5 171 11.5S312 35 312 80V134Z";
const FRONT = "M1.5 168H340.5L324 290H18Z";
const FRONT_IN = "M7 171.5H335L319 285.5H23Z";
const SEATS = [74, 171, 268] as const;
/** Coins thicker than their edge lines: the space between two coins of a stack. */
const COIN = 5.2;

function Rivet({ x, y, r = 5.5, id }: { x: number; y: number; r?: number; id: string }) {
  return (
    <>
      <circle cx={x} cy={y + 0.8} r={r + 0.8} fill="#3A1705" />
      <circle cx={x} cy={y} r={r} fill={`url(#${id}-rivet)`} />
    </>
  );
}

export function BubbleBox() {
  const box = usePerformanceBox();
  const id = `reef${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const figure = /^\d{1,4}$/.test(box.score.text);
  return (
    <div className="reef-box" data-still={box.still || undefined}>
      <img className="reef-box__shut" src={strategyArtUrl("reef-chest")} alt="" />
      <svg viewBox="0 0 342 296" className="reef-box__art" aria-hidden="true">
        <defs>
          <linearGradient id={`${id}-edge`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFF0B0" />
            <stop offset=".45" stopColor="#F3BC58" />
            <stop offset="1" stopColor="#9A5316" />
          </linearGradient>
          <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#F0B04A" />
            <stop offset=".7" stopColor="#A85A18" />
            <stop offset="1" stopColor="#FFD777" />
          </linearGradient>
          <linearGradient id={`${id}-strap`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#8A4310" />
            <stop offset=".2" stopColor="#D98F33" />
            <stop offset=".45" stopColor="#FFF0AE" />
            <stop offset=".7" stopColor="#D8882E" />
            <stop offset="1" stopColor="#7E3D0E" />
          </linearGradient>
          <linearGradient id={`${id}-wood`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8C5827" />
            <stop offset="1" stopColor="#5A2B12" />
          </linearGradient>
          <radialGradient id={`${id}-dim`} cx=".5" cy=".4" r=".72">
            <stop offset=".45" stopColor="#2A0E05" stopOpacity="0" />
            <stop offset="1" stopColor="#2A0E05" stopOpacity=".72" />
          </radialGradient>
          <linearGradient id={`${id}-front`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#50200F" />
            <stop offset=".3" stopColor="#743019" />
            <stop offset="1" stopColor="#481A0C" />
          </linearGradient>
          <linearGradient id={`${id}-side`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#B06A20" />
            <stop offset=".22" stopColor="#FFDF8A" />
            <stop offset=".5" stopColor="#FFF3BC" />
            <stop offset=".78" stopColor="#E09A38" />
            <stop offset="1" stopColor="#8E4A12" />
          </linearGradient>
          <linearGradient id={`${id}-face`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFE67C" />
            <stop offset="1" stopColor="#FFAA27" />
          </linearGradient>
          <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFF6CE" />
            <stop offset=".35" stopColor="#FFDD66" />
            <stop offset="1" stopColor="#EE8F1C" />
          </linearGradient>
          <radialGradient id={`${id}-rivet`} cx=".36" cy=".3" r=".8">
            <stop offset="0" stopColor="#F0B277" />
            <stop offset=".4" stopColor="#9A4F1C" />
            <stop offset="1" stopColor="#4B1E07" />
          </radialGradient>
          <clipPath id={`${id}-lid`}><path d={LID_IN} /></clipPath>
          <clipPath id={`${id}-well`}><path d="M0 -40H342V167.5H0Z" /></clipPath>
        </defs>
        <g className="reef-box__lid">
          <path d={LID} fill={`url(#${id}-edge)`} stroke="#4A1F07" strokeWidth="3" />
          <path d={LID_IN} fill={`url(#${id}-wood)`} stroke="#4A1F07" strokeWidth="2" />
          <g clipPath={`url(#${id}-lid)`}>
            {[34, 62, 90, 118].map((y, k) => (
              <g key={y} fill="none">
                <path d={`M20 ${y}H322`} stroke="#3C1A09" strokeOpacity=".75" strokeWidth="1.4" />
                <path d={`M20 ${y + 1.3}H322`} stroke="#C98B4B" strokeOpacity=".35" strokeWidth=".8" />
                <path d={`M${40 + k * 23} ${y - 9}q40 -5 84 0t96 -2M${70 + k * 11} ${y - 17}q52 4 100 0`} stroke="#3C1A09" strokeOpacity=".28" strokeWidth="1" />
              </g>
            ))}
            <path d={LID_IN} fill={`url(#${id}-dim)`} />
            {[60, 262].map((x) => (
              <g key={x}>
                <rect x={x} y="10" width="20" height="126" fill={`url(#${id}-strap)`} stroke="#4A1F07" strokeWidth="1.4" />
                <Rivet x={x + 10} y={60} id={id} />
                <Rivet x={x + 10} y={96} id={id} />
              </g>
            ))}
          </g>
          <path d="M25 128V80C25 31 96 6.5 171 6.5S317 31 317 80V128" fill="none" stroke="#FFF7CF" strokeOpacity=".75" strokeWidth="1.6" />
          <g className="reef-box__words" textAnchor="middle">
            <text x="171" y="78.5" className="reef-box__score" fill="#3A1705" stroke="#3A1705" strokeWidth="2.5" strokeLinejoin="round" transform="translate(0 1.8)" style={figure ? undefined : { fontSize: 28 }}>{box.score.text}</text>
            <text x="171" y="78.5" className="reef-box__score" fill={`url(#${id}-gold)`} style={figure ? undefined : { fontSize: 28 }}>{box.score.text}</text>
          </g>
        </g>
        <path d="M27 132H315L340 168H2Z" fill="#2B0C04" stroke={`url(#${id}-rim)`} strokeWidth="4" strokeLinejoin="round" />
        <path d="M34 136H308L320 154H22Z" fill="#160501" opacity=".55" />
        <g clipPath={`url(#${id}-well)`}>
          {box.parts.slice(0, SEATS.length).map((part, k) => {
            const x = SEATS[k]!;
            // Every point stands the stack a little taller, up to the 120 the reef itself is worth.
            const top = 139 - 0.23 * Math.max(0, Math.min(120, part.value ?? 0));
            const coins = Math.ceil((172 - top) / COIN);
            return (
              <g key={part.name} className="reef-box__stack" style={{ "--rise": `${(172 - top + 22).toFixed(1)}px` } as CSSProperties}>
                {Array.from({ length: coins }, (_, n) => {
                  const y = top + (coins - n) * COIN;
                  return <path key={n} d={`M${x - 34} ${y - COIN}V${y}A34 22 0 0 0 ${x + 34} ${y}V${y - COIN}Z`} fill={`url(#${id}-side)`} stroke="#8E4A12" strokeWidth=".9" />;
                })}
                <ellipse cx={x} cy={top} rx="34" ry="22" fill={`url(#${id}-side)`} stroke="#8E4A12" strokeWidth="1" />
                <ellipse cx={x} cy={top} rx="30" ry="19" fill={`url(#${id}-face)`} stroke="#7A3A0C" strokeWidth="1.6" />
                <path d={`M${x - 31} ${top - 7}A33 21 0 0 1 ${x + 31} ${top - 7}`} fill="none" stroke="#FFFBE0" strokeOpacity=".9" strokeWidth="1.3" />
                <text x={x} y={top + 8.6} textAnchor="middle" className="reef-box__coin">{part.shown ?? ""}</text>
                {k === 0 ? <path d={`M${x - 25} ${top - 20}l1.8 5.7 5.7 1.8-5.7 1.8-1.8 5.7-1.8-5.7-5.7-1.8 5.7-1.8Z`} fill="#fff" /> : null}
              </g>
            );
          })}
        </g>
        <path d={FRONT} fill={`url(#${id}-rim)`} stroke="#4A1F07" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M3 169.5H339" stroke="#FFE08C" strokeWidth="1.8" />
        <path d={FRONT_IN} fill={`url(#${id}-front)`} stroke="#3A1505" strokeWidth="1.5" />
        {[191, 221, 251].map((y, k) => (
          <g key={y} fill="none">
            <path d={`M${13 + k * 3.8} ${y}H${329 - k * 3.8}`} stroke="#2A0E05" strokeOpacity=".8" strokeWidth="1.3" />
            <path d={`M${13 + k * 3.8} ${y + 1.2}H${329 - k * 3.8}`} stroke="#B9683C" strokeOpacity=".3" strokeWidth=".8" />
            <path d={`M60 ${y + 11}q60 -4 120 0t104 -1M84 ${y + 19}q70 4 150 0`} stroke="#2A0E05" strokeOpacity=".3" strokeWidth="1" />
          </g>
        ))}
        {[1, -1].map((side) => (
          <g key={side} transform={side < 0 ? "translate(342 0) scale(-1 1)" : undefined}>
            <path d="M10 172.5H26.5L38.5 285H24.5Z" fill={`url(#${id}-strap)`} stroke="#4A1F07" strokeWidth="1.4" />
            <Rivet x={20} y={183} id={id} />
            <Rivet x={30} y={274} id={id} />
          </g>
        ))}
        <g className="reef-box__words" textAnchor="middle">
          {box.parts.slice(0, SEATS.length).map((part, k) => {
            const words = (WORDS[part.name] ?? part.name).split(" ");
            return words.map((word, n) => (
              <text key={`${part.name}${n}`} x={SEATS[k]! + [0, 0, -0.5][k]!} y={188 + n * 15} className="reef-box__label">{word}</text>
            ));
          })}
          <Rivet x={122} y={190} r={2.9} id={id} />
          <Rivet x={219.5} y={190} r={2.9} id={id} />
          <path d="M50 212H292" stroke="#A8642C" strokeWidth="1.6" />
          <text x="171" y="232" className="reef-box__line">{box.line}</text>
        </g>
      </svg>
      <p className="sr-only">
        {box.score.text}. {box.parts.map((part) => `${WORDS[part.name] ?? part.name} ${part.value ?? ""}`).join(", ")}. {box.line}
      </p>
      <button type="button" className="reef-box__button" onClick={box.button.onPress}>
        <svg viewBox="0 0 184 45" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id={`${id}-b`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#FFF0AE" />
              <stop offset=".3" stopColor="#FFD265" />
              <stop offset="1" stopColor="#EE9A28" />
            </linearGradient>
          </defs>
          <path d="M12 1H172L183 12V33L172 44H12L1 33V12Z" fill="#A35A17" stroke="#3A1505" strokeWidth="2" strokeLinejoin="round" />
          <path d="M13 2.5H171L181 12.5V31L171 40H13L3 31V12.5Z" fill={`url(#${id}-b)`} />
          <path d="M16 6H168L176.5 14V29.5L168 37H16L7.5 29.5V14Z" fill="none" stroke="#B26A1E" strokeWidth="1.3" />
          <circle cx="20" cy="22" r="4.2" fill={`url(#${id}-rivet)`} stroke="#4A1F07" strokeWidth=".8" />
          <circle cx="164" cy="22" r="4.2" fill={`url(#${id}-rivet)`} stroke="#4A1F07" strokeWidth=".8" />
        </svg>
        <span>{box.button.label}</span>
      </button>
    </div>
  );
}
