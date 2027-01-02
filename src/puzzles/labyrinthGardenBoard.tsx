/**
 * Labyrinth's garden on its canvas (labyrinthGarden.ts), and the grid the finger is read on: the same cells as the hedges,
 * measured from the live box on every event. Frames are drawn only while something moves; a waiting gate's ring ticks ten
 * times a second.
 */
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";

import { looksEndMoving, looksEndSeconds } from "@/components/puzzles/attention/looksEnd";
import { gridCellAt } from "@/components/puzzles/GridDrag";
import { reducedMotion } from "@/lib/arcade/art.renderer";
import { canvasRatio } from "@/lib/battery";
import type { RoundEndMoment } from "@/lib/roundEnd/moment";
import { drawGarden, gardenFit, MAZE_FINISH_MS, paintGarden, type GardenMaze } from "./labyrinthGarden";

const ROLL_MS = 115;
const KNOCK_MS = 180;

export interface GardenBoardProps {
  maze: GardenMaze;
  w: number;
  h: number;
  path: readonly number[];
  taken?: readonly number[];
  exitShown?: boolean;
  /** The round's clock, ms; read as it is drawn. Without one the gates stand as they do at the start. */
  clock?: () => number;
  /** True while the round is played. */
  live?: boolean;
  end?: RoundEndMoment | null;
  /** How much wider than tall a cell may be (the reveal on a short phone); 1 in play. */
  widest?: number;
  /** performance.now() of the marble's last knock against a hedge or a shut gate. */
  knocked?: { current: number };
  ghost?: readonly number[] | undefined;
  /** The keys row under the garden (a round with keys). */
  keysRow?: boolean;
  onCell?: ((cell: number) => void) | undefined;
  onRelease?: (() => void) | undefined;
}

export function GardenBoard({ maze, w, h, path, taken = [], exitShown = true, clock, live = false, end = null, knocked, ghost, keysRow = false, widest = 1, onCell, onRelease }: GardenBoardProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const rows = Math.ceil(maze.cells.length / maze.cols) || maze.cols;
  const fit = useMemo(() => gardenFit(w, h, maze.cols, rows, keysRow, widest), [w, h, maze.cols, rows, keysRow, widest]);
  const ground = useRef<HTMLCanvasElement | null>(null);
  const head = path[path.length - 1] ?? 0;
  const roll = useRef<{ from: number | null; to: number; at: number }>({ from: null, to: head, at: 0 });
  const latest = { path, taken, exitShown, clock, end, ghost, live };
  const now = useRef(latest);
  now.current = latest;

  const draw = useRef<() => boolean>(() => false);
  draw.current = () => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx || !ground.current) return false;
    const t = performance.now();
    const p = now.current;
    const still = reducedMotion();
    const rolled = still ? 1 : Math.min(1, (t - roll.current.at) / ROLL_MS);
    const bump = !still && knocked ? (t - knocked.current) / KNOCK_MS : 1;
    const ratio = canvas.current!.width / w;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    drawGarden(ctx, ground.current, maze, fit, {
      path: p.path,
      from: roll.current.from,
      rolled,
      knock: bump >= 0 && bump < 1 ? Math.sin(bump * Math.PI * 4) * 1.6 * (1 - bump) : 0,
      clockMs: p.clock?.() ?? 0,
      taken: p.taken,
      exitShown: p.exitShown,
      ghost: p.ghost,
      end: p.end ? { win: p.end.outcome.result === "win", s: looksEndSeconds(p.end, MAZE_FINISH_MS, t) } : null,
    });
    return rolled < 1 || (bump >= 0 && bump < 1) || looksEndMoving(p.end, t);
  };

  const frame = useRef<number | null>(null);
  const wake = useRef<() => void>(() => undefined);
  wake.current = () => {
    if (frame.current !== null) return;
    const loop = () => {
      frame.current = null;
      if (draw.current()) frame.current = requestAnimationFrame(loop);
    };
    frame.current = requestAnimationFrame(loop);
  };

  useLayoutEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const ratio = canvasRatio();
    c.width = Math.round(w * ratio);
    c.height = Math.round(h * ratio);
    const g = document.createElement("canvas");
    g.width = c.width;
    g.height = c.height;
    const ctx = g.getContext("2d");
    if (ctx) paintGarden(ctx, maze, fit, ratio);
    ground.current = g;
    draw.current();
  }, [w, h, maze, fit]);

  // The marble rolls on from the cell it left.
  useLayoutEffect(() => {
    if (head === roll.current.to) return;
    roll.current = { from: roll.current.to, to: head, at: performance.now() };
  }, [head]);
  useEffect(() => {
    wake.current();
  }, [path, taken, exitShown, end, ghost, live, w, h]);
  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    // Cleared too: a remount would wait for ever on the frame it cancelled.
    frame.current = null;
  }, []);
  useEffect(() => {
    if (!live || (!maze.gates.length && !knocked)) return;
    const id = window.setInterval(() => wake.current(), 100);
    return () => window.clearInterval(id);
  }, [live, maze, knocked]);

  const finger = useRef<number | null>(null);
  const letGo = (event: { pointerId: number }) => {
    if (finger.current !== event.pointerId) return;
    finger.current = null;
    onRelease?.();
  };
  const cellAt = (event: { clientX: number; clientY: number }) => {
    const cell = gridCellAt(grid.current, event.clientX, event.clientY, maze.cols, rows);
    if (cell !== null) onCell?.(cell);
  };
  return (
    <div
      className="garden-board"
      data-maze-garden=""
      data-maze-head={head}
      style={{ width: w, height: h }}
      onPointerDown={(event) => {
        if (!onCell) return;
        event.preventDefault();
        // A second finger beside the one drawing neither leads the marble nor lets it go.
        if (finger.current !== null && !event.isPrimary) return;
        finger.current = event.pointerId;
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // Capture is a nicety; the drag still works without it.
        }
        cellAt(event);
      }}
      onPointerMove={(event) => {
        if (onCell && event.buttons !== 0 && finger.current === event.pointerId) cellAt(event);
      }}
      onPointerUp={letGo}
      onPointerCancel={letGo}
    >
      <canvas ref={canvas} aria-hidden="true" />
      <div ref={grid} data-maze-board="" data-cols={fit.cols} data-rows={fit.rows} style={{ left: fit.x, top: fit.y, width: fit.cw * fit.cols, height: fit.ch * fit.rows }} />
    </div>
  );
}
