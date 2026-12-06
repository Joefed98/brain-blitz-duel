import { useRef, useState } from "react";

import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { ArcadeControlButton } from "@/components/puzzles/ArcadeControlButton";
import { minesweeperFill } from "@/lib/arcade/arenaFills.renderer";
import {
  minesCellAt,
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
  MINES_REV_LOGIC,
  MINES_RUN_TICKS,
  minesSafeFor,
  MINES_WORLD_H,
  MINES_WORLD_W,
  minesGeoFor,
  type MinesState,
} from "@/lib/arcade/minesweeper";
import { setMinesNudge } from "@/lib/arcade/minesweeper.renderer";
import { minesTapNumberSound } from "@/lib/fx/gameSounds";
import { MINES_ART, minesweeperArtGameFor, paintMinesCover, paintMinesFlag, paintMinesNumber, paintMinesOpen } from "@/lib/arcade/minesweeper.renderer";
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { encodeMinesweeperRun, replayMinesweeperRun } from "@/lib/duel/minesweeper";
import { gameDisplayName } from "@/lib/duel/gameNames";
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

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: MinesweeperPuzzleData | null = puzzle.type === "minesweeper" ? puzzle : null;
  /** The squares as last drawn (the sound observer sees every frame), for minesSendsTap. */
  const openRef = useRef<readonly number[] | null>(null);
  const stateRef = useRef<MinesState | null>(null);
  const [sounds] = useState(() => () => {
    const inner = minesweeperSounds();
    return {
      frame: (s: MinesState, running: boolean) => {
        openRef.current = s.open;
        stateRef.current = s;
        inner.frame(s, running);
      },
      stop: () => inner.stop(),
    };
  });
  const [mode, setMode] = useState<number>(MINES_MODE_REVEAL);
  const modeRef = useRef(mode);
  modeRef.current = mode;
  /** The pressed square, when the press began and whether a long press already flagged it. */
  const press = useRef<{ cell: number; timer: ReturnType<typeof setTimeout> | null; flagged: boolean } | null>(null);
  const sendRef = useRef<((payload: PointerPayload) => void) | null>(null);
  const game = minesweeperArtGameFor(data?.minesRev);
  // The level's board (minesRev 3–5 each its own size; minesweeper.ts minesGeoFor).
  const geo = minesGeoFor(data?.minesRev);

  const clearPress = () => {
    if (press.current?.timer) clearTimeout(press.current.timer);
    press.current = null;
  };

  const pointer = (kind: "down" | "move" | "up", x: number, y: number): PointerPayload | null => {
    if (kind === "down") {
      clearPress();
      const cell = minesCellAt(x, y, geo);
      if (cell < 0) return null;
      const held = { cell, timer: null as ReturnType<typeof setTimeout> | null, flagged: false };
      held.timer = setTimeout(() => {
        if (press.current !== held) return;
        held.flagged = true;
        // A long press flags (or unflags) whatever the switch says, and never opens anything.
        if (minesSendsTap(openRef.current, cell, MINES_MODE_FLAG)) sendRef.current?.({ k: MINES_INPUT_TAP, a: cell, b: MINES_MODE_FLAG, c: 0 });
      }, LONG_PRESS_MS);
      press.current = held;
      return null;
    }
    if (kind === "move") {
      // Sliding off the square cancels the press.
      if (press.current && minesCellAt(x, y, geo) !== press.current.cell) clearPress();
      return null;
    }
    const held = press.current;
    clearPress();
    if (!held || held.flagged || minesCellAt(x, y, geo) !== held.cell) return null;
    // A number tapped before its flags add up: it shakes a little, with a dull knock (the tap is still sent; the
    // sim opens nothing, as before).
    const now = stateRef.current;
    if (now && now.open[held.cell] === MINES_OPEN && (now.nums[held.cell] ?? 0) > 0) {
      const flagged = minesNeighbours(held.cell, geo).filter((n) => now.open[n] === MINES_FLAG).length;
      if (flagged !== now.nums[held.cell]) {
        setMinesNudge(held.cell, now.tick);
        minesTapNumberSound();
      }
    }
    if (!minesSendsTap(openRef.current, held.cell, modeRef.current)) return null;
    return { k: MINES_INPUT_TAP, a: held.cell, b: modeRef.current, c: 0 };
  };

  const segment = (value: number, label: string) => {
    const on = mode === value;
    return (
      <ArcadeControlButton
        type="button"
        data-home-bar-fill=""
        aria-label={label}
        aria-pressed={on}
        disabled={locked}
        className={`h-[52px] w-full rounded-xl border-2 p-0 text-[15px] font-extrabold tracking-wide ${on ? "border-primary bg-primary/25 text-primary shadow-[0_0_14px_rgba(245,184,46,0.3)] hover:bg-primary/25" : "border-white/15 bg-background/40 text-muted-foreground hover:bg-background/40"}`}
        onPressStart={() => setMode(value)}
      >
        {label === "Flag" ? "⚑ Flag" : "Reveal"}
      </ArcadeControlButton>
    );
  };

  return (
    <div data-stage-column="2" className="flex min-h-0 w-full flex-1 flex-col gap-2">
      <ArcadeCanvasStage
        diagKey="minesweeper"
        scene={minesweeperFill}
        label={`${gameDisplayName("minesweeper")}: tap to reveal, long press to flag`}
        background={MINES_ART.bg}
        fitWorld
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
            <div data-home-bar-clear="8" data-game-controls="mode" className="grid h-[52px] shrink-0 touch-none select-none grid-cols-2 gap-3" role="group" aria-label="Tap mode">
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
