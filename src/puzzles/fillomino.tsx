import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { FillominoBoard, regionDisplay, type Tone } from "@/components/puzzles/fillomino/RegionBoard";
import { RegionBlock } from "@/components/puzzles/fillomino/RegionBlock";
import { RegionHaze, shortDress, useRegionWave, winDress } from "@/components/puzzles/fillomino/RegionFinish";
import { useGridPointer } from "@/components/puzzles/GridDrag";
import { PlayActions, PlayButton, PlayCount } from "@/components/frame/Placement";
import { fillominoLine } from "@/components/puzzles/looksA/lines";
import { useLookFinish } from "@/components/puzzles/looksA/play";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { useStageState } from "@/lib/duel/stageState";
import {
  decodeFillomino,
  encodeFillomino,
  fillominoComplete,
  fillominoSolved,
} from "@/lib/duel/fillomino";
import { FILLOMINO_SIZE, FILLOMINO_TIME_MS, type FillominoPuzzleData } from "@/lib/duel/types";
import { directionOf, useGameKeys } from "@/lib/desktop";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import { playCorrect } from "@/lib/sound";
import { soundCue } from "@/lib/fx/soundCues";
import { gameFx } from "@/lib/fx/kit";
import { LogicReveal, extraCount } from "./logic2Reveal";
import { fillominoStrokes } from "@/lib/duel/logicOverhaul2";
import { fillominoPadSizes } from "@/lib/duel/regionsSizes";
import { FILLOMINO_REV_UNDO, regionUndoDraft, usesRegionsAgreed } from "@/lib/duel/agreed/regions";
import { regionLinkWords } from "./regionLinkMarks";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";

export { FILLOMINO_SHADES, FillominoBoard, fillominoShades } from "@/components/puzzles/fillomino/RegionBoard";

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

/** Boards up to this size keep square squares on the drawn background; bigger ones fill the screen. */
const SQUARE_SIZE = 6;

/** The pad's tool: a number to paint (1–9) or the eraser (0). */
const ERASER = 0;

function EraserIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 29 18" fill="none" stroke="currentColor" strokeWidth="2.4">
      <path d="M9.6 1.7H27.2V16.3H9.6L2.2 9ZM11.6 1.9L23.6 16.1M23.6 1.9L11.6 16.1" />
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
  // Only this exact array was restored. A later stroke can paint the same numbers by hand.
  const restored = useRef<number[] | null>(null);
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
  const encoded = useMemo(() => encodeFillomino(values), [values]);
  const solved = useMemo(() => data !== null && fillominoSolved(data, encoded), [data, encoded]);
  const tones = useMemo(() => givens.map<Tone>((g) => (g ? "given" : "entry")), [givens]);
  const display = useMemo(() => regionDisplay(size, values, data?.links), [size, values, data?.links]);
  const linkWords = useMemo(() => data?.links ? regionLinkWords(data, values, display.group) : "", [data, values, display]);
  const end = useLookFinish("fillomino");
  /** Changes made and still standing: Undo takes one back. Kept with the board, so a reload shows the same count. */
  const [moves, setMoves] = useStageState<number>(stateKey ?? "fillomino", "fillominoMoves", () => 0);
  /** The square numbered last: where the win's wave starts. */
  const lastCell = useRef<number | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  useRegionWave(frameRef, end, size, values, lastCell.current);
  const cellEl = (c: number) => boardRef.current?.querySelector<HTMLElement>(`[data-fm-cell="${c}"]`) ?? null;

  // The Logic redesign's feel (14 Dec 2026, the effects kit), after each change: a region newly the right size pops its
  // squares in turn (its gold edge appears), a group newly too big shakes with a low tick (the kit's flicker under
  // reduced motion).
  useEffect(() => {
    const root = boardRef.current;
    const { done, over, regions } = display;
    const before = fxSeen.current;
    fxSeen.current = { done, over };
    if (!before || !root) return;
    // Each region newly the right size: its squares bounce and a few sparks fly off its first square. Several at once (a
    // solve, an undo) are left to the board's finish.
    const fresh = regions.filter((r) => r.done && !before.done.has(r.members[0]!));
    if (fresh.length <= 2)
      fresh.forEach(({ members }) => {
        members.forEach((c, i) => gameFx("tap", cellEl(c), { silent: true, noHaptic: true, delayMs: i * 30 }));
        gameFx("combo", cellEl(Math.min(...members)), { silent: true, noHaptic: true, count: Math.min(members.length, 8) });
      });
    const newOver = [...over].filter((c) => !before.over.has(c));
    if (newOver.length) {
      soundCue("fillomino.over");
      for (const c of newOver) gameFx("wrong", cellEl(c), { silent: true, noHaptic: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [display]);

  // fillominoRev 2 (the Logic overhaul, 15 Nov 2026): the draft is reported once a stroke ends, so one stroke over
  // wrong squares is one mistake; older stamps report every square as before.
  const strokes = fillominoStrokes(data);
  useEffect(() => {
    if (strokes && stroke.current) return;
    onDraftAnswer?.(entries === restored.current ? regionUndoDraft(encoded) : encoded);
  }, [encoded, entries, onDraftAnswer, strokes]);

  useEffect(() => {
    if (!data || locked || submitted.current || !solved) return;
    submitted.current = true;
    playCorrect();
    onSubmit(encoded);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [encoded, locked]);

  const active = !locked && data !== null && end === null;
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
    lastCell.current = cell;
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
  const lift = () => {
    const s = stroke.current;
    stroke.current = null;
    if (s && s.before.some((v, c) => v !== (live.current[c] ?? 0))) {
      setHistory((h) => [...h, s.before]);
      setMoves((n) => n + 1);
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
    onRelease: lift,
  });

  const canUndo = active && history.length > 0;
  const anyEntry = entries.some((v, c) => v && !givens[c]);
  const undo = () => {
    if (!canUndo || submitted.current) return;
    soundCue("fillomino.undo");
    const prev = history[history.length - 1]!;
    if ((data?.fillominoRev ?? 0) >= FILLOMINO_REV_UNDO) restored.current = prev;
    setHistory((h) => h.slice(0, -1));
    setMoves((n) => Math.max(0, n - 1));
    live.current = prev;
    setEntries(prev);
  };
  const reset = () => {
    if (!active || submitted.current || !anyEntry) return;
    soundCue("fillomino.reset");
    // React may run the updater after Reset has cleared live.current.
    const before = [...live.current];
    setHistory((h) => [...h, before]);
    setMoves((n) => n + 1);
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
      lift();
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
  // fillominoRev 3 (the Logic redesign): the pad holds only the deal's sizes, in one row with the eraser; older stamps
  // keep 1–9 in two rows of five.
  const pad = fillominoPadSizes(data);
  const oneRow = pad.length + 1 <= 8;
  const square = size <= SQUARE_SIZE;
  const moveWords = `${moves} move${moves === 1 ? "" : "s"}`;
  // The loss: shadow falls into the squares still blank, or (none blank) into the regions still the wrong size.
  const short = end && !end.win ? shortSquares(values, display.regions) : null;
  const tool0 = (value: number, label: string, body: ReactNode) => (
    <button
      key={value}
      type="button"
      data-puzzle-label=""
      data-fillomino-tool={value === ERASER ? "eraser" : value}
      aria-label={label}
      aria-pressed={tool === value}
      onClick={() => {
        soundCue("fillomino.pick");
        setTool(value);
      }}
      disabled={!active}
      className="rgn-key"
    >
      <span>{body}</span>
    </button>
  );

  return (
    <div
      data-logic-stage="fillomino"
      data-look-a="fillomino"
      data-square={square ? "" : undefined}
      data-end-lit={end ? "" : undefined}
      data-won={end?.win ? "" : undefined}
      data-stage-column="3"
      className="rgn-stage relative flex min-h-0 flex-1 flex-col"
      style={end?.style}
    >
      <PlayCount>{moveWords}</PlayCount>
      <div data-game-arena="logic" className="rgn-arena relative min-h-0 w-full flex-1">
        <div ref={frameRef} className="rgn-frame fillomino-frame">
          {end?.win ? <RegionHaze size={size} values={values} /> : null}
          <FillominoBoard
            fill
            size={size}
            values={values}
            tones={tones}
            display={display}
            selected={active ? cursor : null}
            pointer={pointer}
            finish={end ? (end.win ? "win" : "loss") : null}
            links={data.links}
            dress={end?.win ? winDress : short ? (c) => (short.has(c) ? shortDress(!values[c]) : null) : undefined}
            boardRef={boardRef}
          />
        </div>
      </div>
      <div
        data-game-controls="numbers"
        data-fm-pad={oneRow ? "row" : "two"}
        className="rgn-pad"
        style={{ gridTemplateColumns: `repeat(${oneRow ? pad.length + 1 : 5}, minmax(0, 1fr))` }}
      >
        {pad.map((digit) => tool0(digit, String(digit), digit))}
        {tool0(ERASER, "Eraser", <EraserIcon />)}
      </div>
      <PlayActions>
        <PlayButton tone="teal" className="la-btn" data-puzzle-label="" disabled={!canUndo} onClick={undo}>
          Undo
        </PlayButton>
        <PlayButton tone="teal" className="la-btn" data-puzzle-label="" disabled={!active || !anyEntry} onClick={reset}>
          Reset
        </PlayButton>
      </PlayActions>
      {data.links ? (
        <p className="sr-only" aria-live="polite">
          {linkWords}
        </p>
      ) : null}
    </div>
  );
}

/** The squares left short when the round ends: the blank ones, or with none blank those of every wrong-size region. */
function shortSquares(values: readonly number[], regions: ReturnType<typeof regionDisplay>["regions"]): Set<number> {
  const blank = values.flatMap((v, c) => (v ? [] : [c]));
  return new Set(blank.length ? blank : regions.flatMap((r) => (r.done ? [] : r.members)));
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
  roundEnd: puzzleRoundEnd({ finishMs: { win: 3_900, loss: 3_200 }, Box: RegionBlock, line: fillominoLine }),
};
