/**
 * Fission's performance box (signed December 2026: docs/design/signed-dec-2026/burst/box): an atom. Its core carries the
 * score, three electrons ride out on their orbits with the parts as it counts, then the plate and the gold button drop
 * in under it. Every figure comes from `usePerformanceBox()`.
 */
import { usePerformanceBox } from "../performanceBox";
import { BURST_BOX_INK } from "./boxInk.data";
import { boxCount, useBoxOpen } from "./boxKit";

const { LINE, SHELL, CORE, CORE_EDGE, ELECTRON, ELECTRON_DEEP, OFF, GOLD, GOLD_DEEP, PLATE, WHITE, NIGHT, SHADOW } = BURST_BOX_INK;
const W = 322;
const H = 326;
/** The core's middle, and where each electron ends up. */
const CX = 161;
const CY = 154;
const HOMES = [[161, 48], [47, 196], [276, 196]] as const;
const R = 46;

/** The three orbits the shell is made of, by their tilt when it stands still. */
const ORBITS = [90, 28, 152] as const;

/** An electron's gauge: a ring open at the bottom, `share` of it lit. */
function gauge(share: number): string {
  const a0 = (130 * Math.PI) / 180;
  const a1 = a0 + ((280 * Math.PI) / 180) * share;
  const r = 40;
  const at = (a: number) => `${(R + Math.cos(a) * r).toFixed(2)} ${(R + Math.sin(a) * r).toFixed(2)}`;
  return `M${at(a0)}A${r} ${r} 0 ${share * 280 > 180 ? 1 : 0} 1 ${at(a1)}`;
}

export function BurstBox() {
  const box = usePerformanceBox();
  const open = useBoxOpen(box);
  const count = boxCount(box);
  const waiting = box.score.value === null;
  // The electrons ride out over the first half of the count.
  const out = open ? 1 : 0.42 + 0.58 * Math.min(1, count * 1.7);
  const grown = open || count > 0.12;
  const drop = box.still ? "none" : "transform 300ms cubic-bezier(0.2, 0.9, 0.3, 1), opacity 160ms";
  return (
    <div className="relative select-none" style={{ width: W, height: H, filter: `drop-shadow(0 8px 14px ${SHADOW})` }}>
      <svg className="absolute inset-0" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        <defs>
          <radialGradient id="burst-box-core"><stop offset="0" stopColor={CORE} /><stop offset="1" stopColor={CORE_EDGE} /></radialGradient>
        </defs>
        <g transform={`translate(${CX} ${CY}) scale(${out}) translate(${-CX} ${-CY})`}>
          {ORBITS.map((tilt) => (
            <ellipse key={tilt} cx={CX} cy={CY} rx="142" ry="54" transform={`rotate(${(tilt + (open ? 0 : (1 - count) * 100)).toFixed(1)} ${CX} ${CY})`} fill={SHELL} stroke={LINE} strokeWidth="2" />
          ))}
        </g>
        <circle cx={CX} cy={CY} r={waiting || !grown ? 40 : 40 + 31 * Math.min(1, count * 1.7 + (open ? 1 : 0))} fill="url(#burst-box-core)" stroke={LINE} strokeWidth="2" />
      </svg>
      <p
        className="absolute text-center"
        style={{ left: CX - 70, top: CY - 42, width: 140, height: 60, lineHeight: "60px", color: WHITE, fontWeight: 800, fontStyle: "italic", fontStretch: "75%", fontVariantNumeric: "tabular-nums", letterSpacing: "-0.02em", fontSize: waiting ? 19 : 56, transform: grown || waiting ? "none" : "scale(0.55) translateY(20px)" }}
      >
        {box.score.text}
      </p>
      {box.parts.slice(0, 3).map((part, i) => {
        const [hx, hy] = HOMES[i]!;
        const x = CX + (hx - CX) * out;
        const y = CY + (hy - CY) * out;
        const share = part.shown !== null && part.max ? Math.min(1, part.shown / part.max) : 0;
        return (
          <div key={part.name} className="absolute" style={{ left: x - R, top: y - R, width: R * 2, height: R * 2, transform: grown ? "none" : "scale(0.55)" }}>
            <svg className="absolute inset-0" width={R * 2} height={R * 2} viewBox={`0 0 ${R * 2} ${R * 2}`} aria-hidden="true">
              <defs><linearGradient id="burst-box-electron" x2="0" y2="1"><stop offset="0" stopColor={ELECTRON} /><stop offset="1" stopColor={ELECTRON_DEEP} /></linearGradient></defs>
              <circle cx={R} cy={R} r={R - 1.5} fill="url(#burst-box-electron)" stroke={LINE} strokeWidth="2" />
              <path d={gauge(1)} fill="none" stroke={OFF} strokeWidth="4" />
              {share > 0 ? <path d={gauge(share)} fill="none" stroke={LINE} strokeWidth="4" /> : null}
            </svg>
            {grown ? (
              <div className="absolute inset-0 flex flex-col items-center text-center" style={{ paddingTop: 23 }}>
                <span style={{ color: GOLD, fontSize: 24, lineHeight: "24px", fontWeight: 700, fontStretch: "80%", fontVariantNumeric: "tabular-nums", minHeight: 24 }}>{part.shown ?? ""}</span>
                <span style={{ color: WHITE, fontSize: 12, lineHeight: "13px", fontWeight: 800, fontStretch: "88%", textTransform: "uppercase", width: 72 }}>{part.name}</span>
              </div>
            ) : null}
          </div>
        );
      })}
      <div className="absolute" style={{ left: 57, top: 242, width: 208, height: 84, opacity: open ? 1 : 0, transform: open ? "none" : "translateY(-26px)", transition: drop }} inert={!open}>
        <svg className="absolute inset-0" width={208} height={84} viewBox="0 0 208 84" aria-hidden="true">
          <path d="M18 1H190L207 18L190 35H18L1 18Z" fill={PLATE} stroke={LINE} strokeWidth="2" />
          <rect x="50" y="38" width="108" height="7" fill={GOLD_DEEP} />
          <rect x="23" y="75" width="162" height="8" fill={GOLD_DEEP} />
        </svg>
        <p className="absolute flex items-center justify-center text-center" style={{ left: 16, top: 2, width: 176, height: 33, color: LINE, fontSize: box.line.length > 22 ? 12 : 14, lineHeight: "14px", fontWeight: 800, textTransform: "uppercase", fontStretch: "92%" }}>{box.line}</p>
        <button
          type="button"
          onClick={box.button.onPress}
          // 46 px to press round the 38 px plate.
          className="absolute"
          style={{ left: 31, top: 37, width: 146, height: 46, padding: "4px 0" }}
        >
          <span className="flex h-full w-full items-center justify-center" style={{ background: GOLD, color: NIGHT, clipPath: "polygon(12px 0, calc(100% - 12px) 0, 100% 10px, 100% 28px, calc(100% - 7px) 100%, 7px 100%, 0 28px, 0 10px)", fontSize: 17, fontWeight: 700, textTransform: "uppercase" }}>
            {box.button.label}
          </span>
        </button>
      </div>
    </div>
  );
}
