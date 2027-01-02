import type { CSSProperties, PointerEvent as ReactPointerEvent, ReactNode, Ref } from "react";

import { PlayCount } from "@/components/frame/Placement";
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { wordHuntCols, wordHuntRows } from "@/lib/duel/types";
import { forageTileValue } from "@/lib/duel/wordRedesign";
import { squareBoard } from "@/lib/gameFrame/placement";
import { Burst } from "./wordScene/Burst";
import { between } from "./wordScene/WordScene";
import { timed, type SceneEnd } from "./wordScene/sceneEnd";
import "@/polish-word/forage-look.css";

/**
 * Forage's December 2026 look, the woodland (signed: word round 8; finishes final-3; performance-box-2): dark tiles on a
 * woodland ground, cream with a mint foot once a word has lit them, cyan while traced; the golden tile is always gold.
 * Display only, drawn for wordHuntRev 7.
 */

/** Where the woodland's pieces stand (signed at 390 × 844 and 375 × 667). */
export function foragePlace(w: number, h: number, easy?: { cols: number; rows: number }) {
  const top = between(h, 49.5, 80);
  if (easy) {
    // Easy keeps square tiles (the rule for Easy boards; its picture stretches them), in the middle of the board's room.
    const room = { width: w - 10, height: between(h, 526, 685) - 34 - top };
    const board = squareBoard(easy.cols, easy.rows, room, EASY_TILE);
    return { bar: between(h, 41, 50), board: { left: (w - board.width) / 2, top: top + (room.height - board.height) / 2, width: board.width, height: board.height }, word: between(h, 526, 685) };
  }
  const height = Math.min(between(h, 462, 564), (w - 10) * 1.62);
  return { bar: between(h, 41, 50), board: { left: 5, top, width: w - 10, height }, word: Math.min(top + height + 60, between(h, 526, 685)) };
}

const EASY_TILE = 78;

const pct = (n: number) => `${(n * 100).toFixed(3)}%`;

/** One leafy spray for the ground's corners, drawn once: leaves in pairs along a bowed stem. */
const SPRAY = (() => {
  const leaves: string[] = [];
  for (let i = 0; i < 7; i++) {
    const t = 0.05 + i * 0.145;
    const x = 100 * t, y = 62 * t * (1.55 - 0.55 * t);
    const lean = 40 - 22 * t;
    for (const side of [-1, 1]) {
      const a = ((lean + side * 48) * Math.PI) / 180;
      const l = 33 - 10 * t;
      const tip = [x + Math.cos(a) * l, y + Math.sin(a) * l], nx = -Math.sin(a) * 13, ny = Math.cos(a) * 13;
      const mx = (x + tip[0]!) / 2, my = (y + tip[1]!) / 2;
      leaves.push(`M${x.toFixed(1)} ${y.toFixed(1)}Q${(mx + nx).toFixed(1)} ${(my + ny).toFixed(1)} ${tip[0]!.toFixed(1)} ${tip[1]!.toFixed(1)}Q${(mx - nx).toFixed(1)} ${(my - ny).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
  }
  return leaves.join("");
})();

export function WoodlandGround({ end }: { end: SceneEnd | null }) {
  return (
    <>
      {[0, 1, 2, 3].map((i) => (
        <svg key={i} aria-hidden="true" className="fg-spray" data-at={i} viewBox="0 0 112 76"><path d="M0 0Q48 46 104 62" fill="none" stroke="currentColor" strokeWidth="1.2" /><path d={SPRAY} fill="currentColor" /></svg>
      ))}
      {end?.result === "loss" ? <span aria-hidden="true" data-t="" className="fg-night" style={timed(200, 1400)} /> : null}
    </>
  );
}

/** The word value against the target: bold white on the ground, its bar, and the target's own seed at the end. */
export function ForageTarget({ value, target, y, ended, className }: { value: number; target: number; y: number; ended?: boolean; className?: string }) {
  const share = target > 0 ? Math.min(1, value / target) : 0;
  return (
    <PlayCount size="large"><div className={`fg-target ${className ?? ""}`} style={{ top: y }} data-reached={share >= 1 ? "" : undefined}>
      <span className="fg-target-count"><span className="sr-only">Points </span>{value} / {target}</span>
      <span aria-hidden="true" className="fg-bar" data-end={ended ? "" : undefined}><i style={{ width: pct(share) }} /><b className="fg-bar-end" /></span>
    </div></PlayCount>
  );
}

type Trace = readonly number[];

/** The letter board. Its box is the grid's own: every tile the same share of it, so a finger is read as before. */
export function ForageBoard({ grid, path = [], pointer, golden, lit, gridRef, onPathStart, end, traces = [], style }: {
  grid: readonly string[];
  path?: Trace;
  /** The finger, in the board's 0–100 box. */
  pointer?: { x: number; y: number } | null;
  golden?: number | undefined;
  lit: ReadonlySet<number>;
  gridRef?: Ref<HTMLDivElement>;
  onPathStart?: ((cell: number, event: ReactPointerEvent) => void) | undefined;
  end?: SceneEnd | null;
  /** The banked words' traces, newest first (the fuse's route on a win). */
  traces?: readonly Trace[];
  style: CSSProperties;
}) {
  const N = wordHuntCols(grid as string[]);
  const rows = wordHuntRows(grid as string[]);
  const won = end?.result === "win";
  const fuse = won ? fuseOf(traces) : null;
  const shown = end ? [] : path;
  const almostLit = end?.result === "loss" && lit.size === grid.length - 1;
  /** A link running off a tile's lower right corner sends its value to the left. */
  const crossed = new Set<number>();
  shown.forEach((cell, i) => { for (const other of [shown[i - 1], shown[i + 1]]) if (other === cell + N + 1) crossed.add(cell); });
  const mid = (cell: number) => [((cell % N) + 0.5) * 100, (Math.floor(cell / N) + 0.5) * 100] as const;
  const link = (a: number, b: number): Line => {
    const [ax, ay] = mid(a), [bx, by] = mid(b);
    return [ax + (bx - ax) * 0.3, ay + (by - ay) * 0.3, ax + (bx - ax) * 0.71, ay + (by - ay) * 0.71];
  };
  const last = shown[shown.length - 1];
  return (
    <div data-wordhunt-board="" className="fg-board" style={{ ...style, "--fg-n": N, "--fg-rows": rows } as CSSProperties}>
      <div ref={gridRef} className="fg-grid">
        {grid.map((letter, cell) => {
          const traced = shown.includes(cell);
          const isGold = cell === golden;
          const look = isGold ? "gold" : traced ? "cyan" : lit.has(cell) ? "cream" : "dark";
          const at = fuse?.at.get(cell);
          return (
            <div
              key={cell}
              data-cell={cell}
              data-golden={isGold ? "" : undefined}
              data-bw-lit={traced ? "" : undefined}
              data-fg-lit={lit.has(cell) ? "lit" : "dark"}
              className="fg-place"
              style={{ left: pct((cell % N) / N), top: pct(Math.floor(cell / N) / rows), zIndex: at !== undefined ? 2 : undefined,
                ...(almostLit && !lit.has(cell) ? { outline: "2px solid var(--jz-gold)", outlineOffset: -2, borderRadius: 8 } : {}) }}
              onPointerDown={onPathStart ? (event) => onPathStart(cell, event) : undefined}
            >
              {at !== undefined ? <span aria-hidden="true" data-t="" className="fg-bed" style={timed(at, FLARE)} /> : null}
              <span className={look === "dark" ? "fg-dark" : "word-cap"} data-cap={look === "dark" || look === "cream" ? undefined : look} {...(at !== undefined ? { "data-t": "", style: timed(at, FLARE, { "--lean": `${cell % 2 ? 8 : -6}deg` } as CSSProperties) } : {})}>
                {at !== undefined ? <span aria-hidden="true" data-t="" className="fg-gold" style={timed(at + FLARE * 0.3, 130)} /> : null}
                <span>{letter === "QU" ? "Qu" : letter}</span>
                <i data-fg-value="" data-left={crossed.has(cell) ? "" : undefined} aria-hidden="true">{forageTileValue(letter)}</i>
                {at !== undefined ? <Burst style={timed(at + FLARE * 0.28, 230, { left: "50%", top: "26%", width: cell === traces[0]?.at(-1) ? "180%" : "150%", zIndex: 2 })} /> : null}
              </span>
            </div>
          );
        })}
      </div>
      <svg className="fg-links" viewBox={`0 0 ${N * 100} ${rows * 100}`} preserveAspectRatio="none" aria-hidden="true">
        {shown.slice(1).map((cell, i) => <Link key={`${shown[i]}-${cell}`} line={link(shown[i]!, cell)} />)}
        {last !== undefined && pointer ? <Link line={[...mid(last), pointer.x * N, pointer.y * rows]} tail /> : null}
        {end?.result === "loss" ? path.slice(1).map((cell, i) => <Link key={`${path[i]}-${cell}`} line={link(path[i]!, cell)} time={timed(500 + (path.length - 2 - i) * 260, 420)} />) : null}
        {fuse?.links.map(([a, b, t]) => <Link key={`${a}-${b}`} line={link(a, b)} gold time={timed(t, 180)} />)}
      </svg>
      {won ? [0, 1, 2, 3, 4, 5].map((i) => traces[i]?.[0]).map((cell, i) => cell === undefined ? null : (
        <span key={i} aria-hidden="true" data-t="" className="scene-star" style={timed(2700 + i * 110, 900, { left: pct(((cell % N) + (i % 2 ? 0.1 : 0.85)) / N), top: pct((Math.floor(cell / N) + 0.05) / rows), "--rest": 1 } as CSSProperties)} />
      )) : null}
    </div>
  );
}

type Line = readonly [number, number, number, number];
function Link({ line: [x1, y1, x2, y2], gold, tail, time }: { line: Line; gold?: boolean; tail?: boolean; time?: CSSProperties }) {
  return (
    <g className="fg-link" data-gold={gold ? "" : undefined} data-tail={tail ? "" : undefined} {...(time ? { "data-t": "", style: time } : {})}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} vectorEffect="non-scaling-stroke" />
      <line x1={x1} y1={y1} x2={x2} y2={y2} vectorEffect="non-scaling-stroke" />
    </g>
  );
}

/* ------------------------------------------------------------------ The word plaque */

export function ForagePlaque({ y, end, words, children, ...button }: {
  y: number;
  end: SceneEnd | null;
  /** The banked words' traces, newest first: a seed for each at the end. */
  words: readonly Trace[];
  children: ReactNode;
  disabled: boolean;
  onClick: () => void;
}) {
  const fuse = end?.result === "win" ? fuseOf(words) : null;
  const lit = Math.min(words.length, MOST_SEEDS);
  const seeds = end?.result === "win" ? lit : Math.max(7, lit);
  return (
    <div data-game-controls="actions" data-fg-entry="" className="fg-plaque-row" style={{ top: y }}>
      {end ? (
        <span aria-hidden="true" className="fg-plaque" data-seeds="">
          {Array.from({ length: seeds }, (_, i) => <i key={i} className="fg-seed">{i < lit ? <b data-t="" data-gold={fuse ? "" : undefined} style={timed(fuse ? (fuse.ends[Math.min(words.length - 1, Math.round((i * (words.length - 1)) / Math.max(1, lit - 1)))] ?? 0) : 200 + i * 120, 200)} /> : null}</i>)}
        </span>
      ) : <button type="button" data-fg-submit="" className="fg-plaque" aria-label="Submit" {...button}>{children}</button>}
    </div>
  );
}

/* ------------------------------------------------------------------ The finish */

export const FORAGE_FINISH_MS = { win: 3900, loss: 3500 } as const;
const MOST_SEEDS = 14;
/** One tile's lift and flare. */
const FLARE = 640;

/** The fuse: from the last word banked, then back through the others; when each tile catches, each link and each word's end. */
function fuseOf(traces: readonly Trace[]) {
  const order: number[] = [];
  const seen = new Set<number>();
  for (const trace of traces) for (const cell of trace) if (!seen.has(cell)) { seen.add(cell); order.push(cell); }
  const step = Math.min(150, 2500 / Math.max(1, order.length - 1));
  const at = new Map(order.map((cell, i) => [cell, Math.round(80 + i * step)]));
  const links: [number, number, number][] = [];
  const joined = new Set<string>();
  const ends = traces.map((trace) => {
    trace.forEach((cell, i) => {
      const from = trace[i - 1];
      if (from === undefined) return;
      const key = from < cell ? `${from}-${cell}` : `${cell}-${from}`;
      if (joined.has(key)) return;
      joined.add(key);
      links.push([from, cell, Math.max(at.get(from)!, at.get(cell)!) + FLARE * 0.6]);
    });
    return Math.max(...trace.map((cell) => at.get(cell)!)) + FLARE * 0.8;
  }).sort((a, b) => a - b);
  return { at, links, ends };
}

/* ------------------------------------------------------------------ The performance box */

/** The golden tile's letter (display only): it rises from the board as the rosette's keystone, then shows the score. */
let keystone = "";
export const setForageKeystone = (letter: string) => { keystone = letter; };

const BODY = "96,0 83,42 23,60 4,99 0,180 29,233 70,247 80,297 230,297 240,247 281,233 310,180 306,99 287,60 227,42 214,0";
const LEAVES = [[27, 91, -4], [39, 84, 4], [52.5, 77, 9], [65, 70, 16], [77, 63, 22], [88, 57, 28]] as const;

/** Pale flecks in the rosette's wood, drawn once. */
const FLECKS = Array.from({ length: 130 }, (_, i) => `M${(20 + ((i * 97.3) % 270)).toFixed(1)} ${(104 + ((i * 41.7) % 100)).toFixed(1)}h${i % 3 ? 0.8 : 1.4}`).join("");

/** The woodland rosette: the gold tile rises from the board and wooden leaves open around its seed counters. */
export function WoodlandRosetteBox() {
  const box = usePerformanceBox();
  const digits = /^\d+$/.test(box.score.text);
  const n = box.parts.length;
  const mid = (n - 1) / 2;
  const pitch = n > 3 ? 74 : n === 2 ? 104 : 92;
  return (
    <div data-woodland-rosette="" data-still={box.still ? "" : undefined} className="fg-rosette">
      <svg aria-hidden="true" viewBox="0 0 310 300">
        <defs>
          <linearGradient id="fg-body" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#66835a" /><stop offset="0.22" stopColor="#4a6b4c" /><stop offset="0.4" stopColor="#1f4838" /><stop offset="0.55" stopColor="#173f34" /><stop offset="0.8" stopColor="#33593f" /><stop offset="1" stopColor="#2a4f3b" /></linearGradient>
          <linearGradient id="fg-leaf"><stop offset="0" stopColor="#4a9461" /><stop offset="0.45" stopColor="#7dbb72" /><stop offset="0.55" stopColor="#8cc87e" /><stop offset="1" stopColor="#6fae79" /></linearGradient>
        </defs>
        <polygon points={BODY} fill="url(#fg-body)" stroke="#b0b079" strokeWidth="1.7" strokeLinejoin="round" />
        <path d={FLECKS} stroke="#b9d3b4" strokeOpacity="0.3" strokeWidth="0.8" />
        {[1, -1].map((side) => (
          <g key={side} transform={side < 0 ? "translate(310 0) scale(-1 1)" : undefined}>
            {LEAVES.map(([x, y, turn], i) => <g key={i} transform={`translate(${x} ${y}) rotate(${turn})`}><g className="fg-leaf" style={{ animationDelay: `${240 + i * 45}ms` }}><ellipse rx="8.7" ry="22" fill="url(#fg-leaf)" /><path d="M0 -20Q1.6 0 0 20" fill="none" stroke="#c4ec9c" strokeWidth="1" /></g></g>)}
          </g>
        ))}
      </svg>
      <div className="fg-keystone">
        {keystone && !box.still ? <span aria-hidden="true">{keystone}</span> : null}
        <strong data-words={digits ? undefined : ""}>{box.score.text}</strong>
      </div>
      <dl>
        {box.parts.map((part, i) => (
          <div key={part.name} style={{ left: 155 + (i - mid) * pitch, top: 148 - (Math.abs(i - mid) < 0.6 && n > 2 ? 13.5 : 0), width: n > 3 ? 70 : n === 2 ? 92 : 82, height: n > 3 ? 70 : n === 2 ? 92 : 82, animationDelay: `${420 + i * 90}ms` }}>
            <dt>{part.name}</dt><dd data-words={/^\d+$/.test(part.text) ? undefined : ""}>{part.text.replace(/ (?=(s|of)\b.*\d)/, "\u00a0")}</dd>
          </div>
        ))}
      </dl>
      <p>{box.line}</p>
      <button type="button" onClick={box.button.onPress}>{box.button.label}</button>
    </div>
  );
}
