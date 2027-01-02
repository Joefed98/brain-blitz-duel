import { gameDisplayName } from "@/lib/duel/gameNames";
import { solutionProgress } from "@/lib/duel/progressFigures";
import { puzzleReject } from "@/lib/fx/puzzleReject";
import { useEffect, useRef, useState, type CSSProperties } from "react";

import { useGridPointer } from "@/components/puzzles/GridDrag";
import { useStageState } from "@/lib/duel/stageState";
import {
  decodeBulbs,
  countLightUpSolutions,
  cornerLamp,
  encodeBulbs,
  encodeLamps,
  lampCell,
  lampFacing,
  lampRays,
  LAMP_CODE,
  LAMP_FACINGS,
  lightUpHeightOf,
  lightUpStatus,
  lightUpValid,
  LIGHTUP_SIZE,
  orth,
  type LightUpBoard,
} from "@/lib/duel/lightUp";
import { LIGHTUP_TIME_MS, type LightUpPuzzleData } from "@/lib/duel/types";
import { playCorrect } from "@/lib/sound";

import { useSolveFx } from "./logicFx";
import { soundCue } from "@/lib/fx/soundCues";
import { gameFx } from "@/lib/fx/kit";
import { LogicReveal, extraCount, tallySets } from "./logic2Reveal";

import { LbButton, LbStage } from "./logicB/kit";
import { LampBox, lampFinish, LIGHTUP_FINISH_MS } from "./logicB/lightupEnd";
import { paintTown } from "./logicB/townScene";
import "./logicB/lightup.css";
import { useRoundEnd } from "@/lib/roundEnd/moment";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";

/** The live round names the squares still dark once this few are left (the Logic overhaul, 15 Nov 2026). */
export const LIGHTUP_DARK_HINT = 6;

/** 0 empty, 1 bulb, 2 dot (a note: no bulb here); lampRev 1's corner lamps are 3 to 6, by facing (lightUp.ts). */
type Mark = 0 | 1 | 2 | 3 | 4 | 5 | 6;
const CORNER_MARK = 3;
const isLamp = (mark: Mark | undefined) => mark === 1 || (mark ?? 0) >= CORNER_MARK;
/** The lamps on the board, as lightUp.ts writes them (a corner lamp with its facing). */
const lampsOf = (marks: readonly Mark[]) => marks.flatMap((m, cell) => (m === 1 ? [cell] : m >= CORNER_MARK ? [cornerLamp(cell, m - CORNER_MARK)] : []));
/** The marks that show these lamps. */
const marksFor = (lamps: Iterable<number>, cells: number): Mark[] => {
  const out = new Array<Mark>(cells).fill(0);
  for (const lamp of lamps) out[lampCell(lamp)] = (lamp >= LAMP_CODE ? CORNER_MARK + lampFacing(lamp) : 1) as Mark;
  return out;
};
/** The next mark a tap gives: bulb, dot, empty; on a bracket the four facings, dot, empty. */
export function nextLampMark(mark: Mark, bracket: boolean): Mark {
  if (!bracket) return ((mark + 1) % 3) as Mark;
  return mark === 0 ? CORNER_MARK : mark === 2 ? 0 : mark < CORNER_MARK + 3 ? ((mark + 1) as Mark) : 2;
}

type BeamDir = "up" | "down" | "left" | "right";
/** In LAMP_DIRS order. */
const BEAM_OUT: readonly BeamDir[] = ["down", "up", "right", "left"];
const BEAM_BACK: Record<BeamDir, BeamDir> = { up: "down", down: "up", left: "right", right: "left" };

/** Each square's beam halves by direction from its middle, true where two lamps see each other (drawn red). */
function beams(board: LightUpBoard, bulbs: readonly number[]): Map<number, Map<BeamDir, boolean>> {
  const bulbSet = new Set(bulbs.map(lampCell));
  const out = new Map<number, Map<BeamDir, boolean>>();
  const put = (cell: number, dir: BeamDir, red: boolean) => {
    let at = out.get(cell);
    if (!at) out.set(cell, (at = new Map()));
    at.set(dir, red || (at.get(dir) ?? false));
  };
  for (const { dir, cells } of lampRays(board, bulbs)) {
    const ahead = BEAM_OUT[dir]!;
    const hit = cells.findIndex((cell, k) => k > 0 && bulbSet.has(cell));
    const run = hit < 0 ? cells : cells.slice(0, hit + 1);
    run.forEach((cell, k) => {
      if (k > 0) put(cell, BEAM_BACK[ahead], hit > 0);
      if (k < run.length - 1 || (hit < 0 && k > 0)) put(cell, ahead, hit > 0);
    });
  }
  return out;
}

interface BeamPart {
  dir: BeamDir | "row" | "col";
  red: boolean;
  end: string | undefined;
}

/**
 * A square's beams as drawn: two halves in line are one piece ("row", "col"), so no seam shows at its middle. `end`: the
 * sides where the beam stops at this square's own edge.
 */
function beamParts(beam: ReturnType<typeof beams>, cell: number, size: number): BeamPart[] {
  const at = beam.get(cell);
  if (!at) return [];
  const step: Record<BeamDir, number> = { up: -size, down: size, left: -1, right: 1 };
  const stops = (dir: BeamDir) => ((dir === "left" && cell % size === 0) || (dir === "right" && cell % size === size - 1) || !beam.get(cell + step[dir])?.has(BEAM_BACK[dir]) ? [dir] : []);
  return ([["row", "left", "right"], ["col", "up", "down"]] as const).flatMap(([line, a, b]): BeamPart[] => {
    if (at.has(a) && at.has(b) && at.get(a) === at.get(b)) return [{ dir: line, red: at.get(a)!, end: [...stops(a), ...stops(b)].join(" ") || undefined }];
    return [a, b].filter((dir) => at.has(dir)).map((dir) => ({ dir, red: at.get(dir)!, end: stops(dir)[0] }));
  });
}

/**
 * Whether a numbered wall shows its ✓ (Logic review, 15 Nov 2026; display only). A wall with exactly its bulbs ticks as
 * before, except a 0: it has its bulbs from the start, so it ticks only once every open square beside it is lit or
 * dotted (the board used to open with a tick on every 0).
 */
export function lightUpWallTicked(n: number, neighbours: readonly number[], bulbs: ReadonlySet<number>, lit: ReadonlySet<number>, marks: readonly number[], walls: ReadonlySet<number>): boolean {
  if (n < 0) return false;
  const touching = neighbours.filter((x) => bulbs.has(x)).length;
  if (touching !== n) return false;
  if (n > 0) return true;
  return neighbours.every((x) => walls.has(x) || lit.has(x) || marks[x] === 2);
}

/**
 * How brightly each lit square is lit (the Logic overhaul, 15 Nov 2026; display only): 1 under and beside a lamp,
 * fading by 0.17 a square down its row or column to 0.25, the brightest lamp reaching it winning. Light falls across
 * the floor from the bulb instead of every lit square reading the same.
 */
export function lightFalloff(board: LightUpBoard, bulbs: readonly number[]): Map<number, number> {
  const out = new Map<number, number>();
  const put = (cell: number, v: number) => out.set(cell, Math.max(out.get(cell) ?? 0, v));
  for (const bulb of bulbs) put(lampCell(bulb), 1);
  for (const { cells } of lampRays(board, bulbs)) cells.forEach((cell, k) => k > 0 && put(cell, Math.max(0.25, 1 - 0.17 * (k - 1))));
  return out;
}

export function Board({
  board,
  marks,
  wrong,
  small = false,
  pointer,
  spread,
  missed,
}: {
  board: LightUpBoard;
  marks: readonly Mark[];
  /** Bulbs to draw red in the reveal. */
  wrong?: ReadonlySet<number> | undefined;
  small?: boolean;
  pointer?: ReturnType<typeof useGridPointer>;
  /** The lamp just placed, keyed per tap: its light spreads out along the beams. */
  spread?: { cell: number; key: number } | null;
  /** Reveal: the solution's lamps the player didn't place (a faint ghost bulb in a dashed ring). */
  missed?: ReadonlySet<number> | undefined;
}) {
  const { size } = board;
  const height = lightUpHeightOf(board);
  const bulbs = lampsOf(marks);
  const bulbSet = new Set(bulbs.map(lampCell));
  const bracketSet = new Set(board.brackets ?? []);
  const status = lightUpStatus(board, bulbs);
  const beam = beams(board, bulbs);
  const lightAt = lightFalloff(board, bulbs);
  const wallIndex = new Map(board.walls.map((wall, i) => [wall, i]));
  const wallSet = new Set(board.walls);
  // The signed look (Dec 2026, docs/build-dec-2026/; display only): dusk-blue glass squares that turn amber where a lamp
  // reaches, pale beams, gold ball lamps and black numbered walls. Every size in it is a share of one square, so the same
  // board draws the live round, the reveal and the summary. Every data-* attribute the effects and checks read is kept.
  return (
    <div
      ref={pointer?.ref}
      {...(pointer ? pointer.handlers : {})}
      className={`lu relative grid w-full select-none ${small ? "lu-small" : ""}`}
      data-logic2="lightup"
      data-lu=""
      style={{ ...(pointer?.handlers.style ?? {}), "--lu-cols": size, gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` } as CSSProperties}
    >
      {Array.from({ length: size * height }, (_, cell) => {
        const wi = wallIndex.get(cell);
        if (wi !== undefined) {
          const n = board.wallNumbers[wi] ?? -1;
          const touching = orth(cell, size, height).filter((x) => bulbSet.has(x)).length;
          const over = n >= 0 && touching > n;
          const done = lightUpWallTicked(n, orth(cell, size, height), bulbSet, status.lit, marks, wallSet);
          return (
            <div key={cell} className="lu-wall" data-over={over ? "" : undefined} data-met={done ? "" : undefined} data-numbered={n >= 0 ? "" : undefined} data-wall={cell}>
              <i className="lu-face" aria-hidden="true" />
              {n >= 0 && <span className="lu-num">{n}</span>}
              {done ? (
                <svg viewBox="0 0 20 20" className="lu-tick" data-logic2-tick="" role="img" aria-label="Met">
                  <path d="M1.5 10.5 8.5 17.5 18.5 2" fill="none" stroke="currentColor" strokeWidth="3.6" />
                </svg>
              ) : null}
            </div>
          );
        }
        const mark = marks[cell] ?? 0;
        const bad = status.clashing.has(cell) || wrong?.has(cell);
        const lit = status.lit.has(cell);
        const r = Math.floor(cell / size);
        const c = cell % size;
        const from = spread ? { r: Math.floor(spread.cell / size), c: spread.cell % size } : null;
        const reach = from && lit && (from.r === r || from.c === c) ? Math.abs(from.r - r) + Math.abs(from.c - c) : -1;
        return (
          <div
            key={cell}
            className={`lightup-cell ${lit ? "lightup-cell-lit" : ""}`}
            style={lit ? ({ "--logic2-light": lightAt.get(cell) ?? 1 } as CSSProperties) : undefined}
            data-lit={lit ? "" : undefined}
            data-cell={cell}
            data-lamp={isLamp(mark) ? "" : undefined}
            data-missed={missed?.has(cell) && !isLamp(mark) ? "" : undefined}
            data-bracket={bracketSet.has(cell) ? "" : undefined}
          >
            <i className="lu-face" aria-hidden="true" />
            {reach >= 0 && <span key={spread?.key} aria-hidden="true" className="lu-light-in" style={{ animationDelay: `${reach * 40}ms` }} />}
            {beamParts(beam, cell, size).map(({ dir, red, end }) => (
              <span key={dir} className="lu-beam" data-dir={dir} data-end={end} data-red={red ? "" : undefined} aria-hidden="true" />
            ))}
            {bracketSet.has(cell) ? <Bracket facing={mark >= CORNER_MARK ? mark - CORNER_MARK : null} bad={Boolean(bad)} /> : null}
            {isLamp(mark) ? (
              <span className="logic-lamp lu-lamp" data-clash={bad ? "" : undefined} data-bulb={cell} />
            ) : missed?.has(cell) ? (
              <span className="logic-lamp lu-lamp lu-ghost" />
            ) : mark === 2 ? (
              <span className="lu-dot" data-dot={cell} />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

/** lampRev 1: a bracket square's four corner ticks, and on a corner lamp the arrows of the two sides it lights. */
function Bracket({ facing, bad }: { facing: number | null; bad: boolean }) {
  return (
    <svg viewBox="0 0 40 40" className="lu-bracket" data-held={facing === null ? undefined : ""} data-bad={bad ? "" : undefined} data-facing={facing ?? undefined} role="img" aria-label={facing === null ? "Corner lamp square" : `Corner lamp lighting ${LAMP_FACINGS[facing]}`}>
      <path d="M3.9 13V3.9H13M27 3.9H36.1V13M36.1 27V36.1H27M13 36.1H3.9V27" />
      {facing === null ? null : <path transform={`rotate(${facing * 90} 20 20)`} d="M15.8 10.4 20 3.7 24.2 10.4M10.4 15.8 3.7 20 10.4 24.2" />}
    </svg>
  );
}

/** Worked 4×4 example: before (walls, one numbered 1) and after (two bulbs, all lit, the 1 ticked). */
const EXAMPLE: LightUpBoard = { size: 4, walls: [0, 1, 2, 12, 14], wallNumbers: [-1, 1, -1, -1, -1] };

export function LightUpExample() {
  const before: Mark[] = new Array(16).fill(0);
  const after: Mark[] = new Array(16).fill(0);
  after[5] = 1;
  after[11] = 1;
  return (
    <div className="flex w-full flex-col items-center gap-1 py-2">
      <div className="flex items-end justify-center gap-3">
        <div className="flex flex-col items-center gap-1" style={{ width: 112 }}>
          <span className="text-xs uppercase tracking-widest text-muted-foreground">Before</span>
          <div className="lu-box w-full"><Board board={EXAMPLE} marks={before} small /></div>
        </div>
        <span className="pb-10 text-muted-foreground">→</span>
        <div className="flex flex-col items-center gap-1" style={{ width: 112 }}>
          <span className="text-xs uppercase tracking-widest text-muted-foreground">After</span>
          <div className="lu-box w-full"><Board board={EXAMPLE} marks={after} small /></div>
        </div>
      </div>
      <p className="text-center text-xs text-muted-foreground">Two lamps light every square; the 1 has one lamp beside it.</p>
    </div>
  );
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer, stateKey }: PuzzleStageProps) {
  const data: LightUpPuzzleData | null = puzzle.type === "lightup" ? puzzle : null;
  const size = data?.size ?? LIGHTUP_SIZE;
  // 9 rows before the depth revision, 10 on it.
  const height = data ? lightUpHeightOf(data) : size;
  const [marks, setMarks] = useStageState<Mark[]>(stateKey ?? "lightup", "lightUpMarks", () =>
    new Array(size * height).fill(0),
  );
  const [spread, setSpread] = useState<{ cell: number; key: number } | null>(null);
  // The last tap, keyed: its small effect plays once the board has drawn it.
  const [act, setAct] = useState<{ cell: number; next: Mark; key: number } | null>(null);
  /** The marks and the count before each change (a tap, a reset), newest last; device memory only. */
  const [history, setHistory] = useState<{ marks: Mark[]; moves: number }[]>([]);
  /** The count over the board; device memory only. */
  const [moves, setMoves] = useStageState<number>(stateKey ?? "lightup", "lightUpMoves", () => 0);
  const lastCell = useRef(-1);
  const lastLamp = useRef(-1);
  const end = useRoundEnd("lightup");
  const submitted = useRef(false);
  const pressed = useRef(false);
  const boardRef = useRef<HTMLDivElement | null>(null);
  const seen = useRef<{ met: Set<string>; clash: Set<string>; darkNear: boolean } | null>(null);
  // The Logic overhaul's effects (15 Nov 2026, the effects kit), read from the board as drawn after each change:
  // a new clash flickers both lamps with a buzz, a number newly satisfied pops with a tick, and the first time six or
  // fewer squares are left dark a soft nudge plays (the board says how many).
  useEffect(() => {
    const root = boardRef.current;
    if (!root || !data) return;
    const ids = (sel: string, attr: string) => new Set([...root.querySelectorAll<HTMLElement>(sel)].map((el) => el.getAttribute(attr) ?? ""));
    const met = ids("[data-wall][data-met]", "data-wall");
    const clash = ids("[data-bulb][data-clash]", "data-bulb");
    const st = lightUpStatus(data, bulbs);
    const dark = st.whites - st.lit.size;
    const darkNear = dark > 0 && dark <= LIGHTUP_DARK_HINT && bulbs.length > 0;
    const before = seen.current;
    seen.current = { met, clash, darkNear };
    if (!before) return;
    const newClash = [...clash].filter((c) => !before.clash.has(c));
    if (newClash.length) {
      soundCue("lightup.clash");
      // A small shake on both lamps (the kit's "wrong": a dim flicker under reduced motion).
      for (const c of clash) gameFx("wrong", root.querySelector(`[data-bulb="${c}"]`), { silent: true, noHaptic: true });
    }
    const newMet = [...met].filter((c) => !before.met.has(c));
    if (newMet.length) {
      soundCue("lightup.wallMet");
      for (const c of newMet) gameFx("tap", root.querySelector(`[data-wall="${c}"]`), { silent: true });
    }
    if (darkNear && !before.darkNear) soundCue("lightup.dark");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [marks]);
  // Each tap's own small effect (the redesign, 14 Dec 2026): a lamp set down drops in, a lamp taken off or a dot cleared
  // gives the square a small press, a dot drops in.
  useEffect(() => {
    const root = boardRef.current;
    if (!root || !act) return;
    if (isLamp(act.next)) gameFx("drop", root.querySelector(`[data-bulb="${act.cell}"]`), { silent: true });
    else if (act.next === 2) gameFx("drop", root.querySelector(`[data-dot="${act.cell}"]`), { silent: true });
    else gameFx("tap", root.querySelector(`[data-cell="${act.cell}"] > .lu-face`), { silent: true });
  }, [act]);
  const bulbs = lampsOf(marks);
  // lampRev 1 sends the dots too: they tell a lamp tapped on to its dot from one undone.
  const encoded = data?.brackets ? encodeLamps(bulbs, marks.flatMap((m, cell) => (m === 2 ? [cell] : []))) : encodeBulbs(bulbs);
  const solving = useSolveFx("lightup", Boolean(data && lightUpValid(data, bulbs)));

  useEffect(() => {
    onDraftAnswer?.(encoded);
  }, [encoded, onDraftAnswer]);

  useEffect(() => {
    if (!data || locked || submitted.current || !lightUpValid(data, bulbs)) return;
    submitted.current = true;
    playCorrect();
    onSubmit(encoded);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [encoded, locked]);

  // Development only (the review frames, scripts/shots/logic-redesign-shots.ts): the deal's answer on the board, worked
  // out from the public half by the shared solver, without sending it.
  useEffect(() => {
    if (!import.meta.env.DEV || !data) return;
    const w = window as unknown as { __duelzSolveForShots?: () => void };
    w.__duelzSolveForShots = () => {
      const found: number[][] = [];
      countLightUpSolutions(data, 1, (b) => found.push(b));
      if (!found[0]) return;
      submitted.current = true;
      setMarks(marksFor(found[0], size * height));
    };
    return () => {
      delete w.__duelzSolveForShots;
    };
  }, [data, size, height, setMarks]);

  const walls = new Set(data?.walls ?? []);
  const brackets = new Set(data?.brackets ?? []);
  const pointer = useGridPointer({
    cols: size,
    rows: height,
    onCell:
      !locked && data
        ? (cell) => {
            // One press = one tap on the cell first touched.
            if (pressed.current || submitted.current) return;
            if (walls.has(cell)) return puzzleReject(boardRef.current?.querySelector(`[data-wall="${cell}"]`));
            pressed.current = true;
            const was = (marks[cell] ?? 0) as Mark;
            const next = nextLampMark(was, brackets.has(cell));
            soundCue(isLamp(next) ? "lightup.lamp" : next === 2 ? "lightup.dot" : "lightup.clear");
            setSpread((current) => (isLamp(next) ? { cell, key: (current?.key ?? 0) + 1 } : null));
            setAct((current) => ({ cell, next, key: (current?.key ?? 0) + 1 }));
            setHistory((h) => [...h, { marks, moves }]);
            // Turning a corner lamp on the same square is one move: the count goes up once per square worked on.
            if (lastCell.current !== cell) setMoves((n) => n + 1);
            lastCell.current = cell;
            if (isLamp(next)) lastLamp.current = cell;
            setMarks((current) => current.map((m, i) => (i === cell ? nextLampMark(m, brackets.has(cell)) : m)));
          }
        : undefined,
    onRelease: () => {
      pressed.current = false;
    },
  });

  const liveStatus = data ? lightUpStatus(data, bulbs) : null;
  if (!data || !liveStatus) return null;
  const status = liveStatus;
  // Undo and Reset (the gallery's dock): each puts the marks back as taps would (Undo the board before the last change,
  // Reset every lamp and dot taken off), so the drafts and the answer are what the same taps send.
  const live = !locked && !submitted.current;
  const canUndo = live && history.length > 0;
  const canReset = live && marks.some((m) => m !== 0);
  const undo = () => {
    if (!canUndo) return;
    soundCue("lightup.undoMark");
    const { marks: back, moves: count } = history[history.length - 1]!;
    const changed = back.findIndex((m, i) => m !== marks[i]);
    if (changed >= 0) {
      setSpread(null);
      setAct((current) => ({ cell: changed, next: back[changed]!, key: (current?.key ?? 0) + 1 }));
    }
    lastCell.current = -1;
    setMoves(count);
    setHistory((h) => h.slice(0, -1));
    setMarks(back);
  };
  const reset = () => {
    if (!canReset) return;
    soundCue("lightup.resetRoom");
    gameFx("tap", boardRef.current?.querySelector("[data-logic2='lightup']"), { silent: true });
    setSpread(null);
    lastCell.current = -1;
    setMoves(0);
    setHistory((h) => [...h, { marks, moves }]);
    setMarks(new Array(size * height).fill(0) as Mark[]);
  };

  const dark = status.whites - status.lit.size;
  return (
    <LbStage
      data-game-controls="actions"
      game="lightup"
      count={bulbs.length > 0 && dark > 0 && dark <= LIGHTUP_DARK_HINT ? `${dark} still dark` : `${moves} ${moves === 1 ? "move" : "moves"}`}
      scene={paintTown}
      boardRef={boardRef}
      cols={size}
      rows={height}
      side={5}
      finish={lampFinish(data, bulbs, lastLamp.current)}
      attrs={{ "data-lu-end": end ? end.outcome.result : undefined, "data-logic-solved": solving ? "" : undefined }}
      controls={
        <>
          <LbButton disabled={!canUndo} onPress={undo}>Undo</LbButton>
          <LbButton disabled={!canReset} onPress={reset}>Reset</LbButton>
        </>
      }
    >
      <div ref={boardRef} className="lu-box">
        <Board board={data} marks={marks} pointer={pointer} spread={spread} />
      </div>
    </LbStage>
  );
}

/** Stage 12's puzzle finish: what an answer achieved, in plain words (display only; src/lib/finish/achieved.ts). */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "lightup") return null;
  // The reveal's "Squares lit".
  const status = lightUpStatus(puzzle, decodeBulbs(answer, puzzle));
  // Squares lit by bulbs that break no rule: bulbs everywhere (all clashing) light nothing that counts.
  if (status.clashing.size === 0) return count(status.lit.size, status.whites, "squares lit", { one: "square lit" });
  const bulbs = decodeBulbs(answer, puzzle).filter((b) => !status.clashing.has(lampCell(b)));
  return count(lightUpStatus(puzzle, bulbs).lit.size, status.whites, "squares lit", { one: "square lit" });
}

function Reveal({ puzzle, myAnswer, myCorrect, myExtra }: PuzzleRevealProps) {
  if (puzzle.type !== "lightup") return null;
  const cells = puzzle.size * lightUpHeightOf(puzzle);
  const hasSolution = Array.isArray(puzzle.solution) && puzzle.solution.length > 0;
  const solution = new Set(puzzle.solution ?? []);
  const mine = decodeBulbs(myAnswer ?? "", puzzle);
  const mineSet = new Set(mine);
  const marksOf = (set: ReadonlySet<number>) => marksFor(set, cells);
  const wrong = new Set(hasSolution ? mine.filter((c) => !solution.has(c)).map(lampCell) : []);
  const missed = new Set(hasSolution ? [...solution].filter((c) => !mineSet.has(c)).map(lampCell) : []);
  const status = lightUpStatus(puzzle, mine);
  const board = (marks: Mark[], compare: boolean) => (
    <div className="lu-box logic2-reveal-lamps" style={{ "--puzzle-cell-radius": "5px" } as CSSProperties}>
      <Board board={puzzle} marks={marks} wrong={compare ? wrong : undefined} missed={compare ? missed : undefined} />
    </div>
  );
  const mistakes = extraCount(myExtra, "mistakes");
  return (
    <LogicReveal
      game="lightup"
      solved={myCorrect}
      hasSolution={hasSolution}
      yours={board(marksOf(mineSet), true)}
      solution={board(marksOf(solution), false)}
      tally={tallySets(mine, solution, "lamps")}
      facts={[
        ...(myCorrect ? [] : [{ label: "Squares lit", value: `${status.lit.size} of ${status.whites}` }]),
        ...(mistakes !== null ? [{ label: "Mistakes", value: String(mistakes) }] : []),
      ]}
    />
  );
}

export const lightUpPuzzle: PuzzleDefinition = {
  key: "lightup",
  name: gameDisplayName("lightup"),
  category: "logic",
  timeLimitMs: LIGHTUP_TIME_MS,
  revealMs: 8_000,
  generate: () => ({ type: "lightup", size: LIGHTUP_SIZE, walls: [], wallNumbers: [] }) satisfies LightUpPuzzleData,
  check: (answer, puzzle) => puzzle.type === "lightup" && lightUpValid(puzzle, decodeBulbs(answer, puzzle)),
  revealHeading: "The solution",
  IntroExample: LightUpExample,
  Stage,
  Reveal,
  achieved,
  roundEnd: puzzleRoundEnd({
    finishMs: LIGHTUP_FINISH_MS,
    Box: LampBox,
    // The signed line, from the stored lamps and squares; on a loss the squares still dark are not stored, so the reveal's stands.
    line: ({ correct, extra: { bulbs, whites } }) => (correct && typeof bulbs === "number" && typeof whites === "number" ? `${bulbs} lamps, ${whites} squares` : null),
  }),
};
