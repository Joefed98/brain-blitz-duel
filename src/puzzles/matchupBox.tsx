/**
 * Gemstone's performance box (December 2026; signed: finishes/strategy/matchup/performance-box): a crystal split open to
 * its violet heart, the score cut from the same crystal, and the four parts set in it as bronze-rimmed gems. The same
 * object for a win and a loss (a loss leaves one of the two small gems dark). Every figure comes from the shared hook.
 */
import { useId, type CSSProperties } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

import { FacetDigits } from "./facetDigits";
import "./matchupBox.css";

/** The crystal's faces, in the signed picture's own units (350 × 390): points, then the face's two lights. */
const FACES: readonly (readonly [shape: string, from: string, to: string, middle?: string])[] = [
  ["168,11 246,26 200,47", "#3FF5F2", "#6FF9F0"],
  ["168,11 200,47 169,39", "#8FF3FA", "#5FE6F6"],
  ["200,47 241,30 231,59", "#6FC6FF", "#4FA0F5"],
  ["246,26 231,59 235,50 251,81", "#D9BEFF", "#A56BFF"],
  ["246,26 289,91 251,81", "#9A55FF", "#A86EFF"],
  ["251,81 289,91 265.5,110", "#B884FF", "#F0D8FF"],
  ["289,91 272,106 281,141 288,140", "#7FE6F6", "#D7A8FA"],
  ["289,91 327,215 297.5,211 281,141", "#FFA9EE", "#FFE2FB"],
  ["327,215 297.5,211 304,212.5 292.5,240", "#8C62FF", "#6E4BF2"],
  ["327,215 292.5,240 307,285", "#37D8FA", "#6A35F3"],
  ["292.5,240 307,285 280,267.5", "#7B4DF6", "#9A62FF"],
  ["307,285 286,272.5 255,285", "#8466FF", "#7C6BFF"],
  ["307,285 255,285 249,304 235,337.5", "#6D86FF", "#7C5BF7"],
  ["255,285 225,300 249,304", "#6574F2", "#5A4FE0"],
  ["115,344 170,354 170,385", "#1FC4BE", "#62F0EC"],
  ["153,349 170,354 170,385", "#4E9DE6", "#69C2EE"],
  ["170,354 185,349 170,385", "#FFC0F2", "#D79AE8"],
  ["185,349 229,342 170,385", "#A9A4BE", "#FFFFFF"],
  ["29,280 56,264 84,285", "#7F6BFF", "#9A66FF"],
  ["29,280 84,285 91,304 104,336", "#B061FF", "#7488FF"],
  ["84,285 104,301 91,304", "#8D51F4", "#A05CFF"],
  ["13,170 42.5,172.5 45,220", "#6FF3F3", "#A9C6FA"],
  ["13,170 45,220 29,280", "#E7A9FF", "#FFADF0"],
  ["29,280 45,220 49,269", "#FFE0FB", "#E58BEE"],
  ["13,170 56,135 36,172", "#45D6FF", "#6A42F4"],
  ["13,170 58,71 56,135", "#A67CFF", "#DDA6F2", "#6B46F2"],
  ["58,71 76,91 56,135", "#3FE6FF", "#4B6EF6"],
  ["58,71 118,86 126,106 76,91", "#7E73FF", "#8D97FF"],
  ["132,61 168,11 169,46.5 145,75", "#FFFFFF", "#E9DEFF"],
  ["132,61 145,75 126,106 118,86", "#D9D6FF", "#8F8BF8"],
];
const SHELL = "168,11 246,26 289,91 327,215 307,285 170,385 29,280 13,170 58,71 118,86 132,61";
const HEART = "169,39 231,59 251,81 265.5,110 281,141 297.5,211 304,212.5 292.5,240 280,267.5 286,272.5 225,300 104,301 84,285 56,264 49,269 45,220 42.5,172.5 36,172 56,135 76,91 126,106 145,75 169,46.5";

/** An octagon standing on its point. */
const points = (rx: number, ry: number): string =>
  Array.from({ length: 8 }, (_, k) => {
    const a = -Math.PI / 2 + (k * Math.PI) / 4;
    return `${(Math.cos(a) * rx).toFixed(2)},${(Math.sin(a) * ry).toFixed(2)}`;
  }).join(" ");

type Tone = readonly [lit: string, main: string, low: string, deep: string];
const JEWELS: readonly Tone[] = [
  ["#FFB3B0", "#FF2E45", "#D11B33", "#8E0F24"],
  ["#FFF6BE", "#FFD52E", "#D9A91A", "#94700C"],
  ["#C5FFE6", "#2FF0A6", "#18B47C", "#0B7852"],
  ["#CBE9FF", "#2F9DF8", "#1F72D0", "#11438E"],
];
const CYAN: Tone = ["#D4FBFF", "#35C9EA", "#1C93B6", "#0F5E7C"];
const VIOLET: Tone = ["#F3C6FF", "#B535EE", "#861CC0", "#520C80"];
const DARK: Tone = ["#77718C", "#4A465C", "#332F44", "#211E2E"];

/** A bronze-rimmed octagonal jewel, centred on the origin. */
function Jewel({ tone, rx, ry, rim }: { tone: Tone; rx: number; ry: number; rim: string }) {
  const [lit, main, low, deep] = tone;
  // Each side's two planes (at the rim, then inward), lit from the upper left with pale flashes at the foot.
  const planes: readonly (readonly [string, number, string, number])[] = [
    [lit, 0.72, lit, 0.46], [main, 1, lit, 0.3], [low, 1, main, 1], [lit, 0.62, low, 1],
    [low, 0.9, lit, 0.78], [low, 1, lit, 0.5], [low, 0.8, main, 1], [lit, 0.7, lit, 0.4],
    ];
  const ix = rx * 0.86, iy = ry * 0.87;
  /** The table's own corners, from the top round. */
  const p8 = (k: number): string => {
    const a = -Math.PI / 2 + (k * Math.PI) / 4;
    return `${(Math.cos(a) * ix * 0.56).toFixed(2)},${(Math.sin(a) * iy * 0.56).toFixed(2)}`;
  };
  return (
    <>
      <polygon points={points(rx, ry)} fill={`url(#${rim})`} />
      <polygon points={points(rx * 0.91, ry * 0.92)} fill={deep} />
      <polygon points={points(ix, iy)} fill={main} />
      {planes.map(([rimTone, rimOn, inTone, inOn], k) => {
        const a = -Math.PI / 2 + (k * Math.PI) / 4, b = a + Math.PI / 4;
        const p = (at: number, r: number): string => `${(Math.cos(at) * ix * r).toFixed(2)},${(Math.sin(at) * iy * r).toFixed(2)}`;
        return (
          <g key={k}>
            <polygon points={`${p(a, 1)} ${p(b, 1)} ${p(b, 0.56)}`} fill={rimTone} fillOpacity={rimOn} />
            <polygon points={`${p(a, 1)} ${p(a, 0.56)} ${p(b, 0.56)}`} fill={inTone} fillOpacity={inOn} />
          </g>
        );
      })}
      <polygon points={points(ix * 0.56, iy * 0.56)} fill={main} stroke={lit} strokeOpacity=".6" strokeWidth=".7" strokeLinejoin="round" />
      <polygon points={`${p8(3)} ${p8(4)} ${p8(5)} ${p8(6)}`} fill={lit} fillOpacity=".3" />
      <circle cx={-ix * 0.5} cy={-iy * 0.56} r={rx * 0.2} fill={`url(#${rim}-flash)`} />
    </>
  );
}

/** Where each part's jewel sits, and where it flies in from. */
const SEATS = [
  { x: 75, y: 172.5, from: [-72, 70] },
  { x: 138, y: 199, from: [-14, 76] },
  { x: 202, y: 199, from: [22, 76] },
  { x: 265, y: 172.5, from: [64, 72] },
] as const;

/** The signed words for the four stored parts (the reveal's own shorter names stay as they are). */
const WORDS: Readonly<Record<string, string>> = {
  "Colour goals": "Colour targets",
  Treasure: "Treasure chests",
  Refills: "Refill cascades",
};
/** The stored parts in the box's order. */
export const MATCHUP_BOX_PARTS = ["Colour goals", "Treasure", "Gems cleared", "Refills"] as const;

/** A stored part's name on two lines at most, split at its middle space. */
function lines(name: string): readonly string[] {
  const words = name.split(" ");
  if (words.length < 2) return [name];
  const cut = Math.ceil(words.length / 2);
  return [words.slice(0, cut).join(" "), words.slice(cut).join(" ")];
}

export function MatchupBox() {
  const box = usePerformanceBox();
  const id = `gem${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const won = box.outcome.result === "win";
  const figure = /^\d{1,4}$/.test(box.score.text);
  return (
    <div className="gem-box" data-still={box.still || undefined}>
      <svg viewBox="0 0 350 390" className="gem-box__art" aria-hidden="true">
        <defs>
          <linearGradient id={`${id}-heart`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3B2482" />
            <stop offset=".18" stopColor="#2F1A70" />
            <stop offset=".42" stopColor="#190A40" />
            <stop offset=".72" stopColor="#2D1064" />
            <stop offset="1" stopColor="#1E0A48" />
          </linearGradient>
          <linearGradient id={`${id}-d-ice`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#F2FBFF" />
            <stop offset=".3" stopColor="#9ADCFF" />
            <stop offset=".5" stopColor="#E6F1FF" />
            <stop offset=".68" stopColor="#B9A6F2" />
            <stop offset="1" stopColor="#FFC4F6" />
          </linearGradient>
          <linearGradient id={`${id}-rim`} x1=".72" y1="0" x2=".18" y2="1">
            <stop offset="0" stopColor="#5C3216" />
            <stop offset=".26" stopColor="#7E4C22" />
            <stop offset=".46" stopColor="#FFDDA0" />
            <stop offset=".64" stopColor="#C67C34" />
            <stop offset="1" stopColor="#F2AE58" />
          </linearGradient>
          <radialGradient id={`${id}-rim-flash`}>
            <stop offset="0" stopColor="#FFFEF2" stopOpacity=".95" />
            <stop offset=".45" stopColor="#FFFEF2" stopOpacity=".5" />
            <stop offset="1" stopColor="#FFFEF2" stopOpacity="0" />
          </radialGradient>
          {FACES.map(([, a, b, mid], k) => (
            <linearGradient key={k} id={`${id}-f${k}`} x1="0" y1="0" x2=".7" y2="1">
              <stop offset="0" stopColor={a} />
              {mid ? <stop offset=".45" stopColor={mid} /> : null}
              <stop offset="1" stopColor={b} />
            </linearGradient>
          ))}
        </defs>
        <g className="gem-box__crystal">
          <polygon points={SHELL} className="gem-box__shadow" />
          <polygon points={HEART} fill={`url(#${id}-heart)`} />
          {FACES.map(([shape], k) => (
            <polygon key={k} points={shape} fill={`url(#${id}-f${k})`} stroke="#fff" strokeOpacity=".62" strokeWidth=".7" strokeLinejoin="round" />
          ))}
          <polygon points={SHELL} fill="none" stroke="#fff" strokeOpacity=".85" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M242 21l2.2 7.8 7.8 2.2-7.8 2.2-2.2 7.8-2.2-7.8-7.8-2.2 7.8-2.2Z" fill="#FFF3C4" className="gem-box__spark" />
        </g>
        <g className="gem-box__small" style={{ "--fx": "-14px", "--fy": "16px" } as CSSProperties}>
          <g transform="translate(111 65)"><Jewel tone={won ? CYAN : DARK} rx={21} ry={24} rim={`${id}-rim`} /></g>
        </g>
        <g className="gem-box__small" style={{ "--fx": "-26px", "--fy": "34px" } as CSSProperties}>
          <g transform="translate(92 109.5)"><Jewel tone={VIOLET} rx={21} ry={24} rim={`${id}-rim`} /></g>
        </g>
        {box.parts.slice(0, SEATS.length).map((part, k) => {
          const seat = SEATS[k]!;
          return (
            <g key={part.name}>
              <g className="gem-box__seat" style={{ "--fx": `${seat.from[0]}px`, "--fy": `${seat.from[1]}px` } as CSSProperties}>
                <g transform={`translate(${seat.x} ${seat.y})`}><Jewel tone={JEWELS[k]!} rx={32.5} ry={37} rim={`${id}-rim`} /></g>
              </g>
              <g className="gem-box__words" transform={`translate(${seat.x} ${seat.y})`} textAnchor="middle">
                <ellipse rx="19" ry="14.5" fill="#1B0D2C" opacity=".74" />
                <text y="6.6" className="gem-box__figure">{part.shown ?? ""}</text>
                {lines(WORDS[part.name] ?? part.name).map((line, n) => (
                  <text key={n} y={48.5 + n * 15} className="gem-box__label">{line}</text>
                ))}
              </g>
            </g>
          );
        })}
        <g className="gem-box__words">
          {figure ? (
            <FacetDigits id={`${id}-d`} text={box.score.text} x={197} y={108.5} height={48} />
          ) : (
            <text x="197" y="116" textAnchor="middle" className="gem-box__wait">{box.score.text}</text>
          )}
          <text x="170" y="285.5" textAnchor="middle" className="gem-box__line">{box.line}</text>
        </g>
      </svg>
      <p className="sr-only">
        {box.score.text}. {box.parts.map((part) => `${WORDS[part.name] ?? part.name} ${part.value ?? ""}`).join(", ")}. {box.line}
      </p>
      <button type="button" className="gem-box__button" onClick={box.button.onPress}>
        <svg viewBox="0 0 160 52" aria-hidden="true">
          <defs>
            <linearGradient id={`${id}-b`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#F07EFC" />
              <stop offset=".17" stopColor="#B54AE2" />
              <stop offset=".62" stopColor="#5C139C" />
              <stop offset="1" stopColor="#8C2AD2" />
            </linearGradient>
          </defs>
          <polygon points="1,1 159,1 139,34 80,51 21,34" fill={`url(#${id}-b)`} stroke="#FFD58A" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M23 9H137M23 9V31L80 47L137 31V9M1 1L23 9M159 1L137 9M21 34L23 31M139 34L137 31" fill="none" stroke="#F3C6FF" strokeOpacity=".6" strokeWidth=".7" />
        </svg>
        <span>{box.button.label}</span>
      </button>
    </div>
  );
}
