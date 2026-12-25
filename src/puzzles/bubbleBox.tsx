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
const COIN = 6.4;

function Rivet({ x, y, r = 4.9, id }: { x: number; y: number; r?: number; id: string }) {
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
            <stop offset="0" stopColor="#FFF6C4" />
            <stop offset=".3" stopColor="#FFD679" />
            <stop offset=".62" stopColor="#E7A646" />
            <stop offset="1" stopColor="#8C4710" />
          </linearGradient>
          <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#F0B04A" />
            <stop offset=".7" stopColor="#A85A18" />
            <stop offset="1" stopColor="#FFD777" />
          </linearGradient>
          <linearGradient id={`${id}-strap`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#6E340A" />
            <stop offset=".13" stopColor="#C27622" />
            <stop offset=".24" stopColor="#8F4B12" />
            <stop offset=".34" stopColor="#FFE08C" />
            <stop offset=".5" stopColor="#FFF4BE" />
            <stop offset=".72" stopColor="#F0AC46" />
            <stop offset=".84" stopColor="#A85E18" />
            <stop offset="1" stopColor="#6A3009" />
          </linearGradient>
          <linearGradient id={`${id}-wood`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7C4B22" />
            <stop offset=".5" stopColor="#855126" />
            <stop offset="1" stopColor="#5E3015" />
          </linearGradient>
          <radialGradient id={`${id}-dim`} cx=".5" cy=".4" r=".72">
            <stop offset=".45" stopColor="#2A0E05" stopOpacity="0" />
            <stop offset="1" stopColor="#2A0E05" stopOpacity=".82" />
          </radialGradient>
          <linearGradient id={`${id}-front`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#431D0F" />
            <stop offset=".24" stopColor="#66311A" />
            <stop offset=".6" stopColor="#69341C" />
            <stop offset="1" stopColor="#3A170A" />
          </linearGradient>
          <linearGradient id={`${id}-side`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#94540F" />
            <stop offset=".12" stopColor="#E2A02E" />
            <stop offset=".34" stopColor="#FFDE72" />
            <stop offset=".5" stopColor="#FFF8BE" />
            <stop offset=".66" stopColor="#FFD25C" />
            <stop offset=".88" stopColor="#D08A22" />
            <stop offset="1" stopColor="#7E430A" />
          </linearGradient>
          <linearGradient id={`${id}-face`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFE98A" />
            <stop offset=".5" stopColor="#FFCB4C" />
            <stop offset="1" stopColor="#FFAE2C" />
          </linearGradient>
          <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFF3B4" />
            <stop offset=".34" stopColor="#FFDC68" />
            <stop offset=".66" stopColor="#F9B63C" />
            <stop offset="1" stopColor="#E98418" />
          </linearGradient>
          <radialGradient id={`${id}-rivet`} cx=".36" cy=".3" r=".8">
            <stop offset="0" stopColor="#FFD79A" />
            <stop offset=".22" stopColor="#B8692B" />
            <stop offset=".55" stopColor="#6B300E" />
            <stop offset="1" stopColor="#321203" />
          </radialGradient>
          {/* The grain: fine level lines, the same tile over the lid and the front. */}
          <pattern id={`${id}-grain`} width="126" height="29.6" patternUnits="userSpaceOnUse" patternTransform="translate(0 163.6)">
            <g fill="none" strokeLinecap="round">
              <path d="M4 5q30 -2 62 0t56 1M20 9.5q26 2 50 0t40 -1M0 14q36 2 70 0t56 0M30 18.5q22 -2 44 0t44 0M6 23q34 2 58 0t50 1" stroke="#250B03" strokeOpacity=".34" strokeWidth="1" />
              <path d="M12 7.2q24 1.6 46 0t48 .6M44 12q20 -1.4 38 0t36 0M8 16.4q28 1.4 52 0M58 20.8q22 1.4 42 0M14 25.6q32 -1.4 60 0t40 0" stroke="#D99A5E" strokeOpacity=".2" strokeWidth=".8" />
            </g>
          </pattern>
          <radialGradient id={`${id}-spark`}>
            <stop offset="0" stopColor="#FFF6C8" stopOpacity=".9" />
            <stop offset="1" stopColor="#FFC94E" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${id}-glint`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#FFE29A" stopOpacity="0" />
            <stop offset=".5" stopColor="#FFE9AE" />
            <stop offset="1" stopColor="#FFE29A" stopOpacity="0" />
          </linearGradient>
          <clipPath id={`${id}-lid`}><path d={LID_IN} /></clipPath>
          <clipPath id={`${id}-well`}><path d="M0 -40H342V167.5H0Z" /></clipPath>
        </defs>
        <g className="reef-box__lid">
          <path d={LID} fill={`url(#${id}-edge)`} stroke="#4A1F07" strokeWidth="3" />
          <path d={LID_IN} fill={`url(#${id}-wood)`} stroke="#4A1F07" strokeWidth="2" />
          <g clipPath={`url(#${id}-lid)`}>
            <rect x="28" y="8" width="286" height="128" fill={`url(#${id}-grain)`} />
            {[28.5, 52, 75.5, 99, 122.5].map((y) => (
              <g key={y} fill="none">
                <path d={`M20 ${y}H322`} stroke="#34140A" strokeOpacity=".7" strokeWidth="1.2" />
                <path d={`M20 ${y + 1.2}H322`} stroke="#D09A5C" strokeOpacity=".3" strokeWidth=".8" />
              </g>
            ))}
            <path d={LID_IN} fill={`url(#${id}-dim)`} />
            {[60, 262].map((x) => (
              <g key={x}>
                <rect x={x - 1} y="10" width="22" height="126" fill={`url(#${id}-strap)`} stroke="#4A1F07" strokeWidth="1.4" />
                <Rivet x={x + 10} y={60} id={id} />
                <Rivet x={x + 10} y={96} id={id} />
              </g>
            ))}
          </g>
          <path d="M25 128V80C25 31 96 6.5 171 6.5S317 31 317 80V128" fill="none" stroke="#FFF7CF" strokeOpacity=".75" strokeWidth="1.6" />
          <g className="reef-box__words" textAnchor="middle">
            <text x="171" y="77.2" className="reef-box__score" fill="#3A1705" stroke="#3A1705" strokeWidth="1.2" strokeLinejoin="round" transform="translate(0 1.6)" style={figure ? undefined : { fontSize: 28 }}>{box.score.text}</text>
            <text x="171" y="77.2" className="reef-box__score" fill={`url(#${id}-gold)`} style={figure ? undefined : { fontSize: 28 }}>{box.score.text}</text>
          </g>
        </g>
        <path d="M27 132H315L340 168H2Z" fill="#2B0C04" stroke={`url(#${id}-rim)`} strokeWidth="4" strokeLinejoin="round" />
        <path d="M34 136H308L320 154H22Z" fill="#160501" opacity=".4" />
        <g clipPath={`url(#${id}-well)`}>
          {box.parts.slice(0, SEATS.length).map((part, k) => {
            const x = SEATS[k]!;
            // Every point stands the stack a little taller, up to the 120 the reef itself is worth.
            const top = 139 - 0.23 * Math.max(0, Math.min(120, part.value ?? 0));
            const coins = Math.ceil((172 - top) / COIN);
            return (
              <g key={part.name} className="reef-box__stack" style={{ "--rise": `${(172 - top + 22).toFixed(1)}px` } as CSSProperties}>
                <path d={`M${x - 32} ${top}V176H${x + 32}V${top}Z`} fill="#7E430A" />
                {Array.from({ length: coins }, (_, n) => {
                  const y = top + (coins - n) * COIN;
                  return <path key={n} d={`M${x - 31.8} ${y}A32 20 0 0 0 ${x + 31.8} ${y}`} fill="none" stroke={`url(#${id}-side)`} strokeWidth="5.4" strokeLinecap="round" />;
                })}
                <ellipse cx={x} cy={top + 1} rx="34" ry="22" fill="#7E430A" />
                <ellipse cx={x} cy={top} rx="34" ry="22" fill={`url(#${id}-side)`} />
                <ellipse cx={x} cy={top} rx="30.4" ry="19" fill={`url(#${id}-face)`} stroke="#6E3208" strokeWidth="1.5" />
                <path d={`M${x - 32} ${top - 6}A33 21 0 0 1 ${x + 32} ${top - 6}`} fill="none" stroke="#FFF9D2" strokeOpacity=".85" strokeWidth="1.2" />
                <path d={`M${x - 26} ${top + 7.6}A28.6 17.4 0 0 0 ${x + 26} ${top + 7.6}`} fill="none" stroke="#FFF0B0" strokeOpacity=".8" strokeWidth="1" />
                <text x={x} y={top + 8.6} textAnchor="middle" className="reef-box__coin">{part.shown ?? ""}</text>
                {k === 0 ? (
                  <>
                    <circle cx={x - 23} cy={top - 13} r="13" fill={`url(#${id}-spark)`} />
                    <path d={`M${x - 23} ${top - 19.4}q.9 5.5 6.4 6.4q-5.5 .9 -6.4 6.4q-.9 -5.5 -6.4 -6.4q5.5 -.9 6.4 -6.4Z`} fill="#fff" />
                  </>
                ) : null}
              </g>
            );
          })}
        </g>
        <path d={FRONT} fill={`url(#${id}-rim)`} stroke="#4A1F07" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M3 169.5H339" stroke="#FFE08C" strokeWidth="1.8" />
        <path d={FRONT_IN} fill={`url(#${id}-front)`} stroke="#3A1505" strokeWidth="1.5" />
        <path d={FRONT_IN} fill={`url(#${id}-grain)`} />
        {[193.2, 222.8, 252.4].map((y, k) => (
          <g key={y} fill="none">
            <path d={`M${13 + k * 3.8} ${y}H${329 - k * 3.8}`} stroke="#200803" strokeOpacity=".85" strokeWidth="1.3" />
            <path d={`M${13 + k * 3.8} ${y + 1.2}H${329 - k * 3.8}`} stroke="#C47A4C" strokeOpacity=".32" strokeWidth=".8" />
          </g>
        ))}
        <path d="M108 249.4H234" stroke={`url(#${id}-glint)`} strokeWidth="1.3" />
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
            <stop offset="0" stopColor="#FFF3B8" />
            <stop offset=".16" stopColor="#FFDB7A" />
            <stop offset=".6" stopColor="#FBB845" />
            <stop offset="1" stopColor="#F0982A" />
          </linearGradient>
          </defs>
          <path d="M12 1H172L183 12V33L172 44H12L1 33V12Z" fill="#A35A17" stroke="#3A1505" strokeWidth="2" strokeLinejoin="round" />
          <path d="M13 2.5H171L181 12.5V31L171 40H13L3 31V12.5Z" fill={`url(#${id}-b)`} />
          <path d="M16 6H168L176.5 14V29.5L168 37H16L7.5 29.5V14Z" fill="none" stroke="#B26A1E" strokeWidth="1.3" />
          <circle cx="20" cy="22" r="3.5" fill={`url(#${id}-rivet)`} stroke="#4A1F07" strokeWidth=".8" />
          <circle cx="164" cy="22" r="3.5" fill={`url(#${id}-rivet)`} stroke="#4A1F07" strokeWidth=".8" />
        </svg>
        <span>{box.button.label}</span>
      </button>
    </div>
  );
}
