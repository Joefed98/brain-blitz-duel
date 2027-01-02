/**
 * Rainbow Bridge's performance box (December 2026; signed: finishes/strategy/inkbridge/performance-box, v3): a gold medal hung
 * on a rainbow strap between two anchors. Studs round its rim, one for each coin (ten, or six from inkRev 20), hold a coin for each one potted; the
 * dial shows what each part of the score came to, the middle the score, and the plaque under it the closing line. The same
 * medal for a win and a loss. Every figure comes from the shared hook.
 */
import { useId } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { strategyArtUrl } from "@/lib/arcade/strategyArt";

import "./inkBridgeBox.css";

/** The levels in a round that stored no count of its own (inkRev 20 has six, every round before it ten). */
const LEVELS = 10;

const at = (deg: number, r: number): string => `${(Math.sin((deg * Math.PI) / 180) * r).toFixed(1)} ${(-Math.cos((deg * Math.PI) / 180) * r).toFixed(1)}`;
const DIAL = `M${at(-99, 128)}A128 128 0 1 1 ${at(99, 128)}L${at(97, 67)}A67 67 0 0 0 ${at(-97, 67)}Z`;
/** Each part's slice of the dial, left to right as stored: where its name runs, where its points sit, and the lines between. */
const THREE = {
  lines: [-36, 18.7],
  slices: [
    { from: -94, to: -38, x: -82, y: -29 },
    { from: -37, to: 19.5, x: -14, y: -82 },
    { from: 19, to: 98, x: 74, y: -41 },
  ],
} as const;
/** inkRev 22's four: coins potted, ink saved, plucks, speed. */
const FOUR = {
  lines: [-38, 11, 54],
  slices: [
    { from: -96, to: -38, x: -82, y: -29 },
    { from: -38, to: 11, x: -21, y: -80 },
    { from: 11, to: 54, x: 47, y: -69 },
    { from: 54, to: 98, x: 86, y: -18 },
  ],
} as const;
const NAME_R = 109.5;
/** The strap's thin rainbow and its violet edge: how far down each runs, and how wide it is. */
const STRAP = [["#FF7A8C", 0, 1.2], ["#FFE27A", 1.2, 1.4], ["#6FE0D8", 2.5, 1.3], ["#A56BEF", 6, 5.8]] as const;
/** The middle's cut figures, 0 to 9, as drawn shapes 100 units tall (outlines of Liberation Serif Bold, SIL Open Font License 1.1). */
const FIGURES = [
  "M68.4 -48.8Q68.4 1.4 36.6 1.4Q21.2 1.4 13.4 -11.4Q5.6 -24.3 5.6 -48.8Q5.6 -72.9 13.4 -85.7Q21.2 -98.4 37.1 -98.4Q52.5 -98.4 60.4 -85.8Q68.4 -73.2 68.4 -48.8ZM47.2 -48.8Q47.2 -71.4 44.7 -81.2Q42.1 -91.1 36.7 -91.1Q31.4 -91.1 29.1 -81.6Q26.8 -72 26.8 -48.8Q26.8 -25.3 29.1 -15.5Q31.4 -5.8 36.7 -5.8Q42.1 -5.8 44.6 -15.8Q47.2 -25.8 47.2 -48.8Z",
  "M49.5 -7.9 66.3 -6.2V0H11.8V-6.2L28.6 -7.9V-81L11.9 -75.5V-81.6L39.2 -97.7H49.5Z",
  "M67.6 0H6.2V-13.7Q12.4 -20.3 17.7 -25.6Q29.3 -37 34.6 -43.5Q40 -50.1 42.4 -57.1Q44.9 -64.1 44.9 -73Q44.9 -80.9 41.1 -85.8Q37.3 -90.6 30.9 -90.6Q26.4 -90.6 23.8 -89.7Q21.1 -88.7 18.9 -86.8L15.8 -72.8H9.5V-94.9Q15.2 -96.2 20.8 -97.1Q26.3 -98 32.8 -98Q48.8 -98 57.3 -91.4Q65.8 -84.8 65.8 -72.7Q65.8 -65.1 63.2 -58.9Q60.7 -52.7 55.2 -46.9Q49.8 -41 33.5 -27.8Q27.3 -22.8 20.1 -16.3H67.6Z",
  "M68.9 -26.4Q68.9 -13.2 59.5 -5.9Q50 1.4 33.2 1.4Q19.7 1.4 6.4 -1.4L5.6 -24.9H12.2L16 -9.4Q22.3 -5.9 29.1 -5.9Q37.9 -5.9 42.8 -11.5Q47.7 -17.1 47.7 -27.1Q47.7 -35.8 43.8 -40.5Q39.8 -45.2 31 -45.7L22.6 -46.2V-55L30.7 -55.6Q37.1 -56 40.2 -60.3Q43.3 -64.6 43.3 -73.3Q43.3 -81.4 39.6 -86Q36 -90.6 29.3 -90.6Q25.4 -90.6 22.9 -89.4Q20.4 -88.2 18.1 -86.8L15 -72.8H8.7V-94.9Q16.1 -96.7 21.5 -97.4Q26.8 -98 32 -98Q64.6 -98 64.6 -74.1Q64.6 -64.3 59.4 -58.2Q54.2 -52.2 44.5 -50.7Q68.9 -47.8 68.9 -26.4Z",
  "M61.6 -19.1V0H42.1V-19.1H2V-30.9L45.7 -97.4H61.6V-34H71.2V-19.1ZM42.1 -62.6Q42.1 -70.7 42.8 -78L14 -34H42.1Z",
  "M34.7 -57.3Q51.9 -57.3 60.2 -50.2Q68.6 -43.1 68.6 -28.8Q68.6 -14.2 59.5 -6.4Q50.4 1.4 33.5 1.4Q20.1 1.4 6.8 -1.4L5.9 -24.9H12.6L16.3 -9.4Q19.1 -7.8 23.3 -6.8Q27.4 -5.9 30.7 -5.9Q47.3 -5.9 47.3 -28.1Q47.3 -39.7 43.1 -44.8Q38.9 -50 29.6 -50Q24.5 -50 20.2 -48.1L18 -47.2H10.8V-96.9H61.3V-80.8H18.8V-55.3Q27.6 -57.3 34.7 -57.3Z",
  "M69.7 -30.1Q69.7 -14.8 61.8 -6.7Q53.9 1.4 39.4 1.4Q22.8 1.4 13.9 -11.2Q5.1 -23.8 5.1 -47.8Q5.1 -63.4 9.7 -74.8Q14.4 -86.1 22.8 -92.1Q31.1 -98 42.1 -98Q53.3 -98 63.8 -94.9V-72.8H57.5L54.4 -86.8Q49.4 -90.6 43.5 -90.6Q36.3 -90.6 31.8 -81.4Q27.2 -72.1 26.4 -55.5Q34.3 -58.9 42.1 -58.9Q55.3 -58.9 62.5 -51.4Q69.7 -44 69.7 -30.1ZM39.1 -5.9Q44.4 -5.9 46.4 -11.6Q48.4 -17.3 48.4 -28.7Q48.4 -38.9 45.6 -44.4Q42.8 -49.9 37.2 -49.9Q31.9 -49.9 26.3 -48.2V-47.8Q26.3 -5.9 39.1 -5.9Z",
  "M14.7 -69.2H8.5V-96.9H70.4V-91.2L32.7 0H15.5L56.3 -80.8H18.1Z",
  "M66.8 -73Q66.8 -65.1 62.9 -59.5Q59 -53.9 52 -51.4Q60.3 -48.3 64.7 -41.8Q69.1 -35.3 69.1 -26.2Q69.1 -12.4 61.2 -5.5Q53.3 1.4 36.6 1.4Q4.9 1.4 4.9 -26.2Q4.9 -35.4 9.4 -41.9Q13.9 -48.4 21.8 -51.4Q14.8 -54 11 -59.6Q7.2 -65.2 7.2 -73.3Q7.2 -85.1 15 -91.8Q22.8 -98.4 37.1 -98.4Q51.2 -98.4 59 -91.7Q66.8 -84.9 66.8 -73ZM48.6 -26.2Q48.6 -37.3 45.7 -42.3Q42.8 -47.4 36.6 -47.4Q30.6 -47.4 28 -42.5Q25.4 -37.6 25.4 -26.2Q25.4 -15 28.1 -10.4Q30.7 -5.9 36.6 -5.9Q42.8 -5.9 45.7 -10.6Q48.6 -15.4 48.6 -26.2ZM46.3 -73Q46.3 -82.5 43.9 -86.8Q41.5 -91.1 36.7 -91.1Q32.1 -91.1 29.9 -86.8Q27.7 -82.6 27.7 -73Q27.7 -63.2 29.8 -59.2Q32 -55.1 36.7 -55.1Q41.7 -55.1 44 -59.3Q46.3 -63.4 46.3 -73Z",
  "M4 -67.3Q4 -82.1 12.5 -90Q21 -98 36 -98Q53 -98 60.8 -86.1Q68.6 -74.1 68.6 -48.7Q68.6 -32.4 64.1 -21.2Q59.5 -10 50.9 -4.3Q42.3 1.4 30.2 1.4Q18.2 1.4 7.7 -1.7V-23.7H14L17.1 -9.7Q19.7 -7.9 23.2 -6.9Q26.7 -5.9 29.9 -5.9Q37.7 -5.9 42.1 -14.7Q46.5 -23.6 47.2 -40.3Q39.7 -37.6 32.2 -37.6Q19.1 -37.6 11.6 -45.4Q4 -53.3 4 -67.3ZM25.3 -67.1Q25.3 -46.4 36.6 -46.4Q42.1 -46.4 47.4 -47.7V-48.7Q47.4 -69.6 44.9 -80.1Q42.4 -90.7 36.1 -90.7Q25.3 -90.7 25.3 -67.1Z",
] as const;
const FIGURE_K = 0.527, FIGURE_STEP = 38.9;

export function InkBridgeBox() {
  const box = usePerformanceBox();
  const id = `bow${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  // How many coins there are, and how many of them the first part (all potted at its maximum) says went in.
  const stored = box.stored["total"], levels = typeof stored === "number" && stored > 0 && stored <= LEVELS ? stored : LEVELS;
  const potted = box.parts[0], coins = Math.max(0, Math.min(levels, Math.round(((potted?.value ?? 0) * levels) / (potted?.max || 120))));
  const { lines, slices } = box.parts.length > 3 ? FOUR : THREE;
  const figure = /^\d{1,3}$/.test(box.score.text);
  const cut = figure ? [...box.score.text].map((d, k, all) => (
    <path key={k} transform={`translate(${((k - all.length / 2) * FIGURE_STEP).toFixed(2)} 0) scale(${FIGURE_K})`} d={FIGURES[Number(d)]} vectorEffect="non-scaling-stroke" />
  )) : null;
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
          {slices.map((s, k) => (
            <path key={s.from} id={`${id}-n${k}`} d={`M${at(s.from, NAME_R)}A${NAME_R} ${NAME_R} 0 0 1 ${at(s.to, NAME_R)}`} />
          ))}
        </defs>
        {[-1, 1].map((side) => (
          <g key={side} transform={side > 0 ? "scale(-1 1)" : undefined}>
            <g className="bow-box__strap">
              <path d="M-106 -166Q-88 -156 -38 -157" fill="none" stroke="#1D1A55" strokeOpacity=".66" strokeWidth="34" strokeLinecap="round" />
              <path d="M-106 -166Q-88 -156 -38 -157" fill="none" stroke="#7C6488" strokeOpacity=".72" strokeWidth="29.6" strokeLinecap="round" />
              {STRAP.map(([hue, down, wide]) => (
                <path key={hue} d={`M-106 ${-168 + down}Q-80 ${-163 + down} -38 ${-158 + down}`} fill="none" stroke={hue} strokeWidth={wide} />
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
          <circle r="166" fill="#A65F18" />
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
            {lines.map((deg) => <path key={deg} d={`M${at(deg, 128)}L${at(deg, 67)}`} />)}
          </g>
          <circle r="67" fill="#FFE98E" />
          <circle r="66" fill="none" stroke="#BC6D14" strokeWidth="1.4" />
          <circle r="63.4" fill={`url(#${id}-face)`} stroke="#C67A1A" strokeWidth="1.6" />
          {/* The face runs on under the plaque: the middle disc stands behind it. */}
          <path d={`M-117 36.5H117L109 69A129 129 0 0 1 -109 69Z`} fill={`url(#${id}-face)`} />
          {Array.from({ length: levels }, (_, k) => {
            // The first coin sits right of the top; the last closes the ring at the top.
            const deg = ((k + 1) * 360) / levels, [x, y] = at(deg, 145).split(" ").map(Number) as [number, number];
            return (
              <g key={k} transform={`translate(${x} ${y})`}>
                <circle r="15.4" fill="#FFE59A" />
                <circle r="14.2" fill="#94591A" />
                {k < coins ? <image href={strategyArtUrl("bow-coin")} x="-12.8" y="-12.8" width="25.6" height="25.6" /> : <circle r="12" cy="1" fill="#7E400F" />}
              </g>
            );
          })}
          <g textAnchor="middle">
            {box.parts.slice(0, slices.length).map((part, k) => (
              <g key={part.name}>
                <text className="bow-box__name"><textPath href={`#${id}-n${k}`} startOffset="50%">{part.name}</textPath></text>
                <text x={slices[k]!.x} y={slices[k]!.y + 1.6} className="bow-box__part" fill="#12092A">{part.shown ?? ""}</text>
                <text x={slices[k]!.x} y={slices[k]!.y} className="bow-box__part" fill="#FFE27A">{part.shown ?? ""}</text>
              </g>
            ))}
            {figure ? (
              <g strokeLinejoin="round">
                <g transform="translate(-.2 22.8)" fill="#FFF7CC" stroke="#FFF7CC" strokeWidth="2.4">{cut}</g>
                <g transform="translate(-2 21)" fill="#7A3208" stroke="#7A3208" strokeWidth="2">{cut}</g>
                <g transform="translate(0 18.6)" fill={`url(#${id}-num)`}>{cut}</g>
              </g>
            ) : (
              <text y="1" className="bow-box__part" fill="#7A3208">{box.score.text}</text>
            )}
            <path d="M-117.5 36.5H117.5L104.5 62.5H-104.5Z" fill="#5A2560" stroke="#3D1746" strokeWidth=".8" />
            <text y="54.6" className="bow-box__line" textLength={box.line.length > 33 ? 204 : undefined} lengthAdjust="spacingAndGlyphs">{box.line}</text>
          </g>
          <g fill="#FFFBE6">
            <path d="M-109 -121.6l1.7 5.7 5.7 1.7-5.7 1.7-1.7 5.7-1.7-5.7-5.7-1.7 5.7-1.7Z" />
            <path d="M129 -63.6l1.6 5.2 5.2 1.6-5.2 1.6-1.6 5.2-1.6-5.2-5.2-1.6 5.2-1.6Z" />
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
