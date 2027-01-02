import { sameLockedBoard } from "./sameLockedBoard";
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import "./logicB/minesweeper.css";

import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { ArcadeControlButton } from "@/components/puzzles/ArcadeControlButton";
import { minesweeperFill, minesweeperPlainFill } from "@/lib/arcade/arenaFills.renderer";
import {
  minesCleared,
  minesLockLeft,
  minesNeighbours,
  MINES_BLAST_COST,
  MINES_OPEN,
  minesCheckpoint,
  MINES_CELL,
  MINES_CHECKPOINT_INTERVAL,
  MINES_INPUT_TAP,
  MINES_MODE_FLAG,
  MINES_MODE_REVEAL,
  MINES_HIDDEN,
  MINES_FLAG,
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
  minesSubmissionHold,
  MINES_JUDGE_AT,
  MINES_LOSS_MS,
  MINES_PAD,
  MINES_WIN_MS,
  minesFinishPlan,
  minesViewCellAt,
  minesViewGeo,
  type MinesViewGeo,
} from "@/lib/arcade/minesweeperView";
import { reducedMotion } from "@/lib/arcade/art.renderer";
import { minesFinishCue, minesTapNumberSound } from "@/lib/fx/gameSounds";
import { gameFx } from "@/lib/fx/kit";
import { useArenaMount } from "@/lib/gameFrame/arena";
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { encodeMinesweeperRun, replayMinesweeperRun } from "@/lib/duel/minesweeper";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { puzzleLevel } from "@/lib/levels/levels";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import type { MinesweeperPuzzleData } from "@/lib/duel/types";
import { minesweeperSounds } from "@/lib/fx/cardSounds";

import { FinishLayer } from "./logicB/kit";
import { DetectorBox, minesFinish, MINEFIELD_FINISH_MS } from "./logicB/minesweeperEnd";
import { RevealFacts } from "./logicReveal";
import { ArcadeRunSummary } from "@/components/duel/ArcadeRunSummary";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";
import { canvasRatio } from "@/lib/battery";

/** A press held this long flags the square instead of revealing it (ms). */
const LONG_PRESS_MS = 380;
/** A press may slide this far (px) off its square and still be that square's. */
const SLIP_PX = 12;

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

/** The count over the board: the mines less the flags placed, and the mines hit. */
function countLine(s: MinesState | null): string {
  if (!s) return "";
  if (minesLockLeft(s, s.tick) > 0 && !minesCleared(s)) return `Mine hit\u2003−${MINES_BLAST_COST}, board locked`;
  const left = minesHudFigures(s).minesLeft;
  return `${left} ${Math.abs(left) === 1 ? "mine" : "mines"} left\u2003${s.hits} ${s.hits === 1 ? "hit" : "hits"}`;
}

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
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [count, setCount] = useState("");
  const arena = useArenaMount().arena;
  // Easy keeps square squares on the ground; the bigger boards fill the play area. A desktop panel lists the counts.
  const geo = useMemo(() => minesViewGeo(rev, box.w, box.h, level === "easy", arena ? 8 : MINES_PAD.top), [rev, box, level, arena]);
  view.geo = geo;
  const field = useMemo(() => ({ w: minesGeoFor(rev).cols * MINES_CELL, h: minesGeoFor(rev).rows * MINES_CELL }), [rev]);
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
        setCount(countLine(s));
        const canvas = columnRef.current?.querySelector<HTMLCanvasElement>("[data-game-arena] canvas.puzzle-board");
        // A mine hit: the board gives a small shake (a crossfade under reduced motion); the hit's own sound plays.
        if (hits >= 0 && s.hits > hits) gameFx("wrong", canvas, { silent: true, noHaptic: true });
        hits = s.hits;
        // The finish's sounds, in step with the run's end (the finish itself is the shared round end's).
        const now = performance.now();
        const finish = minesNoteFinish(s, view, now);
        const id = finish ? `${finish.kind}|${finish.at}` : null;
        if (id !== finished) {
          finished = id;
          played = 0;
          judged = false;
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
  const press = useRef<{ cell: number; x: number; y: number; timer: ReturnType<typeof setTimeout> | null; flagged: boolean } | null>(null);
  const sendRef = useRef<((payload: PointerPayload) => void) | null>(null);
  const geoRef = useRef(geo);
  geoRef.current = geo;

  // The world is the whole slot, measured on the slot's own box, so the board's place and the taps share one geometry.
  useLayoutEffect(() => {
    const slot = columnRef.current?.querySelector<HTMLElement>("[data-arena-slot]");
    if (!slot || typeof ResizeObserver === "undefined") return;
    const fit = () => {
      const w = slot.clientWidth;
      const h = slot.clientHeight;
      setBox((was) => (was.w === w && was.h === h ? was : { w, h }));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(slot);
    return () => ro.disconnect();
  }, [arena]);

  // Development only (the review frames): the win on a real board.
  useEffect(() => {
    if (!import.meta.env?.DEV || typeof window === "undefined") return;
    const w = window as unknown as { __duelzSolveForShots?: () => Promise<void> };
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
    return () => {
      delete w.__duelzSolveForShots;
    };
  }, []);

  const clearPress = () => {
    if (press.current?.timer) clearTimeout(press.current.timer);
    press.current = null;
  };

  /** Still the pressed square's: on it, or a thumb's slip from where it landed. */
  const onPress = (held: { cell: number; x: number; y: number }, x: number, y: number) =>
    minesViewCellAt(x, y, geoRef.current) === held.cell || Math.hypot(x - held.x, y - held.y) * (box.w / geoRef.current.worldW) <= SLIP_PX;

  const pointer = (kind: "down" | "move" | "up", x: number, y: number): PointerPayload | null => {
    const g = geoRef.current;
    if (kind === "down") {
      clearPress();
      const cell = minesViewCellAt(x, y, g);
      if (cell < 0) return null;
      const held = { cell, x, y, timer: null as ReturnType<typeof setTimeout> | null, flagged: false };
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
      if (press.current && !onPress(press.current, x, y)) clearPress();
      return null;
    }
    const held = press.current;
    clearPress();
    if (!held || held.flagged || !onPress(held, x, y)) return null;
    // A number tapped before its flags add up: it shakes a little, with a dull knock (the tap is still sent; the
    // sim opens nothing, as before).
    const now = stateRef.current;
    // A blast has the board: the tap does nothing, on the phone as in the sim.
    if (now && minesLockLeft(now, now.tick + 1) > 0) return null;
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
        className="lb-btn"
        onPressStart={(event) => {
          if (modeRef.current !== value) gameFx("tap", event.currentTarget);
          setMode(value);
        }}
      >
        {label}
      </ArcadeControlButton>
    );
  };
  const finish = useMemo(() => minesFinish(() => stateRef.current, () => geoRef.current), []);

  return (
    <div ref={columnRef} data-stage-column="2" data-lb="minesweeper" data-minefield="" data-mf-world={`${geo.worldW}x${geo.worldH}`} className="lb-stage w-full">
      <ArcadeCanvasStage
        diagKey="minesweeper"
        scene={level === "easy" ? minesweeperFill : minesweeperPlainFill}
        sceneUnderHeader
        label={`${gameDisplayName("minesweeper")}: tap to reveal, long press to flag`}
        background="transparent"
        fitWorld
        overlay={
          arena ? null : (
            <p className="lb-count" data-lb-count="" aria-live="polite">
              {count}
            </p>
          )
        }
        seed={data?.seed ?? 1}
        enabled={data !== null}
        locked={locked}
        worldW={geo.worldW}
        worldH={geo.worldH}
        // The view fills the play area on every screen; the field itself is the same squares everywhere.
        playWorld={field}
        fillSlot
        game={game}
        sounds={sounds}
        checkpoint={minesCheckpoint}
        interval={MINES_CHECKPOINT_INTERVAL}
        encodeRun={encodeMinesweeperRun}
        inputKind={MINES_INPUT_TAP}
        discrete
        pointer={pointer}
        fingers="next"
        cancelPointer={clearPress}
        endHoldMs={(s) => {
          // The finish plays on the board before the run is sent (the round's clock runs on).
          const kind = minesLiveFinishOf(s);
          return minesSubmissionHold(kind, data?.minesHoldRev, reducedMotion());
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
            <div data-home-bar-clear="8" data-game-controls="mode" data-mf-toggle={mode === MINES_MODE_FLAG ? "flag" : "reveal"} className="lb-foot shrink-0 touch-none select-none" role="group" aria-label="Tap mode">
              <div className="lb-dock">
                {segment(MINES_MODE_REVEAL, "Reveal")}
                {segment(MINES_MODE_FLAG, "Flag")}
              </div>
            </div>
          );
        }}
        onSubmit={(answer) => onSubmit(answer)}
        onDraftAnswer={onDraftAnswer}
      />
      <FinishLayer type="minesweeper" draw={finish} board={columnRef} anchor="[data-game-arena]" />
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
          result.flags > 0 && { label: "Flags right", value: `${flagsRight}/${result.flags}` },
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
  Stage: memo(Stage, sameLockedBoard),
  Reveal,
  achieved,
  // It runs on the arcade stage, so its finish plays in that stage's end hold and reads the run's own ended state.
  roundEnd: arcadeRoundEnd<MinesState>({
    outcome: (s) => (minesCleared(s) ? { result: "win" } : { result: "loss", cause: "clock" }),
    finishMs: MINEFIELD_FINISH_MS,
    Box: DetectorBox,
    // The signed line, from the stored safe squares and hits; on a loss the count still covered is not stored, so the reveal's stands.
    // Counted beyond the free opening, as the reveal and the breakdown count them ("49 of 49").
    line: ({ correct, extra: { safe, opening, hits } }) => (correct && typeof safe === "number" ? `${safe - (typeof opening === "number" ? opening : 0)} safe squares, ${hits === 0 ? "no hits" : hits === 1 ? "1 hit" : `${String(hits)} hits`}` : null),
  }),
};

export { MINES_CELL };
