/**
 * Chroma Lines' December 2026 look (docs/build-dec-2026/, signed): glossy marbles in an indigo tray with a socket in
 * every square, glass tubes, steel walls and road bridges, and the board's two finishes. Display only: the paths, the
 * squares and the touches are the stage's own. flowRev 5 rounds use it; older stamps keep flowArt.tsx.
 */
import { memo, useId, useLayoutEffect, useMemo, useRef, type CSSProperties } from "react";

import { useGridPointer } from "@/components/puzzles/GridDrag";
import { NO_FLOW_SQUARES, flowLaneAt, type FlowSquares } from "@/lib/duel/flow";
import type { FlowPair } from "@/lib/duel/types";
import { squareBoard } from "@/lib/gameFrame/placement";
import { useMoreContrast } from "@/lib/motion";
import { ColourMark } from "@/components/puzzles/ColourMark";
import { FLOW_SYMBOL_PATH } from "@/components/puzzles/pattern/flowArt";

import { CHROMA_HEX, ChromaPaints, Marble, MarbleRing, chromaMix, tubePath, tubeStrokes } from "./chromaArt";
import type { FinishClock } from "./lookKit";
import "./chroma.css";

export const CHROMA_FINISH_MS = { win: 3_500, loss: 3_400 } as const;

/** The board's size in a `w` × `h` space: edge to edge; squares on the small board, up to 1.22 tall on the others. */
export function chromaSize(cols: number, rows: number, w: number, h: number): { w: number; h: number } {
  if (cols <= 6) {
    const board = squareBoard(cols, rows, { width: w, height: h }, Infinity);
    return { w: board.width, h: board.height };
  }
  const cw = Math.min(w / cols, h / rows / 0.9);
  return { w: Math.floor(cw * cols), h: Math.floor(Math.min(h, cw * 1.225 * rows)) };
}

/** The held line's soft glow: fine rings of its colour, each `k` tubes wide. */
const HELD_GLOW = [2.35, 2.15, 1.96, 1.78, 1.61, 1.45, 1.3, 1.16] as const;

interface Marks {
  missed: ReadonlySet<number>;
  empty: ReadonlySet<number>;
}

/** A square's corner, px: every puzzle's own rule (usePuzzleSurfaces). */
const cellCorner = (cell: number) => Math.min(8, Math.max(3, cell * 0.14));

/** The tray: every square with its socket, the walls, the bridges' roads. Drawn once a board. */
const Tray = memo(function Tray({ id, cols, rows, cw, ch, walls, bridges }: { id: string; cols: number; rows: number; cw: number; ch: number; walls: string; bridges: string }) {
  const cellsOf = (list: string) => new Set(list ? list.split(",").map(Number) : []);
  const wall = cellsOf(walls), bridge = cellsOf(bridges);
  const r = Math.min(cw, ch) * 0.4;
  return (
    <>
      <defs>
        <linearGradient id={`${id}-sq`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#525a9b" /><stop offset="0.55" stopColor="#3e478a" /><stop offset="1" stopColor="#2f3a78" /></linearGradient>
        <linearGradient id={`${id}-pit`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#262b5e" /><stop offset="1" stopColor="#40467f" /></linearGradient>
        <linearGradient id={`${id}-lip`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#13163f" /><stop offset="0.35" stopColor="#20255a" /><stop offset="0.7" stopColor="#3b427f" /><stop offset="0.92" stopColor="#5a5ea6" /><stop offset="1" stopColor="#a3a2e8" /></linearGradient>
        <linearGradient id={`${id}-steel`} x1="0" y1="0" x2="0.2" y2="1"><stop offset="0" stopColor="#a3aeca" /><stop offset="1" stopColor="#4a587a" /></linearGradient>
        <symbol id={`${id}-cell`} viewBox={`0 0 ${cw} ${ch}`}>
          <rect x="1" y="1" width={cw - 2} height={ch - 2} rx={cellCorner(Math.min(cw, ch))} fill={`url(#${id}-sq)`} stroke="#6f78c2" strokeOpacity="0.6" strokeWidth="1" />
        </symbol>
        <symbol id={`${id}-socket`} viewBox={`0 0 ${cw} ${ch}`}>
          <circle cx={cw / 2} cy={ch / 2} r={r} fill={`url(#${id}-lip)`} />
          <circle cx={cw / 2} cy={ch / 2 + r * 0.03} r={r * 0.88} fill="#343a75" opacity="0.55" />
          <circle cx={cw / 2} cy={ch / 2 + r * 0.03} r={r * 0.81} fill={`url(#${id}-pit)`} />
        </symbol>
      </defs>
      <rect width={cw * cols} height={ch * rows} rx="4" fill="#38417f" />
      <path d={`${Array.from({ length: cols + 1 }, (_, c) => `M${(c * cw).toFixed(1)} 0V${ch * rows}`).join("")}${Array.from({ length: rows + 1 }, (_, r2) => `M0 ${(r2 * ch).toFixed(1)}H${cw * cols}`).join("")}`} stroke="#1f2454" strokeWidth="1.3" />
      {Array.from({ length: cols * rows }, (_, c) => {
        const x = (c % cols) * cw, y = Math.floor(c / cols) * ch;
        return (
          <g key={c} data-chroma-cell={c}>
            <use href={`#${id}-cell`} x={x} y={y} width={cw} height={ch} />
            {wall.has(c) ? (
              <g role="img" aria-label="Wall" transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
                <rect x={cw * 0.07} y={ch * 0.1} width={cw * 0.86} height={ch * 0.86} rx={cw * 0.09} fill="#141a3a" />
                <rect x={cw * 0.08} y={ch * 0.07} width={cw * 0.84} height={ch * 0.81} rx={cw * 0.09} fill={`url(#${id}-steel)`} stroke="#c3cbe0" strokeWidth="1" />
                <path d={[0.36, 0.58, 0.8].map((k) => `M${cw * k} ${ch * 0.29}L${cw * (k - 0.2)} ${ch * 0.68}`).join("")} stroke="#34406b" strokeWidth={cw * 0.085} strokeLinecap="round" />
              </g>
            ) : bridge.has(c) ? (
              <g role="img" aria-label="Bridge" transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
                <rect x={cw * 0.27} y="0" width={cw * 0.46} height={ch} fill="#aeb9e2" />
                <rect x={cw * 0.32} y="0" width={cw * 0.36} height={ch} fill="#121736" />
                <path d={`M${cw / 2} ${ch * 0.02}V${ch}`} stroke="#c9cff0" strokeWidth={cw * 0.05} strokeDasharray={`${ch * 0.08} ${ch * 0.07}`} />
              </g>
            ) : (
              <use href={`#${id}-socket`} x={x} y={y} width={cw} height={ch} />
            )}
          </g>
        );
      })}
    </>
  );
});

function Deck({ x, y, cw, ch }: { x: number; y: number; cw: number; ch: number }) {
  const h = ch * 0.48, t = (ch - h) / 2;
  return (
    <g data-chroma-deck="" transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
      <rect x={cw * 0.06} y={t + h * 0.18} width={cw * 0.88} height={h} rx="2" fill="#0a0e2c" opacity="0.55" />
      <rect x={cw * 0.02} y={t} width={cw * 0.96} height={h} fill="#cdd6ee" />
      <rect x={cw * 0.02} y={t + h * 0.86} width={cw * 0.96} height={h * 0.14} fill="#8f9bc0" />
      <rect x={cw * 0.1} y={t + h * 0.17} width={cw * 0.8} height={h * 0.64} fill="#1b2152" />
      <path d={`M${cw * 0.18} ${ch / 2}H${cw * 0.84}`} stroke="#f3f6ff" strokeWidth={ch * 0.045} strokeDasharray={`${cw * 0.13} ${cw * 0.06}`} />
      {[0, cw * 0.87].map((px) => (
        <g key={px}>
          <rect x={px} y={t - h * 0.04} width={cw * 0.13} height={h * 1.08} rx="1.5" fill="#8a95ba" />
          <rect x={px + cw * 0.02} y={t - h * 0.04} width={cw * 0.07} height={h * 1.04} rx="1.5" fill="#eef4ff" />
        </g>
      ))}
    </g>
  );
}

export interface ChromaBoardProps {
  w: number;
  h: number;
  cols: number;
  rows: number;
  pairs: readonly FlowPair[];
  paths: readonly number[][];
  joined: readonly boolean[];
  walls?: readonly number[];
  squares?: FlowSquares;
  warn?: readonly number[] | null;
  marks?: Marks | null;
  live?: boolean;
  clock?: FinishClock | null;
  onCell?: ((cell: number) => void) | undefined;
  onRelease?: (() => void) | undefined;
}

export function ChromaBoard({ w, h, cols, rows, pairs, paths, joined, walls = [], squares = NO_FLOW_SQUARES, warn = null, marks = null, live = false, clock = null, onCell, onRelease }: ChromaBoardProps) {
  const marked = useMoreContrast();
  const id = useId().replace(/[^A-Za-z0-9_-]/g, "");
  const pointer = useGridPointer({ cols, rows, onCell, onRelease, through: true });
  const cw = w / cols, ch = h / rows, small = Math.min(cw, ch);
  const at = (c: number) => ({ x: (c % cols) * cw + cw / 2, y: Math.floor(c / cols) * ch + ch / 2 });
  const tube = small * 0.4, bend = small * 0.32;
  const colours = useMemo(() => pairs.map((p) => p.colour), [pairs]);
  const lines = paths.map((path, i) => (pairs[i] && path.length > 1 ? tubePath(path.map(at), bend) : null));
  // The bridges a line crosses side to side: that stretch is drawn again, over the deck.
  const over = squares.bridges.flatMap((b) => paths.flatMap((path, i) => (path.some((c, k) => c === b && flowLaneAt(path, k) === "H") ? [{ b, i }] : [])));
  const lit = new Set(clock?.outcome.result === "win" ? pairs.map((_, i) => i) : []);
  const lost = clock?.outcome.result === "loss";
  const strokes = (i: number, d: string) =>
    tubeStrokes(CHROMA_HEX[pairs[i]!.colour], tube).map((s, k) => (
      <path key={k} d={d} stroke={s.stroke} strokeWidth={s.width} strokeOpacity={s.opacity} transform={s.dx || s.dy ? `translate(${(s.dx ?? 0).toFixed(2)} ${(s.dy ?? 0).toFixed(2)})` : undefined} />
    ));
  const root = useRef<SVGSVGElement>(null);
  useTubeGrowth(root, paths, joined, live && !clock);

  return (
    <div
      ref={pointer.ref}
      className="chroma-board"
      data-chroma-board=""
      data-chroma-grid={`${cols}x${rows}`}
      data-chroma-ending={clock?.outcome.result}
      data-close={lost && joined.filter(Boolean).length === pairs.length - 1 || undefined}
      style={{ width: w, height: h, "--puzzle-cell-radius": `${cellCorner(small)}px`, ...pointer.handlers.style, ...(clock?.style ?? {}) } as CSSProperties}
      onPointerDown={pointer.handlers.onPointerDown}
      onPointerMove={pointer.handlers.onPointerMove}
      onPointerUp={pointer.handlers.onPointerUp}
      onPointerCancel={pointer.handlers.onPointerCancel}
    >
      <svg ref={root} className="chroma-art" width={w} height={h} viewBox={`0 0 ${w} ${h}`} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <ChromaPaints id={id} colours={colours} />
        <Tray id={id} cols={cols} rows={rows} cw={cw} ch={ch} walls={walls.join(",")} bridges={squares.bridges.join(",")} />
        {clock ? <rect data-fx="" className="chroma-air" width={w} height={h} rx="4" /> : null}
        {clock ? <Haze id={id} pairs={pairs} paths={paths} joined={joined} at={at} r={small * 2.1} /> : null}
        {marks ? [...marks.empty].map((c) => <circle key={c} data-chroma-empty="" cx={at(c).x} cy={at(c).y} r={small * 0.13} fill="#ff4d5e" />) : null}
        {lines.map((d, i) => {
          if (!d) return null;
          const path = paths[i]!, end = at(path[path.length - 1]!), hex = CHROMA_HEX[pairs[i]!.colour];
          return (
            <g key={i} data-chroma-tube={i} data-joined={joined[i] ? "" : undefined} data-warn={warn?.includes(i) ? "" : undefined} data-fx={clock ? "" : undefined} className="chroma-tube">
              {joined[i] ? null : HELD_GLOW.map((k) => <path key={k} d={d} stroke={hex} strokeWidth={tube * k} strokeOpacity="0.075" />)}
              <g data-chroma-body="">{strokes(i, d)}</g>
              {joined[i] ? null : (
                <g data-chroma-end="">
                  <circle cx={end.x} cy={end.y} r={tube * 0.5} fill={hex} />
                  <circle cx={end.x} cy={end.y} r={tube * 0.19} fill={chromaMix(hex, 0.6)} />
                </g>
              )}
            </g>
          );
        })}
        {squares.bridges.map((b) => (
          <Deck key={b} x={(b % cols) * cw} y={Math.floor(b / cols) * ch} cw={cw} ch={ch} />
        ))}
        {over.map(({ b, i }) => (
          <g key={`${b}-${i}`} className="chroma-tube" data-warn={warn?.includes(i) ? "" : undefined} data-fx={clock ? "" : undefined}>
            <clipPath id={`${id}-b${b}`}>
              <rect x={(b % cols) * cw - 0.3} y={Math.floor(b / cols) * ch} width={cw + 0.6} height={ch} />
            </clipPath>
            <g clipPath={`url(#${id}-b${b})`}>{strokes(i, lines[i]!)}</g>
          </g>
        ))}
        {clock ? <WinGlass lines={lines} lit={lit} tube={tube} /> : null}
        {squares.oneways.map((o) => (
          <g key={o.cell} data-chroma-oneway={o.dir} transform={`translate(${at(o.cell).x.toFixed(1)} ${at(o.cell).y.toFixed(1)}) rotate(${{ E: 0, S: 90, W: 180, N: 270 }[o.dir]})`}>
            {[["#131943", 0.15], ["#ffffff", 0.075]].map(([c, k]) => (
              <path key={c} d={`M${-small * 0.09} ${-small * 0.19}L${small * 0.12} 0L${-small * 0.09} ${small * 0.19}`} stroke={c as string} strokeWidth={small * (k as number)} />
            ))}
          </g>
        ))}
        {pairs.map((pair, i) =>
          [pair.a, pair.b].map((cell, e) => {
            const p = at(cell), r = small * 0.36, open = lost && !joined[i];
            return (
              <g key={`${i}-${e}`} className="chroma-ball" data-flow-pair={i} data-warn={warn?.includes(i) ? "" : undefined} data-chroma-open={open ? "" : undefined} data-fx={clock ? "" : undefined} style={clock ? ({ "--fx-at": `${lit.size ? winAt(i) : 120}ms` } as React.CSSProperties) : undefined}>
                <circle cx={p.x + small * 0.008} cy={p.y + small * 0.018} r={r * 1.2} fill={`url(#${id}-well)`} />
                {e === 1 && squares.oneways.length ? /* On a board with one-ways every pair runs from its marble to its ring, whichever pair takes the arrow. */ <MarbleRing colour={pair.colour} x={p.x} y={p.y} r={r} /> : <Marble id={id} colour={pair.colour} x={p.x} y={p.y} r={r} />}
                {marked ? <ColourMark of={FLOW_SYMBOL_PATH[pair.colour]} x={p.x} y={p.y} size={r * 0.95} /> : null}
                {marks?.missed.has(cell) ? <circle data-chroma-missed="" cx={p.x} cy={p.y} r={r * 1.18} stroke="#ff4d5e" strokeWidth={small * 0.07} /> : null}
                {clock?.outcome.result === "win" ? <circle data-fx="" className="chroma-rim" cx={p.x} cy={p.y} r={r * 1.03} stroke="#fff4cf" strokeWidth={small * 0.036} /> : null}
                {open ? <circle cx={p.x} cy={p.y} r={r * 1.02} fill="#ffb6bd" fillOpacity="0.2" stroke="#ff9ba2" strokeWidth={small * 0.035} data-fx="" className="chroma-pale" /> : null}
              </g>
            );
          }),
        )}
        {lost ? pairs.flatMap((pair, i) => (joined[i] ? [] : [pair.a, pair.b].map((c) => <circle key={c} data-fx="" className="chroma-ring" cx={at(c).x} cy={at(c).y} r={small * 0.55} stroke="#ff9d9d" strokeWidth={small * 0.032} />))) : null}
        {clock?.outcome.result === "win" ? paths.map((path, i) => <Spark key={i} id={id} at={at(bendOf(path, cols))} r={small * 0.4} delay={winAt(i)} />) : null}
      </svg>
      <span className="sr-only" role="status">{`${joined.filter(Boolean).length} of ${pairs.length} pairs joined`}</span>
    </div>
  );
}

/** The line's own bend nearest its middle (its middle square when it runs straight). */
function bendOf(path: readonly number[], cols: number): number {
  const mid = (path.length - 1) / 2;
  let best = path[Math.round(mid)] ?? 0, near = Infinity;
  for (let k = 1; k < path.length - 1; k++) {
    const turn = Math.abs(path[k + 1]! - path[k]!) === cols !== (Math.abs(path[k]! - path[k - 1]!) === cols);
    if (turn && Math.abs(k - mid) < near) [near, best] = [Math.abs(k - mid), path[k]!];
  }
  return best;
}

/** The joined colours spilling onto the tray. */
function Haze({ id, pairs, paths, joined, at, r }: { id: string; pairs: readonly FlowPair[]; paths: readonly number[][]; joined: readonly boolean[]; at: (c: number) => { x: number; y: number }; r: number }) {
  return (
    <g>
      <defs>
        {pairs.map((p, i) => (
          <radialGradient key={i} id={`${id}-hz${i}`}><stop offset="0" stopColor={CHROMA_HEX[p.colour]} stopOpacity="0.62" /><stop offset="0.5" stopColor={chromaMix(CHROMA_HEX[p.colour], 0.25)} stopOpacity="0.3" /><stop offset="1" stopColor={CHROMA_HEX[p.colour]} stopOpacity="0" /></radialGradient>
        ))}
      </defs>
      {paths.map((path, i) => (joined[i] ? [0.25, 0.75].map((k) => { const p = at(path[Math.round((path.length - 1) * k)]!); return <circle key={`${i}-${k}`} data-fx="" className="chroma-haze" style={{ "--fx-at": `${winAt(i)}ms` } as CSSProperties} cx={p.x} cy={p.y} r={r} fill={`url(#${id}-hz${i})`} />; }) : null))}
    </g>
  );
}

/** The win passes over the pairs one after another, two at a time. */
const winAt = (i: number) => Math.min(720, Math.floor(i / 2) * 180);

/** The win's light inside the tubes. */
function WinGlass({ lines, lit, tube }: { lines: readonly (string | null)[]; lit: ReadonlySet<number>; tube: number }) {
  if (!lit.size) return null;
  return (
    <g>
      {lines.map((d, i) => (d && lit.has(i) ? <path key={i} d={d} stroke="#ffffff" strokeWidth={tube * 0.92} strokeOpacity="0.2" data-fx="" className="chroma-glass" style={{ "--fx-at": `${winAt(i)}ms` } as CSSProperties} /> : null))}
    </g>
  );
}

function Spark({ id, at, r, delay }: { id: string; at: { x: number; y: number }; r: number; delay: number }) {
  return (
    <g data-fx="" className="chroma-spark" style={{ "--fx-at": `${350 + delay}ms`, transformOrigin: `${at.x}px ${at.y}px` } as React.CSSProperties}>
      <path d={`M${at.x - r} ${at.y}L${at.x} ${at.y - r * 0.05}L${at.x + r} ${at.y}L${at.x} ${at.y + r * 0.05}ZM${at.x} ${at.y - r * 0.34}L${at.x + r * 0.05} ${at.y}L${at.x} ${at.y + r * 0.34}L${at.x - r * 0.05} ${at.y}Z`} fill="#fff" opacity="0.9" />
      <circle cx={at.x} cy={at.y} r={r * 0.5} fill={`url(#${id}-shine)`} opacity="0.55" />
      <circle cx={at.x} cy={at.y} r={r * 0.13} fill="#fff" />
    </g>
  );
}

/** A line grows into each new square, and a joined line sends one light along itself (none under reduced motion). */
function useTubeGrowth(root: React.RefObject<SVGSVGElement | null>, paths: readonly number[][], joined: readonly boolean[], on: boolean): void {
  const before = useRef<{ paths: readonly number[][]; joined: readonly boolean[] } | null>(null);
  useLayoutEffect(() => {
    const was = before.current;
    before.current = { paths, joined };
    if (!on || !was || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    paths.forEach((path, i) => {
      const old = was.paths[i] ?? [];
      const tube = root.current?.querySelector(`[data-chroma-tube="${i}"]`);
      if (!tube || path.length !== old.length + 1 || path.length < 2 || !old.every((c, k) => c === path[k])) return;
      const first = tube.querySelector<SVGPathElement>("[data-chroma-body] path");
      if (!first || typeof first.animate !== "function") return;
      const all = first.getTotalLength(), from = all * ((path.length - 2) / (path.length - 1));
      tube.querySelectorAll<SVGPathElement>("[data-chroma-body] path").forEach((p) => p.animate([{ strokeDasharray: `${from} ${all}` }, { strokeDasharray: `${all} ${all}` }], { duration: 90, easing: "ease-out" }));
      const tip = first.getPointAtLength(from), end = first.getPointAtLength(all);
      tube.querySelector("[data-chroma-end]")?.animate([{ transform: `translate(${tip.x - end.x}px, ${tip.y - end.y}px)` }, { transform: "none" }], { duration: 90, easing: "ease-out" });
    });
    joined.forEach((j, i) => {
      if (!j || was.joined[i]) return;
      const body = root.current?.querySelector<SVGPathElement>(`[data-chroma-tube="${i}"] [data-chroma-body] path:nth-child(7)`);
      if (!body || typeof body.animate !== "function") return;
      const light = body.cloneNode() as SVGPathElement, all = body.getTotalLength(), dash = Math.min(60, all * 0.35);
      light.setAttribute("stroke", "#fff");
      light.setAttribute("stroke-opacity", "0.75");
      light.setAttribute("stroke-dasharray", `${dash} ${all + dash}`);
      body.after(light);
      const run = light.animate([{ strokeDashoffset: dash }, { strokeDashoffset: -all }], { duration: 420, easing: "ease-in-out", fill: "forwards" });
      run.onfinish = () => light.remove();
      run.oncancel = () => light.remove();
    });
  });
}
