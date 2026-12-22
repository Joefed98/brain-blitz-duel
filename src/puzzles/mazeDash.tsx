import { shownPar, usesParMoves } from "@/lib/duel/parMoves";
import { HudPills } from "@/components/puzzles/HudPills";
import "@/polish-layout/polish-nov3-speedatt.css";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { memo, useContext, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { GoalLineContext, useGoalProgress, useGoalText } from "@/components/duel/GameFrame";
import { useBeforePaint } from "@/components/puzzles/useBeforePaint";

import { registerFxPreview } from "@/components/puzzles/speedFx";

import { ArrowPad, gridCellAt } from "@/components/puzzles/GridDrag";
import { attentionArt } from "@/components/puzzles/attention/attentionArt";
import { RevealLegend, RevealStats } from "@/components/puzzles/attention/RevealParts";
import { attnSound, lightBoardFinish } from "@/components/puzzles/attention/attentionFx";
import { gameFx } from "@/lib/fx/kit";

import {
  MAZE_E,
  MAZE_N,
  MAZE_S,
  MAZE_W,
  decodeMazePath,
  encodeMazePath,
  mazeOpen,
  mazeRoute,
  verifyMazePath,
} from "@/lib/duel/maze";
import { useStageState } from "@/lib/duel/stageState";
import {
  LAB_STARS,
  LAB_TRAIL_MAX,
  decodeMazeTrail,
  encodeMazeTrail,
  mazeStarsTaken,
  mazeTrailBacktracks,
  mazeTrailRoute,
  mazeTrailWalk,
  usesMazeDepth,
} from "@/lib/duel/depth/labyrinth";
import { mazeColsOf, mazeStraightFill } from "@/lib/duel/maze";
import { mazeExitShown } from "@/lib/duel/attentionLevels";
import { mazeKeysOf, mazeKeysTaken, mazeKeysWalk } from "@/lib/duel/mazeKeys";
import { MazeKeysLayer } from "./attentionLevelArt";
import { MAZE_CELLS, MAZE_COLS, MAZE_TIME_MS, type MazePuzzleData } from "@/lib/duel/types";
import { playCorrect, playSound } from "@/lib/sound";
import { mazeStandard } from "@/lib/duel/standard/attention";

import { playMazeTrace } from "./labyrinthArt";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { count, type Achieved } from "@/lib/finish/achieved";
import { BEAT_CLEAR_MS, FinishStamp, SOLVE_FINISH_MS, useFamilyFinish } from "@/components/puzzles/familyFinish";
import { perfectMomentName } from "@/lib/words/moments";
import type { PuzzleData } from "@/lib/duel/types";
import { useBoardFinish } from "@/components/frame/PuzzleFrame";
import {
  GATE_BEAT_MS,
  GATE_OPEN_MS,
  gateMsToChange,
  gateOpenAt,
  splitGateTimes,
  joinGateTimes,
  mazeGatesOf,
  usesMazeGates,
} from "@/lib/duel/mazeGates";
import { mazeKeyTour } from "@/lib/duel/mazeKeys";
import { mazeFastest, mazePlay } from "@/lib/duel/attentionPlay/labyrinth";
import { serverNow } from "@/lib/duel/clock";
import { MazeGatesLayer } from "./mazeGatesArt";
import "@/polish-attention/attention-redesign.css";

const GOLD = "var(--primary)";

/** Five-point star polygon centred at (cx, cy), in SVG grid units. */
function starPoints(cx: number, cy: number, outer: number, inner: number): string {
  const points: string[] = [];
  for (let i = 0; i < 10; i += 1) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    points.push(`${cx + radius * Math.cos(angle)},${cy + radius * Math.sin(angle)}`);
  }
  return points.join(" ");
}

type Wall = { x1: number; y1: number; x2: number; y2: number };

/**
 * The maze itself, memoised so a route step never redraws it: a flagstone floor
 * (pattern, deterministic), then every wall three times for depth — a drop shadow,
 * the stone body and a thin lit top edge. Walls sit on the same grid lines as before.
 */
const MazeWalls = memo(function MazeWalls({ cells, cols, rows, k = 1, hedge = false }: { cells: number[]; cols: number; rows: number; k?: number; hedge?: boolean }) {
  const id = useId().replace(/:/g, "");
  const walls: Wall[] = [];
  cells.forEach((mask, cell) => {
    const col = cell % cols;
    const row = Math.floor(cell / cols);
    if (!(mask & MAZE_N)) walls.push({ x1: col, y1: row * k, x2: col + 1, y2: row * k });
    if (!(mask & MAZE_W)) walls.push({ x1: col, y1: row * k, x2: col, y2: (row + 1) * k });
    if (!(mask & MAZE_S) && row === rows - 1)
      walls.push({ x1: col, y1: (row + 1) * k, x2: col + 1, y2: (row + 1) * k });
    if (!(mask & MAZE_E) && col === cols - 1)
      walls.push({ x1: col + 1, y1: row * k, x2: col + 1, y2: (row + 1) * k });
  });
  const d = walls.map((w) => `M${w.x1} ${w.y1}L${w.x2} ${w.y2}`).join("");
  // mazeRev 7 (the Attention redesign, Joe's gallery #719): a hedge maze on raked gravel, lit from the top left: a soft
  // shadow, the dark body, the lit crown and a scatter of leaves along each hedge (board art).
  if (hedge)
    return (
      <g data-maze-hedge="">
        <defs>
          {/* The gallery's raked gravel (round 2): a warm sand gradient with a fine grain of light and dark specks. */}
          <linearGradient id={`maze-sand-${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#C9B48A" />
            <stop offset="1" stopColor="#A8946C" />
          </linearGradient>
          <pattern id={`maze-gravel-${id}`} width="1" height={k} patternUnits="userSpaceOnUse">
            <circle cx="0.32" cy={0.15 * k} r="0.040" fill="rgba(90,70,40,0.35)" />
            <circle cx="0.07" cy={0.54 * k} r="0.031" fill="rgba(255,246,220,0.35)" />
            <circle cx="0.06" cy={0.51 * k} r="0.021" fill="rgba(90,70,40,0.35)" />
            <circle cx="0.43" cy={0.07 * k} r="0.023" fill="rgba(255,246,220,0.35)" />
            <circle cx="0.42" cy={0.83 * k} r="0.024" fill="rgba(90,70,40,0.35)" />
            <circle cx="0.22" cy={0.63 * k} r="0.048" fill="rgba(255,246,220,0.35)" />
            <circle cx="0.58" cy={0.40 * k} r="0.049" fill="rgba(90,70,40,0.35)" />
            <circle cx="0.05" cy={0.86 * k} r="0.029" fill="rgba(255,246,220,0.35)" />
            <circle cx="0.14" cy={0.12 * k} r="0.029" fill="rgba(90,70,40,0.35)" />
            <circle cx="0.82" cy={0.18 * k} r="0.037" fill="rgba(255,246,220,0.35)" />
            <circle cx="0.64" cy={0.37 * k} r="0.036" fill="rgba(90,70,40,0.35)" />
            <circle cx="0.06" cy={0.06 * k} r="0.026" fill="rgba(255,246,220,0.35)" />
            <circle cx="0.68" cy={0.43 * k} r="0.029" fill="rgba(90,70,40,0.35)" />
            <circle cx="0.59" cy={0.45 * k} r="0.029" fill="rgba(255,246,220,0.35)" />
            <circle cx="0.79" cy={0.70 * k} r="0.027" fill="rgba(90,70,40,0.35)" />
            <circle cx="0.57" cy={0.53 * k} r="0.046" fill="rgba(255,246,220,0.35)" />
          </pattern>
        </defs>
        <rect width={cols} height={rows * k} fill={`url(#maze-sand-${id})`} />
        <rect width={cols} height={rows * k} fill={`url(#maze-gravel-${id})`} />
        {/* The gallery's hedge (maze.js paintStatic): a blurred shadow down and right, the dark body, two lit layers
            towards the top left, then leaves in four greens scattered along every run. */}
        <path d={d} transform="translate(0.15 0.2)" stroke="rgba(20,30,10,0.55)" strokeWidth={0.4} strokeLinecap="round" fill="none" />
        <path d={d} stroke="#123E21" strokeWidth={0.39} strokeLinecap="round" fill="none" />
        <path d={d} transform="translate(-0.027 -0.04)" stroke="#28753A" strokeWidth={0.31} strokeLinecap="round" fill="none" />
        <path d={d} transform="translate(-0.054 -0.075)" stroke="#509A43" strokeWidth={0.18} strokeLinecap="round" fill="none" />
        {/* Broken highlights and shadow pockets follow the wall runs. */}
        <path d={d} stroke="#174B26" strokeWidth={0.12} strokeLinecap="round" strokeDasharray=".08 .13 .04 .25 .03 .11" fill="none" transform="translate(.075 .068)" />
        <path d={d} stroke="#84C954" strokeWidth={0.12} strokeLinecap="round" strokeDasharray=".06 .25 .03 .16 .12 .28" fill="none" transform="translate(-.093 -.108)" />
        <path d={d} stroke="#236031" strokeWidth={0.105} strokeLinecap="round" strokeDasharray=".04 .33 .12 .24 .03 .12" fill="none" transform="translate(.02 -.065)" />
        <path d={d} stroke="#C0DD74" strokeWidth={0.072} strokeLinecap="round" strokeDasharray=".015 .39 .06 .17 .02 .29" fill="none" transform="translate(-.12 -.125)" />
      </g>
    );
  return (
    <g>
      <defs>
        <pattern id={`maze-floor-${id}`} width="2" height={2 * k} patternUnits="userSpaceOnUse">
          <rect width="2" height={2 * k} fill="var(--maze-floor)" />
          <rect width="1" height={k} fill="var(--maze-floor-alt)" />
          <rect x="1" y={k} width="1" height={k} fill="var(--maze-floor-alt)" />
          <circle cx="0.3" cy={0.7 * k} r="0.05" fill="var(--maze-floor-speck)" />
          <circle cx="1.65" cy={0.35 * k} r="0.06" fill="var(--maze-floor-speck)" />
          <circle cx="1.2" cy={1.6 * k} r="0.04" fill="var(--maze-floor-speck)" />
        </pattern>
      </defs>
      <rect width={cols} height={rows * k} fill={`url(#maze-floor-${id})`} />
      {/* The Attention overhaul (15 Nov 2026): a Blender-rendered dark flagstone floor over the drawn one. */}
      <image href={attentionArt("maze", "floor")} x={0} y={0} width={cols} height={rows * k} preserveAspectRatio="xMidYMid slice" data-maze-floor="" />
      {/* Polish batch S: a wide, faint ambient shadow under every wall for depth (display only). */}
      <path d={d} transform="translate(0.09 0.13)" stroke="rgba(0,0,0,0.28)" strokeWidth={0.3} strokeLinecap="round" fill="none" />
      <path d={d} transform="translate(0.05 0.07)" stroke="var(--maze-wall-shadow)" strokeWidth={0.2} strokeLinecap="square" fill="none" />
      {/* The Attention overhaul (15 Nov 2026, concept A): raised satin-metal walls: a darker metal body, a sheen down
          its middle and a crisp lit edge on the top-left side (light, never a glow). */}
      <path d={d} stroke="var(--maze-wall)" strokeWidth={0.17} strokeLinecap="square" fill="none" />
      <path d={d} stroke="var(--maze-wall-sheen, var(--maze-wall))" strokeWidth={0.07} strokeLinecap="square" fill="none" />
      <path d={d} transform="translate(-0.03 -0.035)" stroke="var(--maze-wall-top)" strokeWidth={0.035} strokeLinecap="square" fill="none" />
    </g>
  );
});

/** Stone walls on a flagstone floor, with the drawn route over the top. */
export function MazeBoard({
  cells,
  cols = MAZE_COLS,
  start,
  exit,
  path,
  ghost,
  reveal = false,
  onCell,
  onRelease,
  k = 1,
  stars,
  taken,
  exitShown = true,
  overlay,
  hedge = false,
  maxWidth,
}: {
  /** mazeRev 7: the board's widest, where the arena gives the figure's slot its height (no bands beside it). */
  maxWidth?: number | undefined;
  /** mazeRev 7 (the redesign): the hedge maze on gravel and the glowing trail. */
  hedge?: boolean;
  /** Expert (stage 3 of the Attention overhaul): false until the trail's head is near the exit (display only). */
  exitShown?: boolean;
  /** D3 (levelRev 2's Hard and Expert): the keys layer, drawn in the board's SVG under the ball (attentionLevelArt.tsx). */
  overlay?: ReactNode;
  /** mazeRev 1: the detour stars' cells, and those the ball has taken (drawn as a faint outline). */
  stars?: readonly number[] | undefined;
  taken?: readonly number[] | undefined;
  /**
   * Polish batch S (display only): each cell's height over its width. A live round's frame passes more
   * than 1 where the arena has spare height, so the maze grows taller; touches map through the board's
   * own box (gridCellAt), so the same cells answer the same touches. Circles stay round.
   */
  k?: number;
  cells: number[];
  cols?: number;
  start: number;
  exit: number;
  path: number[];
  /** A second, grey route drawn underneath — the solution, on the reveal. */
  ghost?: number[] | undefined;
  reveal?: boolean;
  onCell?: ((cell: number) => void) | undefined;
  onRelease?: (() => void) | undefined;
}) {
  const rows = Math.ceil(cells.length / cols) || cols;
  const box = useRef<HTMLDivElement | null>(null);
  const gid = useId().replace(/:/g, "");

  // Measured from the live board on every event, so the finger tracks the corridor.
  const cellAt = (clientX: number, clientY: number): number | null =>
    gridCellAt(box.current, clientX, clientY, cols, rows);

  const cx = (cell: number) => (cell % cols) + 0.5;
  const cy = (cell: number) => (Math.floor(cell / cols) + 0.5) * k;
  const centre = (cell: number) => `${cx(cell)},${cy(cell)}`;

  return (
    <div
      ref={box}
      className="maze-board relative mx-auto aspect-square h-full max-h-full w-full max-w-full touch-none select-none rounded-lg bg-card p-1"
      data-maze-board=""
      style={{ ...(k === 1 && rows === cols ? { touchAction: "none" } : { touchAction: "none", aspectRatio: `${cols} / ${rows * k}` }), ...(maxWidth !== undefined ? { maxWidth } : {}) }}
      onPointerDown={(event) => {
        if (!onCell) return;
        event.preventDefault();
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // Capture is a nicety; the drag still works without it.
        }
        const cell = cellAt(event.clientX, event.clientY);
        if (cell !== null) onCell(cell);
      }}
      onPointerMove={(event) => {
        if (!onCell || event.buttons === 0) return;
        const cell = cellAt(event.clientX, event.clientY);
        if (cell !== null) onCell(cell);
      }}
      onPointerUp={() => onRelease?.()}
      onPointerCancel={() => onRelease?.()}
    >
      <svg viewBox={`0 0 ${cols} ${rows * k}`} className="h-full w-full" aria-hidden="true">
        {/* Polish batch S (display only): the glossy ball, the exit's glow and the star's light. */}
        <defs>
          <radialGradient id={`maze-ball-${gid}`} cx="0.36" cy="0.32" r="0.75">
            <stop offset="0" stopColor="#FFF6D8" />
            <stop offset="0.35" stopColor="var(--primary)" />
            <stop offset="1" stopColor="#9A6508" />
          </radialGradient>
          <radialGradient id={`maze-halo-${gid}`}>
            <stop offset="0" stopColor="var(--primary)" stopOpacity="0.55" />
            <stop offset="1" stopColor="var(--primary)" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`maze-star-${gid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFF1C2" />
            <stop offset="0.55" stopColor="var(--primary)" />
            <stop offset="1" stopColor="#C98A12" />
          </linearGradient>
        </defs>
        <MazeWalls cells={cells} cols={cols} rows={rows} k={k} hedge={hedge} />
        {/* Start pad and exit tile: clear ends, drawn on the floor under the route. */}
        <rect x={(start % cols) + 0.08} y={Math.floor(start / cols) * k + 0.08} width={0.84} height={k - 0.16} rx={0.16} fill="var(--maze-start-floor)" stroke="var(--maze-start)" strokeWidth={0.05} />
        {exitShown && <rect className="maze-exit-glow" x={(exit % cols) + 0.08} y={Math.floor(exit / cols) * k + 0.08} width={0.84} height={k - 0.16} rx={0.16} fill="var(--maze-exit-floor)" stroke={GOLD} strokeWidth={0.05} />}
        {ghost && ghost.length > 1 && !hedge && (
          <polyline
            points={ghost.map(centre).join(" ")}
            fill="none"
            stroke="var(--maze-start)"
            strokeWidth={0.2}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="0.35 0.25"
            opacity={0.75}
          />
        )}
        {path.length > 1 && (
          // The trail as a polished gold thread: a darker gold edge, the gold, and a bright core along its crown.
          <g
            data-maze-trail=""
            opacity={!reveal && hedge && ghost && ghost.length > 1 ? 0.45 : undefined}
          >
            {hedge ? <polyline points={path.map(centre).join(" ")} fill="none" stroke="#FFDC42" strokeWidth={0.72} strokeLinecap="round" strokeLinejoin="round" opacity={0.82} className="maze-trail-glow" /> : null}
            <polyline points={path.map(centre).join(" ")} fill="none" stroke={hedge ? "#ED9414" : "var(--maze-trail-edge, #7A5410)"} strokeWidth={0.34} strokeLinecap="round" strokeLinejoin="round" />
            <polyline points={path.map(centre).join(" ")} fill="none" stroke={GOLD} strokeWidth={0.26} strokeLinecap="round" strokeLinejoin="round" />
            <polyline points={path.map(centre).join(" ")} fill="none" stroke={hedge ? "#FFFFDF" : "var(--maze-trail-core, #FFF0C2)"} strokeWidth={hedge ? 0.145 : 0.07} strokeLinecap="round" strokeLinejoin="round" transform="translate(-0.025 -0.035)" opacity={0.85} />
          </g>
        )}
        {hedge && ghost && ghost.length > 1 && (
          // mazeRev 7's loss (the gallery's round 3): the best route drawn over the trail as a glowing cyan line.
          <g
            data-maze-route={reveal ? "solution" : "loss"}
            strokeDasharray={reveal ? "0.32 0.48" : undefined}
          >
            <polyline points={ghost.map(centre).join(" ")} fill="none" stroke="var(--jz-cyan)" strokeWidth={0.62} strokeLinecap="round" strokeLinejoin="round" opacity={0.3} />
            <polyline points={ghost.map(centre).join(" ")} fill="none" stroke="var(--jz-cyan)" strokeWidth={0.22} strokeLinecap="round" strokeLinejoin="round" />
            <polyline points={ghost.map(centre).join(" ")} fill="none" stroke="var(--maze-route-core, #E8FDFF)" strokeWidth={0.07} strokeLinecap="round" strokeLinejoin="round" opacity={0.8} />
          </g>
        )}
        <circle
          cx={cx(start)}
          cy={cy(start)}
          r={0.18}
          fill="var(--maze-start)"
        />
        {/* mazeRev 1 detour stars: the exit star's gold look, smaller, with a slow shimmer; a taken star pops and
            leaves a faint gold outline (display only; the server counts the stars from the trail). */}
        {stars?.map((cell) => {
          const got = taken?.includes(cell) ?? false;
          return (
            <g key={`star-${cell}`} data-maze-star={got ? "taken" : "waiting"}>
              {got ? (
                <>
                  <polygon className="maze-star-pop" points={starPoints(cx(cell), cy(cell), 0.3, 0.13)} fill={`url(#maze-star-${gid})`} />
                  <polygon points={starPoints(cx(cell), cy(cell), 0.3, 0.13)} fill="none" stroke="var(--primary)" strokeWidth={0.04} strokeLinejoin="round" opacity={0.5} />
                </>
              ) : (
                <>
                  <circle className="maze-star-glow" cx={cx(cell)} cy={cy(cell)} r={0.5} fill={`url(#maze-halo-${gid})`} />
                  <polygon
                    points={starPoints(cx(cell), cy(cell), 0.34, 0.15)}
                    fill={`url(#maze-star-${gid})`}
                    stroke="#7A4E06"
                    strokeWidth={0.025}
                    strokeLinejoin="round"
                    style={{ filter: "drop-shadow(0 0 0.1px var(--primary))" }}
                  />
                </>
              )}
            </g>
          );
        })}
        {/* Goal: a gold star flag marking the exit cell, lit by a soft halo inside its cell. */}
        {exitShown && <g data-maze-exit="">
        <circle
          className="maze-exit-glow"
          cx={cx(exit)}
          cy={cy(exit)}
          r={0.5}
          fill={`url(#maze-halo-${gid})`}
        />
        <polygon
          points={starPoints(cx(exit), cy(exit), 0.32, 0.14)}
          fill={`url(#maze-star-${gid})`}
          stroke="#7A4E06"
          strokeWidth={0.025}
          strokeLinejoin="round"
          style={{ filter: "drop-shadow(0 0 0.12px var(--primary))" }}
        />
        </g>}
        {overlay}
        {/* Player: current route head, a larger glowing gold dot. */}
        {(() => {
          const head = path.length ? path[path.length - 1]! : start;
          return (
            <g data-maze-ball="">
              <circle cx={cx(head)} cy={cy(head)} r={0.42} fill={`url(#maze-halo-${gid})`} />
              <ellipse cx={cx(head) + 0.03} cy={cy(head) + 0.2} rx={0.2} ry={0.07} fill="rgba(0,0,0,0.45)" />
              <circle
                cx={cx(head)}
                cy={cy(head)}
                r={0.24}
                fill={`url(#maze-ball-${gid})`}
                stroke="rgba(90,55,0,0.6)"
                strokeWidth={0.02}
                style={{ filter: "drop-shadow(0 0 0.14px var(--primary)) drop-shadow(0 0 0.28px var(--primary))" }}
              />
              <ellipse cx={cx(head) - 0.07} cy={cy(head) - 0.09} rx={0.08} ry={0.05} fill="rgba(255,255,255,0.85)" />
            </g>
          );
        })()}
      </svg>
    </div>
  );
}

/** Fixed intro example — never randomised. */
function IntroExample() {
  const cells = [
    MAZE_E | MAZE_S,
    MAZE_W | MAZE_E,
    MAZE_W | MAZE_S,
    MAZE_N | MAZE_E,
    MAZE_W | MAZE_S,
    MAZE_N | MAZE_S,
    MAZE_E,
    MAZE_W | MAZE_N,
    MAZE_N,
  ];
  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-sm text-muted-foreground">
        Draw your way from the start to the exit as fast as you can.
      </p>
      <div style={{ width: 120 }}>
        <MazeBoard cells={cells} cols={3} start={0} exit={8} path={[0, 3, 4]} />
      </div>
      <p className="text-xs text-muted-foreground">
        Every step counts, back steps too. Finish close to par for a bonus.
      </p>
    </div>
  );
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer, stateKey = "maze", phaseStartedAt }: PuzzleStageProps) {
  const isMaze = puzzle.type === "maze";
  const cells = isMaze ? puzzle.cells : [];
  const start = isMaze ? puzzle.start : 0;
  const exit = isMaze ? puzzle.exit : MAZE_CELLS - 1;
  // mazeRev 1 (depth/labyrinth.ts): a 19 × 23 board, detour stars and the whole trail as the answer; the drawn route
  // is the trail with its backtracks folded away. Older mazes keep the 19 × 19 board and the path answer.
  const depth = usesMazeDepth(puzzle);
  const cols = isMaze ? mazeColsOf(puzzle) : MAZE_COLS;
  const rows = Math.ceil(cells.length / cols) || cols;
  // mazeRev 4 (the puzzle batch of 3 Nov 2026, parMoves.ts): no stars, so no star counter.
  const stars = depth && !usesParMoves(puzzle) ? (puzzle.stars ?? []) : undefined;
  const [classicPath, setPath] = useStageState<number[]>(stateKey, "mazePath", () => [start]);
  const [trail, setTrail] = useStageState<number[]>(stateKey, "mazeTrail", () => [start]);
  // D3 (levelRev 2's Hard and Expert, mazeKeys.ts): with keys the trail walks on through the exit until every key is taken.
  const keys = useMemo(() => (isMaze ? mazeKeysOf(puzzle) : []), [isMaze, puzzle]);
  const walkOf = (t: number[]) => (keys.length ? mazeKeysWalk(cells, start, exit, t, cols, keys) : mazeTrailWalk(cells, start, exit, t, cols));
  const path = useMemo(() => (depth ? mazeTrailRoute(walkOf(trail)) : classicPath), [depth, classicPath, trail, cells, start, exit, cols, keys]); // eslint-disable-line react-hooks/exhaustive-deps
  const keysTaken = useMemo(() => (keys.length ? mazeKeysTaken(walkOf(trail), keys).map((i) => keys[i]!) : []), [keys, trail]); // eslint-disable-line react-hooks/exhaustive-deps
  const takenIdx = useMemo(() => (stars ? mazeStarsTaken(trail, stars) : []), [stars, trail]);
  const taken = useMemo(() => takenIdx.map((i) => stars![i]!), [takenIdx, stars]);
  const submitted = useRef(false);
  const arenaRef = useRef<HTMLDivElement>(null);
  // mazeRev 7 (the redesign, mazeGates.ts): rhythm gates on the route. A step into a shut gate is stopped; every step
  // into a gate is sent with its round-clock time, the same rule the server reads.
  const gates = useMemo(() => (isMaze ? mazeGatesOf(puzzle) : []), [isMaze, puzzle]);
  const gated = gates.length > 0;
  const [gateTimes, setGateTimes] = useStageState<number[]>(stateKey, "mazeGateTimes", () => []);
  const trailRef = useRef(trail);
  trailRef.current = trail;
  const timesRef = useRef(gateTimes);
  timesRef.current = gateTimes;
  const roundClock = () => Math.max(0, Math.round(serverNow() - phaseStartedAt));
  const [clockMs, setClockMs] = useState(() => (gated ? roundClock() : 0));
  useEffect(() => {
    if (!gated || locked) return;
    // Wake at each boundary even when it falls between countdown ticks.
    let id: number;
    const tick = () => {
      const now = roundClock();
      setClockMs(now);
      id = window.setTimeout(
        tick,
        Math.min(100, ...gates.map((gate) => gateMsToChange(gate, now))),
      );
    };
    tick();
    return () => window.clearTimeout(id);
  }, [gated, gates, locked, phaseStartedAt]); // eslint-disable-line react-hooks/exhaustive-deps
  // Polish batch S: on a live round the arena takes the spare height (batch-s.css) and the maze grows
  // into it with taller cells, measured before the first paint so nothing moves (display only).
  const framed = useContext(GoalLineContext) !== null;
  const [k, setK] = useState(1);
  // Measure the available space independently of the previous board size so
  // switching between tall and short screens never keeps the old height cap.
  const [cap, setCap] = useState<number | null>(null);
  useBeforePaint(() => {
    const arena = arenaRef.current;
    if (!framed || !arena) return;
    const region = arena.closest<HTMLElement>("[data-game-stage]");
    const pad = region?.querySelector<HTMLElement>("[data-maze-pad]");
    const drawing = gated ? arena.querySelector<SVGSVGElement>("[data-maze-board] > svg") : null;
    const read = () => {
      const w = arena.clientWidth;
      if (w < 1 || arena.clientHeight < 1) return;
      if (gated && region && pad && drawing) {
        // Leave space for the pad, dock inset and board shadow. Match the
        // actual inner SVG to the touch grid, including after a resize.
        const room = region.clientHeight - pad.offsetHeight - 28;
        if (room > 0) setCap(Math.min(room, w * 1.75));
        if (drawing.clientWidth && drawing.clientHeight) {
          setK(drawing.clientHeight / drawing.clientWidth);
        }
      } else {
        setCap(null);
        setK(Math.round(Math.min(1.32, Math.max(1, arena.clientHeight / w)) * 1000) / 1000);
      }
    };
    read();
    const observer = new ResizeObserver(read);
    observer.observe(arena);
    if (region) observer.observe(region);
    if (pad) observer.observe(pad);
    if (drawing) observer.observe(drawing);
    return () => observer.disconnect();
  }, [framed, gated]);
  const trace = useRef<(route: number[]) => void>(() => undefined);
  trace.current = (route) => {
    const board = arenaRef.current?.querySelector("[data-maze-board]");
    if (board) playMazeTrace(board, route, cols, rows);
  };
  useEffect(() => registerFxPreview("maze", () => trace.current(path.length > 1 ? path : (puzzle.type === "maze" ? puzzle.solution ?? [] : []))), [path, puzzle]);

  const solved = path[path.length - 1] === exit && keysTaken.length === keys.length;
  const wasted = useMemo(() => {
    if (depth) return mazeTrailBacktracks(trail);
    const seen = new Set<number>();
    let repeats = 0;
    for (const cell of path) {
      if (seen.has(cell)) repeats += 1;
      seen.add(cell);
    }
    return repeats;
  }, [path, depth, trail]);

  // Puzzle polish (3 Nov 2026): on a stamp that stores its par (shownPar), "Moves n" counts every step of the trail
  // walked, steps back included: the server's `walked` (standard/attention.server.ts mazeRun), from the same walk.
  const par = shownPar(puzzle);
  const walked = useMemo(
    () => (par !== null && depth ? Math.max(0, walkOf(trail).length - 1) : 0),
    [par, depth, cells, start, exit, trail, cols, keys], // eslint-disable-line react-hooks/exhaustive-deps
  );

  // The Attention overhaul (stage 2): each step a soft tick, a little higher for every junction passed; a step back a
  // lighter tick as the trail retracts; the tip of a dead end a short falling note (a cue to turn back).
  const stepsSeen = useRef(path.length);
  useEffect(() => {
    const before = stepsSeen.current;
    stepsSeen.current = path.length;
    if (path.length === before || before === 0) return;
    if (path.length < before) {
      attnSound("maze.back", { volume: 0.4 });
      return;
    }
    const open = (cell: number) => [MAZE_N, MAZE_E, MAZE_S, MAZE_W].filter((side) => ((cells[cell] ?? 0) & side) !== 0).length;
    const junctions = path.filter((cell) => open(cell) >= 3).length;
    attnSound("maze.step", { volume: 0.4, rate: 1 + Math.min(junctions, 12) * 0.025 });
    const head = path[path.length - 1]!;
    if (head !== exit && head !== start && open(head) === 1) attnSound("maze.deadEnd", { volume: 0.55 });
  }, [path.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const answerNow = depth ? (gated ? joinGateTimes(encodeMazeTrail(trail, cols), gateTimes) : encodeMazeTrail(trail, cols)) : encodeMazePath(path);
  const gateCells = useMemo(() => new Set(gates.map((g) => g.cell)), [gates]);
  const passed = useMemo(() => new Set(path.filter((c) => gateCells.has(c))), [path, gateCells]);
  useEffect(() => {
    onDraftAnswer?.(answerNow);
  }, [answerNow, onDraftAnswer]);

  // A star taken: its pop (CSS) and the chime pitched up (mute and the Effects slider apply). A reload that restores
  // stars already taken plays nothing.
  const starsSeen = useRef(taken.length);
  useEffect(() => {
    if (taken.length > starsSeen.current) playSound("correct", 0.7, 1.45);
    starsSeen.current = taken.length;
  }, [taken.length]);

  useEffect(() => {
    if (locked || submitted.current || !solved) return;
    submitted.current = true;
    playCorrect();
    // Finish effect: a glowing line traces the route (display only, never awaited). mazeRev 7's board finish traces it.
    if (!gated) trace.current(path);
    onSubmit(answerNow);
  }, [solved, path, locked, onSubmit, answerNow]);

  /**
   * The Attention overhaul (stage 2): a wall stops the route with a dull bump and the trail's end flashes; the board
   * never shakes. Throttled so a held arrow against a wall stays quiet.
   */
  const lastBump = useRef(0);
  const bump = () => {
    const now = performance.now();
    if (now - lastBump.current < 300) return;
    lastBump.current = now;
    attnSound("maze.bump", { volume: 0.55 });
    gameFx("wrong", arenaRef.current?.querySelector("[data-maze-ball] circle:nth-of-type(2)"), { silent: true });
  };

  /**
   * mazeRev 8 (attentionPlay/labyrinth.ts): the finger, the joystick and the arrows only plan cells ahead of the ball;
   * the ball walks them at the round's one pace. Lifting the finger drops the rest of the plan. A shut gate holds a
   * dragged ball at its mouth and lets it in when it opens; an arrow press is simply refused.
   */
  const play = isMaze ? mazePlay(puzzle) : null;
  const planned = useRef<number[]>([]);
  const dragging = useRef(false);
  const nextStepAt = useRef(play?.stepMs ?? 0);
  const walkTimer = useRef<number | null>(null);
  const stopWalk = () => {
    if (walkTimer.current !== null) window.clearTimeout(walkTimer.current);
    walkTimer.current = null;
  };
  const headNow = () => {
    const route = mazeTrailRoute(trailRef.current);
    return route[route.length - 1] ?? start;
  };
  const walkOn = useRef<() => void>(() => undefined);
  walkOn.current = () => {
    walkTimer.current = null;
    const cell = planned.current[0];
    if (!play || cell === undefined || locked || submitted.current) return;
    const now = Math.max(roundClock(), timesRef.current[timesRef.current.length - 1] ?? 0);
    const wait = (ms: number) => {
      walkTimer.current = window.setTimeout(() => walkOn.current(), Math.max(4, ms));
    };
    if (now < nextStepAt.current) return wait(nextStepAt.current - now);
    const gate = gates.find((g) => g.cell === cell);
    if (gate && !gateOpenAt(gate, now)) {
      gateShut();
      if (dragging.current) return wait(gateMsToChange(gate, now) + 4);
      planned.current = [];
      return;
    }
    if (gate) {
      timesRef.current = [...timesRef.current, now];
      setGateTimes(timesRef.current);
      attnSound("maze.gatePass", { volume: 0.5 });
    }
    planned.current = planned.current.slice(1);
    trailRef.current = [...trailRef.current, cell];
    setTrail(trailRef.current);
    // A late timer never owes the ball more than one step's catching up, and never lets it run ahead of the pace.
    nextStepAt.current = Math.max(nextStepAt.current + play.stepMs, now + play.stepMs / 2);
    if (planned.current.length) wait(nextStepAt.current - roundClock());
  };
  /** Plans the ball on to `cell`: straight along a corridor, or back over cells planned and not walked yet. */
  const plan = (cell: number) => {
    const ahead = [...planned.current];
    const head = headNow();
    const tip = ahead[ahead.length - 1] ?? head;
    if (cell === tip || trailRef.current.length + ahead.length > LAB_TRAIL_MAX) return;
    // An arrow held keeps one step in hand, so letting go stops the ball at once.
    if (!dragging.current && ahead.length > 1) return;
    for (const target of mazeStraightFill(tip, cell, cols) ?? [cell]) {
      const last = ahead[ahead.length - 1] ?? head;
      if (ahead.length && target === (ahead[ahead.length - 2] ?? head)) {
        ahead.pop();
        continue;
      }
      if (!mazeOpen(cells, last, target, cols)) {
        bump();
        break;
      }
      ahead.push(target);
    }
    planned.current = ahead;
    if (walkTimer.current === null && ahead.length) walkOn.current();
  };
  useEffect(() => stopWalk, []);
  useEffect(() => {
    if (!locked && !solved) return;
    planned.current = [];
    stopWalk();
  }, [locked, solved]);

  /**
   * One cell touched by the finger: the route grows only into a cell next to its
   * end with no wall between, and retraces when the finger goes back. Anything
   * else is ignored — the route is never reset by a stray touch.
   */
  const touch = (cell: number) => {
    if (locked || submitted.current || solved) return;
    if (play) return plan(cell);
    // A fast drag that jumped squares along a straight line fills them in, one step each (attention review fixes,
    // 15 Nov 2026), stopping at the first wall; anything else is the single (refused) step it always was.
    const lastOf = (route: number[]) => route[route.length - 1] ?? start;
    if (depth && gated) {
      // mazeRev 7: as below, and a gate stops the trail while it is shut; each step into one keeps its time.
      const at = Math.max(roundClock(), timesRef.current[timesRef.current.length - 1] ?? 0);
      const byCell = new Map(gates.map((g) => [g.cell, g]));
      const current = trailRef.current;
      const steps = mazeStraightFill(lastOf(mazeTrailRoute(current)), cell, cols) ?? [cell];
      let next = current;
      const times = [...timesRef.current];
      for (const target of steps) {
        const last = lastOf(mazeTrailRoute(next));
        if (target === last || next.length > LAB_TRAIL_MAX) break;
        if (!mazeOpen(cells, last, target, cols)) {
          bump();
          break;
        }
        const gate = byCell.get(target);
        if (gate) {
          if (!gateOpenAt(gate, at)) {
            gateShut();
            break;
          }
          times.push(at);
          attnSound("maze.gatePass", { volume: 0.5 });
        }
        next = [...next, target];
      }
      if (next === current) return;
      trailRef.current = next;
      timesRef.current = times;
      setTrail(next);
      setGateTimes(times);
      return;
    }
    if (depth) {
      // Every step is kept, backtracks included (the server counts the stars from the trail).
      setTrail((current) => {
        const steps = mazeStraightFill(lastOf(mazeTrailRoute(current)), cell, cols) ?? [cell];
        let next = current;
        for (const target of steps) {
          const last = lastOf(mazeTrailRoute(next));
          if (target === last || next.length > LAB_TRAIL_MAX) break;
          if (!mazeOpen(cells, last, target, cols)) {
            bump();
            break;
          }
          next = [...next, target];
        }
        return next;
      });
      return;
    }
    setPath((current) => {
      const steps = mazeStraightFill(lastOf(current), cell, cols) ?? [cell];
      let next = current;
      for (const target of steps) {
        const last = lastOf(next);
        if (target === last) break;
        // Retracing one step backwards undoes a wrong turn.
        if (next.length > 1 && target === next[next.length - 2]) { next = next.slice(0, -1); continue; }
        if (!mazeOpen(cells, last, target)) { bump(); break; }
        next = [...next, target];
      }
      return next;
    });
  };

  /** mazeRev 7: a step into a shut gate rattles its grille: a muted sound and the ball's small shake (none under reduced motion). */
  const gateShut = () => {
    const now = performance.now();
    if (now - lastBump.current < 300) return;
    lastBump.current = now;
    attnSound("maze.gateShut", { volume: 0.6 });
    gameFx("wrong", arenaRef.current?.querySelector("[data-maze-ball] circle:nth-of-type(2)"), { silent: true });
  };

  // Par is a target. Count every accepted move, including moves beyond par.
  const [finish, setFinish] = useState<"win" | "loss" | null>(null);
  const showPar = gated && par !== null;
  useGoalText(showPar ? `Moves ${walked}` : null);
  useGoalProgress(showPar ? { done: walked, total: par, text: `Par ${par}` } : null);
  const [lossRoute, setLossRoute] = useState<number[] | null>(null);
  useBoardFinish(
    gated
      ? {
          win: (fin) => {
            lightBoardFinish(fin);
            const { reduced } = fin;
            setFinish("win");
            trace.current(path);
            // The kit's win (its scale and gold burst) on the ball, not the board: a board scaled past its box would
            // close the frame's figure slot mid-finish, and the gold moves / par figure stays up as in the gallery.
            if (!reduced) gameFx("win", arenaRef.current?.querySelector("[data-maze-ball] circle:nth-of-type(2)"), { silent: true });
            return reduced ? 240 : 1100;
          },
          loss: (fin) => {
            lightBoardFinish(fin);
            const { reduced } = fin;
            setFinish("loss");
            setLossRoute(play && puzzle.type === "maze" ? (mazeFastest(puzzle, play.stepMs)?.route ?? []) : keys.length ? mazeKeyTour(cells, cols, start, keys, exit) : mazeRoute(cells, start, exit, cols));
            return reduced ? 240 : 800;
          },
        }
      : {},
  );

  /** The arrows drive the very same route as the finger does. */
  const step = (dir: "U" | "D" | "L" | "R") => {
    const last = play ? (planned.current[planned.current.length - 1] ?? headNow()) : (path[path.length - 1] ?? start);
    const col = last % cols;
    const row = Math.floor(last / cols);
    if (dir === "U" && row === 0) return bump();
    if (dir === "D" && row >= Math.floor((cells.length - 1) / cols)) return bump();
    if (dir === "L" && col === 0) return bump();
    if (dir === "R" && col === cols - 1) return bump();
    const next =
      dir === "U"
        ? last - cols
        : dir === "D"
          ? last + cols
          : dir === "L"
            ? last - 1
            : last + 1;
    touch(next);
  };

  // Stage 12 F2: after the route traces gold, ON PAR is stamped on the board when the solve is within par.
  // Joe's rule (5 Dec 2026): the route's own gold trace plays first, in full.
  const onPar = useFamilyFinish(solved && par !== null && walked <= par, "maze", SOLVE_FINISH_MS, false, BEAT_CLEAR_MS);

  if (!isMaze) return null;

  return (
    <div data-stage-column="1" data-polish="maze" data-maze-gated={gated ? "" : undefined} data-maze-finish={finish ?? undefined} className="flex min-h-0 flex-1 flex-col gap-1">
      {showPar && framed ? null : <HudPills
        testId="maze"
        items={
          par !== null
            ? [
                { id: "moves", label: "Steps", value: walked, ...(walked > par ? { tone: "warn" as const } : {}) },
                { id: "par", label: "Par", value: par, tone: "gold" },
              ]
            : [
                { id: "squares", label: "Squares", value: path.length, tone: "gold" },
                { id: "wasted", label: "Wasted", value: wasted },
                stars ? { id: "stars", label: "Stars", value: <span data-maze-stars="">{taken.length}/{LAB_STARS}</span>, tone: "gold" } : null,
              ]
        }
      />}

      <div ref={arenaRef} data-game-arena="board" className="relative flex min-h-0 flex-1 items-center justify-center" style={cap !== null ? { maxHeight: cap } : undefined}>
        {/* mazeRev 1: the same board box as before (taller-than-square by k), split into 23 rows. */}
        <MazeBoard cells={cells} cols={cols} start={start} exit={exit} path={path} onCell={play ? (cell) => { dragging.current = true; touch(cell); } : touch} onRelease={play ? () => { dragging.current = false; planned.current = []; stopWalk(); } : undefined} k={(k * cols) / rows} stars={stars} taken={taken} exitShown={!isMaze || solved || mazeExitShown(puzzle, path[path.length - 1] ?? start, cols)} hedge={gated} maxWidth={cap ?? undefined} ghost={lossRoute ?? undefined} overlay={keys.length || gated ? (
          <>
            {gated ? <MazeGatesLayer gates={gates} cells={cells} cols={cols} k={(k * cols) / rows} clockMs={clockMs} passed={passed} showNext={play !== null} /> : null}
            {keys.length ? <MazeKeysLayer keys={keys} taken={keysTaken} exit={exit} cols={cols} k={(k * cols) / rows} count={play !== null} /> : null}
          </>
        ) : undefined} />
        {onPar ? <FinishStamp text={perfectMomentName("maze") ?? "On par"} sub={`${walked} steps`} /> : null}
      </div>

       <div data-game-controls="pad" data-maze-pad="" className="flex shrink-0 flex-col items-center justify-center">
        {gated ? (
          finish === "loss" ? (
            <p className="maze-gate-chip maze-timeout" role="status">Time ran out</p>
          ) : (
            <p className="maze-gate-chip" data-maze-gate-chip="">
              <span className="sr-only" role="status">{walked} moves, par {par}</span>
              <span aria-hidden="true" className="maze-gate-chip-dot" />
              Gates open {(GATE_OPEN_MS / 1000).toFixed(1)} s, shut {((GATE_BEAT_MS - GATE_OPEN_MS) / 1000).toFixed(1)} s
              {keys.length ? <span className="maze-gate-chip-keys"> · keys {keysTaken.length}/{keys.length}</span> : null}
            </p>
          )
        ) : null}
        {gated ? (
          // The gallery's row (round 2): Undo beside the arrows. Undo is the step back along the trail, exactly the
          // move the finger or the opposite arrow makes (input only).
          <div className="maze-pad-row">
            <button
              type="button"
              className="maze-undo"
              data-maze-undo=""
              aria-label="Undo"
              disabled={locked || solved || path.length < 2}
              onClick={() => {
                const back = path[path.length - 2];
                if (back !== undefined) touch(back);
              }}
            >
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 14 4 9l5-5" />
                <path d="M4 9h11a5 5 0 0 1 0 10h-4" />
              </svg>
            </button>
            <ArrowPad onPress={step} disabled={locked || solved} repeatMs={play?.stepMs ?? 240} stickRepeatMs={play?.stepMs ?? 180} menuSwitch arrowGlyphs />
          </div>
        ) : (
          <ArrowPad onPress={step} disabled={locked || solved} repeatMs={240} expanded menuSwitch />
        )}
      </div>
    </div>
  );
}

/**
 * Stage 12's shared finish: how far along the route ("45% of the way", the reveal's How far), or the exit reached; on
 * the public half (no stored route) measured on the maze's own shortest route.
 */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "maze") return null;
  const cols = mazeColsOf(puzzle);
  const keys = mazeKeysOf(puzzle);
  const trail = decodeMazeTrail(answer, puzzle.start, cols, puzzle.cells.length);
  const walk = usesMazeDepth(puzzle) ? (keys.length ? mazeKeysWalk(puzzle.cells, puzzle.start, puzzle.exit, trail, cols, keys) : mazeTrailWalk(puzzle.cells, puzzle.start, puzzle.exit, trail, cols)) : null;
  const mine = walk ? mazeTrailRoute(walk) : decodeMazePath(answer);
  const route = puzzle.solution ?? mazeRoute(puzzle.cells, puzzle.start, puzzle.exit, cols);
  const verdict = verifyMazePath(puzzle.cells, puzzle.start, puzzle.exit, route, mine, cols);
  const allKeys = !keys.length || mazeKeysTaken(walk ?? mine, keys).length === keys.length;
  if (verdict.solved && allKeys) return { text: "Reached the exit" };
  return { text: `${verdict.walked <= 1 ? 0 : Math.min(99, Math.round(verdict.progress * 100))}% of the way` };
}

function Reveal({ timeLimitMs, puzzle, myAnswer, myCorrect, myMsRemaining, myExtra }: PuzzleRevealProps) {
  if (puzzle.type !== "maze") return null;
  const depth = usesMazeDepth(puzzle);
  const cols = mazeColsOf(puzzle);
  const rows = Math.ceil(puzzle.cells.length / cols) || cols;
  // D3: a keyed maze's walk goes on through the exit until every key is taken (mazeKeys.ts).
  const revealKeys = mazeKeysOf(puzzle);
  // The stored trail already passed the server's receipt check. Historical trails
  // lack times and must not be truncated again against the reveal clock.
  const revealAnswer = usesMazeGates(puzzle)
    ? splitGateTimes(myAnswer ?? "").trail
    : (myAnswer ?? "");
  const revealTrail = decodeMazeTrail(revealAnswer, puzzle.start, cols, puzzle.cells.length);
  const walk = depth ? (revealKeys.length ? mazeKeysWalk(puzzle.cells, puzzle.start, puzzle.exit, revealTrail, cols, revealKeys) : mazeTrailWalk(puzzle.cells, puzzle.start, puzzle.exit, revealTrail, cols)) : null;
  const mine = walk ? mazeTrailRoute(walk) : decodeMazePath(myAnswer ?? "");
  const verdict = verifyMazePath(
    puzzle.cells,
    puzzle.start,
    puzzle.exit,
    puzzle.solution ?? [],
    mine,
    cols,
  );
  const parMoves = usesParMoves(puzzle);
  const stars = depth && !parMoves ? (puzzle.stars ?? []) : undefined;
  const taken = walk && stars ? mazeStarsTaken(walk, stars).map((i) => stars[i]!) : undefined;
  // The stored star points (a finish only), never recomputed here.
  const starBonus = Number(myExtra?.["starBonus"] ?? 0);
  const elapsed =
    myMsRemaining === undefined ? null : Math.round((timeLimitMs - myMsRemaining) / 100) / 10;

  const walked = walk ? Math.max(0, walk.length - 1) : Math.max(0, mine.length - 1);
  // mazeRev 8: the par route itself, the fastest way out.
  const fastest = mazePlay(puzzle) ? mazeFastest(puzzle, mazePlay(puzzle)!.stepMs) : null;
  const best = fastest ? fastest.route : revealKeys.length
    ? mazeKeyTour(puzzle.cells, cols, puzzle.start, revealKeys, puzzle.exit)
    : (puzzle.solution ?? []);
  const shortest = shownPar(puzzle) ?? Math.max(0, best.length - 1);
  const accepted = usesMazeGates(puzzle) && walk ? walk : mine;
  const collected = mazeKeysTaken(walk ?? mine, revealKeys).map((i) => revealKeys[i]!);
  // The Attention overhaul's reveal (15 Nov 2026): the maze large, your trail in gold over the shortest route (dashed),
  // and the numbers that explain the score as tiles: how far you got, the steps you walked (backtracks count) and par.
  return (
    <div className="attn-rv" data-attn-reveal="maze">
      <div className="maze-reveal-board">
        <MazeBoard
          cells={puzzle.cells}
          start={puzzle.start}
          exit={puzzle.exit}
          path={accepted.length > 1 ? accepted : []}
          reveal
          ghost={best}
          cols={cols}
          k={cols / rows}
          stars={stars}
          taken={taken}
          hedge={usesMazeGates(puzzle)}
          overlay={
            <>
              {usesMazeGates(puzzle) ? (
                <MazeGatesLayer
                  gates={puzzle.gates}
                  cells={puzzle.cells}
                  cols={cols}
                  k={cols / rows}
                  clockMs={0}
                  passed={new Set(accepted)}
                />
              ) : null}
              {revealKeys.length ? (
                <MazeKeysLayer
                  keys={revealKeys}
                  taken={collected}
                  exit={puzzle.exit}
                  cols={cols}
                  k={cols / rows}
                />
              ) : null}
            </>
          }
        />
      </div>
      <RevealLegend
        items={[
          { mark: "trail", label: "Your trail" },
          { mark: "route", label: fastest ? "Fastest route" : revealKeys.length ? "Route via all keys" : "Shortest route" },
        ]}
      />
      <RevealStats
        game="maze"
        items={[
          revealKeys.length
            ? { id: "keys", label: "Keys", value: `${collected.length} / ${revealKeys.length}` }
            : {
                id: "far",
                label: myCorrect ? "Reached" : "How far",
                value: myCorrect ? "Exit" : `${fastest ? Number(myExtra?.["progress"] ?? 0) : Math.round(verdict.progress * 100)} %`,
                tone: myCorrect ? "good" : undefined,
              },
          // mazeRev 4: the steps taken against par (the stored figures on a finish).
          {
            id: "steps",
            label: "Steps walked",
            value:
              parMoves && typeof myExtra?.["steps"] === "number"
                ? (myExtra["steps"] as number)
                : walked,
          },
          {
            id: "par",
            label: parMoves ? "Par" : "Shortest",
            value:
              parMoves && typeof myExtra?.["parSteps"] === "number"
                ? (myExtra["parSteps"] as number)
                : shortest,
          },
          // The scoring standard (mazeRev 3): stars count finished or not.
          taken ? { id: "stars", label: "Stars", value: `${taken.length} of ${LAB_STARS}${(myCorrect || mazeStandard(puzzle)) && starBonus > 0 ? ` +${starBonus}` : ""}` } : null,
        ]}
      />
      {myCorrect && elapsed !== null ? <p className="text-center text-sm font-semibold text-muted-foreground">Finished in {elapsed.toFixed(1)} s</p> : null}
    </div>
  );
}

/** The maze and its one route are built server-side and stay there. */
export const mazeDashPuzzle: PuzzleDefinition = {
  key: "maze",
  name: gameDisplayName("maze"),
  category: "attention",
  timeLimitMs: MAZE_TIME_MS,
  revealMs: 5_000,
  generate: () =>
    ({
      type: "maze",
      cells: new Array<number>(MAZE_CELLS).fill(0),
      start: 0,
      exit: MAZE_CELLS - 1,
    }) satisfies MazePuzzleData,
  check: () => false,
  revealHeading: "The route",
  IntroExample,
  Stage,
  Reveal,
  achieved,
};
