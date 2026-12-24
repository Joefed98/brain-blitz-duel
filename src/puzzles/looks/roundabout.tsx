/**
 * Roundabout's look, finish and performance box (the December looks build, round 8 and "Letter hub"; wheelRev 7): raised mint
 * keys for the words in, lilac wells for the rest, the picked slot blue, and one big gold-ringed wheel with the word being
 * traced in its hub. Older stamps keep their own look (letterWheel.tsx). Display only: every trace, tap, check and score is
 * letterWheel.tsx's, as before.
 */
import { X } from "lucide-react";
import { useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode, type RefObject } from "react";

import { useWheelTrace } from "@/components/puzzles/wheelTrace";
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { lwSlotCells } from "@/lib/duel/letterWheel";
import type { LetterWheelSlot } from "@/lib/duel/types";
import type { StoredRun } from "@/lib/roundEnd/storedRun";
import "@/polish-word/looks/roundabout.css";
import { Flare, LookButton, NoInstructions, partLabel, Spark, storedFigure, type LookFinish } from "./kit";

/** The finish's clock (ms): the first word's gold, and how long the last may start after it. */
const FIRST_WORD = 260;
const LAST_WORD = 2300;
const PER_TILE = 55;

/** When each word's gold leaves the wheel, and so when each square turns (its first word's turn). */
function goldTimes(slots: readonly LetterWheelSlot[], cols: number) {
  const step = Math.min(300, (LAST_WORD - FIRST_WORD) / Math.max(1, slots.length - 1));
  const words = slots.map((_, i) => Math.round(FIRST_WORD + i * step));
  const cells = new Map<number, number>();
  slots.forEach((slot, i) => lwSlotCells(slot, cols).forEach((cell, k) => {
    const at = words[i]! + 160 + k * PER_TILE;
    cells.set(cell, Math.min(cells.get(cell) ?? Infinity, at));
  }));
  return { words, cells };
}

/** The crossword. `square`: Easy's cells never stretch. `sideways`: a much wider board is drawn on its side, as before. */
export function RoundaboutBoard({ cols, rows, slots, letters, missed, picked, sideways = false, square = false, onCell, gold = false, dusk = false }: {
  cols: number;
  rows: number;
  slots: readonly LetterWheelSlot[];
  letters: ReadonlyMap<number, string>;
  /** The reveal: letters of the words not found. */
  missed?: ReadonlyMap<number, string>;
  picked?: ReadonlySet<number> | undefined;
  sideways?: boolean;
  square?: boolean;
  onCell?: ((cell: number) => void) | undefined;
  /** The finish: every word in gold, turned in its own time. */
  gold?: boolean;
  /** The loss: the squares never filled sink into the dark. */
  dusk?: boolean;
}) {
  const times = gold ? goldTimes(slots, cols).cells : null;
  const count = new Map<number, number>();
  // Where a word runs on to its next square, the finish draws a gold link between the two.
  const links = new Map<number, Set<"right" | "down">>();
  for (const slot of slots) {
    const cells = lwSlotCells(slot, cols);
    cells.forEach((cell, k) => {
      count.set(cell, (count.get(cell) ?? 0) + 1);
      if (k < cells.length - 1) links.set(cell, (links.get(cell) ?? new Set()).add(slot.across !== sideways ? "right" : "down"));
    });
  }
  const across = sideways ? rows : cols;
  const board = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    const el = board.current;
    if (!el) return;
    // The keys' corners, from the width a key is really drawn at (answer-board-size-check reads this too).
    const measure = () => {
      if (el.clientWidth > 0) el.style.setProperty("--puzzle-cell-radius", `${((el.clientWidth / across) * 0.135).toFixed(3)}px`);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, [across]);
  const down = sideways ? cols : rows;
  const drawn = [...count.keys()].sort((a, b) => a - b);
  // The settled win leaves a small sparkle on five of the squares, spread over the crossword.
  const sparkles = new Set(gold ? [0, 1, 2, 3, 4].map((k) => drawn[Math.floor((drawn.length * (k + 0.4)) / 5)]) : []);
  return (
    <div ref={board} className="rb-board" data-lw-sideways={sideways ? "" : undefined} data-square={square ? "" : undefined} data-gold={gold ? "" : undefined} data-dusk={dusk ? "" : undefined} style={{ ["--cols" as string]: across, ["--rows" as string]: down }}>
      {drawn.map((cell) => {
        const row = Math.floor(cell / cols);
        const col = cell % cols;
        const ch = letters.get(cell);
        const miss = missed?.get(cell);
        const at = times?.get(cell);
        return (
          <div
            key={cell}
            data-lw-cell={cell}
            data-lw-picked={picked?.has(cell) ? "" : undefined}
            data-crossing={(count.get(cell) ?? 0) > 1 ? "" : undefined}
            data-state={ch ? "in" : miss ? "missed" : "blank"}
            className="rb-cell"
            onClick={onCell ? () => onCell(cell) : undefined}
            style={{ gridRow: (sideways ? col : row) + 1, gridColumn: (sideways ? row : col) + 1, ...(at === undefined ? {} : { ["--at" as string]: `${at}ms` }) }}
          >
            {gold ? [...(links.get(cell) ?? [])].map((way) => <i key={way} className="rb-link" data-way={way} />) : null}
            <span>{ch ?? miss ?? ""}</span>
            {sparkles.has(cell) ? <Spark className="rb-sparkle" /> : null}
          </div>
        );
      })}
    </div>
  );
}

/** A crossword wider than it is tall stands on its side (across words run down): on the board and on the answer alike. */
export const standsUp = (cols: number, rows: number) => cols - rows > 1;

const TICKS = Array.from({ length: 72 }, (_, i) => {
  const a = (i / 72) * 2 * Math.PI;
  const inner = i % 3 === 0 ? 46.6 : 47.8;
  return `M${(50 + inner * Math.cos(a)).toFixed(2)} ${(50 + inner * Math.sin(a)).toFixed(2)}L${(50 + 49.2 * Math.cos(a)).toFixed(2)} ${(50 + 49.2 * Math.sin(a)).toFixed(2)}`;
}).join("");

/** The wheel's face: gold rings and ticks round a teal compass star. */
function WheelFace() {
  return (
    <svg className="rb-face" viewBox="0 0 100 100" aria-hidden="true">
      <circle className="rb-face-disc" cx="50" cy="50" r="49.6" />
      <path className="rb-face-ticks" d={TICKS} />
      <circle className="rb-face-ring" cx="50" cy="50" r="45.4" />
      <circle className="rb-face-ring" cx="50" cy="50" r="33.5" />
      <circle className="rb-face-ring" cx="50" cy="50" r="22.4" />
      {[0, 90, 180, 270].map((a) => (
        <g key={a} transform={`rotate(${a} 50 50)`}>
          <path className="rb-star-dark" d="M50 15L53.4 34H50Z" />
          <path className="rb-star-light" d="M50 15L46.6 34H50Z" />
          <path className="rb-star-dark" d="M69.5 30.5L62.4 40.2L59.8 37.6Z" />
        </g>
      ))}
    </svg>
  );
}

/** A letter's disc, percent of the wheel: as big as its neighbours leave room for. */
const discSize = (n: number) => Math.min(31, 2 * 36.5 * Math.sin(Math.PI / Math.max(3, n)) * 0.88);

export function RoundaboutWheel({ letters, path, order, onPath, onRelease, onCancel, onTap, disabled, shake, quietShake, missed = false, empty = false, hub }: {
  letters: string;
  path: readonly number[];
  order?: readonly number[];
  onPath?: (path: number[]) => void;
  onRelease?: () => void;
  onCancel?: () => void;
  onTap?: (index: number) => void;
  disabled?: boolean;
  shake?: boolean;
  quietShake?: boolean;
  missed?: boolean;
  /** Under the box: the discs have gone to its rim and their sockets are empty. */
  empty?: boolean;
  hub?: ReactNode;
}) {
  const size = discSize(letters.length);
  const { ref, position, handlers } = useWheelTrace({ letters, order, disabled, onPath, onRelease, onCancel, onTap, radius: 36.5, press: size / 2 });
  return (
    <div ref={ref} data-play-area="" data-lw-wheel="" data-quiet-shake={quietShake ? "" : undefined} data-missed={missed ? "" : undefined} data-empty={empty ? "" : undefined} className={`rb-wheel ${shake ? "animate-shake" : ""}`} {...handlers}>
      <WheelFace />
      <svg className="rb-trace" viewBox="0 0 100 100" aria-hidden="true">
        {path.length > 1 ? <polyline points={path.map((i) => position(i).join(",")).join(" ")} /> : null}
      </svg>
      {[...letters].map((ch, i) => {
        const [x, y] = position(i);
        return (
          <div key={i} data-on={path.includes(i) ? "" : undefined} className="rb-disc letter-shuffle-tile" style={{ left: `${x - size / 2}%`, top: `${y - size / 2}%`, width: `${size}%`, height: `${size}%`, ["--i" as string]: i }}>
            <span>{ch}</span>
          </div>
        );
      })}
      <div className="rb-hub">{hub}</div>
    </div>
  );
}

/** The gold that runs from the wheel to each word: measured on the screen, so it lands on the word's own last square. */
function Beams({ slots, cols }: { slots: readonly LetterWheelSlot[]; cols: number }) {
  const [beams, setBeams] = useState<{ d: string; x: number; y: number }[]>([]);
  const own = useRef<HTMLDivElement | null>(null);
  const { words } = goldTimes(slots, cols);
  useLayoutEffect(() => {
    const stage = own.current?.closest<HTMLElement>(".rb");
    const wheel = stage?.querySelector<HTMLElement>("[data-lw-wheel]")?.getBoundingClientRect();
    if (!stage || !wheel) return;
    const box = stage.getBoundingClientRect();
    setBeams(slots.flatMap((slot, i) => {
      const cell = lwSlotCells(slot, cols).at(0);
      const at = stage.querySelector(`[data-lw-cell="${cell}"]`)?.getBoundingClientRect();
      if (!at) return [];
      const x = at.left + at.width / 2 - box.left;
      const y = at.top + at.height / 2 - box.top;
      const spread = ((i % 3) - 1) * wheel.width * 0.15;
      const sx = wheel.left + wheel.width / 2 - box.left + spread;
      const sy = wheel.top - box.top + wheel.height * (spread ? 0.06 : 0.035);
      // Out to the side it is heading for, then round into the word.
      const bow = (x < sx ? -1 : 1) * Math.min(90, 26 + Math.abs(sy - y) * 0.2);
      return [{ d: `M${sx.toFixed(1)} ${sy.toFixed(1)}C${(sx + bow).toFixed(1)} ${(sy - (sy - y) * 0.3).toFixed(1)} ${(x + bow).toFixed(1)} ${(y + (sy - y) * 0.42).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`, x, y }];
    }));
    // The board stands still for the whole finish.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div ref={own} className="rb-beams" aria-hidden="true">
      <svg>
        {beams.map((beam, i) => (
          <g key={i} style={{ ["--at" as string]: `${words[i]}ms` }}>
            <path d={beam.d} pathLength={1} />
            <path d={beam.d} pathLength={1} />
          </g>
        ))}
      </svg>
      {beams.map((beam, i) => (
        <span key={i} className="rb-burst" style={{ left: beam.x, top: beam.y, ["--at" as string]: `${words[i]}ms` }}>
          <Spark />
          <Spark />
        </span>
      ))}
    </div>
  );
}

export interface RoundaboutLookProps {
  root: RefObject<HTMLDivElement | null>;
  cols: number;
  rows: number;
  slots: readonly LetterWheelSlot[];
  square: boolean;
  letters: ReadonlyMap<number, string>;
  picked: ReadonlySet<number> | undefined;
  onCell: ((cell: number) => void) | undefined;
  filled: number;
  wheel: string;
  order: readonly number[];
  path: readonly number[];
  onPath: (path: number[]) => void;
  onRelease: () => void;
  onClear: () => void;
  onTap: (index: number) => void;
  onShuffle: () => void;
  shake: boolean;
  quietShake: boolean;
  missFlash: boolean;
  /** The word so far, the verdict's words after it, or nothing. */
  current: string;
  have: boolean;
  flash: string | null;
  done: boolean;
  fin: LookFinish | null;
}

export function RoundaboutLook(p: RoundaboutLookProps) {
  const { fin } = p;
  // Spelled by taps: the hub sends the word and a small cross clears it (a traced word goes in as it is let go, as before).
  const [tapped, setTapped] = useState(false);
  const tapping = tapped && p.path.length > 0;
  const said = p.current || p.flash || "";
  const text = (
    <span className="rb-word" data-lw-flash={!p.current && p.flash ? (p.flash === "Not a word" ? "miss" : "repeat") : undefined} data-have={p.have ? "" : undefined} style={{ ["--n" as string]: p.current.length }}>
      {said}
      {p.have ? <small data-lw-have="">Already in</small> : null}
    </span>
  );
  return (
    <div ref={p.root} data-polish="letterwheel" data-look="roundabout" className="rb-root">
      <NoInstructions />
      <div className="rb" data-fin={fin?.kind} data-fin-still={fin?.still ? "" : undefined} data-boxed={fin?.boxed ? "" : undefined} style={fin?.style}>
        <div data-game-arena="board" data-word-first="" className="rb-arena">
          <RoundaboutBoard cols={p.cols} rows={p.rows} slots={p.slots} letters={p.letters} square={p.square} sideways={standsUp(p.cols, p.rows)} picked={fin ? undefined : p.picked} onCell={p.onCell} gold={fin?.kind === "win"} dusk={fin?.kind === "loss"} />
        </div>
        <p className="sr-only" role="status">{`${p.filled} of ${p.slots.length} words in`}</p>
        <div data-game-controls="wheel" className="rb-row">
          {fin?.kind === "loss" ? (
            <>
              <div className="rb-rays" aria-hidden="true">{Array.from({ length: 36 }, (_, i) => <i key={i} data-broad={i % 3 ? undefined : ""} style={{ rotate: `${i * 10}deg` }} />)}</div>
              <div className="rb-twilight" aria-hidden="true"><Flare /></div>
            </>
          ) : null}
          <button type="button" className="rb-round" data-side="left" title="Shuffle letters" aria-label="Shuffle letters" disabled={p.done || p.path.length > 0} onClick={p.onShuffle}>
            <svg viewBox="0 0 22 22" aria-hidden="true" fill="none" stroke="currentColor" strokeLinejoin="round" strokeLinecap="butt"><path d="M14.7 14.9A6.2 6.2 0 1 1 14.9 7.2" strokeWidth="2.9" /><path d="M11 8.3l4.1 4.1 5-4.6" strokeWidth="2.9" /></svg>
          </button>
          <RoundaboutWheel
            letters={p.wheel} order={p.order} path={p.path} disabled={p.done} shake={p.shake} quietShake={p.quietShake} missed={p.missFlash} empty={Boolean(fin?.boxed)}
            onPath={(path) => {
              setTapped(false);
              p.onPath(path);
            }}
            onRelease={p.onRelease} onCancel={p.onClear}
            onTap={(i) => {
              setTapped(true);
              p.onTap(i);
            }}
            hub={fin ? (
              fin.kind === "win" ? <><Spark className="rb-hub-star" /><Spark className="rb-hub-star" /><Spark className="rb-hub-star" /><Spark className="rb-hub-star" /></> : null
            ) : tapping ? (
              <button type="button" className="rb-send" data-lw-submit="" aria-label="Submit" disabled={p.done || p.current.length < 3} onPointerDown={(e) => e.stopPropagation()} onClick={p.onRelease}>{text}</button>
            ) : (
              <span aria-live="polite">{text}</span>
            )}
          />
          {tapping ? (
            <button type="button" className="rb-round" data-side="right" data-lw-clear="" title="Clear letters" aria-label="Clear letters" onClick={p.onClear}>
              <X aria-hidden="true" />
            </button>
          ) : null}
        </div>
        {fin?.kind === "win" && !fin.still ? <Beams slots={p.slots} cols={p.cols} /> : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ the performance box */

/** The round's own letters, for the box's rim (the box takes no props): display only, set by the stage on screen. */
let rimLetters = "";
const rimListeners = new Set<() => void>();
export function useRimLetters(letters: string): void {
  useLayoutEffect(() => {
    rimLetters = letters;
    for (const listener of rimListeners) listener();
  }, [letters]);
}
const watchRim = (listener: () => void) => {
  rimListeners.add(listener);
  return () => rimListeners.delete(listener);
};

/** The signed hub's words for the stored parts. */
const LABELS = { Finish: "Grid", Progress: "Slots" };

/** The signed result line, from the stored counts ("All 11 slots filled", "5 of 11 slots filled"). */
export function slotLine(run: StoredRun): string | null {
  const filled = storedFigure(run, "slots"), total = storedFigure(run, "total");
  if (!(total > 0) || !(filled >= 0)) return null;
  return run.correct ? `All ${total} slots filled` : `${filled} of ${total} slots filled`;
}

/** "Letter hub": the hub rises out of the wheel and opens, carrying the letter discs out to its rim. */
export function LetterHub() {
  const box = usePerformanceBox();
  const letters = useSyncExternalStore(watchRim, () => rimLetters, () => "");
  return (
    <div className="rb-hubbox" data-fin-still={box.still ? "" : undefined}>
      <div className="rb-hubbox-plate" aria-hidden="true" />
      {[...letters].map((ch, i) => {
        const a = -Math.PI / 2 + (2 * Math.PI * i) / letters.length;
        return <span key={i} className="rb-hubbox-disc" aria-hidden="true" style={{ left: `${50 + 50 * Math.cos(a)}%`, top: `${50 + 50 * Math.sin(a)}%`, ["--dx" as string]: `${(-90 * Math.cos(a)).toFixed(0)}px`, ["--dy" as string]: `${(-90 * Math.sin(a)).toFixed(0)}px` } as CSSProperties}>{ch}</span>;
      })}
      <div className="rb-hubbox-body">
        <strong data-pending={box.score.pending ? "" : undefined}>{box.score.text}</strong>
        <div className="rb-hubbox-parts" data-n={box.parts.length}>
          {box.parts.map((part, i) => (
            <p key={part.name} style={{ ["--i" as string]: i }}>
              <span>{partLabel(LABELS, part)}</span>
              <b data-words={part.value === null && part.text ? "" : undefined}>{part.text}</b>
            </p>
          ))}
        </div>
        <p className="rb-hubbox-line">{box.line}</p>
        <LookButton tone="teal" className="rb-hubbox-go" onClick={box.button.onPress}>{box.button.label}</LookButton>
      </div>
    </div>
  );
}
