/**
 * Crowns (id `queens`; Logic, 11 Dec 2026; Joe named it): the stage, the reveal and the intro example, built to the
 * Crowns gallery Joe signed off on 14 Dec 2026 (docs/mockups/crowns-gallery/, drawn to the Logic galleries' rules).
 *
 * A tap cycles a square: empty → cross (a note) → crown → empty. Crowns breaking a rule as the board stands (touching,
 * or one too many in a row, column or region) are marked red; the board says nothing about the solution. The round locks
 * in when the rules are met (the solution is unique, so that is the solution).
 *
 * The live board (the puzzle frame) fills the width with 12 px margins and grows into the height between the figure and
 * Undo / Reset, its squares up to 1.5 times taller than wide. Hard and Expert keep a close-up switch (six columns
 * across, the board scrolls), because nine or ten columns can't be 44 px wide on a phone. The win lights the rows in
 * turn, then every crown flashes gold and a band of light sweeps across, leaving a gold rim; the loss rings the crowns
 * that break a rule and links touching ones in red (the solution stays on the server until the reveal). Presentation
 * only. On queensRev 2 (22 Dec 2026, agreed/queens.ts) a line above Undo and Reset shows the quota, then the tapped
 * square's row, column and region counts, with a switch for high-contrast region borders.
 */
import { lightBoardFinish } from "@/components/puzzles/attention/attentionFx";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";

import {
  QUEENS_CROSS,
  QUEENS_EMPTY,
  QUEENS_INTRO_EXAMPLE,
  QUEENS_LEVEL_RULES,
  QUEENS_QUEEN,
  decodeQueens,
  encodeQueens,
  queensClashes,
  queensLevelOf,
  queensNeighbours,
  queensRulesMet,
  queensSolved,
  regionCountOf,
  type QueensPuzzleData,
} from "@/lib/duel/queens";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { useStageState } from "@/lib/duel/stageState";
import { useGameKeys } from "@/lib/desktop";
import { playCorrect } from "@/lib/sound";
import { soundCue } from "@/lib/fx/soundCues";
import { useBoardFinish, useFrameFigure } from "@/components/frame/PuzzleFrame";
import { useInFrame } from "@/components/puzzles/batchP/LiveSummary";
import { LOGIC_DOCK_NOTED_CLASS, LogicDock, LogicNote } from "@/components/puzzles/LogicDock";
import { queensCounts, usesQueensAgreed } from "@/lib/duel/agreed/queens";
import { BOARD_FINISH_REDUCED_MS, FIGURE_GAP, FIGURE_SLOT_H } from "@/lib/frame/puzzleFrame";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";
import { LogicReveal, extraCount, tallySets } from "./logic2Reveal";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import "./queens.css";

/** A region's lit colour class (ten, one a region: a board has at most ten regions). */
export function queensRegionClass(region: number): string {
  return `cr-r${region % 10}`;
}

const NEXT: Record<number, number> = { [QUEENS_EMPTY]: QUEENS_CROSS, [QUEENS_CROSS]: QUEENS_QUEEN, [QUEENS_QUEEN]: QUEENS_EMPTY };

/** The live board's side margins (px) and the most its squares stand taller than wide (the gallery's round 3). */
const MARGIN = 12;
export const QUEENS_MAX_CELL_RATIO = 1.5;
/** The close-up shows this many columns across (squares of 56–59 px on a 375–390 px phone). */
export const QUEENS_ZOOM_COLUMNS = 6;

/** The win's timeline (s): rows light in turn, then the payoff (every crown flashes gold, a light sweeps across). */
const rowStart = (r: number) => 0.15 + r * 0.14;
const payoffAt = (n: number) => 0.3 + n * 0.14;
const winSeconds = (n: number) => payoffAt(n) + 0.85;
const LOSS_SECONDS = 0.6;
const span = (t: number, a: number, b: number) => Math.max(0, Math.min(1, (t - a) / (b - a)));

/** The board's box in its free space (px): as wide as allowed, then taller, squares up to 1.5 times taller than wide. */
export function queensLiveBox(n: number, arenaW: number, arenaH: number): { width: number; height: number; cw: number; ch: number; rim: number } {
  const width = Math.max(0, Math.floor(arenaW - 2 * MARGIN));
  const cw = Math.max(8, Math.floor((width - 10) / n));
  const rim = (width - n * cw) / 2;
  const ch = Math.max(Math.min(cw, 8), Math.floor(Math.min((arenaH - 2 * rim) / n, cw * QUEENS_MAX_CELL_RATIO)));
  return { width, height: Math.round(n * ch + 2 * rim), cw, ch, rim };
}

/** The crown in a 100 × 100 box: a band, three points with pearls and a gleam. */
function Crown({ x, y, size, tone, glow = 0, ghost = false }: { x: number; y: number; size: number; tone: "gold" | "red" | "flash"; glow?: number; ghost?: boolean }) {
  const body = "M14 76 L8 30 L32 50 L50 18 L68 50 L92 30 L86 76 Z";
  const band = "M14 78 H86 V92 H14 Z";
  return (
    <g transform={`translate(${x - size / 2} ${y - size / 2}) scale(${size / 100})`} className={`cr-crown cr-crown-${tone}`} data-crown-tone={tone}>
      {glow > 0 ? <circle cx={50} cy={54} r={70} className="cr-halo" opacity={glow} /> : null}
      {ghost ? (
        <path d={body + band} className="cr-ghost" />
      ) : (
        <>
          <path d={body} className="cr-crown-body" />
          <path d={band} className="cr-crown-body" />
          {[
            [8, 28],
            [50, 15],
            [92, 28],
          ].map(([cx, cy]) => (
            <circle key={cx} cx={cx} cy={cy} r={8} className="cr-pearl" />
          ))}
          <path d="M22 70 L19 44 L33 56" className="cr-gleam" />
        </>
      )}
    </g>
  );
}

export interface QueensBoardFinish {
  kind: "win" | "loss";
  /** Seconds into the finish (99: its held end). */
  t: number;
}

/**
 * The board, drawn at `cw` × `ch` px squares with `rim` px round them. Each square is a `[data-cell]` group (the tap
 * target, and the desktop cursor's).
 */
/** The board (the stage, the reveal, the intro and the tile scene draw it). */
export function Board({
  puzzle,
  states,
  clashes,
  missed,
  onTap,
  label,
  cw,
  ch,
  rim,
  finish = null,
  strong = false,
}: {
  puzzle: Pick<QueensPuzzleData, "size" | "perLine" | "regions">;
  states: readonly number[];
  clashes?: ReadonlySet<number> | undefined;
  /** The reveal's solution squares the player missed (a faint dashed crown). */
  missed?: ReadonlySet<number> | undefined;
  onTap?: ((cell: number) => void) | undefined;
  label: string;
  cw: number;
  ch: number;
  rim: number;
  finish?: QueensBoardFinish | null;
  /** The optional high-contrast region borders (queensRev 2): a wider wall with a light dash along it. */
  strong?: boolean;
}) {
  const { size: N, regions } = puzzle;
  const bw = N * cw + 2 * rim;
  const bh = N * ch + 2 * rim;
  const c = Math.min(cw, ch);
  const X = (col: number) => rim + col * cw;
  const Y = (r: number) => rim + r * ch;
  const walls = useMemo(() => {
    const out: string[] = [];
    for (let r = 0; r < N; r++)
      for (let col = 0; col < N; col++) {
        const reg = regions[r * N + col];
        if (col + 1 < N && regions[r * N + col + 1] !== reg) out.push(`M${rim + (col + 1) * cw} ${rim + r * ch}V${rim + (r + 1) * ch}`);
        if (r + 1 < N && regions[(r + 1) * N + col] !== reg) out.push(`M${rim + col * cw} ${rim + (r + 1) * ch}H${rim + (col + 1) * cw}`);
      }
    return out.join("");
  }, [N, regions, cw, ch, rim]);
  const wallW = Math.max(3, Math.min(5, c * 0.09));
  const win = finish?.kind === "win";
  const loss = finish?.kind === "loss";
  const t = finish?.t ?? 0;
  const P = payoffAt(N);
  const flash = win ? span(t, P, P + 0.1) * (1 - span(t, P + 0.18, P + 0.6)) : 0;
  const sweep = win ? (t - P - 0.05) / 0.75 : -1;
  const ringIn = loss ? span(t, 0.05, 0.3) : 1;
  // The loss's red links: between touching crowns.
  const links: [number, number][] = [];
  if (loss)
    states.forEach((s, a) => {
      if (s !== QUEENS_QUEEN) return;
      for (const b of queensNeighbours(N, a)) if (b > a && states[b] === QUEENS_QUEEN) links.push([a, b]);
    });
  const centre = (q: number): [number, number] => [X(q % N) + cw / 2, Y(Math.floor(q / N)) + ch / 2];
  const sweepX = -bw + sweep * 3 * bw;
  return (
    <svg viewBox={`0 0 ${bw} ${bh}`} width={bw} height={bh} role="grid" aria-label={label} data-queens-board="" data-finish={finish?.kind} className="cr-board">
      <defs>
        <linearGradient id="cr-sweep" gradientUnits="userSpaceOnUse" x1={sweepX} y1={0} x2={sweepX + bw} y2={bh * 0.5}>
          <stop offset={0.3} className="cr-sweep-edge" />
          <stop offset={0.5} className="cr-sweep-mid" />
          <stop offset={0.7} className="cr-sweep-edge" />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={bw} height={bh} rx={12} className="cr-tray" />
      <rect x={0.5} y={0.5} width={bw - 1} height={bh - 1} rx={12} className="cr-tray-edge" />
      {states.map((s, q) => {
        const r = Math.floor(q / N);
        const col = q % N;
        const x = X(col);
        const y = Y(r);
        return (
          <g
            key={q}
            role="gridcell"
            aria-label={`Row ${r + 1}, column ${col + 1}: ${s === QUEENS_QUEEN ? "crown" : s === QUEENS_CROSS ? "crossed out" : "empty"}`}
            data-cell={q}
            className={`cr-sq ${queensRegionClass(regions[q]!)}`}
            onClick={onTap ? () => onTap(q) : undefined}
          >
            <rect x={x} y={y} width={cw} height={ch} className="cr-deep" />
            <rect x={x + 1.5} y={y + 1.5} width={cw - 3} height={ch - 4.5} rx={3} className="cr-face" />
            <rect x={x + 2.5} y={y + 2.5} width={cw - 5} height={(ch - 5) * 0.42} rx={2.5} className="cr-sheen" />
          </g>
        );
      })}
      <path d={walls} className="cr-walls" strokeWidth={wallW} />
      <rect x={rim - 1} y={rim - 1} width={N * cw + 2} height={N * ch + 2} className="cr-walls" strokeWidth={wallW} />
      {strong ? (
        <g data-strong-borders="">
          <path d={walls} className="cr-walls" strokeWidth={wallW + 3} />
          <path d={walls} className="cr-walls-dash" strokeWidth={2} />
        </g>
      ) : null}
      {links.map(([a, b]) => {
        const [x1, y1] = centre(a);
        const [x2, y2] = centre(b);
        return <line key={`${a}-${b}`} x1={x1} y1={y1} x2={x2} y2={y2} className="cr-link" strokeWidth={Math.max(4, c * 0.1)} opacity={ringIn} />;
      })}
      <g pointerEvents="none">
        {states.map((s, q) => {
          const r = Math.floor(q / N);
          const [cx, cy] = centre(q);
          if (s === QUEENS_CROSS) {
            const m = c * 0.1;
            return <path key={q} d={`M${cx - m} ${cy - m}L${cx + m} ${cy + m}M${cx + m} ${cy - m}L${cx - m} ${cy + m}`} className="cr-mark" strokeWidth={Math.max(2, c * 0.05)} />;
          }
          if (s !== QUEENS_QUEEN) return missed?.has(q) ? <Crown key={q} x={cx} y={cy + c * 0.02} size={c * 0.62} tone="gold" ghost /> : null;
          const clash = clashes?.has(q) ?? false;
          const lit = win ? span(t, rowStart(r), rowStart(r) + 0.25) : 0;
          const rays: string[] = [];
          if (flash > 0.01)
            for (let k = 0; k < 8; k++) {
              const a = (k * Math.PI) / 4;
              const r1 = c * 0.38;
              const r2 = c * (0.42 + 0.16 * flash);
              rays.push(`M${cx + r1 * Math.cos(a)} ${cy + r1 * Math.sin(a)}L${cx + r2 * Math.cos(a)} ${cy + r2 * Math.sin(a)}`);
            }
          return (
            <g key={q} data-crown={q} data-clash={clash ? "" : undefined}>
              {clash ? <circle cx={cx} cy={cy} r={c * 0.44} className="cr-ring" strokeWidth={Math.max(3, c * 0.07)} opacity={ringIn} /> : null}
              {lit > 0 ? <rect x={X(q % N) + 2} y={Y(r) + 2} width={cw - 4} height={ch - 4} rx={4} className="cr-lit" strokeWidth={Math.max(3, c * 0.08)} opacity={lit} /> : null}
              {flash > 0.01 ? (
                <>
                  <circle cx={cx} cy={cy} r={c * (0.5 + 0.35 * flash)} className="cr-burst" opacity={flash} />
                  <path d={rays.join("")} className="cr-rays" strokeWidth={Math.max(2, c * 0.05)} opacity={flash} />
                </>
              ) : null}
              <Crown x={cx} y={cy + c * 0.02} size={c * (0.7 + 0.08 * lit + 0.1 * flash)} tone={clash ? "red" : flash > 0.5 ? "flash" : "gold"} glow={Math.min(1, lit + flash)} />
            </g>
          );
        })}
        {win && sweep > 0 && sweep < 1 ? <rect x={rim} y={rim} width={N * cw} height={N * ch} fill="url(#cr-sweep)" className="cr-sweep" /> : null}
        {win ? <rect x={2} y={2} width={bw - 4} height={bh - 4} rx={11} className="cr-rim" opacity={span(t, P, P + 0.3)} /> : null}
      </g>
    </svg>
  );
}

function GridIcon() {
  return (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22">
      <path d="M3 3h16v16H3zM3 8.3h16M3 13.6h16M8.3 3v16M13.6 3v16" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function BordersIcon() {
  return (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22">
      <path d="M3 3h16v16H3zM11 3v8H3M11 11h8" fill="none" stroke="currentColor" strokeWidth="2.6" strokeDasharray="4 2" />
    </svg>
  );
}

function LensIcon() {
  return (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22">
      <circle cx="9.5" cy="9.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <path d="M14.5 14.5 20 20M7 9.5h5M9.5 7v5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer, stateKey }: PuzzleStageProps) {
  const data: QueensPuzzleData | null = puzzle.type === "queens" ? puzzle : null;
  const N = data?.size ?? 7;
  const goal = N * (data?.perLine ?? 1);
  const level = data ? queensLevelOf(data) : "normal";
  const zoomable = level === "hard" || level === "expert";
  const [states, setStates] = useStageState<number[]>(stateKey ?? "queens", "queensSquares", () => {
    return decodeQueens("", N);
  });
  const [history, setHistory] = useState<number[][]>([]);
  const [zoom, setZoom] = useState(false);
  // The agreed rules: the square tapped last (its row, column and region counts) and the high-contrast borders.
  const [picked, setPicked] = useState<number | null>(null);
  const [strong, setStrong] = useState(false);
  const submitted = useRef(false);
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const live = useInFrame();

  const crowns = useMemo(() => states.flatMap((s, q) => (s === QUEENS_QUEEN ? [q] : [])), [states]);
  const clashes = useMemo(() => {
    return data ? queensClashes(data, crowns) : new Set<number>();
  }, [data, crowns]);
  const encoded = encodeQueens(states);
  const solved = Boolean(data && queensRulesMet(data, crowns));

  // The board's free space (the live round), measured from the stage column as Loopline's is.
  const [space, setSpace] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const arena = arenaRef.current;
    if (!live || !arena) return;
    const column = arena.parentElement;
    const controls = column?.querySelector<HTMLElement>(":scope > [data-game-controls]") ?? null;
    const measure = () => {
      const w = arena.clientWidth;
      let h = arena.clientHeight;
      if (column) {
        const ccs = getComputedStyle(column);
        const gap = Math.max(parseFloat(ccs.rowGap) || 0, 12);
        const box = column.getBoundingClientRect();
        const top = box.top + (parseFloat(ccs.paddingTop) || 0);
        const foot = controls ? controls.getBoundingClientRect().top - gap : box.bottom - (parseFloat(ccs.paddingBottom) || 0);
        // The frame shows its big figure only where the board leaves the slot's room above it (planCentre).
        if (foot - top > 0) h = foot - top - 2 * MARGIN - (FIGURE_SLOT_H + 2 * FIGURE_GAP);
      }
      if (w <= 0 || h <= 0) return;
      setSpace((s) => (s && s.w === w && s.h === h ? s : { w, h }));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(arena);
    if (column) ro.observe(column);
    if (controls) ro.observe(controls);
    return () => ro.disconnect();
  }, [live]);

  // The finish on the board (useBoardFinish): its clock in seconds, held at its end.
  const [finish, setFinish] = useState<QueensBoardFinish | null>(null);
  const run = (kind: "win" | "loss", reduced: boolean, seconds: number) => {
    setZoom(false);
    if (reduced || typeof requestAnimationFrame === "undefined") {
      setFinish({ kind, t: 99 });
      return;
    }
    const start = performance.now();
    const step = () => {
      const t = (performance.now() - start) / 1000;
      setFinish({ kind, t: t >= seconds ? 99 : t });
      if (t < seconds) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  useBoardFinish({
    win: (ctx) => {
      const { reduced } = ctx;
      // The frame's light on the board's edge as well as the game's own moment (Joe's frame rule; attentionFx.ts).
      lightBoardFinish(ctx);
      soundCue("queens.win");
      run("win", reduced, winSeconds(N));
      return reduced ? BOARD_FINISH_REDUCED_MS : Math.round(winSeconds(N) * 1000);
    },
    loss: (ctx) => {
      const { reduced } = ctx;
      // The frame's light on the board's edge as well as the game's own moment (Joe's frame rule; attentionFx.ts).
      lightBoardFinish(ctx);
      soundCue("queens.loss");
      run("loss", reduced, LOSS_SECONDS);
      return reduced ? BOARD_FINISH_REDUCED_MS : Math.round(LOSS_SECONDS * 1000);
    },
  });

  const kind = finish?.kind ?? null;
  const figureShown = useFrameFigure(
    data ? { value: kind === "win" ? goal : crowns.length, of: goal, unit: "crowns", ...(kind === "win" ? { tone: "gold" as const } : kind === "loss" ? { tone: "warn" as const } : {}) } : null,
  );

  useEffect(() => {
    if (!data || submitted.current) return;
    onDraftAnswer?.(encoded);
    if (!locked && solved) {
      submitted.current = true;
      playCorrect();
      onSubmit(encoded);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [encoded, locked]);

  const active = !locked && data !== null && !submitted.current;
  const tap = (q: number) => {
    if (!active || !data) return;
    const next = NEXT[states[q] ?? QUEENS_EMPTY]!;
    setPicked(q);
    setHistory((h) => [...h, states]);
    setStates((cur) => cur.map((s, i) => (i === q ? next : s)));
    if (next === QUEENS_QUEEN) soundCue(queensClashes(data, [...crowns, q]).has(q) ? "queens.clash" : "queens.crown");
    else soundCue(next === QUEENS_CROSS ? "queens.cross" : "queens.clear");
  };
  const marked = states.some((s) => s !== QUEENS_EMPTY);
  const canUndo = active && history.length > 0;
  const canReset = active && marked;
  const undo = () => {
    if (!canUndo) return;
    soundCue("queens.undo");
    setStates(history[history.length - 1]!);
    setHistory((h) => h.slice(0, -1));
  };
  const reset = () => {
    if (!canReset) return;
    soundCue("queens.reset");
    setHistory((h) => [...h, states]);
    setStates(decodeQueens("", N));
  };
  useGameKeys((k, key, event) => {
    const used = key === "z" || key === "Backspace" || key === "r";
    if (!used || k !== "down" || event.repeat) return used;
    if (key === "r") reset();
    else undo();
    return true;
  });

  if (!data) return null;

  // Squares: the whole board fills the width (12 px margins) and the height; the close-up shows six columns across.
  let board: ReactNode;
  if (live && space) {
    const box = queensLiveBox(N, space.w, space.h);
    if (zoom && zoomable && !finish) {
      const zw = Math.max(8, Math.floor((box.width - 10) / QUEENS_ZOOM_COLUMNS));
      board = (
        <div className="cr-zoom" data-queens-zoom="" style={{ width: box.width, height: Math.min(space.h, N * zw + 10) }}>
          <Board puzzle={data} states={states} clashes={clashes} onTap={tap} label="Crowns board" strong={strong} cw={zw} ch={zw} rim={5} finish={finish} />
        </div>
      );
    } else board = <Board puzzle={data} states={states} clashes={clashes} onTap={tap} label="Crowns board" strong={strong} cw={box.cw} ch={box.ch} rim={box.rim} finish={finish} />;
  } else board = <Board puzzle={data} states={states} clashes={clashes} onTap={tap} label="Crowns board" strong={strong} cw={44} ch={44} rim={5} finish={finish} />;

  const twin = live && !figureShown ? <span data-figure-twin="">{`${crowns.length} / ${goal} crowns`}</span> : null;
  const agreed = usesQueensAgreed(data);
  const each = data.perLine;
  const at = picked === null ? null : queensCounts(data, crowns, picked);
  const quota = at
    ? `Row ${at.row}/${each} · Column ${at.column}/${each} · Region ${at.region}/${each}`
    : `${each} ${each === 1 ? "crown" : "crowns"} in each row, column and region`;
  const zoomSwitch =
    zoomable && !finish ? (
      <span className="cr-zoomsw" role="group" aria-label="Board view">
        <button type="button" className="cr-zb" aria-pressed={!zoom} aria-label="Whole board" onClick={() => setZoom(false)}>
          <GridIcon />
        </button>
        <button type="button" className="cr-zb" aria-pressed={zoom} aria-label="Close-up" onClick={() => setZoom(true)}>
          <LensIcon />
        </button>
      </span>
    ) : null;

  return (
    <div data-logic-stage="queens" data-logic-result={finish?.kind} data-stage-column="2" data-level={level} className="relative flex min-h-0 flex-1 flex-col gap-2">
      <div ref={arenaRef} data-game-arena="logic" className="cr-arena">
        {board}
      </div>
      <div data-game-controls="actions" data-logic-dock="queens" className={LOGIC_DOCK_NOTED_CLASS}>
        {agreed ? (
          <LogicNote text={quota}>
            <button type="button" className="cr-zb" aria-pressed={strong} aria-label="High-contrast borders" onClick={() => setStrong((on) => !on)}>
              <BordersIcon />
            </button>
          </LogicNote>
        ) : null}
        <LogicDock
          undoCost={agreed ? "free" : undefined}
          canUndo={canUndo}
          canReset={canReset}
          onUndo={undo}
          onReset={reset}
          middle={
            twin || zoomSwitch ? (
              <span className="cr-dock-mid">
                {twin}
                {zoomSwitch}
              </span>
            ) : null
          }
        />
      </div>
    </div>
  );
}

/** Stage 12's puzzle finish: what an answer achieved, in plain words (display only; src/lib/finish/achieved.ts). */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "queens") return null;
  const mine = decodeQueens(answer, puzzle.size).flatMap((s, q) => (s === QUEENS_QUEEN ? [q] : []));
  const goal = puzzle.size * puzzle.perLine;
  if (puzzle.solution?.length) {
    // Crowns on the solution less crowns off it, as the grader's credit: a crown on every square never reads as right.
    const t = tallySets(mine, puzzle.solution, "crowns");
    return count(queensSolved(puzzle, answer) ? goal : Math.max(0, t.right - t.wrong), goal, "crowns right", { one: "crown right" });
  }
  return count(mine.length, goal, "crowns placed", { one: "crown placed" });
}

function Reveal({ puzzle, myAnswer, myCorrect, myExtra }: PuzzleRevealProps) {
  if (puzzle.type !== "queens") return null;
  const hasSolution = Array.isArray(puzzle.solution) && puzzle.solution.length > 0;
  const sol = new Set(puzzle.solution ?? []);
  // The player's crowns only (their crosses are notes, not shown).
  const mine = decodeQueens(myAnswer ?? "", puzzle.size).map((s) => (s === QUEENS_QUEEN ? QUEENS_QUEEN : QUEENS_EMPTY));
  const myCrowns = mine.flatMap((s, q) => (s === QUEENS_QUEEN ? [q] : []));
  const off = new Set(hasSolution ? myCrowns.filter((q) => !sol.has(q)) : []);
  const missed = new Set(hasSolution ? [...sol].filter((q) => mine[q] !== QUEENS_QUEEN) : []);
  const solution = mine.map((_, q) => (sol.has(q) ? QUEENS_QUEEN : QUEENS_EMPTY));
  const cell = Math.max(24, Math.floor(300 / puzzle.size));
  const board = (states: number[], compare: boolean, label: string) => (
    <div className="cr-reveal-board">
      <Board puzzle={puzzle} states={states} clashes={compare ? off : undefined} missed={compare ? missed : undefined} label={label} cw={cell} ch={cell} rim={5} />
    </div>
  );
  const mistakes = extraCount(myExtra, "mistakes");
  return (
    <LogicReveal
      game="queens"
      solved={myCorrect}
      hasSolution={hasSolution}
      yours={board(mine, true, "Your board")}
      solution={board(solution, false, "The solution")}
      tally={hasSolution ? tallySets(myCrowns, sol, "crowns") : null}
      facts={mistakes !== null ? [{ label: usesQueensAgreed(puzzle) ? "Clashing crowns" : "Wrong crowns", value: String(mistakes) }] : []}
    />
  );
}

/** The intro's still: the example board with its solution. */
export function QueensIntroExample() {
  const states = useMemo(() => {
    const s = new Array<number>(QUEENS_INTRO_EXAMPLE.size ** 2).fill(QUEENS_EMPTY);
    for (const q of QUEENS_INTRO_EXAMPLE.solution ?? []) s[q] = QUEENS_QUEEN;
    return s;
  }, []);
  return (
    <div className="cr-intro" data-queens-example="">
      <Board puzzle={QUEENS_INTRO_EXAMPLE} states={states} label="An example board, solved" cw={48} ch={48} rim={5} />
    </div>
  );
}

export const queensPuzzle: PuzzleDefinition = {
  key: "queens",
  name: gameDisplayName("queens"),
  category: "logic",
  timeLimitMs: QUEENS_LEVEL_RULES.normal.timeLimitMs,
  revealMs: 8_000,
  generate: () => {
    const { solution: _solution, ...pub } = QUEENS_INTRO_EXAMPLE;
    return { ...pub, type: "queens" };
  },
  check: (answer, puzzle) => puzzle.type === "queens" && queensSolved(puzzle, answer),
  revealHeading: "The crowns",
  IntroExample: QueensIntroExample,
  Stage,
  Reveal,
  achieved,
};

/** The board's region count (the reveal and checks). */
export const queensRegionCount = regionCountOf;
