/**
 * Lightbender as signed (December 2026, docs/build-dec-2026/): the dark blue floor edge to edge, blue bricks, cut gems
 * that point the way the beam must run, faceted bombs, the red beam, and its two finishes. Display only: the pieces, the
 * beam and what it lit are the stage's own. laserRev 5 rounds use it; older stamps keep laser.tsx's board.
 */
import { memo, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";

import { useLaserCues } from "@/components/puzzles/pattern/laserArt";
import { laserSplitterCells, useLaserPieceFx } from "@/components/puzzles/pattern/laserFx";
import { isGlass, isSplitter, reflect, sideOf, type BeamTrace } from "@/lib/duel/laser";
import { LASER_COLS, type BeamDir, type LaserPuzzleData, type MirrorKind, type MirrorPlacement } from "@/lib/duel/types";
import { useSolveMoment } from "@/lib/fx/patternFx";
import { squareBoard } from "@/lib/gameFrame/placement";

import type { FinishClock } from "./lookKit";
import { LightBomb, LightBrick, LightDefs, LightGem, LightLamp, LightMirror, LightSplitter, WAYS } from "./lightArt";
import "./light.css";

export const LIGHT_FINISH_MS = { win: 3800, loss: 3200 } as const;
const N = LASER_COLS;

/** The board in a `w` × `h` space: Easy's squares (no splitter) stay square; the others fill the height, as signed. */
export function lightSize(square: boolean, w: number, h: number): { w: number; h: number } {
  if (square) {
    const board = squareBoard(N, N, { width: w, height: h }, Infinity);
    return { w: board.width, h: board.height };
  }
  const wide = Math.min(w / N, h / N / 0.9);
  return { w: Math.floor(wide * N), h: Math.floor(Math.min(h, wide * 1.85 * N)) };
}

interface Beam {
  /** Each branch, in squares: 0.5 is a square's middle. */
  lines: [number, number][][];
  /** Where branches meet a wall or a bomb, and where they leave the board. */
  stops: [number, number][];
  exits: [number, number][];
}

const headingOf = (a: number, b: number): BeamDir => (b === a + 1 ? "R" : b === a - 1 ? "L" : b > a ? "D" : "U");

/** The headings light has come into a square on, first first. */
function entered(paths: readonly (readonly number[])[], cell: number): BeamDir | null {
  for (const path of paths) {
    const i = path.indexOf(cell, 1);
    if (i > 0) return headingOf(path[i - 1]!, cell);
  }
  return null;
}

/** The beam's lines from its squares; `done`: each branch runs on to the wall's face or the board's edge. */
function beamOf(paths: readonly (readonly number[])[], data: LaserPuzzleData, placed: readonly MirrorPlacement[], done: boolean): Beam {
  const mid = (c: number): [number, number] => [(c % N) + 0.5, Math.floor(c / N) + 0.5];
  const walls = new Set(data.blocks), bombs = new Set(data.bombs), beam: Beam = { lines: [], stops: [], exits: [] };
  paths.forEach((path, k) => {
    if (!path.length || (k && path.length < 2)) return;
    const line = path.map(mid), last = path[path.length - 1]!;
    if (done && bombs.has(last)) beam.stops.push(mid(last));
    else if (done) {
      const piece = placed.find((p) => p.cell === last && !isSplitter(p.kind));
      let way = path.length > 1 ? headingOf(path[path.length - 2]!, last) : data.dir;
      if (piece) way = reflect(way, piece.kind);
      const [dx, dy] = WAYS[way], [x, y] = mid(last), tip: [number, number] = [x + dx / 2, y + dy / 2];
      line.push(tip);
      const out = tip[0] <= 0 || tip[0] >= N || tip[1] <= 0 || tip[1] >= N;
      if (out) beam.exits.push(tip);
      else if (walls.has(last + dx + dy * N)) beam.stops.push(tip);
    }
    if (line.length > 1) beam.lines.push(line);
  });
  return beam;
}

/** The two ways out of a placed splitter: straight on, and the copy to its side of the beam last seen through it. */
export function splitterWays(kind: MirrorKind | null, heading: BeamDir | null): BeamDir[] {
  if (kind && isGlass(kind)) return [heading ?? "U", sideOf(heading ?? "U", kind)];
  return kind === "S-" ? ["U", "D"] : ["L", "R"];
}

type Hue = "red" | "mint" | "amber";
const HUES: Record<Hue, readonly [string, string, string]> = { red: ["#ff3a16", "#ff431a", "#fff6c8"], mint: ["#5ff5d0", "#a4fbe2", "#fff4e6"], amber: ["#d9480e", "#e07a16", "#ffd98c"] };

function BeamInk({ d, s, hue }: { d: string; s: number; hue: Hue }) {
  const [glow, body, core] = HUES[hue];
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={glow} strokeOpacity="0.1" strokeWidth={s * 0.56} />
      <path d={d} stroke={glow} strokeOpacity="0.13" strokeWidth={s * 0.44} />
      <path d={d} stroke={glow} strokeOpacity="0.27" strokeWidth={s * 0.32} />
      <path d={d} stroke={body} strokeWidth={s * (hue === "mint" ? 0.25 : 0.19)} />
      <path d={d} className="light-core" stroke={core} strokeWidth={s * (hue === "mint" ? 0.1 : 0.08)} />
    </g>
  );
}

export interface LightMarks {
  wrong: readonly number[];
  missing: readonly MirrorPlacement[];
  unlit: readonly number[];
}

export interface LightBoardProps {
  w: number;
  h: number;
  data: LaserPuzzleData;
  placed: MirrorPlacement[];
  /** The beam on screen (as far as it has run), or the last shot's, and whether it has run its length. */
  beam?: readonly (readonly number[])[] | null;
  done?: boolean;
  /** The pieces have changed since that shot: its beam is only a memory. */
  stale?: boolean;
  /** The paths that say which way light last went through a splitter. */
  seen?: readonly (readonly number[])[] | null;
  lit?: number[];
  hitBomb?: boolean;
  /** Where a drag would drop, and what it holds. */
  ghost?: { cell: number; kind: MirrorKind } | null;
  marks?: LightMarks | null;
  live?: boolean;
  solved?: boolean;
  firing?: boolean;
  gridRef?: React.RefObject<HTMLDivElement | null> | undefined;
  onPointerDown?: ((event: React.PointerEvent<HTMLDivElement>) => void) | undefined;
  clock?: FinishClock | null;
  /** The shot a finish shows: the winning one, or the loss's best safe one. */
  trace?: BeamTrace | null;
  /** That shot's gems in the order its light reached them. */
  order?: readonly number[];
}

const NONE: number[] = [];

/** The floor and everything that never moves in a round. */
const Floor = memo(function Floor({ id, w, h, blocks }: { id: string; w: number; h: number; blocks: readonly number[] }) {
  const cw = w / N, ch = h / N;
  let grid = "";
  for (let i = 1; i < N; i++) grid += `M${(i * cw).toFixed(1)} 0V${h}M0 ${(i * ch).toFixed(1)}H${w}`;
  return (
    <>
      <rect width={w} height={h} rx="5" fill={`url(#${id}-floor)`} />
      <path d={grid} stroke="#040d19" strokeOpacity="0.72" strokeWidth="1.2" />
      {blocks.map((c) => <use key={c} href={`#${id}-brick`} x={(c % N) * cw + 0.6} y={Math.floor(c / N) * ch + 0.6} />)}
    </>
  );
});

function WinArt({ id, order, x, y, s, at, w, h }: { id: string; order: readonly number[]; x: number; y: number; s: number; at: (cell: number) => { x: number; y: number }; w: number; h: number }) {
  // The fans open towards the board's longer side.
  const turn = y > h * 0.62 ? 180 : 0, long = Math.hypot(w, h);
  const step = Math.min(210, 1050 / Math.max(1, order.length));
  return (
    <>
      <g clipPath={`url(#${id}-board)`}>
        <g transform={`translate(${x} ${y}) rotate(${turn})`}>
          {[[20, 8, "sky"], [28, 5, "plum"], [-21, 8, "sky"], [-13, 4, "plum"]].map(([a, b, tone], i) => {
            const edge = (deg: number) => `${(Math.tan((deg * Math.PI) / 180) * long).toFixed(1)} ${long.toFixed(1)}`;
            return (
              <g key={i} data-fx="" className="light-fan" style={{ "--fx-at": `${650 + (i % 3) * 90}ms` } as CSSProperties}>
                {[2, 1.85, 1.7, 1.55, 1.4, 1.25, 1.1, 0.95, 0.8, 0.65, 0.5, 0.35, 0.2].map((k) => <polygon key={k} points={`0,0 ${edge((a as number) - (b as number) * k)} ${edge((a as number) + (b as number) * k)}`} fill={`url(#${id}-${tone})`} opacity="0.115" />)}
              </g>
            );
          })}
        </g>
      </g>
      <g transform={`translate(${x} ${y})`}>
        <circle data-fx="" className="light-violet" r={s * 2.1} fill={`url(#${id}-violet)`} />
        <g data-fx="" className="light-flash">
          <circle r={s * 1.75} fill={`url(#${id}-white)`} />
          <ellipse rx={s * 2.4} ry={s * 0.07} fill="#fffbe8" opacity="0.9" />
        </g>
      </g>
      {order.map((cell, i) => (
        <g key={cell} transform={`translate(${at(cell).x} ${at(cell).y})`}>
          <g data-fx="" className="light-ring" style={{ "--fx-at": `${180 + i * step}ms` } as CSSProperties}>
            <circle r={s * 1.15} fill={`url(#${id}-cyan)`} />
            <path d={`M0 ${-s * 0.82}L${s * 0.82} 0 0 ${s * 0.82} ${-s * 0.82} 0Z`} fill="none" stroke="#7ffbf4" strokeWidth="2.200" />
          </g>
        </g>
      ))}
    </>
  );
}

export function LightBoard({ w, h, data, placed, beam = null, done = true, stale = false, seen = null, lit = NONE, hitBomb = false, ghost = null, marks = null, live = false, solved = false, firing = false, gridRef, onPointerDown, clock, trace, order = NONE }: LightBoardProps) {
  const id = useId().replace(/[^A-Za-z0-9_-]/g, "");
  const cw = w / N, ch = h / N, s = Math.min(cw, ch), r = s * 0.45, corner = Math.min(8, Math.max(3, s * 0.14));
  const at = (cell: number) => ({ x: ((cell % N) + 0.5) * cw, y: (Math.floor(cell / N) + 0.5) * ch });
  const won = clock?.outcome.result === "win", lost = clock?.outcome.result === "loss";
  const paths = clock ? (trace?.paths ?? null) : beam;
  const run = useMemo(() => (paths ? beamOf(paths, data, placed, done || Boolean(clock)) : null), [paths, data, placed, done, clock]);
  const d = run?.lines.map((line) => line.map(([x, y], i) => `${i ? "L" : "M"}${(x * cw).toFixed(1)} ${(y * ch).toFixed(1)}`).join("")).join("") ?? "";
  const shown = clock ? (trace?.gemsLit ?? NONE) : lit, litSet = new Set(shown);
  const from = new Map((data.directionalGems ?? []).map((gem) => [gem.cell, gem.from]));
  const glasses = [...placed.filter((p) => isSplitter(p.kind)), ...(data.splitters ?? []).map((cell) => ({ cell, kind: null }))];
  const board = useRef<HTMLDivElement>(null);
  useSolveMoment(live && solved, "laser.solve");
  useLaserCues({ live, placed, firing, litCount: lit.length, bombHit: firing && hitBomb });
  useLaserPieceFx({ live, board, placed, firing, litGems: lit, reached: beam ? [...new Set(beam.flat())].join(",") : "", splitterCells: laserSplitterCells(data.splitters ?? NONE, placed).join(","), bombHit: hitBomb });

  // The win's light fans out of the splitter; a deal without one fans it out of the last gem lit.
  const heart = at(glasses[0]?.cell ?? order[order.length - 1] ?? data.source);
  const exit = run?.exits[run.exits.length - 1] ?? run?.stops[run.stops.length - 1] ?? null;
  const gem = (cell: number) => (
    <g key={cell} transform={`translate(${at(cell).x} ${at(cell).y})`}>
      <g data-laser-cell={cell} role="img" aria-label={litSet.has(cell) ? "Gem lit" : "Gem"} className="light-piece">
        <g className="laser-gem light-piece" data-gem-state={litSet.has(cell) ? "lit" : "dark"} data-gem-from={from.get(cell)}>
          <LightGem id={id} lit={litSet.has(cell)} from={from.get(cell)} r={r} />
        </g>
      </g>
    </g>
  );
  return (
    <div ref={board} className="light-board" data-light-board="" data-close={lost && data.gems.length - litSet.size === 1 || undefined} data-ending={clock?.outcome.result} style={{ width: w, height: h, "--puzzle-cell-radius": `${corner}px`, ...clock?.style } as CSSProperties} onPointerDown={onPointerDown}>
      <svg className="light-svg" width={w} height={h} viewBox={`0 0 ${w} ${h}`} fill="none">
        <defs>
          <LightDefs id={id} />
          <LightBrick id={id} cw={cw - 1.2} ch={ch - 1.2} />
          <radialGradient id={`${id}-floor`} gradientUnits="userSpaceOnUse" cx={w * 0.34} cy={h * 0.3} r={Math.max(w, h) * 0.82}><stop offset="0" stopColor="#1d4a66" /><stop offset="0.5" stopColor="#0f2c43" /><stop offset="1" stopColor="#04101f" /></radialGradient>
          {clock ? (
            <>
              <radialGradient id={`${id}-warm`}><stop offset="0" stopColor="#fffbe6" /><stop offset="0.4" stopColor="#ffd998" stopOpacity="0.75" /><stop offset="1" stopColor="#ffab4a" stopOpacity="0" /></radialGradient>
              <clipPath id={`${id}-board`}><rect width={w} height={h} rx="5" /></clipPath>
              {[["sky", "#5cc4ff"], ["plum", "#9a6cff"]].map(([name, ink]) => (
                <radialGradient key={name} id={`${id}-${name}`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r={Math.max(heart.y, h - heart.y) + s}><stop offset="0" stopColor="#fff" stopOpacity="0.85" /><stop offset="0.2" stopColor={ink} stopOpacity="0.62" /><stop offset="1" stopColor={ink} stopOpacity="0.2" /></radialGradient>
              ))}
            </>
          ) : null}
        </defs>
        <Floor id={id} w={w} h={h} blocks={data.blocks} />
        {d ? (
          <g className="light-beam" data-laser-last={beam && stale ? "" : undefined} data-stale={stale && !clock ? "" : undefined}>
            <BeamInk d={d} s={s} hue={!clock ? "red" : won ? "mint" : "amber"} />
            {clock ? <g data-fx="" className="light-was"><BeamInk d={d} s={s} hue="red" /></g> : null}
          </g>
        ) : null}
        {firing && !done && run ? run.lines.map((line, i) => { const [x, y] = line[line.length - 1]!; return <circle key={i} cx={x * cw} cy={y * ch} r={s * 0.17} fill="#fff6d8" stroke="#ff8a4a" strokeWidth={s * 0.08} />; }) : null}
        {!clock && !stale && run ? run.stops.map(([x, y], i) => <circle key={i} cx={x * cw} cy={y * ch} r={s * 0.62} fill={`url(#${id}-ember)`} />) : null}
        <g transform={`translate(${at(data.source).x} ${at(data.source).y})`}>
          <g className="laser-emitter light-piece" role="img" aria-label="Laser" data-emitter-dir={data.dir}><LightLamp id={id} dir={data.dir} r={r} /></g>
        </g>
        {data.bombs.map((cell) => {
          const hit = hitBomb && !stale && Boolean(paths?.some((path) => path[path.length - 1] === cell));
          return (
            <g key={cell} transform={`translate(${at(cell).x} ${at(cell).y})`}>
              <g data-laser-cell={cell} role="img" aria-label="Bomb" className={`light-piece ${hit ? "laser-bomb-hit" : ""}`}><LightBomb id={id} hit={hit} r={r} /></g>
            </g>
          );
        })}
        {placed.filter((p) => !isSplitter(p.kind)).map((p) => (
          <g key={p.cell} transform={`translate(${at(p.cell).x} ${at(p.cell).y})`} data-mirror={p.kind}>
            <g data-mirror-cell={p.cell} className="light-piece"><LightMirror kind={p.kind} r={r} /></g>
          </g>
        ))}
        {/* The win's veil lies over everything but the gems and the splitter. */}
        {won ? <rect data-fx="" className="light-wash" width={w} height={h} rx="5" fill="#4f6a86" /> : null}
        {glasses.map((p) => {
          const ways = splitterWays(p.kind, entered(seen ?? paths ?? [], p.cell));
          return (
            <g key={p.cell} transform={`translate(${at(p.cell).x} ${at(p.cell).y})`}>
              <g data-laser-cell={p.cell} data-ways={ways.join("")} role="img" aria-label={p.kind && isGlass(p.kind) ? `Glass splitter, copy to the ${p.kind === "GL" ? "left" : "right"}` : "Splitter"} className="light-piece"><LightSplitter id={id} ways={ways} r={r} /></g>
            </g>
          );
        })}
        {data.gems.filter((c) => !lost || litSet.has(c)).map(gem)}
        {ghost ? (
          <g transform={`translate(${at(ghost.cell).x} ${at(ghost.cell).y})`}>
            <rect x={-cw / 2 + 1.5} y={-ch / 2 + 1.5} width={cw - 3} height={ch - 3} rx={corner} fill="#ffcf3f" fillOpacity="0.12" stroke="#ffcf3f" strokeWidth="2" strokeDasharray="5 4" />
            {isSplitter(ghost.kind) ? <LightSplitter id={id} ways={splitterWays(ghost.kind, null)} r={r} faint /> : <LightMirror kind={ghost.kind} r={r} faint />}
          </g>
        ) : null}
        {marks ? (
          <g strokeWidth={Math.max(2, s * 0.07)}>
            {marks.missing.map((p) => (
              <g key={`m${p.cell}`} data-mark="missing" data-cell={p.cell} transform={`translate(${at(p.cell).x} ${at(p.cell).y})`}>
                {isSplitter(p.kind) ? <LightSplitter id={id} ways={splitterWays(p.kind, null)} r={r} faint /> : <LightMirror kind={p.kind} r={r} faint />}
                <rect x={-cw / 2 + 1.5} y={-ch / 2 + 1.5} width={cw - 3} height={ch - 3} rx={corner} stroke="#ffcf3f" strokeDasharray={`${s * 0.14} ${s * 0.1}`} />
              </g>
            ))}
            {marks.wrong.map((c) => <rect key={`w${c}`} data-mark="wrong" data-cell={c} x={at(c).x - cw / 2 + 1.5} y={at(c).y - ch / 2 + 1.5} width={cw - 3} height={ch - 3} rx={corner} fill="#ff4d5e" fillOpacity="0.16" stroke="#ff5a68" />)}
            {marks.unlit.map((c) => <circle key={`u${c}`} data-mark="unlit" data-cell={c} cx={at(c).x} cy={at(c).y} r={s * 0.5} stroke="#ff5a68" strokeDasharray={`${s * 0.12} ${s * 0.09}`} />)}
          </g>
        ) : null}
        {won ? <WinArt id={id} order={order} x={heart.x} y={heart.y} s={s} at={at} w={w} h={h} /> : null}
        {lost ? (
          <>
            <rect data-fx="" className="light-dusk" width={w} height={h} rx="5" fill="#06182b" />
            {data.gems.filter((c) => !litSet.has(c)).map(gem)}
            {glasses[0] && d ? <g data-fx="" className="light-last"><circle cx={heart.x} cy={heart.y} r={s * 1.9} fill={`url(#${id}-violet)`} opacity="0.5" /><circle cx={heart.x} cy={heart.y} r={s * 1.5} fill={`url(#${id}-white)`} opacity="0.8" /></g> : null}
            <g clipPath={`url(#${id}-board)`}>
              <g transform={exit ? `translate(${exit[0] * cw} ${exit[1] * ch})` : `translate(${at(data.source).x} ${at(data.source).y})`}>
                <g data-fx="" className="light-escape"><circle r={s * 1.7} fill={`url(#${id}-ember)`} /><circle r={s * 0.62} fill={`url(#${id}-warm)`} /></g>
                {[0.8, 1.02, 1.3].map((k, i) => <circle key={k} data-fx="" className="light-ripple" r={s * k} stroke="#ffb45e" strokeWidth="1.400" style={{ "--fx-at": `${200 + i * 160}ms` } as CSSProperties} />)}
              </g>
            </g>
          </>
        ) : null}
      </svg>
      <div ref={gridRef} className="light-grid" />
    </div>
  );
}

/** The board at the size its place allows; `flat`: the reveal's square one. */
export function LightFit({ flat = false, ...props }: Omit<LightBoardProps, "w" | "h"> & { flat?: boolean }) {
  const place = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const el = place.current;
    if (!el) return;
    const read = () => setRoom((was) => (was && was.w === el.clientWidth && was.h === el.clientHeight ? was : { w: el.clientWidth, h: el.clientHeight }));
    read();
    const seen = new ResizeObserver(read);
    seen.observe(el);
    return () => seen.disconnect();
  }, []);
  const size = !room || room.w <= 0 || room.h <= 0 ? null : flat ? { w: room.w, h: room.h } : lightSize(!props.data.splitterPieces && !props.data.splitters?.length, Math.min(room.w - 4, 620), room.h - 4);
  return <div ref={place} className={flat ? "light-flat" : "light-place"}>{size ? <LightBoard {...props} w={size.w} h={size.h} /> : null}</div>;
}

/** A piece on the bottom row: what it is and how many are left. */
export function LightTool({ splitter }: { splitter: boolean }) {
  const id = useId().replace(/[^A-Za-z0-9_-]/g, "");
  return (
    <svg width="30" height="30" viewBox="-15 -15 30 30" fill="none" aria-hidden="true">
      {splitter ? <><defs><LightDefs id={id} /></defs><LightSplitter id={id} ways={["U", "L"]} r={12.5} /></> : <LightMirror kind="/" r={16} />}
    </svg>
  );
}
