/**
 * Ball Tracker's performance box: the marble tray (signed December 2026). A brass-edged walnut plaque with the round score
 * in its panel and a marble a part, rolling down its track into its pocket with its points on it. Every figure is the
 * stored one from usePerformanceBox(); the same object for a win and a loss. Look: src/polish-logic/balltrack.css.
 */
import type { CSSProperties } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { BoxAt, BoxButton, factLines, factOf } from "@/components/puzzles/looksA/box";
import { TRAY_GRAIN } from "./trayWood";

const W = 300;
const H = 295;
const PLAQUE = "M88 4L212 4Q216 4 219 7L239 27Q242 29.5 246 29.5L282 29.5Q296 29.5 296 43L296 214Q296 231 281 237L266 243Q262 245 259 249L233 284Q228 291 219 291L81 291Q72 291 67 284L41 249Q38 245 34 243L19 237Q4 231 4 214L4 43Q4 29.5 18 29.5L54 29.5Q58 29.5 61 27L81 7Q84 4 88 4Z";
const POCKET_Y = 137;

/** Red, blue, gold, green: each marble's body, its shade and the ink of its figure. */
const MARBLES = [
  { body: "#E8264D", shade: "#8E0C2C", ink: "#FFFFFF" }, // design-lint-ignore: game art (red marble)
  { body: "#1B74E4", shade: "#0B3A8C", ink: "#FFFFFF" }, // design-lint-ignore: game art (blue marble)
  { body: "#F2B91D", shade: "#9A6A00", ink: "#1B2436" }, // design-lint-ignore: game art (gold marble)
  { body: "#21B455", shade: "#0B6A2C", ink: "#FFFFFF" }, // design-lint-ignore: game art (green marble)
] as const;

const PLACES: Record<number, number[]> = { 1: [150], 2: [89, 211], 3: [61, 150, 239], 4: [42, 114, 186, 258] };

/** The marble's track: from the tray's shoulder down to its pocket; the middle one drops from under the panel. */
function track(x: number): { d: string; from: { x: number; y: number } } {
  if (Math.abs(x - 150) < 10) return { d: "M150 100.5L150 112", from: { x: 150, y: 101 } };
  const side = x < 150 ? -1 : 1;
  const sx = 150 + side * 114;
  return { d: `M${sx} 62Q${sx} ${94} ${(sx + x) / 2} 106T${x} 112`, from: { x: sx, y: 64 } };
}

export function BallTrackBox() {
  const box = usePerformanceBox();
  const xs = PLACES[Math.max(1, Math.min(4, box.parts.length))]!;
  const r = xs.length > 3 ? 25 : 29;
  return (
    <section className="la-box bt-tray" data-still={box.still || undefined} style={{ width: W, height: H }} aria-label="Round score">
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        <defs>
          <linearGradient id="bt-tray-wood" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#AE6C44" />{/* design-lint-ignore: game art (the tray's walnut) */}
            <stop offset="0.45" stopColor="#87492B" />{/* design-lint-ignore: game art (the tray's walnut) */}
            <stop offset="1" stopColor="#6A3520" />{/* design-lint-ignore: game art (the tray's walnut) */}
          </linearGradient>
          <linearGradient id="bt-tray-brass" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFF3C2" />{/* design-lint-ignore: game art (the tray's brass) */}
            <stop offset="0.2" stopColor="#FFE9A8" />{/* design-lint-ignore: game art (the tray's brass) */}
            <stop offset="0.5" stopColor="#E99E2A" />{/* design-lint-ignore: game art (the tray's brass) */}
            <stop offset="1" stopColor="#FFE9A0" />{/* design-lint-ignore: game art (the tray's brass) */}
          </linearGradient>
          <linearGradient id="bt-tray-rail" gradientUnits="userSpaceOnUse" x1="0" y1="56" x2="0" y2="112">
            <stop offset="0" stopColor="#FFF3C2" />{/* design-lint-ignore: game art (the tracks' brass) */}
            <stop offset="0.45" stopColor="#FFDF8C" />{/* design-lint-ignore: game art (the tracks' brass) */}
            <stop offset="0.8" stopColor="#F0A52E" />{/* design-lint-ignore: game art (the tracks' brass) */}
          </linearGradient>
          <linearGradient id="bt-tray-panel" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2A0705" />{/* design-lint-ignore: game art (the score panel) */}
            <stop offset="1" stopColor="#6E2413" />{/* design-lint-ignore: game art (the score panel) */}
          </linearGradient>
          <clipPath id="bt-tray-face">
            <path d={PLAQUE} />
          </clipPath>
          {MARBLES.map((m, k) => (
            <radialGradient key={k} id={`bt-tray-m${k}`} cx="0.46" cy="0.42" r="0.6">
              <stop offset="0" stopColor={m.body} />
              <stop offset="0.5" stopColor={m.body} />
              <stop offset="1" stopColor={m.shade} />
            </radialGradient>
          ))}
        </defs>
        <path d={PLAQUE} className="bt-tray-shadow" transform="translate(0 6)" />
        <path d={PLAQUE} fill="url(#bt-tray-wood)" stroke="#7A3A12" strokeWidth="9.5" />{/* design-lint-ignore: game art (the brass edge's dark line) */}
        <g clipPath="url(#bt-tray-face)" fill="none">
          <path d={TRAY_GRAIN.dark} stroke="#3E1B0E" strokeOpacity="0.5" strokeWidth="1.1" />{/* design-lint-ignore: game art (grain) */}
          <path d={TRAY_GRAIN.fine} stroke="#542612" strokeOpacity="0.6" strokeWidth="0.7" />{/* design-lint-ignore: game art (grain) */}
          <path d={TRAY_GRAIN.light} stroke="#D08E5C" strokeOpacity="0.34" strokeWidth="0.8" />{/* design-lint-ignore: game art (grain) */}
          {[[36, 45], [88, 174], [214, 249]].map(([x, y]) => (
            <g key={x} transform={`translate(${x} ${y})`} stroke="#4A2312" strokeOpacity="0.55" strokeWidth="0.7">{/* design-lint-ignore: game art (knots) */}
              <ellipse rx="14" ry="4" />
              <ellipse rx="9" ry="2.4" />
              <ellipse rx="4" ry="1" />
            </g>
          ))}
        </g>
        <path d={PLAQUE} fill="none" stroke="url(#bt-tray-brass)" strokeWidth="6" />
        <rect x="73" y="20" width="154" height="76" rx="19" fill="url(#bt-tray-panel)" stroke="#36110B" strokeWidth="3" />{/* design-lint-ignore: game art (the score panel) */}
        {[[23, 46], [277, 46], [23, 214], [277, 214]].map(([x, y]) => (
          <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
            <circle cy="0.9" r="6" fill="#3A1A0C" fillOpacity="0.85" />{/* design-lint-ignore: game art (screws) */}
            <circle r="5.2" fill="url(#bt-tray-brass)" stroke="#9A5E14" strokeWidth="0.6" />{/* design-lint-ignore: game art (screws) */}
            <path d="M-2.2 2.2L2.2 -2.2" stroke="#5A300A" strokeWidth="1.4" />{/* design-lint-ignore: game art (screws) */}
          </g>
        ))}
        {box.parts.map((part, k) => {
          const x = xs[k]!;
          const { d } = track(x);
          return (
            <g key={part.name}>
              <path d={d} stroke="#4C1F10" strokeOpacity="0.8" strokeWidth="18.5" strokeLinecap="round" fill="none" />{/* design-lint-ignore: game art (the tracks) */}
              <path d={d} stroke="url(#bt-tray-rail)" strokeWidth="16" strokeLinecap="round" fill="none" />
              <path d={d} stroke="#3B130B" strokeWidth="10.5" strokeLinecap="round" fill="none" />{/* design-lint-ignore: game art (the tracks) */}
              <circle cx={x} cy={POCKET_Y} r={r + 1} fill="#3B1A0C" stroke="url(#bt-tray-brass)" strokeWidth="4" />{/* design-lint-ignore: game art (the pockets) */}
            </g>
          );
        })}
        {box.parts.map((part, k) => {
          const x = xs[k]!;
          const { from } = track(x);
          return (
            <g key={part.name} transform={`translate(${x} ${POCKET_Y})`}>
              <g className="bt-tray-roll-x" style={{ "--fx": `${from.x - x}px`, "--k": k } as CSSProperties}>
                <g className="bt-tray-roll-y" style={{ "--fy": `${from.y - POCKET_Y}px`, "--k": k } as CSSProperties}>
                  <circle r={r - 4} fill={`url(#bt-tray-m${k % 4})`} />
                  <circle cx={-r * 0.3} cy={-r * 0.38} r={r * 0.21} fill="#FFFFFF" />{/* design-lint-ignore: game art (the marbles' shine) */}
                </g>
              </g>
            </g>
          );
        })}
        <rect x="34.5" y="207" width="231" height="30.5" rx="12" className="bt-tray-plate" />
      </svg>
      <BoxAt x={150} y={33.5} className="bt-tray-title">
        Round score
      </BoxAt>
      <BoxAt x={150} y={67.5} w={150} className={`bt-tray-score${box.score.pending ? " bt-tray-wait" : ""}`}>
        {box.score.text}
      </BoxAt>
      {box.parts.map((part, k) => (
        <div key={part.name}>
          <BoxAt x={xs[k]!} y={POCKET_Y + (factOf(part) === undefined ? 3 : 6)} w={r * 2 - 6} className={`bt-tray-points${factOf(part) === undefined ? "" : " bt-tray-fact"}`} style={{ color: MARBLES[k % 4]!.ink, "--k": k } as CSSProperties}>
            {factOf(part) === undefined ? part.text : factLines(part.text)}
          </BoxAt>
          <BoxAt x={xs[k]!} y={186} w={xs.length > 3 ? 70 : xs.length === 3 ? 86 : 116} className="bt-tray-name">
            {part.name}
          </BoxAt>
        </div>
      ))}
      <BoxAt x={150} y={222} w={222} className="bt-tray-line">
        {box.line}
      </BoxAt>
      <BoxButton box={box} x={150} y={262} w={150} h={37} className="bt-tray-button" />
    </section>
  );
}
