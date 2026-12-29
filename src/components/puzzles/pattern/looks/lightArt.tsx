/** Lightbender's December 2026 pieces, drawn in code (docs/build-dec-2026/, signed): each round its own centre, `r` px. */
import { memo } from "react";

import type { BeamDir, MirrorKind } from "@/lib/duel/types";

export type Way = readonly [number, number];
export const WAYS: Record<BeamDir, Way> = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
/** A piece drawn pointing down, turned the beam's way. */
const TURN: Record<BeamDir, number> = { D: 0, L: 90, U: 180, R: 270 };
const poly = (r: number, points: readonly Way[]) => points.map(([x, y]) => `${(x * r).toFixed(1)},${(y * r).toFixed(1)}`).join(" ");
const ring = (n: number, k: number, from = Math.PI / n): Way[] => Array.from({ length: n }, (_, i) => [Math.sin(from + (i * 2 * Math.PI) / n) * k, -Math.cos(from + (i * 2 * Math.PI) / n) * k] as const);

interface Tones { rim: string; pale: string; mid: string; deep: string; edge: string; dark: string; table: [string, string] }
const LIT: Tones = { rim: "#7df0ff", pale: "#f2ffff", mid: "#1fb0de", deep: "#0a4f88", edge: "#4fe0f8", dark: "#0c3d68", table: ["#6fe4f8", "#d5fbff"] };
const DARK: Tones = { rim: "#c3cbe4", pale: "#f1f4ff", mid: "#7184b4", deep: "#3a4770", edge: "#9aa8cf", dark: "#2f3a60", table: ["#a5b2d4", "#e2e7f6"] };

const OUTER = ring(8, 0.96), TABLE = ring(8, 0.54);

/** A cut gem: one that lights from one side only points the way the beam must run; the others are cut round. */
export const LightGem = memo(function LightGem({ id, lit, from, r }: { id: string; lit: boolean; from?: BeamDir | undefined; r: number }) {
  const c = lit ? LIT : DARK, fill = `url(#${id}-${lit ? "lit" : "dark"})`;
  return (
    <>
      {lit ? <circle className="light-halo" r={r * 1.55} fill={`url(#${id}-cyan)`} /> : <g>{[[1.08, 0.16], [0.98, 0.24], [0.88, 0.3]].map(([k, see]) => <ellipse key={k} cy={r * 0.16} rx={r * k!} ry={r * k! * 0.95} fill="#020a14" opacity={see} />)}</g>}
      {from ? (
        <g transform={`rotate(${TURN[from]})`} strokeLinejoin="round">
          <polygon points={poly(r, [[-0.66, -0.9], [0.66, -0.9], [1.02, -0.16], [0, 1.02], [-1.02, -0.16]])} fill={c.edge} stroke={c.edge} strokeWidth={r * 0.1} />
          <polygon points={poly(r, [[-0.66, -0.9], [0.66, -0.9], [0.5, -0.6], [-0.5, -0.6]])} fill={c.rim} />
          <polygon points={poly(r, [[-0.66, -0.9], [-0.5, -0.6], [-0.74, -0.22], [-1.02, -0.16]])} fill={c.pale} />
          <polygon points={poly(r, [[0.66, -0.9], [0.5, -0.6], [0.74, -0.22], [1.02, -0.16]])} fill={c.mid} />
          <polygon points={poly(r, [[-1.02, -0.16], [-0.74, -0.22], [0, 0.84], [0, 1.02]])} fill={c.deep} />
          <polygon points={poly(r, [[1.02, -0.16], [0.74, -0.22], [0, 0.84], [0, 1.02]])} fill={c.mid} />
          <polygon points={poly(r, [[-0.5, -0.6], [0.5, -0.6], [0.74, -0.22], [-0.74, -0.22]])} fill={fill} />
          <polygon points={poly(r, [[-0.74, -0.24], [0, -0.08], [0, 0.86]])} fill={c.mid} />
          <polygon points={poly(r, [[0.74, -0.24], [0, -0.08], [0, 0.86]])} fill={c.pale} />
          <polygon points={poly(r, [[-0.76, -0.26], [0.76, -0.26], [0, -0.06]])} fill={c.dark} />
        </g>
      ) : (
        <g strokeLinejoin="round">
          <polygon points={poly(r, OUTER)} fill={c.edge} stroke={c.edge} strokeWidth={r * 0.1} />
          {OUTER.map((p, i) => (
            <polygon key={i} points={poly(r, [p, OUTER[(i + 1) % 8]!, TABLE[(i + 1) % 8]!, TABLE[i]!])} fill={[c.mid, c.deep, c.mid, c.deep, c.mid, c.rim, c.pale, c.rim][i]} />
          ))}
          <polygon points={poly(r, TABLE)} fill={fill} />
          <polygon points={poly(r, [TABLE[5]!, TABLE[6]!, TABLE[7]!, [0, 0]])} fill={c.pale} />
          <polygon points={poly(r, [TABLE[1]!, TABLE[2]!, TABLE[3]!, [0, 0]])} fill={c.mid} />
        </g>
      )}
    </>
  );
});

const STEEL = ["#8f9bba", "#55617f", "#3d4766", "#59658a", "#8b97b8", "#c3ccdf", "#f3f6fc", "#d2d9e8"];

export const LightBomb = memo(function LightBomb({ id, hit, r }: { id: string; hit: boolean; r: number }) {
  return (
    <g transform={`translate(0 ${(r * 0.1).toFixed(1)})`} strokeLinejoin="round">
      {[[1.02, 0.18], [0.92, 0.26], [0.84, 0.34]].map(([k, see]) => <ellipse key={k} cy={r * 0.16} rx={r * k!} ry={r * k! * 0.95} fill="#020a14" opacity={see} />)}
      {hit ? <circle r={r * 2.1} fill={`url(#${id}-ember)`} /> : null}
      <path d={`M${r * 0.34} ${-r * 0.72}Q${r * 0.42} ${-r * 0.98} ${r * 0.62} ${-r * 1.02}`} stroke="#c9803a" strokeWidth={r * 0.17} strokeLinecap="round" fill="none" />
      <polygon points={poly(r, OUTER)} transform="scale(.88)" fill="#59658a" stroke="#232a40" strokeWidth={r * 0.06} />
      {OUTER.map((p, i) => <polygon key={i} transform="scale(.88)" points={poly(r, [p, OUTER[(i + 1) % 8]!, TABLE[(i + 1) % 8]!, TABLE[i]!])} fill={STEEL[i]} />)}
      <polygon points={poly(r * 0.88, TABLE)} fill={hit ? `url(#${id}-hot)` : `url(#${id}-pit)`} />
      {hit ? null : <polygon points={poly(r * 0.88, [[-0.42, -0.3], [-0.12, -0.5], [0.24, -0.5], [-0.46, 0.08]])} fill="#8d9ab8" opacity="0.5" />}
      <polygon points={poly(r * 0.88, TABLE)} stroke="#1a2036" strokeWidth={r * 0.05} />
      <path d={`M${r * 0.2} ${r * 0.62}L${r * 0.6} ${r * 0.24}M${r * 0.36} ${r * 0.64}L${r * 0.62} ${r * 0.4}`} stroke="#ff7a34" strokeWidth={r * 0.075} strokeLinecap="round" />
      <circle cx={r * 0.7} cy={-r * 1.04} r={r * 0.44} fill={`url(#${id}-ember)`} />
      <circle cx={r * 0.7} cy={-r * 1.04} r={r * 0.21} fill="#ff6a2c" />
      <circle cx={r * 0.7} cy={-r * 1.04} r={r * 0.12} fill="#ffeeb0" />
    </g>
  );
});

/** A mirror: one silvered bar on its diagonal. */
export const LightMirror = memo(function LightMirror({ kind, r, faint = false }: { kind: MirrorKind; r: number; faint?: boolean }) {
  const k = r * 0.74, y = kind === "/" ? -k : k;
  const line = (dx: number, dy: number) => `M${(-k + dx).toFixed(1)} ${(-y + dy).toFixed(1)}L${(k + dx).toFixed(1)} ${(y + dy).toFixed(1)}`;
  return (
    <g strokeLinecap="round" opacity={faint ? 0.55 : undefined}>
      {[[0.62, 0.16], [0.48, 0.24], [0.36, 0.36]].map(([wide, see]) => <path key={wide} d={line(0.4, 2.6)} stroke="#010812" strokeOpacity={see} strokeWidth={r * wide!} />)}
      <path d={line(0, 0)} stroke="#5d6781" strokeWidth={r * 0.32} />
      <path d={line(-0.2, -0.4)} stroke="#c3cadb" strokeWidth={r * 0.26} />
      <path d={line(-0.5, -1)} stroke="#fff" strokeWidth={r * 0.13} />
    </g>
  );
});

/** An arrow from the middle out, pointing down before it is turned. */
function Arrow({ r, turn }: { r: number; turn: number }) {
  return <polygon transform={`rotate(${turn})`} points={poly(r, [[-0.12, 0], [0.12, 0], [0.12, 0.4], [0.36, 0.4], [0, 0.96], [-0.36, 0.4], [-0.12, 0.4]])} fill="#fff" stroke="#3b0f72" strokeWidth={r * 0.1} strokeLinejoin="round" />;
}

/** The splitter's glass with its two ways out: `ways` are the headings the light leaves on (an old one goes both ways). */
export const LightSplitter = memo(function LightSplitter({ id, ways, r, faint = false }: { id: string; ways: readonly BeamDir[]; r: number; faint?: boolean }) {
  return (
    <g opacity={faint ? 0.55 : undefined} strokeLinejoin="round">
      <circle className="light-halo" r={r * 1.7} fill={`url(#${id}-violet)`} />
      <polygon points={poly(r, [[0, -1.12], [1.12, 0], [0, 1.12], [-1.12, 0]])} fill="#7b34d6" stroke="#c58bff" strokeWidth={r * 0.07} />
      <polygon points={poly(r, [[0, -1.08], [0, -0.34], [-0.34, 0], [-1.08, 0]])} fill="#c793ff" />
      <polygon points={poly(r, [[0, -1.08], [0, -0.34], [0.34, 0], [1.08, 0]])} fill="#a45cf4" />
      <polygon points={poly(r, [[-1.08, 0], [-0.34, 0], [0, 0.34], [0, 1.08]])} fill="#8a3fe0" />
      <polygon points={poly(r, [[1.08, 0], [0.34, 0], [0, 0.34], [0, 1.08]])} fill="#6322b8" />
      <polygon points={poly(r, [[0, -0.42], [0.42, 0], [0, 0.42], [-0.42, 0]])} fill="#4b0d8c" />
      {ways.map((way) => <Arrow key={way} r={r} turn={TURN[way]} />)}
    </g>
  );
});

/** The gold lamp the light leaves, its muzzle the way it fires. */
export const LightLamp = memo(function LightLamp({ id, dir, r }: { id: string; dir: BeamDir; r: number }) {
  return (
    <g transform={`rotate(${TURN[dir] - 180})`} strokeLinejoin="round">
      <polygon points={poly(r, [[-0.72, -0.4], [0.72, -0.4], [0.86, -0.1], [0.86, 0.74], [0.6, 1.02], [-0.6, 1.02], [-0.86, 0.74], [-0.86, -0.1]])} transform={`translate(0 ${r * 0.08})`} fill="#010812" opacity="0.5" />
      <polygon points={poly(r, [[-0.72, -0.4], [0.72, -0.4], [0.86, -0.1], [0.86, 0.72], [0.6, 1], [-0.6, 1], [-0.86, 0.72], [-0.86, -0.1]])} fill="#e4e8f2" stroke="#5b4a38" strokeWidth={r * 0.05} />
      <polygon points={poly(r, [[-0.68, -0.3], [0.68, -0.3], [0.76, 0], [0.76, 0.66], [0.52, 0.88], [-0.52, 0.88], [-0.76, 0.66], [-0.76, 0]])} fill={`url(#${id}-gold)`} />
      <polygon points={poly(r, [[-0.5, -0.3], [0.5, -0.3], [0.28, 0.74], [-0.28, 0.74]])} fill="#7d1f08" />
      <polygon points={poly(r, [[-0.42, -0.28], [0.42, -0.28], [0.2, 0.68], [-0.2, 0.68]])} fill={`url(#${id}-ruby)`} />
      <polygon points={poly(r, [[-0.2, -0.3], [0.2, -0.3], [0, 0.42]])} fill="#fff3d0" />
      <polygon points={poly(r, [[-0.76, -0.58], [0.76, -0.58], [0.72, -0.3], [-0.72, -0.3]])} fill="#8e97ab" stroke="#3b4152" strokeWidth={r * 0.05} />
      <path d={`M${-r * 0.7} ${-r * 0.52}H${r * 0.7}`} stroke="#eef1f8" strokeWidth={r * 0.08} />
      <polygon points={poly(r, [[-0.28, -0.96], [0.28, -0.96], [0.5, -0.68], [0.3, -0.42], [-0.3, -0.42], [-0.5, -0.68]])} fill="#ff6a26" stroke="#ffbd74" strokeWidth={r * 0.07} />
      <ellipse cy={-r * 0.7} rx={r * 0.24} ry={r * 0.12} fill="#fff6dc" />
    </g>
  );
});

/** One square's bricks, three courses, lit from above. */
export function LightBrick({ id, cw, ch }: { id: string; cw: number; ch: number }) {
  const g = 1.6, a = ch * 0.315, b = ch * 0.35, half = (cw - g) / 2, side = cw * 0.23;
  const rows: [number, number, number[], string, string][] = [
    [0, a - g, [half, half], "a", "#8feaff"],
    [a, b - g, [side, cw - 2 * side - 2 * g, side], "b", "#7ad0f5"],
    [a + b, ch - a - b, [half, half], "c", "#66b4dd"],
  ];
  return (
    <g id={`${id}-brick`}>
      {rows.map(([y, h, widths, tone, top]) => {
        let x = 0;
        return widths.map((w, i) => {
          const at = x;
          x += w + g;
          return (
            <g key={`${y}${i}`}>
              <rect x={at} y={y} width={w} height={h} rx={1.2} fill={`url(#${id}-${tone})`} />
              <rect x={at + 0.8} y={y + 0.4} width={w - 1.6} height={Math.max(1.2, ch * 0.028)} rx="0.7" fill={top} />
            </g>
          );
        });
      })}
    </g>
  );
}

const STOPS: [string, string, [number, string, number?][]][] = [
  ["a", "v", [[0, "#78c4f6"], [1, "#5ea9da"]]],
  ["b", "v", [[0, "#62a5d1"], [1, "#4f8cb4"]]],
  ["c", "v", [[0, "#4b82a6"], [0.45, "#416f8b"], [1, "#2f5164", 0.82]]],
  ["lit", "v", [[0, LIT.table[0]], [1, LIT.table[1]]]],
  ["dark", "v", [[0, DARK.table[0]], [1, DARK.table[1]]]],
  ["gold", "v", [[0, "#ffcf62"], [0.55, "#f0a432"], [1, "#b56a14"]]],
  ["ruby", "v", [[0, "#ff8436"], [1, "#d93a10"]]],
  ["pit", "d", [[0, "#343a58"], [0.6, "#191627"], [1, "#4b1c1c"]]],
  ["hot", "d", [[0, "#ffe39a"], [0.5, "#ff6a2c"], [1, "#a01a0a"]]],
  ["cyan", "r", [[0, "#35e4ff", 0.62], [0.58, "#1fd0f0", 0.42], [0.78, "#1cc8ee", 0.14], [1, "#1cc8ee", 0]]],
  ["violet", "r", [[0, "#c55cff", 0.75], [0.6, "#a030ff", 0.3], [1, "#a030ff", 0]]],
  ["ember", "r", [[0, "#ffb060", 0.9], [0.45, "#ff5a1e", 0.4], [1, "#ff4a14", 0]]],
  ["white", "r", [[0, "#ffffff", 1], [0.18, "#fdf4ff", 0.9], [0.42, "#ecd9ff", 0.5], [0.7, "#d9b8ff", 0.16], [1, "#cda6ff", 0]]],
];

/** The gradients the board's pieces share. */
export function LightDefs({ id }: { id: string }) {
  return (
    <>
      {STOPS.map(([name, kind, stops]) => {
        const inside = stops.map(([o, c, see]) => <stop key={o} offset={o} stopColor={c} stopOpacity={see} />);
        return kind === "r" ? <radialGradient key={name} id={`${id}-${name}`}>{inside}</radialGradient> : <linearGradient key={name} id={`${id}-${name}`} x1="0" y1="0" x2={kind === "d" ? 1 : 0} y2="1">{inside}</linearGradient>;
      })}
    </>
  );
}
