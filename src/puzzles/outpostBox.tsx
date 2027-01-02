/**
 * Outpost's performance box (December 2026; signed: finishes/strategy/outpost/performance-box, v3): an army field radio.
 * Its screen shows the score, four lamps the waves sent early, three gauges what each part came to, and the closing line
 * sits over its one button. The same radio for a win and a loss (the lamps and the screen's colour say which). Every
 * figure comes from the shared hook.
 */
import { useId } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

import "./outpostBox.css";

/** The stored parts, top to bottom (outpostRev 3; the last is the lamps). An older stamp's round shows its own three. */
export const OUTPOST_BOX_PARTS = ["Base health", "Enemies stopped", "Coins left", "Sent early"] as const;
/** The part the lamps burn for: outpostRev 3's, and the signed picture's three-part round's. */
const LAMP_PARTS: readonly string[] = [OUTPOST_BOX_PARTS[3], "Early waves defended"];
/** The radio's own short names for the older parts (the signed picture's). */
const NAMES: Readonly<Record<string, string>> = { "Hearts kept": "Core health", "Early waves defended": "Early waves held" };
const TICKS = 26, LAMPS = 4;
/** The carry strap's line. */
const STRAP = "M26 200C12 168 7 148 8 125C10 92 42 67 93 66.5C132 66 148 74.5 178 74.5C200 74.5 212 71 226 75C246 82 252 108 251 150";
/** The case, its screen, and one brass corner (top left and bottom left; the right ones are their mirror about x 134.9). */
const CASE = "M38 89H232L249.3 106.5V399L233 416H37L20.6 399V106.5Z";
const PANEL = "M39.4 92.4H230.4L245.9 108V397.6L231.6 412.6H38.4L24 397.6V108Z";
const SCREEN = "M42.5 116H177L185.6 124.6V172.4L177 181H42.5L34 172.4V124.6Z";
const GLASS = "M46.4 121.4H173.4L180.2 128.2V168.8L173.4 175.6H46.4L39.6 168.8V128.2Z";
const CORNER = [
  "M38.6 91.6H71V104.4L50.6 109.2L40.6 117.4L34.6 127.4L33.8 139.4H23.2V107Z",
  "M23.2 368H37.8L41.2 389.6L51 400.4L70.8 404.4V414H38L23.2 398.4Z",
] as const;
/** A figure's step along the screen, in the narrowed figure's own units. */
const DIGIT = 35.4;

export function OutpostBox() {
  const box = usePerformanceBox();
  // The stored part's own words, whole without its label beside it.
  const line = box.line.replace("% of them", "% of enemies destroyed");
  const id = `radio${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const early = box.parts.find((p) => LAMP_PARTS.includes(p.name));
  // Three gauges: outpostRev 3's first three, or an older round's three with its early waves among them.
  const gauges = box.parts.filter((p) => p.name !== OUTPOST_BOX_PARTS[3]).slice(0, 3);
  const held = box.outcome.result === "win";
  // The lamps burn while the base stands: one for each quarter of the early part.
  const lamps = held ? Math.round(((early?.value ?? 0) / (early?.max || 1)) * LAMPS) : 0;
  const score = box.score.text, figure = /^\d{1,3}$/.test(score);
  const screw = (x: number, y: number) => <g key={`${x}${y}`} transform={`translate(${x} ${y})`}><circle r="5.3" fill="#3A1606" /><circle r="4.7" fill={`url(#${id}-screw)`} /><path d="M-3 2.2L3 -2.6" stroke="#3A1606" strokeWidth="1.7" /></g>;
  return (
    <div className="op-box" data-still={box.still || undefined}>
      <div className="op-box__radio">
        <svg viewBox="0 14 270 404" className="op-box__art" aria-hidden="true">
          <defs>
            <linearGradient id={`${id}-case`} x1=".3" y1="0" x2=".36" y2="1">
              <stop offset="0" stopColor="#A3A46C" />
              <stop offset=".1" stopColor="#868A58" />
              <stop offset=".3" stopColor="#59633D" />
              <stop offset=".62" stopColor="#36422A" />
              <stop offset=".86" stopColor="#252F1D" />
              <stop offset="1" stopColor="#4A5535" />
            </linearGradient>
            {/* Bright along the case's edge, burnt at both ends. */}
            <radialGradient id={`${id}-brass`} gradientUnits="userSpaceOnUse" cx="30" cy="98" r="44">
              <stop offset="0" stopColor="#F0C878" />
              <stop offset=".34" stopColor="#C6903F" />
              <stop offset=".66" stopColor="#80562A" />
              <stop offset="1" stopColor="#3E2A1C" />
            </radialGradient>
            <radialGradient id={`${id}-brass2`} gradientUnits="userSpaceOnUse" cx="30" cy="408" r="44">
              <stop offset="0" stopColor="#F0C47A" />
              <stop offset=".34" stopColor="#BA833A" />
              <stop offset=".66" stopColor="#785026" />
              <stop offset="1" stopColor="#3E2A1C" />
            </radialGradient>
            <linearGradient id={`${id}-foot`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#8C5F24" />
              <stop offset=".3" stopColor="#FFDD90" />
              <stop offset=".6" stopColor="#C58F3E" />
              <stop offset="1" stopColor="#5F3D16" />
            </linearGradient>
            <radialGradient id={`${id}-screw`} cx=".62" cy=".78" r=".9">
              <stop offset="0" stopColor="#FFC07A" />
              <stop offset=".4" stopColor="#B4561A" />
              <stop offset="1" stopColor="#5C230A" />
            </radialGradient>
            <linearGradient id={`${id}-rod`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#141A12" />
              <stop offset=".42" stopColor="#5B6450" />
              <stop offset="1" stopColor="#12170F" />
            </linearGradient>
            <radialGradient id={`${id}-glass`} cx=".42" cy=".62" r=".62">
              <stop offset="0" stopColor="#4E632A" />
              <stop offset=".5" stopColor="#2C3F22" />
              <stop offset="1" stopColor="#101C14" />
            </radialGradient>
            <linearGradient id={`${id}-cell`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#40553F" />
              <stop offset="1" stopColor="#24302A" />
            </linearGradient>
            <linearGradient id={`${id}-digit`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={held ? "#FFFFD2" : "#FFE7A6"} />
              <stop offset="1" stopColor={held ? "#FBFBB8" : "#FFD27C"} />
            </linearGradient>
            <radialGradient id={`${id}-lamp`}>
              <stop offset="0" stopColor="#7FF0FF" stopOpacity=".62" />
              <stop offset="1" stopColor="#58D8F0" stopOpacity="0" />
            </radialGradient>
            <pattern id={`${id}-grain`} width="25" height="21" patternUnits="userSpaceOnUse">
              <g fill="#E6EBC4" fillOpacity=".24"><circle cx="3" cy="4" r=".5" /><circle cx="14" cy="2" r=".4" /><circle cx="21" cy="9" r=".5" /><circle cx="8" cy="15" r=".4" /><circle cx="17" cy="18" r=".5" /></g>
              <g fill="#0E140B" fillOpacity=".36"><circle cx="10" cy="6" r=".5" /><path d="M15 12l1.2 .4M22 15l1.1 -.5M4 18l1 .5M18 5l1 .3" stroke="#0E140B" strokeOpacity=".36" strokeWidth=".7" /><circle cx="6" cy="9" r=".5" /><circle cx="12" cy="17" r=".45" /></g>
            </pattern>
          </defs>
          {/* The strap, from shoulder to shoulder behind the case. */}
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={STRAP} stroke="#12140B" strokeWidth="34" />
            <path d={STRAP} stroke="#55532E" strokeWidth="31" />
            <path d={STRAP} stroke="#76723F" strokeWidth="28.4" />
            <path d={STRAP} stroke="#D2C18F" strokeWidth="22.4" />
            <path d={STRAP} stroke="#6C693E" strokeWidth="18.8" />
          </g>
          {/* The aerial and the two knobs. */}
          <g transform="translate(47.6 20) rotate(-6.4)">
            <rect x="-6" y="0" width="12" height="38" fill={`url(#${id}-rod)`} />
            <ellipse rx="6" ry="3.6" fill="#2C3427" />
            <path d="M-11 34.6H12.6L13.4 60H-9.4Z" fill={`url(#${id}-rod)`} />
            {[38.4, 42.6, 46.8, 51, 55.2].map((y) => <path key={y} d={`M-10.8 ${y}Q1 ${y + 2.4} 13 ${y}`} fill="none" stroke="#0A0D08" strokeWidth="1.8" />)}
          </g>
          <path d="M40.4 82.6L71 79V89.4H40.4Z" fill={`url(#${id}-foot)`} />
          {[166, 212].map((x) => (
            <g key={x}>
              <path d={`M${x - 18.2} 86H${x + 18.2}V89.6H${x - 18.2}Z`} fill="#C08D3E" />
              <path d={`M${x - 17} 70V86H${x + 17}V70Z`} fill="#11160E" />
              {[-14, -10.6, -7, -3.2, 0.2, 3.4, 7, 10.4, 13.8].map((d, k) => <path key={d} d={`M${x + d} 71V85.6`} stroke={k > 2 && k < 6 ? "#7A826A" : "#2F372A"} strokeWidth="1.9" />)}
              <ellipse cx={x} cy="70" rx="17" ry="3.4" fill="#434A39" />
            </g>
          ))}
          {[[10.6, 20.6], [249.3, 259.3]].map(([x0, x1]) => (
            <g key={x0}>
              <path d={`M${x0! + 2.4} 148H${x1}V232H${x0! + 2.4}Z`} fill="#1B2116" />
              <path d={`M${x0! < 100 ? x0! + 0.8 : x1! - 0.8} 157.6V223.4`} stroke="#8A6E3C" strokeWidth="1.8" />
              {Array.from({ length: 14 }, (_, k) => <path key={k} d={`M${x0} ${159.4 + k * 4.8}H${x1}`} stroke="#7F6C40" strokeWidth="2.7" />)}
            </g>
          ))}
          <path d={CASE} fill="#12170E" />
          <path d={PANEL} fill={`url(#${id}-case)`} />
          <path d={PANEL} fill={`url(#${id}-grain)`} stroke="#A2A673" strokeOpacity=".8" strokeWidth="2.2" />
          {[0, 1].map((side) => (
            <g key={side} transform={side ? "translate(269.8 0) scale(-1 1)" : undefined}>
              <path d={CORNER[0]} fill={`url(#${id}-brass)`} stroke="#1E1408" strokeWidth="1.4" />
              <path d="M67 94.4H39.4L25.6 108.4V136.6" fill="none" stroke="#FFE6A8" strokeWidth="1.7" strokeLinecap="round" />
              <path d={CORNER[1]} fill={`url(#${id}-brass2)`} stroke="#1E1408" strokeWidth="1.4" />
              <path d="M66 411.6H39.2L25.4 397V371" fill="none" stroke="#FFDC98" strokeWidth="1.6" strokeLinecap="round" />
            </g>
          ))}
          {screw(35, 104)}{screw(234.8, 104)}{screw(35, 403)}{screw(234.8, 403)}
          <path d={SCREEN} fill="#1A2013" stroke="#10150C" strokeWidth="1.6" />
          <path d="M44.4 118.6H175.4L183 126.2V170.8L175.4 178.4H44.4L36.8 170.8V126.2Z" fill="none" stroke="#87905F" strokeWidth="1.7" />
          <path d={GLASS} fill={`url(#${id}-glass)`} stroke="#070B06" strokeWidth="3.4" />
          <path d="M42 147L178 128.4V130L173 123.6H47L41.6 129Z" fill="#fff" fillOpacity=".045" />
          <g stroke="#6C7A50" strokeWidth="1.6">
            {[134.7, 142, 149.3, 156.6, 163.7].map((y) => <path key={y} d={`M46.4 ${y}H53.8M166.8 ${y}H174`} />)}
          </g>
          <g transform="translate(207 149.7)">
            <circle r="22.6" fill="#12170E" />
            <circle r="18.6" fill="none" stroke="#7E7F62" strokeWidth="4.4" strokeDasharray="1.7 3.17" />
            <circle r="15" fill="#2F3A24" stroke="#12170E" strokeWidth="1" />
            <path d="M.4 -5.4L6.6 -15.6" stroke="#FAE08C" strokeWidth="3.2" strokeLinecap="round" />
          </g>
          <path d="M41 186H161M41 190.1H161M41 194.2H161M41 198.3H161" stroke="#12180D" strokeWidth="2.6" />
          {Array.from({ length: LAMPS }, (_, k) => {
            const x = 184.6 + k * 14, on = k < lamps;
            return (
              <g key={k}>
                {on ? <circle cx={x} cy="190.4" r="17" fill={`url(#${id}-lamp)`} /> : null}
                <path d={`M${x} 183.6L${x + 6.8} 190.4L${x} 197.2L${x - 6.8} 190.4Z`} fill={on ? "#3E8E9C" : "#4A5438"} />
                <path d={`M${x} 185.6L${x + 4.8} 190.4L${x} 195.2L${x - 4.8} 190.4Z`} fill={on ? "#D2FBFF" : "#151C11"} />
              </g>
            );
          })}
          {gauges.map((part, k) => {
            const y = 207.6 + k * 43, lit = Math.round(((part.value ?? 0) / (part.max || 1)) * TICKS);
            const plate = (d: number) => `M${39 + d * 0.6} ${y + d}H${230 - d * 0.6}L${235 - d} ${y + 5 + d * 0.6}V${y + 35 - d * 0.6}L${230 - d * 0.6} ${y + 40 - d}H${39 + d * 0.6}L${34 + d} ${y + 35 - d * 0.6}V${y + 5 + d * 0.6}Z`;
            return (
              <g key={part.name}>
                <path d={plate(0)} fill="#0E130B" />
                <path d={plate(1.4)} fill="#181F15" stroke="#7D7B4E" strokeWidth="1.3" />
                <path d={`M179 ${y + 3.4}H228L231.6 ${y + 7}V${y + 33}L228 ${y + 36.6}H179Z`} fill={`url(#${id}-cell)`} />
                <text x="45" y={y + 17.6} className="op-box__name">{NAMES[part.name] ?? part.name}</text>
                {Array.from({ length: TICKS }, (_, t) => (
                  <rect key={t} x={45 + t * 5.02} y={y + 24} width="3.7" height={t % 6 === 0 ? 11.4 : 8} fill={t < lit ? "#FFCB66" : "#454C38"} />
                ))}
                <text x="205.3" y={y + 28} textAnchor="middle" className="op-box__part">{part.shown ?? ""}</text>
              </g>
            );
          })}
          {figure ? (
            <g textAnchor="middle" className="op-box__score" transform="translate(110 0) scale(.8 1) translate(-110 0)" fill={`url(#${id}-digit)`}>
              {[...score].map((d, k) => {
                const x = 110 + (k - (score.length - 1) / 2) * DIGIT, deep = d === "4" || d === "7";
                return (
                  <g key={k}>
                    <text x={x} y="165">{d}</text>
                    {d === "1" ? <path d={`M${x - 13} 150.4H${x + 14}`} stroke="#33471F" strokeWidth="2" /> : <path d={`M${x} 129.8V${d === "2" ? 168 : deep ? 139 : 136.6}M${x} ${deep ? 156 : 157}V168`} stroke="#33471F" strokeWidth="2.1" />}
                  </g>
                );
              })}
            </g>
          ) : (
            <text x="110" y="155" textAnchor="middle" className="op-box__part">{score}</text>
          )}
          <text x="134.6" y="357" textAnchor="middle" className="op-box__line" textLength={line.length > 30 ? 196 : undefined} lengthAdjust="spacingAndGlyphs">{line}</text>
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
