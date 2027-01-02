import type { CSSProperties, PointerEvent as ReactPointerEvent, ReactNode, Ref } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { between } from "@/components/puzzles/wordScene/WordScene";
import { timed, type SceneEnd } from "@/components/puzzles/wordScene/sceneEnd";
import { squareBoard } from "@/lib/gameFrame/placement";
import { gameDisplayName } from "@/lib/duel/gameNames";
import type { TileRun } from "@/lib/duel/tileGrid";
import type { Crossing } from "@/lib/duel/wordPlay/interlock";
import "@/polish-word/interlock-look.css";

/**
 * Interlock's December 2026 look, the joiner's bench (signed: word round 8; finishes final-3; performance-box-2): ivory
 * tiles on a grooved walnut board over a screwed-down rack. Mint = in a real word, cyan = in hand, coral = not a word.
 * Display only, drawn for tileGridRev 6.
 */

/** Where the bench's pieces stand (signed at 390 × 844 and 375 × 667; two rows of tiles in the rack, or three). */
export function interlockPlace(w: number, h: number, tiles: number, easy?: number) {
  const rackH = between(h, 103, 115) + (tiles > 16 ? 40 : 0);
  const buttons = h - 57;
  const rack = buttons - 10 - rackH;
  const width = w - 6;
  const top = 12;
  const boardH = Math.min(rack - 15 - top, width * 1.6);
  if (easy) {
    // Easy keeps square cells (the rule for Easy boards; its picture stretches them): the grid and the board's own frame.
    const { cell } = squareBoard(easy, easy, { width: width - FRAME.x, height: rack - 13 - top - FRAME.y }, EASY_CELL);
    const board = { width: cell * easy + FRAME.x, height: cell * easy + FRAME.y };
    return { x: 3, w: width, top: top + Math.max(0, rack - 13 - top - board.height) / 2, boardX: (w - board.width) / 2, boardW: board.width, boardH: board.height, rack, rackH, buttons };
  }
  return { x: 3, w: width, top, boardX: 3, boardW: width, boardH, rack: Math.min(rack, top + boardH + 40), rackH, buttons };
}
/** The board's wooden frame round its squares (interlock-look.css `.il-board` padding). */
const FRAME = { x: 10, y: 15 };
const EASY_CELL = 72;
export type InterlockPlace = ReturnType<typeof interlockPlace>;

const pct = (n: number) => `${(n * 100).toFixed(3)}%`;

export function CrossBadge({ filled, letter, style }: { filled: boolean; letter?: boolean; style?: CSSProperties }) {
  return (
    <span className="il-cross" data-filled={filled ? "" : undefined} data-letter={letter ? "" : undefined} style={style}>
      <svg viewBox="0 0 24 24" aria-label={filled ? "Cross filled" : "Cross to fill"}>
        <circle cx="12" cy="12" r="11.2" />
        <path d="M9.2 4.8h5.6v4.4h4.4v5.6h-4.4v4.4H9.2v-4.4H4.8V9.2h4.4z" />
      </svg>
    </span>
  );
}

/** Which of a tile's neighbours its gold joins to, once both have landed. */
const LINKS = [{ at: "right", by: () => 1 }, { at: "down", by: (size: number) => size }] as const;

export type TileLook = "word" | "bad" | "picked" | undefined;
const CAP = { word: undefined, bad: "coral", picked: "cyan" } as const;

/** The grooved board with its tiles. Its own box is the frame's; used in play and in the reveal. */
export function InterlockBoard({ cells, size, looks, aim, crossings, holds, style, gridRef, onCellDown, onCell, onHover, end, runs = [] }: {
  cells: readonly string[];
  size: number;
  looks: readonly TileLook[];
  /** The empty square the tile in hand is over. */
  aim?: number | null;
  crossings: readonly Crossing[];
  holds: readonly boolean[];
  style: CSSProperties;
  gridRef?: Ref<HTMLDivElement>;
  onCellDown?: (cell: number, event: ReactPointerEvent) => void;
  onCell?: (cell: number) => void;
  onHover?: (cell: number | null) => void;
  end?: SceneEnd | null;
  runs?: readonly TileRun[];
}) {
  const won = end?.result === "win";
  const { order, down } = won ? dominoOrder(runs) : { order: null, down: null };
  const step = order ? dominoStep(order.size) : 0;
  const place = (i: number): CSSProperties => ({ left: pct((i % size) / size), top: pct(Math.floor(i / size) / size) });
  return (
    <div className="il-board" data-won={won ? "" : undefined} data-last-cross={end?.result === "loss" && crossings.filter((_, i) => !holds[i]).length === 1 ? "" : undefined} style={style}>
      <div
        ref={gridRef}
        className="il-grid"
        style={{ "--il-n": size } as CSSProperties}
        aria-label={`${gameDisplayName("tilegrid")} board`}
        onPointerLeave={onHover ? () => onHover(null) : undefined}
      >
        {cells.map((letter, i) => {
          const look = looks[i];
          const turn = order?.get(i);
          const cross = crossings.findIndex((c) => c.cell === i);
          const asked = cross >= 0 ? crossings[cross]!.letter : undefined;
          return (
            <span
              key={i}
              data-tg-cell={i}
              data-tg-cross={cross < 0 ? undefined : holds[cross] ? "filled" : "open"}
              data-word-cell={letter && look === "word" ? "true" : undefined}
              data-tg-bad={letter && look === "bad" ? "" : undefined}
              data-aim={!letter && aim === i ? "" : undefined}
              className="il-cell"
              style={place(i)}
              onPointerDown={letter && onCellDown ? (event) => onCellDown(i, event) : undefined}
              onClick={onCell ? () => onCell(i) : undefined}
              onPointerEnter={onHover ? () => onHover(letter ? null : i) : undefined}
            >
              {won && turn !== undefined ? <span aria-hidden="true" data-t="" className="il-lift" style={timed(turn * step + 40, DOMINO)} /> : null}
              {turn !== undefined ? LINKS.map(({ at, by }) => {
                const next = at === "right" && i % size === size - 1 ? undefined : order?.get(i + by(size));
                return next === undefined ? null : <i key={at} aria-hidden="true" data-t="" data-at={at} className="il-link" style={timed(Math.max(turn, next) * step + DOMINO, 200)} />;
              }) : null}
              {letter ? (
                <span className="word-cap il-tile" data-cap={look ? CAP[look] : undefined} data-word={look === "word" ? "" : undefined} data-down={down?.has(i) ? "" : undefined} {...(turn !== undefined ? { "data-t": "", style: timed(turn * step, DOMINO, { zIndex: 50 - turn }) } : {})}>
                  {won ? (
                    <>
                      <span aria-hidden="true" data-t="" data-tone="cream" className="word-plate" style={timed(0, 160)} />
                      <span aria-hidden="true" data-t="" className="word-plate" style={timed((turn ?? 0) * step + DOMINO * 0.45, 200)} />
                    </>
                  ) : null}
                  <span>{letter}</span>
                </span>
              ) : asked ? <span className="il-asked">{asked}</span> : null}
            </span>
          );
        })}
        {crossings.map((c, i) => (
          <CrossBadge key={c.cell} filled={!!holds[i]} letter={!cells[c.cell] && !!c.letter} style={place(c.cell)} />
        ))}
        {order ? crossings.map((c) => (
          <span key={c.cell} aria-hidden="true" data-t="" className="scene-star il-star" style={timed((order.get(c.cell) ?? 0) * step + DOMINO * 0.8, 900, { left: pct(((c.cell % size) + 0.8) / size), top: pct((Math.floor(c.cell / size) + 0.08) / size) })} />
        )) : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ The rack */

/** The rack's tiles share its width and height out: one row while seven or fewer are left, never over 55 px wide. */
export function rackLayout(w: number, h: number, left: number) {
  const rows = Math.max(1, Math.ceil(left / 8));
  const across = Math.max(1, Math.ceil(left / rows));
  const pitch = Math.min(58, (w - 15) / Math.max(across, 6));
  const tall = Math.min(59, (h - 20) / rows);
  const box = { w: Math.max(Math.min(291, w * 0.76), pitch * across + 2), h: rows * tall };
  const x0 = (w - pitch * across) / 2;
  const y0 = (h - box.h) / 2;
  return {
    well: { left: (w - box.w) / 2, top: y0, width: box.w, height: box.h },
    at: (i: number): CSSProperties => {
      const row = Math.floor(i / across);
      const inRow = Math.min(across, left - row * across);
      return { left: x0 + ((across - inRow) * pitch) / 2 + (i % across) * pitch, top: y0 + row * tall, width: pitch, height: tall };
    },
    font: Math.min(28, pitch * 0.5, tall * 0.56),
  };
}

/** The rack's front: its screws, and at the round's end the counters of the tiles that joined, or the shut drawer. */
export function RackFront({ children, end, tiles }: { children: ReactNode; end: SceneEnd | null; tiles: number }) {
  return (
    <>
      {[0, 1, 2, 3].map((i) => <i key={i} aria-hidden="true" className="il-screw" data-at={i} />)}
      {children}
      {end?.result === "win" ? (
        <span aria-hidden="true" className="il-count">
          {Array.from({ length: tiles }, (_, i) => <i key={i}><b data-t="" style={timed(i * dominoStep(tiles) + DOMINO * 0.45, 140)} /></i>)}
        </span>
      ) : null}
      {end?.result === "loss" ? <span aria-hidden="true" data-t="" className="il-drawer" style={timed(260, 1300)}><i data-t="" style={timed(1300, 420)} /></span> : null}
    </>
  );
}

/* ------------------------------------------------------------------ The finish */

export const INTERLOCK_FINISH_MS = { win: 3800, loss: 3200 } as const;
/** One tile's rise and fall, and the gap to the next in the line. */
const DOMINO = 720;
const dominoStep = (tiles: number) => Math.min(165, 2500 / Math.max(1, tiles - 1));

/** The line of dominoes: from the topmost word on, along each word it crosses; and the tiles that fall down the board. */
function dominoOrder(runs: readonly TileRun[]): { order: ReadonlyMap<number, number>; down: ReadonlySet<number> } {
  // The topmost word across goes first.
  const words = runs.filter((run) => run.word.length >= 2).slice().sort((a, b) => Number(b.horizontal) - Number(a.horizontal) || Math.min(...a.cells) - Math.min(...b.cells));
  const out = new Map<number, number>();
  const down = new Set<number>();
  while (words.length) {
    const next = Math.max(0, words.findIndex((run) => run.cells.some((c) => out.has(c))));
    const run = words.splice(next, 1)[0]!;
    for (const cell of run.cells) if (!out.has(cell)) {
      out.set(cell, out.size);
      if (!run.horizontal) down.add(cell);
    }
  }
  return { order: out, down };
}

/* ------------------------------------------------------------------ The performance box */

const Pips = ({ side }: { side: "left" | "right" }) => <span aria-hidden="true" className="il-pips" data-side={side}><i /><i /><i /></span>;

/** The keystone domino: one ivory domino tips out of the rack and lands flat across the joined words. */
export function KeystoneDominoBox() {
  const box = usePerformanceBox();
  return (
    <div data-keystone-domino="" data-still={box.still ? "" : undefined} className="il-domino">
      <div className="il-domino-top">
        <Pips side="left" />
        <strong data-words={/^\d+$/.test(box.score.text) ? undefined : ""}>{box.score.text}</strong>
        <Pips side="right" />
      </div>
      <span aria-hidden="true" className="il-hinge"><i /></span>
      <span aria-hidden="true" className="il-domino-six">{[0, 1, 2, 3, 4, 5].map((i) => <i key={i} />)}</span>
      <dl style={{ gridTemplateColumns: `repeat(${Math.max(1, box.parts.length)}, minmax(0, 1fr))` }}>
        {box.parts.map((part) => <div key={part.name}><dt>{part.name}</dt><dd data-words={/^\d+$/.test(part.text) ? undefined : ""}>{part.text}</dd></div>)}
      </dl>
      <p>{box.line}</p>
      <button type="button" onClick={box.button.onPress}>{box.button.label}</button>
    </div>
  );
}
