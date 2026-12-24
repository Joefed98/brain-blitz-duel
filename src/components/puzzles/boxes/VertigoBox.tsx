/**
 * Vertigo's performance box (docs/design/signed-dec-2026/vertigo/box): the finish gate in stone. The score is cut in its
 * keystone, the two parts hang on its piers, and the button is the stone at its foot. It opens out from a closed gate. The
 * same gate for a win and a loss. Values and behaviour are `usePerformanceBox`'s; this only draws them.
 */
import { useEffect, useState } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

const W = 342;
const H = 352;
const INK = "#22383A";
const CREAM = "#FFF6E0";
const GOLD = "#FFCF5C";
/** The arch: thirteen stones between two circles about its centre. */
const C = { x: 171, y: 177, r0: 104, r1: 169, from: 191.6, step: 156.8 / 13 };
const at = (deg: number, r: number) => `${(C.x + Math.cos((deg * Math.PI) / 180) * r).toFixed(1)} ${(C.y + Math.sin((deg * Math.PI) / 180) * r).toFixed(1)}`;
const STONES = Array.from({ length: 13 }, (_, i) => {
  const a = C.from + i * C.step + 0.35;
  const b = C.from + (i + 1) * C.step - 0.35;
  const mid = ((a + b) / 2) * (Math.PI / 180);
  return { d: `M${at(a, C.r1)}L${at(b, C.r1)}L${at(b, C.r0)}L${at(a, C.r0)}Z`, lamp: i < 5 || i > 7 ? { x: C.x + Math.cos(mid) * 138, y: C.y + Math.sin(mid) * 138 } : null };
});
const PIERS = [12, 249] as const;
/** The two dark plates the parts stand on. */
const PLATES = [9, 246] as const;
const eight = (x: number, y: number, w: number, h: number, c: number) => `M${x + c} ${y}H${x + w - c}L${x + w} ${y + c}V${y + h - c}L${x + w - c} ${y + h}H${x + c}L${x} ${y + h - c}V${y + c}Z`;
const LINES = { edge: "Rolled off the edge", clock: "Gate closed" } as const;

export function VertigoBox() {
  const box = usePerformanceBox();
  const [open, setOpen] = useState(box.still);
  useEffect(() => {
    const id = requestAnimationFrame(() => setOpen(true));
    return () => cancelAnimationFrame(id);
  }, []);
  const end = box.outcome;
  const won = end.result === "win";
  const line = box.score.pending ? box.line : won ? "Gate crossed" : end.cause === "edge" ? LINES.edge : LINES.clock;
  const show = (delay: number) => ({ opacity: open ? 1 : 0, transition: box.still ? "none" : `opacity 220ms ease-out ${delay}ms` });
  return (
    <div data-vertigo-box="" className="max-[389px]:scale-[0.94]" style={{ position: "relative", top: 5, width: W, height: H, textAlign: "center" }}>
      <svg
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        aria-hidden="true"
        style={{
          position: "absolute", inset: 0, overflow: "visible", filter: "drop-shadow(0 5px 7px rgba(8,18,20,0.55))", transform: open ? "none" : "scaleX(0.3)", opacity: open ? 1 : 0,
          transition: box.still ? "none" : "transform 620ms cubic-bezier(0.25, 0.9, 0.3, 1), opacity 140ms ease-out",
        }}
      >
        <defs>
          <linearGradient id="vertigo-box-light" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#F6E9C6" />
            <stop offset="1" stopColor="#D9C08E" />
          </linearGradient>
          <linearGradient id="vertigo-box-dark" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#D8BC8A" />
            <stop offset="1" stopColor="#B08E5E" />
          </linearGradient>
          <linearGradient id="vertigo-box-plate" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2F4A4A" />
            <stop offset="1" stopColor="#1F3336" />
          </linearGradient>
          <linearGradient id="vertigo-box-key" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFF9E6" />
            <stop offset="1" stopColor="#F0DDB0" />
          </linearGradient>
        </defs>
        {PIERS.map((x) => (
          <g key={x}>
            <rect x={x} y="119" width="81" height="178" fill="#8D7551" />
            <path d={eight(x + 2, 126, 77, 28, 4)} fill="url(#vertigo-box-light)" />
            <path d={eight(x + 1, 243, 79, 28, 4)} fill="url(#vertigo-box-light)" />
            <path d={eight(x - 9, 266, 98, 32, 5)} fill="#A98B5D" />
            <path d={eight(x - 9, 266, 98, 27, 5)} fill="url(#vertigo-box-light)" />
          </g>
        ))}
        {STONES.map((s, i) => (
          <path key={i} d={s.d} fill={`url(#vertigo-box-${i % 2 ? "light" : "dark"})`} stroke="#5C4A30" strokeWidth="0.9" strokeLinejoin="round" />
        ))}
        {STONES.map((s, i) =>
          s.lamp ? (
            <g key={i}>
              <circle cx={s.lamp.x} cy={s.lamp.y} r="8.2" fill={INK} />
              <circle cx={s.lamp.x} cy={s.lamp.y} r="5.8" fill="#F7B93A" />
              <circle cx={s.lamp.x} cy={s.lamp.y} r="3.2" fill="#FFF7D6" />
            </g>
          ) : null,
        )}
        <path d="M80 22H262L237 123H105Z" fill="url(#vertigo-box-key)" stroke="#A8752F" strokeWidth="2.2" strokeLinejoin="round" />
        {PLATES.map((x) => (
          <path key={x} d={eight(x, 156, 87, 83, 10)} fill="url(#vertigo-box-plate)" stroke="#B07C3A" strokeWidth="2.6" />
        ))}
        <path d="M33 253H309L299 292H43Z" fill="url(#vertigo-box-plate)" stroke="#16262A" strokeWidth="1" />
        {[61, 275].map((x) => (
          <path key={x} d={`M${x - 4} 260.5h8v8h8v8h-8v8h-8v-8h-8v-8h8zM${x - 4} 268.5v8h8v-8z`} fill={CREAM} fillRule="evenodd" />
        ))}
        <path d="M103 297H239L261 347H81Z" fill="url(#vertigo-box-key)" stroke="#6E5836" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M112 307L102 338M230 307L240 338" stroke="#C99A45" strokeWidth="2.6" />
      </svg>
      <strong
        data-box-score=""
        style={{
          position: "absolute", left: 96, width: 150, top: 30, height: 84, display: "grid", placeItems: "center", color: INK, fontWeight: 900, fontVariantNumeric: "tabular-nums",
          fontSize: box.score.pending ? 20 : 62, lineHeight: box.score.pending ? "24px" : "70px", ...show(300),
        }}
      >
        {box.score.text}
      </strong>
      {box.parts.map((part, i) => {
        const x = PLATES[i];
        return x === undefined ? null : (
          <div key={part.name} style={{ position: "absolute", left: x + 3, width: 81, top: 169, ...show(380) }}>
            <div style={{ color: GOLD, fontWeight: 800, fontSize: 27, lineHeight: "32px", fontVariantNumeric: "tabular-nums" }}>{part.shown ?? "–"}</div>
            <div style={{ color: CREAM, fontWeight: 700, fontSize: 14, lineHeight: "19px" }}>{i === 0 ? (won ? "Finish" : "Progress") : part.name}</div>
          </div>
        );
      })}
      <p style={{ position: "absolute", left: 82, width: 178, top: 262, margin: 0, color: CREAM, fontWeight: 700, fontSize: 15, lineHeight: "20px", minHeight: 20, ...show(700) }}>{line}</p>
      <button
        type="button"
        onClick={box.button.onPress}
        style={{ position: "absolute", left: 92, top: 297, width: 158, height: 50, padding: 0, border: 0, background: "none", cursor: "pointer", touchAction: "manipulation", color: INK, fontFamily: "inherit", fontWeight: 800, fontSize: 18 }}
      >
        <span style={show(700)}>{box.button.label}</span>
      </button>
    </div>
  );
}
