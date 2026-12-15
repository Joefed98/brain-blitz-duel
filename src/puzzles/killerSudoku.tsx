/**
 * Box Six as Killer Sudoku (the Logic redesign, 14 Dec 2026; `sudokuRev 2`, src/lib/duel/killerSudoku.ts): the 6 × 6 grid
 * with 2 × 3 boxes, dashed cages with their sums on tabs, lit tiles. Display and input only; the rules, the deal and the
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
import { gameFx } from "@/lib/fx/kit";
import { prefersReducedMotion } from "@/lib/motion";
import { useFrameProgress } from "@/components/puzzles/batchP/LiveSummary";
import { HudPills } from "@/components/puzzles/HudPills";

import { soundCue, useSolveFx } from "./logicFx";
import { RevealFacts } from "./logicReveal";
import type { PuzzleRevealProps, PuzzleStageProps } from "./types";
import "@/polish-logic/killer.css";

const DIGITS = [1, 2, 3, 4, 5, 6];
/** How long Check shows Expert's clashes. */
const CHECK_SHOW_MS = 2_000;

export type KillerTone = "given" | "entry" | "wrong" | "missed";

/** The board's finish, drawn on it: the cages' sums turning gold one by one, or the wrong squares and broken cages in red. */
export type KillerFinish =
  | { kind: "win"; reduced: boolean }
  | { kind: "loss"; reduced: boolean; wrong: ReadonlySet<number>; broken: ReadonlySet<number>; answer?: readonly number[] | null }
  | null;

/* ------------------------------------------------------------------ cage outlines */

/** A cage's top-left square (where its sum's tab sits): the lowest index, so nothing of the cage is above or left of it. */
export function cageAnchor(cage: KillerCage): number {
  return Math.min(...cage.cells);
}

/**
 * A cage's dashed outline, inset `d` (in hundredths of a square) inside its squares, in a 600 × 600 view: each square's
 * outer side is a segment, ended at the inset corner (convex), carried past the square's edge into the turn (concave) or
 * met halfway by its neighbour's (a straight run).
 */
export function cageOutline(cells: readonly number[], d = 8.5): string {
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
    const end = (side: boolean, diag: boolean, edge: number, sign: number) => (!side ? edge + sign * d : diag ? edge - sign * d : edge);
    if (!at(r - 1, c)) out.push(`M${end(at(r, c - 1), at(r - 1, c - 1), x0, 1)} ${y0 + d}H${end(at(r, c + 1), at(r - 1, c + 1), x1, -1)}`);
    if (!at(r + 1, c)) out.push(`M${end(at(r, c - 1), at(r + 1, c - 1), x0, 1)} ${y1 - d}H${end(at(r, c + 1), at(r + 1, c + 1), x1, -1)}`);
    if (!at(r, c - 1)) out.push(`M${x0 + d} ${end(at(r - 1, c), at(r - 1, c - 1), y0, 1)}V${end(at(r + 1, c), at(r + 1, c - 1), y1, -1)}`);
    if (!at(r, c + 1)) out.push(`M${x1 - d} ${end(at(r - 1, c), at(r - 1, c + 1), y0, 1)}V${end(at(r + 1, c), at(r + 1, c + 1), y1, -1)}`);
  }
  return out.join("");
}

/** The order the win lights the cages' sums: top to bottom, left to right, by the tab's square. */
function cageOrder(cages: readonly KillerCage[]): number[] {
  const order = cages.map((cage, k) => ({ k, at: cageAnchor(cage) })).sort((a, b) => a.at - b.at);
  const rank = new Array<number>(cages.length).fill(0);
  order.forEach(({ k }, i) => (rank[k] = i));
  return rank;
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
  /** Each cage's live state (gold when right, red when broken); none on the reveal and the intro. */
  states?: readonly KillerCageState[] | undefined;
  /** Mark a broken cage (a repeat, over its sum, or full and wrong) in red while playing (Expert: only after Check). */
  showBroken?: boolean | undefined;
  finish?: KillerFinish | undefined;
  boardRef?: Ref<HTMLDivElement> | undefined;
  small?: boolean | undefined;
}) {
  const own = useMemo(() => killerCageOf(cages), [cages]);
  const outlines = useMemo(() => cages.map((cage) => cageOutline(cage.cells)), [cages]);
  const order = useMemo(() => cageOrder(cages), [cages]);
  const selectedCage = selected === null || selected === undefined ? -1 : (own[selected] ?? -1);
  const wrongEnd = finish?.kind === "loss" ? finish.wrong : null;
  const brokenEnd = finish?.kind === "loss" ? finish.broken : null;
  const answerEnd = finish?.kind === "loss" ? (finish.answer ?? null) : null;
  const win = finish?.kind === "win";

  return (
    <div
      ref={boardRef}
      data-killer-tray=""
      data-finish={finish?.kind}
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
            // The loss shows the one grid: faintly in an empty square, small in the corner of a wrong one.
            const faint = !value && answerEnd ? (answerEnd[cell] ?? 0) : 0;
            const fix = endWrong && answerEnd ? (answerEnd[cell] ?? 0) : 0;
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
                style={{ "--k-diag": row + col } as CSSProperties}
                aria-label={`Row ${row + 1} column ${col + 1}, ${value ? value : marks.length ? `notes ${marks.join(" ")}` : "empty"}${tone === "given" ? ", given" : tone === "wrong" || endWrong ? ", wrong" : tone === "missed" ? ", missed" : ""}${clash ? ", clashes" : ""}, cage ${cages[own[cell] ?? 0]?.sum ?? ""}`}
              >
                {value ? (
                  <span key={value} className={`killer-digit ${tone === "given" ? "killer-given" : ""} ${placed === cell ? "killer-pop" : ""}`}>
                    {value}
                  </span>
                ) : faint ? (
                  <span className="killer-digit killer-faint" aria-hidden="true">
                    {faint}
                  </span>
                ) : marks.length ? (
                  <span className="killer-marks">
                    {DIGITS.map((digit) => (
                      <span key={digit}>{marks.includes(digit) ? digit : ""}</span>
                    ))}
                  </span>
                ) : null}
                {fix ? (
                  <span className="killer-fix" aria-hidden="true">
                    {fix}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
        <span aria-hidden="true" className="killer-sheen" />
        <svg aria-hidden="true" className="killer-lines" viewBox="0 0 600 600" preserveAspectRatio="none">
          <path className="killer-thin-line" d="M100 0V600M200 0V600M400 0V600M500 0V600M0 100H600M0 300H600M0 500H600" />
          <path className="killer-box-line" d="M300 0V600M0 200H600M0 400H600" />
          {outlines.map((d, k) => {
            const s = states?.[k];
            // A broken cage shows red even while selected (the mistake comes first); then the teal selection, then gold.
            const broken = brokenEnd?.has(k) || (showBroken && s?.broken);
            const kind = broken ? "broken" : k === selectedCage ? "selected" : s?.right ? "right" : "plain";
            return <path key={k} d={d} className={`killer-cage killer-cage-${kind}`} style={{ "--k-order": order[k] } as CSSProperties} />;
          })}
          {selected !== null && selected !== undefined && !finish ? (
            <rect
              className="killer-ring"
              x={(selected % SUDOKU_COLS) * 100 + 2}
              y={Math.floor(selected / SUDOKU_COLS) * 100 + 2}
              width={96}
              height={96}
              rx={7}
            />
          ) : null}
        </svg>
        <div aria-hidden="true" className="killer-tabs">
          {cages.map((cage, k) => {
            const at = cageAnchor(cage);
            const s = states?.[k];
            const broken = brokenEnd?.has(k) || (showBroken && s?.broken);
            return (
              <span
                key={k}
                data-cage-tab={k}
                data-right={s?.right || win ? "" : undefined}
                data-broken={broken ? "" : undefined}
                data-selected={k === selectedCage ? "" : undefined}
                className="killer-tab"
                style={{ "--k-col": at % SUDOKU_COLS, "--k-row": Math.floor(at / SUDOKU_COLS), "--k-order": order[k] } as CSSProperties}
              >
                {cage.sum}
                <svg className="killer-tick" viewBox="0 0 10 8" aria-hidden="true">
                  <path d="M1 4.2l2.6 2.4L9 1" />
                </svg>
              </span>
            );
          })}
        </div>
      </div>
      {finish && !small ? (
        <div className="killer-banner" data-killer-banner={finish.kind} aria-hidden="true">
          <b>{finish.kind === "win" ? "Solved" : "Out of time"}</b>
          <small>{finish.kind === "win" ? `all ${cages.length} cages add up` : "the answer shown faintly"}</small>
        </div>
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
      <p className="text-xs text-muted-foreground">Each dashed cage adds up to the sum on its tab, with no digit twice.</p>
    </div>
  );
}

/* ------------------------------------------------------------------ the live round */

/** When the win's gold reaches the cage of win order `rank` (ms). */
function goldAt(rank: number): number {
  // killer.css: each tab's gold starts at its order × 450 ms / 16.
  return Math.round((rank * 450) / 16);
}

export function KillerStage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps & { puzzle: KillerPuzzle }) {
  const givens = puzzle.givens;
  const cages = puzzle.cages;
  const [entries, setEntries] = useState<number[]>(() => new Array(SUDOKU_CELLS).fill(0));
  const [pencil, setPencil] = useState<number[][]>(() => Array.from({ length: SUDOKU_CELLS }, () => [] as number[]));
  const [selected, setSelected] = useState<number | null>(null);
  const [pencilMode, setPencilMode] = useState(false);
  const [placed, setPlaced] = useState<number | null>(null);
  const [finish, setFinish] = useState<KillerFinish>(null);
  const submitted = useRef(false);
  const boardRef = useRef<HTMLDivElement>(null);
  const arenaRef = useRef<HTMLDivElement>(null);
  const own = useMemo(() => killerCageOf(cages), [cages]);

  const grid = useMemo(() => givens.map((given, cell) => (given ? given : (entries[cell] ?? 0))), [givens, entries]);
  useEffect(() => {
    onDraftAnswer?.(encodeSudoku(grid));
  }, [grid, onDraftAnswer]);

  const solved = killerSolved(grid, givens, cages);
  const solving = useSolveFx("sudoku", solved);
  const filled = grid.filter((v) => v).length;
  useFrameProgress(filled, SUDOKU_CELLS, "filled");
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

  // The board's own finish (the Logic redesign, 14 Dec 2026), played on top of the frame's default (puzzle-frame-check
  // holds Box Six to it): it follows the frame's mark on this board's arena (lib/frame/boardFinish.ts sets
  // data-board-finished). A win turns the cages' sums gold one by one with sparks off each tab; a loss rings the wrong
  // squares red and outlines every cage whose sum is broken (the one grid, worked out from the public half).
  const finishRef = useRef({ grid, givens, cages });
  finishRef.current = { grid, givens, cages };
  useEffect(() => {
    const arena = arenaRef.current;
    if (!arena || typeof MutationObserver === "undefined") return;
    const play = () => {
      const kind = arena.getAttribute("data-board-finished");
      const root = boardRef.current;
      const { grid: mine, givens: g, cages: cs } = finishRef.current;
      if (!root || (kind !== "win" && kind !== "loss")) return;
      const reduced = prefersReducedMotion();
      if (kind === "win") {
        setFinish({ kind: "win", reduced });
        soundCue("sudoku.cagesGold");
        if (!reduced) {
          const rank = cageOrder(cs);
          cs.forEach((_, k) => gameFx("combo", root.querySelector(`[data-cage-tab="${k}"]`), { silent: true, count: 2, delayMs: goldAt(rank[k]!) }));
        }
        return;
      }
      const answer = solveKiller(g, cs);
      const wrong = new Set<number>();
      mine.forEach((v, c) => {
        if (!g[c] && v && answer && answer[c] !== v) wrong.add(c);
      });
      // A cage is broken when its own sums say so, or when it holds a square the one grid shows wrong.
      const broken = new Set<number>();
      killerCageStates(mine, cs).forEach((s, k) => {
        if (s.broken || cs[k]!.cells.some((c) => wrong.has(c))) broken.add(k);
      });
      setFinish({ kind: "loss", reduced, wrong, broken, answer });
      soundCue("sudoku.cageLost");
    };
    const watch = new MutationObserver(play);
    watch.observe(arena, { attributes: true, attributeFilter: ["data-board-finished"] });
    return () => watch.disconnect();
  }, []);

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
        requestAnimationFrame(() => gameFx("match", boardRef.current?.querySelector(`[data-cage-tab="${k}"]`), { silent: true }));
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

  return (
    <div data-logic-stage="sudoku" data-killer="" data-logic-solved={solving ? "" : undefined} data-stage-column="3" className="relative flex min-h-0 flex-1 flex-col gap-3">
      <span aria-hidden="true" className="logic-calm-glow" />
      <div ref={arenaRef} data-game-arena="logic">
        <HudPills
          testId="killer"
          className="killer-hud"
          items={[
            cageNow >= 0 && !finish
              ? {
                  id: "cage",
                  label: "This cage",
                  value: `${cageState?.total ?? 0} of ${cageSum}, ${cageLeft === 1 ? "1 square left" : `${cageLeft} squares left`}`,
                  tone: showMistakes && cageState?.broken ? "warn" : "gold",
                }
              : null,
          ]}
        />
        <div className="logic-square-bare logic-sudoku-frame killer-frame">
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
            onSelect={locked ? undefined : (cell) => setSelected(cell)}
          />
        </div>
      </div>
      <div data-game-controls="numbers" className="flex shrink-0 flex-col gap-2">
        <div className="killer-pad">
          {DIGITS.map((digit) => {
            const usedUp = exhausted(digit);
            return (
              <button
                key={digit}
                type="button"
                onClick={() => tapDigit(digit)}
                disabled={locked || usedUp}
                data-used-up={usedUp ? "" : undefined}
                aria-hidden={usedUp ? true : undefined}
                aria-label={`${digit}, ${left[digit] ?? 0} left`}
                className="logic-sudoku-key killer-key press tap-target rounded-lg"
              >
                <span className="killer-key-digit">{digit}</span>
                <span className="killer-key-left" aria-hidden="true">
                  {left[digit] ?? 0} left
                </span>
              </button>
            );
          })}
        </div>
        <div className={`killer-actions ${onCheck ? "killer-actions-3" : ""}`}>
          <button
            type="button"
            onClick={() => setPencilMode((current) => !current)}
            disabled={locked}
            data-on={pencilMode ? "" : undefined}
            className="killer-action press tap-target rounded-lg"
          >
            Pencil
          </button>
          {onCheck ? (
            <button
              type="button"
              data-sudoku-check=""
              onClick={() => {
                if (locked) return;
                setCheckedAt(Date.now());
                if (liveClashes.size || states.some((s) => s.broken)) gameFx("wrong", boardRef.current, { silent: true });
                else soundCue("sudoku.check");
              }}
              disabled={locked}
              className="killer-action press tap-target rounded-lg"
            >
              Check
            </button>
          ) : null}
          <button type="button" onClick={clearCell} disabled={locked} className="killer-action press tap-target rounded-lg">
            Clear
          </button>
        </div>
      </div>
    </div>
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
                finish={brokenMine.size ? { kind: "loss", reduced: true, wrong: new Set<number>(), broken: brokenMine } : null}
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
