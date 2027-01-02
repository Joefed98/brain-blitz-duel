/**
 * Crowns (id `queens`; Logic, 11 Dec 2026; Joe named it): the stage, the reveal and the intro example, in the signed look
 * of December 2026 (docs/build-dec-2026/; logicB/).
 *
 * A tap cycles a square: empty → cross (a note) → crown → empty. Crowns breaking a rule as the board stands (touching,
 * or one too many in a row, column or region) are marked red; the board says nothing about the solution. The round locks
 * in when the rules are met (the solution is unique, so that is the solution).
 *
 * On queensRev 2 (22 Dec 2026, agreed/queens.ts) a line above the buttons shows the quota, then the tapped square's row,
 * column and region counts, and Pattern switches on the high-contrast region borders. Presentation only.
 */
import { sameLockedBoard } from "./sameLockedBoard";
import { memo, useEffect, useMemo, useRef, useState } from "react";

import {
  QUEENS_CROSS,
  QUEENS_EMPTY,
  QUEENS_INTRO_EXAMPLE,
  QUEENS_LEVEL_RULES,
  QUEENS_QUEEN,
  decodeQueens,
  encodeQueens,
  queensClashes,
  queensLevelOf,
  queensRulesMet,
  queensSolved,
  regionCountOf,
  type QueensPuzzleData,
} from "@/lib/duel/queens";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { useShownState, useShownValue, useStageState } from "@/lib/duel/stageState";
import { useGameKeys } from "@/lib/desktop";
import { playCorrect } from "@/lib/sound";
import { soundCue } from "@/lib/fx/soundCues";
import { queensCounts, usesQueensAgreed } from "@/lib/duel/agreed/queens";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";
import { LogicReveal, extraCount, tallySets } from "./logic2Reveal";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { countWord } from "./logicB/boxParts";
import { CROWN_BAND, CROWN_BODY, CROWN_GLEAM, CROWN_GOLD, CROWN_PEARLS, CROWN_STRIP } from "./logicB/crownArt";
import { paintCourt } from "./logicB/crownScene";
import { LbButton, LbStage } from "./logicB/kit";
import { CROWN_DROP, crownWidth, CrownsBox, crownsFinish, type CrownsEnd, QUEENS_FINISH_MS, useCrownsEnd } from "./logicB/queensEnd";
import "./logicB/queens.css";

/** A region's lit colour class (ten, one a region: a board has at most ten regions). */
export function queensRegionClass(region: number): string {
  return `cr-r${region % 10}`;
}

const NEXT: Record<number, number> = { [QUEENS_EMPTY]: QUEENS_CROSS, [QUEENS_CROSS]: QUEENS_QUEEN, [QUEENS_QUEEN]: QUEENS_EMPTY };

/** The live board's width (its own units, about a phone's px) and the wall round it. */
const LIVE_WIDTH = 378;
const LIVE_RIM = 1.5;

/** The crown on a square: `size` is pearl to pearl. */
const Crown = memo(function Crown({ x, y, size, tone, ghost = false }: { x: number; y: number; size: number; tone: "gold" | "red"; ghost?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size / 100})`} className={`cr-crown cr-crown-${tone}`} data-crown-tone={tone}>
      {ghost ? (
        <path d={CROWN_BODY + CROWN_BAND} className="cr-ghost" />
      ) : (
        <>
          <path d={CROWN_BODY + CROWN_BAND} transform="translate(1 6)" fill="#281814" opacity={0.4} />
          <path d={CROWN_BODY} className="cr-crown-body" />
          <path d={CROWN_BAND} className="cr-crown-band" />
          <path d={CROWN_STRIP} className="cr-crown-strip" />
          <path d={CROWN_GLEAM} className="cr-gleam" />
          {CROWN_PEARLS.map(([cx, cy]) => (
            <circle key={cx} cx={cx} cy={cy} r={8} fill="url(#cr-pearl)" className="cr-pearl" />
          ))}
        </>
      )}
    </g>
  );
});

/**
 * The board, drawn at `cw` × `ch` px squares with `rim` px round them. Each square is a `[data-cell]` group (the tap
 * target, and the desktop cursor's). The stage, the reveal, the intro and the tile scene draw it.
 */
export function Board({
  puzzle,
  states,
  clashes,
  missed,
  onTap,
  label,
  cw,
  ch,
  rim,
  picked = null,
  strong = false,
  fluid = false,
}: {
  puzzle: Pick<QueensPuzzleData, "size" | "perLine" | "regions">;
  states: readonly number[];
  clashes?: ReadonlySet<number> | undefined;
  /** The reveal's solution squares the player missed (a faint dashed crown). */
  missed?: ReadonlySet<number> | undefined;
  onTap?: ((cell: number) => void) | undefined;
  label: string;
  cw: number;
  ch: number;
  rim: number;
  /** The square tapped last (a white line round it). */
  picked?: number | null;
  /** The optional high-contrast region borders (queensRev 2): a wider wall with a light dash along it. */
  strong?: boolean;
  /** Fills its box (the live stage). */
  fluid?: boolean;
}) {
  const { size: N, regions } = puzzle;
  const bw = N * cw + 2 * rim;
  const bh = N * ch + 2 * rim;
  const c = Math.min(cw, ch);
  const X = (col: number) => rim + col * cw;
  const Y = (r: number) => rim + r * ch;
  const { walls, seams } = useMemo(() => {
    const wall: string[] = [];
    const seam: string[] = [];
    for (let r = 0; r < N; r++)
      for (let col = 0; col < N; col++) {
        const reg = regions[r * N + col];
        if (col + 1 < N) (regions[r * N + col + 1] !== reg ? wall : seam).push(`M${rim + (col + 1) * cw} ${rim + r * ch}V${rim + (r + 1) * ch}`);
        if (r + 1 < N) (regions[(r + 1) * N + col] !== reg ? wall : seam).push(`M${rim + col * cw} ${rim + (r + 1) * ch}H${rim + (col + 1) * cw}`);
      }
    return { walls: wall.join(""), seams: seam.join("") };
  }, [N, regions, cw, ch, rim]);
  const wallW = Math.max(1.6, Math.min(3, c * 0.075));
  const centre = (q: number): [number, number] => [X(q % N) + cw / 2, Y(Math.floor(q / N)) + ch / 2];
  return (
    <svg viewBox={`0 0 ${bw} ${bh}`} {...(fluid ? { width: "100%", height: "100%" } : { width: bw, height: bh })} role="grid" aria-label={label} data-queens-board="" className="cr-board">
      <defs>
        <linearGradient id="cr-light" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="cr-light-top" />
          <stop offset="0.6" className="cr-light-mid" />
          <stop offset="1" className="cr-light-foot" />
        </linearGradient>
        <linearGradient id="cr-gold" gradientUnits="userSpaceOnUse" x1="-46" y1="0" x2="46" y2="0">
          {CROWN_GOLD.map(([at, colour]) => (
            <stop key={at} offset={at} stopColor={colour} />
          ))}
        </linearGradient>
        <radialGradient id="cr-pearl" cx="0.36" cy="0.32" r="0.72">
          <stop offset="0" className="cr-pearl-hi" />
          <stop offset="0.5" className="cr-pearl-mid" />
          <stop offset="1" className="cr-pearl-lo" />
        </radialGradient>
      </defs>
      <rect x={0} y={0} width={bw} height={bh} className="cr-tray" />
      {states.map((s, q) => {
        const r = Math.floor(q / N);
        const col = q % N;
        return (
          <g
            key={q}
            role="gridcell"
            aria-label={`Row ${r + 1}, column ${col + 1}: ${s === QUEENS_QUEEN ? "crown" : s === QUEENS_CROSS ? "crossed out" : "empty"}`}
            data-cell={q}
            className={`cr-sq ${queensRegionClass(regions[q]!)}`}
            onClick={onTap ? () => onTap(q) : undefined}
          >
            <rect x={X(col)} y={Y(r)} width={cw} height={ch} className="cr-face" />
            <rect x={X(col)} y={Y(r)} width={cw} height={ch} fill="url(#cr-light)" />
          </g>
        );
      })}
      <path d={seams} className="cr-seams" />
      <path d={walls} className="cr-walls" strokeWidth={wallW} />
      <rect x={rim / 2} y={rim / 2} width={bw - rim} height={bh - rim} className="cr-walls" strokeWidth={Math.max(wallW, rim)} />
      {strong ? (
        <g data-strong-borders="">
          <path d={walls} className="cr-walls" strokeWidth={wallW + 3} />
          <path d={walls} className="cr-walls-dash" strokeWidth={2} />
        </g>
      ) : null}
      {picked !== null ? <rect x={X(picked % N) + 1.6} y={Y(Math.floor(picked / N)) + 1.6} width={cw - 3.2} height={ch - 3.2} rx={3.6} className="cr-picked" strokeWidth={2.5} /> : null}
      <g pointerEvents="none">
        {states.map((s, q) => {
          const [cx, cy] = centre(q);
          if (s === QUEENS_CROSS) {
            const m = Math.min(3.9, c * 0.113);
            return <path key={q} d={`M${cx - m} ${cy - m}L${cx + m} ${cy + m}M${cx + m} ${cy - m}L${cx - m} ${cy + m}`} className="cr-mark" strokeWidth={Math.min(1.9, c * 0.06)} />;
          }
          if (s !== QUEENS_QUEEN) return missed?.has(q) ? <Crown key={q} x={cx} y={cy + c * CROWN_DROP} size={c * 0.81} tone="gold" ghost /> : null;
          const clash = clashes?.has(q) ?? false;
          return (
            <g key={q} data-crown={q} data-clash={clash ? "" : undefined}>
              {clash ? <circle cx={cx} cy={cy} r={c * 0.45} className="cr-ring" strokeWidth={Math.max(1.6, c * 0.05)} /> : null}
              <Crown x={cx} y={cy + c * CROWN_DROP} size={crownWidth(c)} tone={clash ? "red" : "gold"} />
            </g>
          );
        })}
      </g>
    </svg>
  );
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer, stateKey }: PuzzleStageProps) {
  const data: QueensPuzzleData | null = puzzle.type === "queens" ? puzzle : null;
  const N = data?.size ?? 7;
  const level = data ? queensLevelOf(data) : "normal";
  const [states, setStates] = useStageState<number[]>(stateKey ?? "queens", "queensSquares", () => {
    return decodeQueens("", N);
  });
  const [history, setHistory] = useState<number[][]>([]);
  // The agreed rules: the square tapped last (its row, column and region counts) and the high-contrast borders.
  const [picked, setPicked] = useShownState<number | null>(stateKey, "picked", null);
  const [strong, setStrong] = useShownState(stateKey, "strong", false);
  const submitted = useRef(false);
  const boardRef = useRef<HTMLDivElement | null>(null);

  const crowns = useMemo(() => states.flatMap((s, q) => (s === QUEENS_QUEEN ? [q] : [])), [states]);
  const clashes = useMemo(() => {
    return data ? queensClashes(data, crowns) : new Set<number>();
  }, [data, crowns]);
  const encoded = encodeQueens(states);
  const solved = Boolean(data && queensRulesMet(data, crowns));

  // The signed finish (Dec 2026, logicB/queensEnd.tsx): its own crowns stand on the board from the moment the round ends.
  const end = useCrownsEnd();
  const shown = useRef<CrownsEnd | null>(null);
  shown.current = data ? { n: N, perLine: data.perLine, regions: data.regions, crowns, clashes, last: picked } : null;
  const finish = useMemo(() => crownsFinish(() => shown.current), []);
  useEffect(() => {
    if (end) soundCue(end === "win" ? "queens.win" : "queens.loss");
  }, [end]);

  useEffect(() => {
    if (!data || submitted.current) return;
    onDraftAnswer?.(encoded);
    if (!locked && solved) {
      submitted.current = true;
      playCorrect();
      onSubmit(encoded);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [encoded, locked]);

  const active = !locked && data !== null && !submitted.current;
  const tap = (q: number) => {
    if (!active || !data) return;
    const next = NEXT[states[q] ?? QUEENS_EMPTY]!;
    setPicked(q);
    setHistory((h) => [...h, states]);
    setStates((cur) => cur.map((s, i) => (i === q ? next : s)));
    if (next === QUEENS_QUEEN) soundCue(queensClashes(data, [...crowns, q]).has(q) ? "queens.clash" : "queens.crown");
    else soundCue(next === QUEENS_CROSS ? "queens.cross" : "queens.clear");
  };
  const marked = states.some((s) => s !== QUEENS_EMPTY);
  const canUndo = useShownValue(stateKey, "undo", active && history.length > 0);
  // A move is a crown placed: a cross is a note (docs/gameplay/games/queens.md).
  const boards = [...history, states];
  const moves = useShownValue(stateKey, "moves", boards.slice(1).filter((now, i) => now.some((s, q) => s === QUEENS_QUEEN && boards[i]![q] !== QUEENS_QUEEN)).length);
  const canReset = active && marked;
  const undo = () => {
    if (!canUndo) return;
    soundCue("queens.undo");
    setStates(history[history.length - 1]!);
    setHistory((h) => h.slice(0, -1));
  };
  const reset = () => {
    if (!canReset) return;
    soundCue("queens.reset");
    setHistory((h) => [...h, states]);
    setStates(decodeQueens("", N));
  };
  useGameKeys((k, key, event) => {
    const used = key === "z" || key === "Backspace" || key === "r";
    if (!used || k !== "down" || event.repeat) return used;
    if (key === "r") reset();
    else undo();
    return true;
  });

  if (!data) return null;

  const agreed = usesQueensAgreed(data);
  const each = data.perLine;
  const at = picked === null ? null : queensCounts(data, crowns, picked);
  const quota = at
    ? `Row ${at.row}/${each} · Column ${at.column}/${each} · Region ${at.region}/${each}`
    : `${each} ${each === 1 ? "crown" : "crowns"} in each row, column and region`;
  const cell = LIVE_WIDTH / N;

  return (
    <LbStage
      data-game-controls="actions"
      game="queens"
      count={`${moves} ${moves === 1 ? "move" : "moves"}`}
      scene={paintCourt}
      finish={finish}
      boardRef={boardRef}
      cols={N}
      rows={N}
      side={5.4}
      note={agreed ? quota : undefined}
      attrs={{ "data-level": level, "data-cr-end": end }}
      controls={
        <>
          {agreed ? <LbButton on={strong} aria-pressed={strong} aria-label="Pattern: high-contrast borders" onPress={() => setStrong((on) => !on)}>Pattern</LbButton> : null}
          <LbButton disabled={!canUndo} onPress={undo}>Undo</LbButton>
          <LbButton disabled={!canReset} onPress={reset}>Reset</LbButton>
        </>
      }
    >
      <div ref={boardRef} className="cr-live">
        <Board puzzle={data} states={states} clashes={clashes} onTap={tap} label="Crowns board" strong={strong} picked={picked} cw={cell} ch={cell} rim={LIVE_RIM} fluid />
      </div>
    </LbStage>
  );
}

/** Stage 12's puzzle finish: what an answer achieved, in plain words (display only; src/lib/finish/achieved.ts). */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "queens") return null;
  const mine = decodeQueens(answer, puzzle.size).flatMap((s, q) => (s === QUEENS_QUEEN ? [q] : []));
  const goal = puzzle.size * puzzle.perLine;
  if (puzzle.solution?.length) {
    // Crowns on the solution less crowns off it, as the grader's credit: a crown on every square never reads as right.
    const t = tallySets(mine, puzzle.solution, "crowns");
    return count(queensSolved(puzzle, answer) ? goal : Math.max(0, t.right - t.wrong), goal, "crowns right", { one: "crown right" });
  }
  return count(mine.length, goal, "crowns placed", { one: "crown placed" });
}

function Reveal({ puzzle, myAnswer, myCorrect, myExtra }: PuzzleRevealProps) {
  if (puzzle.type !== "queens") return null;
  const hasSolution = Array.isArray(puzzle.solution) && puzzle.solution.length > 0;
  const sol = new Set(puzzle.solution ?? []);
  // The player's crowns only (their crosses are notes, not shown).
  const mine = decodeQueens(myAnswer ?? "", puzzle.size).map((s) => (s === QUEENS_QUEEN ? QUEENS_QUEEN : QUEENS_EMPTY));
  const myCrowns = mine.flatMap((s, q) => (s === QUEENS_QUEEN ? [q] : []));
  const off = new Set(hasSolution ? myCrowns.filter((q) => !sol.has(q)) : []);
  const missed = new Set(hasSolution ? [...sol].filter((q) => mine[q] !== QUEENS_QUEEN) : []);
  const solution = mine.map((_, q) => (sol.has(q) ? QUEENS_QUEEN : QUEENS_EMPTY));
  const cell = Math.max(24, Math.floor(300 / puzzle.size));
  const board = (states: number[], compare: boolean, label: string) => (
    <div className="cr-reveal-board">
      <Board puzzle={puzzle} states={states} clashes={compare ? off : undefined} missed={compare ? missed : undefined} label={label} cw={cell} ch={cell} rim={5} />
    </div>
  );
  const mistakes = extraCount(myExtra, "mistakes");
  return (
    <LogicReveal
      game="queens"
      solved={myCorrect}
      hasSolution={hasSolution}
      yours={board(mine, true, "Your board")}
      solution={board(solution, false, "The solution")}
      tally={hasSolution ? tallySets(myCrowns, sol, "crowns") : null}
      facts={mistakes !== null ? [{ label: usesQueensAgreed(puzzle) ? "Clashing crowns" : "Wrong crowns", value: String(mistakes) }] : []}
    />
  );
}

/** The intro's still: the example board with its solution. */
export function QueensIntroExample() {
  const states = useMemo(() => {
    const s = new Array<number>(QUEENS_INTRO_EXAMPLE.size ** 2).fill(QUEENS_EMPTY);
    for (const q of QUEENS_INTRO_EXAMPLE.solution ?? []) s[q] = QUEENS_QUEEN;
    return s;
  }, []);
  return (
    <div className="cr-intro" data-queens-example="">
      <Board puzzle={QUEENS_INTRO_EXAMPLE} states={states} label="An example board, solved" cw={48} ch={48} rim={5} />
    </div>
  );
}

export const queensPuzzle: PuzzleDefinition = {
  key: "queens",
  name: gameDisplayName("queens"),
  category: "logic",
  timeLimitMs: QUEENS_LEVEL_RULES.normal.timeLimitMs,
  revealMs: 8_000,
  generate: () => {
    const { solution: _solution, ...pub } = QUEENS_INTRO_EXAMPLE;
    return { ...pub, type: "queens" };
  },
  check: (answer, puzzle) => puzzle.type === "queens" && queensSolved(puzzle, answer),
  revealHeading: "The crowns",
  // The goal says one crown; Expert's board takes two.
  introLine: (puzzle) => (puzzle.type === "queens" && puzzle.perLine === 2 ? "Two crowns in every row, column and region this round." : null),
  IntroExample: QueensIntroExample,
  Stage: memo(Stage, sameLockedBoard),
  Reveal,
  achieved,
  roundEnd: puzzleRoundEnd({
    finishMs: QUEENS_FINISH_MS,
    Box: CrownsBox,
    // The signed line on a win, from the deal's own regions; regions left empty on a loss are not stored, so the reveal's line stands.
    line: ({ correct, puzzle }) => (correct && puzzle.type === "queens" ? `All ${countWord(puzzle.size)} regions crowned.` : null),
  }),
};

/** The board's region count (the reveal and checks). */
export const queensRegionCount = regionCountOf;
