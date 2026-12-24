/**
 * Rainbow Bridge's performance box (December 2026; signed: finishes/strategy/inkbridge/performance-box, v3): a gold medal hung
 * on a rainbow strap between two anchors. Ten studs round its rim, one for each level, hold a coin for each one potted; the
 * dial shows what each part of the score came to, the middle the score, and the plaque under it the closing line. The same
 * medal for a win and a loss. Every figure comes from the shared hook.
 */
import { useId } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { strategyArtUrl } from "@/lib/arcade/strategyArt";

import "./inkBridgeBox.css";

/** The stored parts, in the dial's order, left to right. */
export const INKBRIDGE_BOX_PARTS = ["Coins potted", "Ink efficiency", "Completion speed"] as const;
/** What one level's coin is worth, and how many there are: the studs that are filled. */
const COIN = 12, LEVELS = 10;

const at = (deg: number, r: number): string => `${(Math.sin((deg * Math.PI) / 180) * r).toFixed(1)} ${(-Math.cos((deg * Math.PI) / 180) * r).toFixed(1)}`;
const DIAL = `M${at(-99, 128)}A128 128 0 1 1 ${at(99, 128)}L${at(97, 67)}A67 67 0 0 0 ${at(-97, 67)}Z`;
/** Each part's slice of the dial: where its name runs, and where its points sit. */
const SLICES = [
  { from: -94, to: -38, x: -82, y: -29 },
  { from: -37, to: 19.5, x: -14, y: -82 },
  { from: 19, to: 98, x: 74, y: -41 },
] as const;
const NAME_R = 109.5;
/** The strap's seven colours, laid side by side. */
const STRAP = ["#FF5E68", "#FFA04A", "#FFE46A", "#74E08A", "#6CC8FF", "#8790FF", "#A56BEF"] as const;

export function InkBridgeBox() {
  const box = usePerformanceBox();
  const id = `bow${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const coins = Math.max(0, Math.min(LEVELS, Math.round((box.parts[0]?.value ?? 0) / COIN)));
  const figure = /^\d{1,3}$/.test(box.score.text);
  return (
    <div className="bow-box" data-still={box.still || undefined}>
      <svg viewBox="-166 -190 332 356" className="bow-box__art" aria-hidden="true">
        <defs>
          <linearGradient id={`${id}-rim`} x1=".15" y1=".05" x2=".85" y2=".95">
            <stop offset="0" stopColor="#FFE88F" />
            <stop offset=".35" stopColor="#FFC235" />
            <stop offset=".7" stopColor="#DB820F" />
            <stop offset="1" stopColor="#B9560A" />
          </linearGradient>
          <linearGradient id={`${id}-mill`} x1=".1" y1=".3" x2=".9" y2=".8">
            <stop offset="0" stopColor="#E9A23A" />
            <stop offset=".45" stopColor="#8A4810" />
            <stop offset=".75" stopColor="#D58A2C" />
            <stop offset="1" stopColor="#7A3808" />
          </linearGradient>
          <linearGradient id={`${id}-face`} x1=".1" y1="0" x2=".8" y2="1">
            <stop offset="0" stopColor="#FFF3A8" />
            <stop offset=".5" stopColor="#FFD958" />
            <stop offset="1" stopColor="#F2A31F" />
          </linearGradient>
          <linearGradient id={`${id}-dial`} gradientUnits="userSpaceOnUse" x1="0" y1="-128" x2="0" y2="20">
            <stop offset="0" stopColor="#55245F" />
            <stop offset=".5" stopColor="#32164F" />
            <stop offset="1" stopColor="#1E0F3A" />
          </linearGradient>
          <linearGradient id={`${id}-num`} x1="0" y1="0" x2="0" y2="1">
            <stop offset=".12" stopColor="#FFF2B4" />
            <stop offset=".5" stopColor="#FFC533" />
            <stop offset=".82" stopColor="#E08C12" />
          </linearGradient>
          <linearGradient id={`${id}-peg`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFE07A" />
            <stop offset=".55" stopColor="#E08F1E" />
            <stop offset=".78" stopColor="#8E4209" />
            <stop offset="1" stopColor="#F5BE52" />
          </linearGradient>
          <radialGradient id={`${id}-shade`}>
            <stop offset=".86" stopColor="#0A1440" stopOpacity=".5" />
            <stop offset="1" stopColor="#0A1440" stopOpacity="0" />
          </radialGradient>
          {SLICES.map((s, k) => (
            <path key={s.from} id={`${id}-n${k}`} d={`M${at(s.from, NAME_R)}A${NAME_R} ${NAME_R} 0 0 1 ${at(s.to, NAME_R)}`} />
          ))}
        </defs>
        {[-1, 1].map((side) => (
          <g key={side} transform={side > 0 ? "scale(-1 1)" : undefined}>
            <g className="bow-box__strap">
              <path d="M-106 -168Q-88 -150 -38 -154" fill="none" stroke="#1D1A55" strokeOpacity=".62" strokeWidth="31" strokeLinecap="round" />
              {STRAP.map((hue, k) => (
                <path key={hue} d={`M-106 ${-172 + k * 3.4}Q-88 ${-158 + k * 3.4} -38 ${-162 + k * 3.4}`} fill="none" stroke={hue} strokeWidth="3.7" />
              ))}
            </g>
            <circle cx="-106" cy="-168" r="18.4" fill="#3B1A05" />
            <circle cx="-106" cy="-168" r="17.4" fill={`url(#${id}-peg)`} />
            <circle cx="-106" cy="-168" r="11" fill="#2A2470" />
            <circle cx="-106" cy="-168" r="5.2" fill="#FFF6D8" />
            <circle cx="-120" cy="-167.5" r="2.3" fill="#5A2706" />
            <circle cx="-92" cy="-167.5" r="2.3" fill="#5A2706" />
          </g>
        ))}
        <g className="bow-box__medal">
          <circle cx="4" cy="9" r="176" fill={`url(#${id}-shade)`} />
          {[-49, 49].map((x) => (
            <g key={x} fill="none">
              <path d={`M${x - 14.5} -148V-162A14.5 17 0 0 1 ${x + 14.5} -162V-148`} stroke="#5E2C08" strokeWidth="11.5" />
              <path d={`M${x - 14.5} -148V-162A14.5 17 0 0 1 ${x + 14.5} -162V-148`} stroke="#F6B844" strokeWidth="9" />
              <path d={`M${x - 16.5} -148V-162A16.5 19 0 0 1 ${x + 16.5} -162V-148`} stroke="#FFEBA0" strokeWidth="2.4" />
            </g>
          ))}
          <circle r="166" fill="#5E2A07" />
          <circle r="164.6" fill="#FFE9A0" />
          <circle r="162.6" fill={`url(#${id}-mill)`} />
          <circle r="157.6" fill="none" stroke="#FFE9A0" strokeOpacity=".72" strokeWidth="7.4" strokeDasharray="1.6 5.02" />
          <circle r="153" fill="#7A3A0A" />
          <circle r="151.6" fill={`url(#${id}-rim)`} />
          <circle r="150.2" fill="none" stroke="#FFF1B4" strokeOpacity=".7" strokeWidth="1.6" />
          <circle r="135.5" fill="none" stroke="#8A4408" strokeWidth="1.7" />
          <circle r="131" fill="#FFF0AC" />
          <circle r="129.2" fill={`url(#${id}-face)`} stroke="#A85E10" strokeWidth="1" />
          <path d={DIAL} fill={`url(#${id}-dial)`} stroke="#F2B23C" strokeWidth="1.6" />
          <g stroke="#F2AE3A" strokeWidth="1.9">
            {[-36, 18.7].map((deg) => <path key={deg} d={`M${at(deg, 128)}L${at(deg, 67)}`} />)}
          </g>
          <circle r="67" fill="#FFE98E" />
          <circle r="66" fill="none" stroke="#BC6D14" strokeWidth="1.4" />
          <circle r="63.4" fill={`url(#${id}-face)`} stroke="#C67A1A" strokeWidth="1.6" />
          {/* The face runs on under the plaque: the middle disc stands behind it. */}
          <path d={`M-117 36.5H117L109 69A129 129 0 0 1 -109 69Z`} fill={`url(#${id}-face)`} />
          {Array.from({ length: LEVELS }, (_, k) => {
            // The first coin sits right of the top; the tenth closes the ring at the top.
            const deg = ((k + 1) * 360) / LEVELS, [x, y] = at(deg, 145).split(" ").map(Number) as [number, number];
            return (
              <g key={k} transform={`translate(${x} ${y})`}>
                <circle r="15.4" fill="#FFE59A" />
                <circle r="14.4" fill="#6B3409" />
                {k < coins ? <image href={strategyArtUrl("bow-coin")} x="-12.8" y="-12.8" width="25.6" height="25.6" /> : <circle r="12" cy="1" fill="#7E400F" />}
              </g>
            );
          })}
          <g textAnchor="middle">
            {box.parts.slice(0, SLICES.length).map((part, k) => (
              <g key={part.name}>
                <text className="bow-box__name"><textPath href={`#${id}-n${k}`} startOffset="50%">{part.name}</textPath></text>
                <text x={SLICES[k]!.x} y={SLICES[k]!.y + 1.6} className="bow-box__part" fill="#12092A">{part.shown ?? ""}</text>
                <text x={SLICES[k]!.x} y={SLICES[k]!.y} className="bow-box__part" fill="#FFE27A">{part.shown ?? ""}</text>
              </g>
            ))}
            {figure ? (
              <g transform="scale(.76 1)" className="bow-box__score">
                <text y="21.6" fill="#FFF3B0" stroke="#FFF3B0" strokeWidth="2.6" strokeLinejoin="round">{box.score.text}</text>
                <text y="19" fill="#7A3208" stroke="#7A3208" strokeWidth="3.4" strokeLinejoin="round">{box.score.text}</text>
                <text y="17" fill={`url(#${id}-num)`}>{box.score.text}</text>
              </g>
            ) : (
              <text y="1" className="bow-box__part" fill="#7A3208">{box.score.text}</text>
            )}
            <path d="M-117.5 36.5H117.5L104.5 62.5H-104.5Z" fill="#5A2560" stroke="#3D1746" strokeWidth=".8" />
            <text y="54.6" className="bow-box__line" textLength={box.line.length > 33 ? 204 : undefined} lengthAdjust="spacingAndGlyphs">{box.line}</text>
          </g>
          <g fill="#fff">
            <path d="M-109 -124l2.2 7.4 7.4 2.2-7.4 2.2-2.2 7.4-2.2-7.4-7.4-2.2 7.4-2.2Z" />
            <path d="M129 -66l2 6.8 6.8 2-6.8 2-2 6.8-2-6.8-6.8-2 6.8-2Z" />
          </g>
        </g>
      </svg>
      <p className="sr-only">
        {box.score.text}. {box.parts.map((part) => `${part.name} ${part.value ?? ""}`).join(", ")}. {box.line}
      </p>
      <button type="button" className="bow-box__button" onClick={box.button.onPress}>
        <svg viewBox="0 0 164 45" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id={`${id}-b`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#4C3FAE" />
              <stop offset=".5" stopColor="#2B1F70" />
              <stop offset="1" stopColor="#1E1248" />
            </linearGradient>
          </defs>
          <path d="M1 1H163Q152 32 128 44H36Q12 32 1 1Z" fill="#FFE58E" stroke="#8A4408" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M4 3H160Q149 31 127 42H37Q15 31 4 3Z" fill={`url(#${id}-b)`} />
        </svg>
        <span>{box.button.label}</span>
      </button>
    </div>
  );
}
