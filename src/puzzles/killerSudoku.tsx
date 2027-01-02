import { useLogicCounter } from "./useLogicCounter";
import { useShownState } from "@/lib/duel/stageState";
/**
 * Box Six as Killer Sudoku (the Logic redesign, 14 Dec 2026; `sudokuRev 2`, src/lib/duel/killerSudoku.ts): the 6 × 6 grid
 * with 2 × 3 boxes, outlined cages with their sums, the December 2026 signed look (docs/build-dec-2026). Display and input only; the rules, the deal and the
 * grading live in the shared module and the server. Older stamps (no cages) keep miniSudoku.tsx's board exactly.
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties, type Ref } from "react";

import { decodeSudoku, encodeSudoku } from "@/lib/duel/logic";
import { SUDOKU_CELLS, SUDOKU_COLS } from "@/lib/duel/types";
import {
  killerCageOf,
  killerCageStates,
  killerClashes,
  killerDigitsLeft,
  killerSolved,
  solveKiller,
  type KillerCage,
  type KillerCageState,
  type KillerPuzzle,
} from "@/lib/duel/killerSudoku";
import { directionOf, useGameKeys } from "@/lib/desktop";
import { useNoClockAnswer } from "@/lib/duel/noClockAnswer";
import { gameFx } from "@/lib/fx/kit";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";

import { soundCue, useSolveFx } from "./logicFx";
import { RevealFacts } from "./logicReveal";
import { KillerBox } from "./logicC/KillerBox";
import { LookActions, LookButton, LookStage, useLookEnd } from "./logicC/LookStage";
import type { PuzzleRevealProps, PuzzleStageProps } from "./types";
import "@/polish-logic/killer.css";

const DIGITS = [1, 2, 3, 4, 5, 6];
/** How long Check shows Expert's clashes. */
const CHECK_SHOW_MS = 2_000;

/** `answer`: a digit the player hadn’t got, in the answer shown on the board of a no-clock round. */
export type KillerTone = "given" | "entry" | "wrong" | "missed" | "answer";

/** The win (3.7 s): one cage triggers the next, its digits spring up gold and press back into the glowing page. */
export const KILLER_WIN_MS = 3700;
/** The loss (3.2 s): the reading light leaves the empty squares; the entered digits stay lit. */
export const KILLER_LOSS_MS = 3200;
export const killerRoundEnd = puzzleRoundEnd({ finishMs: { win: KILLER_WIN_MS, loss: KILLER_LOSS_MS }, Box: KillerBox });

/** The board's finish, drawn on it: the cages turning gold one by one, or the light leaving the empty squares. */
export type KillerFinish =
  | { kind: "win" }
  | { kind: "loss"; wrong: ReadonlySet<number>; broken: ReadonlySet<number>; /** The reveal's own board: broken cages in red, no scene. */ marks?: boolean }
  | null;

/* ------------------------------------------------------------------ cage outlines */

/** A cage's top-left square (where its sum's tab sits): the lowest index, so nothing of the cage is above or left of it. */
export function cageAnchor(cage: KillerCage): number {
  return Math.min(...cage.cells);
}

/**
 * A cage's outline, inset `dx` / `dy` (in hundredths of a square's width / height) inside its squares, in a 600 × 600 view: each square's
 * outer side is a segment, ended at the inset corner (convex), carried past the square's edge into the turn (concave) or
 * met halfway by its neighbour's (a straight run).
 */
export function cageOutline(cells: readonly number[], dx = 6.4, dy = 6.4): string {
  const own = new Set(cells);
  const at = (r: number, c: number) => r >= 0 && c >= 0 && r < SUDOKU_COLS && c < SUDOKU_COLS && own.has(r * SUDOKU_COLS + c);
  const out: string[] = [];
  for (const cell of cells) {
    const r = Math.floor(cell / SUDOKU_COLS);
    const c = cell % SUDOKU_COLS;
    const x0 = c * 100;
    const y0 = r * 100;
    const x1 = x0 + 100;
    const y1 = y0 + 100;
    const end = (side: boolean, diag: boolean, edge: number, sign: number, d: number) => (!side ? edge + sign * d : diag ? edge - sign * d : edge);
    if (!at(r - 1, c)) out.push(`M${end(at(r, c - 1), at(r - 1, c - 1), x0, 1, dx)} ${y0 + dy}H${end(at(r, c + 1), at(r - 1, c + 1), x1, -1, dx)}`);
    if (!at(r + 1, c)) out.push(`M${end(at(r, c - 1), at(r + 1, c - 1), x0, 1, dx)} ${y1 - dy}H${end(at(r, c + 1), at(r + 1, c + 1), x1, -1, dx)}`);
    if (!at(r, c - 1)) out.push(`M${x0 + dx} ${end(at(r - 1, c), at(r - 1, c - 1), y0, 1, dy)}V${end(at(r + 1, c), at(r + 1, c - 1), y1, -1, dy)}`);
    if (!at(r, c + 1)) out.push(`M${x1 - dx} ${end(at(r - 1, c), at(r - 1, c + 1), y0, 1, dy)}V${end(at(r + 1, c), at(r + 1, c + 1), y1, -1, dy)}`);
  }
  return out.join("");
}

/** How long the wave of gold takes to reach the last cage; each cage's own spring runs about 1.1 s. */
const WIN_SPREAD_MS = 2300;

/** When the win reaches each cage (ms), evenly one after another: the cage of the last digit placed, then the cages whose sums
    stand on its row, then row by row outwards, the nearest first (the signed frames' own order). */
export function killerCageTimes(cages: readonly KillerCage[], from: number | null): number[] {
  const first = Math.max(0, cages.findIndex((cage) => from !== null && cage.cells.includes(from)));
  const start = from ?? (cages[first] ? cageAnchor(cages[first]) : 0);
  const order = cages.map((cage, k) => {
    const at = cageAnchor(cage);
    const rows = Math.abs(Math.floor(at / SUDOKU_COLS) - Math.floor(start / SUDOKU_COLS));
    const cols = Math.abs((at % SUDOKU_COLS) - (start % SUDOKU_COLS));
    return { k, far: k === first ? -1 : rows * SUDOKU_COLS + cols, at };
  });
  order.sort((a, b) => a.far - b.far || a.at - b.at);
  const out = new Array<number>(cages.length).fill(0);
  order.forEach(({ k }, i) => (out[k] = Math.round((i / Math.max(1, cages.length - 1)) * WIN_SPREAD_MS)));
  return out;
}

/* ------------------------------------------------------------------ the board */

export function KillerBoard({
  values,
  tones,
  cages,
  pencil,
  selected,
  onSelect,
  placed,
  clashes,
  states,
  showBroken = false,
  finish = null,
  boardRef,
  small = false,
  tall = false,
}: {
  values: readonly number[];
  tones: readonly KillerTone[];
  cages: readonly KillerCage[];
  pencil?: readonly (readonly number[])[] | undefined;
  selected?: number | null | undefined;
  onSelect?: ((cell: number) => void) | undefined;
  placed?: number | null | undefined;
  /** Squares whose digit repeats in a row, column, box or cage (live clashes, display only). */
  clashes?: ReadonlySet<number> | undefined;
  /** Each cage's live state (its sum greys once the cage is right, red when broken); none on the reveal. */
  states?: readonly KillerCageState[] | undefined;
  /** Mark a broken cage (a repeat, over its sum, or full and wrong) in red while playing (Expert: only after Check). */
  showBroken?: boolean | undefined;
  finish?: KillerFinish | undefined;
  boardRef?: Ref<HTMLDivElement> | undefined;
  small?: boolean | undefined;
  /** Squares taller than wide (every level but Easy): the outlines keep the same gap on both sides. */
  tall?: boolean | undefined;
}) {
  const own = useMemo(() => killerCageOf(cages), [cages]);
  const outlines = useMemo(() => cages.map((cage) => cageOutline(cage.cells, 6.4, tall ? 4.4 : 6.4)), [cages, tall]);
  const win = finish?.kind === "win";
  const times = useMemo(() => (win ? killerCageTimes(cages, placed ?? null) : []), [win, cages, placed]);
  const selectedCage = selected === null || selected === undefined ? -1 : (own[selected] ?? -1);
  const wrongEnd = finish?.kind === "loss" ? finish.wrong : null;
  const brokenEnd = finish?.kind === "loss" && finish.marks ? finish.broken : null;
  const scene = finish && !(finish.kind === "loss" && finish.marks) ? finish.kind : null;

  return (
    <div
      ref={boardRef}
      data-killer-tray=""
      data-finish={finish?.kind}
      data-scene={scene ?? undefined}
      data-one-left={scene === "loss" && !wrongEnd?.size && values.filter((v) => !v).length === 1 ? "" : undefined}
      className={`killer-tray ${small ? "killer-tray-small" : ""}`}
      style={{ containerType: "inline-size" } as CSSProperties}
    >
      <div className="killer-face">
        <div
          className="killer-board grid h-full w-full select-none"
          style={{ gridTemplateColumns: `repeat(${SUDOKU_COLS}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${SUDOKU_COLS}, minmax(0, 1fr))` }}
        >
          {values.map((value, cell) => {
            const row = Math.floor(cell / SUDOKU_COLS);
            const col = cell % SUDOKU_COLS;
            const tone = tones[cell] ?? "entry";
            const marks = pencil?.[cell] ?? [];
            const clash = clashes?.has(cell) ?? false;
            const inCage = selectedCage >= 0 && own[cell] === selectedCage;
            const endWrong = wrongEnd?.has(cell) ?? false;
            return (
              <button
                key={cell}
                type="button"
                disabled={!onSelect}
                onClick={onSelect ? () => onSelect(cell) : undefined}
                data-cell={cell}
                data-killer-cell={cell}
                data-tone={tone}
                data-clash={clash ? "" : undefined}
                data-selected={cell === selected ? "" : undefined}
                data-in-cage={inCage ? "" : undefined}
                data-end-wrong={endWrong ? "" : undefined}
                className="killer-cell relative flex min-h-0 min-w-0 items-center justify-center rounded-md"
                style={win ? ({ "--k-at": `${times[own[cell] ?? 0] ?? 0}ms`, "--k-lean": `${((cell * 7) % 5) * 6 - 12}deg` } as CSSProperties) : undefined}
                aria-label={`Row ${row + 1} column ${col + 1}, ${value ? value : marks.length ? `notes ${marks.join(" ")}` : "empty"}${tone === "given" ? ", given" : tone === "wrong" || endWrong ? ", wrong" : tone === "missed" ? ", missed" : tone === "answer" ? ", the answer" : ""}${clash ? ", clashes" : ""}, cage ${cages[own[cell] ?? 0]?.sum ?? ""}`}
              >
                {value ? (
                  <span key={value} className={`killer-digit ${tone === "given" ? "killer-given" : ""} ${placed === cell ? "killer-pop" : ""}`}>
                    {value}
                  </span>
                ) : marks.length && !scene ? (
                  <span className="killer-marks">
                    {marks.map((digit) => (
                      <span key={digit}>{digit}</span>
                    ))}
                  </span>
                ) : null}
                {scene && value ? (
                  <span aria-hidden="true" className="killer-coin">
                    {scene === "win" ? <i className="killer-rays" /> : null}
                    <span className="killer-disc" data-digit={value} />
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
        <svg aria-hidden="true" className="killer-lines" viewBox="0 0 600 600" preserveAspectRatio="none">
          <path className="killer-thin-line" d="M100 0V600M200 0V600M400 0V600M500 0V600M0 100H600M0 300H600M0 500H600" />
          <path className="killer-box-line" d="M300 0V600M0 200H600M0 400H600" />
          {outlines.map((d, k) => {
            const s = states?.[k];
            // A broken cage shows red even while selected (the mistake comes first).
            const broken = !scene && (brokenEnd?.has(k) || (showBroken && s?.broken));
            const kind = broken ? "broken" : k === selectedCage ? "selected" : s?.right ? "right" : "plain";
            return <path key={k} d={d} className={`killer-cage killer-cage-${kind}`} />;
          })}
          {win
            ? outlines.map((d, k) => (
                <g key={k} className="killer-glow" style={{ "--k-at": `${times[k] ?? 0}ms` } as CSSProperties}>
                  <path d={d} />
                  <path d={d} />
                  <path d={d} />
                </g>
              ))
            : null}
        </svg>
        <div aria-hidden="true" className="killer-tabs">
          {cages.map((cage, k) => {
            const at = cageAnchor(cage);
            const s = states?.[k];
            const broken = !scene && (brokenEnd?.has(k) || (showBroken && s?.broken));
            return (
              <span
                key={k}
                data-cage-tab={k}
                data-right={s?.right ? "" : undefined}
                data-broken={broken ? "" : undefined}
                data-selected={k === selectedCage ? "" : undefined}
                className="killer-tab"
                style={{ "--k-col": at % SUDOKU_COLS, "--k-row": Math.floor(at / SUDOKU_COLS) } as CSSProperties}
              >
                {cage.sum}
              </span>
            );
          })}
        </div>
      </div>
      {scene === "loss" ? (
        <span aria-hidden="true" className="killer-night">
          <i />
        </span>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ the intro still */

/** A fixed example (never randomised): a valid grid, its cages, a few squares filled and the top-left cage selected. */
const EXAMPLE_SOLUTION = [1, 2, 3, 4, 5, 6, 4, 5, 6, 1, 2, 3, 2, 3, 1, 5, 6, 4, 5, 6, 4, 2, 3, 1, 3, 1, 2, 6, 4, 5, 6, 4, 5, 3, 1, 2];
const EXAMPLE_CAGE_CELLS = [
  [0, 1, 6], [2, 3], [4, 5, 11], [7, 8], [9, 10], [12, 18], [13, 14], [15, 16, 17], [19, 20], [21, 22],
  [23, 29, 35], [24, 25], [26, 27], [28, 34], [30, 31], [32, 33],
];
export const EXAMPLE_CAGES: KillerCage[] = EXAMPLE_CAGE_CELLS.map((cells) => ({ cells, sum: cells.reduce((t, c) => t + EXAMPLE_SOLUTION[c]!, 0) }));
const EXAMPLE_GIVEN = new Set([0, 15, 22, 33]);
const EXAMPLE_ENTRY = new Set([1, 2, 3, 16, 17, 21, 26, 27]);

export function KillerIntroExample() {
  const values = EXAMPLE_SOLUTION.map((v, c) => (EXAMPLE_GIVEN.has(c) || EXAMPLE_ENTRY.has(c) ? v : 0));
  const tones = values.map((_, c) => (EXAMPLE_GIVEN.has(c) ? "given" : "entry")) as KillerTone[];
  const states = killerCageStates(values, EXAMPLE_CAGES);
  return (
    <div className="flex flex-col items-center gap-3">
      <p className="text-sm text-muted-foreground">Use 1 to 6 once in every row, column and box.</p>
      <div style={{ width: 168, height: 168 }}>
        <KillerBoard values={values} tones={tones} cages={EXAMPLE_CAGES} selected={6} states={states} small />
      </div>
      <p className="text-xs text-muted-foreground">Each outlined cage adds up to the sum in its corner, with no digit twice.</p>
    </div>
  );
}

/* ------------------------------------------------------------------ the live round */

export function KillerStage({ puzzle, locked, onSubmit, onDraftAnswer, stateKey }: PuzzleStageProps & { puzzle: KillerPuzzle }) {
  const givens = puzzle.givens;
  const cages = puzzle.cages;
  const [entries, setEntries] = useShownState<number[]>(stateKey, "entries", () => new Array(SUDOKU_CELLS).fill(0));
  const [pencil, setPencil] = useShownState<number[][]>(stateKey, "pencil", () => Array.from({ length: SUDOKU_CELLS }, () => [] as number[]));
  const [selected, setSelected] = useShownState<number | null>(stateKey, "selected", null);
  const [pencilMode, setPencilMode] = useShownState(stateKey, "pencilMode", false);
  const [placed, setPlaced] = useShownState<number | null>(stateKey, "placed", null);
  const submitted = useRef(false);
  const boardRef = useRef<HTMLDivElement>(null);
  const own = useMemo(() => killerCageOf(cages), [cages]);

  const grid = useMemo(() => givens.map((given, cell) => (given ? given : (entries[cell] ?? 0))), [givens, entries]);
  useEffect(() => {
    onDraftAnswer?.(encodeSudoku(grid));
  }, [grid, onDraftAnswer]);

  const solved = killerSolved(grid, givens, cages);
  const solving = useSolveFx("sudoku", solved);
  // Easy's board keeps square squares; the others fill the space down to the keys, as signed.
  const square = puzzle.hideUsed === true;
  const filled = grid.filter((v) => v).length;
  useLogicCounter(`Filled ${filled}/${SUDOKU_CELLS}`);
  // Expert (`clashes: "check"`) shows clashes and broken cages only for a moment after Check.
  const onCheck = puzzle.clashes === "check";
  const [checkedAt, setCheckedAt] = useState<number | null>(null);
  const liveClashes = useMemo(() => killerClashes(grid, cages), [grid, cages]);
  const showMistakes = !onCheck || checkedAt !== null;
  const clashes = useMemo(() => (showMistakes ? liveClashes : new Set<number>()), [showMistakes, liveClashes]);
  const states = useMemo(() => killerCageStates(grid, cages), [grid, cages]);
  useEffect(() => {
    if (checkedAt === null) return;
    const t = setTimeout(() => setCheckedAt(null), CHECK_SHOW_MS);
    return () => clearTimeout(t);
  }, [checkedAt]);
  const left = useMemo(() => killerDigitsLeft(grid), [grid]);
  const hideUsed = puzzle.hideUsed === true;
  const clashCount = clashes.size;
  const lastClashes = useRef(0);
  useEffect(() => {
    if (clashCount > lastClashes.current) soundCue("sudoku.clash");
    lastClashes.current = clashCount;
  }, [clashCount]);

  useEffect(() => {
    if (locked || submitted.current || !solved) return;
    submitted.current = true;
    onSubmit(encodeSudoku(grid));
  }, [grid, solved, locked, onSubmit]);

  const end = useLookEnd("sudoku");
  const result = end?.result;
  const finish = useMemo<KillerFinish>(() => {
    if (!result) return null;
    if (result === "win") return { kind: "win" };
    const answer = solveKiller(givens, cages);
    const wrong = new Set<number>();
    grid.forEach((v, c) => {
      if (!givens[c] && v && answer && answer[c] !== v) wrong.add(c);
    });
    return { kind: "loss", wrong, broken: new Set<number>() };
  }, [result, givens, cages, grid]);

  // Development only (the review frames, scripts/shots/logic-redesign-shots.ts): the one grid on the board, worked out
  // from the public half by the shared solver, without sending it.
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const w = window as unknown as { __duelzSolveForShots?: () => void };
    w.__duelzSolveForShots = () => {
      const answer = solveKiller(givens, cages);
      if (!answer) return;
      submitted.current = true;
      setEntries(answer.map((v, c) => (givens[c] ? 0 : v)));
    };
    return () => {
      delete w.__duelzSolveForShots;
    };
  }, [givens, cages]);

  const cellEl = (c: number) => boardRef.current?.querySelector<HTMLElement>(`[data-killer-cell="${c}"]`) ?? null;

  // A spent digit can still be removed from the selected cell or used as a pencil mark.
  const exhausted = (digit: number) =>
    hideUsed && !pencilMode && !left[digit] && (solved || selected === null || entries[selected] !== digit);

  const tapDigit = (digit: number) => {
    if (locked || submitted.current || selected === null || givens[selected] || exhausted(digit)) return;
    if (pencilMode) {
      soundCue("sudoku.pencil");
      setPencil((current) =>
        current.map((marks, cell) => (cell === selected ? (marks.includes(digit) ? marks.filter((v) => v !== digit) : [...marks, digit].sort()) : marks)),
      );
      return;
    }
    if (entries[selected] === digit) {
      // The same digit tapped again takes it off.
      soundCue("sudoku.clear");
      gameFx("tap", cellEl(selected), { silent: true });
      setEntries((current) => current.map((v, c) => (c === selected ? 0 : v)));
      return;
    }
    const at = selected;
    const next = grid.map((v, c) => (c === at ? digit : v));
    setPlaced(at);
    soundCue("sudoku.place");
    const k = own[at] ?? -1;
    const cageBefore = k >= 0 ? killerCageStates(grid, [cages[k]!])[0] : undefined;
    const cageAfter = k >= 0 ? killerCageStates(next, [cages[k]!])[0] : undefined;
    const clash = killerClashes(next, cages).has(at);
    if (showMistakes && (clash || (cageAfter?.broken && !cageBefore?.broken))) {
      // A mistake: the digit shakes (the kit holds it still under reduced motion), its cage's line in red.
      requestAnimationFrame(() => gameFx("wrong", cellEl(at)?.querySelector(".killer-digit"), { silent: true }));
      if (!clash) soundCue("sudoku.cageOver");
    } else {
      requestAnimationFrame(() => gameFx("drop", cellEl(at)?.querySelector(".killer-digit"), { silent: true }));
      if (cageAfter?.right && !cageBefore?.right && !killerSolved(next, givens, cages)) {
        soundCue("sudoku.cageDone");
        requestAnimationFrame(() => gameFx("tap", boardRef.current?.querySelector(`[data-cage-tab="${k}"]`), { silent: true }));
      }
    }
    setEntries((current) => current.map((v, c) => (c === at ? digit : v)));
  };

  const clearCell = () => {
    if (locked || selected === null || givens[selected]) return;
    if (entries[selected] || pencil[selected]?.length) {
      soundCue("sudoku.clear");
      gameFx("tap", cellEl(selected), { silent: true });
    }
    setEntries((current) => current.map((v, c) => (c === selected ? 0 : v)));
    setPencil((current) => current.map((marks, c) => (c === selected ? [] : marks)));
  };

  // Desktop keys: arrows (WASD) move, 1–6 enter that digit, Backspace or Delete clear, P = Pencil.
  useGameKeys((kind, key, event) => {
    const dir = directionOf(key);
    const digit = /^[1-6]$/.test(key) ? Number(key) : null;
    const used = dir !== null || digit !== null || key === "Backspace" || key === "Delete" || key === "p";
    if (!used || kind !== "down" || locked) return used;
    if (dir) {
      const from = selected ?? 0;
      let row = Math.floor(from / SUDOKU_COLS);
      let col = from % SUDOKU_COLS;
      if (selected !== null) {
        if (dir === "up") row = Math.max(0, row - 1);
        else if (dir === "down") row = Math.min(SUDOKU_COLS - 1, row + 1);
        else if (dir === "left") col = Math.max(0, col - 1);
        else col = Math.min(SUDOKU_COLS - 1, col + 1);
      }
      setSelected(row * SUDOKU_COLS + col);
    } else if (digit !== null) {
      if (!event.repeat) tapDigit(digit);
    } else if (key === "p") {
      if (!event.repeat) setPencilMode((current) => !current);
    } else clearCell();
    return true;
  });

  const tones = givens.map((given) => (given ? "given" : "entry")) as KillerTone[];
  const cageNow = selected === null ? -1 : (own[selected] ?? -1);
  const cageState = cageNow >= 0 ? states[cageNow] : undefined;
  const cageSum = cageNow >= 0 ? cages[cageNow]!.sum : 0;
  const cageLeft = cageNow >= 0 ? cages[cageNow]!.cells.length - (cageState?.filled ?? 0) : 0;

  // The answer, once asked for (a no-clock round only): the player's own right digits stay, the rest is grey.
  const answered = useNoClockAnswer("sudoku")?.solution;
  if (answered)
    return (
      <LookStage
        game="sudoku"
        className={square ? "killer-square" : ""}
        easy={square ? { cols: SUDOKU_COLS, rows: SUDOKU_COLS, maxCell: 62, around: [6, 6] } : undefined}
        end={null}
        count={<span>{`Filled\u2002${filled} / ${SUDOKU_CELLS}`}</span>}
        attrs={{ "data-killer": "" }}
        pad={<div aria-hidden="true" className="killer-pad" />}
        actions={<LookActions dock="sudoku" data-game-controls="actions">{null}</LookActions>}
      >
        <KillerBoard
          values={answered}
          tones={answered.map((value, cell) => (givens[cell] ? "given" : entries[cell] === value ? "entry" : "answer"))}
          cages={cages}
          tall={!square}
        />
      </LookStage>
    );

  return (
    <LookStage
      game="sudoku"
      className={square ? "killer-square" : ""}
      easy={square ? { cols: SUDOKU_COLS, rows: SUDOKU_COLS, maxCell: 62, around: [6, 6] } : undefined}
      solved={solving}
      end={end}
      count={
        <>
          <span aria-hidden="true">{cageNow >= 0 ? `Cage\u2002${cageState?.total ?? 0} / ${cageSum}` : `Filled\u2002${filled} / ${SUDOKU_CELLS}`}</span>
          <span className="sr-only" data-hud-pill="cage" aria-live="polite" data-broken={showMistakes && cageState?.broken ? "" : undefined}>
            {cageNow >= 0 && !end ? `This cage ${cageState?.total ?? 0} of ${cageSum}, ${cageLeft} ${cageLeft === 1 ? "square" : "squares"} left` : null}
          </span>
        </>
      }
      attrs={{ "data-killer": "" }}
      pad={
        <div data-game-controls="numbers" className="killer-pad">
          {DIGITS.map((digit) => {
            const usedUp = exhausted(digit);
            return (
              <button
                key={digit}
                type="button"
                onClick={() => tapDigit(digit)}
                disabled={locked || usedUp}
                data-used-up={usedUp ? "" : undefined}
                aria-label={`${digit}, ${left[digit] ?? 0} left`}
                className="logic-sudoku-key killer-key"
              >
                <span className="killer-key-digit">{digit}</span>
                <span className="killer-key-left" aria-hidden="true">
                  {left[digit] ?? 0}
                </span>
              </button>
            );
          })}
        </div>
      }
      actions={
        <LookActions dock="sudoku" data-game-controls="actions">
          <LookButton tone="rose" className="killer-action" on={pencilMode} disabled={locked} onPress={() => setPencilMode((current) => !current)}>
            Pencil
          </LookButton>
          {onCheck ? (
            <LookButton tone="rose"
              className="killer-action"
              attrs={{ "data-sudoku-check": "" }}
              disabled={locked}
              onPress={() => {
                if (locked) return;
                setCheckedAt(Date.now());
                if (liveClashes.size || states.some((s) => s.broken)) gameFx("wrong", boardRef.current, { silent: true });
                else soundCue("sudoku.check");
              }}
            >
              Check
            </LookButton>
          ) : null}
          <LookButton tone="rose" className="killer-action" disabled={locked} onPress={clearCell}>
            Clear
          </LookButton>
        </LookActions>
      }
    >
      <KillerBoard
        values={grid}
        tones={tones}
        cages={cages}
        pencil={pencil}
        selected={selected}
        placed={placed}
        clashes={clashes}
        states={states}
        showBroken={showMistakes}
        finish={finish}
        boardRef={boardRef}
        tall={!square}
        onSelect={locked ? undefined : (cell) => setSelected(cell)}
      />
    </LookStage>
  );
}

/* ------------------------------------------------------------------ the reveal */

/** The reveal's squares: givens as given, right digits as entries, wrong ones as wrong, blanks left empty drawn empty. */
export function killerRevealCells(givens: readonly number[], solution: readonly number[], mine: readonly number[]): { values: number[]; tones: KillerTone[]; correct: number } {
  let correct = 0;
  const tones: KillerTone[] = [];
  const values: number[] = [];
  solution.forEach((value, cell) => {
    if (givens[cell]) {
      tones.push("given");
      values.push(value);
      return;
    }
    const entry = mine[cell] ?? 0;
    if (entry && entry === value) correct += 1;
    tones.push(entry && entry !== value ? "wrong" : "entry");
    values.push(entry);
  });
  return { values, tones, correct };
}

export function KillerReveal({ puzzle, myAnswer }: PuzzleRevealProps & { puzzle: KillerPuzzle }) {
  const solution = puzzle.solution ?? puzzle.givens;
  const mine = decodeSudoku(myAnswer ?? "");
  const blanks = puzzle.givens.filter((given) => !given).length;
  const yours = killerRevealCells(puzzle.givens, solution, mine);
  const wrong = yours.tones.filter((tone) => tone === "wrong").length;
  const empty = puzzle.givens.filter((given, cell) => !given && !(mine[cell] ?? 0)).length;
  const solutionTones = solution.map((value, cell) => (puzzle.givens[cell] ? "given" : (mine[cell] ?? 0) === value ? "entry" : "missed")) as KillerTone[];
  const brokenMine = new Set<number>();
  killerCageStates(yours.values, puzzle.cages).forEach((s, k) => {
    if (s.broken) brokenMine.add(k);
  });
  return (
    <div className="logic-reveal">
      <div className="logic-reveal-board">
        <div className="logic-reveal-pair">
          <div className="logic-reveal-col">
            <span className="logic-reveal-label">Solution</span>
            <div className="logic-square-bare logic-sudoku-frame killer-frame">
              <KillerBoard values={solution} tones={solutionTones} cages={puzzle.cages} small />
            </div>
          </div>
          <div className="logic-reveal-col">
            <span className="logic-reveal-label">Yours</span>
            <div className="logic-square-bare logic-sudoku-frame killer-frame">
              <KillerBoard
                values={yours.values}
                tones={yours.tones}
                cages={puzzle.cages}
                small
                finish={brokenMine.size ? { kind: "loss", marks: true, wrong: new Set<number>(), broken: brokenMine } : null}
              />
            </div>
          </div>
        </div>
      </div>
      <RevealFacts
        items={[
          { label: `Right of ${blanks}`, value: yours.correct, tone: "good" },
          { label: "Wrong", value: wrong, tone: wrong ? "bad" : undefined },
          { label: "Empty", value: empty },
        ]}
      />
    </div>
  );
}
