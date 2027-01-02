import { sameLockedBoard } from "./sameLockedBoard";
import { useLogicDeadline } from "./useLogicDeadline";
import { useLogicCounter } from "./useLogicCounter";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { memo, Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type RefObject } from "react";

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
import { useShownState, useStageState } from "@/lib/duel/stageState";
import { NONO_SIZE, NONO_TIME_MS, type NonoPuzzleData } from "@/lib/duel/types";
import { playLock } from "@/lib/sound";

import { soundCue, useSolveFx } from "./logicFx";
import { RevealFacts } from "./logicReveal";
import { lightCells } from "./logicMotion";
import { gameFx } from "@/lib/fx/kit";
import { useInFrame } from "@/components/puzzles/batchP/LiveSummary";
import { pointsBetween } from "@/components/puzzles/touch";
import { useRoundEnd } from "@/lib/roundEnd/moment";
import { puzzleRoundEnd, verdictOutcome } from "@/lib/roundEnd/types";
import { LbButton, LbStage } from "./logicB/kit";
import { MosaicBox, mosaicFinish, NONOGRAM_FINISH_MS } from "./logicB/nonogramEnd";
import { paintMosaicWall } from "./logicB/mosaicScene";
import "@/polish-layout/polish-nov3-logic.css";
import "./logicB/nonogram.css";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";

function clueText(clue: number[]): string {
  return clue.length ? clue.join(" ") : "0";
}

/**
 * Drag to paint, one finger at a time: the squares it crosses after the one it went down on, those passed between two
 * readings included. A new finger takes over from one still on its first square; a stroke under way is never broken.
 * Returns the press: false when another finger is painting.
 */
function usePaintDrag(onPaint: ((index: number) => void) | undefined): (event: ReactPointerEvent<HTMLElement>, index: number) => boolean {
  const held = useRef<{ id: number; x: number; y: number; step: number; first: number; left: boolean; board: Element | null } | null>(null);
  const paint = useRef(onPaint);
  paint.current = onPaint;
  useEffect(() => {
    const move = (event: PointerEvent) => {
      const at = held.current;
      if (at?.id !== event.pointerId || !paint.current) return;
      const path = pointsBetween(at, { x: event.clientX, y: event.clientY }, at.step);
      [at.x, at.y] = [event.clientX, event.clientY];
      let last = -1;
      for (const point of path) {
        const cell = document.elementFromPoint(point.x, point.y)?.closest<HTMLElement>("[data-nono-index]");
        const index = cell && at.board?.contains(cell) ? Number(cell.dataset["nonoIndex"]) : -1;
        if (index < 0 || index === last) continue;
        last = index;
        if (index !== at.first) at.left = true;
        paint.current(index);
      }
    };
    const up = (event: PointerEvent) => {
      if (held.current?.id === event.pointerId) held.current = null;
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, []);
  return (event, index) => {
    if (held.current?.left && held.current.id !== event.pointerId && !event.isPrimary) return false;
    // Touch pointers capture to the cell they started on; release it so the drag reaches the others.
    (event.target as HTMLElement).releasePointerCapture?.(event.pointerId);
    held.current = { id: event.pointerId, x: event.clientX, y: event.clientY, step: event.currentTarget.getBoundingClientRect().width / 3, first: index, left: false, board: event.currentTarget.closest("[data-nono-paint]") };
    return true;
  };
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
  const press = usePaintDrag(onPaint);

  return (
    <div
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
                aria-label={`Row ${row + 1} column ${col + 1}, ${gold ? "filled" : mark === 1 ? "filled" : mark === 2 ? "crossed" : "empty"}${wrong ? ", wrong" : ""}${missed || (reveal && gold) ? ", missed" : ""}`}
                data-nono-index={index}
                data-missed={missed ? "" : undefined}
                data-answer-gap={reveal && gold ? "" : undefined}
                onPointerDown={onCell ? (event) => {
                  if (press(event, index)) onCell(index);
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

/* ------------------------------------------------------------------ the live board (the signed look, Dec 2026) */

/** The live board's sizes (px): square tiles as big as the space allows, the numbers' gutters only as wide as they need. */
export interface MosaicLayout {
  /** A tile's side. */
  c: number;
  /** The rows' and the columns' number sizes, and a column number's line. */
  fs: number;
  colFs: number;
  line: number;
  /** The row numbers' gutter and the column numbers' band. */
  leftW: number;
  topH: number;
  /** Numbers and tiles together. */
  width: number;
  height: number;
}

/** Fits the numbers and tiles to the space (`w` × `h`, px) as one centred group; the numbers shrink only when they must. */
export function mosaicLayout(rows: readonly number[][], cols: readonly number[][], w: number, h: number): MosaicLayout {
  const W = cols.length || 1;
  const H = rows.length || 1;
  const runs = (clue: readonly number[]) => (clue.length ? clue : [0]);
  // A row's numbers in digit widths (a digit ~0.61 em, a gap ~0.62 em).
  const rowUnits = Math.max(...rows.map((clue) => runs(clue).reduce((sum, n) => sum + String(n).length * 0.61, 0) + (runs(clue).length - 1) * 0.62));
  const colRuns = Math.max(...cols.map((clue) => runs(clue).length));
  const colDigits = Math.max(...cols.map((clue) => Math.max(...runs(clue).map((n) => String(n).length))));
  let best: MosaicLayout | null = null;
  for (const [fs, colFs] of [[16, 16], [14, 14], [13, 13], [12, 12], [11, 11]] as const) {
    const line = Math.min(18, colFs + 4);
    const leftW = Math.max(26, Math.ceil(rowUnits * fs + 8));
    const topH = colRuns * line + 6;
    const c = Math.max(12, Math.min((w - leftW - 12) / W, (h - topH) / H));
    best = { c, fs, colFs, line, leftW, topH, width: leftW + W * c, height: topH + H * c };
    // The bigger numbers go with Easy's big tiles.
    if (c >= (fs === 16 ? 56 : 24) && colDigits * colFs * 0.62 <= c - 2) break;
  }
  return best!;
}

/**
 * The live round's board: glazed tiles out of cream wells, the numbers beside and over them. The same squares, names and
 * data-* attributes as the plain board.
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
  tilesRef,
}: {
  rows: number[][];
  cols: number[][];
  marks: NonoMarks;
  layout: MosaicLayout;
  onCell: (index: number) => void;
  onPaint: (index: number) => void;
  tapped: { index: number; key: number } | null;
  overLines: Set<string>;
  tilesRef: RefObject<HTMLDivElement | null>;
}) {
  const W = cols.length;
  const H = rows.length;
  const { c, leftW, topH } = layout;
  const cellsOf = (line: "row" | "col", index: number) =>
    line === "row"
      ? Array.from({ length: W }, (_, other) => marks[index * W + other] === 1)
      : Array.from({ length: H }, (_, other) => marks[other * W + index] === 1);
  const press = usePaintDrag(onPaint);
  const clueState = (key: string, met: boolean) => (overLines.has(key) ? "over" : met ? "met" : undefined);
  return (
    <div
      data-nono-paint=""
      data-mz-grid=""
      className="mz-grid"
      style={{
        gridTemplateColumns: `${leftW}px repeat(${W}, ${c}px)`,
        gridTemplateRows: `${topH}px repeat(${H}, ${c}px)`,
        width: layout.width,
        height: layout.height,
        "--mz-fs": `${layout.fs}px`,
        "--mz-col-fs": `${layout.colFs}px`,
        "--mz-line": `${layout.line}px`,
        "--mz-c": `${c}px`,
      } as CSSProperties}
    >
      <div ref={tilesRef} aria-hidden="true" className="mz-floor" style={{ gridColumn: `2 / span ${W}`, gridRow: `2 / span ${H}` }} />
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
            return (
              <button
                key={popped ? `${index}-${tapped?.key}` : index}
                type="button"
                aria-label={`Row ${row + 1} column ${col + 1}, ${mark === 1 ? "filled" : mark === 2 ? "crossed" : "empty"}`}
                data-nono-index={index}
                data-mark={mark}
                onPointerDown={(event) => {
                  if (press(event, index)) onCell(index);
                }}
                style={{ gridColumn: col + 2, gridRow: row + 2 }}
                className="mz-cell"
              >
                {mark === 1 ? <span aria-hidden="true" className="mz-tile" /> : null}
                {mark === 2 ? (
                  <svg aria-hidden="true" className="mz-x" viewBox="0 0 13 13">
                    <path d="M1.2 1.2L11.8 11.8M11.8 1.2L1.2 11.8" />
                  </svg>
                ) : null}
              </button>
            );
          })}
        </Fragment>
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
  const [mode, setMode] = useShownState<"fill" | "cross">(stateKey, "mode", "fill");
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
      const w = arena.clientWidth;
      const h = arena.clientHeight - 4;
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

  // The signed finish and box (Dec 2026, logicB/nonogramEnd.tsx) are drawn from the board as it was sent in.
  const tilesRef = useRef<HTMLDivElement>(null);
  const ended = useRef({ marks, met: lines.met });
  ended.current = { marks, met: lines.met };
  const end = useRoundEnd("nonogram")?.outcome.result;
  useEffect(() => {
    if (end) soundCue(end === "win" ? "nonogram.pictureColour" : "nonogram.pictureLost");
  }, [end]);
  const finish = useMemo(() => mosaicFinish(() => ({ ...ended.current, last: painted.current, w: W, h: H })), [W, H]);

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
    const before = deadline.read();
    if ((before[index] ?? 0) === value || painted.current.has(index)) return;
    // A fast drag can cross more squares before the finished picture is sent in: none of them undoes it.
    const met = (clue: number[], cells: number[]) => lineSatisfied(clue, cells.map((cell) => before[cell] === 1));
    if (data.rows.every((clue, row) => met(clue, lineCells.row(row))) && data.cols.every((clue, col) => met(clue, lineCells.col(col)))) return;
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
      <LbStage
        data-game-controls="actions"
        game="nonogram"
        count={`Lines ${linesDone}\u2009/\u2009${W + H}`}
        scene={paintMosaicWall}
        finish={finish}
        boardRef={tilesRef}
        cols={W}
        rows={H}
        fill
        attrs={{ "data-logic-solved": solving ? "" : undefined }}
        controls={
          <>
            <LbButton wide={75} on={mode === "fill"} aria-pressed={mode === "fill"} disabled={busy} onPress={() => pickMode("fill")}>Fill</LbButton>
            <LbButton wide={81} on={mode === "cross"} aria-pressed={mode === "cross"} disabled={busy} onPress={() => pickMode("cross")}>Cross</LbButton>
            <LbButton wide={76} disabled={busy || !history.length} onPress={undo}>Undo</LbButton>
            <LbButton wide={79} disabled={busy || !marks.some((m) => m !== 0)} onPress={reset}>Reset</LbButton>
          </>
        }
      >
        <div ref={arenaRef} className="mz-space">
          <div ref={boardRef} data-mosaic="" className="mz-board">
            {layout ? (
              <LiveBoard rows={data.rows} cols={data.cols} marks={marks} layout={layout} onCell={tap} onPaint={paint} tapped={tapped} overLines={lines.over} tilesRef={tilesRef} />
            ) : null}
          </div>
        </div>
      </LbStage>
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
            {/* Always "Solution": the shared Solution / Yours switch finds its pair by these labels, and with the picture's name
                here it found none, so both boards stood side by side at half size. The name is the first fact below. */}
            <span className="text-xs uppercase tracking-widest text-muted-foreground">Solution</span>
            <Board rows={puzzle.rows} cols={puzzle.cols} marks={solutionMarks} size={size} goldCells={missedCells} reveal />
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
  Stage: memo(Stage, sameLockedBoard),
  Reveal,
  achieved,
  roundEnd: puzzleRoundEnd({
    // Time is its only loss; the stage sends its own board at the deadline, which would otherwise read as "answer".
    outcome: (end) => (end.correct === false ? { result: "loss", cause: "clock" } : verdictOutcome(end)),
    finishMs: NONOGRAM_FINISH_MS,
    Box: MosaicBox,
  }),
};
