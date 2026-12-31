/**
 * Codebreaker's cabinet (the signed look of December 2026): a blue shelf a row, glass pegs in brass rims told apart by
 * colour alone, the free opening row in teal, the row being filled in gold, and a dark window of marks at each row's end:
 * a red pin a peg in the right place, a yellow ring a right colour in the wrong place. One drawing for the play screen,
 * the reveal and the intro still, any stamp (codebreakerRev 1 has no free row). The finish plays on it (CodeFinish.tsx).
 * Look: src/puzzles/codebreaker.css.
 */
import { memo, useId, type ReactNode } from "react";

import { ColourMark } from "@/components/puzzles/ColourMark";
import { useMoreContrast } from "@/lib/motion";

/** The pegs' glass: [glass, its lower glow, name], by colour index. */
export const CB_GLASS: readonly (readonly [string, string, string])[] = [
  ["#c50023", "#ff4650", "red"], // design-lint-ignore: game art (glass peg)
  ["#1545dc", "#3f7dff", "blue"], // design-lint-ignore: game art (glass peg)
  ["#ffea23", "#fff79a", "yellow"], // design-lint-ignore: game art (glass peg)
  ["#00a242", "#5fe06c", "green"], // design-lint-ignore: game art (glass peg)
  ["#6c1c99", "#b45bff", "purple"], // design-lint-ignore: game art (glass peg)
  ["#ff7400", "#ffb52e", "orange"], // design-lint-ignore: game art (glass peg)
  ["#1addec", "#8ff8f6", "cyan"], // design-lint-ignore: game art (glass peg)
  ["#ff95d4", "#ffcaec", "pink"], // design-lint-ignore: game art (glass peg)
];

export interface CodeRow {
  /** What the shelf is: the code (reveal), the free opening row, a checked row, the row being filled, or an empty one. */
  kind: "code" | "free" | "try" | "now" | "blank";
  label: string;
  pegs: readonly (number | null)[];
  /** [exact, misplaced]; null until the server has answered. */
  marks: readonly [number, number] | null;
  /** The reveal: each peg against the code. */
  truth?: readonly ("right" | "place" | "out")[] | undefined;
}

export interface CodeGeometry {
  w: number;
  h: number;
  /** Rows start here and stand this far apart; a shelf is `row` high. */
  top: number;
  pitch: number;
  row: number;
  /** The shelves' left edge and width. */
  x: number;
  rw: number;
  /** A peg's diameter, the first column's centre and the columns' spacing. */
  d: number;
  cx: number;
  col: number;
  /** The marks window: its centre, width and height. */
  mx: number;
  mw: number;
  mh: number;
}

export function codeGeometry(pegs: number, rows: number, w: number, h: number): CodeGeometry {
  const pitch = (h - 14) / rows;
  const mw = 58;
  const zone = w - 70 - 45;
  const col = zone / pegs;
  return { w, h, top: 7, pitch, row: pitch - 3.2, x: 10, rw: w - 16, d: Math.min(col - 1, pitch * 0.75 + 4.5), cx: 45 + col / 2, col, mx: w - 38, mw, mh: pitch * 0.797 };
}
export const rowTop = (g: CodeGeometry, r: number): number => g.top + r * g.pitch;
export const rowMid = (g: CodeGeometry, r: number): number => rowTop(g, r) + g.row / 2;
export const pegX = (g: CodeGeometry, i: number): number => g.cx + i * g.col;

function ShelfGradient({ id, n, stops }: { id: string; n: string; stops: [number, string][] }) {
  return (
    <linearGradient id={`${id}-${n}`} x1="0" y1="0" x2="0" y2="1">
      {stops.map(([o, c]) => (
        <stop key={o} offset={o} stopColor={c} />
      ))}
    </linearGradient>
  );
}

function CabinetGradients({ id }: { id: string }) {
  return (
    <>
      <ShelfGradient id={id} n="case" stops={[[0, "#1d7ca6"], [0.13, "#165c81"], [0.3, "#12486a"], [1, "#0b2f4d"]]} />{/* design-lint-ignore: game art (the cabinet) */}
      <ShelfGradient id={id} n="a" stops={[[0, "#6795b3"], [0.03, "#4a81a5"], [0.35, "#2b638b"], [0.5, "#1d547e"], [0.8, "#15436c"], [0.96, "#0d2e51"], [1, "#0b2747"]]} />{/* design-lint-ignore: game art (a shelf) */}
      <ShelfGradient id={id} n="b" stops={[[0, "#527c9a"], [0.1, "#416d8e"], [0.22, "#335f81"], [0.34, "#255174"], [0.46, "#174166"], [0.85, "#113054"], [1, "#0c2544"]]} />{/* design-lint-ignore: game art (a shelf) */}
      <ShelfGradient id={id} n="free" stops={[[0, "#4bada3"], [0.16, "#3c9f97"], [0.3, "#2b8f8b"], [0.44, "#1d807f"], [0.7, "#156b72"], [0.92, "#0c5865"], [1, "#0a4856"]]} />{/* design-lint-ignore: game art (the free shelf) */}
      <ShelfGradient id={id} n="now" stops={[[0, "#fddf81"], [0.2, "#f9d169"], [0.38, "#f4c251"], [0.55, "#edb33e"], [0.76, "#e3a230"], [0.94, "#d59223"], [1, "#bc8020"]]} />{/* design-lint-ignore: game art (the lit shelf) */}
      <ShelfGradient id={id} n="won" stops={[[0, "#fff4c4"], [0.08, "#ffeaa0"], [0.3, "#ffd45e"], [0.5, "#f0a526"], [0.78, "#ffd260"], [1, "#fff0b4"]]} />{/* design-lint-ignore: game art (the winning shelf) */}
    </>
  );
}

/** Each SVG has its own paint ids. A single tray peg only needs one glass colour and no cabinet. */
export const CodeDefs = memo(function CodeDefs({ id, colour }: { id: string; colour?: number }) {
  return (
    <defs>
      {colour === undefined ? <CabinetGradients id={id} /> : null}
      <linearGradient id={`${id}-rim`} x1="0.12" y1="0.1" x2="0.88" y2="0.92">
        <stop offset="0" stopColor="#fff6da" />{/* design-lint-ignore: game art (a peg's brass rim) */}
        <stop offset="0.22" stopColor="#e5cb8d" />{/* design-lint-ignore: game art (a peg's brass rim) */}
        <stop offset="0.6" stopColor="#a88a55" />{/* design-lint-ignore: game art (a peg's brass rim) */}
        <stop offset="0.86" stopColor="#3c3427" />{/* design-lint-ignore: game art (a peg's brass rim) */}
      </linearGradient>
      <radialGradient id={`${id}-haze`}>
        <stop offset="0" stopColor="#a9adb0" stopOpacity="0.66" />{/* design-lint-ignore: game art (light on glass) */}
        <stop offset="0.45" stopColor="#a9adb0" stopOpacity="0.4" />{/* design-lint-ignore: game art (light on glass) */}
        <stop offset="1" stopColor="#a9adb0" stopOpacity="0" />{/* design-lint-ignore: game art (light on glass) */}
      </radialGradient>
      <radialGradient id={`${id}-edge`}>
        <stop offset="0.88" stopColor="#000" stopOpacity="0" />{/* design-lint-ignore: game art (the glass's edge) */}
        <stop offset="1" stopColor="#000" stopOpacity="0.34" />{/* design-lint-ignore: game art (the glass's edge) */}
      </radialGradient>
      <radialGradient id={`${id}-shade`}>
        <stop offset="0.6" stopColor="#040b16" stopOpacity="0.74" />{/* design-lint-ignore: game art (a peg's shadow) */}
        <stop offset="1" stopColor="#040b16" stopOpacity="0" />{/* design-lint-ignore: game art (a peg's shadow) */}
      </radialGradient>
      {CB_GLASS.map(([, glow], c) => colour !== undefined && c !== colour ? null : (
        <radialGradient key={c} id={`${id}-g${c}`}>
          <stop offset="0" stopColor={glow} />
          <stop offset="1" stopColor={glow} stopOpacity="0" />
        </radialGradient>
      ))}
    </defs>
  );
});

/** One glass peg, centred on 0, `d` across. `bare`: without its brass rim (seated in the winning shelf's clasps). */
export function CodePeg({ id, c, d, bare }: { id: string; c: number; d: number; bare?: boolean }) {
  const [glass] = CB_GLASS[c] ?? CB_GLASS[0]!;
  const marked = useMoreContrast();
  return (
    <g transform={`scale(${d / 100})`}>
      {bare ? null : (
        <>
          <circle cx="8" cy="10" r="60" fill={`url(#${id}-shade)`} />
          <circle r="51" fill={`url(#${id}-rim)`} />
        </>
      )}
      <circle r="46.2" fill="#17110d" />{/* design-lint-ignore: game art (the seat's dark line) */}
      <circle r="44" fill={glass} />
      <circle cx="6.5" cy="12" r="19" fill={`url(#${id}-g${c})`} />
      <circle cx="-19" cy="-17" r="29" fill={`url(#${id}-haze)`} />
      <circle r="44" fill={`url(#${id}-edge)`} />
      <ellipse cx="19" cy="17" rx="8" ry="2.3" transform="rotate(45 19 17)" fill="#fff" fillOpacity="0.36" />{/* design-lint-ignore: game art (a glint) */}
      <circle cx="-21.6" cy="-18.8" r="3.4" fill="#fff" />{/* design-lint-ignore: game art (a glint) */}
      {marked ? <ColourMark of={c} size={46} /> : null}
    </g>
  );
}

/** A tray key's peg. */
export const TrayPeg = memo(function TrayPeg({ c, size }: { c: number; size: number }) {
  const id = `cbt${useId().replace(/[^a-z0-9]/gi, "")}`;
  return (
    <svg className="cbx-peg" width={size} height={size} viewBox={`${-size / 2} ${-size / 2} ${size} ${size}`} aria-hidden="true">
      <CodeDefs id={id} colour={c} />
      <CodePeg id={id} c={c} d={size} />
    </svg>
  );
});

/** The marks, three to a line, pins first; a checked row with none carries a short dash. */
export function Marks({ marks, drop }: { marks: readonly [number, number]; drop?: boolean | undefined }) {
  const n = marks[0] + marks[1];
  if (!n) return <path d="M-6 0H6" stroke="#5a7488" strokeWidth="2.4" strokeLinecap="round" />; // design-lint-ignore: game art (no marks)
  const lines = Math.ceil(n / 3);
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const line = Math.floor(i / 3);
        const here = Math.min(3, n - line * 3);
        const x = (i - line * 3 - (here - 1) / 2) * 17;
        const y = (line - (lines - 1) / 2) * 15;
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            <g className={drop ? "cbx-mark" : undefined} style={drop ? { animationDelay: `${i * 110}ms` } : undefined} data-cb-mark={i < marks[0] ? "exact" : "placed"}>
              {i < marks[0] ? (
                <>
                  <circle r="6.7" fill="#ff1a1f" />{/* design-lint-ignore: game art (a red pin) */}
                  <circle cx="-2" cy="-2.2" r="1.7" fill="#ffd9d3" />{/* design-lint-ignore: game art (a red pin) */}
                </>
              ) : (
                <circle r="5.1" fill="none" stroke="#ffdf19" strokeWidth="3" /> // design-lint-ignore: game art (a yellow ring)
              )}
            </g>
          </g>
        );
      })}
    </>
  );
}

/** The marks window. */
export function MarkWindow({ g, y, plain, children }: { g: CodeGeometry; y: number; plain?: boolean; children?: ReactNode }) {
  return (
    <g transform={`translate(${g.mx} ${y + 0.6})`}>
      <rect x={-g.mw / 2} y={-g.mh / 2} width={g.mw} height={g.mh} rx="4.5" fill="#051426" stroke="#6398ab" strokeOpacity={plain ? 0 : 0.85} />{/* design-lint-ignore: game art (the marks window) */}
      {children}
    </g>
  );
}

/** A shelf: its face, the lit edges and the dark lip under it. */
export function Shelf({ id, g, y, fill, lit }: { id: string; g: CodeGeometry; y: number; fill: string; lit: string }) {
  return (
    <g transform={`translate(${g.x} ${y})`}>
      <rect y="1" width={g.rw} height={g.row - 0.6} rx="6" fill="#09243a" />{/* design-lint-ignore: game art (a shelf's lip) */}
      <path d={`M5 0H${g.rw - 5}Q${g.rw} 0 ${g.rw} 5V${g.row - 8.4}Q${g.rw} ${g.row - 3.4} ${g.rw - 5} ${g.row - 3.4}H5Q0 ${g.row - 3.4} 0 ${g.row - 8.4}V5Q0 0 5 0Z`} fill={`url(#${id}-${fill})`} />
      <path d={`M0.8 ${g.row * 0.7}V6L6 0.8H${g.rw - 5}`} fill="none" stroke={lit} strokeWidth="1.3" strokeOpacity="0.72" />
      <path d={`M${g.rw - 0.7} 6V${g.row - 6}`} fill="none" stroke="#04101f" strokeWidth="1.2" strokeOpacity="0.4" />{/* design-lint-ignore: game art (a shelf's shaded edge) */}
    </g>
  );
}

const LAMPS = ["#ff4650", "#ff9722", "#ffdf2e", "#17d98a", "#2ea2ff"]; // design-lint-ignore: game art (the cabinet's side lamps)

/** One row: its shelf, its number, its pegs or dashes and its marks. */
export const CodeRowView = memo(function CodeRowView({ id, g, r, row, drop }: { id: string; g: CodeGeometry; r: number; row: CodeRow; drop?: boolean | undefined }) {
  const y = rowMid(g, r);
  const now = row.kind === "now";
  const next = now ? row.pegs.indexOf(null) : -1;
  const word = row.label.length > 2;
  const dash = Math.min(38, g.col * 0.62);
  return (
    <g data-cb-row={r} data-kind={row.kind}>
      <Shelf id={id} g={g} y={rowTop(g, r)} fill={now || row.kind === "code" ? "now" : row.kind === "free" ? "free" : r % 2 ? "a" : "b"} lit={now || row.kind === "code" ? "#fff0b8" : row.kind === "free" ? "#a9ded6" : "#a4c0d4"} />{/* design-lint-ignore: game art (a shelf's lit edge) */}
      <text className="cbx-num" x={28} y={y} fontSize={word ? 12 : 15} fill={now || row.kind === "code" ? "#14161c" : "#fff"}>{/* design-lint-ignore: game art (a shelf's number) */}
        {row.label}
      </text>
      {row.pegs.map((c, i) => {
        const x = pegX(g, i);
        if (c === null) {
          if (now) return i === next ? <rect key={i} x={x - dash / 2} y={y + g.row * 0.22} width={dash} height="3" rx="1.5" fill="#7a4a14" /> : null; // design-lint-ignore: game art (where the next peg goes)
          return <rect key={i} x={x - dash / 2} y={y - 1} width={dash} height="2" rx="1" fill="#6d9cc0" fillOpacity="0.3" />; // design-lint-ignore: game art (an empty place)
        }
        const truth = row.truth?.[i];
        return (
          <g key={i} transform={`translate(${x} ${y})`} data-cb-peg={c} data-truth={truth}>
            <g className={drop && now ? "cbx-drop" : undefined} opacity={truth === "out" ? 0.38 : undefined}>
              {truth === "right" ? <Clasp d={g.d} /> : null}
              <g transform={truth === "right" ? "scale(0.88)" : undefined}>
                <CodePeg id={id} c={c} d={g.d} bare={truth === "right"} />
              </g>
            </g>
          </g>
        );
      })}
      {row.kind === "free" || row.kind === "try" ? (
        <MarkWindow g={g} y={y}>
          {row.marks ? <Marks marks={row.marks} drop={drop} /> : null}
        </MarkWindow>
      ) : null}
    </g>
  );
});

/** The brass clasps round a peg that sits in its right place: a pale ring, a brown channel and four gold jaws. */
export function Clasp({ d }: { d: number }) {
  return (
    <g transform={`scale(${d / 57})`} fill="none">
      <circle r="27.4" stroke="#fff0b8" strokeWidth="1.9" />{/* design-lint-ignore: game art (the clasps) */}
      <circle r="24.4" stroke="#8a4b12" strokeWidth="3.4" />{/* design-lint-ignore: game art (the clasps) */}
      <circle r="22.4" stroke="#ffe08a" strokeWidth="1" />{/* design-lint-ignore: game art (the clasps) */}
      {[45, 135, 225, 315].map((a) => (
        <path key={a} d="M20.5 0H28" stroke="#f5b63a" strokeWidth="5" transform={`rotate(${a})`} /> // design-lint-ignore: game art (the clasps)
      ))}
    </g>
  );
}

export function CodeBoard({
  g,
  rows,
  drop,
  finish,
  children,
}: {
  g: CodeGeometry;
  rows: readonly CodeRow[];
  /** Pegs drop in and marks land as they arrive (the play screen). */
  drop?: boolean;
  /** The finish draws the rows itself, round these (CodeFinish.tsx). */
  finish?: ((id: string) => ReactNode) | undefined;
  children?: ReactNode;
}) {
  const id = `cb${useId().replace(/[^a-z0-9]/gi, "")}`;
  const { w, h } = g;
  const lamp = (h - 12) / LAMPS.length;
  return (
    <div className="cbx-board" data-cb-board="" style={{ width: w, height: h }}>
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
        <CodeDefs id={id} />
        <linearGradient id={`${id}-tube`}>
          <stop offset="0" stopColor="#35b6d6" stopOpacity="0" />{/* design-lint-ignore: game art (the cabinet's light) */}
          <stop offset="0.28" stopColor="#5fdcec" />{/* design-lint-ignore: game art (the cabinet's light) */}
          <stop offset="0.5" stopColor="#a8f6ff" />{/* design-lint-ignore: game art (the cabinet's light) */}
          <stop offset="0.72" stopColor="#5fdcec" />{/* design-lint-ignore: game art (the cabinet's light) */}
          <stop offset="1" stopColor="#35b6d6" stopOpacity="0" />{/* design-lint-ignore: game art (the cabinet's light) */}
        </linearGradient>
        <rect x="0" y="-1.5" width={w} height={h + 1} rx="8" fill="#0f2542" stroke="#1d4f78" strokeOpacity="0.6" />{/* design-lint-ignore: game art (the cabinet) */}
        <rect x="2.6" y="1" width={w - 5.2} height={h - 4} rx="6" fill={`url(#${id}-case)`} />
        {[-2, h - 2].map((y) => (
          <rect key={y} x="14" y={y} width={w - 28} height="2" fill={`url(#${id}-tube)`} />
        ))}
        {LAMPS.map((c, k) => (
          <rect key={c} x="3" y={5 + k * lamp} width="5" height={lamp} fill={c} />
        ))}
        {[[9.4, 6.6], [w - 7.4, 6.6], [9.4, h - 9.4], [w - 7.4, h - 9.4]].map(([x, y], k) => (
          <g key={k} transform={`translate(${x} ${y})`}>
            <circle r="3" fill="#d3d8da" />{/* design-lint-ignore: game art (a screw) */}
            <path d="M-2 2L2 -2" stroke="#1c2227" strokeWidth="1.2" />{/* design-lint-ignore: game art (a screw) */}
          </g>
        ))}
        {finish ? finish(id) : rows.map((row, r) => <CodeRowView key={r} id={id} g={g} r={r} row={row} drop={drop} />)}
      </svg>
      {children}
    </div>
  );
}
