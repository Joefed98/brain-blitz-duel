/**
 * Roofbound's performance box (docs/design/signed-dec-2026/flip/box): four slabs of obsidian risen out of the melt, their
 * broken edges still white hot. The score stands on the top one, the two parts on the ones it broke from, and the button is
 * set in the lowest. The same slabs for a win and a loss. Values and behaviour are `usePerformanceBox`'s; this only draws them.
 */
import { useEffect, useState } from "react";

import { CV } from "@/lib/arcade/flipCave";
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

const W = 334;
const H = 342;
const CREAM = "#FFFBD6";
const PALE = "#F7F1E6";
const GOLD = "#F4D35E";
const INK = "#241724";

type P = readonly [number, number];
const TOP: readonly P[] = [[80, 57], [146, 25], [182, 36], [241, 4], [308, 53], [291, 113], [251, 141], [231, 124], [205, 125], [155, 157], [145, 136], [83, 108]];
const LEFT: readonly P[] = [[55, 103], [145, 137], [154, 161], [164, 187], [126, 211], [68, 228], [45, 219], [6, 151]];
const RIGHT: readonly P[] = [[160, 169], [228, 126], [257, 148], [305, 123], [331, 190], [270, 234], [186, 221]];
const FOOT: readonly P[] = [[60, 232], [128, 212], [188, 227], [267, 235], [286, 272], [240, 324], [140, 334], [93, 291]];
const PLATE: readonly P[] = [[106, 277], [167, 267], [250, 274], [233, 306], [128, 313]];

const line = (p: readonly P[], close = true) => `M${p.map(([x, y]) => `${x} ${y}`).join("L")}${close ? "Z" : ""}`;
const hash = (n: number) => {
  let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** A broken edge still running with melt: a band along it, never the same width twice. */
function seam(p: readonly P[], wide: number, seed: number): string {
  const up: string[] = [];
  const down: string[] = [];
  let n = seed;
  for (let i = 0; i + 1 < p.length; i++) {
    const [ax, ay] = p[i]!;
    const [bx, by] = p[i + 1]!;
    const len = Math.hypot(bx - ax, by - ay);
    const steps = Math.max(2, Math.round(len / 6));
    for (let k = i ? 1 : 0; k <= steps; k++) {
      const t = k / steps;
      const end = i === 0 && k === 0 ? 0.3 : i + 2 === p.length && k === steps ? 0.3 : 1;
      const w = wide * (0.35 + 0.65 * hash(n++)) * end;
      const off = (hash(n++) - 0.5) * wide * 0.5;
      const x = ax + (bx - ax) * t;
      const y = ay + (by - ay) * t;
      const nx = -(by - ay) / len;
      const ny = (bx - ax) / len;
      up.push(`${(x + nx * (off + w)).toFixed(1)} ${(y + ny * (off + w)).toFixed(1)}`);
      down.unshift(`${(x + nx * (off - w)).toFixed(1)} ${(y + ny * (off - w)).toFixed(1)}`);
    }
  }
  return `M${up.join("L")}L${down.join("L")}Z`;
}
const EDGES: readonly (readonly P[])[] = [
  [[83, 108], [145, 136], [155, 157], [205, 125], [231, 124], [251, 141], [291, 113]],
  [[154, 161], [164, 187], [126, 211], [68, 228], [45, 219]],
  [[160, 169], [186, 221], [270, 234], [331, 190]],
  [[60, 232], [93, 291], [140, 334], [240, 324], [286, 272]],
];
const SEAMS = EDGES.map((e, i) => ({ glow: seam(e, 4.6, i * 400 + 7), white: seam(e, 2.7, i * 400 + 7) }));
const CRACKS = "M84 64L94 74L96 86L92 98L86 110M92 98L106 104L112 112M241 4L247 20L263 30L259 40M153 38L160 34L176 36M170 122L172 132L190 134M280 100L288 108M55 103L54 118L37 133L38 144M54 118L71 135L69 142M70 199L80 211L92 215M304 126L302 142L293 152M228 128L224 142L212 152M60 234L82 240L83 256M92 226L94 238M264 252L264 260L259 270M144 326L150 318L162 316M92 262L104 268";
const FACETS = [[[80, 57], [96, 88], [83, 108]], [[241, 4], [263, 32], [300, 50], [308, 53]], [[146, 25], [182, 36], [160, 40]], [[305, 123], [331, 190], [306, 166]], [[60, 232], [83, 240], [93, 291]], [[140, 334], [190, 314], [240, 324]], [[45, 219], [22, 178], [48, 200]]] as const;

/** The stone's grain: one small tile, drawn once. */
const GRAIN = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="9" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0.86  0 0 0 0 0.66  0 0 0 0 0.74  0 0.9 0 0 -0.36"/></filter><rect width="192" height="192" filter="url(#n)"/></svg>')}`;
/** Sparks off the melt, risen with the slabs: where each ends up, how far it came, its size. */
const EMBERS = Array.from({ length: 26 }, (_, i) => {
  const a = hash(i * 7 + 3) * Math.PI * 2;
  return { x: W / 2 + Math.cos(a) * (150 + 46 * hash(i * 11)), y: H / 2 - 10 + Math.sin(a) * (150 + 40 * hash(i * 13)), from: 30 + 70 * hash(i * 17), r: 1 + 1.7 * hash(i * 19), lean: 60 * hash(i * 23) - 30, hot: hash(i * 29) > 0.5 };
});

export function FlipBox() {
  const box = usePerformanceBox();
  const [up, setUp] = useState(box.still);
  useEffect(() => {
    const id = requestAnimationFrame(() => setUp(true));
    return () => cancelAnimationFrame(id);
  }, []);
  const won = box.outcome.result === "win";
  const gates = box.parts[0];
  const all = !!gates && gates.value !== null && gates.value === gates.max;
  // The lava sprint (flipRev 19): how it ended in its own line, under its own two parts.
  const sprint = gates?.name === "Distance";
  const words = box.score.pending || sprint ? box.line : won ? (all ? "All gates cleared" : "Through the cave") : "The cave won this one";
  // The part's maximum is every gate clean (flipCave.ts: four points each on flipRev 16, three on 17), so the stored part
  // says how many there were.
  const each = gates?.name === "Clean gates" && gates.max ? gates.max / CV.gates : CV.clean;
  const count = gates?.value != null && gates.value % each === 0 ? gates.value / each : null;
  const cleared = count === null ? "Clean gates" : count === 1 ? "1 clean gate" : `${count} clean gates`;
  const rise = "900ms cubic-bezier(0.3, 0.7, 0.3, 1)";
  const show = { opacity: up ? 1 : 0, transition: box.still ? "none" : "opacity 220ms ease-out 760ms" };
  const text = { position: "absolute", textAlign: "center" } as const;
  return (
    <div data-flip-box="" className="max-[389px]:scale-[0.94]" style={{ position: "relative", top: 10, width: W, height: H }}>
      <div style={{ position: "absolute", inset: 0, clipPath: up ? "inset(-40px -40px -40px -40px)" : `inset(${H}px -40px -40px -40px)`, transition: box.still ? "none" : `clip-path ${rise}` }}>
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" style={{ position: "absolute", inset: 0, overflow: "visible", filter: "drop-shadow(0 0 3px #FF5A20) drop-shadow(0 0 8px #FF3E12) drop-shadow(0 0 20px rgba(255,48,10,0.9))" }}>
          <defs>
            <linearGradient id="flip-box-stone" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#2F2130" />
              <stop offset="1" stopColor="#1C121D" />
            </linearGradient>
            <linearGradient id="flip-box-plate" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#FFE27A" />
              <stop offset="1" stopColor="#F2BE48" />
            </linearGradient>
            <linearGradient id="flip-box-melt" gradientUnits="userSpaceOnUse" x1="126" y1="235" x2="291" y2="105">
              <stop offset="0" stopColor="#FFE2A8" />
              <stop offset="0.25" stopColor="#FFB070" />
              <stop offset="0.5" stopColor="#F08A5A" />
              <stop offset="0.75" stopColor="#FF7A34" />
              <stop offset="1" stopColor="#E0461A" />
            </linearGradient>
            <pattern id="flip-box-grain" width="96" height="96" patternUnits="userSpaceOnUse">
              <image href={GRAIN} width="96" height="96" />
            </pattern>
          </defs>
          {/* The melt showing between them. */}
          <path d="M145 136L154 161L164 187L126 211L188 227L270 234L186 221L160 169L228 126L251 141L257 148L291 113L231 124L205 125L155 157Z" fill="url(#flip-box-melt)" />
          {[TOP, LEFT, RIGHT, FOOT].map((p, i) => (
            <path key={i} d={line(p)} fill="url(#flip-box-stone)" stroke="#FF5A1C" strokeWidth="4" strokeLinejoin="round" />
          ))}
          {FACETS.map((p, i) => (
            <path key={i} d={line(p)} fill={i % 2 ? "rgba(255,120,80,0.2)" : "rgba(255,150,130,0.13)"} />
          ))}
          <path d={[TOP, LEFT, RIGHT, FOOT].map((p) => line(p)).join("")} fill="url(#flip-box-grain)" opacity="0.5" />
          <path d={CRACKS} fill="none" stroke="#FF8A3A" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" />
          {[TOP, LEFT, RIGHT, FOOT].map((p, i) => (
            <path key={i} d={line(p)} fill="none" stroke="#FFC27A" strokeWidth="1.2" strokeLinejoin="round" />
          ))}
          {SEAMS.map((s, i) => (
            <g key={i}>
              <path d={s.glow} fill="#FF8A34" />
              <path d={s.white} fill="#FFF3D2" />
            </g>
          ))}
          <path d={line(PLATE)} fill="url(#flip-box-plate)" />
          <path d="M106 277L167 267L250 274L166 281Z" fill="rgba(255,248,200,0.4)" />
          {EMBERS.map((e, i) => (
            <rect
              key={i} x={-e.r / 2} y={-e.r} width={e.r} height={e.r * 2.2} rx={e.r / 2} fill={e.hot ? "#FFE2A0" : "#FF9A3A"}
              style={{ transform: `translate(${e.x.toFixed(1)}px, ${(e.y + (up ? 0 : e.from)).toFixed(1)}px) rotate(${e.lean.toFixed(0)}deg)`, opacity: up ? 0.95 : 0, transition: box.still ? "none" : "transform 1600ms cubic-bezier(0.2, 0.7, 0.3, 1), opacity 500ms ease-out 300ms" }}
            />
          ))}
        </svg>
        <strong
          data-box-score=""
          style={{
            ...text, left: 126, width: 168, top: 44, height: 78, display: "grid", placeItems: "center", color: CREAM, fontWeight: 900, fontStretch: "78%", fontVariantNumeric: "tabular-nums", transform: "skewX(-9deg)", letterSpacing: "-0.02em",
            fontSize: box.score.pending ? 20 : 74, lineHeight: box.score.pending ? "24px" : "78px", textShadow: box.score.pending ? "none" : "0 1px 0 #F08A2C, 0 2px 0 #E8702A, 0 4px 0 #C04A1C",
          }}
        >
          {box.score.text}
        </strong>
        {box.parts.slice(0, 2).map((part, i) => (
          <div key={part.name} style={{ ...text, left: i ? 178 : 18, width: 134, top: i ? 156 : 145 }}>
            <div style={{ color: GOLD, fontWeight: 800, fontSize: 29, lineHeight: "34px", fontVariantNumeric: "tabular-nums" }}>{part.shown ?? "–"}</div>
            <div style={{ color: PALE, fontWeight: 700, fontSize: 14, lineHeight: "18px" }}>{sprint ? part.name : i ? "Hard passages" : cleared}</div>
          </div>
        ))}
        <p style={{ ...text, left: 82, width: 186, top: 240, margin: 0, color: PALE, fontWeight: 700, fontSize: 15, lineHeight: "20px", minHeight: 20, ...show }}>{words}</p>
        <button
          type="button"
          onClick={box.button.onPress}
          style={{ position: "absolute", left: 92, top: 264, width: 172, height: 52, padding: 0, border: 0, background: "none", cursor: "pointer", touchAction: "manipulation", color: INK, fontFamily: "inherit", fontWeight: 800, fontSize: 18 }}
        >
          <span style={show}>{box.button.label}</span>
        </button>
      </div>
      {box.still ? null : (
        // The melt they rise out of: its surface goes up with them, and is gone.
        <svg width={W} height="46" viewBox={`0 0 ${W} 46`} aria-hidden="true" style={{ position: "absolute", left: 0, top: -24, overflow: "visible", pointerEvents: "none", transform: up ? "none" : `translateY(${H}px)`, opacity: up ? 0 : 1, transition: `transform ${rise}, opacity 260ms ease-in 520ms`, filter: "drop-shadow(0 0 8px #FF5A1C)" }}>
          <path d="M10 26C50 12 84 14 118 26S186 40 222 24S290 14 326 28L318 36C286 26 256 28 224 36S156 46 118 38S52 28 16 36Z" fill="#FFB03A" />
          <path d="M20 28C54 18 84 20 118 30S186 42 222 29S286 20 318 31" fill="none" stroke="#FFF3D2" strokeWidth="3" strokeLinecap="round" />
        </svg>
      )}
    </div>
  );
}
