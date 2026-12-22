import { useLogicCounter } from "./useLogicCounter";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { solutionProgress } from "@/lib/duel/progressFigures";
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";

import { LOGO_PATHS } from "@/components/brand/logoGeometry";

import { Button } from "@/components/ui/button";
import { useGameKeys } from "@/lib/desktop";
import { useStageState } from "@/lib/duel/stageState";
import {
  bridgePairs,
  bridgesSolvedCounts,
  crossingTable,
  decodeBridges,
  encodeBridges,
  islandDegrees,
  reefPlanks,
  reefsOver,
  reefTable,
  type BridgePair,
} from "@/lib/duel/bridges";
import { BRIDGES_SIZE, BRIDGES_TIME_MS, type BridgesIsland, type BridgesPuzzleData, type BridgesReef } from "@/lib/duel/types";
import { playCorrect } from "@/lib/sound";
import { puzzleReject } from "@/lib/fx/puzzleReject";

import { useSolveFx } from "./logicFx";
import { soundCue } from "@/lib/fx/soundCues";
import { gameFx } from "@/lib/fx/kit";
import { LogicReveal, extraCount } from "./logic2Reveal";
import { LiveSummary, SummaryItem, useInFrame } from "@/components/puzzles/batchP/LiveSummary";
import { useBoardFinish } from "@/components/frame/PuzzleFrame";
import { BOARD_FINISH_REDUCED_MS } from "@/lib/frame/puzzleFrame";
import { prefersReducedMotion } from "@/lib/motion";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";

/** SVG units per grid cell. */
const CELL = 100;
/** The islands' hit radius (the drag and bridge-tap tests read it; unchanged by the redesign). */
const RADIUS = 36;
/** The sand island as drawn (the redesign, 14 Dec 2026; display only). */
const ISLE_R = 40;

function centre(size: number, cell: number): [number, number] {
  return [(cell % size) * CELL + CELL / 2, Math.floor(cell / size) * CELL + CELL / 2];
}

/** bridgesRev 2: a reef's buoys over its span, a ring where a built bridge crosses it, and its count. */
function Reefs({ size, islands, pairs, counts, reefs, scale }: { size: number; islands: readonly BridgesIsland[]; pairs: readonly BridgePair[]; counts: readonly number[]; reefs: readonly BridgesReef[]; scale: number }) {
  const table = reefTable(pairs, islands, size, reefs);
  const planks = reefPlanks(table, counts);
  const round = (y: number) => `translate(0 ${y}) scale(1 ${scale}) translate(0 ${-y})`;
  return (
    <g className="bri-reefs">
      {reefs.map((reef, r) => {
        const at = (reef.line + 1) * CELL;
        const [start, end] = [reef.from * CELL, (reef.to + 1) * CELL];
        const point = (along: number): [number, number] => (reef.across ? [along, at] : [at, along]);
        const buoys = Array.from({ length: Math.round((end - start) / 25) + 1 }, (_, k) => point(start + k * 25));
        const state = planks[r]! > reef.need ? "over" : planks[r] === reef.need ? "met" : "short";
        // The count sits at the reef's start, just inside the board.
        const [cx, cy] = point(start + (reef.across ? 34 : 24));
        return (
          <g key={r} data-reef={r} data-state={state} aria-label={`Reef: ${planks[r]} of ${reef.need} planks`} role="img">
            {buoys.map(([x, y], k) => (
              <circle key={k} transform={round(y)} cx={x} cy={y} r={6.5} fill={k % 2 ? "var(--jz-white)" : "var(--jz-red)"} stroke="var(--jz-well)" strokeWidth={1.5} />
            ))}
            {table[r]!.filter((i) => (counts[i] ?? 0) > 0).map((i) => {
              const cell = islands[pairs[i]!.a]!.cell;
              const [x, y] = point((reef.across ? cell % size : Math.floor(cell / size)) * CELL + CELL / 2);
              return <circle key={`c${i}`} data-reef-crossing={i} transform={round(y)} cx={x} cy={y} r={24} fill="none" stroke="var(--jz-gold)" strokeWidth={5} />;
            })}
            <g transform={round(cy)}>
              <rect x={cx - 30} y={cy - 17} width={60} height={34} rx={8} fill="var(--jz-surface)" stroke={state === "met" ? "var(--jz-gold)" : "var(--jz-white)"} strokeWidth={2.5} />
              <text x={cx} y={cy} dy="0.35em" textAnchor="middle" fontSize={25} fontWeight={800} fill={state === "over" ? "var(--jz-loss)" : state === "met" ? "var(--jz-gold)" : "var(--jz-text)"}>
                {planks[r]}/{reef.need}
              </text>
            </g>
          </g>
        );
      })}
    </g>
  );
}

type Tone = "open" | "done" | "over";

/** A small seeded stream for the sea's crests and glints (display only, the same every render). */
function seaRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The sea (the redesign, 14 Dec 2026, logic gallery round 2; display only): deep water lit from above, broad crisp bands
 * of lighter water, pale shallows round each island with a dashed foam line, two-tone wave crests that sway slowly
 * (still under reduced motion and Battery saver) and a few glints.
 */
function Sea({ size, islands, uid, scale }: { scale: number; size: number; islands: readonly BridgesIsland[]; uid: string }) {
  const span = size * CELL;
  const { crest, under, glints } = useMemo(() => {
    const r = seaRng(77 + size);
    let crest = "";
    let under = "";
    const a = CELL * 0.12;
    for (let y = CELL * 0.28, row = 0; y < span; y += CELL * 0.5, row++) {
      for (let x = row % 2 ? CELL * 0.55 : CELL * 0.85; x < span - CELL * 0.4; x += CELL * 0.7) {
        const jx = Math.round(x + (r() - 0.5) * CELL * 0.3);
        const jy = Math.round(y + (r() - 0.5) * CELL * 0.15);
        crest += `M${jx - a} ${jy}q${a / 2} ${-a * 0.6} ${a} 0t${a} 0`;
        under += `M${jx - a} ${jy + 3}q${a / 2} ${-a * 0.6} ${a} 0t${a} 0`;
      }
    }
    const g = seaRng(5 + size);
    const glints = Array.from({ length: Math.max(5, size + 2) }, (_, k) => {
      const x = Math.round(g() * span);
      const y = Math.round(g() * span * 0.85);
      const s = CELL * (0.07 + g() * 0.05);
      return { k, d: `M${x} ${y - s}L${x + s * 0.25} ${y}L${x} ${y + s}L${x - s * 0.25} ${y}ZM${x - s} ${y}L${x} ${y + s * 0.25}L${x + s} ${y}L${x} ${y - s * 0.25}Z` };
    });
    return { crest, under, glints };
  }, [size, span]);
  return (
    <g className="bri-sea" aria-hidden="true">
      <rect x={0} y={0} width={span} height={span} fill={`url(#${uid}-deep)`} />
      {[0, 1, 2].map((k) => {
        const x0 = span * (0.12 + k * 0.32);
        const sl = span * 0.14;
        const bw = CELL * 0.8;
        return <path key={k} className="bri-band" d={`M${x0} 0L${Math.min(span, x0 + bw)} 0L${Math.max(0, x0 + bw - sl)} ${span}L${Math.max(0, x0 - sl)} ${span}Z`} />;
      })}
      {islands.map((isl) => {
        const [x, y] = centre(size, isl.cell);
        return <circle key={`s${isl.cell}`} transform={`translate(0 ${y}) scale(1 ${scale}) translate(0 ${-y})`} cx={x} cy={y} r={CELL * 0.72} fill={`url(#${uid}-shallow)`} />;
      })}
      {islands.map((isl) => {
        const [x, y] = centre(size, isl.cell);
        return <circle key={`f${isl.cell}`} className="bri-foam" transform={`translate(0 ${y}) scale(1 ${scale}) translate(0 ${-y})`} cx={x} cy={y} r={CELL * 0.5} strokeDasharray={`${CELL * 0.16} ${CELL * 0.07}`} />;
      })}
      <g className="bri-waves">
        <path className="bri-crest-under" d={under} />
        <path className="bri-crest" d={crest} />
      </g>
      {glints.map((gl) => (
        <path key={gl.k} className="bri-glint" d={gl.d} style={{ "--bri-glint": gl.k } as CSSProperties} />
      ))}
    </g>
  );
}

/** One lane of a plank bridge: its shadow on the water, the deck, the planks across it and a rail each side. */
function PlankLane({
  x1,
  y1,
  x2,
  y2,
  w,
  horizontal,
  deckClass = "",
  lay = false,
  extra,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  w: number;
  horizontal: boolean;
  deckClass?: string;
  lay?: boolean;
  extra?: Record<string, string>;
}) {
  const rail = (side: number) => {
    const o = (side * w) / 2;
    return <line className="bri-rail" x1={x1 + (horizontal ? 0 : o)} y1={y1 + (horizontal ? o : 0)} x2={x2 + (horizontal ? 0 : o)} y2={y2 + (horizontal ? o : 0)} />;
  };
  const seg = { x1, y1, x2, y2 };
  return (
    <g className={`bri-lane ${horizontal ? "bri-h" : "bri-v"}`} data-lay={lay ? "" : undefined} {...extra}>
      <line className="bri-plank-shadow" {...seg} strokeWidth={w} transform="translate(2 5)" />
      {/* The deck keeps today's `bridges-line` (and `logic2-lay` with pathLength 1 when just built) for the checks. */}
      <line className={`bridges-line bri-deck ${deckClass}${lay ? " logic2-lay" : ""}`} {...(lay ? { pathLength: 1 } : {})} {...seg} strokeWidth={w} />
      <line className="bri-seams" {...seg} strokeWidth={w - 2} strokeDasharray="1.6 6.4" />
      {rail(-1)}
      {rail(1)}
    </g>
  );
}

/** The win's gold car with the Joulz bolt on its roof, pointing along +x, centred on 0,0 (display only). */
function GoldCar({ uid }: { uid: string }) {
  const L = 106;
  const W = L * 0.56;
  return (
    <g className="bri-car">
      <path className="bri-car-beam" d={`M${L / 2} ${-W * 0.3}L${L * 1.05} ${-W * 0.62}L${L * 1.05} ${W * 0.62}L${L / 2} ${W * 0.3}Z`} />
      <rect className="bri-car-shadow" x={-L / 2 + 2} y={-W / 2 + 5} width={L} height={W} rx={W * 0.35} />
      {[
        [-0.3, -1],
        [0.3, -1],
        [-0.3, 1],
        [0.3, 1],
      ].map(([fx, fy]) => (
        <rect key={`${fx}${fy}`} className="bri-car-wheel" x={fx! * L - L * 0.1} y={fy! * W * 0.5 - (fy! < 0 ? W * 0.14 : 0)} width={L * 0.2} height={W * 0.14} rx={2} />
      ))}
      <rect className="bri-car-body" x={-L / 2} y={-W / 2} width={L} height={W} rx={W * 0.35} fill={`url(#${uid}-car)`} />
      {[-1, 1].map((sd) => (
        <circle key={sd} className="bri-car-lamp" cx={L * 0.45} cy={sd * W * 0.3} r={W * 0.09} />
      ))}
      <rect className="bri-car-glass" x={L * 0.12} y={-W * 0.36} width={L * 0.16} height={W * 0.72} rx={3} />
      <rect className="bri-car-glass" x={-L * 0.38} y={-W * 0.32} width={L * 0.12} height={W * 0.64} rx={3} />
      {/* The brand's bolt (LOGO_PATHS.bolt, 14 × 33 units round 14, 17), laid along the roof. */}
      <path className="bri-car-bolt" d={LOGO_PATHS.bolt} transform={`translate(${-L * 0.08} 0) rotate(90) scale(${(W * 0.82) / 33}) translate(-14 -17)`} />
    </g>
  );
}

/** A walk round the built bridges from island 0 and back, as island indices (each bridge crossed both ways). */
function bridgeTour(islands: readonly BridgesIsland[], pairs: readonly BridgePair[], counts: readonly number[]): number[] {
  const adj = islands.map(() => [] as number[]);
  pairs.forEach((p, i) => {
    if ((counts[i] ?? 0) <= 0) return;
    adj[p.a]!.push(p.b);
    adj[p.b]!.push(p.a);
  });
  const tour: number[] = [];
  const seen = new Set<number>();
  const walk = (i: number) => {
    seen.add(i);
    tour.push(i);
    for (const j of adj[i]!) {
      if (seen.has(j)) continue;
      walk(j);
      tour.push(i);
    }
  };
  if (islands.length) walk(0);
  return tour;
}

/** The win's cars: up to three, each starting half-way across one of the longest bridges and driving the tour on. */
export function carRoutes(size: number, islands: readonly BridgesIsland[], pairs: readonly BridgePair[], counts: readonly number[]) {
  const tour = bridgeTour(islands, pairs, counts);
  if (tour.length < 2) return [];
  const pts = tour.map((i) => centre(size, islands[i]!.cell));
  const legs = pts.length - 1;
  const len = (k: number) => Math.abs(pts[k]![0] - pts[k + 1]![0]) + Math.abs(pts[k]![1] - pts[k + 1]![1]);
  const picks: number[] = [];
  const used = new Set<string>();
  for (const k of [...Array(legs).keys()].sort((a, b) => len(b) - len(a) || a - b)) {
    const key = [tour[k], tour[k + 1]].sort().join("-");
    if (used.has(key)) continue;
    used.add(key);
    picks.push(k);
    if (picks.length === 3) break;
  }
  const total = Array.from({ length: legs }, (_, k) => len(k)).reduce((a, b) => a + b, 0);
  return picks.map((k) => {
    const a = pts[k]!;
    const b = pts[k + 1]!;
    const mid: [number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    // The loop from this bridge's middle round the whole tour and back to it.
    const route: [number, number][] = [mid];
    for (let j = 1; j <= legs; j++) route.push(pts[(k + j) % legs]!);
    route.push(mid);
    return {
      key: k,
      path: route.map(([x, y], j) => `${j ? "L" : "M"}${x} ${y}`).join(""),
      at: mid,
      angle: (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI,
      seconds: Math.max(8, total / 90),
    };
  });
}

function Car({ route, uid, still }: { route: ReturnType<typeof carRoutes>[number]; uid: string; still: boolean }) {
  const motion = useRef<SVGAnimateMotionElement | null>(null);
  useEffect(() => {
    // Start from this car's own bridge the moment the win is drawn (SMIL's clock otherwise began with the board).
    try {
      motion.current?.beginElement();
    } catch {
      // A browser without SMIL leaves the car parked on its bridge.
    }
  }, []);
  if (still) {
    return (
      <g data-bri-car="" transform={`translate(${route.at[0]} ${route.at[1]}) rotate(${route.angle})`}>
        <GoldCar uid={uid} />
      </g>
    );
  }
  return (
    <g data-bri-car="">
      <GoldCar uid={uid} />
      <animateMotion ref={motion} path={route.path} dur={`${route.seconds}s`} begin="indefinite" repeatCount="indefinite" rotate="auto" />
    </g>
  );
}

export function BridgesBoard({
  size,
  islands,
  counts,
  preview,
  small = false,
  boardRef,
  handlers,
  compare,
  justBuilt,
  ghost,
  refused,
  finish,
  still = false,
  reefs,
}: {
  size: number;
  islands: readonly BridgesIsland[];
  counts: readonly number[];
  /** A pair the finger is dragging along (drawn as a faint guide). */
  preview?: number | null;
  small?: boolean;
  boardRef?: React.RefObject<SVGSVGElement | null>;
  handlers?: React.SVGProps<SVGSVGElement>;
  /** Reveal: the solution's counts; bridges beyond them are red, missing ones dashed. */
  compare?: readonly number[] | undefined;
  /** Live play: the bridge just built, whose planks lay in from island to island. */
  justBuilt?: { pair: number; key: number } | null | undefined;
  /** Live play: lanes just taken away (drawn once more, lifting off; display only). */
  ghost?: { pair: number; lanes: number[]; key: number } | null | undefined;
  /** Live play: a bridge refused for crossing another, flashed red where it would have gone. */
  refused?: { pair: number; key: number } | null | undefined;
  /** The board's own finish (useBoardFinish): gold planks and cars, or the short islands ringed red. */
  finish?: "win" | "loss" | null | undefined;
  /** Reduced motion: the cars parked on their bridges. */
  still?: boolean;
  /** bridgesRev 2: the reefs. */
  reefs?: readonly BridgesReef[] | undefined;
}) {
  const pairs = useMemo(() => bridgePairs(islands, size), [islands, size]);
  const uid = `bri${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const deg = islandDegrees(islands, pairs, counts);
  const tone = (i: number): Tone => (deg[i]! === islands[i]!.n ? "done" : deg[i]! > islands[i]!.n ? "over" : "open");
  const span = size * CELL;
  const ends = (p: BridgePair) => {
    const [x1, y1] = centre(size, islands[p.a]!.cell);
    const [x2, y2] = centre(size, islands[p.b]!.cell);
    const dx = p.horizontal ? RADIUS : 0;
    const dy = p.horizontal ? 0 : RADIUS * islandScale;
    return { x1: x1 + dx, y1: y1 + dy, x2: x2 - dx, y2: y2 - dy };
  };
  const shift = (p: BridgePair, o: number) => {
    const e = ends(p);
    const ox = p.horizontal ? 0 : o;
    const oy = p.horizontal ? o : 0;
    return { x1: e.x1 + ox, y1: e.y1 + oy, x2: e.x2 + ox, y2: e.y2 + oy };
  };
  /** Lane offsets and plank width for one or two bridges on a pair. */
  const lanesOf = (k: number) => (k >= 2 ? { offs: [-14, 14], w: 20 } : { offs: [0], w: 30 });
  const plain = (p: BridgePair, o: number, key: string, cls: string) => {
    const e = shift(p, o);
    return <line key={key} className={cls} {...e} />;
  };
  // Pointer mapping already normalises each axis independently. Undo only the
  // ocean's vertical stretch around each island centre so the beaches stay round.
  const [islandScale, setIslandScale] = useState(1);
  useEffect(() => {
    const svg = boardRef?.current;
    if (!svg || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      const rect = entry?.contentRect;
      if (rect?.height) setIslandScale(rect.width / rect.height);
    });
    observer.observe(svg);
    return () => observer.disconnect();
  }, [boardRef]);
  const routes = useMemo(() => (finish === "win" ? carRoutes(size, islands, pairs, counts) : []), [finish, size, islands, pairs, counts]);
  return (
    <svg
      ref={boardRef}
      preserveAspectRatio={boardRef ? "none" : undefined}
      viewBox={`0 0 ${span} ${span}`}
      className={`bridges-board bri-board block h-full w-full select-none ${small ? "bridges-board-small" : ""}`}
      data-logic2="bridges"
      data-bri-finish={finish ?? undefined}
      {...handlers}
    >
      <defs>
        <radialGradient id={`${uid}-deep`} cx="45%" cy="20%" r="95%">
          <stop offset="0" className="bri-stop-deep-1" />
          <stop offset="0.55" className="bri-stop-deep-2" />
          <stop offset="1" className="bri-stop-deep-3" />
        </radialGradient>
        <radialGradient id={`${uid}-shallow`}>
          <stop offset="0.45" className="bri-stop-shallow-1" />
          <stop offset="1" className="bri-stop-shallow-2" />
        </radialGradient>
        <radialGradient id={`${uid}-sand`} cx="40%" cy="35%" r="70%">
          <stop offset="0" className="bri-stop-sand-1" />
          <stop offset="1" className="bri-stop-sand-2" />
        </radialGradient>
        <radialGradient id={`${uid}-gold`} cx="40%" cy="35%" r="70%">
          <stop offset="0" className="bri-stop-gold-1" />
          <stop offset="1" className="bri-stop-gold-2" />
        </radialGradient>
        <linearGradient id={`${uid}-car`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="bri-stop-car-1" />
          <stop offset="0.45" className="bri-stop-car-2" />
          <stop offset="1" className="bri-stop-car-3" />
        </linearGradient>
      </defs>
      <Sea scale={islandScale} size={size} islands={islands} uid={uid} />
      {preview !== null && preview !== undefined && pairs[preview] ? plain(pairs[preview]!, 0, "preview", "bridges-preview") : null}
      {refused && pairs[refused.pair] ? plain(pairs[refused.pair]!, 0, `refused${refused.key}`, "bri-refused") : null}
      <g className="bridges-lines">
        {pairs.flatMap((p, i) => {
          const k = counts[i] ?? 0;
          if (!compare) {
            if (!k) return [];
            const fresh = justBuilt?.pair === i;
            const kk = fresh ? `:${justBuilt!.key}` : "";
            const { offs, w } = lanesOf(k);
            // A double just made lays its second lane only (the first was already there).
            return offs.map((o, j) => (
              <PlankLane key={`b${i}${j}${k}${fresh && (k === 1 || j === 1) ? kk : ""}`} {...shift(p, o)} w={w} horizontal={p.horizontal} lay={fresh && (k === 1 || j === 1)} />
            ));
          }
          // The reveal: right planks wood, extra ones red, the solution's missing ones dashed.
          const want = compare[i] ?? 0;
          const slots = Math.max(k, want);
          if (!slots) return [];
          const { offs, w } = lanesOf(slots);
          return offs.map((o, j) =>
            j < Math.min(k, want) ? (
              <PlankLane key={`b${i}${j}`} {...shift(p, o)} w={w} horizontal={p.horizontal} />
            ) : j < k ? (
              <PlankLane key={`b${i}${j}`} {...shift(p, o)} w={w} horizontal={p.horizontal} deckClass="logic2-bridge-wrong" />
            ) : (
              plain(p, o, `b${i}${j}`, "logic2-bridge-missed")
            ),
          );
        })}
      </g>
      {ghost && pairs[ghost.pair] ? (
        <g key={`ghost${ghost.key}`} className="bri-ghost" data-bri-ghost="">
          {ghost.lanes.map((o, j) => (
            <PlankLane key={j} {...shift(pairs[ghost.pair]!, o)} w={ghost.lanes.length > 1 ? 20 : 30} horizontal={pairs[ghost.pair]!.horizontal} />
          ))}
        </g>
      ) : null}
      {reefs?.length ? <Reefs size={size} islands={islands} pairs={pairs} counts={counts} reefs={reefs} scale={islandScale} /> : null}
      {islands.map((isl, i) => {
        const [x, y] = centre(size, isl.cell);
        const t = tone(i);
        const left = isl.n - deg[i]!;
        const built = Math.min(deg[i]!, isl.n);
        const short = finish === "loss" && left > 0;
        return (
          <g key={isl.cell} transform={`translate(0 ${y}) scale(1 ${islandScale}) translate(0 ${-y})`}>
            <g
              data-island={i}
              data-short={short ? "" : undefined}
              className={`bridges-island bri-isle bri-isle-${t}`}
              style={{ "--logic-i": i } as CSSProperties}
            >
              <ellipse className="bri-isle-shadow" cx={x} cy={y + 4} rx={ISLE_R * 1.06} ry={ISLE_R} />
              <circle className="bri-isle-wet" cx={x} cy={y} r={ISLE_R * 1.05} />
              <circle className={`bri-sand${t === "done" ? " bridges-coin-met" : ""}`} cx={x} cy={y} r={ISLE_R} fill={`url(#${uid}-${t === "done" ? "gold" : "sand"})`} />
              {small
                ? null
                : Array.from({ length: isl.n }, (_, k) => {
                    const a = -Math.PI / 2 + (k / isl.n) * Math.PI * 2;
                    return (
                      <circle
                        key={k}
                        className="bri-pip"
                        data-on={k < built ? "" : undefined}
                        cx={x + Math.cos(a) * ISLE_R * 0.8}
                        cy={y + Math.sin(a) * ISLE_R * 0.8}
                        r={4.2}
                      />
                    );
                  })}
              {t === "done" ? (
                <path className="bri-tick" d={`M${x - 15} ${y + 1}l10 10l19 -21`} />
              ) : (
                <text className="bri-num" x={x} y={y} dy="0.35em" textAnchor="middle">
                  {/* The island counts down the bridges it still needs; over its number it shows how many too many. */}
                  {left < 0 ? `−${-left}` : left}
                </text>
              )}
              {t === "over" || short ? <circle className="bri-ring" cx={x} cy={y} r={ISLE_R * 1.18} /> : null}
            </g>
          </g>
        );
      })}
      {routes.length ? (
        <g className="bri-cars" aria-hidden="true">
          {routes.map((r) => (
            <Car key={r.key} route={r} uid={uid} still={still} />
          ))}
        </g>
      ) : null}
    </svg>
  );
}

/** Undo and Reset's drawn icons (the gallery's kit; their own svg keeps the surface adapter from swapping the label). */
function UndoIcon() {
  return (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 4 3 8l4 4M3.5 8H12a5 5 0 0 1 0 10H8" />
    </svg>
  );
}
function ResetIcon() {
  return (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 10a6 6 0 1 1-2-4.5M16 3v4h-4" />
    </svg>
  );
}

/** Fixed intro example: a 7 × 7 board with its solved bridges (generateBridges(20261101)'s board). */
const EXAMPLE_ISLANDS: BridgesIsland[] = [
  { cell: 6, n: 1 }, { cell: 8, n: 4 }, { cell: 12, n: 2 }, { cell: 22, n: 5 }, { cell: 25, n: 5 }, { cell: 27, n: 5 },
  { cell: 37, n: 1 }, { cell: 39, n: 3 }, { cell: 41, n: 2 }, { cell: 43, n: 3 }, { cell: 47, n: 1 },
];
const EXAMPLE_COUNTS = [1, 2, 2, 0, 1, 2, 2, 2, 2, 1, 0, 1];

function IntroExample() {
  return (
    <div className="logic-glass-frame bridges-frame" data-bri-room="" style={{ width: 164, height: 164 }}>
      <BridgesBoard size={BRIDGES_SIZE} islands={EXAMPLE_ISLANDS} counts={EXAMPLE_COUNTS} small />
    </div>
  );
}

/** How long the board's own win and loss run (ms; the redesign, 14 Dec 2026). */
export const BRIDGES_WIN_MS = 1_200;
export const BRIDGES_LOSS_MS = 900;

/**
 * Development only (the review frames): a finished board for the deal from its public half, by a plain search over
 * the pairs (each 0, 1 or 2; no island over its number; no crossing), checked with the shared rules. Null when none
 * turns up within the search's budget.
 */
function solveForShots(islands: readonly BridgesIsland[], pairs: readonly BridgePair[], crosses: readonly number[][], reefs: { size: number; list: readonly BridgesReef[] | undefined }): number[] | null {
  const counts = new Array<number>(pairs.length).fill(0);
  const deg = new Array<number>(islands.length).fill(0);
  const lastPair = islands.map((_, i) => pairs.reduce((m, p, j) => (p.a === i || p.b === i ? j : m), -1));
  let budget = 2_000_000;
  const go = (j: number): boolean => {
    if (--budget < 0) return false;
    if (j === pairs.length) return bridgesSolvedCounts(islands, pairs, counts, reefs);
    const p = pairs[j]!;
    for (const k of [2, 1, 0]) {
      if (deg[p.a]! + k > islands[p.a]!.n || deg[p.b]! + k > islands[p.b]!.n) continue;
      if (k && crosses[j]!.some((c) => c < j && counts[c]! > 0)) continue;
      counts[j] = k;
      deg[p.a]! += k;
      deg[p.b]! += k;
      const closed = [p.a, p.b].every((i) => lastPair[i] !== j || deg[i] === islands[i]!.n);
      if (closed && go(j + 1)) return true;
      deg[p.a]! -= k;
      deg[p.b]! -= k;
      counts[j] = 0;
    }
    return false;
  };
  return go(0) ? counts.slice() : null;
}

interface Drag {
  island: number;
  x: number;
  y: number;
  pair: number | null;
  /** True once the drag has gone far enough along the pair to count. */
  reached: boolean;
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer, stateKey }: PuzzleStageProps) {
  const data: BridgesPuzzleData | null = puzzle.type === "bridges" ? puzzle : null;
  const size = data?.size ?? BRIDGES_SIZE;
  const islands = useMemo(() => data?.islands ?? [], [data]);
  const pairs = useMemo(() => bridgePairs(islands, size), [islands, size]);
  const crosses = useMemo(() => crossingTable(pairs), [pairs]);
  const reefs = data?.reefs;
  const reefPairs = useMemo(() => reefTable(pairs, islands, size, reefs ?? []), [pairs, islands, size, reefs]);
  const [counts, setCounts] = useStageState<number[]>(stateKey ?? "bridges", "bridgesCounts", () => []);
  const current = useMemo(() => decodeBridges(encodeBridges(counts), pairs.length), [counts, pairs.length]);
  const encoded = encodeBridges(current);
  const solved = data !== null && islands.length > 0 && bridgesSolvedCounts(islands, pairs, current, { size, list: data.reefs });
  const solving = useSolveFx("bridges", solved);
  const submitted = useRef(false);
  const svg = useRef<SVGSVGElement | null>(null);
  const drag = useRef<Drag | null>(null);
  /** The bridge just built (its planks draw in from island to island), keyed so a rebuild draws again. */
  const [justBuilt, setJustBuilt] = useState<{ pair: number; key: number } | null>(null);
  const metSeen = useRef<Set<number> | null>(null);
  const bridgeTap = useRef<{ bridge: number; x: number; y: number } | null>(null);
  const [preview, setPreview] = useState<number | null>(null);
  /** Boards before each change (a built or removed bridge, a reset), newest last; device memory only. */
  const [history, setHistory] = useState<number[][]>([]);
  const deg = islandDegrees(islands, pairs, current);
  const done = islands.filter((isl, i) => deg[i] === isl.n).length;
  const inFrame = useInFrame();
  /** Lanes just taken away, drawn once more lifting off (display only). */
  const [ghost, setGhost] = useState<{ pair: number; lanes: number[]; key: number } | null>(null);
  /** A bridge refused for crossing another, flashed red where it would have gone. */
  const [refused, setRefused] = useState<{ pair: number; key: number } | null>(null);
  /** The board's own finish (the redesign, 14 Dec 2026). */
  const [finish, setFinish] = useState<"win" | "loss" | null>(null);
  const [still, setStill] = useState(false);
  const figureShown = useLogicCounter(finish === "win" ? "Roads open" : finish === "loss" ? `Time · ${islands.length - done} still short` : `Islands ${done}/${islands.length}`);
  // The Logic overhaul's effects (15 Nov 2026, the effects kit): an island newly met pops (with a few sparks since the
  // redesign) as its sand turns gold.
  useEffect(() => {
    const met = new Set(islands.flatMap((isl, i) => (deg[i] === isl.n ? [i] : [])));
    const before = metSeen.current;
    metSeen.current = met;
    if (!before) return;
    const fresh = [...met].filter((i) => !before.has(i));
    if (!fresh.length) return;
    soundCue("bridges.islandMet");
    for (const i of fresh) gameFx("combo", svg.current?.querySelector(`[data-island="${i}"]`), { silent: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [encoded]);

  useEffect(() => {
    onDraftAnswer?.(encoded);
  }, [encoded, onDraftAnswer]);

  // A bridge taken away lifts off the water and fades (script-driven, so it never rests hidden in CSS); none under
  // reduced motion (the ghost isn't drawn).
  useEffect(() => {
    if (!ghost) return;
    const el = svg.current?.querySelector<SVGGElement>("[data-bri-ghost]");
    el?.animate?.(
      [
        { opacity: 0.9, transform: "translate(0px, 0px)" },
        { opacity: 0, transform: "translate(0px, -8px)" },
      ],
      { duration: 240, easing: "ease-out", fill: "forwards" },
    );
    const timer = window.setTimeout(() => setGhost(null), 260);
    return () => window.clearTimeout(timer);
  }, [ghost]);
  useEffect(() => {
    if (!refused) return;
    const timer = window.setTimeout(() => setRefused(null), 420);
    return () => window.clearTimeout(timer);
  }, [refused]);

  // The board's own finish (the redesign, 14 Dec 2026): a win turns the planks gold and sends gold Joulz cars driving
  // over the bridges, with sparks off the islands; at the buzzer every island still short is ringed red. Both stay drawn
  // until the round's screen goes.
  useBoardFinish({
    win: ({ reduced }) => {
      const quiet = reduced || (typeof document !== "undefined" && document.documentElement.hasAttribute("data-battery-saver"));
      setStill(quiet);
      setFinish("win");
      soundCue("bridges.carsCross");
      const isles = [...(svg.current?.querySelectorAll<SVGGElement>("[data-island]") ?? [])];
      const step = Math.max(1, Math.floor(isles.length / 6));
      isles.filter((_, i) => i % step === 0).slice(0, 6).forEach((el, k) => gameFx("combo", el, { silent: true, count: 2 + k, delayMs: k * 110 }));
      return reduced ? BOARD_FINISH_REDUCED_MS : BRIDGES_WIN_MS;
    },
    loss: ({ reduced }) => {
      setFinish("loss");
      soundCue("bridges.islandsShort");
      return reduced ? BOARD_FINISH_REDUCED_MS : BRIDGES_LOSS_MS;
    },
  });

  // Development only (the review frames, scripts/shots/logic-redesign-shots.ts): the deal's answer on the board, worked
  // out from the public half by a small search, without sending it.
  useEffect(() => {
    if (!import.meta.env.DEV || !data) return;
    const w = window as unknown as { __duelzSolveForShots?: () => void };
    const solve = () => {
      const found = solveForShots(islands, pairs, crosses, { size, list: data.reefs });
      if (!found) return;
      submitted.current = true;
      setCounts(found);
    };
    w.__duelzSolveForShots = solve;
    return () => {
      if (w.__duelzSolveForShots === solve) delete w.__duelzSolveForShots;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, pairs, crosses]);

  useEffect(() => {
    if (!data || locked || submitted.current || !solved) return;
    submitted.current = true;
    playCorrect();
    onSubmit(encoded);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [encoded, locked, solved]);

  const active = !locked && data !== null;

  /** Pointer position in board units. */
  const toBoard = (clientX: number, clientY: number): [number, number] | null => {
    const el = svg.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return [((clientX - rect.left) / rect.width) * size * CELL, ((clientY - rect.top) / rect.height) * size * CELL];
  };

  /** The island under (or nearest within a cell of) a point. */
  const islandAt = (x: number, y: number): number | null => {
    let best: number | null = null;
    let bestD = CELL * 0.62;
    islands.forEach((isl, i) => {
      const [cx, cy] = centre(size, isl.cell);
      const d = Math.hypot(cx - x, cy - y);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    return best;
  };

  const track = (x: number, y: number) => {
    const d = drag.current;
    if (!d) return;
    const dx = x - d.x;
    const dy = y - d.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < CELL * 0.3) {
      d.pair = null;
      d.reached = false;
      setPreview(null);
      return;
    }
    const horizontal = Math.abs(dx) >= Math.abs(dy);
    const forward = horizontal ? dx > 0 : dy > 0;
    const pair = pairs.findIndex((p) => p.horizontal === horizontal && (forward ? p.a === d.island : p.b === d.island));
    if (pair < 0) {
      d.pair = null;
      d.reached = false;
      setPreview(null);
      return;
    }
    const p = pairs[pair]!;
    const other = p.a === d.island ? p.b : p.a;
    const [ox, oy] = centre(size, islands[other]!.cell);
    const [sx, sy] = centre(size, islands[d.island]!.cell);
    const full = horizontal ? Math.abs(ox - sx) : Math.abs(oy - sy);
    const along = horizontal ? Math.abs(x - sx) : Math.abs(y - sy);
    d.pair = pair;
    d.reached = along >= full / 2;
    setPreview(pair);
  };

  const commit = () => {
    const d = drag.current;
    drag.current = null;
    setPreview(null);
    // A drag that reached towards a pair but not halfway: the preview snaps back with a small rubber-band sound.
    if (d && d.pair !== null && !d.reached && active && !submitted.current) soundCue("bridges.snapBack");
    if (!d || d.pair === null || !d.reached || submitted.current || !active) return;
    const i = d.pair;
    const next = ((current[i] ?? 0) + 1) % 3;
    if ((current[i] ?? 0) === 0 && crosses[i]!.some((j) => (current[j] ?? 0) > 0)) {
      // Refused (it would cross a bridge): the would-be bridge flashes red and the board gives a small shake (the shared
      // rejection: its muted tone, no shake under reduced motion).
      setRefused((r) => ({ pair: i, key: (r?.key ?? 0) + 1 }));
      puzzleReject(svg.current?.parentElement ?? null);
      return;
    }
    if (overReef(i, next)) return;
    change(i, next);
  };

  /** bridgesRev 2: a plank past a reef's total is refused: that reef shakes and nothing changes (no cost). */
  const overReef = (i: number, next: number): boolean => {
    const over = reefsOver(reefPairs, reefs ?? [], current, i, next);
    if (!over.length) return false;
    setRefused((r) => ({ pair: i, key: (r?.key ?? 0) + 1 }));
    for (const r of over) puzzleReject(svg.current?.querySelector(`[data-reef="${r}"]`) ?? null);
    return true;
  };

  /** Lay, double or take away one pair's bridges: its sound, its small effect, then the new board. */
  const change = (i: number, next: number) => {
    const was = current[i] ?? 0;
    soundCue(next === 0 ? "bridges.remove" : next === 2 ? "bridges.double" : "bridges.build");
    setJustBuilt(next ? { pair: i, key: Date.now() } : null);
    if (next === 0 && was > 0 && !prefersReducedMotion()) setGhost((g) => ({ pair: i, lanes: was >= 2 ? [-14, 14] : [0], key: (g?.key ?? 0) + 1 }));
    // Both ends give a small press as the planks land on them (the kit's tap, silent: the cue above is the sound).
    const p = pairs[i];
    if (p && next) for (const end of [p.a, p.b]) gameFx("tap", svg.current?.querySelector(`[data-island="${end}"]`), { silent: true });
    setHistory((h) => [...h, current]);
    setCounts(current.map((v, j) => (j === i ? next : v)));
  };

  /** The built bridge nearest a point (board units), within a third of a cell of its line; null for none. */
  const bridgeAt = (x: number, y: number): number | null => {
    let best: number | null = null;
    let bestD = CELL * 0.3;
    pairs.forEach((p, i) => {
      if ((current[i] ?? 0) === 0) return;
      const [x1, y1] = centre(size, islands[p.a]!.cell);
      const [x2, y2] = centre(size, islands[p.b]!.cell);
      const inside = p.horizontal ? x > Math.min(x1, x2) + RADIUS && x < Math.max(x1, x2) - RADIUS : y > Math.min(y1, y2) + RADIUS && y < Math.max(y1, y2) - RADIUS;
      if (!inside) return;
      const d = p.horizontal ? Math.abs(y - y1) : Math.abs(x - x1);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    return best;
  };

  /** The Logic overhaul (15 Nov 2026): a tap on a bridge cycles it, one → two → none (a double can't cross anything new). */
  const cycleBridge = (i: number) => {
    if (!active || submitted.current) return;
    const next = ((current[i] ?? 0) + 1) % 3;
    if (!overReef(i, next)) change(i, next);
  };

  const built = current.some((v) => v > 0);
  const canUndo = active && !submitted.current && history.length > 0;
  const canReset = active && !submitted.current && built;
  const undo = () => {
    if (!canUndo) return;
    soundCue("bridges.undo");
    drag.current = null;
    setPreview(null);
    setCounts(history[history.length - 1]!);
    setHistory((h) => h.slice(0, -1));
  };
  const reset = () => {
    if (!canReset) return;
    soundCue("bridges.reset");
    drag.current = null;
    setPreview(null);
    setHistory((h) => [...h, current]);
    setCounts(current.map(() => 0));
  };

  // Desktop keys: Z or Backspace = Undo, R = Reset.
  useGameKeys((kind, key, event) => {
    const used = key === "z" || key === "Backspace" || key === "r";
    if (!used || kind !== "down" || event.repeat) return used;
    if (key === "r") reset();
    else undo();
    return true;
  });

  const handlers: React.SVGProps<SVGSVGElement> = active
    ? {
        style: { touchAction: "none", overscrollBehavior: "none" },
        onPointerDown: (event) => {
          const at = toBoard(event.clientX, event.clientY);
          if (!at) return;
          const island = islandAt(at[0], at[1]);
          if (island === null) {
            const bridge = bridgeAt(at[0], at[1]);
            if (bridge !== null) {
              event.preventDefault();
              bridgeTap.current = { bridge, x: at[0], y: at[1] };
            }
            return;
          }
          event.preventDefault();
          try {
            event.currentTarget.setPointerCapture(event.pointerId);
          } catch {
            // Capture is a nicety; moves still arrive without it.
          }
          const [cx, cy] = centre(size, islands[island]!.cell);
          drag.current = { island, x: cx, y: cy, pair: null, reached: false };
        },
        onPointerMove: (event) => {
          const tap = bridgeTap.current;
          if (tap) {
            const at = toBoard(event.clientX, event.clientY);
            if (at && Math.hypot(at[0] - tap.x, at[1] - tap.y) > CELL * 0.25) bridgeTap.current = null;
            return;
          }
          if (!drag.current) return;
          const at = toBoard(event.clientX, event.clientY);
          if (at) track(at[0], at[1]);
        },
        onPointerUp: (event) => {
          const tap = bridgeTap.current;
          bridgeTap.current = null;
          if (tap) return cycleBridge(tap.bridge);
          if (!drag.current) return;
          const at = toBoard(event.clientX, event.clientY);
          if (at) track(at[0], at[1]);
          commit();
        },
        onPointerCancel: () => {
          bridgeTap.current = null;
          drag.current = null;
          setPreview(null);
        },
      }
    : {};

  if (!data) return null;

  return (
    <div data-logic-stage="bridges" data-logic-result={finish ?? undefined} data-logic-solved={solving ? "" : undefined} data-stage-column="2" className="relative flex min-h-0 flex-1 flex-col gap-2">
      <span aria-hidden="true" className="logic-calm-glow" />
      <div data-game-arena="logic" className="px-3">
        {inFrame ? null : (
          <p className="logic-status font-mono text-xs uppercase tracking-widest text-muted-foreground">
            islands done <span className="text-primary">{done}</span> / {islands.length}
          </p>
        )}
        <div className="logic-square logic-glass-frame bridges-frame" data-bri-room="">
          <BridgesBoard
            size={size}
            islands={islands}
            counts={current}
            preview={preview}
            boardRef={svg}
            handlers={handlers}
            justBuilt={justBuilt}
            ghost={ghost}
            refused={refused}
            finish={finish}
            still={still}
            reefs={reefs}
          />
        </div>
        {figureShown ? null : (
          <LiveSummary inArena className="logic-status" items={[<SummaryItem key="islands" label="Islands" value={`${done} / ${islands.length}`} />]} />
        )}
      </div>
      <div data-game-controls="actions" data-logic2-actions="" className="flex shrink-0 gap-3 px-3">
        <Button variant="outline"
          type="button"
          disabled={!canUndo}
          onClick={undo}
          className="bri-action h-11 flex-1"
        >
          <UndoIcon />
          Undo
        </Button>
        <Button variant="outline"
          type="button"
          disabled={!canReset}
          onClick={reset}
          className="bri-action h-11 flex-1"
        >
          <ResetIcon />
          Reset
        </Button>
      </div>
    </div>
  );
}

/** Stage 12's puzzle finish: what an answer achieved, in plain words (display only; src/lib/finish/achieved.ts). */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "bridges") return null;
  // The reveal's "Islands met": islands with exactly their number of bridges.
  const pairs = bridgePairs(puzzle.islands, puzzle.size);
  const deg = islandDegrees(puzzle.islands, pairs, decodeBridges(answer, pairs.length));
  return count(puzzle.islands.filter((isl, i) => deg[i] === isl.n).length, puzzle.islands.length, "islands done", { one: "island done" });
}

function Reveal({ puzzle, myAnswer, myCorrect, myExtra }: PuzzleRevealProps) {
  if (puzzle.type !== "bridges") return null;
  const pairs = bridgePairs(puzzle.islands, puzzle.size);
  const mine = decodeBridges(myAnswer ?? "", pairs.length);
  const hasSolution = Array.isArray(puzzle.solution) && puzzle.solution.length === pairs.length;
  const sol = hasSolution ? puzzle.solution! : [];
  let right = 0;
  let wrong = 0;
  let missed = 0;
  pairs.forEach((_, i) => {
    const k = mine[i] ?? 0;
    const want = sol[i] ?? 0;
    right += Math.min(k, want);
    wrong += Math.max(0, k - want);
    missed += Math.max(0, want - k);
  });
  const deg = islandDegrees(puzzle.islands, pairs, mine);
  const met = puzzle.islands.filter((isl, i) => deg[i] === isl.n).length;
  const board = (counts: readonly number[], compare: boolean) => (
    <div className="logic-glass-frame bridges-frame logic2-reveal-bridges" data-bri-room="">
      <BridgesBoard size={puzzle.size} islands={puzzle.islands} counts={counts} compare={compare && hasSolution ? sol : undefined} reefs={puzzle.reefs} />
    </div>
  );
  const mistakes = extraCount(myExtra, "mistakes");
  return (
    <LogicReveal
      game="bridges"
      solved={myCorrect}
      hasSolution={hasSolution}
      yours={board(mine, true)}
      solution={board(sol, false)}
      tally={hasSolution ? { right, wrong, missed, unit: "bridges" } : null}
      facts={[
        ...(myCorrect ? [] : [{ label: "Islands met", value: `${met} of ${puzzle.islands.length}` }]),
        ...(mistakes !== null ? [{ label: "Mistakes", value: String(mistakes) }] : []),
      ]}
    />
  );
}

export const bridgesPuzzle: PuzzleDefinition = {
  key: "bridges",
  name: gameDisplayName("bridges"),
  category: "logic",
  timeLimitMs: BRIDGES_TIME_MS,
  revealMs: 8_000,
  generate: () => ({ type: "bridges", bridgesRev: 1, size: BRIDGES_SIZE, islands: [] }) satisfies BridgesPuzzleData,
  check: (answer, puzzle) => {
    if (puzzle.type !== "bridges") return false;
    const pairs = bridgePairs(puzzle.islands, puzzle.size);
    return bridgesSolvedCounts(puzzle.islands, pairs, decodeBridges(answer, pairs.length), { size: puzzle.size, list: puzzle.reefs });
  },
  revealHeading: "The solution",
  IntroExample,
  Stage,
  Reveal,
  achieved,
};
