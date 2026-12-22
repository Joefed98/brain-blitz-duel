import { useLogicCounter } from "./useLogicCounter";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { solutionProgress } from "@/lib/duel/progressFigures";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";

import { Button } from "@/components/ui/button";
import { useGridPointer } from "@/components/puzzles/GridDrag";
import { useStageState } from "@/lib/duel/stageState";
import {
  decodeFillomino,
  encodeFillomino,
  fillominoComplete,
  fillominoGroups,
  fillominoNeighbours,
  fillominoOversized,
  fillominoSolved,
} from "@/lib/duel/fillomino";
import { FILLOMINO_SIZE, FILLOMINO_TIME_MS, type FillominoPuzzleData } from "@/lib/duel/types";
import { directionOf, useGameKeys } from "@/lib/desktop";
import { playCorrect } from "@/lib/sound";

import { useSolveFx } from "./logicFx";
import { soundCue } from "@/lib/fx/soundCues";
import { gameFx } from "@/lib/fx/kit";
import { LogicReveal, extraCount } from "./logic2Reveal";
import { fillominoStrokes } from "@/lib/duel/logicOverhaul2";

import { LiveSummary, SummaryItem, useInFrame } from "@/components/puzzles/batchP/LiveSummary";
import { useBoardFinish } from "@/components/frame/PuzzleFrame";
import { BOARD_FINISH_REDUCED_MS } from "@/lib/frame/puzzleFrame";
import { fillominoEverySizeGiven, fillominoPadSizes } from "@/lib/duel/regionsSizes";
import { regionViolations, usesRegionsAgreed } from "@/lib/duel/agreed/regions";
import { RegionLinkMark, RegionLinkRow } from "./regionLinkMarks";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";

type Tone = "given" | "entry" | "wrong";

/** The calm shades a finished region can take (display only; never "correct", just "the right size"). */
export const FILLOMINO_SHADES = 5;

/**
 * Finished regions' shades (display only): `shade[cell]` is 0…FILLOMINO_SHADES−1 for a cell in a group of exactly its
 * number, −1 elsewhere. Touching finished regions always get different shades. Deterministic: the regions are taken in
 * order of their smallest cell, each given the lowest shade its already-shaded neighbours leave free, with backtracking
 * when one is boxed in (the region map is planar, so 4 shades always exist; 5 leaves room). Pure; integers only.
 */
export function fillominoShades(size: number, values: readonly number[], shades = FILLOMINO_SHADES): number[] {
  const out = new Array<number>(size * size).fill(-1);
  const { group, cells } = fillominoGroups(size, values);
  // Finished groups only, in order of their smallest cell (groups are found scanning cells in order, so already so).
  const done = cells.flatMap((members, id) => (members.length === values[members[0]!] ? [id] : []));
  if (!done.length) return out;
  const index = new Map<number, number>(done.map((id, i) => [id, i]));
  const adj: number[][] = done.map(() => []);
  done.forEach((id, i) => {
    const seen = new Set<number>();
    for (const c of cells[id]!) {
      for (const nb of fillominoNeighbours(size, c)) {
        const j = index.get(group[nb]!);
        if (j === undefined || j === i || seen.has(j)) continue;
        seen.add(j);
        adj[i]!.push(j);
      }
    }
  });
  const colour = new Array<number>(done.length).fill(-1);
  const place = (i: number): boolean => {
    if (i === done.length) return true;
    for (let k = 0; k < shades; k++) {
      if (adj[i]!.some((j) => colour[j] === k)) continue;
      colour[i] = k;
      if (place(i + 1)) return true;
    }
    colour[i] = -1;
    return false;
  };
  if (!place(0)) {
    // Unreachable on a grid (planar); kept total: fall back to the plain greedy pass, shades cycling.
    for (let i = 0; i < done.length; i++) {
      let k = 0;
      while (k < shades && adj[i]!.some((j) => colour[j] === k)) k++;
      colour[i] = k % shades;
    }
  }
  done.forEach((id, i) => {
    for (const c of cells[id]!) out[c] = colour[i]!;
  });
  return out;
}

/** The regions' edges on the board (display only): each group's outline, in cell units, as one SVG path. */
function outline(size: number, members: readonly number[]): string {
  const set = new Set(members);
  let d = "";
  for (const cell of members) {
    const r = Math.floor(cell / size);
    const c = cell % size;
    if (r === 0 || !set.has(cell - size)) d += `M${c} ${r}H${c + 1}`;
    if (r === size - 1 || !set.has(cell + size)) d += `M${c} ${r + 1}H${c + 1}`;
    if (c === 0 || !set.has(cell - 1)) d += `M${c} ${r}V${r + 1}`;
    if (c === size - 1 || !set.has(cell + 1)) d += `M${c + 1} ${r}V${r + 1}`;
  }
  return d;
}

/** What the board's finish draws (the Logic redesign, 14 Dec 2026): every region's gold edge lighting in turn, or the
 * wrong-size regions ringed red. */
export type FillominoFinish = "win" | "loss" | null;

/**
 * A group is the wrong size at the buzzer when it is past its number, or short of it with no blank square left to grow
 * into (display only; the phone reads only what is on the board).
 */
function closedShort(size: number, values: readonly number[], members: readonly number[]): boolean {
  const n = values[members[0]!]!;
  if (members.length >= n) return false;
  return members.every((c) => fillominoNeighbours(size, c).every((nb) => values[nb] !== 0));
}

/**
 * The board (the Logic redesign, 14 Dec 2026; round 1's look, cleaner): a navy tray holding one lit tile per square,
 * cream while blank and tinted in its number's colour once numbered (the givens in dark ink, the player's numbers in the
 * number's own ink), a gold edge round every region of the right size, groups past their number in red with a red
 * ring. Display only: the cells are the pointer's grid (useGridPointer maps the finger to a cell from the grid's own
 * box; the tray's rim sits outside it).
 */
export function FillominoBoard({
  size,
  values,
  tones,
  selected,
  small = false,
  pointer,
  checks = true,
  ghosts,
  finish = null,
  boardRef,
  links,
}: {
  size: number;
  values: readonly number[];
  tones: readonly Tone[];
  selected?: number | null;
  small?: boolean;
  pointer?: ReturnType<typeof useGridPointer>;
  /** Edge finished regions in gold and flag oversized groups (the live board; the reveal colours by the solution). */
  checks?: boolean;
  /** Reveal: the solution; a blank square shows its number faintly in a dashed ring. */
  ghosts?: readonly number[] | undefined;
  /** The board's own finish, drawn on it. */
  finish?: FillominoFinish;
  /** The tray (effects find the cells inside it). */
  boardRef?: (el: HTMLDivElement | null) => void;
  /** fillominoRev 4: the linked squares, a shape in the corner of each. */
  links?: readonly (readonly number[])[] | undefined;
}) {
  const linkOf = (cell: number) => (links ? links.findIndex((l) => l.includes(cell)) : -1);
  const broken = links && checks ? regionViolations({ size, links: links as number[][] }, values).links : null;
  const shade = checks ? fillominoShades(size, values) : null;
  const { cells: groups } = fillominoGroups(size, values);
  const over = new Set<number>();
  const edges: { d: string; kind: "done" | "over"; order: number }[] = [];
  if (checks) {
    // Row by row (by each group's first square), so the win's sweep lights them top to bottom.
    const ordered = groups.map((members) => ({ members, first: Math.min(...members) })).sort((x, y) => x.first - y.first);
    let k = 0;
    for (const { members } of ordered) {
      const n = values[members[0]!]!;
      const past = members.length > n;
      if (past) for (const c of members) over.add(c);
      if (members.length === n) edges.push({ d: outline(size, members), kind: "done", order: k++ });
      else if (past || (finish === "loss" && closedShort(size, values, members))) edges.push({ d: outline(size, members), kind: "over", order: 0 });
    }
  }
  return (
    <div ref={boardRef} data-fillomino-tray="" data-finish={finish ?? undefined} className={`fm-tray ${small ? "fm-tray-small" : ""}`}>
      <div
        ref={pointer?.ref}
        {...(pointer ? pointer.handlers : {})}
        data-fillomino-board=""
        className="fm-board grid h-full w-full select-none"
        data-logic2="fillomino"
        style={{
          ...(pointer?.handlers.style ?? {}),
          gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${size}, minmax(0, 1fr))`,
          aspectRatio: "1",
          containerType: "inline-size",
        }}
      >
        {values.map((v, cell) => {
          const r = Math.floor(cell / size);
          const c = cell % size;
          const tone = tones[cell] ?? "entry";
          const wrong = over.has(cell) || tone === "wrong";
          return (
            <div
              key={cell}
              data-cell={cell}
              data-fm-cell={cell}
              data-shade={shade && shade[cell]! >= 0 ? shade[cell] : undefined}
              data-missed={ghosts && !v && ghosts[cell] ? "" : undefined}
              data-size={v ? v : undefined}
              data-given={tone === "given" ? "" : undefined}
              className={`fm-cell flex min-h-0 min-w-0 items-center justify-center ${shade && shade[cell]! >= 0 ? "fillomino-done" : ""} ${wrong ? "fillomino-over" : ""} ${cell === selected ? "fm-selected" : ""}`}
              style={{ "--fm-r": r, "--fm-i": (r + c) % 12 } as CSSProperties}
            >
              {v ? (
                <span
                  className={`fm-num logic2-num leading-none ${tone === "given" ? "fm-given" : "fm-entry"}`}
                  style={{ fontSize: small ? `max(9px, calc(100cqw / ${size} * 0.5))` : `calc(100cqw / ${size} * 0.52)` }}
                >
                  {v}
                </span>
              ) : ghosts && ghosts[cell] ? (
                <span className="fm-num logic2-num fm-ghost leading-none" data-size={ghosts[cell]} style={{ fontSize: `calc(100cqw / ${size} * 0.48)` }}>
                  {ghosts[cell]}
                </span>
              ) : null}
              {linkOf(cell) >= 0 ? (
                <RegionLinkMark
                  link={linkOf(cell)}
                  className="pointer-events-none absolute"
                  style={{ top: "8%", right: "8%", width: `calc(100cqw / ${size} * 0.24)`, height: `calc(100cqw / ${size} * 0.24)`, color: broken?.has(linkOf(cell)) ? "var(--jz-red)" : "var(--jz-bg)" }}
                />
              ) : null}
            </div>
          );
        })}
      </div>
      {edges.length ? (
        <svg aria-hidden="true" className="fm-edges" viewBox={`0 0 ${size} ${size}`} preserveAspectRatio="none">
          {edges.map((e, i) => (
            <path
              key={i}
              d={e.d}
              data-fm-edge={e.kind}
              className={e.kind === "done" ? "fm-edge-done" : "fm-edge-over"}
              style={{ "--fm-k": e.order } as CSSProperties}
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
      ) : null}
    </div>
  );
}

/** Fixed intro example — never randomised: a solved corner and a region being painted. */
const EXAMPLE_GIVENS = [
  3, 0, 1, 0, 0, 0, 4,
  0, 2, 0, 5, 0, 0, 0,
  1, 0, 0, 0, 4, 0, 5,
  0, 6, 0, 3, 0, 0, 0,
  0, 0, 0, 0, 2, 1, 0,
  5, 0, 0, 4, 0, 0, 3,
  0, 0, 0, 0, 0, 1, 0,
];
const EXAMPLE_ENTRIES = [
  0, 3, 0, 4, 4, 4, 0,
  3, 0, 2, 0, 5, 5, 0,
  0, 4, 4, 4, 0, 5, 0,
  0, 0, 6, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0,
];

function IntroExample() {
  const values = EXAMPLE_GIVENS.map((g, c) => g || EXAMPLE_ENTRIES[c]!);
  const tones = EXAMPLE_GIVENS.map((g) => (g ? "given" : "entry")) as Tone[];
  return (
    <div style={{ width: 168 }}>
      <FillominoBoard size={FILLOMINO_SIZE} values={values} tones={tones} small />
    </div>
  );
}

/** The pad's tool: a number to paint (1–9) or the eraser (0). */
const ERASER = 0;

function EraserIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16.2 3.8 21 8.6a1.6 1.6 0 0 1 0 2.3L12.4 19.5H7.6L3 14.9a1.6 1.6 0 0 1 0-2.3L13.9 3.8a1.6 1.6 0 0 1 2.3 0Z" />
      <path d="m9.2 7.6 7.2 7.2" />
      <path d="M12.4 19.5H21" />
    </svg>
  );
}

/** Undo and Reset's drawn icons (the gallery's kit; their own svg keeps the surface adapter from swapping the label). */
function UndoIcon() {
  return (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 4 3 8l4 4M3.5 8H12a5 5 0 0 1 0 10H8" />
    </svg>
  );
}
function ResetIcon() {
  return (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 10a6 6 0 1 1-2-4.5M16 3v4h-4" />
    </svg>
  );
}

/**
 * Number first (3 Nov 2026, display and input only; the answer is encodeFillomino(values) as before): pick a number on
 * the pad (1 at the start; it stays picked) or the eraser, then tap or drag across squares. The first square of a
 * stroke decides it: on an entry already holding the picked number the stroke clears that number from the squares it
 * crosses, otherwise it paints them (givens never change); the eraser clears. Undo takes back a whole stroke, Reset
 * clears every entry (one undoable step). Keys: 1–9 pick a number, 0 / E / Backspace / Delete the eraser, the arrows
 * move a cursor and Enter / Space use the tool on it.
 */
function Stage({ puzzle, locked, onSubmit, onDraftAnswer, stateKey }: PuzzleStageProps) {
  const data: FillominoPuzzleData | null = puzzle.type === "fillomino" ? puzzle : null;
  const size = data?.size ?? FILLOMINO_SIZE;
  const givens = useMemo(() => data?.givens ?? new Array<number>(size * size).fill(0), [data, size]);
  const [entries, setEntries] = useStageState<number[]>(stateKey ?? "fillomino", "fillominoValues", () => new Array<number>(size * size).fill(0));
  // The picked number: the deal's smallest size to start (1 on older stamps).
  const [tool, setTool] = useState<number>(() => fillominoPadSizes(data)[0] ?? 1);
  const [history, setHistory] = useState<number[][]>([]);
  /** The desktop keyboard's cursor (null until an arrow key; a phone never shows it). */
  const [cursor, setCursor] = useState<number | null>(null);
  const submitted = useRef(false);
  /** The entries as last written (several squares can be crossed between renders). */
  const live = useRef(entries);
  live.current = entries;
  const stroke = useRef<{ before: number[]; mode: "paint" | "clear"; value: number; last: number; n?: number } | null>(null);
  const boardRef = useRef<HTMLDivElement | null>(null);
  const fxSeen = useRef<{ done: Set<number>; over: Set<number> } | null>(null);

  const values = useMemo(() => givens.map((g, c) => (g ? g : (entries[c] ?? 0))), [givens, entries]);
  const encoded = encodeFillomino(values);
  const solved = data !== null && fillominoSolved(data, encoded);
  const solving = useSolveFx("fillomino", solved);
  const blanks = givens.filter((g) => !g).length;
  const filled = givens.reduce((n, g, c) => n + (!g && values[c] ? 1 : 0), 0);
  const inFrame = useInFrame();
  const figureShown = useLogicCounter(`Filled ${filled}/${blanks}`);
  const cellEl = (c: number) => boardRef.current?.querySelector<HTMLElement>(`[data-fm-cell="${c}"]`) ?? null;

  // The Logic redesign's feel (14 Dec 2026, the effects kit), after each change: a region newly the right size pops its
  // squares in turn (its gold edge appears), a group newly too big shakes with a low tick (the kit's flicker under
  // reduced motion).
  useEffect(() => {
    const root = boardRef.current;
    const done = fillominoComplete(size, values);
    const over = fillominoOversized(size, values);
    const before = fxSeen.current;
    fxSeen.current = { done, over };
    if (!before || !root) return;
    // Each region newly the right size: its squares bounce and a few sparks fly off its first square. Several at once (a
    // solve, an undo) are left to the board's finish.
    const fresh = fillominoGroups(size, values).cells.filter((m) => m.length === values[m[0]!] && !before.done.has(m[0]!));
    if (fresh.length <= 2)
      fresh.forEach((members) => {
        members.forEach((c, i) => gameFx("tap", cellEl(c), { silent: true, noHaptic: true, delayMs: i * 30 }));
        gameFx("combo", cellEl(Math.min(...members)), { silent: true, noHaptic: true, count: Math.min(members.length, 8) });
      });
    const newOver = [...over].filter((c) => !before.over.has(c));
    if (newOver.length) {
      soundCue("fillomino.over");
      for (const c of newOver) gameFx("wrong", cellEl(c), { silent: true, noHaptic: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [values]);

  // The board's own finish (the Logic redesign, 14 Dec 2026): a win lights every region's gold edge in turn, top to
  // bottom, then sparks fly off the board; at the buzzer the wrong-size regions are ringed red and shake.
  const [finish, setFinish] = useState<FillominoFinish>(null);
  const finishRef = useRef({ size, values });
  finishRef.current = { size, values };
  useBoardFinish({
    win: ({ reduced }) => {
      setFinish("win");
      soundCue("fillomino.goldSweep");
      const { size: n, values: vals } = finishRef.current;
      const regions = fillominoGroups(n, vals).cells.length;
      const sweepMs = Math.min(1_100, 60 * regions);
      if (!reduced) {
        window.setTimeout(() => {
          // Sparks off the four corners and the middle, each burst a little bigger (the kit's combo particles).
          [0, n - 1, Math.floor((n * n) / 2), n * n - n, n * n - 1].forEach((c, i) => gameFx("combo", cellEl(c), { silent: true, noHaptic: true, count: 3 + i, delayMs: i * 90 }));
        }, sweepMs);
      }
      return reduced ? BOARD_FINISH_REDUCED_MS : sweepMs + 700;
    },
    loss: ({ reduced }) => {
      setFinish("loss");
      const { size: n, values: vals } = finishRef.current;
      const wrong = fillominoGroups(n, vals).cells.filter((m) => m.length > vals[m[0]!]! || closedShort(n, vals, m)).flat();
      if (wrong.length) {
        soundCue("fillomino.wrongSize");
        if (!reduced) for (const c of wrong) gameFx("wrong", cellEl(c), { silent: true, noHaptic: true, delayMs: 120 });
      }
      return reduced ? BOARD_FINISH_REDUCED_MS : 900;
    },
  });

  // fillominoRev 2 (the Logic overhaul, 15 Nov 2026): the draft is reported once a stroke ends, so one stroke over
  // wrong squares is one mistake; older stamps report every square as before.
  const strokes = fillominoStrokes(data);
  useEffect(() => {
    if (strokes && stroke.current) return;
    onDraftAnswer?.(encoded);
  }, [encoded, onDraftAnswer, strokes]);

  useEffect(() => {
    if (!data || locked || submitted.current || !solved) return;
    submitted.current = true;
    playCorrect();
    onSubmit(encoded);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [encoded, locked]);

  const active = !locked && data !== null;
  const full = (list: readonly number[]) => givens.map((g, c) => (g ? g : (list[c] ?? 0)));

  /** One square under the stroke's rule; one cue for a change. */
  const apply = (cell: number, mode: "paint" | "clear", value: number) => {
    if (!active || submitted.current || givens[cell]) return;
    const cur = live.current;
    const now = cur[cell] ?? 0;
    const next = mode === "paint" ? value : value === ERASER || now === value ? 0 : now;
    if (next === now) return;
    const list = [...cur];
    list[cell] = next;
    // Sounds (the Logic overhaul, 15 Nov 2026): a region completed plays a chord pitched by its size (1 high, 9 low);
    // otherwise the first square of a stroke a block tap and each later one a tick rising a step a square; a square
    // cleared a soft wipe.
    const s = stroke.current;
    const nth = s ? (s.n = (s.n ?? 0) + 1) : 1;
    if (next) {
      const before = fillominoComplete(size, full(cur)).size;
      const after = fillominoComplete(size, full(list)).size;
      if (after > before) soundCue("fillomino.region", 2 ** ((8 - 2 * (next - 1)) / 12));
      else if (nth > 1) soundCue("fillomino.stroke", 2 ** (Math.min(nth - 2, 12) / 12));
      else soundCue("fillomino.place");
    } else soundCue("fillomino.erase");
    live.current = list;
    setEntries(list);
    // The tile drops in as it is numbered, or taps flat as it is cleared (the kit's fade under reduced motion).
    gameFx(next ? "drop" : "tap", cellEl(cell), { silent: true, noHaptic: true });
  };

  const begin = (cell: number) => {
    const now = givens[cell] ? 0 : (live.current[cell] ?? 0);
    const mode: "paint" | "clear" = tool === ERASER || now === tool ? "clear" : "paint";
    stroke.current = { before: [...live.current], mode, value: tool, last: cell };
    apply(cell, mode, tool);
  };
  const end = () => {
    const s = stroke.current;
    stroke.current = null;
    if (s && s.before.some((v, c) => v !== (live.current[c] ?? 0))) {
      setHistory((h) => [...h, s.before]);
      if (strokes) onDraftAnswer?.(encodeFillomino(full(live.current)));
    }
  };

  const pointer = useGridPointer({
    cols: size,
    rows: size,
    onCell: active
      ? (cell) => {
          const s = stroke.current;
          if (!s) return begin(cell);
          if (cell === s.last) return;
          s.last = cell;
          apply(cell, s.mode, s.value);
        }
      : undefined,
    onRelease: end,
  });

  const canUndo = active && history.length > 0;
  const anyEntry = entries.some((v, c) => v && !givens[c]);
  const undo = () => {
    if (!canUndo || submitted.current) return;
    soundCue("fillomino.undo");
    const prev = history[history.length - 1]!;
    setHistory((h) => h.slice(0, -1));
    live.current = prev;
    setEntries(prev);
  };
  const reset = () => {
    if (!active || submitted.current || !anyEntry) return;
    soundCue("fillomino.reset");
    setHistory((h) => [...h, [...live.current]]);
    const cleared = new Array<number>(size * size).fill(0);
    live.current = cleared;
    setEntries(cleared);
  };

  // Desktop keys: 1–9 pick a number, 0 / E / Backspace / Delete the eraser; the arrows (WASD) move a cursor and
  // Enter / Space use the tool on it (one stroke, so one undo step).
  useGameKeys((kind, key, event) => {
    if (!data) return false;
    const dir = directionOf(key);
    // fillominoRev 3: only the deal's sizes (the pad's keys); older stamps 1–9.
    const digit = /^[1-9]$/.test(key) && fillominoPadSizes(data).includes(Number(key)) ? Number(key) : null;
    const eraser = key === "0" || key === "e" || key === "E" || key === "Backspace" || key === "Delete";
    const use = key === "Enter" || key === " ";
    const used = dir !== null || digit !== null || eraser || use;
    if (!used || kind !== "down" || locked) return used;
    if (dir) {
      const from = cursor ?? 0;
      let row = Math.floor(from / size);
      let col = from % size;
      if (cursor !== null) {
        if (dir === "up") row = Math.max(0, row - 1);
        else if (dir === "down") row = Math.min(size - 1, row + 1);
        else if (dir === "left") col = Math.max(0, col - 1);
        else col = Math.min(size - 1, col + 1);
      }
      setCursor(row * size + col);
    } else if (digit !== null) setTool(digit);
    else if (eraser) setTool(ERASER);
    else if (cursor !== null && !event.repeat) {
      begin(cursor);
      end();
    }
    return true;
  });

  // Development only (the review frames, scripts/shots/logic-redesign-shots.ts): the deal's answer on the board, worked
  // out from the public half by the shared solver (loaded on demand), without sending it.
  useEffect(() => {
    if (!import.meta.env?.DEV || !data) return;
    const w = window as unknown as { __duelzSolveForShots?: () => void };
    const solve = () => {
      void import("@/lib/duel/agreed/regionsSolve").then(({ solveRegions }) => {
        const found = solveRegions(size, givens, data.links ?? [], 1).solutions[0];
        if (!found) return;
        submitted.current = true;
        const list = found.map((v, c) => (givens[c] ? 0 : v));
        live.current = list;
        setEntries(list);
      });
    };
    w.__duelzSolveForShots = solve;
    return () => {
      if (w.__duelzSolveForShots === solve) delete w.__duelzSolveForShots;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  if (!data) return null;
  const tones = givens.map((g) => (g ? "given" : "entry")) as Tone[];
  // The loss banner's line: the wrong-size regions if any, else the squares still empty (no answer is on the phone).
  const wrongRegions = finish === "loss" ? fillominoGroups(size, values).cells.filter((m) => m.length > values[m[0]!]! || closedShort(size, values, m)).length : 0;
  const empty = blanks - filled;
  const lossLine = wrongRegions
    ? `${wrongRegions} ${wrongRegions === 1 ? "region" : "regions"} the wrong size`
    : `${empty} ${empty === 1 ? "square" : "squares"} still empty`;
  // fillominoRev 3 (the Logic redesign): the pad holds only the deal's sizes, in one row with the eraser; older stamps
  // keep 1–9 in two rows of five.
  const pad = fillominoPadSizes(data);
  const everySize = fillominoEverySizeGiven(data);
  const oneRow = pad.length + 1 <= 8;
  const keyLook = (on: boolean) => `fm-key press tap-target min-w-0 rounded-lg border px-0 py-0 font-display font-bold disabled:opacity-40 ${on ? "fm-key-on" : ""}`;

  return (
    <div data-logic-stage="fillomino" data-logic-solved={solving ? "" : undefined} data-stage-column="3" className="relative flex min-h-0 flex-1 flex-col gap-3">
      <span aria-hidden="true" className="logic-calm-glow" />
      <div data-game-arena="logic" className="fm-arena px-3">
        {inFrame ? null : (
          <p className="logic-status font-mono text-xs uppercase tracking-widest text-muted-foreground">
            filled <span className="text-primary">{filled}</span> / {blanks}
          </p>
        )}
        <div className="logic-square fillomino-frame relative">
          <FillominoBoard
            size={size}
            values={values}
            tones={tones}
            selected={locked ? null : cursor}
            pointer={pointer}
            finish={finish}
            links={data.links}
            boardRef={(el) => {
              boardRef.current = el;
            }}
          />
          {finish ? (
            <div className="fm-banner" data-kind={finish} aria-hidden="true">
              {finish === "win" ? "Every region set" : "Time"}
              {finish === "loss" ? <small>{lossLine}</small> : null}
            </div>
          ) : null}
        </div>
        {inFrame && !figureShown ? <LiveSummary inArena className="logic-status" items={[<SummaryItem key="filled" label="Filled" value={`${filled} / ${blanks}`} />]} /> : null}
      </div>
      {data.links ? <RegionLinkRow puzzle={data} values={values} /> : null}
      <div
        data-game-controls="numbers"
        data-fm-pad={oneRow ? "row" : "two"}
        className="fillomino-pad fm-pad grid shrink-0 gap-1.5"
        style={{ gridTemplateColumns: `repeat(${oneRow ? pad.length + 1 : 5}, minmax(0, 1fr))` }}
      >
        {pad.map((digit) => (
          <button
            key={digit}
            type="button"
            data-fillomino-tool={digit}
            data-size={digit}
            aria-pressed={tool === digit}
            onClick={() => {
              soundCue("fillomino.pick");
              setTool(digit);
            }}
            disabled={locked}
            className={keyLook(tool === digit)}
          >
            {digit}
          </button>
        ))}
        <button
          type="button"
          data-fillomino-tool="eraser"
          aria-label="Eraser"
          aria-pressed={tool === ERASER}
          onClick={() => {
            soundCue("fillomino.pick");
            setTool(ERASER);
          }}
          disabled={locked}
          className={`${keyLook(tool === ERASER)} flex items-center justify-center`}
        >
          <EraserIcon />
        </button>
      </div>
      <div data-game-controls="actions" data-logic2-actions="" className="fillomino-actions flex shrink-0 gap-3">
        <Button
          variant="outline"
          type="button"
          disabled={!canUndo}
          onClick={undo}
          className="fm-action h-11 flex-1"
        >
          <UndoIcon />
          Undo
          {/* fillominoRev 4: what an Undo costs, said on the button (docs/gameplay/shared-puzzle-rules.md). */}
          {usesRegionsAgreed(data) ? (
            <span className="text-xs font-normal" data-undo-cost="">
              free
            </span>
          ) : null}
        </Button>
        <Button
          variant="outline"
          type="button"
          disabled={!active || !anyEntry}
          onClick={reset}
          className="fm-action h-11 flex-1"
        >
          <ResetIcon />
          Reset
        </Button>
      </div>
    </div>
  );
}

/** Stage 12's puzzle finish: what an answer achieved, in plain words (display only; src/lib/finish/achieved.ts). */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "fillomino") return null;
  // The reveal's tally of squares right; the public half (no solution) counts the squares filled.
  const mine = decodeFillomino(answer, puzzle);
  const blanks = puzzle.givens.filter((g) => !g).length;
  const solved = fillominoSolved(puzzle, answer);
  const solution = puzzle.solution;
  if (Array.isArray(solution) && solution.length === puzzle.size * puzzle.size) {
    const right = puzzle.givens.filter((g, c) => !g && mine[c] && mine[c] === solution[c]).length;
    return count(solved ? blanks : right, blanks, "squares right", { one: "square right" });
  }
  const filled = puzzle.givens.filter((g, c) => !g && mine[c]).length;
  return count(solved ? blanks : filled, blanks, "squares filled", { one: "square filled" });
}

function Reveal({ puzzle, myAnswer, myCorrect, myExtra }: PuzzleRevealProps) {
  if (puzzle.type !== "fillomino") return null;
  const hasSolution = Array.isArray(puzzle.solution) && puzzle.solution.length === puzzle.size * puzzle.size;
  const solution = hasSolution ? puzzle.solution! : puzzle.givens;
  const mine = decodeFillomino(myAnswer ?? "", puzzle);
  const solTones = puzzle.givens.map((g) => (g ? "given" : "entry")) as Tone[];
  const myTones = mine.map((v, c) => (puzzle.givens[c] ? "given" : hasSolution && v && v !== solution[c] ? "wrong" : "entry")) as Tone[];
  let right = 0;
  let wrong = 0;
  let missed = 0;
  puzzle.givens.forEach((g, c) => {
    if (g) return;
    if (!mine[c]) missed++;
    else if (mine[c] === solution[c]) right++;
    else wrong++;
  });
  const regions = fillominoComplete(puzzle.size, mine);
  const board = (values: readonly number[], tones: Tone[], compare: boolean) => (
    <div className="w-full">
      <FillominoBoard size={puzzle.size} values={values} tones={tones} checks={!compare} links={puzzle.links} ghosts={compare && hasSolution ? solution : undefined} />
    </div>
  );
  const mistakes = extraCount(myExtra, "mistakes");
  return (
    <LogicReveal
      game="fillomino"
      solved={myCorrect}
      hasSolution={hasSolution}
      yours={board(mine, myTones, true)}
      solution={board(solution, solTones, false)}
      tally={{ right, wrong, missed, unit: "squares" }}
      facts={[
        ...(myCorrect ? [] : [{ label: "Squares in finished regions", value: `${regions.size} of ${puzzle.size * puzzle.size}` }]),
        ...(mistakes !== null ? [{ label: usesRegionsAgreed(puzzle) ? "Strokes that broke a rule" : "Mistakes", value: String(mistakes) }] : []),
      ]}
    />
  );
}

export const fillominoPuzzle: PuzzleDefinition = {
  key: "fillomino",
  name: gameDisplayName("fillomino"),
  category: "logic",
  timeLimitMs: FILLOMINO_TIME_MS,
  revealMs: 8_000,
  generate: () => ({ type: "fillomino", fillominoRev: 1, size: FILLOMINO_SIZE, givens: new Array<number>(FILLOMINO_SIZE * FILLOMINO_SIZE).fill(0) }) satisfies FillominoPuzzleData,
  check: (answer, puzzle) => puzzle.type === "fillomino" && fillominoSolved(puzzle, answer),
  revealHeading: "The solution",
  IntroExample,
  Stage,
  Reveal,
  achieved,
};
