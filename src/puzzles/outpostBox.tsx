/**
 * Outpost's performance box (December 2026; signed: finishes/strategy/outpost/performance-box, v3): an army field radio.
 * Its screen shows the score, four lamps the early waves held, three gauges what each part came to, and the closing line
 * sits over its one button. The same radio for a win and a loss (the lamps and the screen's colour say which). Every
 * figure comes from the shared hook.
 */
import { useId } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

import "./outpostBox.css";

/** The stored parts, top to bottom, and the radio's own short names for them (the signed picture's). */
export const OUTPOST_BOX_PARTS = ["Enemies destroyed", "Hearts kept", "Early waves defended"] as const;
const NAMES: Readonly<Record<string, string>> = { "Hearts kept": "Core health", "Early waves defended": "Early waves held" };
const TICKS = 24, LAMPS = 4;
/** The carry strap's line. */
const STRAP = "M34 214C2 176 -2 116 16 82C30 54 82 54 134 58C172 62 206 44 232 54C250 62 252 92 250 130C249 160 246 180 240 200";
/** The stencil's cuts: a bar left out of each figure, up its middle. */
const DIGIT = 33;

export function OutpostBox() {
  const box = usePerformanceBox();
  // The stored part's own words, whole without its label beside it.
  const line = box.line.replace("% of them", "% of enemies destroyed");
  const id = `radio${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const early = box.parts.find((p) => p.name === OUTPOST_BOX_PARTS[2]);
  const held = box.outcome.result === "win";
  // The lamps burn while the core stands: one for each early wave held.
  const lamps = held ? Math.round(((early?.value ?? 0) / (early?.max || 1)) * LAMPS) : 0;
  const score = box.score.text, figure = /^\d{1,3}$/.test(score);
  const screw = (x: number, y: number) => <g key={`${x}${y}`} transform={`translate(${x} ${y})`}><circle r="4.4" fill="#5A2A0C" /><circle r="3.5" cy="-.4" fill="#B4642A" /><path d="M-2.2 1.2L2.2 -2" stroke="#4A1F08" strokeWidth="1.1" /></g>;
  return (
    <div className="op-box" data-still={box.still || undefined}>
      <div className="op-box__radio">
        <svg viewBox="0 0 268 402" className="op-box__art" aria-hidden="true">
          <defs>
            <linearGradient id={`${id}-case`} x1=".1" y1="0" x2=".4" y2="1">
              <stop offset="0" stopColor="#8E8E58" />
              <stop offset=".22" stopColor="#5D643C" />
              <stop offset=".6" stopColor="#2B3620" />
              <stop offset="1" stopColor="#5A6138" />
            </linearGradient>
            <linearGradient id={`${id}-brass`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#FADC96" />
              <stop offset=".45" stopColor="#C18C3C" />
              <stop offset="1" stopColor="#633E15" />
            </linearGradient>
            <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#0C130E" />
              <stop offset="1" stopColor="#22301F" />
            </linearGradient>
            <linearGradient id={`${id}-row`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#1C2719" />
              <stop offset="1" stopColor="#131B12" />
            </linearGradient>
            <linearGradient id={`${id}-digit`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={held ? "#FFFFE2" : "#FFF3C0"} />
              <stop offset="1" stopColor={held ? "#F2F3A6" : "#FFC95A"} />
            </linearGradient>
            <pattern id={`${id}-grain`} width="23" height="19" patternUnits="userSpaceOnUse">
              <g fill="#DDE2B8" fillOpacity=".2"><circle cx="3" cy="4" r=".6" /><circle cx="14" cy="2" r=".5" /><circle cx="19" cy="11" r=".7" /><circle cx="8" cy="14" r=".6" /></g>
              <g fill="#0E140B" fillOpacity=".28"><circle cx="10" cy="7" r=".7" /><circle cx="17" cy="16" r=".6" /><circle cx="2" cy="12" r=".5" /></g>
            </pattern>
          </defs>
          {/* The strap, from shoulder to shoulder behind the case. */}
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={STRAP} stroke="#15190F" strokeWidth="24" />
            <path d={STRAP} stroke="#6B6A49" strokeWidth="20.6" />
            <path d={STRAP} stroke="#CFC79A" strokeWidth="14.4" />
            <path d={STRAP} stroke="#6B6A49" strokeWidth="12" />
          </g>
          {/* The aerial and the two knobs. */}
          <g transform="rotate(-6 68 60)">
            <rect x="62" y="4" width="12" height="52" rx="6" fill="#23291F" stroke="#0E120C" />
            <rect x="64.4" y="7" width="2.6" height="46" rx="1.3" fill="#5B6450" />
            <path d="M57 44H79L82 74H54Z" fill="#171B14" />
            {[50, 56, 62, 68].map((y) => <path key={y} d={`M55 ${y}H81`} stroke="#4A5340" strokeWidth="1.6" />)}
            <path d="M52 72H84V82H52Z" fill={`url(#${id}-brass)`} />
          </g>
          {[178, 220].map((x) => (
            <g key={x}>
              <path d={`M${x - 13} 70H${x + 13}L${x + 15} 79H${x - 15}Z`} fill={`url(#${id}-brass)`} />
              <rect x={x - 17} y="55" width="34" height="18" rx="4" fill="#171B13" stroke="#0C0F09" />
              {[-12, -7.2, -2.4, 2.4, 7.2, 12].map((d) => <path key={d} d={`M${x + d} 57V71`} stroke="#6A7157" strokeWidth="1.6" />)}
            </g>
          ))}
          {[21, 247].map((x) => (
            <g key={x}>
              <rect x={x - 7} y="138" width="14" height="86" rx="3" fill="#1D2318" />
              {Array.from({ length: 12 }, (_, k) => <path key={k} d={`M${x - 6} ${143 + k * 7}H${x + 6}`} stroke="#59614A" strokeWidth="2" />)}
            </g>
          ))}
          <path d="M43 76H225L247 98V378L227 398H41L21 378V98Z" fill="#12160D" />
          <path d="M44 79H224L244 99V377L226 395H42L24 377V99Z" fill={`url(#${id}-case)`} />
          <path d="M44 79H224L244 99V377L226 395H42L24 377V99Z" fill={`url(#${id}-grain)`} stroke="#A9AE86" strokeOpacity=".55" strokeWidth="1.2" />
          <g fill={`url(#${id}-brass)`} stroke="#3B220B" strokeWidth="1">
            <path d="M42 77H80L76 87H57C47 90 38 99 36 109V124L23 130V98Z" />
            <path d="M226 77H188L192 87H211C221 90 230 99 232 109V124L245 130V98Z" />
            <path d="M41 397H79L75 387H57C47 384 38 375 36 365V350L23 344V378Z" />
            <path d="M227 397H189L193 387H211C221 384 230 375 232 365V350L245 344V378Z" />
          </g>
          {screw(38, 93)}{screw(230, 93)}{screw(38, 381)}{screw(230, 381)}
          <path d="M45 104H176L184 112V160L176 168H45L38 160V112Z" fill="#0A0E08" />
          <path d="M48 107.5H173L180 114V158L173 164.5H48L41.5 158V114Z" fill={`url(#${id}-glass)`} stroke="#8A9068" strokeWidth="1.4" />
          <g stroke="#7E8762" strokeWidth="1.6">
            {[121, 129, 137, 145, 153].map((y) => <path key={y} d={`M47 ${y}H${y === 137 ? 56 : 53}M175 ${y}H${y === 137 ? 166 : 169}`} />)}
          </g>
          <g transform="translate(209 136)">
            <circle r="23" fill="#14180F" />
            <circle r="20.6" fill="none" stroke="#8C9170" strokeWidth="3.6" strokeDasharray="1.5 2.4" />
            <circle r="17" fill="#2A3322" stroke="#0E120B" />
            <path d="M0 0L6 -11" stroke="#FFE08A" strokeWidth="2.6" strokeLinecap="round" />
          </g>
          <g stroke="#151B10" strokeWidth="2.6">
            {[174, 179, 184, 189].map((y) => <path key={y} d={`M44 ${y}H164`} />)}
          </g>
          {Array.from({ length: LAMPS }, (_, k) => {
            const x = 183 + k * 13.6, on = k < lamps;
            return (
              <g key={k}>
                {on ? <circle cx={x} cy="181" r="10" fill="#6FE9F5" fillOpacity=".26" /> : null}
                <path d={`M${x} 174.4L${x + 6.4} 181L${x} 187.6L${x - 6.4} 181Z`} fill={on ? "#C9FBFF" : "#20291B"} stroke={on ? "#49D6EA" : "#10160D"} strokeWidth="1.2" />
              </g>
            );
          })}
          {box.parts.slice(0, 3).map((part, k) => {
            const y = 201 + k * 43, lit = Math.round(((part.value ?? 0) / (part.max || 1)) * TICKS);
            return (
              <g key={part.name}>
                <rect x="37" y={y} width="194" height="39.6" rx="5" fill="#0C110A" />
                <rect x="38" y={y + 1} width="192" height="37.6" rx="4.4" fill={`url(#${id}-row)`} stroke="#7D8560" strokeWidth="1.2" />
                <rect x="176" y={y + 4} width="50" height="31.6" rx="3" fill="#2B3C2C" />
                <text x="48" y={y + 16.4} className="op-box__name">{NAMES[part.name] ?? part.name}</text>
                {Array.from({ length: TICKS }, (_, t) => (
                  <rect key={t} x={48 + t * 5.14} y={y + 21.4} width="3.6" height={t % 6 === 0 ? 11.4 : 8.6} fill={t < lit ? "#FFC65A" : "#4A523C"} />
                ))}
                <text x="201" y={y + 27.4} textAnchor="middle" className="op-box__part">{part.shown ?? ""}</text>
              </g>
            );
          })}
          {figure ? (
            <g textAnchor="middle" className="op-box__score" transform="translate(111 0) scale(.86 1) translate(-111 0)" fill={`url(#${id}-digit)`}>
              {[...score].map((d, k) => {
                const x = 111 + (k - (score.length - 1) / 2) * DIGIT;
                return (
                  <g key={k}>
                    <text x={x} y="154.5">{d}</text>
                    {d === "1" ? <path d={`M${x - 13} 139.4H${x + 14}`} stroke="#151D12" strokeWidth="3" /> : <path d={`M${x} 113V${d === "4" || d === "7" ? 128 : 125.6}M${x} ${d === "4" || d === "7" ? 146 : 147}V158`} stroke="#151D12" strokeWidth="3.4" />}
                  </g>
                );
              })}
            </g>
          ) : (
            <text x="111" y="143" textAnchor="middle" className="op-box__part">{score}</text>
          )}
          <text x="134" y="347.4" textAnchor="middle" className="op-box__line" textLength={line.length > 31 ? 190 : undefined} lengthAdjust="spacingAndGlyphs">{line}</text>
        </svg>
        <p className="sr-only">
          {score}. {box.parts.map((part) => `${NAMES[part.name] ?? part.name} ${part.value ?? ""}`).join(", ")}. {line}
        </p>
        <button type="button" className="op-box__button" onClick={box.button.onPress}>
          <span aria-hidden="true" />
          {box.button.label}
          <span aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
