/**
 * Iron Wall's performance box (docs/design/signed-dec-2026/bastion/box): the field report, a riveted steel plate off the
 * tanks, its score stencilled in a recess, two gauges of ten, and the button bolted on below. The same plate for a win and
 * a loss. Values and behaviour are `usePerformanceBox`'s; this only draws them.
 */
import { useEffect, useState } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

const CREAM = "#FFF6DF";
const GOLD = "#FFD05F";
const TYPE = "'JetBrains Mono', ui-monospace, monospace";
const W = 332;
const H = 236;
/** The cast steel's grain: one still tile of noise, drawn once by the browser as a picture. */
const GRAIN = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="4" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0.05  0 0 0 0 0.06  0 0 0 0 0.04  1.5 0 0 0 -0.52"/></filter><rect width="192" height="192" filter="url(#n)"/></svg>')}`;
/** The plate's outline: a cab on top, a corner cut away, the foot narrower than the body. */
const PLATE = "M4 28H45L60 4H162L180 23H310L327 40V160H299V214H57V179H4Z";
const SCREWS = [[15, 43], [315, 39], [15, 169], [315, 149], [71, 204], [285, 204]] as const;

function Screw({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${(x * 7) % 90})`}>
      <circle r="4.6" fill="#1C221B" />
      <circle r="3.7" fill="#D8D2C0" />
      <circle r="2.7" fill="#8D8A7C" />
      <rect x="-2.6" y="-0.6" width="5.2" height="1.2" fill="#2A2E27" />
    </g>
  );
}

/** The stored parts' names as the signed plate letters them. */
const LETTERED: Readonly<Record<string, string>> = { "Base health": "Base HP" };

export function BastionBox() {
  const box = usePerformanceBox();
  const [open, setOpen] = useState(box.still);
  useEffect(() => {
    const id = requestAnimationFrame(() => setOpen(true));
    return () => cancelAnimationFrame(id);
  }, []);
  const move = box.still ? "none" : "transform 420ms cubic-bezier(0.2, 1.25, 0.4, 1), opacity 160ms ease-out";
  const show = (delay: number) => ({ opacity: open ? 1 : 0, transition: box.still ? "none" : `opacity 200ms ease-out ${delay}ms` });
  const line = box.score.pending ? box.line : box.outcome.result === "win" ? "Five waves held" : "Wall breached";
  return (
    <div data-bastion-box="" className="max-[389px]:scale-[0.94]" style={{ position: "relative", width: W, height: H, color: CREAM, transform: open ? "none" : "scaleY(0.6)", opacity: open ? 1 : 0, transition: move }}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" style={{ position: "absolute", inset: 0, overflow: "visible", filter: "drop-shadow(0 7px 7px rgba(6,8,6,0.55))" }}>
        <defs>
          <linearGradient id="bastion-box-steel" x1="0" y1="0" x2="0.35" y2="1">
            <stop offset="0" stopColor="#585F4C" />
            <stop offset="0.45" stopColor="#47524A" />
            <stop offset="1" stopColor="#40473D" />
          </linearGradient>
          <pattern id="bastion-box-grain" width="96" height="96" patternUnits="userSpaceOnUse">
            <image href={GRAIN} width="96" height="96" />
          </pattern>
        </defs>
        <path d={PLATE} fill="none" stroke="#141A24" strokeWidth="7" strokeLinejoin="miter" />
        <path d={PLATE} fill="url(#bastion-box-steel)" stroke="#D9D3BC" strokeWidth="3" />
        <path d={PLATE} fill="none" stroke="#263025" strokeWidth="1.6" transform={`translate(${W / 2} ${H / 2 - 9}) scale(0.968 0.956) translate(${-W / 2} ${-H / 2 + 9})`} />
        {[52, 78, 119, 152, 188].map((y, i) => (
          <path key={y} d={`M${14 + ((i * 37) % 40)} ${y}h${120 + ((i * 53) % 90)}`} stroke={i % 2 ? "#E8E0C4" : "#1C241C"} strokeWidth="0.6" opacity="0.13" />
        ))}
        <path d="M29 60H158L168 70V125L158 135H29L19 125V70Z" fill="#18201B" />
        <path d={PLATE} fill="url(#bastion-box-grain)" />
        <path d="M29 60H158L168 70" fill="none" stroke="#0C120E" strokeWidth="1.6" />
        {[107, 247].map((x) => (
          <g key={x}>
            <rect x={x} y="166" width="12" height="32" rx="2.5" fill="#1B231C" />
            <Screw x={x + 6} y={178} />
          </g>
        ))}
        {SCREWS.map(([x, y]) => (
          <Screw key={`${x},${y}`} x={x} y={y} />
        ))}
      </svg>
      <div style={{ position: "absolute", left: 19, width: 149, top: 30, textAlign: "center", font: `700 14px/18px ${TYPE}`, letterSpacing: "0.02em", ...show(120) }}>FIELD REPORT</div>
      <strong
        data-box-score=""
        style={{
          position: "absolute", left: 19, width: 149, top: 60, height: 75, display: "grid", placeItems: "center", textAlign: "center",
          fontWeight: 900, fontStretch: "104%", fontVariantNumeric: "tabular-nums", letterSpacing: "0.01em", ...show(120),
          ...(box.score.pending ? { fontSize: 18, lineHeight: "22px", padding: "0 8px" } : { fontSize: 62, lineHeight: "75px", WebkitMaskImage: STENCIL, maskImage: STENCIL }),
        }}
      >
        {box.score.text}
      </strong>
      <p style={{ position: "absolute", left: 19, width: 149, top: 146, margin: 0, textAlign: "center", fontWeight: 700, fontSize: 16, lineHeight: "20px", minHeight: 20, ...show(260) }}>{line}</p>
      {box.parts.map((part, i) => {
        const full = part.value !== null && part.shown !== null && part.max ? Math.max(0, Math.min(10, Math.round((part.shown / part.max) * 10))) : 0;
        return (
          <div key={part.name} style={{ position: "absolute", left: 187, width: 114, top: 40 + i * 61 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", height: 25, ...show(180) }}>
              <span style={{ fontWeight: 700, fontSize: 14.5 }}>{LETTERED[part.name] ?? part.name}</span>
              <span style={{ font: `700 21px/25px ${TYPE}`, color: GOLD }}>{part.shown ?? ""}</span>
            </div>
            <div aria-hidden="true" style={{ display: "grid", gridTemplateColumns: "repeat(10, 1fr)", gap: 2, marginTop: 2 }}>
              {Array.from({ length: 10 }, (_, n) => (
                <span key={n} style={{ height: 15, background: n < full ? GOLD : "#202921" }} />
              ))}
            </div>
          </div>
        );
      })}
      <button
        type="button"
        onClick={box.button.onPress}
        style={{
          position: "absolute", left: 101, top: 191, width: 164, height: 44, padding: 0, border: 0, borderRadius: 6, cursor: "pointer", touchAction: "manipulation",
          background: "linear-gradient(#FFC04F, #F7A52E)", boxShadow: "0 0 0 1.5px #3A2415, 0 7px 0 1px #3A2415", color: "#14182A", fontFamily: "inherit", fontWeight: 800, fontSize: 18,
        }}
      >
        {[9, 146].map((x) => (
          <span key={x} aria-hidden="true" style={{ position: "absolute", left: x, top: 7, width: 9, height: 28, background: "repeating-linear-gradient(90deg, #B4661F 0 1.4px, transparent 1.4px 3.8px)" }} />
        ))}
        <span style={show(300)}>{box.button.label}</span>
      </button>
    </div>
  );
}
/** The stencil's bridges, cut through the figures. */
const STENCIL = "repeating-linear-gradient(90deg, #000 0 16px, transparent 16px 17px)";
