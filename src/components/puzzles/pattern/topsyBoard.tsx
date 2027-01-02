import { roomFor } from "@/lib/duel/longRound";
import { lightPatternBoard } from "./boardLight";
import { usePatternCounter } from "@/components/puzzles/pattern/PatternCounter";
/**
 * Topsy-Turvy gravityRev 3 (the remodel; topsy.ts, docs/depth/d5-remodels.md): the board, the ring row,
 * the live stage, the reveal and the intro still. The tray, blocks, felt and shaded balls keep the polished
 * Topsy-Turvy look (polish-pattern/gravity.css, batch P); holes, stars, home drops and the rings are new
 * (topsy.css). The board animates what replayTopsy decided and never decides anything itself.
 */
import { shownPar, usesParMoves } from "@/lib/duel/parMoves";
import { PlayCount } from "@/components/frame/Placement";
import { LookActions, LookButton, LookIcon, useFinishClock } from "@/components/puzzles/pattern/looks/lookKit";
import { TOPSY_LOOK_FINISH_MS, TopsyCups, TopsyDial, TopsyTray, topsyLayout } from "@/components/puzzles/pattern/looks/topsyLook";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";

import { ArrowPad, gridCellCentre, useGridMetrics, usePrefersReducedMotion, useSwipe } from "@/components/puzzles/GridDrag";
import { useBoardFinish } from "@/components/frame/PuzzleFrame";
import { useTopsyThree } from "@/components/puzzles/pattern/topsyThree";
import { useInFrame } from "@/components/puzzles/batchP/LiveSummary";
import { FramePills, parPills } from "@/components/puzzles/pattern/framePills";
import { useGameFxOnce } from "@/components/fx/GameFx";
import { useRevealBoardWidth } from "@/components/puzzles/pattern/revealBoard";
import { Button } from "@/components/ui/button";
import { useGameKeys } from "@/lib/desktop";
import { decodeGravityTilts, encodeGravityTilts } from "@/lib/duel/gravity";
import { PATTERN_ACTION_LIMIT } from "@/lib/duel/patternTiming";
import { useShownState, useStageState } from "@/lib/duel/stageState";
import { BOARD_FINISH_REDUCED_MS, BOARD_LOSS_MS } from "@/lib/frame/puzzleFrame";
import { puzzleLevel } from "@/lib/levels/levels";
import { TOPSY_LOSS_RING_MS, TOPSY_WIN_FLARE_MS, easeTo, restSquare, topsySwitchMark, topsyFit, topsyFrame, type Topsy3dFrame } from "@/lib/three/games/topsy3dLayout";
import {
  TOPSY_HOME,
  TOPSY_SIZE,
  TOPSY_STARS,
  replayTopsyPuzzle,
  starCount,
  topsyBarCells,
  topsyBoardPar,
  topsyHomeCount,
  topsyMove,
  topsyStart,
  topsyTilt,
  topsyTotalBalls,
  type TopsyBoard as TopsyBoardData,
  type TopsyMove,
  type TopsyReplay,
  type TopsyState,
  type TopsyTilt,
} from "@/lib/duel/topsy";
import type { GravityDir, GravityPuzzleData } from "@/lib/duel/types";
import { usesPatternDec22 } from "@/lib/duel/patternDec22";
import { TOPSY_BAR_MS, TOPSY_SPIN_MS } from "@/lib/levels/pattern/gravity.levels";
import { CostLabel } from "@/components/puzzles/CostLabel";
import { gameFx, gameFxVariant } from "@/lib/fx/kit";
import { soundCue, useSolveMoment } from "@/lib/fx/patternFx";
import { cueHasFile, ensureLoop, playSound, playTick, stopLoop } from "@/lib/sound";
import type { PuzzleRevealProps, PuzzleStageProps } from "@/puzzles/types";

import "@/polish-pattern/topsy.css";

/**
 * Ball colours, each with its own mark (dot, triangle, square, diamond, cross, bar; Expert's seventh and eighth balls,
 * the difficulty levels of 16 Nov 2026: lime green with a heart, pearl white with a crescent) drawn on the ball and in
 * its hole, so a colour is never the only way to tell two balls apart. Normal's six use the first six.
 */
export const TOPSY_COLOURS = ["#F5C542", "#2FD4C4", "#A97BFF", "#FF5FA2", "#4F8BFF", "#FF8A3D", "#8BE04A", "#E8ECF2"] as const; // design-lint-ignore (ball art colours, as the sprites)
const MARKS = [
  <circle key="m" cx="12" cy="12" r="4.2" />,
  <path key="m" d="M12 6.5 L17.5 16.5 H6.5 Z" />,
  <rect key="m" x="7.5" y="7.5" width="9" height="9" rx="1" />,
  <path key="m" d="M12 5.5 L18.5 12 L12 18.5 L5.5 12 Z" />,
  <path key="m" d="M10.2 6h3.6v4.2H18v3.6h-4.2V18h-3.6v-4.2H6v-3.6h4.2z" />,
  <rect key="m" x="5.5" y="10" width="13" height="4" rx="1" />,
  <path key="m" d="M12 18 C5 13.5 5.5 7.5 9.2 7.5 C10.7 7.5 11.6 8.4 12 9.3 C12.4 8.4 13.3 7.5 14.8 7.5 C18.5 7.5 19 13.5 12 18 Z" />,
  <path key="m" d="M15.5 5.8 A6.6 6.6 0 1 0 15.5 18.2 A7.5 7.5 0 0 1 15.5 5.8 Z" />,
];

export function BallMark({ index }: { index: number }) {
  return (
    <svg className="topsy-mark" viewBox="0 0 24 24" aria-hidden="true">
      {MARKS[index % MARKS.length]}
    </svg>
  );
}

/** A switch cup's ring and arrow (gravityRev 10): dashed for the wall's, a solid arc for the tray's. */
function SwitchMark({ kind, dir, spent }: { kind: "bar" | "spin"; dir: 1 | -1; spent: boolean }) {
  const m = topsySwitchMark(kind, dir);
  const what = kind === "bar" ? "Turns the striped wall" : `Turns the tray ${dir === 1 ? "clockwise" : "anticlockwise"}`;
  return (
    <svg className="topsy-switch" data-topsy-switch={kind} data-dir={dir} data-spent={spent ? "" : undefined} viewBox="-3 -3 30 30" role="img" aria-label={what}>
      <path d={m.ring} fill="none" stroke="currentColor" strokeWidth="1.7" strokeDasharray={m.dash.join(" ") || undefined} />
      <path d={m.head} fill="currentColor" />
    </svg>
  );
}

const ARROWS: Record<GravityDir, string> = { U: "▲", D: "▼", L: "◀", R: "▶", X: "↶", Y: "↺" };

/* ------------------------------------------------------------------ the board */

export interface TopsyBoardProps {
  board: TopsyBoardData;
  state: TopsyState;
  size?: number | undefined;
  /** The playable board: a ball arriving home drops into its cup (the effects kit). Still boards (intro, reveal, tile) play nothing. */
  live?: boolean;
  /** Reveal only: the balls not home and their holes are marked (a red ring), so what was missed shows at a glance. */
  missed?: boolean;
  /** The board was just cleared (or the round solved): the holes light in turn. */
  cleared?: boolean;
  /**
   * Stage 12 F3 (Joe, 5 Dec 2026; display only): the round's solve. Once the last ball's roll ends, every ball home
   * rings gold at once, then the pockets glow, and the last ball home bursts; done by ~0.95 s, before the beat.
   */
  finale?: boolean;
}

/** Stage 12 F3: the finale waits for the last ball's roll, at most this long (ms). */
export const TOPSY_FINALE_WAIT_MS = 320;
/** The finale's whole length (ms): the gold rings and pockets are done by ~0.95 s (topsy.css). */
export const TOPSY_FINALE_MS = 950;

/** Roll time per square: every ball rolls at the same constant speed, so balls in a line keep their spacing. */
const ROLL_MS_PER_CELL = 45;
const ROLL_MIN_MS = 90;

/**
 * Each ball's roll time for its latest move (display only): squares travelled × ROLL_MS_PER_CELL, kept until the
 * ball moves again, so a re-render mid-roll never changes a running transition.
 */
function useRollDurations(board: TopsyBoardData, balls: readonly number[]): number[] {
  const last = useRef<{ cells: number[]; ms: number[] } | null>(null);
  const cells = balls.map((cell, i) => (cell === TOPSY_HOME ? board.holes[i]! : cell));
  const before = last.current;
  const ms = cells.map((cell, i) => {
    const from = before?.cells[i];
    if (from === undefined || from === cell) return before?.ms[i] ?? ROLL_MIN_MS;
    const squares = Math.abs((from % TOPSY_SIZE) - (cell % TOPSY_SIZE)) + Math.abs(Math.floor(from / TOPSY_SIZE) - Math.floor(cell / TOPSY_SIZE));
    return Math.max(ROLL_MIN_MS, squares * ROLL_MS_PER_CELL);
  });
  useEffect(() => {
    last.current = { cells, ms };
  });
  return ms;
}

/* ------------------------------------------------------------------ effects (stage 2, 15 Nov 2026) */

/*
 * The board's effects (presentation only; they observe what the stage's replay decided and never change it). Every
 * one moves only transform and opacity, through the effects kit (gameFx) or, for the tray's own art layers, the same
 * Web Animations call with the kit's variant (gameFxVariant): reduced motion is a 120 ms crossfade with no movement,
 * reduced effects a smaller, shorter one. They animate the tray's art layers (`[data-topsy-tilt]`, `[data-topsy-flip]`)
 * and the pieces (the sunk marble, the rings), never the board's measured grid (`[data-topsy-measure]`), the arena or
 * the stage, so no square, roll or control ever moves.
 */

/** The tray's lean on a tilt, in degrees (a real tilt; a tilt that moves nothing leans a third as far). */
export const TOPSY_LEAN_DEG = 6;
export const TOPSY_NUDGE_DEG = 2;
/** Longest a lean runs (the kit's cap for one physical action). */
export const TOPSY_LEAN_MAX_MS = 900;
/** The flip between boards: the cleared tray turns away, the next turns in. */
export const TOPSY_FLIP_OUT_MS = 240;
export const TOPSY_FLIP_IN_MS = 280;
const FADE_MS = 120;

const PERSPECTIVE = "perspective(700px)";
function leanTransform(dir: GravityDir, deg: number): string {
  const r = dir === "U" ? `rotateX(${deg}deg)` : dir === "D" ? `rotateX(${-deg}deg)` : dir === "L" ? `rotateY(${-deg}deg)` : `rotateY(${deg}deg)`;
  return `${PERSPECTIVE} ${r}`;
}

const playing = new WeakMap<Element, Animation>();
/** One Web Animation on a tray art layer or piece (transform and opacity frames only); a new one replaces it. */
function play(el: Element | null | undefined, frames: Keyframe[], options: KeyframeAnimationOptions): Animation | undefined {
  if (!el || typeof (el as HTMLElement).animate !== "function") return undefined;
  playing.get(el)?.cancel();
  try {
    const anim = (el as HTMLElement).animate(frames, options);
    playing.set(el, anim);
    return anim;
  } catch {
    return undefined;
  }
}

/**
 * A tilt leans the tray's art layer towards the tilt and holds it while the balls roll (`rollMs`, the longest roll),
 * then settles back; a tilt that moves nothing (`small`) only nods a third as far and back. Reduced motion: a real
 * tilt crossfades the tray (the balls jump), a dead one shows nothing (nothing changed). A new tilt replaces the lean.
 */
export function leanTopsyTray(el: Element | null | undefined, dir: GravityDir, { small = false, rollMs = 0 } = {}): Animation | undefined {
  if (dir !== "U" && dir !== "D" && dir !== "L" && dir !== "R") return undefined;
  const variant = gameFxVariant("slide");
  if (variant === "reduced") return small ? undefined : play(el, [{ opacity: 0.55 }, { opacity: 1 }], { duration: FADE_MS, easing: "linear" });
  const lite = variant === "lite";
  const deg = (small ? TOPSY_NUDGE_DEG : TOPSY_LEAN_DEG) * (lite ? 0.5 : 1);
  const rest = `${PERSPECTIVE} rotateX(0deg)`;
  if (small) {
    const ms = lite ? 120 : 180;
    return play(el, [{ transform: rest }, { transform: leanTransform(dir, deg), offset: 0.4 }, { transform: rest }], { duration: ms, easing: "ease-out" });
  }
  const ms = Math.min(TOPSY_LEAN_MAX_MS, Math.max(lite ? 200 : 260, rollMs + (lite ? 120 : 200)));
  const peak = Math.min(0.3, 90 / ms);
  const hold = Math.max(peak, Math.min(0.8, rollMs / ms));
  return play(
    el,
    [{ transform: rest }, { transform: leanTransform(dir, deg), offset: peak }, { transform: leanTransform(dir, deg), offset: hold }, { transform: rest }],
    { duration: ms, easing: "ease-out" },
  );
}

/** A cleared board's tray turns away (held hidden: the next board replaces it). Reduced motion: none (the next board fades in). */
export function flipTopsyTrayAway(el: Element | null | undefined): Animation | undefined {
  const variant = gameFxVariant("slide");
  if (variant === "reduced") return undefined;
  const ms = variant === "lite" ? 160 : TOPSY_FLIP_OUT_MS;
  return play(el, [{ transform: "perspective(900px) rotateY(0deg) scale(1)", opacity: 1 }, { transform: "perspective(900px) rotateY(80deg) scale(0.92)", opacity: 0 }], { duration: ms, easing: "ease-in", fill: "forwards" });
}

/** The next board's tray turns in after a cleared one. Reduced motion: a 120 ms crossfade. */
export function flipTopsyTrayIn(el: Element | null | undefined): Animation | undefined {
  const variant = gameFxVariant("slide");
  if (variant === "reduced") return play(el, [{ opacity: 0 }, { opacity: 1 }], { duration: FADE_MS, easing: "linear" });
  const ms = variant === "lite" ? 180 : TOPSY_FLIP_IN_MS;
  return play(el, [{ transform: "perspective(900px) rotateY(-80deg) scale(0.92)", opacity: 0 }, { transform: "perspective(900px) rotateY(0deg) scale(1)", opacity: 1 }], { duration: ms, easing: "ease-out", fill: "backwards" });
}

/**
 * A ball home drops into its cup when its roll ends: the sunk marble shows (an opacity step on its wrapper) and lands
 * with the kit's drop (silent: gravity.lock is the board's pip, timed by topsyTiltSounds). Reduced motion: it crossfades in.
 */
export function dropTopsyBallHome(wrap: Element | null | undefined, rollMs: number): void {
  if (!wrap) return;
  const reduced = gameFxVariant("drop") === "reduced";
  const delay = reduced ? 0 : rollMs;
  play(wrap, [{ opacity: 0 }, { opacity: 1 }], { duration: reduced ? FADE_MS : 90, delay, easing: "linear", fill: "backwards" });
  gameFx("drop", wrap.firstElementChild, { delayMs: delay, silent: true });
}

/** The board's measured grid and its art grid share one template, so the art always sits on the measured squares. */
const gridStyle = { gridTemplateColumns: `repeat(${TOPSY_SIZE}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${TOPSY_SIZE}, minmax(0, 1fr))` };

export function TopsyBoardView({ board, state, size, live = false, cleared = false, missed = false, finale = false }: TopsyBoardProps) {
  const gridRef = useRef<HTMLDivElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const rollMs = useRollDurations(board, state.balls);
  const metrics = useGridMetrics(gridRef, TOPSY_SIZE, TOPSY_SIZE);
  const walls = useMemo(() => new Set(board.walls), [board.walls]);
  // The gallery's ball (round 3): 72 % of a square across (r = 0.36 of a square).
  const ballSize = metrics ? Math.max(6, Math.min(metrics.cellW, metrics.cellH) * TOPSY_BALL_SHARE) : 0;

  // A ball arriving home (live board only): it drops into its cup as its roll ends. A board that mounts with balls
  // already home (a reload, the next board, a still board) plays nothing.
  const seen = useRef(state.balls);
  // The ball that came home last, and its roll (Stage 12 F3's finale bursts on it once its roll ends).
  const lastHome = useRef<{ ball: number; ms: number } | null>(null);
  useLayoutEffect(() => {
    const before = seen.current;
    seen.current = state.balls;
    if (!live || before === state.balls) return;
    let arrived: { ball: number; ms: number } | null = null;
    state.balls.forEach((cell, i) => {
      if (cell !== TOPSY_HOME || before[i] === TOPSY_HOME) return;
      // Of the balls this tilt brings home, the one whose roll ends last.
      if (!arrived || (rollMs[i] ?? 0) >= arrived.ms) arrived = { ball: i, ms: rollMs[i] ?? 0 };
      dropTopsyBallHome(rootRef.current?.querySelector(`[data-topsy-hole="${i}"] [data-topsy-sunk]`), rollMs[i] ?? 0);
    });
    if (arrived) lastHome.current = arrived;
  }, [state.balls, live]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div
      ref={rootRef}
      className={`gravity-board grav-tray topsy-tray relative shrink-0${cleared ? " is-solving" : ""}`}
      data-topsy-board=""
      data-topsy-finale={finale && live ? "" : undefined}
      data-topsy-loss={missed && live ? "" : undefined}
      style={{
        width: size ?? "100%",
        height: size ?? "auto",
        aspectRatio: "1 / 1",
        ["--grav-cols" as string]: TOPSY_SIZE,
        ...(finale && live ? { ["--topsy-fin-at" as string]: `${Math.min(TOPSY_FINALE_WAIT_MS, lastHome.current?.ms ?? 0)}ms` } : {}),
      }}
    >
      {/* The measure box: an empty grid in exactly the art grid's place. It never moves (the effects animate only the
          art layers below), so the squares useGridMetrics measures, and every ball's place, never change with a lean. */}
      <div className="topsy-measure" data-topsy-measure="" aria-hidden="true">
        <div ref={gridRef} className="topsy-grid grid h-full w-full" style={gridStyle} />
      </div>
      {/* The slab (the gallery's round 3): the live board leans back on its front edge (topsy.css `[data-topsy-slab]`);
          still boards (intro, reveal) lie flat. Only the art leans: the measure box above never moves. */}
      <div className="topsy-slab" data-topsy-slab={live ? "lean" : undefined}>
      <div className="topsy-flip" data-topsy-flip="">
        <div className="topsy-tilt" data-topsy-tilt="">
          {live ? <span className="topsy-front" aria-hidden="true" /> : null}
          <div
            className="grav-well"
            {...(board.spins ? { "data-topsy-turns": state.turns ?? 0, style: { transform: `rotate(${(state.turns ?? 0) * 90}deg)`, transition: `transform ${TOPSY_SPIN_MS}ms ease-in-out`, ["--topsy-turn" as string]: `${(state.turns ?? 0) * -90}deg` } } : {})}
          >
            <div className="puzzle-board grav-grid topsy-grid grid h-full w-full" style={gridStyle}>
              {Array.from({ length: TOPSY_SIZE * TOPSY_SIZE }, (_, cell) => {
                if (walls.has(cell)) return <div key={cell} className="grav-block" />;
                const hole = board.holes.indexOf(cell);
                const star = board.stars.indexOf(cell);
                return (
                  <div key={cell} className="grav-floor">
                    {hole >= 0 ? (
                      <span
                        aria-label={state.balls[hole] === TOPSY_HOME ? "Ball home" : "Hole"}
                        className={`grav-socket topsy-hole${state.balls[hole] === TOPSY_HOME ? " is-locked is-home" : missed ? " is-missed" : ""}`}
                        data-topsy-hole={hole}
                        data-missed={missed && state.balls[hole] !== TOPSY_HOME ? "" : undefined}
                        style={{ ["--ball" as string]: TOPSY_COLOURS[hole], ["--order" as string]: hole }}
                      >
                        {state.balls[hole] === TOPSY_HOME ? (
                          <span className="topsy-sunk-wrap" data-topsy-sunk="">
                            <span className="grav-ball-face topsy-sunk" />
                          </span>
                        ) : null}
                        <BallMark index={hole} />
                        {board.bar?.ball === hole ? <SwitchMark kind="bar" dir={board.bar.dir} spent={state.balls[hole] === TOPSY_HOME} /> : null}
                        {board.spins?.map((s) => (s.ball === hole ? <SwitchMark key="spin" kind="spin" dir={s.dir} spent={state.balls[hole] === TOPSY_HOME} /> : null))}
                        {finale && live && state.balls[hole] === TOPSY_HOME ? (
                          <>
                            <span className="topsy-gold-ring" data-topsy-gold="" aria-hidden="true" />
                            {lastHome.current?.ball === hole ? <span className="topsy-gold-burst" data-topsy-burst="" aria-hidden="true" /> : null}
                          </>
                        ) : null}
                      </span>
                    ) : null}
                    {star >= 0 ? <span aria-label="Star" className={`topsy-star${state.starMask & (1 << star) ? " is-taken" : ""}`} /> : null}
                  </div>
                );
              })}
            </div>
            {/* gravityRev 10: the striped wall on its pivot, and the dashed outline of where its switch turns it. */}
            {metrics && board.bar
              ? [true, false].map((ghost) => {
                  const bar = board.bar!, turned = state.bar === "turned";
                  if (ghost && turned) return null;
                  const [first, , last] = topsyBarCells(bar, false) as [number, number, number];
                  const a = gridCellCentre(metrics, first, TOPSY_SIZE), z = gridCellCentre(metrics, last, TOPSY_SIZE);
                  const w = Math.abs(z.x - a.x) + Math.abs(z.y - a.y) + metrics.cellW, h = metrics.cellH;
                  const angle = (bar.across ? 0 : 90) + (ghost || turned ? 90 * bar.dir : 0);
                  return (
                    <span
                      key={ghost ? "ghost" : "wall"}
                      className={ghost ? "topsy-bar-ghost" : "topsy-bar"}
                      data-topsy-bar={ghost ? "next" : (state.bar ?? "")}
                      aria-hidden="true"
                      style={{ width: w - 2, height: h - 2, left: (a.x + z.x) / 2 - w / 2 + 1, top: (a.y + z.y) / 2 - h / 2 + 1, transform: `rotate(${angle}deg)`, transition: ghost ? undefined : `transform ${TOPSY_BAR_MS}ms ease-in-out` }}
                    />
                  );
                })
              : null}
            {metrics
              ? state.balls.map((cell, index) => {
                  const home = cell === TOPSY_HOME;
                  const centre = gridCellCentre(metrics, home ? board.holes[index]! : cell, TOPSY_SIZE);
                  return (
                    <span
                      key={index}
                      aria-hidden="true"
                      className={`grav-ball topsy-ball${home ? " is-home" : missed ? " is-missed" : ""}`}
                      data-ball={index}
                      style={{
                        width: ballSize,
                        height: ballSize,
                        transform: `translate(${centre.x - ballSize / 2}px, ${centre.y - ballSize / 2}px)`,
                        ["--ball" as string]: TOPSY_COLOURS[index],
                        ["--order" as string]: index,
                        ["--roll-ms" as string]: `${rollMs[index]}ms`,
                        // Where the ball's white band sits (the gallery's turning band, each ball its own phase).
                        ["--band" as string]: `${TOPSY_BAND_AT[index % TOPSY_BAND_AT.length]}%`,
                      }}
                    >
                      <BallMark index={index} />
                    </span>
                  );
                })
              : null}
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}

/** One ring per ball, in its colour; filled once that ball is home. */
export function TopsyRings({ state, label }: { state: TopsyState; label?: string }) {
  return (
    <div className="topsy-rings" data-topsy-rings="" aria-label={label ?? `${state.balls.filter((b) => b === TOPSY_HOME).length} of ${state.balls.length} balls home`}>
      {state.balls.map((cell, index) => (
        <span key={index} data-topsy-ring={index} className={`topsy-ring${cell === TOPSY_HOME ? " is-home" : ""}`} style={{ ["--ball" as string]: TOPSY_COLOURS[index] }}>
          <BallMark index={index} />
        </span>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ sounds of a tilt */

/** The rumble's loop volume (gravity.tilt, a loop slot): quiet, under the clicks and pips. */
const RUMBLE_VOLUME = 0.42;
let rumbleStop: ReturnType<typeof setTimeout> | null = null;

/** Starts (or keeps) the roll's rumble and stops it `ms` from now, with a short fade. */
function playTopsyRumble(ms: number): void {
  if (rumbleStop) clearTimeout(rumbleStop);
  if (cueHasFile("gravity.tilt")) ensureLoop("gravity.tilt", RUMBLE_VOLUME, 30);
  // Until the loop has decoded: the library's one-shot marble roll (ensureLoop has asked for the file).
  else playSound("arc_marble_roll", 0.6);
  rumbleStop = setTimeout(() => stopTopsyRumble(), Math.max(60, ms - 60));
}

export function stopTopsyRumble(): void {
  if (rumbleStop) clearTimeout(rumbleStop);
  rumbleStop = null;
  stopLoop("gravity.tilt", 90);
}

/** A ball's roll time on the board (the same rule as useRollDurations: squares × ROLL_MS_PER_CELL). */
function rollTimeMs(path: readonly number[]): number {
  return Math.max(ROLL_MIN_MS, (path.length - 1) * ROLL_MS_PER_CELL);
}

/**
 * The sounds of one tilt that moved something, timed on the roll the board draws (display only): the rumble while any
 * ball moves (`gravity.tilt`), a click as each ball comes to rest (`gravity.stop`), a bright pip as each drops home
 * (`gravity.lock`; two or more in the tilt add `gravity.combo`), then the board-cleared sound (`gravity.boardClear`)
 * or, when the tilt used the board's last one, the closing clunk (`gravity.outOfTilts`). Returns the timers.
 */
export function topsyTiltSounds(out: TopsyTilt, boardCleared: boolean, outOfTilts: boolean): ReturnType<typeof setTimeout>[] {
  const timers: ReturnType<typeof setTimeout>[] = [];
  const at = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms));
  const moving = out.paths.filter((p) => p.length > 1);
  const longest = Math.max(0, ...moving.map(rollTimeMs));
  playTopsyRumble(longest);
  const dropped = new Set(out.dropped);
  out.paths.forEach((path, ball) => {
    if (path.length < 2) return;
    if (dropped.has(ball)) at(rollTimeMs(path), () => soundCue("gravity.lock"));
    else at(rollTimeMs(path), () => soundCue("gravity.stop"));
  });
  if (out.dropped.length >= 2) at(Math.max(...out.dropped.map((b) => rollTimeMs(out.paths[b]!))) + 60, () => soundCue("gravity.combo"));
  if (boardCleared) at(longest + 220, () => soundCue("gravity.boardClear"));
  else if (outOfTilts) at(longest + 120, () => soundCue("gravity.outOfTilts"));
  return timers;
}

/* ------------------------------------------------------------------ the live stage */

/** "Out of tilts" over the board while it holds: it lands with the kit's drop (silent: gravity.outOfTilts is the clunk). */
function OutOfTiltsBanner() {
  const ref = useRef<HTMLSpanElement | null>(null);
  useGameFxOnce("drop", ref, true, { silent: true, inGame: true });
  return (
    <span ref={ref} className="topsy-banner" data-topsy-banner="">
      Out of tilts
    </span>
  );
}

/** The ring row's height and its gap to the board. */
const TOPSY_HEAD_PX = 32;

/** How long a finished board stays up (cleared or out of tilts) before the next one shows. */
const BOARD_HOLD_MS = 900;
const BOARD_HOLD_REDUCED_MS = 500;

/** The largest square a board grows to (Joe, 14 Dec 2026): 44 px. The squares sit in the board less its 1.6 % edge. */
const TOPSY_SQUARE_CAP_PX = 44;
const TOPSY_GRID_SHARE = 1 - 2 * 0.016;

/**
 * The live board's square (the Pattern redesign, round 4 of the gallery, 14 Dec 2026): on a phone, Normal and Expert
 * fill the screen's width less 6 px each side; always within the height left under the ring row. On a computer or
 * tablet column, the column's width. Easy (round 4: 84 % of that) grows toward 44 px squares wherever the screen has
 * room (Joe, 14 Dec 2026): up to the same full width, never past 44 px a square, never smaller than its 84 %.
 */
export function topsyBoardSize(width: number, height: number, level: string, screenW: number): number {
  const phone = screenW > 0 && screenW - width <= 48;
  const across = phone ? screenW : width;
  const full = phone ? across - 12 : across;
  const capped = Math.floor((TOPSY_SQUARE_CAP_PX * TOPSY_SIZE) / TOPSY_GRID_SHARE);
  const want = level === "easy" ? Math.min(full, Math.max(Math.round(0.84 * across), capped)) : full;
  return Math.max(0, Math.floor(Math.min(want, height)));
}

/** Each ball's band across its face (%, display only: the gallery's per-ball band phase). */
const TOPSY_BAND_AT = [50, 34, 64, 42, 58, 30, 70, 46] as const;

/** A ball's size as a share of a square (the gallery's round 3: r = 0.36 of a square, lifted toward the eye on its
    leaned slab, so it is drawn about 0.78 of a square across). */
export const TOPSY_BALL_SHARE = 0.78;

/**
 * The live 2D board's slab (the gallery's round 3, topsy.js): it leans back TOPSY_SLAB_REST_DEG on its front edge
 * under a 1000 px perspective seen from 20 % down the board, its near edge the board's full width, a 14 px front face
 * hanging under it and a soft shadow on the page. Display only (topsy.css `[data-topsy-slab="lean"]`).
 */
export const TOPSY_SLAB_REST_DEG = 20;
export const TOPSY_SLAB_PERSP_PX = 1000;
export const TOPSY_SLAB_ORIGIN_Y = 0.2;
export const TOPSY_SLAB_SKIRT_PX = 14;

/** How far down the leaned slab's far edge is drawn on a board of `side` px (the gallery's `farEdge`). */
export function topsySlabTop(side: number): number {
  const a = (TOPSY_SLAB_REST_DEG * Math.PI) / 180, oy = side * TOPSY_SLAB_ORIGIN_Y;
  return oy + ((side - side * Math.cos(a) - oy) * TOPSY_SLAB_PERSP_PX) / (TOPSY_SLAB_PERSP_PX + side * Math.sin(a));
}

/** Two ball lists that put every ball on the same square. */
function sameBalls(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

/** The 3D frame's tray turn and pivoting wall, easing to `state` (gravityRev 10). */
function switchEase(f: Topsy3dFrame | undefined, state: TopsyState, now: number): Partial<Topsy3dFrame> {
  const turns = state.turns ?? 0, bar = state.bar === "turned" ? 1 : 0, waits = state.bar === "waits";
  const spin = f?.turns?.to !== turns, swing = f?.bar?.to !== bar;
  return {
    turns: spin ? (f ? easeTo(f.turns, turns, now, TOPSY_SPIN_MS) : { from: turns, to: turns, startMs: now, ms: 0 }) : f!.turns!,
    bar: swing ? (f ? easeTo(f.bar, bar, now, TOPSY_BAR_MS) : { from: bar, to: bar, startMs: now, ms: 0 }) : f!.bar!,
    barWaits: waits,
    // The waiting wall pulses until it turns.
    ...(waits ? { busyUntil: now + 600_000 } : spin || swing || f?.barWaits ? { busyUntil: now + 700 } : {}),
  };
}

/** How long one part of a move shows before the next starts. */
function phaseMs(phase: TopsyMove["phases"][number]): number {
  return phase.kind === "roll" ? Math.max(0, ...phase.out.paths.filter((p) => p.length > 1).map(rollTimeMs)) + 90 : phase.kind === "bar" ? TOPSY_BAR_MS : TOPSY_SPIN_MS;
}

function currentBoardState(puzzle: GravityPuzzleData & { boards: TopsyBoardData[] }, replay: TopsyReplay, index: number): TopsyState {
  const result = replay.boards[index];
  return result ? result.state : topsyStart(puzzle.boards[index]!);
}

export function TopsyStage({ puzzle, locked, onSubmit, onDraftAnswer, phaseStartedAt, now, stateKey = "gravity" }: PuzzleStageProps) {
  const data = puzzle as GravityPuzzleData & { boards: TopsyBoardData[] };
  const [tilts, setTilts] = useStageState<GravityDir[]>(stateKey, "topsyTilts", () => []);
  const submitted = useRef(false);
  const reduced = usePrefersReducedMotion();
  const boardSpaceRef = useRef<HTMLDivElement | null>(null);
  const boardSpace = useGridMetrics(boardSpaceRef, 1, 1);

  const replay = useMemo(() => replayTopsyPuzzle(data, tilts), [data, tilts]);
  const limits = data.tiltLimits ?? [];
  // The difficulty levels (16 Nov 2026): the round's own board and ball counts (Easy: two boards of three balls).
  const boardCount = data.boards.length;
  const totalBalls = topsyTotalBalls(data);

  // A finished board stays up for a moment (display only): the board shown lags the replay's current one.
  // gravityRev 10 (22 Dec 2026): a tilt that sets off a wall or tray turn is shown one part at a time (display only; the
  // whole move is already in the answer), and no tilt is taken until it has come to rest.
  const switches = usesPatternDec22(data, "gravity");
  const [part, setPart] = useState<TopsyState | null>(null);
  const partTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => partTimers.current.forEach(clearTimeout), []);
  const [shown, setShown] = useState(() => Math.min(replay.current, boardCount - 1));
  const holding = shown < Math.min(replay.current, boardCount - 1);
  const current = replay.current;
  // A cleared board's tray flips away at the end of its hold and the next one turns in (display only: the hold, and
  // the input it blocks, are the same with or without the flip; flipTopsyTrayAway / flipTopsyTrayIn).
  const flipIn = useRef(false);
  const hold = reduced && !data.patternTimingRev ? BOARD_HOLD_REDUCED_MS : BOARD_HOLD_MS;
  const clearedShown = Boolean(replay.boards[shown]?.cleared);
  useEffect(() => {
    const target = Math.min(current, boardCount - 1);
    if (shown >= target || part) return;

    const away = clearedShown ? setTimeout(() => flipTopsyTrayAway(boardSpaceRef.current?.querySelector("[data-topsy-flip]")), hold - TOPSY_FLIP_OUT_MS) : null;
    const timer = setTimeout(() => {
      flipIn.current = clearedShown;
      setShown(target);
    }, hold);
    return () => {
      clearTimeout(timer);
      if (away) clearTimeout(away);
    };
  }, [current, shown, hold, clearedShown, boardCount, part]);
  useLayoutEffect(() => {
    if (!flipIn.current) return;
    flipIn.current = false;
    flipTopsyTrayIn(boardSpaceRef.current?.querySelector("[data-topsy-flip]"));
  }, [shown]);

  const board = data.boards[shown]!;
  const state = part ?? currentBoardState(data, replay, shown);
  const boardResult = replay.boards[shown];
  const boardDone = Boolean(boardResult && (boardResult.cleared || boardResult.outOfTilts));
  const tiltsHere = boardResult?.tilts ?? 0;
  const limitHere = limits[shown] ?? 0;
  const over = replay.over;

  // ---- The 3D board (the Pattern redesign, 14 Dec 2026; display only, topsyThree.tsx): what it draws is this frame,
  // kept in step with the board shown. A roll is the same rule as the 2D board's (squares × ROLL_MS_PER_CELL, linear).
  const frame3d = useRef<Topsy3dFrame>(topsyFrame(shown, board, state.balls));
  // gravityRev 10 draws the December 2026 look (looks/topsyLook.tsx); the 3D board is the older stamps'.
  const three = useTopsyThree(!switches, frame3d);
  useLayoutEffect(() => {
    const f = frame3d.current;
    const now = performance.now();
    if (f.key !== shown || f.board !== board) {
      frame3d.current = { ...topsyFrame(shown, board, state.balls), finish: f.finish, ...switchEase(undefined, state, now) };
    } else if (!sameBalls(f.balls, state.balls)) {
      let busy = f.busyUntil;
      const motions = state.balls.map((cell, i) => {
        const from = restSquare(board, f.balls, i);
        const to = restSquare(board, state.balls, i);
        if (from === to) return f.motions[i] ?? null;
        const squares = Math.abs((from % TOPSY_SIZE) - (to % TOPSY_SIZE)) + Math.abs(Math.floor(from / TOPSY_SIZE) - Math.floor(to / TOPSY_SIZE));
        const ms = Math.max(ROLL_MIN_MS, squares * ROLL_MS_PER_CELL);
        busy = Math.max(busy, now + ms + 200);
        return { from, to, startMs: now, ms, sinks: cell === TOPSY_HOME && f.balls[i] !== TOPSY_HOME };
      });
      frame3d.current = { ...f, balls: state.balls, motions, busyUntil: busy, ...switchEase(f, state, now) };
    } else if (switches) frame3d.current = { ...f, ...switchEase(f, state, now) };
    else return;
    three.kick();
  }, [shown, board, state.balls, state.turns, state.bar]); // eslint-disable-line react-hooks/exhaustive-deps

  // The round's in-world finishes (the puzzle frame's useBoardFinish; gallery round 3). Win: the last balls roll and
  // drop into their holes and the holes' rings flare; the board's ring row takes the kit's win, silent (gravity.solve
  // has played). Loss, at the buzzer: the board settles flat and the balls left out get red rings (`gravity.missed`).
  // The 3D renderer owns its light. The fallback light belongs to the
  // leaned slab, excluding the ring row and controls.
  const [lossShown, setLossShown] = useState(false);
  const headRef = useRef<HTMLDivElement | null>(null);
  const finish3d = (kind: "win" | "loss", isReduced: boolean, ms: number) => {
    const now = performance.now();
    frame3d.current = { ...frame3d.current, finish: { kind, startMs: now, reduced: isReduced }, busyUntil: Math.max(frame3d.current.busyUntil, now + ms) };
    three.kick();
  };
  const finishWin = () => {
    gameFx("win", headRef.current, { silent: true });
    // Every hole with its ball home flares in the ball's colour and stays lit (topsy.css `[data-topsy-flare]`).
    boardSpaceRef.current?.querySelector("[data-topsy-board]")?.setAttribute("data-topsy-flare", "");
  };
  const finishLoss = () => {
    stopTopsyRumble();
    for (const t of soundTimers.current) clearTimeout(t);
    setLossShown(true);
    soundCue("gravity.missed");
  };
  useEffect(() => {
    if (!import.meta.env.DEV || !switches) return;
    // The looks build's own frames (scripts/shots/pattern-a-looks.ts): part way through a board, one tilt short, or clear.
    const w = window as unknown as { __joulzLook?: (scene: string, full: { boardSolutions?: string[] }) => void };
    w.__joulzLook = (scene, full) => {
      submitted.current = true;
      const routes = full.boardSolutions ?? [], on = scene === "mid" ? Math.min(1, routes.length - 1) : routes.length - 1;
      const cut = scene === "solved" ? routes[on]!.length : scene === "near" ? routes[on]!.length - 1 : Math.ceil(routes[on]!.length * 0.55);
      setTilts([...routes.slice(0, on).join(""), ...routes[on]!.slice(0, cut)] as GravityDir[]);
      setShown(on);
    };
    return () => {
      delete w.__joulzLook;
    };
  }, [switches, setTilts]);
  const clock = useFinishClock("gravity", TOPSY_LOOK_FINISH_MS);
  useBoardFinish(
    three.shown
      ? {
          win: ({ reduced: isReduced }) => {
            finish3d("win", isReduced, TOPSY_WIN_FLARE_MS);
            finishWin();
            return isReduced ? BOARD_FINISH_REDUCED_MS : TOPSY_FINALE_MS;
          },
          loss: ({ reduced: isReduced }) => {
            finishLoss();
            finish3d("loss", isReduced, TOPSY_LOSS_RING_MS);
            return isReduced ? BOARD_FINISH_REDUCED_MS : Math.max(BOARD_LOSS_MS, TOPSY_LOSS_RING_MS);
          },
        }
      : switches // the new look never loads the 3D board, so it is never shown here
      ? {} // its own finish is the shared round end's (`clock`)
      : {
          win: (ctx) => {
            lightPatternBoard(boardSpaceRef.current?.querySelector(".topsy-tilt") ?? null, ctx);
            finishWin();
          },
          loss: (ctx) => {
            lightPatternBoard(boardSpaceRef.current?.querySelector(".topsy-tilt") ?? null, ctx);
            finishLoss();
          },
        },
  );

  // Sounds (the Pattern overhaul, 15 Nov 2026): every sound of a tilt is timed from the press, on the board's own roll
  // (topsyTiltSounds): the rumble while balls move, a click as each stops, a pip as each drops home (a combo for two or
  // more), the board-cleared sound, the closing clunk when the board runs out of tilts. Stars (older stamps) tick here.
  const seenStars = useRef(replay.stars);
  useEffect(() => {
    if (replay.stars > seenStars.current) playTick(0.8);
    seenStars.current = replay.stars;
  }, [replay.stars]);
  const soundTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  // The new look's finish starts in quiet: a tilt still rolling at the buzzer stops sounding.
  const ending = clock?.outcome.result;
  useEffect(() => {
    if (ending !== "loss") return;
    stopTopsyRumble();
    for (const t of soundTimers.current) clearTimeout(t);
  }, [ending]);
  useEffect(
    () => () => {
      for (const t of soundTimers.current) clearTimeout(t);
      stopTopsyRumble();
    },
    [],
  );

  useEffect(() => {
    onDraftAnswer?.(encodeGravityTilts(tilts));
  }, [tilts, onDraftAnswer]);

  // gravityRev 10: an undone tilt leaves the log, so its length never ends a legal run.
  const full = !switches && data.patternTimingRev === 1 && tilts.length >= roomFor(PATTERN_ACTION_LIMIT);
  // The round goes in when every board is done (cleared or out of tilts), or just before the buzzer.
  useEffect(() => {
    if (locked || submitted.current || (!over && !full)) return;
    submitted.current = true;
    onSubmit(encodeGravityTilts(tilts));
  }, [over, full, tilts, locked, onSubmit]);
  useEffect(() => {
    if (locked || submitted.current) return;
    if (now < phaseStartedAt + (data.timeLimitMs ?? 120_000) - 400) return;
    submitted.current = true;
    onSubmit(encodeGravityTilts(tilts));
  }, [now, phaseStartedAt, locked, data.timeLimitMs, tilts, onSubmit]);

  const solving = useSolveMoment(replay.solved && !part, "gravity.solve");
  const inFrame = useInFrame();

  // The dial points the way the tray was last tipped; a tray that turned by itself lets the marbles fall down the screen.
  const [dial, setDial] = useShownState<GravityDir>(stateKey, "dial", () => (tiltsHere > 0 ? (tilts[tilts.length - 1] ?? "D") : "D"));
  useEffect(() => setDial("D"), [shown]);

  const shut = locked || submitted.current || full || over || holding || boardDone;
  const blocked = shut || part !== null;
  /** The newest tilt asked for while a wall or the tray was still turning: played as it comes to rest. */
  const queued = useRef<GravityDir | null>(null);
  const undo = () => {
    if (blocked || tiltsHere === 0) return;
    setDial(tiltsHere > 1 ? (tilts[tilts.length - 2] ?? "D") : "D");
    setTilts((current) => (switches ? current.slice(0, -1) : [...current, "X"]));
  };
  const reset = () => {
    if (blocked || tiltsHere === 0) return;
    setDial("D");
    setTilts((current) => (switches ? current.slice(0, current.length - tiltsHere) : [...current, "Y"]));
  };

  useGameKeys((kind, key, event) => {
    const used = key === "z" || key === "Backspace" || key === "r";
    if (!used || kind !== "down" || event.repeat) return used;
    if (key === "r") reset();
    else undo();
    return true;
  });

  // The 3D board's tip toward a tilt (display only): held while the balls roll, a nod for a tilt that moves nothing.
  const tip3d = (dir: GravityDir, rollMs: number, small: boolean) => {
    const now = performance.now();
    frame3d.current = { ...frame3d.current, tip: { dir, startMs: now, rollMs, small }, busyUntil: Math.max(frame3d.current.busyUntil, now + Math.max(rollMs, 90) + 220) };
    three.kick();
  };

  const press = (dir: GravityDir) => {
    if (!shut && part !== null) queued.current = dir;
    if (blocked) return;
    const index = replay.current;
    const playing = data.boards[index];
    if (!playing) return;
    const out = topsyMove(playing, currentBoardState(data, replay, index), dir);
    const tray = boardSpaceRef.current?.querySelector("[data-topsy-tilt]");
    // A tilt that moves nothing: a small lean and nothing else (no sound, no draft; the server never counted it).
    // The 3D board nods the same way (display only).
    tip3d(dir, out.moved ? Math.max(0, ...out.paths.filter((path) => path.length > 1).map(rollTimeMs)) : 0, !out.moved);
    setDial(dir);
    if (!out.moved) {
      leanTopsyTray(tray, dir, { small: true });
      return;
    }
    // The tray leans while the balls roll (the board's own roll times); two or more home in one tilt pop their rings
    // as a combo once the last has dropped (kit combo, silent: gravity.combo is topsyTiltSounds').
    const longest = Math.max(0, ...out.paths.filter((path) => path.length > 1).map(rollTimeMs));
    leanTopsyTray(tray, dir, { rollMs: longest });
    if (out.dropped.length >= 2) {
      const rings = boardSpaceRef.current?.querySelectorAll("[data-topsy-ring]");
      const at = reduced ? 0 : Math.max(...out.dropped.map((b) => rollTimeMs(out.paths[b]!))) + 60;
      for (const b of out.dropped) gameFx("combo", rings?.[b], { count: out.dropped.length, silent: true, delayMs: at });
    }
    const next = [...tilts, dir];
    const nextReplay = replayTopsyPuzzle(data, next);
    const after = nextReplay.boards[index];
    // The solving tilt's last sound is the solve's own (useSolveMoment's gravity.solve), not the board-cleared one.
    const clears = Boolean(after?.cleared) && !nextReplay.solved, chain = out.phases.length > 1;
    for (const t of topsyTiltSounds(out, clears && !chain, Boolean(after?.outOfTilts))) soundTimers.current.push(t);
    if (chain) {
      let at = 0;
      partTimers.current = [];
      out.phases.forEach((phase, i) => {
        if (i === 0) setPart(phase.state);
        else
          partTimers.current.push(
            setTimeout(() => {
              setPart(phase.state);
              if (phase.kind === "roll") {
                setDial("D");
                const ms = phaseMs(phase) - 90;
                for (const t of topsyTiltSounds(phase.out, clears && i === out.phases.length - 1, false)) soundTimers.current.push(t);
                leanTopsyTray(boardSpaceRef.current?.querySelector("[data-topsy-tilt]"), "D", { rollMs: ms });
                tip3d("D", ms, false);
              } else soundCue("gravity.stop");
            }, at),
          );
        at += phaseMs(phase);
      });
      partTimers.current.push(setTimeout(() => setPart(null), at));
    }
    soundTimers.current = soundTimers.current.slice(-64);
    setTilts(next);
  };

  // A swipe anywhere on the board (Joe, 14 Dec 2026) sends exactly the tilt its arrow sends: the same press.
  const swipe = useSwipe((dir) => press(dir), { disabled: shut });
  useEffect(() => {
    const next = queued.current;
    if (part !== null || next === null) return;
    queued.current = null;
    press(next);
  }, [part]); // eslint-disable-line react-hooks/exhaustive-deps

  const starsHere = board.stars.filter((_, i) => state.starMask & (1 << i)).length;
  const noStars = usesParMoves(data);
  const tiltText = limitHere ? `${tiltsHere} / ${limitHere}` : `${tiltsHere}`;
  const outOfTilts = Boolean(boardResult?.outOfTilts);
  const par = shownPar(data);
  const boardPar = topsyBoardPar(data, shown);
  // Use the board par when present and the round total on older stamps.
  const figurePar = boardPar ?? par;
  const figureMoves = boardPar !== null ? tiltsHere : replay.tilts;
  const { counter, figureShown } = usePatternCounter(
    figurePar !== null ? { value: figureMoves, label: "Tilts", of: figurePar, unit: "par", ...(figureMoves > figurePar ? { tone: "warn" as const } : {}) } : null,
  );
  const progressPill = figureShown
    ? { id: "board", label: "Board", value: `${Math.min(shown + 1, boardCount)} / ${boardCount}` }
    : { id: "home", label: "Home", value: `${replay.home} / ${totalBalls}` };
  const level = puzzleLevel(data);
  const boardSize = boardSpace
    ? topsyBoardSize(boardSpace.width, boardSpace.height - TOPSY_HEAD_PX, level, typeof document !== "undefined" ? document.documentElement.clientWidth : 0)
    : 0;

  const slabTop = topsySlabTop(boardSize);

  if (switches) {
    const room = boardSpace ? topsyLayout(boardSpace.width + 24, boardSpace.height, board.starts.length) : null;
    return (
      <div data-stage-column="0" data-polish="gravity" data-topsy-look="dec24" className="topsy-look">
        <PlayCount>
          <span>
            {tiltsHere} {tiltsHere === 1 ? "tilt" : "tilts"}
          </span>
          {boardPar !== null ? <span>Par {boardPar}</span> : null}
          <span className="topsy-dots" role="img" aria-label={`Board ${Math.min(shown + 1, boardCount)} of ${boardCount}`}>
            {data.boards.map((_, i) => (
              <i key={i} data-on={i <= shown ? "" : undefined} />
            ))}
          </span>
        </PlayCount>
        <div ref={boardSpaceRef} data-game-arena="fixed" data-topsy-swipe="" className="topsy-space" {...swipe}>
          {room ? (
            <div className="topsy-place">
              {clock ? <span data-fx="" className="topsy-air" data-ending={clock.outcome.result} style={clock.style} /> : null}
              <TopsyDial dir={dial} size={room.dial} clock={clock} />
              <span className="topsy-gap" />
              <div className="topsy-turn" data-topsy-flip="">
                <div data-topsy-tilt="">
                  <TopsyTray key={shown} board={board} state={state} width={room.tray} clock={clock} />
                </div>
              </div>
              <span className="topsy-gap" />
              <TopsyCups state={state} size={room.cup} gap={room.gap} rows={room.rows} clock={clock} />
            </div>
          ) : null}
        </div>
        <div className="look-pad" data-game-controls="pad">
          <ArrowPad modeSwitch={false} onPress={press} disabled={shut} />
        </div>
        <LookActions className="topsy-actions" hidden={Boolean(clock)}>
          <LookButton data-puzzle-action="" data-puzzle-icon="undo" data-topsy-dock="undo" aria-label="Undo, tilt back" disabled={blocked || tiltsHere === 0} onClick={undo}>
            <LookIcon name="undo" size={27} />
          </LookButton>
          <LookButton data-puzzle-action="" data-puzzle-icon="reset" data-topsy-dock="reset" aria-label="Reset, tilts back" disabled={blocked || tiltsHere === 0} onClick={reset}>
            <LookIcon name="back" size={27} />
          </LookButton>
        </LookActions>
      </div>
    );
  }

  return (
    <div data-stage-column="2" data-polish="gravity" data-topsy="" className="flex min-h-0 flex-1 flex-col gap-2">
      {counter}
      <div
        ref={boardSpaceRef}
        data-game-arena="board"
        data-topsy-swipe=""
        className="topsy-arena flex min-h-0 flex-1 flex-col items-center justify-center"
        style={{ touchAction: "none" }}
        {...swipe}
      >
        {/* The ring row sits just above the board (its 24 px row + 8 px gap come off the board's square). */}
        <div ref={headRef} className="topsy-head" data-topsy-head="">
          <TopsyRings state={state} />
          {inFrame ? null : (
            <span className="topsy-head-count">
              Board {Math.min(shown + 1, boardCount)}/{boardCount} · tilts {tiltText}
            </span>
          )}
        </div>
        {boardSpace ? (
          <div
            className="topsy-board-box"
            data-topsy-box=""
            data-topsy-3d={three.shown ? "" : undefined}
            data-topsy-lean={three.shown ? undefined : ""}
            style={{
              width: boardSize,
              // The 2D slab is drawn shorter than its square (leaned back), so the box is only its seen height and the
              // ring row and the controls sit by it, as the gallery's; the 3D view's box is its own fit.
              height: three.shown ? topsyFit(boardSize).height : Math.round(boardSize - slabTop + TOPSY_SLAB_SKIRT_PX),
              ["--topsy-3d-h" as string]: `${three.canvas ? topsyFit(boardSize).height : 0}px`,
              ["--topsy-slab-top" as string]: `${slabTop}px`,
            }}
          >
            <TopsyBoardView
              key={shown}
              board={board}
              state={state}
              live
              cleared={solving || (Boolean(boardResult?.cleared) && !part)}
              finale={solving}
              missed={lossShown}
              size={boardSize}
            />
            {/* The first board's one-time swipe hint (the gallery's Easy): a finger trail across the board until the first tilt. */}
            {level === "easy" && shown === 0 && replay.tilts === 0 && !three.shown ? (
              <svg className="topsy-swipe-hint" data-topsy-swipe-hint="" viewBox="0 0 120 44" aria-hidden="true">
                <path d="M 10 30 Q 60 8 104 22" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="2 7" strokeLinecap="round" />
                <path d="M 96 14 L 108 23 L 95 30" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="10" cy="30" r="8" fill="currentColor" opacity="0.5" />
              </svg>
            ) : null}
            {/* The 3D board (topsyThree.tsx): a transparent canvas over the board's box, taking no touches. */}
            {three.canvas ? <canvas ref={three.canvas} className="topsy-3d-canvas" data-topsy-3d-canvas="" aria-hidden="true" /> : null}
          </div>
        ) : null}
        {outOfTilts ? <OutOfTiltsBanner /> : null}
      </div>
      <FramePills
        testId="gravity"
        items={boardPar !== null
          ? [
              // gravityRev 8 (the Pattern overhaul): the board's own tilts (undone ones given back) against its par.
              ...(figureShown ? [] : parPills("Tilts", tiltsHere, boardPar)),
              progressPill,
              limitHere ? { id: "left", label: "Tilts left", value: Math.max(0, limitHere - tiltsHere), limit: limitHere, ...(limitHere - tiltsHere <= 3 ? { tone: "warn" as const } : {}) } : null,
            ]
          : par !== null
          ? [
              ...(figureShown ? [] : parPills("Tilts", replay.tilts, par)),
              progressPill,
              limitHere ? { id: "left", label: "Tilts left", value: Math.max(0, limitHere - tiltsHere), limit: limitHere, ...(limitHere - tiltsHere <= 5 ? { tone: "warn" as const } : {}) } : null,
            ]
          : [
              { id: "tilts", label: "Tilts", value: tiltText, ...(limitHere ? { limit: limitHere } : {}), ...(outOfTilts ? { tone: "warn" as const } : {}) },
              // gravityRev 6 (the puzzle batch of 3 Nov 2026, parMoves.ts): no stars, so no star count.
              noStars ? null : { id: "stars", label: "Stars", value: `${starsHere} / ${TOPSY_STARS}` },
              progressPill,
            ]}
      />
      <div data-game-controls="pad" className="flex shrink-0 flex-col items-center gap-3">
        <ArrowPad modeSwitch={false} onPress={press} disabled={shut} />
        <div data-game-controls="actions" className="flex gap-3 px-2">
          <Button
            type="button"
            variant="outline"
            disabled={blocked || tiltsHere === 0}
            onClick={undo}
            data-topsy-dock="undo"
            className="h-11 min-w-11 rounded-xl px-4 font-mono text-xs uppercase tracking-widest text-muted-foreground"
          >
            {switches ? <CostLabel word="Undo" cost="tilt back" /> : "Undo"}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={blocked || tiltsHere === 0}
            onClick={reset}
            data-topsy-dock="reset"
            className="h-11 min-w-11 rounded-xl px-4 font-mono text-xs uppercase tracking-widest text-muted-foreground"
          >
            {switches ? <CostLabel word="Reset" cost="tilts back" /> : "Reset"}
          </Button>
        </div>
        {!inFrame && <p className="topsy-hint" data-topsy-hint="">Swipe the board to tip it, or use the arrows</p>}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ reveal */

/** One board's line in the reveal: how the player left it. */
export type TopsyBoardOutcome = "cleared" | "outOfTilts" | "unfinished" | "notReached";

export interface TopsyRevealBoard {
  /** The player's final state on the board (the start if never reached). */
  state: TopsyState;
  outcome: TopsyBoardOutcome;
  /** The player's tilts on the board (the stored grade's `boardTilts` where it has them). */
  tilts: number;
  /** The board's fewest tilts (the stored minimum; null where the reveal doesn't know it). */
  par: number | null;
  /** The shortest route, letters U / D / L / R (the stored solution's; empty where none is stored). */
  route: string;
  home: number;
}

/**
 * Each board as the reveal shows it (the Pattern overhaul's reveal, 15 Nov 2026): the player's own final board, how it
 * ended, their tilts against the board's par, and the par route. Tilts come from the stored grade (`boardTilts`) where
 * it holds them, so the figures shown are the server's; the replay supplies the boards themselves.
 */
export function topsyRevealBoards(data: GravityPuzzleData & { boards: TopsyBoardData[] }, answer: string, extra?: Record<string, unknown> | null): TopsyRevealBoard[] {
  const replay = replayTopsyPuzzle(data, decodeGravityTilts(answer, data.patternTimingRev));
  const stored = Array.isArray(extra?.["boardTilts"]) ? (extra!["boardTilts"] as unknown[]) : null;
  return data.boards.map((board, i) => {
    const result = replay.boards[i];
    const state = result ? result.state : topsyStart(board);
    const outcome: TopsyBoardOutcome = !result ? "notReached" : result.cleared ? "cleared" : result.outOfTilts ? "outOfTilts" : "unfinished";
    const s = stored?.[i];
    return {
      state,
      outcome,
      tilts: typeof s === "number" && Number.isFinite(s) ? s : (result?.tilts ?? 0),
      par: typeof data.boardMins?.[i] === "number" ? data.boardMins[i]! : null,
      route: data.boardSolutions?.[i] ?? "",
      home: topsyHomeCount(state),
    };
  });
}

const OUTCOME_TEXT: Record<TopsyBoardOutcome, string> = {
  cleared: "Cleared",
  outOfTilts: "Out of tilts",
  unfinished: "Not finished",
  notReached: "Not reached",
};

/**
 * gravityRev 10's par route, replayed: each tilt, then what it set off (the wall's turn, a tray turn, the balls' own roll).
 * A chip shows the board after its part; Play runs through them.
 */
function useParReplay(board: TopsyBoardData, route: string): { chips: { key: string; dir?: GravityDir; label: string; auto: boolean; state: TopsyState }[]; at: number | null; setAt: (at: number | null) => void; playing: boolean; play: () => void } {
  const chips = useMemo(() => {
    let state = topsyStart(board);
    return route.split("").flatMap((d, i) => {
      const out = topsyMove(board, state, d as GravityDir);
      state = out.state;
      return out.phases.map((p, j) =>
        p.kind === "roll"
          ? { key: `${i}.${j}`, dir: (p.auto ? "D" : d) as GravityDir, label: p.auto ? "Rolls by itself" : `Tilt ${i + 1}`, auto: p.auto, state: p.state }
          : { key: `${i}.${j}`, label: p.kind === "bar" ? "The wall turns" : `The tray turns ${p.dir === 1 ? "clockwise" : "anticlockwise"}`, auto: true, state: p.state },
      );
    });
  }, [board, route]);
  const [at, setAt] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    setAt(null);
    setPlaying(false);
  }, [chips]);
  useEffect(() => {
    if (!playing) return;
    if (at !== null && at >= chips.length - 1) return setPlaying(false);
    const t = setTimeout(() => setAt((x) => (x ?? -1) + 1), Math.min(800, Math.max(160, Math.round(4800 / chips.length))));
    return () => clearTimeout(t);
  }, [playing, at, chips]);
  return { chips, at, setAt: (x) => { setPlaying(false); setAt(x); }, playing, play: () => { setAt(-1); setPlaying(true); } };
}

/** The par route as small arrow chips (one a tilt). */
export function TopsyRouteChips({ route }: { route: string }) {
  if (!route) return null;
  return (
    <div className="topsy-route-chips" data-topsy-route="" data-long={route.length > 7 ? "" : undefined} aria-label={`Par route: ${route.length} tilts`}>
      <span className="topsy-route-label">Par route</span>
      {route.split("").map((d, i) => (
        <span key={i} className="topsy-chip" data-dir={d}>
          {ARROWS[d as GravityDir] ?? d}
        </span>
      ))}
    </div>
  );
}

export function TopsyReveal({ puzzle, myAnswer, myCorrect, myMsRemaining, myExtra }: PuzzleRevealProps) {
  const data = puzzle as GravityPuzzleData & { boards: TopsyBoardData[] };
  const boards = useMemo(() => topsyRevealBoards(data, myAnswer ?? "", myExtra), [data, myAnswer, myExtra]);
  // The board opened first: where the player stopped (the first not cleared), else the first.
  const firstOpen = Math.max(0, boards.findIndex((b) => b.outcome !== "cleared"));
  const [pick, setPick] = useState(firstOpen);
  const index = Math.min(pick, boards.length - 1);
  const b = boards[index]!;
  const noStars = usesParMoves(data);
  const switches = usesPatternDec22(data, "gravity");
  const par10 = useParReplay(data.boards[index]!, switches ? b.route : "");
  const parState = par10.at === null ? null : par10.at < 0 ? topsyStart(data.boards[index]!) : par10.chips[par10.at]!.state;
  // The round's totals, from the stored grade where it has them (the replay otherwise, for stored rounds without them).
  const num = (k: string) => (typeof myExtra?.[k] === "number" ? (myExtra[k] as number) : null);
  const cleared = num("cleared") ?? boards.filter((x) => x.outcome === "cleared").length;
  const home = num("home") ?? boards.reduce((n, x) => n + x.home, 0);
  const tilts = num("tilts") ?? boards.reduce((n, x) => n + x.tilts, 0);
  const par = num("parTilts") ?? (data.boardMins ? data.boardMins.reduce((n, m) => n + m, 0) : null);
  const total = data.boards.reduce((n, x) => n + x.starts.length, 0);
  const ballsHere = data.boards[index]!.starts.length;
  const secondsLeft = myCorrect && typeof myMsRemaining === "number" ? Math.max(0, Math.round(myMsRemaining / 1000)) : null;
  const starsTaken = starCount(b.state.starMask);
  // A solved round's result lands with the kit's win (silent: the round already played gravity.solve).
  const result = useRef<HTMLDivElement | null>(null);
  useGameFxOnce("win", result, Boolean(myCorrect), { silent: true });
  // The board drawn at the template's stage size (the polish plan's G4, 27 Nov 2026): what the stage has left after the
  // switcher, the board's line, its route and the round's pills.
  const rootRef = useRef<HTMLDivElement | null>(null);
  const squareRef = useRef<HTMLDivElement | null>(null);
  const fit = useRevealBoardWidth(rootRef, squareRef);
  // Outside the reveal template (a replay panel) no stage is ever measured: the tray takes the box the CSS gives it, where
  // it drew nothing (the room playthrough, 24 Dec 2026).
  const [boxed, setBoxed] = useState<number | null>(null);
  useLayoutEffect(() => {
    const w = fit === null ? (squareRef.current?.offsetWidth ?? 0) : 0;
    if (w > 0) setBoxed(w);
  });
  const trayWidth = fit ?? boxed;
  return (
    <div ref={rootRef} className="grav-reveal topsy-reveal flex min-h-0 w-full flex-1 flex-col items-center gap-2" data-topsy-reveal="">
      {/* One board at a time, large, with a switcher (Joe's reveal rules, 15 Nov 2026). */}
      <div className="topsy-board-tabs" role="tablist" aria-label="Board shown">
        {boards.map((x, i) => (
          <button
            key={i}
            type="button"
            role="tab"
            aria-selected={i === index}
            data-outcome={x.outcome}
            className="topsy-board-tab"
            onClick={() => setPick(i)}
          >
            Board {i + 1}
          </button>
        ))}
      </div>
      {/* Joe's fix (stage 2, 15 Nov 2026): the line and its pills are the board chosen above, all of them (its outcome,
          your tilts on it, its par, its balls home), so they can never contradict; the round's totals sit apart under
          "Round". Each board's tilts are the stored grade's `boardTilts`, its home count the grader's own replay. */}
      <div ref={result} className="topsy-board-sum" data-topsy-board-sum="" data-board={index + 1}>
        <p className="topsy-board-line">
          <span className="topsy-board-name">Board {index + 1} · </span><span data-outcome={b.outcome}>{OUTCOME_TEXT[b.outcome]}</span>
        </p>
        <div className="topsy-key-pills" data-own-count="" data-topsy-board-pills="">
          <span className="topsy-key" data-key="tilts"><span>Tilts</span> <b>{b.tilts}</b></span>
          {b.par !== null ? <span className="topsy-key" data-key="par"><span>Par</span> <b>{b.par}</b></span> : null}
          <span className="topsy-key" data-key="home"><span>Home</span> <b>{b.home} of {ballsHere}</b></span>
          {noStars ? null : <span className="topsy-key" data-key="stars"><span>Stars</span> <b>{starsTaken} of {data.boards[index]!.stars.length}</b></span>}
        </div>
      </div>
      <div className="grav-reveal-space">
        <div ref={squareRef} className="grav-reveal-square" data-reveal-board="" style={fit ? { width: fit, height: fit } : undefined}>
          {switches ? (
            trayWidth ? <TopsyTray key={index} board={data.boards[index]!} state={parState ?? b.state} missed={!parState && b.outcome !== "cleared"} width={trayWidth} /> : null
          ) : (
            <TopsyBoardView key={index} board={data.boards[index]!} state={parState ?? b.state} missed={!parState && b.outcome !== "cleared"} />
          )}
        </div>
      </div>
      {switches ? (
        <div className="topsy-route-chips" data-topsy-route="" data-long="" aria-label={`Par route: ${b.route.length} tilts`}>
          <Button type="button" variant="outline" size="sm" className="h-11 px-3 text-xs" onClick={() => (par10.at === null ? par10.play() : par10.setAt(null))}>
            {par10.at === null ? "Play par route" : "Your board"}
          </Button>
          {par10.chips.map((chip, i) => (
            <button key={chip.key} type="button" className="topsy-chip" data-dir={chip.dir} data-auto={chip.auto ? "" : undefined} aria-label={chip.label} aria-pressed={par10.at === i} onClick={() => par10.setAt(i)}>
              {chip.dir ? ARROWS[chip.dir] : chip.label.includes("wall") ? "▥" : chip.label.includes("anti") ? "↺" : "↻"}
            </button>
          ))}
          {par10.chips.some((x) => x.auto) ? <span className="topsy-route-label">Dashed: by itself</span> : null}
        </div>
      ) : (
        <TopsyRouteChips route={b.route} />
      )}
      {/* The round's totals, the player's own, from the stored grade, under their own "Round" label. Joe's stage-2 answer
          (16 Nov 2026): the label above and the pills on one line at 375 and 390 px, with shorter labels ("Boards 3/3",
          "Left 50 s"), never under 11 px. */}
      <div className="topsy-round" data-own-count="" data-topsy-keys="">
        <span className="topsy-round-label">Round</span>
        <div className="topsy-round-pills" data-topsy-round-pills="">
          <span className="topsy-key" data-key="boards" aria-label={`Boards cleared: ${cleared} of ${data.boards.length}`}><span>Boards</span> <b>{cleared}/{data.boards.length}</b></span>
          <span className="topsy-key" data-key="home" aria-label={`Marbles home: ${home} of ${total}`}><span>Home</span> <b>{home}/{total}</b></span>
          <span className="topsy-key" data-key="tilts"><span>Tilts</span> <b>{tilts}</b></span>
          {par !== null ? <span className="topsy-key" data-key="par"><span>Par</span> <b>{par}</b></span> : null}
          {secondsLeft !== null ? <span className="topsy-key" data-key="time" aria-label={`Time left: ${secondsLeft} seconds`}><span>Left</span> <b>{secondsLeft} s</b></span> : null}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ intro still */

/**
 * A fixed board (never randomised): one tilt right rolls five balls home. No stars since gravityRev 6 (the puzzle
 * batch of 3 Nov 2026), which deals none.
 */
const INTRO_BOARD: TopsyBoardData = {
  walls: [5, 26, 44, 57, 63, 78, 81],
  starts: [10, 31, 52, 3, 70, 86],
  holes: [17, 36, 55, 33, 75, 89],
  stars: [],
};
const INTRO_AFTER: TopsyState = topsyTilt(INTRO_BOARD, new Set(INTRO_BOARD.walls), topsyStart(INTRO_BOARD), "R").state;

export function TopsyIntroExample() {
  const before = topsyStart(INTRO_BOARD);
  return (
    <div className="flex flex-col items-center gap-2" data-topsy-intro="">
      <div className="flex items-center gap-3">
        <div style={{ width: 150 } as CSSProperties}>
          <TopsyBoardView board={INTRO_BOARD} state={before} size={150} />
        </div>
        <span className="font-mono text-xs text-muted-foreground">▶</span>
        <div style={{ width: 150 } as CSSProperties}>
          <TopsyBoardView board={INTRO_BOARD} state={INTRO_AFTER} size={150} />
        </div>
      </div>
      <p className="text-center text-xs text-muted-foreground">
        One tilt right: five marbles roll over their own cups and drop in.
      </p>
    </div>
  );
}

/** For checks: the intro still's board and the state after its tilt. */
export const TOPSY_INTRO = { board: INTRO_BOARD, after: INTRO_AFTER, tilt: "R" as GravityDir };
