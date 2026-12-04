import { useEffect, useRef, useState } from "react";

import {
  CW_MAX_ACTIONS,
  compactCodeword,
  codewordTally,
  decodeCodeword,
  encodeCodeword,
  replayCodeword,
  type CwAction,
} from "@/lib/duel/codeword";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { useStageState } from "@/lib/duel/stageState";
import { CODEWORD_TIME_MS, type CodewordPuzzleData } from "@/lib/duel/types";
import { completeFx, fx } from "@/lib/fx";
import { puzzleReject } from "@/lib/fx/puzzleReject";
import { KeypadAction, LetterKeypad } from "@/components/puzzles/LetterKeypad";
import { NO_SCROLL_STYLE, useNoTouchScroll } from "@/components/puzzles/noScroll";
import { useMoveSync } from "@/components/puzzles/useMoveSync";
import { goldFlip, playFinish, useWordFinish, wordCue, type FinishStep } from "@/components/puzzles/wordFinish";
import { effectCue, stagger, wordFx } from "@/components/puzzles/wordFx";

/** The grid's runs of two or more squares (rows, then columns), as square indices (display only: stage 2's glint). */
function codewordRuns(cells: readonly number[], size: number, rows: number = size): number[][] {
  const runs: number[][] = [];
  for (const across of [true, false])
    for (let a = 0; a < (across ? rows : size); a++) {
      let run: number[] = [];
      for (let b = 0; b <= (across ? size : rows); b++) {
        const i = across ? a * size + b : b * size + a;
        if (b < (across ? size : rows) && (cells[i] ?? 0) > 0) run.push(i);
        else {
          if (run.length >= 2) runs.push(run);
          run = [];
        }
      }
    }
  return runs;
}
import { HudPills } from "@/components/puzzles/HudPills";
import "@/polish-word/word-look.css";
import "@/polish-word/cryptogrid.css";
import { BoardPair, RevealKey, RevealNumbers, stageWidth } from "@/components/puzzles/WordReveal";
import { overhaulReveal } from "@/lib/duel/wordOverhaul";
import "@/polish-layout/polish-nov3-word.css";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import type { PuzzleData } from "@/lib/duel/types";
import { count, type Achieved } from "@/lib/finish/achieved";

type CellLook = "plain" | "given" | "selected" | "right" | "wrong";

const CELL: Record<CellLook, string> = {
  plain: "bg-card text-foreground",
  given: "bg-secondary text-primary",
  selected: "bg-primary/25 text-foreground ring-2 ring-inset ring-primary",
  right: "bg-card text-primary",
  wrong: "border-2 border-destructive bg-card text-muted-foreground",
};

/** The numbered grid: black squares, then each white cell's number (corner) and letter. */
export function Grid({
  size,
  rows,
  cells,
  letters,
  look,
  onCell,
  numbers = true,
}: {
  size: number;
  rows?: number | undefined;
  cells: readonly number[];
  /** Letter per number (index n − 1). */
  letters: readonly string[];
  look: (n: number) => CellLook;
  onCell?: ((n: number) => void) | undefined;
  /** Corner numbers (the reveal shows the letters alone). */
  numbers?: boolean;
}) {
  return (
    <div
      className="grid h-full w-full rounded-md bg-background p-0.5"
      style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${rows ?? size}, minmax(0, 1fr))`, gap: 2, containerType: "size" }}
    >
      {cells.map((n, i) =>
        n === 0 ? (
          <div key={i} className="rounded-sm bg-black/80" aria-hidden="true" />
        ) : (
          <div
            key={i}
            data-cw-cell={n}
            data-cw-filled={letters[n - 1] ? "" : undefined}
            data-wa={letters[n - 1] || look(n) === "given" || look(n) === "selected" ? "tile-sm" : "well"}
            data-wa-tone={look(n) === "selected" ? "amber" : look(n) === "wrong" ? "red" : undefined}
            data-wa-ring={look(n) === "selected" ? "" : undefined}
            data-cw-look={look(n)}
            role={onCell ? "button" : undefined}
            aria-label={onCell ? `Number ${n}` : undefined}
            onClick={onCell ? () => onCell(n) : undefined}
            className={`relative flex items-center justify-center rounded-sm font-display font-bold ${CELL[look(n)]}`}
            // 3 Nov 2026: the live stage sets --cw-num-scale (larger clue numbers) and --cw-letter-drop (the letter a
            // touch lower, clear of the number); the intro, reveal and tile scene keep the defaults.
            style={{ fontSize: `calc(100cqw / ${size} * 0.52)`, paddingTop: numbers ? `calc(100cqw / ${size} * var(--cw-letter-drop, 0))` : undefined }}
          >
            {numbers ? (
              <span className="cw-num absolute left-0.5 top-0 font-mono font-normal leading-none text-muted-foreground" style={{ fontSize: `calc(100cqw / ${size} * var(--cw-num-scale, 0.24))` }}>
                {n}
              </span>
            ) : null}
            {letters[n - 1] || " "}
          </div>
        ),
      )}
    </div>
  );
}

/** The key: every number with the letter on it so far. */
function KeyStrip({
  letters,
  given,
  selected,
  onPick,
}: {
  letters: readonly string[];
  given: ReadonlySet<number>;
  selected: number | null;
  onPick?: ((n: number) => void) | undefined;
}) {
  return (
    <div data-arena-part="codeword-key" className="flex w-full shrink-0 justify-center gap-px px-0.5" aria-label="Code key">
      {letters.map((letter, i) => {
        const n = i + 1;
        return (
          <button
            key={n}
            type="button"
            tabIndex={-1}
            onClick={onPick ? () => onPick(n) : undefined}
            disabled={!onPick}
            data-cw-key={n}
            data-cw-key-on={selected === n ? "" : undefined}
            className={`flex min-w-0 flex-1 flex-col items-center justify-center rounded-sm py-0.5 ${selected === n ? "bg-primary/25 ring-1 ring-primary" : "bg-card"}`}
            style={{ maxWidth: 34, touchAction: "manipulation" }}
          >
            {/* Batch W: the clue strip's type a step larger (10px numbers, 16px letters); the note line under it gave up the 4px. */}
            <span className="font-mono text-[10px] leading-none text-muted-foreground">{n}</span>
            <span className={`font-display text-base font-bold leading-tight ${given.has(n) ? "text-primary" : "text-foreground"}`}>{letter || "·"}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Fixed example: CAT across and COW down share C (given as 1); number 2 is selected and gets A. */
function IntroExample() {
  const cells = [1, 2, 3, 4, 0, 0, 5, 0, 0];
  const letters = ["C", "A", "", "", ""];
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="shrink-0" style={{ width: 96, height: 96 }}>
        <Grid size={3} cells={cells} letters={letters} look={(n) => (n === 1 ? "given" : n === 2 ? "selected" : "plain")} />
      </div>
      <p className="max-w-[260px] text-center text-xs text-muted-foreground">
        1 is C. Tap a 2, then A: every 2 becomes A. CA_ across and C__ down: 3 is T, 4 is O, 5 is W.
      </p>
    </div>
  );
}

/**
 * The Word overhaul: the next number after `from` (in the grid's reading order, wrapping round) that is neither given
 * nor filled; null when every number has a letter.
 */
export function codewordNextUnsolved(cells: readonly number[], from: number, given: ReadonlySet<number>, letters: readonly string[]): number | null {
  const open = (n: number) => n > 0 && n !== from && !given.has(n) && !letters[n - 1];
  const at = cells.indexOf(from);
  for (let k = 1; k <= cells.length; k++) {
    const n = cells[(Math.max(0, at) + k) % cells.length]!;
    if (open(n)) return n;
  }
  return null;
}

/** A full grid's status (game review fix, 15 Nov 2026): "wrong" once the server has said this grid is wrong. */
export function codewordFullStatus(checkedWrong: boolean): "wrong" | "checking" {
  return checkedWrong ? "wrong" : "checking";
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer, checkMoves, stateKey }: PuzzleStageProps) {
  const data: CodewordPuzzleData | null = puzzle.type === "codeword" ? puzzle : null;
  const key = stateKey ?? "codeword";
  const [actions, setActions] = useStageState<CwAction[]>(key, "cwActions", () => []);
  const [selected, setSelected] = useStageState<number | null>(key, "cwSelected", () => null);
  const [solved, setSolved] = useStageState<boolean>(key, "cwSolved", () => false);
  const [note, setNote] = useState<string | null>(null);
  // Game review fix (15 Nov 2026): the full grid the server last said is wrong, so the status line shows that state
  // (it fell back to "Checking…" after the 1.2 s note and stayed there).
  const [checkedWrong, setCheckedWrong] = useState<string | null>(null);
  const submitted = useRef(false);
  const root = useRef<HTMLDivElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  useNoTouchScroll(root);

  const numbers = data?.numbers ?? 0;
  const givens = data?.givens ?? [];
  const letters = replayCodeword(numbers, givens, actions);
  const given = new Set(givens.map((g) => g.n));
  const givenLetters = new Set(givens.map((g) => g.letter));
  const encoded = encodeCodeword(actions);
  const complete = numbers > 0 && letters.every(Boolean);

  useEffect(() => {
    onDraftAnswer?.(encoded);
  }, [encoded, onDraftAnswer]);

  const flash = (text: string) => {
    setNote(text);
    window.setTimeout(() => setNote((n) => (n === text ? null : n)), 1200);
  };

  // codewordRev 7: the named runs' cells turn red for 1.6 s (live cells only) with the kit's wrong shake.
  const flashNonWords = (runIndexes: readonly number[]) => {
    const cellEls = gridRef.current?.firstElementChild?.children;
    if (!cellEls || !data) return;
    const runs = codewordRuns(data.cells, data.size, data.rows);
    const cells = [...new Set(runIndexes.flatMap((i) => runs[i] ?? []))];
    for (const i of cells) {
      const el = cellEls[i] as HTMLElement | undefined;
      if (!el) continue;
      el.setAttribute("data-cw-notword", "");
      wordFx("wrong", el, null, { silent: true, noHaptic: true });
      window.setTimeout(() => el.removeAttribute("data-cw-notword"), 1600);
    }
  };

  const latestActions = useRef(actions);
  latestActions.current = actions;
  const sync = useMoveSync(checkMoves, "codeword", (view, sentMoves) => {
    if (sentMoves !== encodeCodeword(latestActions.current)) return;
    if (view.solved) {
      setSolved(true);
      return;
    }
    if (view.complete) {
      setCheckedWrong(sentMoves);
      puzzleReject(gridRef.current, false);
      fx.onWrong();
      effectCue("codeword.wrong");
      // codewordRev 7: the server names the words on the grid that aren't real words; they flash red.
      const named = "nonWords" in view && Array.isArray(view.nonWords) ? view.nonWords : [];
      flash(named.length === 1 ? "Not cracked yet: 1 word isn’t a real word" : named.length > 1 ? `Not cracked yet: ${named.length} words aren’t real words` : "Not cracked yet: a letter is wrong");
      if (named.length) flashNonWords(named);
    }
  });

  // Every number filled: ask the server once for this assignment.
  useEffect(() => {
    if (!complete || solved || locked) return;
    sync(encoded);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [complete, encoded]);

  useEffect(() => {
    if (submitted.current || locked || !solved) return;
    submitted.current = true;
    completeFx("codeword.finish");
    onSubmit(encoded);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [solved, locked]);

  // Cracked: the decoded letters flip across the grid in a diagonal wave (display only).
  useWordFinish(solved, () => {
    wordCue("codeword.finish");
    const size = data?.size ?? 1;
    const cells = gridRef.current?.firstElementChild?.children;
    const step = 640 / Math.max(1, size - 1 + ((data?.rows ?? size) - 1));
    const steps: FinishStep[] = (data?.cells ?? []).flatMap((n, i) =>
      n === 0 ? [] : [{ el: cells?.[i], keyframes: goldFlip("Y"), delay: Math.round((Math.floor(i / size) + (i % size)) * step), duration: 460 }],
    );
    return playFinish(steps);
  });

  if (!data) return null;
  const done = locked || solved || submitted.current;

  const record = (action: CwAction) => {
    setActions((list) => {
      const next = [...list, action];
      // Long histories collapse to the assignment itself; replay gives the same code.
      return next.length > CW_MAX_ACTIONS - 50 ? compactCodeword(replayCodeword(numbers, givens, next), givens) : next;
    });
  };

  const pressLetter = (letter: string) => {
    if (done) return;
    if (selected === null) {
      flash("Tap a square first");
      return;
    }
    if (given.has(selected)) {
      flash("That number is given");
      return;
    }
    if (givenLetters.has(letter)) {
      flash(`${letter} is already given`);
      puzzleReject(root.current?.querySelector(`[data-key="${letter}"]`));
      return;
    }
    if (letters[selected - 1] === letter) return;
    record({ n: selected, letter });
    fx.onPlace();
    // The Word overhaul: after a letter, the selection jumps to the next unsolved number (in grid order).
    const after = replayCodeword(numbers, givens, [...actions, { n: selected, letter }]);
    // Stage 2: the letter ripples out into every square with its number, nearest first, ticks rising; a word the
    // letter completes glints.
    const size = data.size;
    const squares = data.cells.map((n, i) => (n === selected ? i : -1)).filter((i) => i >= 0);
    const first = squares[0] ?? 0;
    const far = (i: number) => Math.abs(Math.floor(i / size) - Math.floor(first / size)) + Math.abs((i % size) - (first % size));
    const ordered = [...squares].sort((a, b) => far(a) - far(b));
    const cellEls = gridRef.current?.firstElementChild?.children;
    effectCue("codeword.ripple");
    stagger(ordered.length, 55, (k) => wordFx("tap", cellEls?.[ordered[k]!], null, { silent: true }));
    const filled = (i: number) => !!after[(data.cells[i] ?? 0) - 1];
    const completed = codewordRuns(data.cells, size, data.rows).filter((run) => run.some((i) => data.cells[i] === selected) && run.every(filled));
    if (completed.length > 0) {
      window.setTimeout(() => {
        effectCue("codeword.word");
        for (const run of completed) stagger(run.length, 35, (k) => wordFx("tap", cellEls?.[run[k]!], null, { silent: true }));
      }, ordered.length * 55 + 60);
    }
    const next = codewordNextUnsolved(data.cells, selected, given, after);
    if (next !== null) {
      setSelected(next);
      effectCue("codeword.jump");
    }
  };

  const clear = () => {
    if (done || selected === null || given.has(selected) || !letters[selected - 1]) return;
    record({ n: selected, letter: null });
  };

  const nextEmpty = () => {
    const order = data.cells.filter((n) => n > 0 && !given.has(n) && !letters[n - 1]);
    if (order.length === 0) return;
    const after = selected === null ? -1 : data.cells.indexOf(selected);
    const pick = data.cells.find((n, i) => i > after && n > 0 && !given.has(n) && !letters[n - 1]) ?? order[0]!;
    setSelected(pick);
  };

  const placed = new Set(letters.filter(Boolean));
  const placedCount = letters.filter((l, i) => !!l && !given.has(i + 1)).length;

  return (
    <div ref={root} data-stage-column="1" data-word-polish="codeword" className="flex min-h-0 flex-1 flex-col items-center gap-1 py-1" style={NO_SCROLL_STYLE}>
      <div data-game-arena="codeword" className="flex min-h-0 w-full flex-1 items-center justify-center" style={{ containerType: "size" }}>
        <div ref={gridRef} style={{ width: data.rows ? `min(100cqw, calc(100cqh * ${data.size} / ${data.rows}), 460px)` : "min(100cqw, 100cqh, 460px)", aspectRatio: data.rows ? `${data.size} / ${data.rows}` : "1 / 1" }}>
          <Grid
            size={data.size}
            rows={data.rows}
            cells={data.cells}
            letters={letters}
            look={(n) => (n === selected ? "selected" : given.has(n) ? "given" : solved ? "right" : "plain")}
            onCell={done ? undefined : (n) => setSelected(n)}
          />
        </div>
      </div>
      <KeyStrip letters={letters} given={given} selected={selected} onPick={done ? undefined : (n) => setSelected(n)} />
      <div data-cw-status="" className="flex h-6 w-full shrink-0 items-center justify-center font-mono text-xs uppercase tracking-widest text-muted-foreground" aria-live="polite">
        {note ? (
          <span className="text-destructive">{note}</span>
        ) : solved ? (
          <span className="text-primary">Cracked it</span>
        ) : complete ? (
          codewordFullStatus(checkedWrong === encoded) === "wrong" ? <span className="text-destructive">A letter is wrong</span> : <span>Checking…</span>
        ) : actions.length > 0 ? (
          // Batch W: the live summary once a letter is placed (counts the grid already shows).
          <HudPills
            testId="codeword"
            items={[
              { id: "placed", label: "Placed", value: placedCount, tone: "gold" },
              { id: "togo", label: "To go", value: Math.max(0, numbers - givens.length - placedCount) },
            ]}
          />
        ) : null /* 3 Nov 2026 (Joe's audit): no on-board hint; the intro's HOW says "Tap a square, then a letter". */}
      </div>
      <LetterKeypad
        keyCue="codeword.key"
        onLetter={pressLetter}
        tone={(letter) => (placed.has(letter) ? "used" : "plain")}
        locked={done}
        keyFontPx={20}
        left={
          <KeypadAction keyCue="codeword.key" label="Clear" fontPx={16} disabled={done || selected === null || given.has(selected) || !letters[(selected ?? 1) - 1]} onPress={clear}>
            Clear
          </KeypadAction>
        }
        right={
          <KeypadAction keyCue="codeword.key" label="Next empty" fontPx={16} disabled={done || complete} onPress={nextEmpty}>
            Next
          </KeypadAction>
        }
      />
    </div>
  );
}

/**
 * The Word overhaul's reveal (codewordRev 6+): the cracked grid and your grid, one at a time and large (the shared
 * Solution / Yours switch). On yours the given letters are gold, right letters dark tiles, wrong letters red and the
 * numbers you never decoded empty; the numbers: letters decoded, wrong letters left standing, and (from the stored
 * grade) the letters the grid showed you were wrong, which cost the clean crack.
 */
function RevealOverhaul({ puzzle, myAnswer, myExtra }: PuzzleRevealProps) {
  if (puzzle.type !== "codeword") return null;
  const solution = puzzle.solution ?? "";
  const mine = replayCodeword(puzzle.numbers, puzzle.givens, decodeCodeword(myAnswer ?? "", puzzle.numbers));
  const tally = codewordTally(mine, solution, puzzle.givens);
  const given = new Set(puzzle.givens.map((g) => g.n));
  const shown = typeof myExtra?.["wrongEntered"] === "number" ? (myExtra["wrongEntered"] as number) : null;
  // G2 (21 Nov 2026): the square board at the stage's width (was min(84vw, 340px)). A level's wider grid (D1: Hard 8 × 7,
  // Expert 9 × 7) keeps its own shape: the height follows its rows.
  const box = { width: stageWidth(420), height: puzzle.rows && puzzle.rows !== puzzle.size ? `calc(${stageWidth(420)} * ${puzzle.rows} / ${puzzle.size})` : stageWidth(420) };
  return (
    <div data-word-reveal="codeword" data-wr-version="overhaul" className="wr">
      <RevealNumbers
        countAfterMs={200}
        items={[
          { id: "decoded", label: "Letters decoded", value: `${tally.correct}/${tally.hidden}`, tone: tally.solved ? "gold" : undefined },
          { id: "wrong", label: "Wrong at the end", value: tally.wrong ?? 0, tone: (tally.wrong ?? 0) > 0 ? "warn" : undefined },
          shown !== null ? { id: "shown", label: "Shown wrong", value: shown, tone: shown > 0 ? "warn" : undefined } : null,
        ]}
      />
      <BoardPair
        solution={
          <div style={box}>
            <Grid size={puzzle.size} rows={puzzle.rows} cells={puzzle.cells} numbers={false} letters={[...solution]} look={(n) => (given.has(n) ? "given" : "right")} />
          </div>
        }
        yours={
          <div style={box}>
            <Grid
              size={puzzle.size}
              rows={puzzle.rows}
              cells={puzzle.cells}
              numbers={false}
              letters={mine}
              look={(n) => (given.has(n) ? "given" : !mine[n - 1] ? "plain" : mine[n - 1] === solution[n - 1] ? "right" : "wrong")}
            />
          </div>
        }
      />
      <RevealKey items={[{ tone: "gold", label: "Given" }, { tone: "black", label: "Right" }, { tone: "red", label: "Wrong" }, { tone: "well", label: "Not decoded" }]} />
    </div>
  );
}

/**
 * Stage 12's shared finish: hidden letters decoded ("14 of 20 letters"), the reveal's own tally. Without the solution
 * (the public half at the buzzer), the hidden letters filled in.
 */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "codeword") return null;
  const mine = replayCodeword(puzzle.numbers, puzzle.givens, decodeCodeword(answer ?? "", puzzle.numbers));
  const given = new Set(puzzle.givens.map((g) => g.n));
  const hidden = puzzle.numbers - given.size;
  // The public half can't tell a right letter from a wrong one: the letters filled, said as such.
  if (!puzzle.solution) return count(mine.filter((l, i) => !!l && !given.has(i + 1)).length, hidden, "letters filled", { one: "letter filled" });
  const tally = codewordTally(mine, puzzle.solution, puzzle.givens);
  return count(tally.correct, tally.hidden, "letters");
}

function Reveal(props: PuzzleRevealProps) {
  if (overhaulReveal(props.puzzle)) return <RevealOverhaul {...props} />;
  return <RevealOlder {...props} />;
}

function RevealOlder({ puzzle, myAnswer, myMsRemaining, timeLimitMs }: PuzzleRevealProps) {
  if (puzzle.type !== "codeword") return null;
  const solution = puzzle.solution ?? "";
  const mine = replayCodeword(puzzle.numbers, puzzle.givens, decodeCodeword(myAnswer ?? "", puzzle.numbers));
  const tally = codewordTally(mine, solution, puzzle.givens);
  const given = new Set(puzzle.givens.map((g) => g.n));
  const elapsed = Math.max(0, timeLimitMs - (myMsRemaining ?? 0));
  return (
    <div data-word-reveal="codeword" className="flex w-full flex-col items-center gap-2">
      <div style={{ width: 264, height: 264 }}>
        <Grid
          size={puzzle.size}
          cells={puzzle.cells}
          numbers={false}
          letters={[...solution]}
          look={(n) => (given.has(n) ? "given" : mine[n - 1] === solution[n - 1] ? "right" : "wrong")}
        />
      </div>
      <p className="font-mono text-base text-primary">
        {tally.solved ? `Cracked · ${(elapsed / 1000).toFixed(1)}s` : `${tally.correct} / ${tally.hidden} letters decoded`}
      </p>
      {!tally.solved ? <p className="text-sm text-muted-foreground">Red squares: letters you missed or got wrong.</p> : null}
    </div>
  );
}

export const codewordPuzzle: PuzzleDefinition = {
  key: "codeword",
  name: gameDisplayName("codeword"),
  category: "word",
  timeLimitMs: CODEWORD_TIME_MS,
  revealMs: 8_000,
  generate: () =>
    ({
      type: "codeword",
      codewordRev: 1,
      size: 3,
      cells: [1, 2, 3, 4, 0, 0, 5, 0, 0],
      numbers: 5,
      givens: [{ n: 1, letter: "C" }],
    }) satisfies CodewordPuzzleData,
  check: (answer, puzzle) => {
    if (puzzle.type !== "codeword") return false;
    const letters = replayCodeword(puzzle.numbers, puzzle.givens, decodeCodeword(answer, puzzle.numbers));
    return codewordTally(letters, puzzle.solution ?? "", puzzle.givens).solved;
  },
  revealHeading: "The cracked grid",
  IntroExample,
  Stage,
  Reveal,
  achieved,
};
