import { useLogicDeadline } from "./useLogicDeadline";
import { useLogicCounter } from "./useLogicCounter";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";

import {
  decodeNonoCells,
  encodeNonoCells,
  encodeNonoDraft,
  lineSatisfied,
  nonoCellsOf,
  nonoLineOver,
  nonoSolvePicture,
  nonoDimsOf,
  nonoSizeOf,
  type NonoMarks,
} from "@/lib/duel/nonogram";
import { useStageState } from "@/lib/duel/stageState";
import { NONO_SIZE, NONO_TIME_MS, type NonoPuzzleData } from "@/lib/duel/types";
import { playLock } from "@/lib/sound";

import { soundCue, useSolveFx } from "./logicFx";
import { RevealFacts } from "./logicReveal";
import { lightCells } from "./logicMotion";
import { gameFx } from "@/lib/fx/kit";
import { useInFrame } from "@/components/puzzles/batchP/LiveSummary";
import { prefersReducedMotion } from "@/lib/motion";
import { mosaicClueKey, mosaicColours } from "./mosaicPicture";
import { LOGIC_DOCK_CLASS, ResetIcon, UndoIcon } from "@/components/puzzles/LogicDock";
import "@/polish-layout/polish-nov3-logic.css";
import "@/polish-logic/mosaic.css";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";

function clueText(clue: number[]): string {
  return clue.length ? clue.join(" ") : "0";
}

/** One playable board: clues outside, the grid centred. */
export function Board({
  rows,
  cols,
  marks,
  size = NONO_SIZE,
  onCell,
  onPaint,
  cell = 40,
  fluid = false,
  goldCells,
  wrongCells,
  missedCells,
  reveal = false,
  tapped,
}: {
  rows: number[][];
  cols: number[][];
  marks: NonoMarks;
  size?: number;
  onCell?: (index: number) => void;
  /** Drag to paint (Logic overhaul 1): a drag that moves onto another cell paints it as the first cell was. */
  onPaint?: (index: number) => void;
  cell?: number;
  fluid?: boolean;
  goldCells?: Set<number>;
  wrongCells?: Set<number>;
  /** The reveal's "Yours" board: squares of the picture you left empty (outlined). */
  missedCells?: Set<number>;
  /** Reveal: fluid cells, 12px clues, finished lines not dimmed. */
  reveal?: boolean;
  /** The cell that was just tapped, keyed per tap (its tile pops). */
  tapped?: { index: number; key: number } | null;
}) {
  // A level's board is grown downwards (the Logic overhaul's levels): W columns by H rows, from the clue lists.
  const W = cols.length || size;
  const H = rows.length || size;
  const cellsOf = (line: "row" | "col", index: number) =>
    line === "row"
      ? Array.from({ length: W }, (_, other) => marks[index * W + other] === 1)
      : Array.from({ length: H }, (_, other) => marks[other * W + index] === 1);

  // Drag to paint: while a pointer that went down on a cell is held, the cells it crosses are painted.
  const painting = useRef(false);
  useEffect(() => {
    const up = () => { painting.current = false; };
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => { window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); };
  }, []);
  const onMove = onPaint
    ? (event: ReactPointerEvent<HTMLDivElement>) => {
        if (!painting.current) return;
        const el = document.elementFromPoint(event.clientX, event.clientY) as HTMLElement | null;
        const at = el?.closest<HTMLElement>("[data-nono-index]")?.dataset["nonoIndex"];
        if (at !== undefined) onPaint(Number(at));
      }
    : undefined;

  return (
    <div
      onPointerMove={onMove}
      data-nono-paint={onPaint ? "" : undefined}
      data-nono-tall={W !== H ? "" : undefined}
      className={`logic-nono grid gap-0 ${fluid ? "logic-nonogram-board" : ""} ${reveal ? "logic-nono-reveal w-full" : ""}`}
      style={{
        gridTemplateColumns: fluid ? `1.15fr repeat(${W}, minmax(0, 1fr))` : reveal ? `auto repeat(${W}, minmax(0, 1fr))` : `auto repeat(${W}, ${cell}px)`,
        gridTemplateRows: fluid ? `auto repeat(${H}, minmax(0, 1fr))` : reveal ? `auto repeat(${H}, auto)` : `auto repeat(${H}, ${cell}px)`,
        ...(W !== H ? ({ "--nono-w": W, "--nono-h": H } as CSSProperties) : {}),
        // The polish plan's G5 (A2, 21 Nov 2026): one board at a time on the reveal stage (the shared switch), so its clues
        // grow with the stage's width (12 px was sized for two boards side by side).
        ...(reveal ? { fontSize: "clamp(12px, 4cqw, 16px)" } : {}),
      }}
    >
      <span />
      {cols.map((clue, col) => {
        const guide = H >= 10 && (col + 1) % 5 === 0 && col + 1 !== W;
        return (
          <span
            key={`c${col}`}
            data-clue={`c${col}`}
            className={`nono-clue-col flex items-end justify-center gap-0.5 whitespace-pre pb-1.5 font-mono font-bold leading-[1.15] ${reveal ? "" : "text-[15px]"} ${guide ? "nono-guide-col" : ""} ${
              !reveal && lineSatisfied(clue, cellsOf("col", col))
                ? "text-muted-foreground/40"
                : "text-foreground"
            }`}
          >
            {clueText(clue).split(" ").join("\n")}
          </span>
        );
      })}
      {rows.map((clue, row) => {
        const rowGuide = H >= 10 && (row + 1) % 5 === 0 && row + 1 !== H;
        return (
        <Fragment key={`r${row}`}>
          <span
            data-runs={clue.length}
            data-clue={`r${row}`}
            className={`nono-clue-row flex items-center justify-end gap-1 pr-1.5 font-mono font-bold leading-none ${reveal ? "" : "max-w-10 text-[15px]"} ${
              !reveal && lineSatisfied(clue, cellsOf("row", row))
                ? "text-muted-foreground/40"
                : "text-foreground"
            }`}
          >
            {clue.map((run, index) => (
              <span key={`${row}-${index}`}>{run}</span>
            ))}
          </span>
          {Array.from({ length: W }, (_, col) => {
            const index = row * W + col;
            const mark = marks[index] ?? 0;
            const gold = goldCells?.has(index);
            const wrong = wrongCells?.has(index);
            const missed = missedCells?.has(index);
            const colGuide = H >= 10 && (col + 1) % 5 === 0 && col + 1 !== W;
            const popped = tapped?.index === index;
            return (
              <button
                key={popped ? `${index}-${tapped?.key}` : index}
                type="button"
                // 7 Nov 2026 (accessibility audit #16): the cell's state in its name (it was only its place).
                aria-label={`Row ${row + 1} column ${col + 1}, ${gold ? "filled" : mark === 1 ? "filled" : mark === 2 ? "crossed" : "empty"}${wrong ? ", wrong" : ""}${missed ? ", missed" : ""}`}
                data-nono-index={index}
                data-missed={missed ? "" : undefined}
                onPointerDown={onCell ? (event) => {
                  // Touch pointers capture to the cell they started on; release it so the drag reaches the others.
                  (event.target as HTMLElement).releasePointerCapture?.(event.pointerId);
                  painting.current = Boolean(onPaint);
                  onCell(index);
                } : undefined}
                style={{ "--logic-diag": row + col, "--logic-hue": (row * 47 + col * 83) % 360 } as CSSProperties}
                className={`logic-nono-cell flex items-center justify-center border text-[13px] font-bold ${reveal ? "aspect-square" : ""} ${popped ? (mark === 1 ? "logic-nono-pop" : "logic-nono-tick") : ""} ${
                  rowGuide ? "nono-guide-row" : ""
                } ${colGuide ? "nono-guide-col" : ""} ${
                  wrong
                    ? "border-warn bg-warn/30 text-warn"
                    : gold || mark === 1
                      ? "border-primary bg-primary"
                      : "border-border bg-card text-muted-foreground"
                }`}
              >
                {mark === 2 && !gold && !wrong ? "×" : ""}
              </button>
            );
          })}
        </Fragment>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ the live board (the Logic redesign, 14 Dec 2026) */

/** The live board's sizes (px): square tiles as big as the space allows, a row-clue gutter only as wide as its clues. */
export interface MosaicLayout {
  /** A tile's side. */
  c: number;
  /** The clue numbers' size (11–22 px). */
  fs: number;
  /** The row clues' gutter and the column clues' band. */
  leftW: number;
  topH: number;
  /** The whole board, the tray's lip included. */
  width: number;
  height: number;
}

/** The tray's lip round the tiles (px). */
const MZ_LIP = 5;

/**
 * Fits the board to the space (`w` × `h`, px): the biggest clue size from 22 px down to 11 px whose gutter still leaves
 * tiles at least about twice its height, then the tiles as big as the width and height allow (up to 72 px wide with extra row depth on tall screens).
 */
export function mosaicLayout(rows: readonly number[][], cols: readonly number[][], w: number, h: number): MosaicLayout {
  const W = cols.length || 1;
  const H = rows.length || 1;
  const runs = (clue: readonly number[]) => (clue.length ? clue : [0]);
  // A row's clue width in digit widths (a digit ~0.6 em, a gap ~0.4 em).
  const rowUnits = Math.max(...rows.map((clue) => runs(clue).reduce((sum, n) => sum + String(n).length * 0.6, 0) + (runs(clue).length - 1) * 0.4));
  const colRuns = Math.max(...cols.map((clue) => runs(clue).length));
  const colDigits = Math.max(...cols.map((clue) => Math.max(...runs(clue).map((n) => String(n).length))));
  let best: MosaicLayout | null = null;
  for (let fs = 22; fs >= 11; fs--) {
    const leftW = Math.ceil(rowUnits * fs + 12 + MZ_LIP);
    const topH = Math.ceil(colRuns * fs * 1.08 + 8 + MZ_LIP);
    const c = Math.max(12, Math.min(72, Math.floor(4 * Math.min((w - leftW - MZ_LIP - 2) / W, (h - topH - MZ_LIP - 2) / H)) / 4));
    best = { c, fs, leftW, topH, width: leftW + W * c + MZ_LIP, height: Math.max(topH + H * c + MZ_LIP, Math.min(h - 2, Math.floor(topH + H * c * 1.42 + MZ_LIP))) };
    if (fs <= c * 0.55 && colDigits * fs * 0.62 <= c - 2) break;
  }
  return best!;
}

/** The board's own finish on the live board: the picture in colour (a win), or the wrong tiles ringed and the picture faint (a loss). */
export interface MosaicFinish {
  kind: "win" | "loss";
  reduced: boolean;
  /** Each square's colour (null: empty), for the picture. */
  paint: (string | null)[];
  /** The loss: tiles filled that the picture leaves empty. */
  wrong?: Set<number>;
  /** The loss: the picture couldn't be worked out, so only tiles in lines over their numbers are ringed. */
  linesOnly?: boolean;
}

/**
 * The live round's board: ceramic tiles standing glossy out of sunken cream wells in a wooden tray, the numbers in their
 * gutters, a guide every five squares. The same squares, names and data-* attributes as the plain board.
 */
function LiveBoard({
  rows,
  cols,
  marks,
  layout,
  onCell,
  onPaint,
  tapped,
  overLines,
  finish,
}: {
  rows: number[][];
  cols: number[][];
  marks: NonoMarks;
  layout: MosaicLayout;
  onCell: (index: number) => void;
  onPaint: (index: number) => void;
  tapped: { index: number; key: number } | null;
  overLines: Set<string>;
  finish: MosaicFinish | null;
}) {
  const W = cols.length;
  const H = rows.length;
  const { c, fs, leftW, topH } = layout;
  const pitch = (layout.height - topH - MZ_LIP) / H;
  const cellsOf = (line: "row" | "col", index: number) =>
    line === "row"
      ? Array.from({ length: W }, (_, other) => marks[index * W + other] === 1)
      : Array.from({ length: H }, (_, other) => marks[other * W + index] === 1);
  const painting = useRef(false);
  useEffect(() => {
    const up = () => { painting.current = false; };
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => { window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); };
  }, []);
  const onMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!painting.current) return;
    const el = document.elementFromPoint(event.clientX, event.clientY) as HTMLElement | null;
    const at = el?.closest<HTMLElement>("[data-nono-index]")?.dataset["nonoIndex"];
    if (at !== undefined) onPaint(Number(at));
  };
  const clueState = (key: string, met: boolean) => (overLines.has(key) ? "over" : met ? "met" : undefined);
  const guidesX = Array.from({ length: Math.floor((W - 1) / 5) }, (_, i) => (i + 1) * 5);
  const guidesY = Array.from({ length: Math.floor((H - 1) / 5) }, (_, i) => (i + 1) * 5);
  const sweep = (row: number, col: number) => Math.round(((row + col) / Math.max(1, W + H - 2)) * 560);
  return (
    <div
      onPointerMove={onMove}
      data-nono-paint=""
      data-mz-grid=""
      className="mz-grid"
      style={{
        gridTemplateColumns: `${leftW}px repeat(${W}, ${c}px)`,
        gridTemplateRows: `${topH}px repeat(${H}, ${pitch}px)`,
        width: layout.width,
        height: layout.height,
        "--mz-fs": `${fs}px`,
        "--mz-c": `${c}px`,
        "--mz-lip": `${MZ_LIP}px`,
        "--mz-left": `${leftW}px`,
        "--mz-top": `${topH}px`,
      } as CSSProperties}
    >
      <span aria-hidden="true" className="mz-tray" />
      {cols.map((clue, col) => (
        <span
          key={`c${col}`}
          data-clue={`c${col}`}
          data-clue-state={clueState(`c${col}`, lineSatisfied(clue, cellsOf("col", col)))}
          className="mz-clue mz-clue-col"
          style={{ gridColumn: col + 2, gridRow: 1 }}
        >
          {(clue.length ? clue : [0]).map((run, i) => (
            <span key={i}>{run}</span>
          ))}
        </span>
      ))}
      {rows.map((clue, row) => (
        <Fragment key={`r${row}`}>
          <span
            data-clue={`r${row}`}
            data-runs={clue.length}
            data-clue-state={clueState(`r${row}`, lineSatisfied(clue, cellsOf("row", row)))}
            data-band={row % 2 === 0 ? "" : undefined}
            className="mz-clue mz-clue-row"
            style={{ gridColumn: 1, gridRow: row + 2 }}
          >
            {(clue.length ? clue : [0]).map((run, i) => (
              <span key={i}>{run}</span>
            ))}
          </span>
          {Array.from({ length: W }, (_, col) => {
            const index = row * W + col;
            const mark = marks[index] ?? 0;
            const popped = tapped?.index === index;
            const paint = finish?.paint[index] ?? null;
            const wrong = finish?.kind === "loss" && finish.wrong?.has(index);
            const ghost = finish?.kind === "loss" && paint && mark !== 1;
            return (
              <button
                key={popped ? `${index}-${tapped?.key}` : index}
                type="button"
                aria-label={`Row ${row + 1} column ${col + 1}, ${mark === 1 ? "filled" : mark === 2 ? "crossed" : "empty"}${wrong ? ", wrong" : ""}`}
                data-nono-index={index}
                data-mark={mark}
                data-wrong={wrong ? "" : undefined}
                data-ghost={ghost ? "" : undefined}
                data-paint={finish?.kind === "win" && paint ? "" : undefined}
                onPointerDown={(event) => {
                  (event.target as HTMLElement).releasePointerCapture?.(event.pointerId);
                  painting.current = true;
                  onCell(index);
                }}
                style={{ gridColumn: col + 2, gridRow: row + 2, ...(paint ? { "--mz-paint": paint } : {}), "--mz-sweep": `${sweep(row, col)}ms` } as CSSProperties}
                className="mz-cell rounded-sm"
              >
                {mark === 1 ? <span aria-hidden="true" className="mz-tile" /> : null}
                {mark === 2 ? (
                  <svg aria-hidden="true" className="mz-x" viewBox="0 0 20 20">
                    <path d="M5 5L15 15M15 5L5 15" />
                  </svg>
                ) : null}
                {ghost ? <span aria-hidden="true" className="mz-ghost" /> : null}
              </button>
            );
          })}
        </Fragment>
      ))}
      {guidesX.map((x) => (
        <span key={`gx${x}`} aria-hidden="true" className="mz-guide" style={{ left: leftW + x * c - 1, top: topH, width: 2, height: H * pitch }} />
      ))}
      {guidesY.map((y) => (
        <span key={`gy${y}`} aria-hidden="true" className="mz-guide" style={{ left: leftW, top: topH + y * pitch - 1, width: W * c, height: 2 }} />
      ))}
    </div>
  );
}

const EXAMPLE_PATTERN = [
  false,
  true,
  true,
  false,
  true,
  false,
  false,
  true,
  true,
  false,
  false,
  true,
  false,
  true,
  true,
  false,
];

/** Fixed intro example — a 4×4 diamond, clues and all. */
function IntroExample() {
  const rows = [[2], [1, 1], [1, 1], [2]];
  const cols = [[2], [1, 1], [1, 1], [2]];
  const marks = EXAMPLE_PATTERN.map((cell) => (cell ? 1 : 0)) as NonoMarks;
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <Board rows={rows} cols={cols} marks={marks} size={4} cell={24} />
      <p className="text-center text-xs text-muted-foreground">
        The numbers are the run lengths: this one is a diamond. Tap or drag to fill.
      </p>
    </div>
  );
}

function Stage({
  puzzle,
  phaseStartedAt,
  now,
  locked,
  onSubmit,
  onDraftAnswer,
  stateKey = "nonogram",
}: PuzzleStageProps) {
  const data: NonoPuzzleData | null = puzzle.type === "nonogram" ? puzzle : null;
  // 7 × 7 before the depth revision, 8 × 8 on it (the clue count); a level's board W × H (nonoDimsOf).
  const SIZE = nonoSizeOf(data);
  const { w: W, h: H } = nonoDimsOf(data);
  const [marks, setMarks] = useStageState<NonoMarks>(
    stateKey,
    "nonoMarks",
    () => Array.from({ length: W * H }, () => 0) as NonoMarks,
  );
  const [tapped, setTapped] = useState<{ index: number; key: number } | null>(null);
  const submitted = useRef(false);
  const paintValue = useRef<NonoMarks[number]>(1);
  const paintRun = useRef(0);
  const painted = useRef(new Set<number>());
  // The dock (the redesign, round 3): Fill or Cross picks what a first tap gives (input mapping only: Fill is today's tap,
  // empty → tile → × → empty; Cross starts a well at ×, × → empty, a tile → ×; a drag paints what its first square became,
  // as today), and Undo takes back the last stroke and Reset clears the board, each to a board taps alone can make. The
  // history is this device's memory of the round only.
  const [mode, setMode] = useState<"fill" | "cross">("fill");
  const [history, setHistory] = useState<NonoMarks[]>([]);

  /** mosaicRev 1: the filled square the last tap turned into a cross (a note, so not a mistake). */
  const crossed = useRef<number | null>(null);
  const crossing = (data?.mosaicRev ?? 0) >= 1;
  const encodeDraft = useCallback((m: NonoMarks) => (crossing ? encodeNonoDraft(m, crossed.current) : encodeNonoCells(m)), [crossing]);
  const deadline = useLogicDeadline({ puzzle, phaseStartedAt, now, stateKey, onDraftAnswer }, marks, setMarks, encodeDraft);

  const lineCells = useMemo(() => {
    const across = Array.from({ length: W }, (_, i) => i);
    const down = Array.from({ length: H }, (_, i) => i);
    return {
      row: (row: number) => across.map((col) => row * W + col),
      col: (col: number) => down.map((row) => row * W + col),
    };
  }, [W, H]);
  const lines = useMemo(() => {
    const met = new Set<string>();
    const over = new Set<string>();
    if (!data) return { met, over };
    const filled = (cells: number[]) => cells.map((cell) => marks[cell] === 1);
    data.rows.forEach((clue, row) => {
      const cells = filled(lineCells.row(row));
      if (lineSatisfied(clue, cells)) met.add(`r${row}`);
      else if (nonoLineOver(clue, cells)) over.add(`r${row}`);
    });
    data.cols.forEach((clue, col) => {
      const cells = filled(lineCells.col(col));
      if (lineSatisfied(clue, cells)) met.add(`c${col}`);
      else if (nonoLineOver(clue, cells)) over.add(`c${col}`);
    });
    return { met, over };
  }, [data, marks, lineCells]);
  const linesDone = lines.met.size;
  const complete = Boolean(data) && linesDone === W + H;
  const solving = useSolveFx("nonogram", complete);
  // The one big figure (the puzzle frame): lines matched of all the lines, shown once, from the goal line's progress
  // (the frame's slot draws it; phone-gap-check holds the slot to the goal's progress).
  const live = useInFrame();
  useLogicCounter(`Lines matched ${linesDone}/${W + H}`);

  // The live board grows into the free space (the redesign): measured before paint, and again when the space changes.
  const arenaRef = useRef<HTMLDivElement>(null);
  const [space, setSpace] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const arena = arenaRef.current;
    if (!live || !arena) return;
    const measure = () => {
      const cs = getComputedStyle(arena);
      const w = arena.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
      const h = arena.clientHeight - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0);
      if (w <= 0 || h <= 0) return;
      setSpace((s) => (s && Math.abs(s.w - w) < 0.5 && Math.abs(s.h - h) < 0.5 ? s : { w, h }));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(arena);
    return () => ro.disconnect();
  }, [live]);
  const layout = useMemo(() => (data && space ? mosaicLayout(data.rows, data.cols, space.w, space.h) : null), [data, space]);

  // A line that now matches its numbers: its clue lights gold with a chime; two or more at once are a combo. A line that
  // now holds more than its numbers allow: its clue turns red with a small shake.
  const boardRef = useRef<HTMLDivElement>(null);
  const doneLines = useRef<Set<string> | null>(null);
  const overBefore = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!data) return;
    const now = lines.met;
    const before = doneLines.current;
    doneLines.current = now;
    const freshOver = [...lines.over].filter((key) => !overBefore.current.has(key));
    overBefore.current = lines.over;
    const clueEl = (key: string) => boardRef.current?.querySelector<HTMLElement>(`[data-clue="${key}"]`);
    if (before && freshOver.length) {
      soundCue("nonogram.lineOver");
      for (const key of freshOver) gameFx("wrong", clueEl(key), { silent: true, noHaptic: true });
    }
    // The first pass only learns what already matches (an empty line of a "0" clue, a restored board).
    if (!before || complete) return;
    const fresh = [...now].filter((key) => !before.has(key));
    if (!fresh.length) return;
    // Easy (`lockLines`): a line that now matches its numbers crosses its empty squares (still changeable: only the
    // server knows the picture, so a matching line is never locked as right).
    if (data.lockLines) {
      const cross = new Set<number>();
      for (const key of fresh) {
        const n = Number(key.slice(1));
        const cells = key[0] === "r" ? lineCells.row(n) : lineCells.col(n);
        for (const c of cells) if ((marks[c] ?? 0) === 0) cross.add(c);
      }
      if (cross.size && !deadline.expired()) {
        deadline.update((current) => current.map((m, at) => (cross.has(at) ? 2 : m)) as NonoMarks);
        soundCue("nonogram.autoCross");
      }
    }
    lightCells(fresh.map((key) => clueEl(key)), 0);
    // Two lines or more at once play the combo in the line sound's place (one sound a moment).
    if (fresh.length > 1) soundCue("nonogram.combo");
    else soundCue("nonogram.line");
    if (fresh.length > 1) gameFx("combo", clueEl(fresh[0]!), { count: fresh.length, silent: true });
  }, [data, lines, lineCells, marks, complete, deadline]);

  // Each tap's own small effect, once the board shows it: a tile drops in, a × drops in, a cleared well presses.
  useEffect(() => {
    if (!tapped || !live) return;
    const cell = boardRef.current?.querySelector<HTMLElement>(`[data-nono-index="${tapped.index}"]`);
    if (!cell) return;
    const mark = cell.getAttribute("data-mark");
    if (mark === "1") gameFx("drop", cell.querySelector(".mz-tile"), { silent: true });
    else if (mark === "2") gameFx("drop", cell.querySelector(".mz-x"), { silent: true });
    else gameFx("tap", cell, { silent: true });
  }, [tapped, live]);

  // Every line matching its clues means the picture is the stored one.
  useEffect(() => {
    if (!data || locked || submitted.current || !complete) return;
    submitted.current = true;
    playLock();
    onSubmit(encodeNonoCells(marks));
  }, [complete, data, locked, marks, onSubmit]);

  useEffect(() => {
    if (!data || locked || submitted.current) return;
    if (deadline.revised ? !deadline.expired() : now < phaseStartedAt + (data.timeLimitMs ?? NONO_TIME_MS) - 400) return;
    submitted.current = true;
    onSubmit(encodeNonoCells(deadline.read()));
  }, [deadline, now, phaseStartedAt, locked, data, marks, onSubmit]);

  // The board's own finish (the redesign, 14 Dec 2026), played on top of the frame's (the board lighting with a glow round
  // it for a win, dimming under a red edge for a loss; puzzle-frame-check holds this game to it). It follows the frame's
  // mark on this board's arena (lib/frame/boardFinish.ts sets data-board-finished). A win with every line matched: the
  // picture fills in full colour across the board (colours worked out on the phone from the solved board,
  // mosaicPicture.ts) and the empty wells darken, with sparks. A loss: the tiles the picture leaves empty are ringed and
  // the picture shows faintly where it was missed (the one picture the public clues describe, worked out on the phone;
  // where it can't be, only filled tiles in lines over their numbers are ringed). Both hold until the screen goes.
  const [finish, setFinish] = useState<MosaicFinish | null>(null);
  const finishRef = useRef({ data, marks, complete, W, H });
  finishRef.current = { data, marks, complete, W, H };
  useEffect(() => {
    const arena = arenaRef.current;
    if (!live || !arena || typeof MutationObserver === "undefined") return;
    const play = () => {
      const kind = arena.getAttribute("data-board-finished");
      const { data: deal, marks: mine, complete: done, W: w, H: h } = finishRef.current;
      if (!deal || (kind !== "win" && kind !== "loss")) return;
      const reduced = prefersReducedMotion();
      const key = mosaicClueKey(deal.rows, deal.cols);
      if (kind === "win") {
        if (!done) {
          setFinish(null);
          return;
        }
        const filled = mine.map((m) => m === 1);
        setFinish({ kind: "win", reduced, paint: mosaicColours(filled, w, h, key) });
        soundCue("nonogram.pictureColour");
        if (!reduced) {
          const tiles = [...(boardRef.current?.querySelectorAll<HTMLElement>(".mz-tile") ?? [])];
          const step = Math.max(1, Math.floor(tiles.length / 6));
          tiles.filter((_, i) => i % step === 0).slice(0, 6).forEach((el, i) => gameFx("combo", el, { silent: true, noHaptic: true, count: 2, delayMs: 120 + i * 90 }));
        }
        return;
      }
      const picture = nonoSolvePicture(deal.rows, deal.cols);
      const filledAt = mine.flatMap((m, at) => (m === 1 ? [at] : []));
      let wrong: Set<number>;
      if (picture) wrong = new Set(filledAt.filter((at) => !picture[at]));
      else {
        const over = new Set<number>();
        deal.rows.forEach((clue, row) => {
          const cells = Array.from({ length: w }, (_, col) => row * w + col);
          if (nonoLineOver(clue, cells.map((at) => mine[at] === 1))) for (const at of cells) if (mine[at] === 1) over.add(at);
        });
        deal.cols.forEach((clue, col) => {
          const cells = Array.from({ length: h }, (_, row) => row * w + col);
          if (nonoLineOver(clue, cells.map((at) => mine[at] === 1))) for (const at of cells) if (mine[at] === 1) over.add(at);
        });
        wrong = over;
      }
      const paint = picture ? mosaicColours(picture, w, h, key) : Array.from({ length: w * h }, () => null);
      setFinish({ kind: "loss", reduced, paint, wrong, linesOnly: !picture });
      soundCue("nonogram.pictureLost");
    };
    const watch = new MutationObserver(play);
    watch.observe(arena, { attributes: true, attributeFilter: ["data-board-finished"] });
    return () => watch.disconnect();
  }, [live]);

  // Development only (the review frames, scripts/shots/logic-redesign-shots.ts): the deal's picture on the board, worked
  // out from the public clues on the phone, without sending it.
  useEffect(() => {
    if (!import.meta.env.DEV || !data) return;
    const w = window as unknown as { __duelzSolveForShots?: () => void };
    w.__duelzSolveForShots = () => {
      const picture = nonoSolvePicture(data.rows, data.cols);
      if (!picture) return;
      submitted.current = true;
      setMarks(picture.map((on) => (on ? 1 : 2)) as NonoMarks);
    };
    return () => {
      delete w.__duelzSolveForShots;
    };
  }, [data, setMarks]);

  if (!data) return null;

  const tap = (index: number) => {
    if (locked || submitted.current || deadline.expired()) return;
    const before = deadline.read();
    const current = before[index] ?? 0;
    const next = (mode === "cross" ? (current === 2 ? 0 : 2) : (current + 1) % 3) as NonoMarks[number];
    setHistory((h) => [...h, before].slice(-200));
    // The first square decides what a drag paints: fill, × or clear.
    paintValue.current = next;
    paintRun.current = 0;
    painted.current = new Set([index]);
    soundCue(next === 1 ? "nonogram.fill" : next === 2 ? "nonogram.mark" : "nonogram.clear");
    setTapped((current) => ({ index, key: (current?.key ?? 0) + 1 }));
    crossed.current = current === 1 && next === 2 ? index : null;
    deadline.update(before.map((mark, at) => (at === index ? next : mark)) as NonoMarks);
  };

  const paint = (index: number) => {
    if (locked || submitted.current || deadline.expired()) return;
    const value = paintValue.current;
    if ((deadline.read()[index] ?? 0) === value || painted.current.has(index)) return;
    painted.current.add(index);
    paintRun.current += 1;
    // A rising tick per square painted (the run's length raises the pitch).
    soundCue(value === 1 ? "nonogram.paint" : value === 2 ? "nonogram.mark" : "nonogram.clear", Math.min(1.6, 1 + paintRun.current * 0.05));
    setTapped((current) => ({ index, key: (current?.key ?? 0) + 1 }));
    crossed.current = value === 2 && deadline.read()[index] === 1 ? index : null;
    deadline.update((current) => current.map((mark, at) => (at === index ? value : mark)) as NonoMarks);
  };

  const undo = () => {
    if (locked || submitted.current || deadline.expired() || !history.length) return;
    const previous = history[history.length - 1]!;
    setHistory(history.slice(0, -1));
    soundCue("nonogram.undoStroke");
    gameFx("tap", boardRef.current, { silent: true });
    crossed.current = null;
    deadline.update(previous);
  };
  const reset = () => {
    if (locked || submitted.current || deadline.expired() || !deadline.read().some((m) => m !== 0)) return;
    const before = deadline.read();
    setHistory((h) => [...h, before].slice(-200));
    soundCue("nonogram.resetBoard");
    gameFx("tap", boardRef.current, { silent: true });
    crossed.current = null;
    deadline.update(before.map(() => 0) as NonoMarks);
  };
  const pickMode = (next: "fill" | "cross") => {
    if (deadline.expired() || next === mode) return;
    setMode(next);
    soundCue("nonogram.modeSwitch");
  };
  const busy = locked || submitted.current || deadline.expired();

  if (live) {
    return (
      <div data-logic-stage="nonogram" data-logic-solved={solving ? "" : undefined} data-stage-column="3" className="relative flex min-h-0 flex-1 flex-col gap-2">
        <div ref={arenaRef} data-game-arena="logic" data-mz-arena="" className="-mx-2" style={{ width: "calc(100% + 16px)", maxWidth: "none" }}>
          <div
            ref={boardRef}
            data-mosaic=""
            data-mz-finish={finish?.kind}
            data-mz-reduced={finish?.reduced ? "" : undefined}
            className={`mz-board ${layout ? "" : "mz-board-wait"}`}
            style={layout ? { width: layout.width, height: layout.height } : undefined}
          >
            {layout ? (
              <LiveBoard
                rows={data.rows}
                cols={data.cols}
                marks={marks}
                layout={layout}
                onCell={tap}
                onPaint={paint}
                tapped={tapped}
                overLines={lines.over}
                finish={finish}
              />
            ) : null}
            {finish && (finish.kind === "loss" || finish.paint.some(Boolean)) ? (
              <span
                className="mz-caption"
                data-mz-caption={finish.kind}
                style={layout ? { top: layout.topH + (layout.height - layout.topH - MZ_LIP) / 2 } : undefined}
              >
                {finish.kind === "win" ? "Picture made!" : "Time"}
                <small>{finish.kind === "win" ? "In full colour" : finish.linesOnly ? "Lines over their numbers" : "The picture, shown faintly"}</small>
              </span>
            ) : null}
          </div>
        </div>
        <div data-game-controls="actions" data-logic-dock="nonogram" className={`${LOGIC_DOCK_CLASS} mz-dock`}>
          <button type="button" className="ldock-btn mz-mode" aria-pressed={mode === "fill"} data-on={mode === "fill" ? "" : undefined} disabled={busy} onClick={() => pickMode("fill")}>
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22" className="mz-mode-icon mz-mode-fill">
              <rect x="2" y="4" width="18" height="17" rx="3" className="mz-mi-edge" />
              <rect x="2" y="2" width="18" height="17" rx="3" className="mz-mi-glaze" />
              <rect x="4" y="3.5" width="14" height="5" rx="2" className="mz-mi-gloss" />
            </svg>
            Fill
          </button>
          <button type="button" className="ldock-btn mz-mode" aria-pressed={mode === "cross"} data-on={mode === "cross" ? "" : undefined} disabled={busy} onClick={() => pickMode("cross")}>
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22" className="mz-mode-icon mz-mode-cross">
              <rect x="2" y="2" width="18" height="18" rx="3" className="mz-mi-well" />
              <path d="M7 7l8 8M15 7l-8 8" className="mz-mi-x" />
            </svg>
            Cross
          </button>
          <button type="button" className="ldock-btn mz-icon-btn" aria-label="Undo" disabled={busy || !history.length} onClick={undo}>
            <UndoIcon />
          </button>
          <button type="button" className="ldock-btn mz-icon-btn" aria-label="Reset" disabled={busy || !marks.some((m) => m !== 0)} onClick={reset}>
            <ResetIcon />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div data-logic-stage="nonogram" data-logic-solved={solving ? "" : undefined} data-stage-column="3" className="relative flex min-h-0 flex-1 flex-col gap-3">
      <span aria-hidden="true" className="logic-calm-glow" />
      <div data-game-arena="logic" className="px-3">
        <div
          ref={boardRef}
          className="logic-nono-fit logic-nono-frame"
          data-nono-tall={W !== H ? "" : undefined}
          style={W !== H ? ({ "--nono-w": W, "--nono-h": H } as CSSProperties) : undefined}
        >
          <Board rows={data.rows} cols={data.cols} marks={marks} size={SIZE} onCell={tap} onPaint={paint} fluid tapped={tapped} />
        </div>
      </div>
    </div>
  );
}
/**
 * The reveal (Logic overhaul 1, 15 Nov 2026): one big board at a time through the shared Solution / Yours switch. Yours
 * shows your filled squares, the wrong ones red and the picture's squares you left empty outlined. Under it, the numbers
 * behind the score: squares right, wrong and missed.
 */
/** Stage 12's puzzle finish: what an answer achieved, in plain words (display only; src/lib/finish/achieved.ts). */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "nonogram") return null;
  // The reveal's "Right of N"; the public half (no picture) counts the squares filled against the clues' total.
  const filled = decodeNonoCells(answer, nonoSizeOf(puzzle), nonoCellsOf(puzzle));
  if (puzzle.pattern?.length) {
    const pattern = puzzle.pattern;
    // Right less wrong, as the grader's credit: filling every square never reads as the picture.
    const right = filled.filter((cell) => pattern[cell]).length;
    return count(right - (filled.length - right), pattern.filter(Boolean).length, "squares right", { one: "square right" });
  }
  const total = puzzle.rows.reduce((sum, row) => sum + row.reduce((a, b) => a + b, 0), 0);
  return count(filled.length, total, "squares filled", { one: "square filled" });
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "nonogram") return null;
  const pattern = puzzle.pattern ?? [];
  const size = nonoSizeOf(puzzle);
  const filled = decodeNonoCells(myAnswer ?? "", size, nonoCellsOf(puzzle));
  const mine = new Set(filled);
  const correct = filled.filter((cell) => pattern[cell]).length;
  const total = pattern.filter(Boolean).length;

  const solutionMarks = pattern.map((cell) => (cell ? 1 : 0)) as NonoMarks;
  const myMarks = Array.from({ length: nonoCellsOf(puzzle) }, (_, index) =>
    mine.has(index) ? 1 : 0,
  ) as NonoMarks;
  const wrongCells = new Set(filled.filter((cell) => !pattern[cell]));
  const missedCells = new Set(pattern.flatMap((cell, index) => (cell && !mine.has(index) ? [index] : [])));

  return (
    <div className="logic-reveal">
      <div className="logic-reveal-board">
        <div className="logic-nono-pair">
          <div className="flex min-w-0 flex-1 flex-col items-center gap-1">
            <span className="text-xs uppercase tracking-widest text-muted-foreground">{puzzle.picture ?? "Solution"}</span>
            <Board rows={puzzle.rows} cols={puzzle.cols} marks={solutionMarks} size={size} reveal />
          </div>
          <div className="flex min-w-0 flex-1 flex-col items-center gap-1">
            <span className="text-xs uppercase tracking-widest text-muted-foreground">Yours</span>
            <Board
              rows={puzzle.rows}
              cols={puzzle.cols}
              marks={myMarks}
              size={size}
              wrongCells={wrongCells}
              missedCells={missedCells}
              reveal
            />
          </div>
        </div>
      </div>
      <RevealFacts
        items={[
          ...(puzzle.picture ? [{ label: "The picture", value: puzzle.picture }] : []),
          { label: `Right of ${total}`, value: correct, tone: correct === total && !wrongCells.size ? "good" : undefined },
          { label: "Wrong", value: wrongCells.size, tone: wrongCells.size ? "bad" : undefined },
          { label: "Missed", value: missedCells.size },
        ]}
      />
    </div>
  );
}

/** The clues are public; the picture they describe stays in the secrets row. */
export const nonogramPuzzle: PuzzleDefinition = {
  key: "nonogram",
  name: gameDisplayName("nonogram"),
  category: "logic",
  timeLimitMs: NONO_TIME_MS,
  revealMs: 8_000,
  generate: () => ({ type: "nonogram", rows: [], cols: [] }) satisfies NonoPuzzleData,
  check: () => false,
  revealHeading: "The picture",
  IntroExample,
  Stage,
  Reveal,
  achieved,
};
