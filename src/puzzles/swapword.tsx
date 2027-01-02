import { sameLockedBoard } from "./sameLockedBoard";
import { memo, useEffect, useRef, useState } from "react";
import { solutionProgress } from "@/lib/duel/progressFigures";
import { ArrowLeftRight } from "lucide-react";

import { gameDisplayName } from "@/lib/duel/gameNames";
import { useStageState } from "@/lib/duel/stageState";
import {
  SWAPWORD_REV_PAR,
  SW_COLS,
  SW_ROWS,
  SW_TILES,
  SW_TILE_CELLS,
  SW_NORMAL_LATTICE,
  decodeSwapwordFor,
  encodeSwapword,
  swGeometry,
  swLatticeOf,
  type SwLattice,
  replaySwapword,
  swapwordMarks,
  type SwMark,
  type SwSwap,
} from "@/lib/duel/swapword";
import { SWAPWORD_TIME_MS, type SwapwordPuzzleData } from "@/lib/duel/types";
import { completeFx, fx } from "@/lib/fx";
import { NO_SCROLL_STYLE, useNoTouchScroll } from "@/components/puzzles/noScroll";
import { TAP_SLIP_PX } from "@/components/puzzles/touch";
import { useMoveSync } from "@/components/puzzles/useMoveSync";
import { goldPulse, playFinish, useWordFinish, wordCue, type FinishStep } from "@/components/puzzles/wordFinish";
import { effectCue, flyFrom, wordFx } from "@/components/puzzles/wordFx";
import { rightMoveFlash } from "@/lib/fx/gameToolkit";
import { prefersReducedMotion } from "@/lib/motion";
import { useFrameFigure } from "@/components/frame/PuzzleFrame";
import { frameFinishes, useWordBoardFinish } from "@/components/puzzles/wordBoardFinish";
import "@/polish-word/word-look.css";
import "@/polish-word/swapword.css";
import { useRevealHosted } from "@/components/duel/revealContext";
import { Segmented } from "@/design/components/Segmented";
import { BoardPair, RevealKey, RevealNumbers, stageWidth } from "@/components/puzzles/WordReveal";
import { overhaulReveal } from "@/lib/duel/wordOverhaul";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import type { PuzzleData } from "@/lib/duel/types";
import { easyDeal, WordScene } from "@/components/puzzles/wordScene/WordScene";
import { useSceneEnd, wordOutcome } from "@/components/puzzles/wordScene/sceneEnd";
import { swapwordLine } from "@/components/puzzles/wordScene/lines";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import { usesWordPlay } from "@/lib/duel/wordPlay/stamps";
import { setSwapPair, SwapBoard, SwapCounts, SwapSlabBox, SWAPWORD_FINISH_MS, swapwordPlace } from "./swapwordLook";
import { runSwapword, solvedWords } from "@/lib/duel/wordPlay/swapword";
import { Button } from "@/components/ui/button";
import { count, type Achieved } from "@/lib/finish/achieved";

/**
 * Swapword's own palette: gold = in place, teal = needed elsewhere in a word
 * through the tile, slate = neither. Pending = waiting for the server's marks.
 */
const SW_GOLD = "var(--primary)";
const SW_TEAL = "#2ED3B7";
type TileLook = SwMark | "pending" | "missed";

function tileStyle(look: TileLook): React.CSSProperties {
  switch (look) {
    case 2:
      return { background: SW_GOLD, color: "var(--primary-foreground)", borderColor: "color-mix(in oklab, var(--primary) 70%, black)" };
    case 1:
      return { background: SW_TEAL, color: "#06231E", borderColor: "color-mix(in oklab, #2ED3B7 65%, black)" };
    case "missed":
      return { background: "var(--card)", color: "var(--muted-foreground)", borderColor: "var(--destructive)" };
    case "pending":
      return { background: "var(--secondary)", color: "var(--foreground)", borderColor: "var(--border)", opacity: 0.8 };
    default:
      return { background: "var(--puzzle-given)", color: "var(--foreground)", borderColor: "var(--puzzle-edge)" };
  }
}

/** The Word overhaul: each look's rendered glaze (gold, teal and grey are the game's clue colours and stay). */
const WA_LOOK: Record<string, string> = { "2": "gold", "1": "teal", "0": "grey", pending: "dim", missed: "red" };

/** The figure-eight board: 6 × 6 cells, 21 of them tiles. */
export function Board({
  letters,
  looks,
  selected,
  lifted,
  boardRef,
  onPointerDown,
  side,
  lattice = SW_NORMAL_LATTICE,
  lit,
}: {
  letters: string;
  looks: readonly TileLook[];
  selected?: number | null;
  lifted?: number | null;
  boardRef?: React.RefObject<HTMLDivElement | null>;
  onPointerDown?: (event: React.PointerEvent) => void;
  /** Board side: px or a CSS length. */
  side: number | string;
  /** swapwordRev 8 (D1): the stored lattice (today's figure eight when absent). */
  lattice?: SwLattice;
  /** swapwordRev 9: the tiles of the words a swap would change. */
  lit?: ReadonlySet<number>;
}) {
  const size = typeof side === "number" ? `${side}px` : side;
  return (
    <div
      ref={boardRef}
      onPointerDown={onPointerDown}
      className="grid shrink-0"
      style={{
        width: size,
        height: onPointerDown ? "min(100cqh - 4px, 138cqw)" : size,
        gridTemplateColumns: `repeat(${lattice.cols}, minmax(0, 1fr))`,
        gridTemplateRows: `repeat(${lattice.rows}, minmax(0, 1fr))`,
        gap: `calc(${size} / 60)`,
        ...(onPointerDown ? { rowGap: "max(8px, 1.9cqh)" } : {}),
        containerType: "size",
        ...(onPointerDown ? NO_SCROLL_STYLE : {}),
      }}
      aria-label={`${gameDisplayName("swapword")} board`}
    >
      {Array.from({ length: lattice.cols * lattice.rows }, (_, cell) => {
        const tile = lattice.cells.indexOf(cell);
        if (tile < 0) return <div key={cell} aria-hidden="true" />;
        const look = looks[tile] ?? 0;
        return (
          <div
            key={cell}
            data-sw-tile={tile}
            data-sw-lit={lit?.has(tile) ? "" : undefined}
            data-wa="tile"
            data-wa-tone={WA_LOOK[String(look)]}
            className={`flex items-center justify-center rounded-[22%] border-b-4 font-display font-bold transition-transform ${
              selected === tile ? "-translate-y-0.5 ring-2 ring-foreground" : ""
            } ${lifted === tile ? "opacity-30" : ""} ${lit?.has(tile) ? "outline outline-4 outline-primary" : ""}`}
            style={{
              ...tileStyle(look),
              fontSize: `calc(100cqw / ${lattice.cols} * ${onPointerDown ? 0.55 : 0.5})`,
            }}
          >
            {letters[tile]}
          </div>
        );
      })}
    </div>
  );
}

/**
 * The figure-eight as one loop of cells (row × 6 + col), crossing at cell 21;
 * the two spurs (17, 32) join the wave beside their neighbours.
 */
const FIGURE_EIGHT: readonly (readonly number[])[] = [
  [18], [19], [20], [21], [22], [23, 17], [29], [35], [34], [33, 32], [27], [15], [9], [3], [2], [1], [0], [6], [12],
];

/**
 * Fixed example: one word row, one swap (the Word overhaul, 15 Nov 2026: the intro shows a swap turning two tiles gold).
 * N and L slide past each other in the top row (a looping demo, still under reduced motion), and the row below shows
 * the result: both tiles gold, LEMON done.
 */
function IntroExample() {
  const row = (letters: string, looks: TileLook[], swap?: readonly number[]) => (
    <div className="flex shrink-0 gap-1">
      {[...letters].map((ch, i) => (
        <span
          key={i}
          data-wa="tile"
          data-wa-tone={WA_LOOK[String(looks[i] ?? 0)]}
          data-sw-demo-swap={swap?.includes(i) ? (i === swap[0] ? "a" : "b") : undefined}
          className="flex h-8 w-8 items-center justify-center rounded-[22%] font-display text-base font-bold"
          style={tileStyle(looks[i] ?? 0)}
        >
          {ch}
        </span>
      ))}
    </div>
  );
  return (
    <div className="flex flex-col items-center gap-2 px-3 py-3" data-sw-intro-swap="">
      {row("NEMOL", [1, 2, 2, 2, 1], [0, 4])}
      <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
        <ArrowLeftRight className="h-4 w-4 shrink-0" /> Swap N and L: both turn gold
      </p>
      {row("LEMON", [2, 2, 2, 2, 2])}
      <p className="max-w-[260px] text-center text-xs text-muted-foreground">
        Gold is in place; mint belongs elsewhere in its word; cream fits neither.
      </p>
    </div>
  );
}

/**
 * Swapword's exchange (the redesign, 14 Dec 2026): `el` has just been laid out at its new place and travels there from
 * `from`, over the other tile (`side` 1: lifted and larger) or under it (-1: lower and smaller). Display only; false
 * (nothing played) under reduced motion, so the caller plays the kit's slide.
 */
function exchange(el: Element | null | undefined, from: DOMRect | null | undefined, side: 1 | -1): boolean {
  if (!el || !from || prefersReducedMotion() || typeof (el as HTMLElement).animate !== "function") return false;
  const to = el.getBoundingClientRect();
  const dx = from.left - to.left;
  const dy = from.top - to.top;
  const nx = (-dy / (Math.hypot(dx, dy) || 1)) * 10 * side;
  const ny = (dx / (Math.hypot(dx, dy) || 1)) * 10 * side;
  (el as HTMLElement).animate(
    [
      { transform: `translate(${dx}px, ${dy}px)`, zIndex: side > 0 ? 3 : 1 },
      { transform: `translate(${dx / 2 + nx}px, ${dy / 2 + ny - (side > 0 ? 10 : 0)}px) scale(${side > 0 ? 1.16 : 0.88})`, zIndex: side > 0 ? 3 : 1 },
      { transform: "translate(0, 0)", zIndex: side > 0 ? 3 : 1 },
    ],
    { duration: 260, easing: "cubic-bezier(.3,.7,.3,1)" },
  );
  return true;
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer, checkMoves, stateKey }: PuzzleStageProps) {
  const data: SwapwordPuzzleData | null = puzzle.type === "swapword" ? puzzle : null;
  const lattice = swLatticeOf(data);
  // swapwordRev 9 (the Word gameplay build, wordPlay/swapword.ts): every tile moves, equal letters are refused free.
  const play = !!data && usesWordPlay(data, "swapword");
  const key = stateKey ?? "swapword";
  const [swaps, setSwaps] = useStageState<SwSwap[]>(key, "swSwaps", () => []);
  const [marks, setMarks] = useStageState<(SwMark | null)[] | null>(key, "swMarks", () => null);
  const [result, setResult] = useStageState<{ solved: boolean; over: boolean }>(key, "swResult", () => ({ solved: false, over: false }));
  const [selected, setSelected] = useState<number | null>(null);
  const [drag, setDrag] = useState<{ tile: number; x: number; y: number } | null>(null);
  /** swapwordRev 9: the tile the finger is over, before it is let go. */
  const [aim, setAim] = useState<number | null>(null);
  const submitted = useRef(false);
  const root = useRef<HTMLDivElement | null>(null);
  const boardRef = useRef<HTMLDivElement | null>(null);
  /** The finger on the board; `away` once it has left its own tile (until then it is a tap). */
  const press = useRef<{ id: number; tile: number; x: number; y: number; moved: boolean; away: boolean } | null>(null);
  const lastCounts = useRef<number[] | null>(null);
  const latestMarks = useRef<(SwMark | null)[] | null>(null);
  useNoTouchScroll(root);

  latestMarks.current = marks;
  const encoded = encodeSwapword(swaps);
  useEffect(() => {
    onDraftAnswer?.(encoded);
  }, [encoded, onDraftAnswer]);

  const latestSwaps = useRef(swaps);
  latestSwaps.current = swaps;
  const sync = useMoveSync(checkMoves, "swapword", (view, sentMoves) => {
    if (locked || submitted.current || sentMoves !== encodeSwapword(latestSwaps.current)) return;
    setMarks((prev) => {
      const newlyPlaced = view.marks.filter((m, t) => m === 2 && prev?.[t] !== 2).length;
      if (newlyPlaced > 0 && !view.solved) {
        fx.onPlace();
        // Stage 2: a tile turning gold is a bright plink; two in one swap a combo.
        if (prev) {
          effectCue("swapword.gold");
          if (newlyPlaced >= 2) wordFx("combo", boardRef.current?.querySelector(`[data-sw-tile="${view.marks.findIndex((m, t) => m === 2 && prev[t] !== 2)}"]`), "swapword.combo", { count: newlyPlaced });
        }
        // Batch W: the toolkit's right-move glow on each tile that just turned gold (display only; prev
        // is null only for the starting board's first marks, which are not a move).
        if (prev) {
          const fresh = view.marks.flatMap((m, t) => (m === 2 && prev[t] !== 2 ? [t] : []));
          window.requestAnimationFrame(() => fresh.forEach((t) => rightMoveFlash(boardRef.current?.querySelector(`[data-sw-tile="${t}"]`))));
        }
      }
      return view.marks;
    });
    if (view.solved || view.over) setResult({ solved: view.solved, over: view.over });
  });

  // First marks for the starting board (and again after a remount).
  useEffect(() => {
    if (!marks || marks.some((m) => m === null)) sync(encoded);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const counterRef = useRef<HTMLDivElement | null>(null);
  const maxSwaps = data?.maxSwaps ?? 0;
  const left = Math.max(0, maxSwaps - swaps.length);
  const parOn = (data?.swapwordRev ?? 0) >= SWAPWORD_REV_PAR;
  const withinPar = !!data && swaps.length <= data.minSwaps;

  useEffect(() => {
    if (submitted.current || locked) return;
    if (result.solved || result.over) {
      submitted.current = true;
      if (result.solved) completeFx("swapword.finish");
      onSubmit(encoded);
      return;
    }
    // Out of swaps: wait briefly for the last marks, then lock in.
    if (data && left === 0) {
      const timer = window.setTimeout(() => {
        if (submitted.current) return;
        submitted.current = true;
        onSubmit(encodeSwapword(latestSwaps.current));
      }, 2000);
      return () => window.clearTimeout(timer);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result, locked, left]);

  // Stage 2: three swaps left pulses the counter; out of swaps, a closing clunk as the board greys.
  useEffect(() => {
    if (!data || locked || result.solved || swaps.length === 0) return;
    if (left === 3) wordFx("nearMiss", counterRef.current, "swapword.low", { noHaptic: true });
    if (left === 0) wordFx("drop", null, "swapword.out");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left]);

  // Solved: a gold wave runs once round the figure-eight (display only).
  useWordFinish(result.solved, () => {
    // The redesign (14 Dec 2026): on the puzzle frame the board's own finish lights the six words (useWordBoardFinish).
    if (frameFinishes()) return;
    wordCue("swapword.finish");
    effectCue("swapword.scale");
    const steps: FinishStep[] = (lattice === SW_NORMAL_LATTICE ? FIGURE_EIGHT : lattice.cells.map((cell) => [cell])).flatMap((cells, i) =>
      cells.map((cell) => ({
        el: boardRef.current?.querySelector(`[data-sw-tile="${lattice.cells.indexOf(cell)}"]`),
        keyframes: goldPulse(1.12),
        delay: i * 48,
        duration: 300,
      })),
    );
    return playFinish(steps);
  });

  // The redesign (Joe's Word gallery, 14 Dec 2026): swaps used of the limit as the frame's one big figure, the warm
  // orange with 6 left and red with 3; par beside it. Display only.
  useFrameFigure(
    // swapwordRev 9 draws its own count, straight on the ground (the December 2026 look).
    data && play
      ? null
      : data
      ? {
          // The figure row (Joe's Word gallery, round 3): swaps used of the limit at the left, par big on the right.
          layout: "row" as const,
          value: swaps.length,
          of: maxSwaps,
          unit: "swaps",
          ...(parOn ? { side: [{ kind: "big" as const, label: "par", value: data.minSwaps }] } : {}),
          ...(left <= 3 ? { tone: "warn" as const } : left <= 6 ? { tone: "caution" as const } : {}),
        }
      : null,
  );
  // The finish on the board: a win lights the six words gold one by one; at the buzzer the words not yet gold are
  // marked in the loss colour, word by word.
  const slotTiles = (): number[][] =>
    lattice.slots.map((sl) =>
      Array.from({ length: sl.len }, (_, i) => lattice.cells.indexOf(sl.across ? sl.row * lattice.cols + sl.col + i : (sl.row + i) * lattice.cols + sl.col)),
    );
  const tileEls = (tiles: number[]) => tiles.map((t) => boardRef.current?.querySelector(`[data-sw-tile="${t}"]`));
  // The December 2026 look ends with its own signed finish (its roundEnd), which plays in place of these.
  useWordBoardFinish(play ? {} : {
    win: () => slotTiles().map(tileEls),
    loss: () => slotTiles().filter((tiles) => tiles.some((t) => latestMarks.current?.[t] !== 2)).map(tileEls),
  });

  const scene = useSceneEnd("swapword");
  const lastSwap = swaps[swaps.length - 1];
  const slabBoard = data && play ? replaySwapword(data.start, swaps, data.maxSwaps).board : "";
  useEffect(() => {
    if (lastSwap) setSwapPair(slabBoard[lastSwap[0]] ?? "", slabBoard[lastSwap[1]] ?? "");
    else setSwapPair("", "");
  }, [lastSwap, slabBoard]);

  if (!data) return null;
  const board = replaySwapword(data.start, swaps, data.maxSwaps).board;
  const done = locked || submitted.current || result.solved || result.over || left === 0;
  const looks: TileLook[] = Array.from({ length: swGeometry(lattice).tiles }, (_, t) => marks?.[t] ?? "pending");
  // Each colour's count, once every tile has its mark (between a swap and its reply the last counts stay).
  const counts =
    marks && marks.length === swGeometry(lattice).tiles && marks.every((m) => m !== null)
      ? ([0, 1, 2] as const).map((k) => marks.filter((m) => m === k).length)
      : lastCounts.current;
  lastCounts.current = counts;

  const doSwap = (a: number, b: number) => {
    if (done || a === b) return;
    if (play && board[a] === board[b]) {
      // Two equal letters: refused, and nothing is spent.
      setSelected(null);
      for (const t of [a, b]) wordFx("wrong", boardRef.current?.querySelector(`[data-sw-tile="${t}"]`), "swapword.locked", { noHaptic: true });
      return;
    }
    const next: SwSwap[] = [...swaps, [a, b]];
    setSwaps(next);
    setMarks((m) => (m ? m.map((v, t) => (t === a || t === b ? null : v)) : m));
    setSelected(null);
    fx.onMove();
    sync(encodeSwapword(next));
    // Stage 2: the two tiles pass each other with a wooden clack (each slides in from the other's place).
    const tileEl = (t: number) => boardRef.current?.querySelector(`[data-sw-tile="${t}"]`);
    const ra = tileEl(a)?.getBoundingClientRect();
    const rb = tileEl(b)?.getBoundingClientRect();
    effectCue("swapword.swap");
    requestAnimationFrame(() => {
      // The redesign: a real exchange: the tile you moved lifts and arcs over, the other ducks under (reduced motion:
      // the kit's plain slide).
      if (!exchange(tileEl(a), rb, 1) || !exchange(tileEl(b), ra, -1)) {
        flyFrom(tileEl(a), rb);
        flyFrom(tileEl(b), ra);
      }
    });
  };

  const tileAt = (x: number, y: number): number | null => {
    const box = boardRef.current?.getBoundingClientRect();
    if (!box) return null;
    const col = Math.floor(((x - box.left) / box.width) * lattice.cols);
    const row = Math.floor(((y - box.top) / box.height) * lattice.rows);
    if (col < 0 || col >= lattice.cols || row < 0 || row >= lattice.rows) return null;
    const tile = lattice.cells.indexOf(row * lattice.cols + col);
    return tile < 0 ? null : tile;
  };
  const movable = (tile: number | null): tile is number => tile !== null && (play || marks?.[tile] !== 2);

  const onPointerDown = (event: React.PointerEvent) => {
    if (done) return;
    const tile = tileAt(event.clientX, event.clientY);
    if (!movable(tile)) {
      // Stage 2: a locked gold tile gives a small wiggle, never an error.
      if (tile !== null) wordFx("wrong", boardRef.current?.querySelector(`[data-sw-tile="${tile}"]`), "swapword.locked", { noHaptic: true });
      return;
    }
    // Two quick thumbs: the first one's tap counts as the second lands. A tile on the move keeps the board.
    const held = press.current;
    if (held && held.id !== event.pointerId) {
      if (held.away) return;
      setDrag(null);
      tapTile(held.tile);
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    press.current = { id: event.pointerId, tile, x: event.clientX, y: event.clientY, moved: false, away: false };
    if (play) setAim(tile);
  };
  const onPointerMove = (event: React.PointerEvent) => {
    const p = press.current;
    if (p?.id !== event.pointerId) return;
    if (!p.moved && Math.hypot(event.clientX - p.x, event.clientY - p.y) <= TAP_SLIP_PX) return;
    p.moved = true;
    const over = tileAt(event.clientX, event.clientY);
    if (over !== p.tile) p.away = true;
    setDrag({ tile: p.tile, x: event.clientX, y: event.clientY });
    if (play) setAim(over);
  };
  const onPointerCancel = (event: React.PointerEvent) => {
    if (press.current?.id !== event.pointerId) return;
    press.current = null;
    setDrag(null);
    setAim(null);
  };
  const onPointerUp = (event: React.PointerEvent) => {
    const p = press.current;
    if (p?.id !== event.pointerId) return;
    press.current = null;
    setDrag(null);
    setAim(null);
    if (done) return;
    const target = tileAt(event.clientX, event.clientY);
    if (p.moved && (p.away || target !== p.tile)) {
      if (movable(target) && target !== p.tile) doSwap(p.tile, target);
      return;
    }
    tapTile(p.tile);
  };
  const tapTile = (tile: number) => {
    if (selected === null) setSelected(tile);
    else if (selected === tile) setSelected(null);
    else doSwap(selected, tile);
  };

  // As large as the arena allows (to 400px on big phones).
  // The Word overhaul: the figure-eight uses more of the screen (up to 460 px; was 400).
  const boardSide = "min(100cqw, 100cqh, 460px)";
  // swapwordRev 9: the words through the tile in hand and the one under the finger light up before it is let go.
  const lit = new Set<number>();
  if (play && !done)
    for (const t of [drag?.tile ?? selected, aim])
      if (t !== null && t !== undefined) for (const s of swGeometry(lattice).tileSlots[t] ?? []) for (const x of swGeometry(lattice).slotTiles[s]!) lit.add(x);
  const ghostLook = drag ? looks[drag.tile] ?? 0 : 0;

  if (play) {
    const inHand = drag?.tile ?? selected;
    return (
      <WordScene game="swapword" rootRef={root} attrs={scene.attrs} style={{ ...NO_SCROLL_STYLE, ...scene.style }}>
        {({ w, h }) => {
          const place = swapwordPlace(w, h, easyDeal(puzzle) ? lattice : undefined);
          return (
            <>
              <SwapCounts rowRef={counterRef} left={left} par={data.minSwaps} h={h} end={scene.end} />
              <div
                data-game-arena="swapword"
                className="absolute"
                style={{ left: place.x, top: place.y, width: place.w, height: place.h }}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerCancel}
              >
                <SwapBoard
                  letters={board}
                  looks={looks}
                  lattice={lattice}
                  picked={done || scene.end ? null : inHand}
                  aim={done || scene.end ? null : aim}
                  lifted={drag?.tile ?? null}
                  boardRef={boardRef}
                  onPointerDown={onPointerDown}
                  style={{ width: place.w, height: place.h, ...NO_SCROLL_STYLE }}
                  end={scene.end}
                  last={lastSwap}
                />
              </div>
              {drag ? (
                <span aria-hidden="true" className="sw-ghost word-cap" data-cap={ghostLook === 2 ? "gold" : ghostLook === 1 ? "mint" : "cream"} style={{ left: drag.x, top: drag.y, width: place.w / lattice.cols - 2.4, height: place.h / lattice.rows - 5.5, fontSize: (place.w / lattice.cols) * 0.53 }}>
                  <span>{board[drag.tile]}</span>
                </span>
              ) : null}
            </>
          );
        }}
      </WordScene>
    );
  }

  return (
    <div ref={root} data-stage-column="2" data-word-polish="swapword" data-sw-out={left === 0 && !result.solved ? "" : undefined} className="flex min-h-0 flex-1 flex-col items-center gap-2 py-1" style={NO_SCROLL_STYLE}>
      <div className="flex h-10 shrink-0 items-center gap-2" aria-live="polite" data-figure-twin="">
        <span
          ref={counterRef}
          className={`flex items-center gap-2 rounded-full border-2 px-4 py-1 font-display text-lg font-bold ${left <= 3 ? "border-destructive text-destructive" : "border-primary text-primary"}`}
          aria-label={`${left} swaps left`}
        >
          <ArrowLeftRight className="h-4 w-4" />
          {left}
          <span className="font-mono text-[10px] font-normal uppercase tracking-widest text-muted-foreground">swaps left</span>
        </span>
        {/* Par swaps (swapwordRev 4): swaps used against the board's fewest; gold while still within par. */}
        {parOn ? (
          <span
            data-par-swaps={withinPar ? "within" : "over"}
            className={`flex items-center gap-1.5 rounded-full border px-3 py-1 font-display text-sm font-bold tabular-nums ${withinPar ? "border-primary/70 text-primary" : "border-border text-muted-foreground"}`}
            aria-label={`${swaps.length} swaps used, par ${data?.minSwaps}`}
          >
            <span className="inline-block w-[2ch] text-right">{swaps.length}</span>
            <span className="font-mono text-[10px] font-normal uppercase tracking-widest text-muted-foreground">used · par</span>
            <span className={withinPar ? "" : "line-through"}>{data?.minSwaps}</span>
          </span>
        ) : null}
      </div>
      <div
        data-game-arena="swapword"
        className="flex min-h-0 w-full flex-1 items-center justify-center"
        style={{ containerType: "size" }}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
      >
        <Board
          letters={board}
          looks={looks}
          selected={selected}
          lifted={drag?.tile ?? null}
          boardRef={boardRef}
          onPointerDown={onPointerDown}
          side={boardSide}
          lattice={lattice}
          lit={lit}
        />
      </div>
      {/* Batch W: the key doubles as the live summary, each colour's count from the marks the board shows. */}
      {/* Joe's Word gallery, round 3: the key in plain 15 px words, coloured squares before each count. */}
      <div data-live-summary="swapword" data-sw-key="" className="flex h-8 w-full shrink-0 items-center justify-center gap-4 font-bold text-muted-foreground">
        <span className="flex items-center gap-1"><span data-sw-key-swatch="" className="bw-lift h-3.5 w-3.5 rounded-sm" style={{ background: SW_GOLD }} /><b className="inline-block text-right tabular-nums">{counts ? counts[2] : "\u00a0"}</b>in place</span>
        <span className="flex items-center gap-1"><span data-sw-key-swatch="" className="bw-lift h-3.5 w-3.5 rounded-sm" style={{ background: SW_TEAL }} /><b className="inline-block text-right tabular-nums">{counts ? counts[1] : "\u00a0"}</b>elsewhere</span>
        <span className="flex items-center gap-1"><span data-sw-key-swatch="" className="bw-lift h-3.5 w-3.5 rounded-sm" style={{ background: "var(--puzzle-given)" }} /><b className="inline-block text-right tabular-nums">{counts ? counts[0] : "\u00a0"}</b>neither</span>
      </div>
      {drag ? (
        <div
          className="pointer-events-none fixed z-40 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-[22%] border-b-4 font-display text-2xl font-bold shadow-lg"
          style={{ left: drag.x, top: drag.y, ...tileStyle(ghostLook) }}
          aria-hidden="true"
        >
          {board[drag.tile]}
        </div>
      ) : null}
    </div>
  );
}

/**
 * The Word overhaul's reveal (swapwordRev 7+): the solved figure-eight and your final board, one at a time and large
 * (the shared Solution / Yours switch), your board in the clue colours (gold in place, teal in its word, grey neither),
 * and the numbers the score is made of: tiles in place, swaps used and the fewest that solve it.
 */
/**
 * One board at a time at the stage's full width; the repair used to stand under the pair, so both were drawn at half
 * size. The switch stands where the pair's two labels did, inside the answer, so the answer's space is no smaller.
 */
const SWAPWORD_REVEAL_VIEWS = [
  { id: "solution", label: "Solution" },
  { id: "yours", label: "Yours" },
  { id: "repair", label: "Repair" },
] as const;

function RevealOverhaul({ puzzle, myAnswer }: PuzzleRevealProps) {
  const repair = puzzle.type === "swapword" ? puzzle.repair : undefined;
  const [view, setView] = useState<string>("solution");
  // Outside the reveal's template there is no views control: every board is drawn, as before.
  const oneAtATime = useRevealHosted() && Boolean(repair);
  if (puzzle.type !== "swapword") return null;
  const solution = puzzle.solution ?? "";
  const lattice = swLatticeOf(puzzle);
  const run = runSwapword(puzzle, myAnswer ?? "");
  const marks = swapwordMarks(run.board, solution, lattice);
  const inPlace = marks.filter((m) => m === 2).length;
  // G2 (21 Nov 2026): the board at the stage's width (was min(84vw, 340px)).
  const side = stageWidth(420);
  return (
    <div data-word-reveal="swapword" data-wr-version="overhaul" data-sw-one-board={oneAtATime ? view : undefined} data-wr-compact={oneAtATime ? "" : undefined} className="wr">
      {oneAtATime ? (
        <Segmented label="Board shown" value={view} onChange={setView} data={{ "data-own-board-switch": view }} options={SWAPWORD_REVEAL_VIEWS.map((v) => ({ value: v.id, label: v.label }))} />
      ) : null}
      <RevealNumbers
        items={[
          { id: "in-place", label: "Tiles in place", value: `${inPlace}/${swGeometry(lattice).tiles}`, tone: run.solved ? "gold" : undefined },
          { id: "swaps", label: run.swaps === 1 ? "Swap used" : "Swaps used", value: run.swaps },
          { id: "fewest", label: "Fewest possible", value: puzzle.minSwaps },
        ]}
      />
      {usesWordPlay(puzzle, "swapword") ? (
        // The December 2026 look carried into the reveal: the same type in its sockets.
        <>
          {oneAtATime && view === "repair" ? <Repair puzzle={puzzle} repair={repair!} side={side} /> : oneAtATime ? (
            <SwapBoard
              letters={view === "yours" ? run.board : solution}
              looks={view === "yours" ? marks : marks.map(() => 2)}
              lattice={lattice}
              style={revealBox(side)}
            />
          ) : <BoardPair
            solution={<SwapBoard letters={solution} looks={marks.map(() => 2)} lattice={lattice} style={revealBox(side)} />}
            yours={<SwapBoard letters={run.board} looks={marks} lattice={lattice} style={revealBox(side)} />}
          />}
          <div data-wr-key="" className="sw-key">
            {([["gold", "In place"], ["mint", "In its word"], ["cream", "Wrong word"]] as const).map(([cap, label]) => <span key={cap}><i className="word-cap" data-cap={cap} />{label}</span>)}
          </div>
        </>
      ) : (
        <>
          <BoardPair
            solution={<Board letters={solution} looks={marks.map(() => 2)} side={side} lattice={lattice} />}
            yours={<Board letters={run.board} looks={marks} side={side} lattice={lattice} />}
          />
          <RevealKey items={[{ tone: "gold", label: "In place" }, { tone: "teal", label: "In its word" }, { tone: "grey", label: "Neither" }]} />
        </>
      )}
      {repair && !oneAtATime ? <Repair puzzle={puzzle} repair={repair} side={side} /> : null}
    </div>
  );
}

/** The reveal's board: the stage's width, its tiles a touch taller than wide. */
const revealBox = (side: number | string): React.CSSProperties => ({ width: side, aspectRatio: "1 / 1.08", ["--puzzle-cell-radius" as string]: "8px" });

/** swapwordRev 9's reveal: one shortest repair, a swap at a time; the next two tiles to swap are ringed. */
function Repair({ puzzle, repair, side }: { puzzle: SwapwordPuzzleData; repair: string; side: number | string }) {
  const [step, setStep] = useState(0);
  const lattice = swLatticeOf(puzzle);
  const swaps = decodeSwapwordFor(puzzle, repair);
  const { board } = replaySwapword(puzzle.start, swaps.slice(0, step), swaps.length);
  const next = swaps[step];
  return (
    <div data-sw-repair={step} className="flex w-full flex-col items-center gap-2">
      <p className="text-sm font-semibold text-foreground" aria-live="polite">
        {next ? `Shortest repair, swap ${step + 1} of ${swaps.length}: ${board[next[0]]} and ${board[next[1]]}` : `Mended in ${swaps.length} swaps`}
      </p>
      <SwapBoard letters={board} looks={swapwordMarks(board, puzzle.solution ?? "", lattice)} lattice={lattice} lit={new Set(next ?? [])} style={revealBox(side)} />
      <div className="flex gap-2">
        <Button type="button" variant="secondary" className="h-11 px-4" disabled={step === 0} onClick={() => setStep(step - 1)}>
          Back
        </Button>
        <Button type="button" variant="secondary" className="h-11 px-4" disabled={!next} onClick={() => setStep(step + 1)}>
          Next swap
        </Button>
      </div>
    </div>
  );
}

/**
 * Stage 12's shared finish: tiles in place ("18 of 21 tiles"), the reveal's own count. Without the solution (the public
 * half at the buzzer) no tile can be judged, so it counts the swaps made.
 */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "swapword") return null;
  const run = runSwapword(puzzle, answer ?? "");
  if (!puzzle.solution) return count(run.swaps, null, "swaps made", { one: "swap made" });
  if (usesWordPlay(puzzle, "swapword")) return count(solvedWords(puzzle, run.board), swLatticeOf(puzzle).slots.length, "words");
  const lattice = swLatticeOf(puzzle);
  const inPlace = swapwordMarks(run.board, puzzle.solution, lattice).filter((m) => m === 2).length;
  return count(inPlace, swGeometry(lattice).tiles, "tiles");
}

function Reveal(props: PuzzleRevealProps) {
  if (overhaulReveal(props.puzzle)) return <RevealOverhaul {...props} />;
  return <RevealOlder {...props} />;
}

function RevealOlder({ puzzle, myAnswer, myMsRemaining, timeLimitMs }: PuzzleRevealProps) {
  if (puzzle.type !== "swapword") return null;
  const solution = puzzle.solution ?? "";
  const run = replaySwapword(puzzle.start, decodeSwapwordFor(puzzle, myAnswer ?? ""), puzzle.maxSwaps, solution);
  const marks = swapwordMarks(run.board, solution, swLatticeOf(puzzle));
  const looks: TileLook[] = marks.map((m) => (m === 2 ? 2 : "missed"));
  const inPlace = marks.filter((m) => m === 2).length;
  const elapsed = Math.max(0, timeLimitMs - (myMsRemaining ?? 0));
  return (
    <div data-word-reveal="swapword" className="flex w-full flex-col items-center gap-2">
      <Board letters={solution} looks={looks} side={252} lattice={swLatticeOf(puzzle)} />
      <p className="font-mono text-base text-primary">
        {run.solved
          ? `${run.swaps} ${run.swaps === 1 ? "swap" : "swaps"} (fewest ${puzzle.minSwaps})`
          : `${solutionProgress(puzzle, myAnswer ?? "")?.text ?? `${inPlace} of ${swGeometry(swLatticeOf(puzzle)).tiles} in place`} · ${run.swaps} ${run.swaps === 1 ? "swap" : "swaps"}`}
      </p>
      {!run.solved ? <p className="text-sm text-muted-foreground">Red-edged tiles were not in place on your board.</p> : null}
    </div>
  );
}

export const swapwordPuzzle: PuzzleDefinition = {
  key: "swapword",
  name: gameDisplayName("swapword"),
  category: "word",
  timeLimitMs: SWAPWORD_TIME_MS,
  revealMs: 8_000,
  generate: () =>
    ({ type: "swapword", swapwordRev: 1, start: "A".repeat(SW_TILES), minSwaps: 9, maxSwaps: 14 }) satisfies SwapwordPuzzleData,
  check: (answer, puzzle) => {
    if (puzzle.type !== "swapword") return false;
    return runSwapword(puzzle, answer).solved;
  },
  revealHeading: "The six words",
  IntroExample,
  Stage: memo(Stage, sameLockedBoard),
  Reveal,
  achieved,
  roundEnd: puzzleRoundEnd({ outcome: wordOutcome("swaps"), line: swapwordLine, finishMs: SWAPWORD_FINISH_MS, Box: SwapSlabBox }),
};
