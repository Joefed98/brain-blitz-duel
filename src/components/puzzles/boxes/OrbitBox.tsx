/**
 * Orbit's performance box (docs/design/signed-dec-2026/orbit/box): an orrery's dial. The score stands at its centre, the
 * two parts are worlds on their orbits, and the button is a segment of its foot. It comes in turned and swings level. The
 * same dial for a win and a loss. Values and behaviour are `usePerformanceBox`'s; this only draws them.
 */
import { useEffect, useState } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

const CREAM = "#FFF6DF";
const GOLD = "#F6C765";
const D = 328;
const C = D / 2;
const at = (deg: number, r: number) => ({ x: Math.round((C + Math.cos((deg * Math.PI) / 180) * r) * 10) / 10, y: Math.round((C + Math.sin((deg * Math.PI) / 180) * r) * 10) / 10 });
/** The button's segment of the dial: between two radii, 31 degrees either side of the foot. */
const FOOT = (() => {
  const [a, b, c, d] = [at(121, 121), at(59, 121), at(59, 83), at(121, 83)];
  return `M${a.x} ${a.y}A121 121 0 0 0 ${b.x} ${b.y}L${c.x} ${c.y}A83 83 0 0 1 ${d.x} ${d.y}Z`;
})();
const STARS = Array.from({ length: 44 }, (_, i) => ({ ...at((i * 137.5) % 360, 66 + Math.sqrt((i * 0.618) % 1) * 78), r: 0.55 + ((i * 7) % 5) * 0.12 }));
/** The face's grain, as the signed dial has it: one small tile, drawn once. */
const GRAIN = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="2" seed="7" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0.5  0 0 0 0 0.6  0 0 0 0 0.8  0.5 0 0 0 -0.21"/></filter><rect width="192" height="192" filter="url(#n)"/></svg>')}`;
const TICKS = Array.from({ length: 72 }, (_, i) => ({ a: at(i * 5, 146), b: at(i * 5, i % 6 ? 141 : 137.5), long: i % 6 === 0 }));

/** The two worlds the parts stand on. */
const DISCS = [
  { x: 72, y: 110, edge: "#8FF0E0", low: "#143E44", face: "#1C4C4E" },
  { x: 256, y: 193, edge: "#D3B4FF", low: "#2B2049", face: "#3A2A50" },
] as const;

export function OrbitBox() {
  const box = usePerformanceBox();
  const [open, setOpen] = useState(box.still);
  useEffect(() => {
    const id = requestAnimationFrame(() => setOpen(true));
    return () => cancelAnimationFrame(id);
  }, []);
  const won = box.outcome.result === "win";
  const swing = box.still ? "none" : "transform 1100ms cubic-bezier(0.3, 0.9, 0.3, 1), opacity 200ms ease-out";
  const show = (delay: number) => ({ opacity: open ? 1 : 0, transition: box.still ? "none" : `opacity 220ms ease-out ${delay}ms` });
  const line = box.score.pending ? box.line : won ? "Sun reached" : "Short of the sun";
  return (
    <div data-orbit-box="" className="max-[389px]:scale-[0.94]" style={{ position: "relative", top: 8, width: D, height: D, color: CREAM, textAlign: "center", transform: open ? "none" : "rotate(-19deg)", opacity: open ? 1 : 0, transition: swing }}>
      <svg width={D} height={D} viewBox={`0 0 ${D} ${D}`} aria-hidden="true" style={{ position: "absolute", inset: 0, overflow: "visible", filter: "drop-shadow(0 6px 9px rgba(2,3,12,0.6))" }}>
        <defs>
          <linearGradient id="orbit-box-face" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1B1C31" />
            <stop offset="0.42" stopColor="#0A152D" />
            <stop offset="1" stopColor="#0E2344" />
          </linearGradient>
          <radialGradient id="orbit-box-core">
            <stop offset="0" stopColor="#12254F" />
            <stop offset="1" stopColor="#0D1833" />
          </radialGradient>
          {DISCS.map((d, i) => (
            <linearGradient key={d.edge} id={`orbit-box-disc-${i}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={d.face} />
              <stop offset="1" stopColor={d.low} />
            </linearGradient>
          ))}
          <pattern id="orbit-box-grain" width="96" height="96" patternUnits="userSpaceOnUse">
            <image href={GRAIN} width="96" height="96" />
          </pattern>
        </defs>
        <circle cx={C} cy={C} r="164" fill="#141B2E" />
        <circle cx={C} cy={C} r="161" fill="none" stroke="#FFEDAE" strokeWidth="3" />
        <circle cx={C} cy={C} r="158" fill="none" stroke="#8A5438" strokeWidth="3" />
        <circle cx={C} cy={C} r="152" fill="url(#orbit-box-face)" stroke="#FFD765" strokeWidth="3" />
        {STARS.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#8FC4EC" opacity="0.8" />
        ))}
        {TICKS.map((t, i) => (
          <line key={i} x1={t.a.x} y1={t.a.y} x2={t.b.x} y2={t.b.y} stroke={GOLD} strokeWidth={t.long ? 1.6 : 1.1} opacity={t.long ? 1 : 0.85} />
        ))}
        <circle cx={C} cy={C} r="126" fill="none" stroke="#7E90BE" strokeWidth="1" opacity="0.7" />
        <circle cx={C} cy={C} r="84" fill="none" stroke="#7E90BE" strokeWidth="1" opacity="0.6" />
        <circle cx={C} cy={C - 16} r="65" fill="url(#orbit-box-core)" stroke="#3E4A70" strokeWidth="2.6" />
        <circle cx={C} cy={C} r="150" fill="url(#orbit-box-grain)" />
        {DISCS.map((d, i) => (
          <g key={d.edge}>
            <circle cx={d.x} cy={d.y + 1} r="40" fill="#050B1C" opacity="0.55" />
            <circle cx={d.x} cy={d.y} r="36.4" fill={`url(#orbit-box-disc-${i})`} stroke={d.edge} strokeWidth="2.8" />
          </g>
        ))}
        <path d={FOOT} fill="#9A5A2A" transform="translate(0 1.4)" />
        <path d={FOOT} fill="#F1C16C" />
        {[233, 356.5, 115].map((a) => {
          const p = at(a, 126);
          return <circle key={a} cx={p.x} cy={p.y} r="4.2" fill={GOLD} />;
        })}
      </svg>
      <div style={{ position: "absolute", left: C - 60, width: 120, top: 108, font: "inherit", fontWeight: 700, fontSize: 13, lineHeight: "18px", letterSpacing: "0.03em", color: GOLD, ...show(80) }}>ORBIT</div>
      <strong
        data-box-score=""
        style={{
          position: "absolute", left: C - 62, width: 124, top: 124, height: 60, display: "grid", placeItems: "center", fontWeight: 900, fontVariantNumeric: "tabular-nums",
          fontSize: box.score.pending ? 18 : 53, lineHeight: box.score.pending ? "22px" : "60px", ...show(80),
        }}
      >
        {box.score.text}
      </strong>
      {box.parts.map((part, i) => {
        const disc = DISCS[i];
        return disc ? (
          <div key={part.name} style={{ position: "absolute", left: disc.x - 37, width: 74, top: disc.y - 24, ...show(140) }}>
            <div style={{ fontWeight: 800, fontSize: 24, lineHeight: "27px", fontVariantNumeric: "tabular-nums" }}>{part.shown ?? "–"}</div>
            <div style={{ fontWeight: 700, fontSize: 13, lineHeight: "16px" }}>{i === 0 ? (won ? "Finish" : "Progress") : part.name}</div>
          </div>
        ) : null;
      })}
      <p style={{ position: "absolute", left: C - 75, width: 150, top: 214, margin: 0, fontWeight: 700, fontSize: 15, lineHeight: "20px", minHeight: 20, color: GOLD, ...show(620) }}>{line}</p>
      <button
        type="button"
        onClick={box.button.onPress}
        style={{ position: "absolute", left: C - 62, top: 238, width: 124, height: 50, padding: 0, border: 0, background: "none", cursor: "pointer", touchAction: "manipulation", color: "#14182A", fontFamily: "inherit", fontWeight: 800, fontSize: 17 }}
      >
        <span style={show(620)}>{box.button.label}</span>
      </button>
    </div>
  );
}
