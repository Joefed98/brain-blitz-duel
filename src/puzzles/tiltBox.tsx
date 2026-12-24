/**
 * Tilt's performance box (December 2026; signed: finishes/strategy/tilt/final-look): a gold plate cut like a piece of
 * the maze and edged in the table's walnut. Its dial holds the score in routed figures over a small brass ball for each
 * maze; two glass marbles, joined to the dial by channels in the plate, carry the two parts; the closing line sits over
 * its one button. The same plate for a win and a loss (the balls lit say which). Every figure is the shared hook's.
 */
import { useId } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { tableCount } from "@/lib/arcade/tiltTable";

import "./tiltBox.css";

/** The stored parts, top to bottom, and the signed plate's names for them. */
export const TILT_BOX_PARTS = ["Mazes", "Par times"] as const;
const NAMES: Readonly<Record<string, string>> = { Mazes: "Maze progress" };

/** The plate's outline (its walnut edge) and the gold face inside it. */
const EDGE = "M181 3H312L327 17V96H283V113H323V183H255V220H49V183H3V84A78 78 0 0 1 144 47L152 60H172V3Z";
const FACE = "M179 11H309L320 21V90H275V124H315V176H247V212H57V176H8V88A72 72 0 0 1 138 52L146 68H179Z";
/** The dial's figures as grooves: one line a figure, in a box 20 by 35. */
const GROOVE = [
  "M10 0A10 10 0 0 1 20 10V25A10 10 0 0 1 0 25V10A10 10 0 0 1 10 0Z",
  "M3 8L12 0V35",
  "M0 10A10 10 0 0 1 20 10C20 18 12 23 0 35H20",
  "M1 5A9.6 8.6 0 1 1 9 16.4A10.4 9.4 0 1 1 0 29",
  "M15 35V0L0 25H20",
  "M18 0H3L1.4 15.4C9 11 20 14 20 24.4A10 10.6 0 0 1 0 28.6",
  "M15 0C5 5 0 15 0 25A10 10 0 1 0 20 25A10 10 0 0 0 1.6 19.6",
  "M0 0H20L7 35",
  "M10 0A8.4 8.2 0 0 1 10 16.4A10 9.3 0 1 1 10 35A10 9.3 0 0 1 10 16.4A8.4 8.2 0 0 1 10 0Z",
  "M5 35C15 30 20 20 20 10A10 10 0 1 0 0 10A10 10 0 0 0 18.4 15.4",
];
/** Where the little steel ball has rolled to in the last figure's groove. */
const REST = [[0, 25], [12, 30], [5, 30], [0, 29], [4, 25], [0, 28.6], [0, 25], [9, 29], [0, 26], [5, 35]] as const;
const DX = 89, DY = 88, PITCH = 33;

export function TiltBox() {
  const box = usePerformanceBox();
  const id = `plate${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const score = box.score.text, figure = /^\d{1,3}$/.test(score);
  const count = tableCount(), all = Math.max(1, count.all), lit = box.outcome.result === "win" ? all : Math.min(count.done, all);
  const [maze, par] = TILT_BOX_PARTS.map((name) => box.parts.find((p) => p.name === name));
  const rivet = (x: number, y: number) => (
    <g key={`${x} ${y}`} transform={`translate(${x} ${y})`}>
      <circle r="5" cy=".8" fill="#7A3E10" fillOpacity=".6" />
      <circle r="4.6" fill={`url(#${id}-rivet)`} />
    </g>
  );
  const jewel = (x: number, y: number, tone: string) => (
    <g transform={`translate(${x} ${y})`}>
      <circle r="21" fill="#4A220A" />
      <circle r="19.4" fill={`url(#${id}-${tone === "blue" ? "lip" : "rim"})`} />
      <circle r="17.6" fill="none" stroke={tone === "blue" ? "#C98A3C" : "#FFE9A8"} strokeWidth="1.8" strokeOpacity=".8" />
      <circle r="16.4" fill="#241008" />
      <circle r="14" fill={`url(#${id}-${tone})`} />
      <circle r="13.2" fill="none" stroke={tone === "blue" ? "#4FA6FF" : "#FF9A6A"} strokeOpacity=".35" strokeWidth="1" />
      <ellipse cx="-4.4" cy="-5.6" rx="4.6" ry="3.2" fill="#FFFFFF" fillOpacity=".85" transform="rotate(-20)" filter={`url(#${id}-soft)`} />
      <path d="M2.4 10.4A10.8 10.8 0 0 0 10.2 3.2" fill="none" stroke="#FFFFFF" strokeOpacity=".62" strokeWidth="1.5" strokeLinecap="round" />
    </g>
  );
  return (
    <div className="tilt-box" data-still={box.still || undefined}>
      <div className="tilt-box__plate">
        <svg viewBox="-2 -2 334 226" className="tilt-box__art" aria-hidden="true">
          <defs>
            <filter id={`${id}-soft`} x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation=".7" /></filter>
            <linearGradient id={`${id}-gold`} x1="0" y1=".1" x2="1" y2=".9">
              <stop offset="0" stopColor="#FFE48E" />
              <stop offset=".2" stopColor="#E9AC4E" />
              <stop offset=".46" stopColor="#FFDC78" />
              <stop offset=".6" stopColor="#E3A344" />
              <stop offset=".71" stopColor="#B87024" />
              <stop offset=".84" stopColor="#FFDC7C" />
              <stop offset="1" stopColor="#D8943A" />
            </linearGradient>
            <linearGradient id={`${id}-dial`} x1=".1" y1="0" x2=".8" y2="1">
              <stop offset="0" stopColor="#F2BE62" />
              <stop offset=".3" stopColor="#E39F46" />
              <stop offset=".6" stopColor="#FFDA78" />
              <stop offset="1" stopColor="#E0A044" />
            </linearGradient>
            <linearGradient id={`${id}-ring`} x1=".1" y1="0" x2=".9" y2="1">
              <stop offset="0" stopColor="#FFF2B4" />
              <stop offset=".5" stopColor="#D7A048" />
              <stop offset="1" stopColor="#9C5A1C" />
            </linearGradient>
            <linearGradient id={`${id}-rim`} x1=".3" y1="0" x2=".6" y2="1">
              <stop offset="0" stopColor="#FFF0B0" />
              <stop offset=".1" stopColor="#F7CC74" />
              <stop offset=".5" stopColor="#D9983F" />
              <stop offset=".8" stopColor="#A9591C" />
              <stop offset="1" stopColor="#D58A38" />
            </linearGradient>
            <linearGradient id={`${id}-lip`} x1=".3" y1="0" x2=".6" y2="1">
              <stop offset="0" stopColor="#8A541C" />
              <stop offset=".3" stopColor="#C88A38" />
              <stop offset=".75" stopColor="#F3C268" />
              <stop offset="1" stopColor="#FFE9A8" />
            </linearGradient>
            <radialGradient id={`${id}-rivet`} cx=".36" cy=".3" r=".8">
              <stop offset="0" stopColor="#F6C48A" />
              <stop offset=".34" stopColor="#A4561E" />
              <stop offset=".8" stopColor="#4A1C06" />
              <stop offset="1" stopColor="#2C0F03" />
            </radialGradient>
            <radialGradient id={`${id}-blue`} cx=".36" cy=".3" r=".85">
              <stop offset="0" stopColor="#7FD2FF" />
              <stop offset=".34" stopColor="#1E7CFA" />
              <stop offset=".62" stopColor="#0B3BD6" />
              <stop offset="1" stopColor="#020F58" />
            </radialGradient>
            <radialGradient id={`${id}-amber`} cx=".36" cy=".3" r=".85">
              <stop offset="0" stopColor="#FFCB92" />
              <stop offset=".34" stopColor="#FF8636" />
              <stop offset=".64" stopColor="#F05A12" />
              <stop offset="1" stopColor="#8C1E04" />
            </radialGradient>
            <radialGradient id={`${id}-on`} cx=".42" cy=".38" r=".62">
              <stop offset="0" stopColor="#FFFDE4" />
              <stop offset=".3" stopColor="#FFDF70" />
              <stop offset=".52" stopColor="#B79A3E" />
              <stop offset=".72" stopColor="#0F5264" />
              <stop offset="1" stopColor="#052C3C" />
            </radialGradient>
            <radialGradient id={`${id}-off`} cx=".36" cy=".32" r=".8">
              <stop offset="0" stopColor="#C9D3E0" />
              <stop offset=".35" stopColor="#5A3E34" />
              <stop offset="1" stopColor="#2A130A" />
            </radialGradient>
            <pattern id={`${id}-wood`} width="60" height="13" patternUnits="userSpaceOnUse">
              <rect width="60" height="13" fill="#6A301C" />
              <path d="M0 3.6Q24 2.8 60 3.8M0 8.4Q34 9.2 60 8.2" stroke="#7C3B22" strokeWidth="1.4" fill="none" />
              <path d="M0 12.4H60" stroke="#A6643A" strokeWidth=".8" />
              <path d="M0 11.6H60" stroke="#451A0A" strokeWidth=".8" />
            </pattern>
            <pattern id={`${id}-fleck`} width="43" height="37" patternUnits="userSpaceOnUse">
              <g fill="#FFF4C4" fillOpacity=".5"><circle cx="5" cy="8" r=".6" /><circle cx="22" cy="3" r=".5" /><circle cx="36" cy="19" r=".6" /><circle cx="13" cy="27" r=".5" /></g>
              <g fill="#A8651C" fillOpacity=".35"><circle cx="17" cy="14" r=".6" /><circle cx="31" cy="31" r=".6" /><circle cx="3" cy="21" r=".5" /></g>
            </pattern>
          </defs>
          <path d={EDGE} fill="#1D0B04" stroke="#1D0B04" strokeWidth="6" strokeLinejoin="round" />
          <path d={EDGE} fill={`url(#${id}-wood)`} stroke="#F0B25A" strokeWidth="2" />
          <path d={FACE} fill="none" stroke="#8E4C18" strokeWidth="3.6" strokeOpacity=".7" />
          <path d={FACE} fill={`url(#${id}-gold)`} />
          <path d={FACE} fill={`url(#${id}-fleck)`} />
          {/* The face's bevel: a bright cut edge all the way round. */}
          <path d={FACE} fill="none" stroke="#FFF4BE" strokeWidth="2.2" strokeLinejoin="miter" />
          {/* The dial. */}
          <circle cx={DX - 11} cy={DY + 0.4} r="64.6" fill={`url(#${id}-rim)`} />
          <circle cx={DX - 11} cy={DY + 0.8} r="59.6" fill={`url(#${id}-lip)`} />
          <circle cx={DX - 11} cy={DY + 1.6} r="58" fill={`url(#${id}-dial)`} />
          <circle cx={DX - 11} cy={DY + 1.6} r="52.6" fill="none" stroke="#5E3210" strokeWidth="5.4" strokeDasharray="1.7 5.1853" strokeOpacity=".9" />
          {/* The channels from the dial to its marbles. */}
          <g fill="none" strokeLinejoin="round">
            {[["#FFE9A6", 11.4], ["#7C3F12", 9.6], ["#3E1C08", 7.4]].map(([tone, w]) => (
              <g key={tone} stroke={tone as string} strokeWidth={w as number}>
                <path d="M141 89H162V38H196" />
                <path d="M196 50V77H180V108" />
                <path d="M133 120H176" />
              </g>
            ))}
          </g>
          {jewel(196, 38, "blue")}
          {jewel(179, 108, "amber")}
          {rivet(308, 23)}{rivet(18, 169)}{rivet(305, 167)}{rivet(65, 202)}{rivet(239, 202)}
          {figure ? (
            [...score].map((d, k, list) => {
              const n = Number(d), x = DX - 11 - 10 + (k - (list.length - 1) / 2) * PITCH, y = DY - 20, end = REST[n]!;
              return (
                <g key={k} transform={`translate(${x} ${y})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
                  <path d={GROOVE[n]} stroke="#FFEFB6" strokeWidth="11.4" transform="translate(.5 .8)" />
                  <path d={GROOVE[n]} stroke="#3A1A08" strokeWidth="9.4" />
                  <path d={GROOVE[n]} stroke="#5E3313" strokeWidth="6" />
                  {k === list.length - 1 ? (
                    <g transform={`translate(${end[0]} ${end[1]})`}>
                      <circle r="3.5" fill="#8C94A6" />
                      <circle r="2.4" cx="-.6" cy="-.7" fill="#E9EEF8" />
                    </g>
                  ) : null}
                </g>
              );
            })
          ) : (
            <text x={DX - 11} y={DY + 4} textAnchor="middle" className="tilt-box__wait" textLength={score.length > 10 ? 92 : undefined} lengthAdjust="spacingAndGlyphs">{score}</text>
          )}
          {Array.from({ length: all }, (_, n) => (
            <g key={n} transform={`translate(${DX - 11 + (n - (all - 1) / 2) * 13.8} 119)`}>
              <circle r="6.2" fill="#FFF0B4" fillOpacity=".5" cy=".5" />
              <circle r="5.4" fill={`url(#${id}-${n < lit ? "on" : "off"})`} />
            </g>
          ))}
          {([[maze, 266, 41, 61], [par, 239, 112, 132]] as const).map(([part, x, y, under]) =>
            part ? (
              <g key={part.name} textAnchor="middle">
                <text x={x} y={y} className="tilt-box__part">{part.shown ?? ""}</text>
                <text x={x} y={under} className="tilt-box__name">{NAMES[part.name] ?? part.name}</text>
              </g>
            ) : null,
          )}
          <path d="M35 147H292" stroke="#FFE9A6" strokeWidth="1" transform="translate(0 1)" />
          <path d="M35 147H292" stroke="#9A5618" strokeWidth="1.5" />
          <text x="162" y="166" textAnchor="middle" className="tilt-box__line" textLength={box.line.length > 38 ? 262 : undefined} lengthAdjust="spacingAndGlyphs">{box.line}</text>
        </svg>
        <p className="sr-only">
          {score}. {box.parts.map((part) => `${NAMES[part.name] ?? part.name} ${part.value ?? ""}`).join(", ")}. {box.line}
        </p>
        <button type="button" className="tilt-box__button" onClick={box.button.onPress}>
          <span>{box.button.label}</span>
          <svg viewBox="0 0 17 10" aria-hidden="true"><path d="M1 1L5 5L1 9M6.5 1L10.5 5L6.5 9M12 1L16 5L12 9" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>
        </button>
      </div>
    </div>
  );
}
