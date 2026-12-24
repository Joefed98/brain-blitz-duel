/**
 * Lookout's look, finish and performance box (the December looks build, "Starlight" and "Route chart"; wordSearchRev 8):
 * white letters straight on a night sky, each found word a filled capsule in its own colour, the leftover letters gold,
 * and the message in spaced letters with a reading light at the gap last touched. Older stamps keep their own look
 * (wordSearch.tsx). Display only: every tap, drag, Check and score is wordSearch.tsx's, as before.
 */
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";

import type { useGridPointer } from "@/components/puzzles/GridDrag";
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { spaced } from "@/lib/duel/wordPlay/lookout";
import { prefersReducedMotion } from "@/lib/motion";
import type { StoredRun } from "@/lib/roundEnd/storedRun";
import "@/polish-word/looks/lookout.css";
import { Flare, LookButton, NoInstructions, partLabel, Spark, storedFigure, type LookFinish } from "./kit";

type Path = readonly number[];

/** The found words' colours, in the order they are found: top, middle and foot of each capsule. */
const ROUTES = ["magenta", "blue", "violet", "teal"] as const;
const STOPS: Record<(typeof ROUTES)[number], readonly [string, string, string]> = {
  magenta: ["#a63d80", "#9e3177", "#942e74"],
  blue: ["#2866b0", "#1b5bab", "#1955a2"],
  violet: ["#644fd6", "#5842d2", "#523cca"],
  teal: ["#1a6e84", "#0a647a", "#085d74"],
};
/** Half a capsule's thickness, in cells. */
const R = 0.4;

/** A run's two ends in cell widths; `k` is how tall a cell stands for its width (1 on Easy and in the reveal). */
const ends = (path: Path, cols: number, k: number) => {
  const a = path[0]!;
  const b = path.at(-1)!;
  return { x1: (a % cols) + 0.5, y1: (Math.floor(a / cols) + 0.5) * k, x2: (b % cols) + 0.5, y2: (Math.floor(b / cols) + 0.5) * k };
};

/** A capsule round a run of cells as a path, `r` cells round its line. */
function capsulePath(path: Path, cols: number, k: number, r = R): string {
  const { x1, y1, x2, y2 } = ends(path, cols, k);
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const f = (v: number) => Number(v.toFixed(3));
  // The caps reach a little past the letter, as the signed capsules do.
  const ux = (x2 - x1) / len;
  const uy = (y2 - y1) / len;
  const nx = -uy * r;
  const ny = ux * r;
  const e = 0.03;
  const [ax, ay, bx, by] = [x1 - ux * e, y1 - uy * e, x2 + ux * e, y2 + uy * e];
  return `M${f(ax + nx)} ${f(ay + ny)}L${f(bx + nx)} ${f(by + ny)}A${r} ${r} 0 0 0 ${f(bx - nx)} ${f(by - ny)}L${f(ax - nx)} ${f(ay - ny)}A${r} ${r} 0 0 0 ${f(ax + nx)} ${f(ay + ny)}Z`;
}

const slanted = (path: Path, cols: number) => {
  const { x1, y1, x2, y2 } = ends(path, cols, 1);
  return x1 !== x2 && y1 !== y2;
};

/** The letters and their capsules. `size` squares across, `rows` down: the cells are always square. */
export function LookoutBoard({ grid, size, rows, found, live, bad, missed = [], leftover, pointer, children }: {
  grid: string;
  size: number;
  rows: number;
  found: readonly Path[];
  live?: Path;
  bad?: Path;
  /** The reveal: words not found, as open outlines. */
  missed?: readonly Path[];
  /** Once every word is found: the squares no word used, gold. */
  leftover?: ReadonlySet<number> | null;
  pointer?: ReturnType<typeof useGridPointer>;
  /** What a finish lays between the capsules and the letters, given the cells' height for their width. */
  children?: ((k: number) => ReactNode) | undefined;
}) {
  // The levels above Easy let their rows open out into spare room (lookout.css): the capsules follow the real cells.
  const box = useRef<HTMLDivElement | null>(null);
  const [k, setK] = useState(1);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      if (el.clientWidth === 0) return;
      // The capsules' end radius as drawn (px): answer-board-size-check reads it, so the answer board can't shrink unseen.
      el.parentElement?.style.setProperty("--puzzle-cell-radius", `${((el.clientWidth / size) * R).toFixed(3)}px`);
      setK(Math.round((el.clientHeight / rows / (el.clientWidth / size)) * 100) / 100 || 1);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, [rows, size]);
  const used = new Set(found.flat());
  const missedCells = new Set(missed.flat());
  // The slanted capsules lie under the straight ones.
  const order = found.map((path, i) => ({ path, i })).sort((a, b) => Number(slanted(b.path, size)) - Number(slanted(a.path, size)));
  return (
    <div ref={pointer?.ref} {...(pointer ? pointer.handlers : {})} data-play-area="" className="lk-board" style={{ ...pointer?.handlers.style, ["--cols" as string]: size, ["--rows" as string]: rows }}>
      <div ref={box} className="lk-measure" aria-hidden="true" />
      <svg className="lk-routes" viewBox={`0 0 ${size} ${rows * k}`} preserveAspectRatio="none" aria-hidden="true">
        <defs>
          {ROUTES.map((name) => (
            <linearGradient key={name} id={`lk-${name}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={STOPS[name][0]} />
              <stop offset="0.5" stopColor={STOPS[name][1]} />
              <stop offset="1" stopColor={STOPS[name][2]} />
            </linearGradient>
          ))}
        </defs>
        {missed.map((path, i) => (
          <path key={`m${i}`} data-ws-missed-line="" className="lk-missed" d={capsulePath(path, size, k)} />
        ))}
        {order.map(({ path, i }) => (
          <path key={path.join(".")} data-ws-line={i} className="lk-route" fill={`url(#lk-${ROUTES[i % ROUTES.length]})`} d={capsulePath(path, size, k)} />
        ))}
        {live?.length ? <path className="lk-live" d={capsulePath(live, size, k)} /> : null}
        {bad?.length ? <path className="lk-bad" d={capsulePath(bad, size, k)} /> : null}
      </svg>
      {children?.(k)}
      <div className="lk-letters" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }}>
        {Array.from({ length: size * rows }, (_, cell) => (
          <span key={cell} data-ws-cell={cell} data-ws-found={used.has(cell) ? "" : undefined} data-ws-line-cell={leftover ? (leftover.has(cell) ? "line" : "used") : undefined} data-missed={missedCells.has(cell) && !used.has(cell) ? "" : undefined}>
            {grid[cell]}
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * The message's rows: about even, a row ending at a gap the player has set whenever one stands near, so the letters keep
 * their places as gaps come and go.
 */
export function messageRows(count: number, gaps: readonly number[]): [number, number][] {
  const n = count <= 13 ? 1 : count <= 25 ? 2 : 3;
  const cuts: number[] = [0];
  for (let r = 1; r < n; r++) {
    const even = Math.round((count * r) / n);
    const near = gaps.filter((g) => g > cuts[r - 1]! + 2 && Math.abs(g - even) <= 3).sort((a, b) => Math.abs(a - even) - Math.abs(b - even))[0];
    cuts.push(near ?? even);
  }
  cuts.push(count);
  return cuts.slice(1).map((to, i) => [cuts[i]!, to]);
}

function Message({ letters, gaps, onGap, cursor, disabled, lit, ended }: { ended: boolean; letters: string; gaps: readonly number[]; onGap: (gap: number) => void; cursor: number | null; disabled: boolean; lit: boolean }) {
  const on = new Set(gaps);
  const rows = messageRows(letters.length, gaps);
  // Every row the same pitch: the widest one sets it.
  const units = Math.max(...rows.map(([from, to]) => to - from + gaps.filter((g) => g > from && g < to).length));
  return (
    <div className="lk-message" data-rows={rows.length} style={{ ["--units" as string]: units + 0.6 }}>
      {rows.map(([from, to], r) => (
        <div key={r} className="lk-line" style={{ ["--row" as string]: r }}>
          {[...letters.slice(from, to)].map((ch, k) => {
            const gap = from + k + 1;
            const set = on.has(gap);
            const last = gap === to;
            return (
              <span key={gap} className="lk-letter" data-gap={set && !last ? "" : undefined} data-cursor={cursor === gap && !lit && !ended ? (set ? "on" : "off") : undefined} data-joins={last && !set && gap < letters.length ? "" : undefined} style={{ ["--k" as string]: k }}>
                <b>{ch}</b>
                {gap < letters.length ? (
                  <button type="button" data-ws-gap={gap} aria-label={`${set ? "Remove" : "Add"} the space after letter ${gap}, ${ch}`} aria-pressed={set} disabled={disabled} onClick={() => onGap(gap)}>
                    <i aria-hidden="true" />
                  </button>
                ) : null}
              </span>
            );
          })}
          {lit ? (
            <span className="lk-underline" aria-hidden="true">
              <Spark className="lk-reader" />
            </span>
          ) : null}
        </div>
      ))}
      <p data-ws-message-text="" className="sr-only">{spaced(letters, gaps)}</p>
    </div>
  );
}

/** The aurora's ribbon: lines laid from its upper edge to its lower one. */
const WAVES = Array.from({ length: 19 }, (_, i) => {
  const t = i / 18;
  const m = (a: number, b: number) => Math.round(a + (b - a) * t);
  return `M-6 ${m(150, 236)}C70 ${m(150, 214)} 150 ${m(m(18, 130), 130)} ${m(268, 192)} ${m(8, 122)}C330 ${m(8, 122)} 366 ${m(80, 200)} 400 ${m(108, 246)}`;
});
const RIBBON = "M-6 150C70 150 150 18 268 8C330 8 366 80 400 108L400 246C366 200 330 122 192 122C150 130 70 214 -6 236Z";

function Sky({ fin, at }: { fin: LookFinish; at: { x: number; y: number } | null }) {
  return (
    <>
    <div className="lk-sky" aria-hidden="true" data-kind={fin.kind}>
      <svg viewBox="0 0 390 250" preserveAspectRatio="none">
        <path className="lk-ribbon" d={RIBBON} />
        {WAVES.map((d, i) => (
          <path key={i} className="lk-wave" d={d} />
        ))}
      </svg>
    </div>
      {at ? (
        <span className="lk-flare" aria-hidden="true" data-kind={fin.kind} style={{ left: `${at.x}%`, top: `${at.y}%` }}>
          <Flare />
        </span>
      ) : null}
    </>
  );
}

export interface LookoutLookProps {
  root: RefObject<HTMLDivElement | null>;
  category: string;
  grid: string;
  size: number;
  rows: number;
  /** Easy: square cells always (Joe's rule); the levels above let their rows open out. */
  square: boolean;
  found: readonly Path[];
  live: Path;
  bad: Path;
  pointer: ReturnType<typeof useGridPointer>;
  /** One chip a listed word while the level shows lengths; null without them. */
  chips: readonly { length: number; word?: string | null | undefined }[] | null;
  total: number;
  leftover: readonly number[];
  letters: string;
  gaps: readonly number[];
  cursor: number | null;
  onGap: (gap: number) => void;
  lengths?: readonly number[] | undefined;
  words?: number | undefined;
  /** The message has been read right (the finish's reading light follows it). */
  read: boolean;
  /** Where the words not found lie, once the phone has been told (never before the verdict); else null. */
  missed: readonly Path[] | null;
  done: boolean;
  checking: boolean;
  notYet: boolean;
  worth: number;
  onCheck: () => void;
  onDone: () => void;
  onCancel: () => void;
  fin: LookFinish | null;
}

export function LookoutLook(p: LookoutLookProps) {
  const { size, rows, fin } = p;
  const message = p.leftover.length > 0;
  // The board makes room for the message: it glides to its new place (never under reduced motion).
  const board = useRef<HTMLDivElement | null>(null);
  const was = useRef<DOMRect | null>(null);
  useLayoutEffect(() => {
    const el = board.current?.querySelector<HTMLElement>(".lk-board");
    if (!el) return;
    const now = el.getBoundingClientRect();
    const old = was.current;
    was.current = now;
    if (!old || !message || prefersReducedMotion() || typeof el.animate !== "function" || old.width === 0) return;
    el.animate([{ transform: `translate(${old.left + old.width / 2 - now.left - now.width / 2}px, ${old.top + old.height / 2 - now.top - now.height / 2}px) scale(${old.width / now.width}, ${old.height / now.height})` }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" });
  }, [message]);

  const last = p.found.at(-1);
  const flare = (() => {
    if (!fin || !last) return null;
    // Win: where the last route ends. Loss: where it starts. In percent of the board.
    const cell = fin.kind === "win" ? last.at(-1)! : last[0]!;
    return { x: (((cell % size) + 0.5) / size) * 100, y: ((Math.floor(cell / size) + 0.5) / rows) * 100 };
  })();
  const guide = p.lengths ? p.lengths.join(" · ") : p.words ? `${p.words} words` : null;
  return (
    <div ref={p.root} data-polish="wordsearch" data-look="lookout" onPointerCancelCapture={p.onCancel} className="lk-root">
      <NoInstructions />
      <div className="lk" data-message={message ? "" : undefined} data-square={p.square ? "" : undefined} data-known={p.missed ? "" : undefined} data-chips={p.chips ? "" : undefined} data-fin={fin?.kind} data-fin-still={fin?.still ? "" : undefined} style={{ ...fin?.style, ["--cols" as string]: size, ["--rows" as string]: rows } as CSSProperties}>
        <p data-ws-title="" className="lk-title" data-long={p.category.length > 24 ? "" : undefined}>{p.category}</p>
        <div ref={board} data-game-arena="board" className="lk-arena">
          <LookoutBoard grid={p.grid} size={size} rows={rows} found={p.found} live={p.live} bad={p.bad} leftover={message ? new Set(p.leftover) : null} pointer={p.pointer}>
            {fin
              ? (k) => (
                  <>
                    {fin.kind === "loss"
                      ? p.missed?.map((path, i) => {
                          // From its left (or top) end, so the light runs under a word spelt backwards too.
                          const [a, b] = [path[0]!, path.at(-1)!];
                          const e = ends(b % size < a % size || (a % size === b % size && b < a) ? [...path].reverse() : path, size, k);
                          const len = Math.hypot(e.x2 - e.x1, e.y2 - e.y1);
                          const flat = Math.floor(a / size) === Math.floor(b / size);
                          return <span key={i} className="lk-dusk" data-left={flat && Math.min(a, b) % size === 0 ? "" : undefined} data-right={flat && Math.max(a, b) % size === size - 1 ? "" : undefined} style={{ left: `${(e.x1 / size) * 100}%`, top: `${(e.y1 / (rows * k)) * 100}%`, ["--len" as string]: len + 1, rotate: `${Math.atan2(e.y2 - e.y1, e.x2 - e.x1)}rad` }} />;
                        })
                      : null}
                    <Sky fin={fin} at={flare} />
                    {fin.kind === "win" ? (
                      <svg className="lk-lights" viewBox={`0 0 ${size} ${rows * k}`} preserveAspectRatio="none" aria-hidden="true">
                        {p.found.map((path, i) => {
                          const e = ends(path, size, k);
                          return <line key={i} x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2} pathLength={1} style={{ ["--i" as string]: i }} />;
                        })}
                      </svg>
                    ) : null}
                  </>
                )
              : undefined}
          </LookoutBoard>
        </div>
        {p.chips ? (
          <div data-game-controls="words" className="lk-chips" aria-label={`${p.found.length} found, ${Math.max(0, p.total - p.found.length)} still to find`} style={{ ["--n" as string]: p.chips.length }}>
            {p.chips.map((chip, i) => (
              <span key={i} data-ws-chip={chip.word ? "found" : "open"} data-ws-length={chip.length} aria-label={chip.word ? `${chip.word}, found` : `Word still to find, ${chip.length} letters`} style={{ ["--i" as string]: i }}>
                {chip.length}
              </span>
            ))}
            {fin?.kind === "win" ? <div className="lk-lines" aria-hidden="true">{p.chips.map((_, i) => <i key={i} style={{ ["--i" as string]: i }}><Spark /></i>)}</div> : null}
          </div>
        ) : (
          <p className="sr-only" role="status">{`${p.found.length} of ${p.total} found`}</p>
        )}
        {message ? (
          <div data-game-controls="clue" data-ws-message="" className="lk-clue">
            {guide ? <p data-ws-message-guide="" className="lk-guide" data-kind={p.lengths ? "lengths" : "count"}>{guide}</p> : null}
            <Message letters={p.letters} gaps={p.gaps} onGap={p.onGap} cursor={p.cursor} disabled={p.done || p.checking || Boolean(fin)} lit={fin?.kind === "win" && p.read} ended={Boolean(fin)} />
          </div>
        ) : null}
        {message ? (
          <div data-game-controls="actions" className="lk-actions">
            <LookButton tone="lilac" data-ws-done="" disabled={p.done || Boolean(fin)} onClick={p.onDone}>Done</LookButton>
            <LookButton tone="peach" data-ws-check="" disabled={p.done || p.checking || p.worth === 0 || Boolean(fin)} onClick={p.onCheck}>{p.notYet ? "Not yet" : "Check"}</LookButton>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ the performance box */

/** The chart's corners (px in a 320 × 320 box) and the colour of the line that leaves each. */
const CHART: readonly (readonly [number, number, string])[] = [
  [82, 18, "pink"], [209, 2, "violet"], [305, 48, "cyan"], [316, 226, "violet"], [254, 297, "pink"], [82, 310, "violet"], [10, 250, "cyan"], [10, 56, "violet"],
];
/** The order the lines are drawn in: from the top left, both ways round to the foot. */
const DRAWN = [2, 4, 6, 7, 9, 10, 8, 1];

/** The signed chart's words for the stored parts. */
const COUNTS = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const LABELS = { Finish: "All words", Progress: "Words found", Message: "Hidden message" };

/** The signed result line, from the stored counts ("6 routes · Message read", "4 of 6 routes traced"). */
export function routeLine(run: StoredRun): string | null {
  const found = storedFigure(run, "found"), total = storedFigure(run, "total");
  if (!(total > 0) || !(found >= 0)) return null;
  if (!run.correct) return `${found} of ${total} routes traced`;
  return run.extra["spaced"] === true ? `${total} routes · Message read` : `${total} routes traced`;
}

/** "Route chart": the search paths run on into a constellation that draws a chart round the score. */
export function RouteChart() {
  const box = usePerformanceBox();
  // "All six words": the stored count the result line opens with.
  const words = box.outcome.result === "win" ? COUNTS[Number(/^(\d+) routes/.exec(box.line)?.[1])] : undefined;
  const labels = words ? { ...LABELS, Finish: `All ${words} words` } : LABELS;
  return (
    <div className="lk-chart" data-fin-still={box.still ? "" : undefined} data-outcome={box.outcome.result}>
      <div className="lk-chart-sky" aria-hidden="true" />
      <svg className="lk-chart-lines" viewBox="0 0 320 320" aria-hidden="true">
        <g className="lk-chart-orbits">
          <circle cx="196" cy="196" r="186" />
          <circle cx="200" cy="200" r="170" />
          <circle cx="206" cy="206" r="196" />
        </g>
        {CHART.map(([x, y, tone], i) => {
          const [x2, y2] = CHART[(i + 1) % CHART.length]!;
          return (
            <g key={i} className="lk-chart-line" data-tone={tone} style={{ ["--d" as string]: DRAWN[i] }}>
              <line x1={x} y1={y} x2={x2} y2={y2} pathLength={1} />
              <line x1={x} y1={y} x2={x2} y2={y2} pathLength={1} />
            </g>
          );
        })}
        <path className="lk-chart-small" d="M37 57L45 79L90 49" />
        <path className="lk-chart-small" d="M230 49L275 79L283 57" />
      </svg>
      {CHART.map(([x, y, tone], i) => (
        <span key={i} className="lk-chart-node" data-tone={tone} style={{ left: `${x / 3.2}%`, top: `${y / 3.2}%`, ["--d" as string]: DRAWN[i] }}>
          <Flare />
        </span>
      ))}
      {[[37, 57], [45, 79], [90, 49], [230, 49], [275, 79], [283, 57]].map(([x, y], i) => (
        <span key={`s${i}`} className="lk-chart-node" data-small="" style={{ left: `${x! / 3.2}%`, top: `${y! / 3.2}%`, ["--d" as string]: 9 }}>
          <Spark />
        </span>
      ))}
      <div className="lk-chart-body">
        <strong className="lk-chart-score" data-pending={box.score.pending ? "" : undefined}>{box.score.text}</strong>
        <div className="lk-chart-parts" data-n={box.parts.length}>
          {box.parts.map((part, i) => (
            <p key={part.name} style={{ ["--i" as string]: i }}>
              <Spark />
              <span>{partLabel(labels, part)}</span>
              <b data-words={part.value === null && part.text ? "" : undefined}>{part.text}</b>
            </p>
          ))}
        </div>
        <hr />
        <p className="lk-chart-verdict">{box.line}</p>
        <LookButton tone="gold" className="lk-chart-go" onClick={box.button.onPress}>{box.button.label}</LookButton>
      </div>
    </div>
  );
}
