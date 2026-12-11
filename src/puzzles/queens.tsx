/**
 * Crowns (id `queens`; Logic, 11 Dec 2026; Joe named it): the stage, the reveal and the intro example. NOT REGISTERED yet: the second
 * half wires `queensPuzzle` into the registry once "queens" is a PuzzleType (the props here mirror PuzzleStageProps
 * and PuzzleRevealProps with the puzzle narrowed to QueensPuzzleData).
 *
 * A tap cycles a square: empty → cross (a note) → queen → empty. Queens breaking a rule as the board stands (touching,
 * or one too many in a row, column or region) are marked; the board says nothing about the solution. The round locks
 * in when the rules are met (the solution is unique, so that is the solution).
 */
import { useEffect, useMemo, useRef, useState } from "react";

import {
  QUEENS_CROSS,
  QUEENS_EMPTY,
  QUEENS_INTRO_EXAMPLE,
  QUEENS_QUEEN,
  decodeQueens,
  encodeQueens,
  queensClashes,
  queensOrth,
  queensRulesMet,
  regionCountOf,
  type QueensPuzzleData,
} from "@/lib/duel/queens";

export interface QueensStageProps {
  puzzle: QueensPuzzleData;
  locked: boolean;
  onSubmit: (answer: string) => void;
  onDraftAnswer?: (answer: string) => void;
}

export interface QueensRevealProps {
  puzzle: QueensPuzzleData;
  myAnswer: string | null;
  myCorrect?: boolean;
}

/** A region's fill: one of the player colours, spread round the wheel so neighbours differ. */
export function queensRegionColour(region: number): string {
  return `var(--jz-player-${(region * 7) % 32})`;
}

const NEXT: Record<number, number> = { [QUEENS_EMPTY]: QUEENS_CROSS, [QUEENS_CROSS]: QUEENS_QUEEN, [QUEENS_QUEEN]: QUEENS_EMPTY };

/** The crown drawn for a placed piece (players see crowns; the code calls them queens), in a 100 × 100 box. */
const CROWN = "M18 72 L14 34 L34 50 L50 24 L66 50 L86 34 L82 72 Z M18 78 L82 78 L82 86 L18 86 Z";

function Board({
  puzzle,
  states,
  clashes,
  onTap,
  label,
}: {
  puzzle: QueensPuzzleData;
  states: readonly number[];
  clashes?: ReadonlySet<number>;
  onTap?: (cell: number) => void;
  label: string;
}) {
  const { size, regions } = puzzle;
  const U = 100;
  // Thick lines where two regions meet.
  const walls = useMemo(() => {
    const out: string[] = [];
    for (let cell = 0; cell < size * size; cell++) {
      const r = Math.floor(cell / size);
      const c = cell % size;
      for (const n of queensOrth(size, cell)) {
        if (n < cell || regions[n] === regions[cell]) continue;
        if (n === cell + 1) out.push(`M${(c + 1) * U} ${r * U}V${(r + 1) * U}`);
        else out.push(`M${c * U} ${(r + 1) * U}H${(c + 1) * U}`);
      }
    }
    return out.join("");
  }, [size, regions]);
  return (
    <svg
      viewBox={`-4 -4 ${size * U + 8} ${size * U + 8}`}
      role="grid"
      aria-label={label}
      data-queens-board
      style={{ width: "100%", maxWidth: 520, touchAction: "manipulation", display: "block", margin: "0 auto" }}
    >
      {states.map((s, cell) => {
        const r = Math.floor(cell / size);
        const c = cell % size;
        const clash = clashes?.has(cell);
        return (
          <g
            key={cell}
            role="gridcell"
            aria-label={`Row ${r + 1}, column ${c + 1}: ${s === QUEENS_QUEEN ? "crown" : s === QUEENS_CROSS ? "crossed out" : "empty"}`}
            data-cell={cell}
            onClick={onTap ? () => onTap(cell) : undefined}
            style={{ cursor: onTap ? "pointer" : undefined }}
          >
            <rect x={c * U} y={r * U} width={U} height={U} fill={queensRegionColour(regions[cell]!)} opacity={0.55} />
            <rect x={c * U} y={r * U} width={U} height={U} fill="none" stroke="var(--jz-bg)" strokeOpacity={0.35} strokeWidth={2} />
            {s === QUEENS_CROSS ? (
              <path
                d={`M${c * U + 38} ${r * U + 38}L${c * U + 62} ${r * U + 62}M${c * U + 62} ${r * U + 38}L${c * U + 38} ${r * U + 62}`}
                stroke="var(--jz-text-2)"
                strokeWidth={6}
                strokeLinecap="round"
              />
            ) : null}
            {s === QUEENS_QUEEN ? (
              <path
                d={CROWN}
                transform={`translate(${c * U} ${r * U})`}
                fill={clash ? "var(--jz-red)" : "var(--jz-bg)"}
                data-clash={clash ? "" : undefined}
              />
            ) : null}
          </g>
        );
      })}
      <path d={walls} stroke="var(--jz-bg)" strokeWidth={7} strokeLinecap="square" fill="none" />
      <rect x={0} y={0} width={size * U} height={size * U} fill="none" stroke="var(--jz-bg)" strokeWidth={8} />
    </svg>
  );
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: QueensStageProps) {
  const [states, setStates] = useState<number[]>(() => decodeQueens("", puzzle.size));
  const sent = useRef(false);
  const queens = useMemo(() => states.flatMap((s, c) => (s === QUEENS_QUEEN ? [c] : [])), [states]);
  const clashes = useMemo(() => queensClashes(puzzle, queens), [puzzle, queens]);

  useEffect(() => {
    if (sent.current || locked) return;
    const answer = encodeQueens(states);
    onDraftAnswer?.(answer);
    if (queensRulesMet(puzzle, queens)) {
      sent.current = true;
      onSubmit(answer);
    }
  }, [states, queens, puzzle, locked, onSubmit, onDraftAnswer]);

  const tap = (cell: number) => {
    if (locked || sent.current) return;
    setStates((cur) => cur.map((s, i) => (i === cell ? NEXT[s]! : s)));
  };
  const need = puzzle.size * puzzle.perLine;
  return (
    <div data-queens-stage style={{ display: "grid", gap: 12 }}>
      <Board puzzle={puzzle} states={states} clashes={clashes} onTap={tap} label="Crowns board" />
      <p style={{ textAlign: "center", margin: 0 }} aria-live="polite">
        {queens.length}/{need} {need === 1 ? "crown" : "crowns"}
      </p>
    </div>
  );
}

function Reveal({ puzzle, myAnswer }: QueensRevealProps) {
  const [show, setShow] = useState<"yours" | "solution">("yours");
  const mine = decodeQueens(myAnswer ?? "", puzzle.size);
  const solution = useMemo(() => {
    const s = new Array<number>(puzzle.size * puzzle.size).fill(QUEENS_EMPTY);
    for (const c of puzzle.solution ?? []) s[c] = QUEENS_QUEEN;
    return s;
  }, [puzzle]);
  const off = useMemo(() => {
    const sol = new Set(puzzle.solution ?? []);
    return new Set(mine.flatMap((s, c) => (s === QUEENS_QUEEN && !sol.has(c) ? [c] : [])));
  }, [mine, puzzle]);
  return (
    <div data-queens-reveal style={{ display: "grid", gap: 8 }}>
      <div role="tablist" style={{ display: "flex", gap: 8, justifyContent: "center" }}>
        <button type="button" role="tab" aria-selected={show === "yours"} onClick={() => setShow("yours")}>
          Yours
        </button>
        <button type="button" role="tab" aria-selected={show === "solution"} onClick={() => setShow("solution")}>
          Solution
        </button>
      </div>
      {show === "yours" ? (
        <Board puzzle={puzzle} states={mine.map((s) => (s === QUEENS_CROSS ? QUEENS_EMPTY : s))} clashes={off} label="Your board" />
      ) : (
        <Board puzzle={puzzle} states={solution} label="The solution" />
      )}
    </div>
  );
}

/** The intro's still: the example board with its solution. */
export function QueensIntroExample() {
  const states = useMemo(() => {
    const s = new Array<number>(QUEENS_INTRO_EXAMPLE.size ** 2).fill(QUEENS_EMPTY);
    for (const c of QUEENS_INTRO_EXAMPLE.solution ?? []) s[c] = QUEENS_QUEEN;
    return s;
  }, []);
  return <Board puzzle={QUEENS_INTRO_EXAMPLE} states={states} label="An example board, solved" />;
}

/** Everything the second half registers (with `type`, name, category "logic", clock and instructions from the catalogue). */
export const queensPuzzle = {
  Stage,
  Reveal,
  IntroExample: QueensIntroExample,
  regionCount: regionCountOf,
};
