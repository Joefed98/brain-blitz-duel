import { sameLockedBoard } from "./sameLockedBoard";
import { useLogicCounter } from "./useLogicCounter";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { solutionProgress } from "@/lib/duel/progressFigures";
import { memo, useEffect, useRef, useState, type CSSProperties } from "react";

import { useGridPointer } from "@/components/puzzles/GridDrag";
import { useStageState } from "@/lib/duel/stageState";
import {
  acceptedRects,
  decodeShikaku,
  encodeShikaku,
  rectCells,
  rectFrom,
  rectHas,
  rectsOverlap,
  rectValid,
  shikakuCovered,
  shikakuHeightOf,
  shikakuSolved,
  SHIKAKU_SIZE,
  type ShikakuClue,
  type ShikakuRect,
} from "@/lib/duel/shikaku";

import { SHIKAKU_TIME_MS, type ShikakuPuzzleData } from "@/lib/duel/types";
import { playCorrect } from "@/lib/sound";

import { useSolveFx } from "./logicFx";
import { soundCue } from "@/lib/fx/soundCues";
import { gameFx } from "@/lib/fx/kit";
import { LogicReveal, extraCount, tallySets } from "./logic2Reveal";

/** The four jewel panes, by main's fill index (the Logic overhaul, 15 Nov 2026). */
export const SHIKAKU_JEWELS = ["sapphire", "emerald", "amber", "ruby"] as const;
import { LookActions, LookButton, LookStage, useLookEnd } from "./logicC/LookStage";
import { ShikakuBox } from "./logicC/ShikakuBox";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import "@/polish-logic/shikaku-dec24.css";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";

/** The area matches the one number inside (the drag outline turns green). */
function previewFits(rect: ShikakuRect, clues: readonly ShikakuClue[], size: number): boolean {
  const inside = clues.filter((clue) => rectHas(rect, clue.cell, size));
  return inside.length === 1 && inside[0]!.n === (rect.r1 - rect.r0 + 1) * (rect.c1 - rect.c0 + 1);
}

const PASTEL_COUNT = 7;

/** True when two rectangles share part of a side. */
export function shikakuRectsTouch(a: ShikakuRect, b: ShikakuRect): boolean {
  const rows = a.r0 <= b.r1 && b.r0 <= a.r1;
  const cols = a.c0 <= b.c1 && b.c0 <= a.c1;
  return (rows && (a.c1 + 1 === b.c0 || b.c1 + 1 === a.c0)) || (cols && (a.r1 + 1 === b.r0 || b.r1 + 1 === a.r0));
}

/**
 * Keep the four-colour assignment available for older boards. With the seven live
 * pastels, rotate the starting shade in placement order, then skip colours
 * already used by neighbours. Adding a card keeps earlier colours stable.
 */
export function shikakuFills(rects: readonly ShikakuRect[], colours = 4): number[] {
  const near = rects.map((r, i) => rects.flatMap((q, j) => (j < i && shikakuRectsTouch(r, q) ? [j] : [])));
  const fill = new Array<number>(rects.length).fill(-1);
  let budget = 200_000;
  const place = (i: number): boolean => {
    if (i === rects.length) return true;
    for (let step = 0; step < colours; step++) {
      const c = colours === PASTEL_COUNT ? (i + step) % colours : step;
      if (--budget < 0) return false;
      if (near[i]!.some((j) => fill[j] === c)) continue;
      fill[i] = c;
      if (place(i + 1)) return true;
    }
    fill[i] = -1;
    return false;
  };
  if (place(0)) return fill;
  // Never expected: the plain lowest-free fill, wrapped.
  const out: number[] = [];
  rects.forEach((_, i) => {
    const used = new Set(near[i]!.map((j) => out[j]!));
    let c = 0;
    while (used.has(c)) c++;
    out.push(c % colours);
  });
  return out;
}

/** Stage 12 F3: when each rectangle's gold border starts (ms after the solve), largest first, spread over 0.36 s. */
export const SHIKAKU_GOLD_SPREAD_MS = 360;
export function shikakuGoldTimes(rects: readonly ShikakuRect[]): number[] {
  const area = (r: ShikakuRect) => (r.r1 - r.r0 + 1) * (r.c1 - r.c0 + 1);
  const order = rects.map((r, i) => ({ i, a: area(r), at: r.r0 * 1000 + r.c0 })).sort((x, y) => y.a - x.a || x.at - y.at);
  const step = order.length > 1 ? Math.min(40, SHIKAKU_GOLD_SPREAD_MS / (order.length - 1)) : 0;
  const out = new Array<number>(rects.length).fill(0);
  order.forEach((o, rank) => (out[o.i] = Math.round(rank * step)));
  return out;
}

/**
 * The Logic redesign (Joe, 14 Dec 2026; display only): a landscape board is turned the long way up, a quarter turn
 * clockwise, when that gives bigger squares (only Easy's 10 × 7 today, shown 7 wide × 10 tall). The stored rectangles,
 * the drafts and the answer stay in the deal's own rows and columns: only where things are drawn, and where a finger
 * lands, go through this turn.
 */
export function shikakuTurns(size: number, rows: number): boolean {
  return rows < size;
}

/** A logical rectangle's place on the drawn grid (turned a quarter clockwise when `turn`). */
export function shikakuShownRect(r: ShikakuRect, rows: number, turn: boolean): ShikakuRect {
  return turn ? { r0: r.c0, r1: r.c1, c0: rows - 1 - r.r1, c1: rows - 1 - r.r0 } : r;
}

/** The deal's cell under a drawn cell (the turn undone). */
export function shikakuCellFromShown(shown: number, size: number, rows: number, turn: boolean): number {
  if (!turn) return shown;
  const shownCols = rows;
  const R = Math.floor(shown / shownCols);
  const C = shown % shownCols;
  return (rows - 1 - C) * size + R;
}

/** The drawn cell of one of the deal's cells. */
export function shikakuShownCell(cell: number, size: number, rows: number, turn: boolean): number {
  if (!turn) return cell;
  const r = Math.floor(cell / size);
  const c = cell % size;
  return c * rows + (rows - 1 - r);
}

/** The win (3.9 s): a wave turns every tile over onto its polished face, from the last one laid to the farthest. */
export const SHIKAKU_WIN_MS = 3900;
/** The loss (3.1 s): the light skims the laid tiles and stops at the bare paper. */
export const SHIKAKU_LOSS_MS = 3100;
const FLIP_SPREAD_MS = 2000;

/** When each tile starts to turn (ms), by its distance from the last one laid, both in drawn squares. */
export function shikakuFlipTimes(shown: readonly ShikakuRect[]): number[] {
  const mid = (r: ShikakuRect) => [(r.r0 + r.r1) / 2, (r.c0 + r.c1) / 2] as const;
  if (!shown.length) return [];
  const [y, x] = mid(shown[shown.length - 1]!);
  const far = shown.map((r) => Math.hypot(mid(r)[0] - y, mid(r)[1] - x));
  const most = Math.max(1, ...far);
  return far.map((d) => Math.round((d / most) * FLIP_SPREAD_MS));
}

export function Board({
  size,
  rows = size,
  clues,
  rects,
  preview,
  small = false,
  pointer,
  wrong,
  ghosts,
  bad,
  turn = false,
  finish = null,
  leaving = null,
}: {
  size: number;
  rows?: number;
  clues: readonly ShikakuClue[];
  rects: readonly ShikakuRect[];
  preview?: ShikakuRect | null;
  small?: boolean;
  pointer?: ReturnType<typeof useGridPointer>;
  /** Reveal: indices into `rects` that are not in the solution (marked with a red cross). */
  wrong?: ReadonlySet<number> | undefined;
  /** Reveal: the solution's rectangles the player didn't draw (dashed outlines). */
  ghosts?: readonly ShikakuRect[] | undefined;
  /** Live play: a refused rectangle, outlined red for a moment. */
  bad?: ShikakuRect | null | undefined;
  /** Drawn a quarter turn clockwise (display only; shikakuTurns). */
  turn?: boolean;
  /** The round's finish on the board: the tiles turn over onto their polished faces (win), a light skims them (loss). */
  finish?: "win" | "loss" | null;
  /** A card just taken off, drawn lifting away for a moment (display only). */
  leaving?: { rect: ShikakuRect; trim: number } | null;
}) {
  const shownCols = turn ? rows : size;
  const shownRows = turn ? size : rows;
  const clueAt = new Map(clues.map((clue) => [clue.cell, clue.n]));
  const fills = shikakuFills(rects, PASTEL_COUNT);
  const shown = rects.map((r) => shikakuShownRect(r, rows, turn));
  const cardOf = new Map<number, number>();
  rects.forEach((r, i) => {
    for (const clue of clues) if (rectHas(r, clue.cell, size)) cardOf.set(clue.cell, i);
  });
  const flips = finish === "win" ? shikakuFlipTimes(shown) : [];
  const place = (r: ShikakuRect) => {
    const s = shikakuShownRect(r, rows, turn);
    return { gridRow: `${s.r0 + 1} / ${s.r1 + 2}`, gridColumn: `${s.c0 + 1} / ${s.c1 + 2}` };
  };
  return (
    <div
      ref={pointer?.ref}
      {...(pointer ? pointer.handlers : {})}
      className="shikaku-board shk-board grid w-full shrink-0 select-none overflow-hidden"
      data-logic2="shikaku"
      data-small={small ? "" : undefined}
      data-turned={turn ? "" : undefined}
      data-shk-finish={finish ?? undefined}
      data-last-box={finish === "loss" && cardOf.size === clues.length - 1 ? "" : undefined}
      style={{
        ...(pointer?.handlers.style ?? {}),
        gridTemplateColumns: `repeat(${shownCols}, minmax(0, 1fr))`,
        gridTemplateRows: `repeat(${shownRows}, minmax(0, 1fr))`,
        aspectRatio: `${shownCols} / ${shownRows}`,
        gap: 0,
        containerType: "inline-size",
        "--shk-cols": shownCols,
      } as CSSProperties}
    >
      {Array.from({ length: size * rows }, (_, at) => (
        <div
          key={at}
          className="shikaku-sq rounded-sm min-h-0 min-w-0"
          style={{ gridRow: Math.floor(at / shownCols) + 1, gridColumn: (at % shownCols) + 1 }}
        />
      ))}
      {rects.map((r, i) => (
        <div
          key={`r${r.r0}-${r.c0}-${r.r1}-${r.c1}`}
          className="shk-card pointer-events-none"
          data-fill={fills[i]}
          data-trim={fills[i]}
          data-wrong={wrong?.has(i) ? "" : undefined}
          data-rect={`${r.r0},${r.c0},${r.r1},${r.c1}`}
          style={{ ...place(r), zIndex: 1 } as CSSProperties}
        >
          {wrong?.has(i) ? <span aria-hidden="true" className="shk-cross" /> : null}
        </div>
      ))}
      {leaving ? (
        <div data-leaving-rect="" data-trim={leaving.trim} className="shk-card shk-card-leaving pointer-events-none" style={{ ...place(leaving.rect), zIndex: 1 }} />
      ) : null}
      {bad ? <div data-bad-rect="" className="shk-bad pointer-events-none" style={{ ...place(bad), zIndex: 2 }} /> : null}
      {ghosts?.map((r) => (
        <div
          key={`g${r.r0}-${r.c0}-${r.r1}-${r.c1}`}
          className="shk-ghost pointer-events-none"
          data-missed-rect=""
          style={{ ...place(r), zIndex: 2 }}
        />
      ))}
      {preview && (
        <div
          className="shk-preview pointer-events-none"
          data-fits={previewFits(preview, clues, size) ? "" : undefined}
          style={{ ...place(preview), zIndex: 2 }}
        />
      )}
      {[...clueAt].map(([cell, n]) => {
        const at = shikakuShownCell(cell, size, rows, turn);
        const card = cardOf.get(cell);
        return (
          <span
            key={`n${cell}`}
            className="shikaku-clue logic2-num pointer-events-none flex h-full w-full min-h-0 min-w-0 items-center justify-center overflow-hidden text-center leading-none"
            data-trim={card === undefined ? undefined : fills[card]}
            style={{ gridRow: Math.floor(at / shownCols) + 1, gridColumn: (at % shownCols) + 1, zIndex: 3,
              fontSize: small ? `clamp(${n >= 10 ? 12 : 13}px, calc((100cqw - ${shownCols - 1}px) / ${shownCols} * ${n >= 10 ? 0.62 : 0.88}), 22px)` : undefined,
            } as CSSProperties}
          >
            <span className={`whitespace-nowrap ${small ? "leading-none" : "text-xl leading-none"} ${small && n >= 10 ? "tracking-[-0.08em]" : ""}`}>{n}</span>
          </span>
        );
      })}
      {finish
        ? shown.map((s, i) => {
            const clue = clues.find((c) => rectHas(rects[i]!, c.cell, size));
            const at = clue ? shikakuShownCell(clue.cell, size, rows, turn) : 0;
            return (
              <FinishTile
                key={`f${i}`}
                finish={finish}
                fill={fills[i]!}
                rect={s}
                at={flips[i] ?? 0}
                n={clue?.n}
                nRow={Math.floor(at / shownCols) - s.r0}
                nCol={(at % shownCols) - s.c0}
                style={place(rects[i]!)}
              />
            );
          })
        : null}
    </div>
  );
}

/**
 * One tile in the finish, drawn over its card. A win: a slab that turns over where it lies (a tall one about its upright
 * middle, a wide one about its level middle) from the pastel face to a polished one in a gold rim, its thick gold side
 * always towards the light on its right (or foot). A loss: a light that skims down the tile with a star at its tip. Look in src/polish-logic/shikaku-dec24.css.
 */
function FinishTile({ finish, fill, rect, at, n, nRow, nCol, style }: { finish: "win" | "loss"; fill: number; rect: ShikakuRect; at: number; n: number | undefined; nRow: number; nCol: number; style: CSSProperties }) {
  const h = rect.r1 - rect.r0 + 1;
  const w = rect.c1 - rect.c0 + 1;
  if (finish === "loss")
    return (
      <div aria-hidden="true" className="shk-skim pointer-events-none" style={{ ...style, zIndex: 5 }}>
        <span className="shk-skim-clip">
          <i className="shk-skim-light" />
        </span>
        <span className="shk-skim-run">
          <i className="shk-star" />
        </span>
      </div>
    );
  const number =
    n === undefined ? null : (
      <b className="shk-tile-n" style={{ left: `${(nCol / w) * 100}%`, top: `${(nRow / h) * 100}%`, width: `${100 / w}%`, height: `${100 / h}%` }}>
        {n}
      </b>
    );
  return (
    <div
      aria-hidden="true"
      className="shk-tile pointer-events-none"
      data-trim={fill}
      data-axis={h >= w ? "y" : "x"}
      style={{ ...style, zIndex: 5, "--shk-at": `${at}ms`, "--shk-lean": `${(Math.atan(0.15 / Math.min(h, w)) * 57.3).toFixed(2)}deg` } as CSSProperties}
    >
      <i className="shk-tile-bed" />
      <span className="shk-tile-face" data-side="old">
        <i className="shk-tile-fill" />
        {number}
      </span>
      <span className="shk-tile-face" data-side="new">
        <i className="shk-tile-fill" />
        {number}
        <i className="shk-tile-glass" />
      </span>
      <span className="shk-tile-side">
        <i />
      </span>
      <i className="shk-star" />
    </div>
  );
}

/**
 * The intro's worked board (the Logic overhaul, 15 Nov 2026): a real 6 × 6 puzzle with one solution, most of it cut
 * into rectangles and two left to draw (never a dealt board: the live game is 10 × 11).
 */
export const SHIKAKU_EXAMPLE = {
  size: 6,
  clues: [{ cell: 4, n: 3 }, { cell: 7, n: 4 }, { cell: 8, n: 5 }, { cell: 9, n: 5 }, { cell: 18, n: 2 }, { cell: 19, n: 2 }, { cell: 29, n: 6 }, { cell: 30, n: 4 }, { cell: 33, n: 2 }, { cell: 34, n: 3 }] as ShikakuClue[],
  rects: [{ r0: 0, c0: 0, r1: 1, c1: 1 }, { r0: 0, c0: 2, r1: 4, c1: 2 }, { r0: 0, c0: 3, r1: 4, c1: 3 }, { r0: 0, c0: 4, r1: 2, c1: 4 }, { r0: 0, c0: 5, r1: 5, c1: 5 }, { r0: 2, c0: 0, r1: 3, c1: 0 }, { r0: 2, c0: 1, r1: 3, c1: 1 }, { r0: 3, c0: 4, r1: 5, c1: 4 }, { r0: 4, c0: 0, r1: 5, c1: 1 }, { r0: 5, c0: 2, r1: 5, c1: 3 }] as ShikakuRect[],
};

function IntroExample() {
  // Eight of the ten rectangles drawn; two still to go.
  const drawn = SHIKAKU_EXAMPLE.rects.filter((_, i) => i !== 7 && i !== 9);
  return (
    <div style={{ width: 150 }}>
      <Board size={SHIKAKU_EXAMPLE.size} clues={SHIKAKU_EXAMPLE.clues} rects={drawn} small />
    </div>
  );
}

/** Development only (the review frames' win): the deal's one partition, found from its numbers (never sent to a server). */
function solveForShots(clues: readonly ShikakuClue[], size: number, height: number): ShikakuRect[] | null {
  const used = new Array<boolean>(size * height).fill(false);
  const out: ShikakuRect[] = [];
  const walk = (): boolean => {
    const first = used.indexOf(false);
    if (first < 0) return true;
    const r0 = Math.floor(first / size);
    const c0 = first % size;
    let maxC = size - 1;
    for (let r1 = r0; r1 < height; r1++) {
      for (let c1 = c0; c1 <= maxC; c1++) {
        if (used[r1 * size + c1]) {
          maxC = c1 - 1;
          break;
        }
        const rect = { r0, c0, r1, c1 };
        if (!rectValid(rect, clues, size)) continue;
        const cells = rectCells(rect, size);
        for (const cell of cells) used[cell] = true;
        out.push(rect);
        if (walk()) return true;
        out.pop();
        for (const cell of cells) used[cell] = false;
      }
      if (maxC < c0) break;
    }
    return false;
  };
  return walk() ? out : null;
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer, stateKey }: PuzzleStageProps) {
  const data: ShikakuPuzzleData | null = puzzle.type === "shikaku" ? puzzle : null;
  const size = data?.size ?? SHIKAKU_SIZE;
  // 10 rows before the depth revision, 11 on it; a level's own rows (Easy 7 … Expert 15).
  const height = data ? shikakuHeightOf(data) : size;
  // The Logic redesign (14 Dec 2026, display only): a landscape board is drawn the long way up.
  const turn = shikakuTurns(size, height);
  const clues = data?.clues ?? [];
  const [rects, setRects] = useStageState<ShikakuRect[]>(stateKey ?? "shikaku", "shikakuRects", () => []);
  const [preview, setPreview] = useState<ShikakuRect | null>(null);
  const [bad, setBad] = useState<{ rect: ShikakuRect; key: number } | null>(null);
  const [leaving, setLeaving] = useState<{ rect: ShikakuRect; trim: number } | null>(null);
  const liftCard = (index: number) => {
    setLeaving({ rect: rects[index]!, trim: shikakuFills(rects, PASTEL_COUNT)[index]! });
  };
  /** The cards before each change (a card laid, one taken off, a reset), newest last; device memory only. */
  const [history, setHistory] = useState<ShikakuRect[][]>([]);
  const boardRef = useRef<HTMLDivElement | null>(null);
  const placedFx = useRef<ShikakuRect | null>(null);
  // Effects (the kit): a laid card drops in; a refused outline shakes (a short fade under reduced motion); a card
  // taken off lifts away.
  useEffect(() => {
    const r = placedFx.current;
    placedFx.current = null;
    if (!r) return;
    gameFx("drop", boardRef.current?.querySelector(`[data-rect="${r.r0},${r.c0},${r.r1},${r.c1}"]`), { silent: true });
  }, [rects]);
  useEffect(() => {
    if (!bad) return;
    gameFx("wrong", boardRef.current?.querySelector("[data-bad-rect]"), { silent: true, noHaptic: true });
    const timer = window.setTimeout(() => setBad(null), 420);
    return () => window.clearTimeout(timer);
  }, [bad]);
  useEffect(() => {
    if (!leaving) return;
    gameFx("pickUp", boardRef.current?.querySelector("[data-leaving-rect]"), { silent: true });
    const timer = window.setTimeout(() => setLeaving(null), 180);
    return () => window.clearTimeout(timer);
  }, [leaving]);
  const start = useRef<number | null>(null);
  const last = useRef<number | null>(null);
  const submitted = useRef(false);
  const encoded = encodeShikaku(rects);
  const solved = Boolean(data && shikakuSolved(rects, clues, size, height));
  const solving = useSolveFx("shikaku", solved);
  const cells = size * height;
  const coveredNow = shikakuCovered(rects, clues, size);
  useLogicCounter(`Covered ${coveredNow}/${cells}`);
  const end = useLookEnd("shikaku");

  useEffect(() => {
    onDraftAnswer?.(encoded);
  }, [encoded, onDraftAnswer]);

  useEffect(() => {
    if (!data || locked || submitted.current || !shikakuSolved(rects, clues, size, height)) return;
    submitted.current = true;
    playCorrect();
    onSubmit(encoded);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [encoded, locked]);

  // The review frames' win (development only): the deal's own partition, worked out from its numbers.
  useEffect(() => {
    if (!import.meta.env?.DEV || !data) return;
    const w = window as unknown as { __duelzSolveForShots?: () => void };
    const solve = () => {
      const answer = solveForShots(clues, size, height);
      if (answer) setRects(answer);
    };
    w.__duelzSolveForShots = solve;
    return () => {
      if (w.__duelzSolveForShots === solve) delete w.__duelzSolveForShots;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, size, height]);

  const active = !locked && data !== null;
  const pointer = useGridPointer({
    cols: turn ? height : size,
    rows: turn ? size : height,
    onCell: active
      ? (shown) => {
          if (submitted.current) return;
          // Where the finger is on the drawn grid, as the deal's own cell (the turn undone).
          const cell = shikakuCellFromShown(shown, size, height, turn);
          if (start.current === null) {
            start.current = cell;
            soundCue("shikaku.dragStart");
          } else if (cell !== last.current) soundCue("shikaku.snap");
          last.current = cell;
          setPreview(rectFrom(start.current, cell, size));
        }
      : undefined,
    onRelease: () => {
      const a = start.current;
      const b = last.current;
      start.current = null;
      last.current = null;
      setPreview(null);
      if (a === null || b === null || submitted.current) return;
      const existing = rects.findIndex((r) => rectHas(r, a, size));
      if (a === b && existing >= 0) {
        soundCue("shikaku.remove");
        liftCard(existing);
        setHistory((h) => [...h, rects]);
        setRects((current) => current.filter((_, i) => i !== existing));
        return;
      }
      const rect = rectFrom(a, b, size);
      if (rects.some((r) => rectsOverlap(r, rect)) || !rectValid(rect, clues, size)) {
        soundCue("shikaku.invalid");
        setBad((b) => ({ rect, key: (b?.key ?? 0) + 1 }));
        return;
      }
      soundCue("shikaku.place");
      placedFx.current = rect;
      setHistory((h) => [...h, rects]);
      setRects((current) => [...current, rect]);
    },
    // The phone took the touch: no card is laid or taken off.
    onCancel: () => {
      start.current = null;
      last.current = null;
      setPreview(null);
    },
  });

  // Undo and Reset (the gallery's dock): each changes the cards exactly as taps do (a card laid again or taken off),
  // so the drafts and the answer are what the same taps would send.
  const canUndo = active && !submitted.current && history.length > 0;
  const canReset = active && !submitted.current && rects.length > 0;
  const undo = () => {
    if (!canUndo) return;
    soundCue("shikaku.undoCard");
    const back = history[history.length - 1]!;
    const gone = rects.find((r) => !back.some((b) => b.r0 === r.r0 && b.c0 === r.c0 && b.r1 === r.r1 && b.c1 === r.c1));
    if (gone) liftCard(rects.indexOf(gone));
    // A card taken off and now laid again drops in as a laid card does.
    const back1 = back.find((b) => !rects.some((r) => b.r0 === r.r0 && b.c0 === r.c0 && b.r1 === r.r1 && b.c1 === r.c1));
    if (back1) placedFx.current = back1;
    setHistory((h) => h.slice(0, -1));
    setRects(back);
  };
  const reset = () => {
    if (!canReset) return;
    soundCue("shikaku.resetTable");
    gameFx("tap", boardRef.current, { silent: true });
    setHistory((h) => [...h, rects]);
    setRects([]);
  };

  if (!data) return null;
  const shownRows = turn ? size : height;
  const shownCols = turn ? height : size;

  return (
    <LookStage
      game="shikaku"
      solved={solving}
      end={end}
      count={
        <>
          <span>Covered</span> <span>{`${coveredNow} / ${cells}`}</span>
        </>
      }
      easy={turn ? { cols: shownCols, rows: shownRows, maxCell: 54, around: [2, 1] } : undefined}
      actions={
        <LookActions dock="shikaku" data-game-controls="actions">
          <LookButton tone="steel" disabled={!canUndo} onPress={undo}>
            Undo
          </LookButton>
          <LookButton tone="steel" disabled={!canReset} onPress={reset}>
            Reset
          </LookButton>
        </LookActions>
      }
    >
      <div
        ref={boardRef}
        className="shk-fit"
        data-shk-easy={turn ? "" : undefined}
        style={{ "--board-aspect": shownRows / shownCols } as CSSProperties}
      >
        <Board
          size={size}
          rows={height}
          clues={clues}
          rects={rects}
          preview={preview}
          pointer={pointer}
          bad={bad?.rect ?? null}
          turn={turn}
          finish={end?.result ?? null}
          leaving={leaving}
        />
      </div>
    </LookStage>
  );
}

/** Stage 12's puzzle finish: what an answer achieved, in plain words (display only; src/lib/finish/achieved.ts). */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "shikaku") return null;
  // The reveal's "Squares covered" by accepted rectangles.
  const height = shikakuHeightOf(puzzle);
  const mine = acceptedRects(decodeShikaku(answer, puzzle.size, height), puzzle.clues, puzzle.size);
  const covered = mine.reduce((sum, r) => sum + (r.r1 - r.r0 + 1) * (r.c1 - r.c0 + 1), 0);
  const cells = puzzle.size * height;
  return count(covered, cells, cells >= 100 ? "squares boxed" : "squares covered", { one: "square covered" });
}

function Reveal({ puzzle, myAnswer, myCorrect, myExtra }: PuzzleRevealProps) {
  if (puzzle.type !== "shikaku") return null;
  const height = shikakuHeightOf(puzzle);
  const mine = acceptedRects(decodeShikaku(myAnswer ?? "", puzzle.size, height), puzzle.clues, puzzle.size);
  const solution = puzzle.solution ?? [];
  const hasSolution = solution.length > 0;
  const keyOf = (r: ShikakuRect) => `${r.r0},${r.c0},${r.r1},${r.c1}`;
  const solKeys = new Set(solution.map(keyOf));
  const myKeys = new Set(mine.map(keyOf));
  const wrong = new Set(hasSolution ? mine.flatMap((r, i) => (solKeys.has(keyOf(r)) ? [] : [i])) : []);
  const ghosts = hasSolution ? solution.filter((r) => !myKeys.has(keyOf(r))) : [];
  const covered = mine.reduce((sum, r) => sum + (r.r1 - r.r0 + 1) * (r.c1 - r.c0 + 1), 0);
  const cells = puzzle.size * height;
  const board = (rects: readonly ShikakuRect[], compare: boolean) => (
    <div className="logic-glass-frame logic2-reveal-glass">
      {/* The way up it was played: Easy's board is turned on its long side in play, so it is here too. */}
      <Board size={puzzle.size} rows={height} clues={puzzle.clues} rects={rects} turn={shikakuTurns(puzzle.size, height)} wrong={compare ? wrong : undefined} ghosts={compare ? ghosts : undefined} />
    </div>
  );
  const mistakes = extraCount(myExtra, "mistakes");
  return (
    <LogicReveal
      game="shikaku"
      solved={myCorrect}
      hasSolution={hasSolution}
      yours={board(mine, true)}
      solution={board(solution, false)}
      tally={tallySets(mine.map(keyOf), solution.map(keyOf), "rectangles")}
      facts={[
        ...(myCorrect ? [] : [{ label: "Squares covered", value: `${covered} of ${cells}` }]),
        ...(mistakes !== null ? [{ label: "Mistakes", value: String(mistakes) }] : []),
      ]}
    />
  );
}

export const shikakuPuzzle: PuzzleDefinition = {
  key: "shikaku",
  name: gameDisplayName("shikaku"),
  category: "logic",
  timeLimitMs: SHIKAKU_TIME_MS,
  revealMs: 8_000,
  generate: () => ({ type: "shikaku", size: SHIKAKU_SIZE, clues: [] }) satisfies ShikakuPuzzleData,
  check: (answer, puzzle) =>
    puzzle.type === "shikaku" && shikakuSolved(decodeShikaku(answer, puzzle.size, shikakuHeightOf(puzzle)), puzzle.clues, puzzle.size, shikakuHeightOf(puzzle)),
  revealHeading: "The solution",
  IntroExample,
  Stage: memo(Stage, sameLockedBoard),
  Reveal,
  achieved,
  roundEnd: puzzleRoundEnd({ finishMs: { win: SHIKAKU_WIN_MS, loss: SHIKAKU_LOSS_MS }, Box: ShikakuBox }),
};
