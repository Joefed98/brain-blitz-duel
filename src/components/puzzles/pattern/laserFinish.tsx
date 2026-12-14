/**
 * Lightbender's in-world finishes (the Pattern redesign, 14 Dec 2026; Joe's signed-off gallery, round 3): drawn on the
 * board itself, over the pieces, by the puzzle frame's useBoardFinish. Display only: the beam is traced from the pieces
 * on the board (traceBeam, what the board shows), nothing reads or writes a placement, a shot, the log or the clock.
 *
 *  - WIN: the beam draws out from the emitter through the mirrors, and each gem lights (and bursts) as the beam reaches
 *    it, in turn, until all six are lit; then a few sparks off the last gem.
 *  - LOSS (the buzzer): the beam draws out to where it ends and sparks there against the wall under a red glow and a
 *    pulsing ring; the gems it never reached are ringed red.
 *
 * Each fits the frame's timing (BOARD_WIN_MS, BOARD_LOSS_MS). Every part ends visible (the sparks are a burst whose
 * rest state is gone, not drawn under reduced motion); reduced motion: the finished state in one short fade.
 */
import { useEffect, useId } from "react";

import { isSplitter, reflect, type BeamTrace } from "@/lib/duel/laser";
import type { BeamDir, MirrorPlacement } from "@/lib/duel/types";
import { BOARD_FINISH_REDUCED_MS, BOARD_LOSS_MS, BOARD_WIN_MS } from "@/lib/frame/puzzleFrame";

import { gameFx } from "@/lib/fx/kit";
import { soundCue } from "@/lib/fx/patternFx";

import { LaserBeamStrokes, LaserGemBursts, laserArtUrl } from "./laserArt";

export type LaserFinishKind = "win" | "loss";

export interface LaserFinish {
  kind: LaserFinishKind;
  reduced: boolean;
  /** A fresh id per play, so a second finish restarts its animations. */
  id: number;
}

/** How long the beam takes to draw out (ms): the win's, the loss's (shorter: it stops early). */
export const LASER_WIN_DRAW_MS = 560;
export const LASER_LOSS_DRAW_MS = 360;

/** Each finish's length, the frame's own (the reveal waits for it). */
export function laserFinishMs(kind: LaserFinishKind, reduced: boolean): number {
  if (reduced) return BOARD_FINISH_REDUCED_MS;
  return kind === "win" ? BOARD_WIN_MS : BOARD_LOSS_MS;
}

const DELTA: Record<string, [number, number]> = { R: [1, 0], L: [-1, 0], D: [0, 1], U: [0, -1] };

/**
 * The finish's plan from a trace (pure): each branch's start and length in beam steps, when each gem is reached, the
 * whole draw in steps, and where each branch ends (its last cell and the way it was heading, so the spark sits on the
 * wall's face, or on the bomb).
 */
export function laserFinishPlan(
  trace: BeamTrace,
  offsets: number[],
  gems: number[],
  cols: number,
  startDir: string,
  placed: MirrorPlacement[] = [],
): {
  steps: number;
  branches: { start: number; length: number }[];
  gemAt: { gem: number; step: number }[];
  missed: number[];
  ends: { cell: number; dx: number; dy: number; bomb: boolean }[];
} {
  const branches = trace.paths.map((path, i) => ({ start: Number.isFinite(offsets[i]) ? offsets[i]! : 0, length: Math.max(0, path.length - 1) }));
  const steps = Math.max(1, ...branches.map((b) => b.start + b.length));
  const reach = new Map<number, number>();
  trace.paths.forEach((path, i) =>
    path.forEach((cell, k) => {
      const at = (branches[i]?.start ?? 0) + k;
      if (!reach.has(cell) || at < reach.get(cell)!) reach.set(cell, at);
    }),
  );
  const gemAt = trace.gemsLit.map((gem) => ({ gem, step: reach.get(gem) ?? 0 })).sort((a, b) => a.step - b.step);
  const lit = new Set(trace.gemsLit);
  const missed = gems.filter((gem) => !lit.has(gem));
  const ends = trace.paths.map((path, i) => {
    const last = path.at(-1)!;
    const prev = path.at(-2);
    let dx = 0;
    let dy = 0;
    if (prev !== undefined) {
      dx = Math.sign((last % cols) - (prev % cols));
      dy = Math.sign(Math.floor(last / cols) - Math.floor(prev / cols));
    } else if (i === 0) [dx, dy] = DELTA[startDir] ?? [0, 0];
    // A beam whose last square holds a mirror was turned there before it met the wall: it ends heading the new way.
    const mirror = prev !== undefined ? placed.find((p) => p.cell === last && !isSplitter(p.kind)) : undefined;
    if (mirror) {
      const heading = (Object.keys(DELTA) as BeamDir[]).find((d) => DELTA[d]![0] === dx && DELTA[d]![1] === dy);
      if (heading) [dx, dy] = DELTA[reflect(heading, mirror.kind)]!;
    }
    const bomb = trace.hitBomb && i === trace.paths.length - 1;
    return { cell: last, dx, dy, bomb };
  });
  return { steps, branches, gemAt, missed, ends };
}

/**
 * Display only (the gallery's round 3): the beam's drawn points. It leaves the emitter at its lens (a little past the
 * square's centre, the way it fires) and, with `runOn`, each branch runs on half a square to the wall's face or the
 * board's edge where it stops (a bomb takes it at its centre); `stops` are the ends that met a wall or a bomb, where the
 * live board shows a small white stop mark.
 */
export function laserBeamPoints(
  paths: number[][],
  at: (cell: number) => { x: number; y: number },
  unit: number,
  cols: number,
  rows: number,
  source: number,
  startDir: string,
  placed: MirrorPlacement[],
  hitBomb: boolean,
  runOn: boolean,
  /** A wall's square: the stop mark shows only where the beam meets one (or a bomb). */
  isWall: (cell: number) => boolean = () => true,
): { lines: { x: number; y: number }[][]; stops: { x: number; y: number }[] } {
  const plan = laserFinishPlan({ paths, gemsLit: [], hitBomb } as unknown as BeamTrace, paths.map(() => 0), [], cols, startDir, placed);
  const stops: { x: number; y: number }[] = [];
  const lines = paths.map((path, i) => {
    const pts = path.map(at);
    const lens = DELTA[startDir];
    if (i === 0 && path[0] === source && lens && pts.length) pts[0] = { x: pts[0]!.x + lens[0] * unit * LASER_LENS, y: pts[0]!.y + lens[1] * unit * LASER_LENS };
    const end = plan.ends[i];
    if (runOn && end && pts.length > 1) {
      if (end.bomb) stops.push(pts[pts.length - 1]!);
      else {
        const last = pts[pts.length - 1]!;
        const tip = { x: last.x + end.dx * unit * 0.5, y: last.y + end.dy * unit * 0.5 };
        pts.push(tip);
        const col = (end.cell % cols) + end.dx;
        const row = Math.floor(end.cell / cols) + end.dy;
        if ((end.dx || end.dy) && col >= 0 && col < cols && row >= 0 && row < rows && isWall(row * cols + col)) stops.push(tip);
      }
    }
    return pts;
  });
  return { lines, stops };
}

/** Where the beam leaves the emitter: its lens, this share of a square past the centre (the gallery's lamp). */
export const LASER_LENS = 0.28;

function pathData(points: { x: number; y: number }[]): string {
  return points.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("");
}

/** The finish's layer, drawn in the board's own svg over everything on it. */
export function LaserFinishLayer({
  finish,
  trace,
  offsets,
  gems,
  cols,
  startDir,
  at,
  unit,
  small,
  placed,
}: {
  finish: LaserFinish;
  trace: BeamTrace;
  offsets: number[];
  gems: number[];
  cols: number;
  startDir: string;
  at: (cell: number) => { x: number; y: number };
  unit: number;
  /** Gems drawn smaller (a one-sided gem keeps room for its arrow). */
  small?: ReadonlySet<number>;
  /** The pieces on the board (a beam turned by a mirror on its last square ends heading the new way). */
  placed?: MirrorPlacement[];
}) {
  const plan = laserFinishPlan(trace, offsets, gems, cols, startDir, placed);
  const glowId = `laser-fin-glow-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const win = finish.kind === "win";
  const reduced = finish.reduced;
  const drawMs = win ? LASER_WIN_DRAW_MS : LASER_LOSS_DRAW_MS;
  const per = drawMs / plan.steps;
  const lens = DELTA[startDir];
  const points = trace.paths.map((path, i) => {
    const pts = path.map(at);
    // It leaves the emitter at the lens (the gallery's lamp).
    if (i === 0 && lens && pts.length) pts[0] = { x: pts[0]!.x + lens[0] * unit * LASER_LENS, y: pts[0]!.y + lens[1] * unit * LASER_LENS };
    // The loss's beam runs on to the wall's face (or the board's edge) where it sparks; a bomb takes it at its centre.
    const end = plan.ends[i];
    if (!win && end && !end.bomb && pts.length) {
      const last = pts[pts.length - 1]!;
      pts.push({ x: last.x + end.dx * unit * 0.5, y: last.y + end.dy * unit * 0.5 });
    }
    return pts;
  });
  // The win's beam runs on to the board's edge too (inside its last square's mask, so the draw-out is unchanged).
  const linePoints = points.map((pts, i) => {
    const end = plan.ends[i];
    if (!win || !end || end.bomb || pts.length < 2) return pts;
    const last = pts[pts.length - 1]!;
    return [...pts, { x: last.x + end.dx * unit * 0.5, y: last.y + end.dy * unit * 0.5 }];
  });
  const drawn = linePoints.map((pts, i) => ({ d: pathData(pts), i })).filter((p, i) => (linePoints[i]?.length ?? 0) > 1);
  const lines = drawn.map((p) => p.d);
  // The draw-out: the beam is masked by one square a beam step, each faded in (opacity only) as the beam's head
  // reaches it, so the beam draws from the emitter on; the loss's run-on to the wall's face takes one more square.
  const maskId = `laser-fin-draw-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const squares: { x: number; y: number; at: number; key: string }[] = [];
  points.forEach((pts, i) => {
    const start = plan.branches[i]?.start ?? 0;
    pts.forEach((p, k) => squares.push({ x: p.x, y: p.y, at: (start + k) * per, key: `${i}-${k}` }));
  });
  const sparkAt = drawMs;
  return (
    <g
      className="laser-finish"
      data-laser-finish={finish.kind}
      data-reduced={reduced ? "" : undefined}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={glowId}>
          <stop offset="0" stopColor="#FF3B5C" stopOpacity="0.95" />
          <stop offset="0.55" stopColor="#FF3B5C" stopOpacity="0.45" />
          <stop offset="1" stopColor="#FF3B5C" stopOpacity="0" />
        </radialGradient>
      </defs>
      {reduced ? null : (
        <defs>
          <mask id={maskId} maskUnits="userSpaceOnUse" x={-unit * 2} y={-unit * 2} width={unit * 40} height={unit * 40}>
            {squares.map((q) => (
              <rect
                key={q.key}
                x={q.x - unit * 0.55}
                y={q.y - unit * 0.55}
                width={unit * 1.1}
                height={unit * 1.1}
                fill="#ffffff"
                className="laser-fin-step"
                style={{ animationDelay: `${Math.round(q.at)}ms` }}
              />
            ))}
          </mask>
        </defs>
      )}
      <g mask={reduced ? undefined : `url(#${maskId})`}>
        <LaserBeamStrokes lines={lines} unit={unit} danger={trace.hitBomb} />
      </g>
      {/* The gems light as the beam reaches them (the win's six in turn; the loss's the beam did reach). */}
      {plan.gemAt.map(({ gem, step }) => {
            const c = at(gem);
            const size = small?.has(gem) ? (unit * 16) / 24 : unit;
            return (
              <g key={`gem${gem}`} transform={`translate(${c.x.toFixed(1)} ${c.y.toFixed(1)})`}>
                <g className="laser-fin-gem" data-fin-gem={gem} style={reduced ? undefined : { animationDelay: `${Math.round(step * per)}ms` }}>
                  <image href={laserArtUrl("gem-lit")} x={-size / 2} y={-size / 2} width={size} height={size} className="laser-gem-lit-art" pointerEvents="none" />
                </g>
              </g>
            );
          })}
      {win && !reduced && plan.gemAt.length ? (
        <LaserGemBursts centres={plan.gemAt.map(({ gem }) => at(gem))} unit={unit} delays={plan.gemAt.map(({ step }) => step * per)} />
      ) : null}
      {!win
        ? plan.ends.map((end, k) => {
            const c = at(end.cell);
            const x = c.x + (end.bomb ? 0 : end.dx * unit * 0.5);
            const y = c.y + (end.bomb ? 0 : end.dy * unit * 0.5);
            const delay = reduced ? undefined : { animationDelay: `${sparkAt}ms` };
            return (
              <g key={`end${k}`} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`} data-fin-end={end.cell}>
                <circle r={unit * 0.7} className="laser-fin-glow" fill={`url(#${glowId})`} style={delay} />
                {reduced ? null : (
                  <g className="laser-fin-sparks" style={delay}>
                    {[0, 1, 2, 3, 4, 5, 6].map((n) => {
                      const a = (n / 7) * Math.PI * 2 + 0.3;
                      return (
                        <line
                          key={n}
                          x1={Math.cos(a) * unit * 0.28}
                          y1={Math.sin(a) * unit * 0.28}
                          x2={Math.cos(a) * unit * 0.62}
                          y2={Math.sin(a) * unit * 0.62}
                          stroke={n % 2 ? "#FFD27A" : "#FFFFFF"}
                          strokeWidth={Math.max(1.5, unit * 0.06)}
                        />
                      );
                    })}
                  </g>
                )}
                <path
                  d={Array.from({ length: 16 }, (_, n) => {
                    const a = (n / 16) * Math.PI * 2;
                    const r = n % 2 ? unit * 0.09 : unit * 0.3;
                    return `${n ? "L" : "M"}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
                  }).join("") + "Z"}
                  className="laser-fin-star"
                  style={delay}
                />
                <circle r={unit * 0.44} className="laser-fin-ring" strokeWidth={Math.max(2, unit * 0.08)} style={delay} />
              </g>
            );
          })
        : null}
      {!win
        ? plan.missed.map((gem) => {
            const c = at(gem);
            return (
              <circle
                key={`miss${gem}`}
                cx={c.x}
                cy={c.y}
                r={unit * 0.46}
                className="laser-fin-missed"
                data-fin-missed={gem}
                strokeWidth={Math.max(1.5, unit * 0.06)}
                strokeDasharray={`${(unit * 0.16).toFixed(1)} ${(unit * 0.1).toFixed(1)}`}
                style={reduced ? undefined : { animationDelay: `${sparkAt + 80}ms` }}
              />
            );
          })
        : null}
    </g>
  );
}

/**
 * The win's lit squares (the gallery's round 3): drawn under the beam and the pieces, each square the beam crosses lights
 * up (the gallery's `tileLit`) as the beam's head reaches it. The emitter's square, splitters, bombs and one-sided gems
 * (which keep their arrow) are left as they are. Reduced motion: all lit in the finish's one fade.
 */
export function LaserFinishTiles({
  finish,
  trace,
  offsets,
  cols,
  startDir,
  at,
  box,
  skip,
}: {
  finish: LaserFinish;
  trace: BeamTrace;
  offsets: number[];
  cols: number;
  startDir: string;
  at: (cell: number) => { x: number; y: number };
  /** One square's drawn box (the grid's cell, without the gap). */
  box: { w: number; h: number };
  /** Squares not to light. */
  skip: ReadonlySet<number>;
}) {
  const id = `laser-fin-tile-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  if (finish.kind !== "win") return null;
  const plan = laserFinishPlan(trace, offsets, [], cols, startDir);
  const per = LASER_WIN_DRAW_MS / plan.steps;
  const reach = new Map<number, number>();
  trace.paths.forEach((path, i) =>
    path.forEach((cell, k) => {
      if (i === 0 && k === 0) return;
      const t = ((plan.branches[i]?.start ?? 0) + k) * per;
      if (!reach.has(cell) || t < reach.get(cell)!) reach.set(cell, t);
    }),
  );
  const r = Math.min(box.w, box.h) * 0.1;
  return (
    <g className="laser-finish laser-fin-tiles" data-reduced={finish.reduced ? "" : undefined} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6a4bd0" />
          <stop offset="1" stopColor="#4a2f9a" />
        </linearGradient>
      </defs>
      {[...reach].filter(([cell]) => !skip.has(cell)).map(([cell, t]) => {
        const c = at(cell);
        return (
          <g key={cell} className={finish.reduced ? undefined : "laser-fin-step"} style={finish.reduced ? undefined : { animationDelay: `${Math.round(t)}ms` }} data-fin-tile={cell}>
            <rect x={c.x - box.w / 2} y={c.y - box.h / 2} width={box.w} height={box.h} rx={r} fill={`url(#${id})`} />
            <rect x={c.x - box.w / 2 + 1} y={c.y - box.h / 2} width={box.w - 2} height={1.2} rx={0.6} fill="#ffffff" fillOpacity={0.18} />
          </g>
        );
      })}
    </g>
  );
}

/**
 * The finish's sound and particles, on the live board: the win's chime and a few sparks off the last gem as the beam
 * reaches it, the loss's crackle as it strikes the wall. Silent kit calls (the game plays its own cue); no haptic (the
 * verdict and the buzzer have their own).
 */
export function useLaserFinishFx(finish: LaserFinish | null, trace: BeamTrace | null, board: { current: Element | null }): void {
  const id = finish?.id ?? 0;
  useEffect(() => {
    if (!finish || !trace) return;
    const win = finish.kind === "win";
    const at = finish.reduced ? 0 : win ? LASER_WIN_DRAW_MS : LASER_LOSS_DRAW_MS;
    const timer = window.setTimeout(() => {
      soundCue(win ? "laser.boardWin" : "laser.beamEnd");
      if (!win || finish.reduced) return;
      const last = trace.gemsLit.at(-1);
      const el = last === undefined ? null : board.current?.querySelector(`[data-fin-gem="${last}"]`);
      if (el) gameFx("win", el, { silent: true, noHaptic: true });
    }, at);
    return () => window.clearTimeout(timer);
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
}
