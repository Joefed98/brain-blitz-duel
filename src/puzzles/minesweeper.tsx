import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import "@/polish-logic/minefield.css";

import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { ArcadeControlButton } from "@/components/puzzles/ArcadeControlButton";
import { minesweeperFill } from "@/lib/arcade/arenaFills.renderer";
import {
  minesCleared,
  minesNeighbours,
  MINES_OPEN,
  minesCheckpoint,
  MINES_CELL,
  MINES_CHECKPOINT_INTERVAL,
  MINES_INPUT_TAP,
  MINES_MODE_FLAG,
  MINES_MODE_REVEAL,
  MINES_HIDDEN,
  MINES_FLAG,
  MINES_HIT_COST,
  MINES_REV_LOGIC,
  MINES_RUN_TICKS,
  minesSafeFor,
  minesGeoFor,
  type MinesState,
} from "@/lib/arcade/minesweeper";
import {
  MINES_ART,
  minesHudFigures,
  minesLiveFinishOf,
  minesNewLiveView,
  minesNoteFinish,
  minesweeperLiveGameFor,
  paintMinesCover,
  paintMinesFlag,
  paintMinesNumber,
  paintMinesOpen,
  setMinesNudge,
} from "@/lib/arcade/minesweeper.renderer";
import {
  MINES_FINISH_REDUCED_MS,
  MINES_JUDGE_AT,
  MINES_LOSS_MS,
  MINES_WIN_MS,
  minesFinishPlan,
  minesFitCellH,
  minesGoalBand,
  minesViewCellAt,
  minesViewGeo,
} from "@/lib/arcade/minesweeperView";
import { reducedMotion } from "@/lib/arcade/art.renderer";
import { minesFinishCue, minesTapNumberSound } from "@/lib/fx/gameSounds";
import { gameFx } from "@/lib/fx/kit";
import { useArenaMount } from "@/lib/gameFrame/arena";
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { encodeMinesweeperRun, replayMinesweeperRun } from "@/lib/duel/minesweeper";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { LEVEL_LABEL, puzzleLevel } from "@/lib/levels/levels";
import type { MinesweeperPuzzleData } from "@/lib/duel/types";
import { minesweeperSounds } from "@/lib/fx/cardSounds";

import { RevealFacts } from "./logicReveal";
import { ArcadeRunSummary } from "@/components/duel/ArcadeRunSummary";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";
import { canvasRatio } from "@/lib/battery";

/** A press held this long flags the square instead of revealing it (ms). */
const LONG_PRESS_MS = 380;
/** The goal row's height laid over the top of the board's frame (CSS px): the counters ride there, never a row of their own. */
const MINES_GOAL_ROW_PX = 34;

/** Fixed intro still: a corner of the board with an opening, numbers, a flag and covered squares. */
function IntroExample() {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const draw = (canvas: HTMLCanvasElement | null) => {
    ref.current = canvas;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const ratio = canvasRatio();
    canvas.width = 180 * ratio;
    canvas.height = 126 * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.fillStyle = MINES_ART.slate;
    ctx.fillRect(0, 0, 180, 126);
    const size = 30;
    // 6 × 4: an opening on the left, its numbered edge, a flag and covered squares.
    const grid = ["00112F", "00113C", "0012CC", "011FCC"];
    grid.forEach((row, r) =>
      [...row].forEach((ch, c) => {
        const x = c * size;
        const y = 3 + r * size;
        if (ch === "C" || ch === "F") {
          paintMinesCover(ctx, x, y, size);
          if (ch === "F") paintMinesFlag(ctx, x, y, size);
        } else {
          paintMinesOpen(ctx, x, y, size);
          paintMinesNumber(ctx, Number(ch), x + size / 2, y + size / 2, size);
        }
      }),
    );
  };
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <canvas ref={draw} aria-hidden="true" style={{ width: 180, height: 126, borderRadius: 10, background: MINES_ART.slate }} />
    </div>
  );
}

/**
 * Whether the phone sends a tap (Logic review, 15 Nov 2026): Flag mode, and a long press, only flag. The sim chords a
 * tap on an open number whatever the mode, so a flag tap on a number used to open its neighbours; the phone now sends
 * no flag tap on a square that isn't hidden or flagged (input only: the sim and its replay are unchanged).
 */
export function minesSendsTap(open: readonly number[] | null, cell: number, mode: number): boolean {
  if (mode !== MINES_MODE_FLAG || !open) return true;
  const state = open[cell];
  return state === MINES_HIDDEN || state === MINES_FLAG;
}

/** The counters in the stage's goal row (Joe's round 3: they ride with the goal, not in a row of their own). */
function goalFigures(s: MinesState | null, finished: boolean): { safe: string; left: number; hits: number; cleared: boolean; finished: boolean } | null {
  if (!s) return null;
  const f = minesHudFigures(s);
  return { safe: f.safe, left: f.minesLeft, hits: s.hits, cleared: f.cleared, finished };
}

const FLAG_ICON = (
  <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" data-mf-icon="">
    <path d="M7 21V3" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" fill="none" />
    <path d="M7 3l12 4.5L7 12z" fill="currentColor" />
  </svg>
);
const CRATER_MARK = (
  <svg width="13" height="13" viewBox="0 0 13 13" aria-hidden="true">
    <circle cx="6.5" cy="6.5" r="5.5" className="mf-chip-crater" />
    <circle cx="6.5" cy="7" r="2.6" className="mf-chip-mine" />
  </svg>
);
const REVEAL_ICON = (
  <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" data-mf-icon="">
    <rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke="currentColor" strokeWidth="2.2" />
    <path d="M8 12h8M12 8v8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: MinesweeperPuzzleData | null = puzzle.type === "minesweeper" ? puzzle : null;
  const rev = data?.minesRev;
  const level = puzzleLevel(puzzle);
  /** The squares as last drawn (the sound observer sees every frame), for minesSendsTap. */
  const openRef = useRef<readonly number[] | null>(null);
  const stateRef = useRef<MinesState | null>(null);
  const columnRef = useRef<HTMLDivElement | null>(null);
  // The live board (the Logic redesign, 14 Dec 2026): its own geometry and memory, one per stage; the game object is
  // made once per revision, so the Reveal / Flag switch never resets the run (minesweeper.renderer.ts).
  const [view] = useState(() => minesNewLiveView());
  const game = useMemo(() => minesweeperLiveGameFor(rev, view), [rev, view]);
  const [cellH, setCellH] = useState(MINES_CELL);
  const [band, setBand] = useState(0);
  view.cellH = cellH;
  view.band = band;
  const geo = minesViewGeo(rev, cellH, band);
  const [figures, setFigures] = useState<ReturnType<typeof goalFigures>>(null);
  const figuresKey = useRef("");
  const arena = useArenaMount().arena;
  const arenaRef = useRef(arena);
  arenaRef.current = arena;
  const [sounds] = useState(() => () => {
    const inner = minesweeperSounds();
    let hits = -1;
    let finished: string | null = null;
    let played = 0;
    let judged = false;
    return {
      frame: (s: MinesState, running: boolean) => {
        openRef.current = s.open;
        stateRef.current = s;
        inner.frame(s, running);
        const f = goalFigures(s, minesLiveFinishOf(s, view) !== null);
        const key = JSON.stringify(f);
        if (key !== figuresKey.current) {
          figuresKey.current = key;
          setFigures(f);
        }
        const canvas = columnRef.current?.querySelector<HTMLCanvasElement>("[data-game-arena] canvas.puzzle-board");
        // A mine hit: the board gives a small shake (a crossfade under reduced motion); the hit's own sound plays.
        if (hits >= 0 && s.hits > hits) gameFx("wrong", canvas, { silent: true, noHaptic: true });
        hits = s.hits;
        // The finish on the board: its clock, its sounds in step with the renderer's plan, and the win's particles.
        const now = performance.now();
        const finish = minesNoteFinish(s, view, now);
        const id = finish ? `${finish.kind}|${finish.at}` : null;
        if (id !== finished) {
          finished = id;
          played = 0;
          judged = false;
          if (finish?.kind === "win") gameFx("win", canvas, { silent: true, noHaptic: true });
          if (finish?.kind === "loss") minesFinishCue("minesweeper.minesShown");
        }
        if (finish) {
          const plan = minesFinishPlan(s, finish.kind);
          const age = now - finish.at;
          while (played < plan.length && age >= plan[played]!.at) {
            if (finish.kind === "win") minesFinishCue("minesweeper.flagGold", 1 + Math.min(12, played) * 0.03);
            played++;
          }
          if (finish.kind === "loss" && !judged && age >= MINES_JUDGE_AT) {
            judged = true;
            minesFinishCue("minesweeper.flagsJudged");
          }
        }
      },
      stop: () => {
        hits = -1;
        finished = null;
        inner.stop();
      },
    };
  });
  const [mode, setMode] = useState<number>(MINES_MODE_REVEAL);
  const modeRef = useRef(mode);
  modeRef.current = mode;
  /** The pressed square, when the press began and whether a long press already flagged it. */
  const press = useRef<{ cell: number; timer: ReturnType<typeof setTimeout> | null; flagged: boolean } | null>(null);
  const sendRef = useRef<((payload: PointerPayload) => void) | null>(null);
  const geoRef = useRef(geo);
  geoRef.current = geo;

  // The board fills its space: the squares as tall as the slot allows (up to 1.25×), measured on the slot's own box.
  useLayoutEffect(() => {
    const slot = columnRef.current?.querySelector<HTMLElement>("[data-arena-slot]");
    if (!slot || typeof ResizeObserver === "undefined") return;
    const fit = () => {
      const r = slot.getBoundingClientRect();
      // The goal row rides in a band across the top of the board's frame (the arena's panel lists the counters there).
      const top = arenaRef.current ? 0 : minesGoalBand(rev, r.width, MINES_GOAL_ROW_PX);
      setBand(top);
      setCellH(minesFitCellH(rev, r.width, r.height, top));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(slot);
    return () => ro.disconnect();
  }, [rev, arena]);

  // Development only (the review frames): the win on a real board, and the buzzer's finish previewed on the live one.
  useEffect(() => {
    if (!import.meta.env?.DEV || typeof window === "undefined") return;
    const w = window as unknown as { __duelzSolveForShots?: () => Promise<void>; __duelzBoardFinish?: (kind: string, type: string) => number };
    const before = w.__duelzBoardFinish;
    w.__duelzSolveForShots = () =>
      new Promise<void>((resolve) => {
        const id = window.setInterval(() => {
          const s = stateRef.current;
          if (!s || minesCleared(s)) {
            window.clearInterval(id);
            resolve();
            return;
          }
          const cell = s.open.findIndex((v, i) => v === MINES_HIDDEN && !s.mines[i]);
          if (cell >= 0) sendRef.current?.({ k: MINES_INPUT_TAP, a: cell, b: MINES_MODE_REVEAL, c: 0 });
        }, 40);
      });
    w.__duelzBoardFinish = (kind, type) => {
      if (type !== "minesweeper") return before ? before(kind, type) : 0;
      if (kind === "loss") view.preview = "loss";
      return kind === "win" ? MINES_WIN_MS : MINES_LOSS_MS;
    };
    return () => {
      delete w.__duelzSolveForShots;
      if (before) w.__duelzBoardFinish = before;
      else delete w.__duelzBoardFinish;
      view.preview = null;
    };
  }, [view]);

  const clearPress = () => {
    if (press.current?.timer) clearTimeout(press.current.timer);
    press.current = null;
  };

  const pointer = (kind: "down" | "move" | "up", x: number, y: number): PointerPayload | null => {
    const g = geoRef.current;
    if (kind === "down") {
      clearPress();
      const cell = minesViewCellAt(x, y, g);
      if (cell < 0) return null;
      const held = { cell, timer: null as ReturnType<typeof setTimeout> | null, flagged: false };
      held.timer = setTimeout(() => {
        if (press.current !== held) return;
        held.flagged = true;
        // A long press flags (or unflags) whatever the switch says, and never opens anything.
        if (minesSendsTap(openRef.current, cell, MINES_MODE_FLAG)) {
          view.tap = cell;
          sendRef.current?.({ k: MINES_INPUT_TAP, a: cell, b: MINES_MODE_FLAG, c: 0 });
        }
      }, LONG_PRESS_MS);
      press.current = held;
      return null;
    }
    if (kind === "move") {
      // Sliding off the square cancels the press.
      if (press.current && minesViewCellAt(x, y, g) !== press.current.cell) clearPress();
      return null;
    }
    const held = press.current;
    clearPress();
    if (!held || held.flagged || minesViewCellAt(x, y, g) !== held.cell) return null;
    // A number tapped before its flags add up: it shakes a little, with a dull knock (the tap is still sent; the
    // sim opens nothing, as before).
    const now = stateRef.current;
    if (now && now.open[held.cell] === MINES_OPEN && (now.nums[held.cell] ?? 0) > 0) {
      const flagged = minesNeighbours(held.cell, minesGeoFor(rev)).filter((n) => now.open[n] === MINES_FLAG).length;
      if (flagged !== now.nums[held.cell]) {
        setMinesNudge(held.cell, now.tick);
        minesTapNumberSound();
      }
    }
    if (!minesSendsTap(openRef.current, held.cell, modeRef.current)) return null;
    view.tap = held.cell;
    return { k: MINES_INPUT_TAP, a: held.cell, b: modeRef.current, c: 0 };
  };

  const segment = (value: number, label: string) => {
    const on = mode === value;
    return (
      <ArcadeControlButton
        type="button"
        variant="ghost"
        data-home-bar-fill=""
        data-mf-mode={label === "Flag" ? "flag" : "reveal"}
        data-on={on ? "" : undefined}
        aria-label={label}
        aria-pressed={on}
        disabled={locked}
        className="mf-mode-button"
        onPressStart={(event) => {
          if (modeRef.current !== value) gameFx("tap", event.currentTarget);
          setMode(value);
        }}
      >
        {label === "Flag" ? FLAG_ICON : REVEAL_ICON}
        <span>{label}</span>
      </ArcadeControlButton>
    );
  };

  return (
    <div ref={columnRef} data-stage-column="2" data-minefield="" data-mf-world={`${geo.worldW}x${geo.worldH}`} className="flex min-h-0 w-full flex-1 flex-col gap-2">
      <ArcadeCanvasStage
        diagKey="minesweeper"
        scene={minesweeperFill}
        sceneUnderHeader
        label={`${gameDisplayName("minesweeper")}: tap to reveal, long press to flag`}
        background="transparent"
        fitWorld
        overlay={
          <>
      {arena || geo.band === 0 ? null : (
        <div data-mf-goal="" className="mf-goal" aria-live="polite" style={{ height: `${(geo.band / geo.worldH) * 100}%` }}>
          <span className="mf-goal-text">{figures?.finished ? "Reveal every safe square" : "Clear the field"}</span>
          {figures && !figures.finished ? (
            <span className="mf-goal-chips">
              <span className="mf-chip" data-mf-chip="safe" data-gold={figures.cleared ? "" : undefined} aria-label={`Safe squares ${figures.safe}`}>
                <b>{figures.safe}</b>
              </span>
              <span className="mf-chip" data-mf-chip="mines" aria-label={`${figures.left} mines left`}>
                <svg width="12" height="13" viewBox="0 0 12 13" aria-hidden="true">
                  <path d="M2 12.5V1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                  <path d="M2.6 1l8 3.2-8 3.3z" className="mf-chip-flag" />
                </svg>
                <b>{figures.left}</b> left
              </span>
              <span className="mf-chip" data-mf-chip="hits" data-alert={figures.hits > 0 ? "" : undefined} aria-label={`${figures.hits} mines hit`}>
                {CRATER_MARK}
                <b>{figures.hits}</b>
              </span>
            </span>
          ) : null}
          {/* At the finish each figure is in one place (the mockup): the banner names the mines, only the hits stay. */}
          {figures?.finished && !figures.cleared && figures.hits > 0 ? (
            <span className="mf-goal-chips">
              <span className="mf-chip" data-mf-chip="hits" data-bad="" aria-label={`${figures.hits} mines hit, minus ${MINES_HIT_COST * figures.hits}`}>
                {CRATER_MARK}
                <b>{figures.hits}</b> {figures.hits === 1 ? "hit" : "hits"}, −{MINES_HIT_COST * figures.hits}
              </span>
            </span>
          ) : null}
          <span className="mf-chip" data-mf-chip="level" data-level="">
            {LEVEL_LABEL[level]}
          </span>
        </div>
      )}
          </>
        }
        seed={data?.seed ?? 1}
        enabled={data !== null}
        locked={locked}
        worldW={geo.worldW}
        worldH={geo.worldH}
        game={game}
        sounds={sounds}
        checkpoint={minesCheckpoint}
        interval={MINES_CHECKPOINT_INTERVAL}
        encodeRun={encodeMinesweeperRun}
        inputKind={MINES_INPUT_TAP}
        discrete
        pointer={pointer}
        endHoldMs={(s) => {
          // The finish plays on the board before the run is sent (the round's clock runs on).
          const kind = minesLiveFinishOf(s, view);
          if (!kind) return 0;
          return reducedMotion() ? MINES_FINISH_REDUCED_MS : kind === "win" ? MINES_WIN_MS : MINES_LOSS_MS;
        }}
        keys={(kind, key) => {
          // F switches between Reveal and Flag.
          if (key === "f" || key === "F") {
            if (kind === "down") setMode((m) => (m === MINES_MODE_FLAG ? MINES_MODE_REVEAL : MINES_MODE_FLAG));
            return true;
          }
          return false;
        }}
        footer={(send) => {
          sendRef.current = send;
          return (
            <div data-home-bar-clear="8" data-game-controls="mode" data-mf-toggle={mode === MINES_MODE_FLAG ? "flag" : "reveal"} className="mf-toggle h-[52px] shrink-0 touch-none select-none" role="group" aria-label="Tap mode">
              <span className="mf-toggle-thumb" aria-hidden="true" />
              {segment(MINES_MODE_REVEAL, "Reveal")}
              {segment(MINES_MODE_FLAG, "Flag")}
            </div>
          );
        }}
        onSubmit={(answer) => onSubmit(answer)}
        onDraftAnswer={onDraftAnswer}
      />
    </div>
  );
}

export function minesweeperLine(r: { revealed: number; opening: number; hits: number; cleared: boolean; clearedSeconds: number; state?: { rev?: number } }): string {
  const head = `${r.revealed - r.opening} of ${minesSafeFor(r.state?.rev) - r.opening} safe squares`;
  const hits = r.hits === 0 ? "no mine hit" : `${r.hits} ${r.hits === 1 ? "mine" : "mines"} hit`;
  return r.cleared ? `${head} · cleared in ${r.clearedSeconds.toFixed(1)}s · ${hits}` : `${head} · ${hits}`;
}

/**
 * The reveal (Logic overhaul 1, 15 Nov 2026): the board as your run left it, drawn large by the game's own art
 * (ArcadeRunSummary: mines hit in red, flags on mines ringed gold, wrong flags struck through), and the numbers behind
 * the score: safe squares found beyond the opening, mines hit, flags right.
 */
/** Stage 12's puzzle finish: what an answer achieved, in plain words (display only; src/lib/finish/achieved.ts). */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "minesweeper") return null;
  // The reveal's "Safe found of N": safe squares beyond the opening.
  const result = replayMinesweeperRun(puzzle.seed, answer, puzzle.minesRev);
  return count(result.revealed - result.opening, minesSafeFor(puzzle.minesRev) - result.opening, "safe squares", { one: "safe square" });
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "minesweeper") return null;
  const result = replayMinesweeperRun(puzzle.seed, myAnswer ?? "", puzzle.minesRev);
  const state = (result as { state?: MinesState }).state;
  const flagsRight = state ? state.open.filter((v, cell) => v === MINES_FLAG && state.mines[cell]).length : 0;
  const ofSafe = minesSafeFor(puzzle.minesRev) - result.opening;
  return (
    <div className="logic-reveal">
      <ArcadeRunSummary puzzle={puzzle} answer={myAnswer ?? ""} />
      <RevealFacts
        items={[
          { label: `Safe found of ${ofSafe}`, value: result.revealed - result.opening, tone: result.cleared ? "good" : undefined },
          { label: "Mines hit", value: result.hits, tone: result.hits ? "bad" : undefined },
          result.flags > 0 && { label: `Flags right of ${result.flags}`, value: flagsRight },
          result.cleared && { label: "Cleared in", value: `${result.clearedSeconds.toFixed(1)}s`, tone: "gold" },
        ]}
      />
    </div>
  );
}

/** The board is dealt in the sim from the stored seed; every run is replayed on the server for scoring. */
export const minesweeperPuzzle: PuzzleDefinition = {
  key: "minesweeper",
  name: gameDisplayName("minesweeper"),
  category: "logic",
  arcadeRun: true,
  timeLimitMs: (MINES_RUN_TICKS / TICKS_PER_SECOND) * 1000 + 3000,
  revealMs: 6_000,
  generate: () => ({ type: "minesweeper", seed: 1, minesRev: MINES_REV_LOGIC }) satisfies MinesweeperPuzzleData,
  check: () => false,
  revealHeading: "Your run",
  IntroExample,
  Stage,
  Reveal,
  achieved,
};

export { MINES_CELL };
