import { useLogicCounter } from "./useLogicCounter";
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

import { useInFrame } from "@/components/puzzles/batchP/LiveSummary";
import { useBoardFinish } from "@/components/frame/PuzzleFrame";
import { BOARD_FINISH_REDUCED_MS } from "@/lib/frame/puzzleFrame";
import "@/polish-logic/lightup-redesign.css";
import { LOGIC_DOCK_CLASS, LogicDock } from "@/components/puzzles/LogicDock";
import "@/polish-layout/polish-nov3-logic.css";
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

/** Beam cells per bulb, plus the stretches between two bulbs that see each other. */
function beams(board: LightUpBoard, bulbs: readonly number[]) {
  const bulbSet = new Set(bulbs.map(lampCell));
  const h = new Set<number>(bulbSet);
  const v = new Set<number>(bulbSet);
  const redH = new Set<number>();
  const redV = new Set<number>();
  for (const { dir, cells } of lampRays(board, bulbs)) {
    const across = dir >= 2;
    const hit = cells.findIndex((cell, k) => k > 0 && bulbSet.has(cell));
    const run = hit < 0 ? cells : cells.slice(0, hit + 1);
    for (const cell of run) (across ? h : v).add(cell);
    if (hit > 0) for (const cell of run) (across ? redH : redV).add(cell);
  }
  return { h, v, redH, redV };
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

/**
 * How far each lit square is from the nearest lamp that lights it, and that lamp's place in the lamps' order (the
 * redesign's win, 14 Dec 2026; display only): the light runs out along the rays from each lamp in turn.
 */
export function lightRun(board: LightUpBoard, bulbs: readonly number[]): Map<number, { lamp: number; dist: number }> {
  const out = new Map<number, { lamp: number; dist: number }>();
  const put = (cell: number, lamp: number, dist: number) => {
    const was = out.get(cell);
    if (!was || dist < was.dist || (dist === was.dist && lamp < was.lamp)) out.set(cell, { lamp, dist });
  };
  const turn = new Map(bulbs.map((bulb, lamp) => [bulb, lamp]));
  bulbs.forEach((bulb, lamp) => put(lampCell(bulb), lamp, 0));
  for (const ray of lampRays(board, bulbs)) ray.cells.forEach((cell, k) => put(cell, turn.get(ray.lamp)!, k));
  return out;
}

/** The win's light run: when a lit square lights up (ms), from its lamp's turn and its distance down the ray. */
export function lightRunAt(lamp: number, dist: number, lamps: number): number {
  return Math.round((lamps > 1 ? (lamp / (lamps - 1)) * 320 : 0) + dist * 45);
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
  const run = lightRun(board, bulbs);
  const wallIndex = new Map(board.walls.map((wall, i) => [wall, i]));
  const wallSet = new Set(board.walls);
  // The redesign (Joe, 14 Dec 2026, logic gallery round 3; display only): three states that can't be mixed up. Walls
  // are raised charcoal blocks with a white edge and a shadow on the floor; unlit floor stays today's near-black square
  // with its faint outline; where a lamp reaches, the floor takes today's warm light made crisp and brighter (an amber
  // square with a hard-edged pool, brightest beside the lamp). Every piece is drawn in its own `.lu-face` inside its
  // cell, so no hit area moves; every data-* attribute the effects and checks read is kept.
  return (
    <div
      ref={pointer?.ref}
      {...(pointer ? pointer.handlers : {})}
      className={`logic-lamps logic-lamps-lit relative grid w-full select-none ${small ? "logic-lamps-small" : ""}`}
      data-logic2="lightup"
      data-lu=""
      style={{ ...(pointer?.handlers.style ?? {}), gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`, gap: small ? 1 : 2 }}
    >
      {Array.from({ length: size * height }, (_, cell) => {
        const wi = wallIndex.get(cell);
        if (wi !== undefined) {
          const n = board.wallNumbers[wi] ?? -1;
          const touching = orth(cell, size, height).filter((x) => bulbSet.has(x)).length;
          const over = n >= 0 && touching > n;
          const done = lightUpWallTicked(n, orth(cell, size, height), bulbSet, status.lit, marks, wallSet);
          return (
            <div
              key={cell}
              className="lightup-wall logic-wall relative flex aspect-square items-center justify-center rounded-sm"
              data-over={over ? "" : undefined}
              data-met={done ? "" : undefined}
              data-numbered={n >= 0 ? "" : undefined}
              data-wall={cell}
            >
              {n >= 0 && <span className={`lu-num font-bold ${small ? "text-xs" : "text-lg"}`}>{n}</span>}
              <i className="lu-face" aria-hidden="true" />
              {done && !small && (
                <span className="logic2-tick absolute right-0.5 top-0 text-xs font-bold leading-none" aria-hidden="true">✓</span>
              )}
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
        const ran = run.get(cell);
        return (
          <div
            key={cell}
            style={
              {
                "--logic-diag": r + c,
                ...(lit ? { "--logic2-light": lightAt.get(cell) ?? 1 } : {}),
                ...(lit && ran ? { "--lu-run-at": `${lightRunAt(ran.lamp, ran.dist, bulbs.length)}ms` } : {}),
              } as CSSProperties
            }
            className={`lightup-cell logic-lamp-cell relative flex aspect-square items-center justify-center overflow-hidden rounded-sm ${lit ? "lightup-cell-lit" : ""}`}
            data-lit={lit ? "" : undefined}
            data-cell={cell}
            data-missed={missed?.has(cell) && !isLamp(mark) ? "" : undefined}
            data-bracket={bracketSet.has(cell) ? "" : undefined}
          >
            <i className="lu-face" aria-hidden="true" />
            {reach >= 0 && (
              <span key={spread?.key} aria-hidden="true" className="logic-light-in" style={{ animationDelay: `${reach * 40}ms` }} />
            )}
            {beam.h.has(cell) && <span className={`lu-beam lu-beam-h ${beam.redH.has(cell) ? "lu-beam-red" : ""}`} aria-hidden="true" />}
            {beam.v.has(cell) && <span className={`lu-beam lu-beam-v ${beam.redV.has(cell) ? "lu-beam-red" : ""}`} aria-hidden="true" />}
            {bracketSet.has(cell) ? <BracketTicks /> : null}
            {mark >= CORNER_MARK ? <CornerHood facing={mark - CORNER_MARK} bad={Boolean(bad)} /> : null}
            {isLamp(mark) ? (
              <span
                className={`logic-lamp relative block h-1/2 w-1/2 rounded-full ${bad ? "animate-pulse bg-destructive" : "bg-primary"}`}
                data-clash={bad ? "" : undefined}
                data-bulb={cell}
              />
            ) : missed?.has(cell) ? (
              <span className="logic-lamp logic2-ghost relative block h-1/2 w-1/2 rounded-full bg-primary" />
            ) : mark === 2 ? (
              <span className="lu-dot relative rounded-full" data-dot={cell} />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

/** lampRev 1: the four corner ticks of a bracket square. */
function BracketTicks() {
  return (
    <svg viewBox="0 0 20 20" className="absolute inset-0 h-full w-full" aria-label="Corner lamp square" role="img">
      <path d="M2 6V2H6M14 2H18V6M18 14V18H14M6 18H2V14" fill="none" stroke="var(--jz-ink-bronze)" strokeWidth="3.4" />
      <path d="M2 6V2H6M14 2H18V6M18 14V18H14M6 18H2V14" fill="none" stroke="var(--jz-gold)" strokeWidth="1.8" />
    </svg>
  );
}

/** lampRev 1: a corner lamp's two arrows (the sides it lights) and its hood over the other two. */
function CornerHood({ facing, bad }: { facing: number; bad: boolean }) {
  return (
    <svg
      viewBox="0 0 20 20"
      className="absolute inset-0 z-10 h-full w-full"
      role="img"
      aria-label={`Corner lamp lighting ${LAMP_FACINGS[facing]}`}
      data-facing={facing}
      style={{ transform: `rotate(${facing * 90}deg)` }}
    >
      <path d="M15.5 4V15.5H4" fill="none" stroke="var(--jz-ink-gold)" strokeWidth="3" />
      <path d="M10 1 7.6 4.2H12.4ZM1 10 4.2 7.6V12.4Z" fill={bad ? "var(--jz-red)" : "var(--jz-ink-gold)"} />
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
    <div className="flex w-full flex-col items-center gap-1">
      <div className="flex items-end justify-center gap-3">
        <div className="flex flex-col items-center gap-1" style={{ width: 112 }}>
          <span className="text-xs uppercase tracking-widest text-muted-foreground">Before</span>
          <Board board={EXAMPLE} marks={before} small />
        </div>
        <span className="pb-10 text-muted-foreground">→</span>
        <div className="flex flex-col items-center gap-1" style={{ width: 112 }}>
          <span className="text-xs uppercase tracking-widest text-muted-foreground">After</span>
          <Board board={EXAMPLE} marks={after} small />
        </div>
      </div>
      <p className="text-center text-xs text-muted-foreground">Two bulbs light every square; the 1 has one bulb beside it.</p>
    </div>
  );
}

/** How long the board's own win and loss run (ms; the redesign, 14 Dec 2026). */
export const LIGHTUP_WIN_MS = 1_000;
export const LIGHTUP_LOSS_MS = 800;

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
  /** The board's finish, for the banner over the room (the gallery's "All lit" and "Lights out"). */
  const [finish, setFinish] = useState<"win" | "loss" | null>(null);
  /** The marks before each change (a tap, a reset), newest last; device memory only. */
  const [history, setHistory] = useState<Mark[][]>([]);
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

  // The board's own finish (the redesign, 14 Dec 2026): a win flares every lamp in turn and runs the light out along the
  // rays, with sparks off the lamps; a loss rings every square still dark in red. Both hold until the screen goes.
  useBoardFinish({
    win: ({ reduced }) => {
      const root = boardRef.current?.querySelector<HTMLElement>("[data-logic2='lightup']");
      if (!root) return 0;
      root.setAttribute("data-lu-finish", "win");
      setFinish("win");
      if (reduced) root.setAttribute("data-lu-reduced", "");
      else {
        const lamps = [...root.querySelectorAll<HTMLElement>("[data-bulb]")];
        lamps.forEach((el, i) => gameFx("combo", el, { silent: true, count: 3, delayMs: lightRunAt(i, 0, lamps.length) }));
      }
      return reduced ? BOARD_FINISH_REDUCED_MS : LIGHTUP_WIN_MS;
    },
    loss: ({ reduced }) => {
      const root = boardRef.current?.querySelector<HTMLElement>("[data-logic2='lightup']");
      if (!root) return 0;
      root.setAttribute("data-lu-finish", "loss");
      setFinish("loss");
      if (reduced) root.setAttribute("data-lu-reduced", "");
      soundCue("lightup.lightsOut");
      return reduced ? BOARD_FINISH_REDUCED_MS : LIGHTUP_LOSS_MS;
    },
  });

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
            setHistory((h) => [...h, marks]);
            setMarks((current) => current.map((m, i) => (i === cell ? nextLampMark(m, brackets.has(cell)) : m)));
          }
        : undefined,
    onRelease: () => {
      pressed.current = false;
    },
  });

  const liveStatus = data ? lightUpStatus(data, bulbs) : null;
  const inFrame = useInFrame();
  useLogicCounter(finish === "win" ? "All lit" : finish === "loss" ? "Lights out" : `Lit ${liveStatus?.lit.size ?? 0}/${liveStatus?.whites ?? 0}`);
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
    const back = history[history.length - 1]!;
    const changed = back.findIndex((m, i) => m !== marks[i]);
    if (changed >= 0) {
      setSpread(null);
      setAct((current) => ({ cell: changed, next: back[changed]!, key: (current?.key ?? 0) + 1 }));
    }
    setHistory((h) => h.slice(0, -1));
    setMarks(back);
  };
  const reset = () => {
    if (!canReset) return;
    soundCue("lightup.resetRoom");
    gameFx("tap", boardRef.current?.querySelector("[data-logic2='lightup']"), { silent: true });
    setSpread(null);
    setHistory((h) => [...h, marks]);
    setMarks(new Array(size * height).fill(0) as Mark[]);
  };

  return (
    <div data-logic-stage="lightup" data-logic-result={finish ?? undefined} data-logic-solved={solving ? "" : undefined} data-stage-column="2" className="relative flex min-h-0 flex-1 flex-col gap-2">
      <span aria-hidden="true" className="logic-calm-glow" />
      <div data-game-arena="logic" className="px-3">

        {inFrame ? null : (
          <p className="logic-status font-mono text-xs uppercase tracking-widest text-muted-foreground">
            lit <span className="text-primary">{status.lit.size}</span> / {status.whites}
          </p>
        )}
        <div
          className={`${inFrame ? "lu-fit" : height === size ? "logic-square" : "logic-board-tall"} logic-lamp-frame`}
          data-lu-room=""
          data-lu-room-finish={finish ?? undefined}
          style={({ "--board-aspect": height / size } as CSSProperties)}
        >
          <div ref={boardRef} className="contents">
            <Board board={data} marks={marks} pointer={pointer} spread={spread} />
          </div>
        </div>
      </div>
      {inFrame ? (
        <div data-game-controls="actions" data-logic-dock="lightup" className={LOGIC_DOCK_CLASS}>
          <LogicDock canUndo={canUndo} canReset={canReset} onUndo={undo} onReset={reset} />
        </div>
      ) : null}
    </div>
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
    <div className="logic-lamp-frame logic2-reveal-lamps">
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
};
