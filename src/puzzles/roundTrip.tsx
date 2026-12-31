/**
 * Round Trip (Logic, Dec 2026): the stage, the reveal and the intro example, in the signed look of December 2026
 * (docs/build-dec-2026/; logicB/): market towns on farmland, no roads, every leg a straight line with its cost on a sign.
 *
 * One thumb: touch anywhere and drag. The pen (a red compass star) lifts off the fingertip to ride 46 px above it
 * (easing up over the first 24 px of the drag, so it never jumps), and a town joins when the pen comes within 22 px of it
 * (a 44 px target). The band runs from the loop's open end to the pen, with the leg so far ("+26 km") above the pen.
 * Every town joined, the pen back on Start closes the loop. Undo, Clear and Finish sit under the map.
 *
 * The phone records every join, undo and clear on the round clock and sends the whole log as the answer; it walks the
 * same log as the server (replayRoundTrip) only to draw the loop and the count. It never sends a length or a score.
 */
import { memo, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";

import { serverNow } from "@/lib/duel/clock";
import { penLegCostKm, roundTripEventsOf, roundTripReplayOf, usesRoundTripAgreed } from "@/lib/duel/agreed/roundTrip";
import { gameDisplayName } from "@/lib/duel/gameNames";
import {
  ROUND_TRIP_INTRO_SEED,
  ROUND_TRIP_LOG_PREFIX,
  RT_MAP_H,
  RT_MAP_W,
  RT_UNIT,
  dealRoundTrip,
  encodeRoundTrip,
  legCrossings,
  legDistanceKm,
  loopLengthKm,
  pathLengthKm,
  riverCrossings,
  riverYAt,
  roundTripCosts,
  roundTripLevelOf,
  type RoundTripEvent,
  type RoundTripPuzzleData,
} from "@/lib/duel/roundTrip";
import { useStageState } from "@/lib/duel/stageState";
import { useGameKeys } from "@/lib/desktop";
import { soundCue } from "@/lib/fx/soundCues";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";
import { useRoundEnd } from "@/lib/roundEnd/moment";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { capital, countWord } from "./logicB/boxParts";
import { paintCountry, paintRiver } from "./logicB/countryArt";
import { LbButton, LbStage, type SceneSize } from "./logicB/kit";
import { LegSign, mapArtScale, MAP_LABEL_PX, MarketTown, PenStar, type MapSigns, signSpots, TownBadge, TownDefs } from "./logicB/roundTripArt";
import { ROUND_TRIP_FINISH_MS, roundTripFinish, SignpostBox, type TripEnd } from "./logicB/roundTripEnd";
import "./logicB/roundTrip.css";

/* -------------------------------------------------------------------------- */
/*  The look (docs/build-dec-2026/)                                            */
/* -------------------------------------------------------------------------- */

const RED = "#d6263c"; /* design-lint-ignore: game art */
/** The pen rides this many px above the fingertip, so the thumb never hides the town ahead. */
export const PEN_LIFT = 46;
/** The lift eases in over the first px of a drag, so the pen never jumps off Start. */
const LIFT_EASE = 24;
/** A town joins when the pen comes within this many px (a 44 px target round every town). */
export const REACH = 22;
/** The room round the outermost towns (px at the art's own size), for their houses and badges. */
const EDGE = { left: 33, right: 31, top: 47, bottom: 57 } as const;
/** Where the resting pen stands from the open end (px at the art's own size). */
const PEN_REST = { x: 21, y: -27 } as const;

const km = (v: number) => String(Math.round(v));

export interface MapLayout {
  w: number;
  h: number;
  /** The art's scale. */
  k: number;
  /** Map units to px, and back. */
  P: (p: { x: number; y: number }) => { x: number; y: number };
  units: (p: { x: number; y: number }) => { x: number; y: number };
}

/** The map in w × h px: the outermost towns stand at its edges, so the land fills the whole space. */
export function roundTripLayout(w: number, h: number, towns: readonly { x: number; y: number }[]): MapLayout {
  const k = mapArtScale(w);
  const xs = towns.map((t) => t.x);
  const ys = towns.map((t) => t.y);
  const x0 = Math.min(...xs);
  const y0 = Math.min(...ys);
  const sx = Math.max(0.01, (w - (EDGE.left + EDGE.right) * k) / Math.max(1, Math.max(...xs) - x0));
  const sy = Math.max(0.01, (h - (EDGE.top + EDGE.bottom) * k) / Math.max(1, Math.max(...ys) - y0));
  return {
    w,
    h,
    k,
    P: (p) => ({ x: EDGE.left * k + (p.x - x0) * sx, y: EDGE.top * k + (p.y - y0) * sy }),
    units: (p) => ({ x: (p.x - EDGE.left * k) / sx + x0, y: (p.y - EDGE.top * k) / sy + y0 }),
  };
}

function pathD(X: MapLayout, p: RoundTripPuzzleData, order: readonly number[], closed: boolean): string {
  let d = "";
  order.forEach((t, i) => {
    const q = X.P(p.towns[t]!);
    d += `${i ? "L" : "M"}${q.x.toFixed(1)} ${q.y.toFixed(1)}`;
  });
  return closed && order.length > 1 ? `${d}Z` : d;
}

const edgeKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** The land and the river, painted once a size (never on a clock tick). */
const Land = memo(function Land({ puzzle, w, h }: { puzzle: RoundTripPuzzleData; w: number; h: number }) {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  useIsoLayoutEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const ratio = arcadeCanvasRatio();
    el.width = Math.round(w * ratio);
    el.height = Math.round(h * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const X = roundTripLayout(w, h, puzzle.towns);
    paintCountry(ctx, w, h, X.k);
    if (puzzle.river) paintRiver(ctx, puzzle.river.map(([x, y]) => X.P({ x, y })), w, X.k);
  }, [puzzle, w, h]);
  return <canvas ref={canvas} className="rt-land" aria-hidden="true" />;
});

/** The towns' houses, over the route. */
const Towns = memo(function Towns({ puzzle, w, h }: { puzzle: RoundTripPuzzleData; w: number; h: number }) {
  const X = roundTripLayout(w, h, puzzle.towns);
  return (
    <>
      <TownDefs />
      {puzzle.towns.map((t, i) => {
        const q = X.P(t);
        return <MarketTown key={i} x={q.x} y={q.y} k={X.k} index={i} />;
      })}
    </>
  );
});

function riverPositions(X: MapLayout, puzzle: RoundTripPuzzleData) {
  const { river } = puzzle;
  if (!river) return { toll: null, boat: null };
  const { k } = X;
  const right = X.P({ x: 0, y: riverYAt(river, X.units({ x: X.w - 33 * k, y: 0 }).x) });
  const toll = { x: X.w - 36 * k, y: right.y + 22 * k };
  const f = puzzle.ferry;
  let boat: { x: number; y: number } | null = null;
  const a = f ? puzzle.towns[f[0]]! : null;
  const b = f ? puzzle.towns[f[1]]! : null;
  if (a && b) {
    // Where the ferry's line meets the water: halve it until the side changes.
    const side = (u: number) => Math.sign(a.y + (b.y - a.y) * u - riverYAt(river, a.x + (b.x - a.x) * u));
    const s0 = side(0);
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (side(mid) === s0) lo = mid;
      else hi = mid;
    }
    const crossing = X.P({ x: a.x + (b.x - a.x) * lo, y: a.y + (b.y - a.y) * lo });
    boat = { x: crossing.x - 20 * k, y: crossing.y - 21 * k };
  }
  return { toll, boat };
}

/** The river's price at its right end, and the free ferry: its boat, and its lane until the leg is drawn. */
function RiverSigns({ X, puzzle, drawn, marks }: { X: MapLayout; puzzle: RoundTripPuzzleData; drawn: boolean; marks: MapSigns }) {
  const { toll, boat } = marks;
  if (!toll) return null;
  const { k } = X;
  const f = puzzle.ferry;
  const a = f ? puzzle.towns[f[0]]! : null;
  const b = f ? puzzle.towns[f[1]]! : null;
  return (
    <>
      <g data-rt-river="" transform={`translate(${toll.x.toFixed(1)} ${toll.y.toFixed(1)}) scale(${k})`}>
        <rect x={-25} y={-10} width={50} height={20} rx={3} fill="#21485f" />
        <text x={0} y={4.4} textAnchor="middle" fontSize={MAP_LABEL_PX / k} fontWeight={800} fill="#fff8ea">
          {`+${puzzle.tollKm ?? 20}`}
        </text>
      </g>
      {a && b && boat ? (
        <g data-rt-ferry="">
          {drawn ? null : <line x1={X.P(a).x} y1={X.P(a).y} x2={X.P(b).x} y2={X.P(b).y} stroke="#1c5468" strokeWidth={2.6 * k} strokeDasharray={`${0.1 * k} ${6 * k}`} strokeLinecap="round" />}
          <g transform={`translate(${boat.x.toFixed(1)} ${boat.y.toFixed(1)}) scale(${k})`}>
            <rect x={-11.6} y={-8} width={23.2} height={16} rx={3} fill="#1f5b6f" />
            <path d="M-9 1H9L6 5.4H-6Z M-4.8 -4.8H5.4V-0.4H-4.8Z" fill="#fff6de" />
          </g>
        </g>
      ) : null}
    </>
  );
}

export interface MapView {
  order: readonly number[];
  closed: boolean;
  /** The pen (px) and the town it heads for; null while not drawing. */
  pen?: { x: number; y: number } | null;
  next?: number | null;
  cross?: boolean;
  /** The reveal: the best loop as a gold ghost and your detour legs in blue. */
  best?: readonly number[] | null;
  tag?: { at: { x: number; y: number }; text: string } | null;
  /** roundTripRev 2: the leg the pen is drawing, priced with its tolls (km); else its plain length. */
  penKm?: number | null;
  /** The leg straight home from the open end. */
  wayHome?: boolean;
  /** Fixed map markers and the price of each drawn leg, in loop order. */
  signs?: MapSigns | null;
  /** The pen at rest beside the open end (the live map before and between drags). */
  penRests?: boolean;
}

interface MapLayer {
  X: MapLayout;
  puzzle: RoundTripPuzzleData;
  order: readonly number[];
}

/** A moving pen leaves the route, its crossings, prices and ferry alone until a town joins. */
const Route = memo(function Route({
  X, puzzle, order, closed, wayHome, best, signs, cross,
}: MapLayer & Pick<MapView, "closed" | "wayHome" | "best" | "signs" | "cross">) {
  const { towns, ferry } = puzzle;
  const { w, h, k } = X;
  const marks = signs ?? signSpots(towns.map(X.P), order, [], w, h, riverPositions(X, puzzle));
  const legs = closed ? towns.length : order.length - 1;
  const d = pathD(X, puzzle, order, closed);
  const onFerry = ferry
    ? order.some((a, i) => (i + 1 < order.length || closed) && edgeKey(a, order[(i + 1) % order.length]!) === edgeKey(ferry[0], ferry[1]))
    : false;
  const bestEdges = best ? new Set(best.map((a, i) => edgeKey(a, best[(i + 1) % best.length]!))) : null;
  const crosses = cross ? legCrossings(towns, order, closed) : [];
  const openPt = X.P(towns[order[order.length - 1]!]!);
  const home = X.P(towns[0]!);
  return (
    <>
      {best ? (
        <g data-rt-best="">
          <path d={pathD(X, puzzle, best, true)} fill="none" stroke="rgb(24 40 74 / 0.62)" strokeWidth={11} strokeLinejoin="round" />
        </g>
      ) : null}
      {wayHome ? (
        <line data-rt-way-home="" x1={openPt.x} y1={openPt.y} x2={home.x} y2={home.y} stroke="#1f4358" strokeWidth={2.5 * k} strokeDasharray={`${6.4 * k} ${5.2 * k}`} />
      ) : null}
      {legs > 0 ? (
        <g data-rt-loop="" fill="none" strokeLinejoin="round" strokeLinecap="round">
          <path d={d} stroke="rgb(60 24 10 / 0.35)" strokeWidth={7 * k} transform={`translate(${1.6 * k} ${1.8 * k})`} />
          <path d={d} stroke="#9c3618" strokeWidth={6.2 * k} />
          <path d={d} stroke="#d65c2c" strokeWidth={3.8 * k} />
          <path d={d} stroke="#ffd796" strokeWidth={1.7 * k} strokeDasharray={`${4.2 * k} ${3.4 * k}`} strokeLinecap="butt" />
          {bestEdges
            ? order.map((a, i) => {
                const b = order[(i + 1) % order.length]!;
                if (!closed && i + 1 >= order.length) return null;
                if (bestEdges.has(edgeKey(a, b))) return null;
                const p = X.P(towns[a]!);
                const q = X.P(towns[b]!);
                return <line key={i} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="#2456c8" strokeWidth={4.6} data-rt-detour="" />;
              })
            : null}
        </g>
      ) : null}
      {best ? <path d={pathD(X, puzzle, best, true)} fill="none" stroke="#ffd84f" strokeWidth={2.6} strokeLinejoin="round" strokeDasharray="6 5" /> : null}
      <Towns puzzle={puzzle} w={w} h={h} />
      <RiverSigns X={X} puzzle={puzzle} drawn={onFerry} marks={marks} />
      {crosses.map((c, i) => {
        const p = X.P(c);
        return (
          <g key={i} data-rt-cross="">
            <circle cx={p.x} cy={p.y} r={12 * k} fill="none" stroke="#fff2f0" strokeWidth={4.6 * k} />
            <circle cx={p.x} cy={p.y} r={12 * k} fill="none" stroke={RED} strokeWidth={2.6 * k} />
          </g>
        );
      })}
      {marks.prices.map(({ x, y, post }, i) => post ? (
        <line key={i} data-rt-leg-post="" x1={post.x} y1={post.y} x2={x} y2={y} stroke="#9a5a36" strokeWidth={1.6} />
      ) : null)}
      {marks.prices.map((sign, i) => <LegSign key={i} {...sign} />)}
    </>
  );
});

/** The highlighted ring can change independently of the distance to it. */
const TownMarks = memo(function TownMarks({ X, puzzle, order, next }: MapLayer & Pick<MapView, "next">) {
  const { k } = X;
  const { towns } = puzzle;
  return (
    <>
      {towns.map((t, i) => {
        const q = X.P(t);
        const at = order.indexOf(i);
        return (
          <g key={i} data-town={i} data-joined={at >= 0 ? "" : undefined}>
            <circle cx={q.x} cy={q.y} r={next === i ? REACH + 3 : 10} fill="none" stroke={next === i ? "#fff6de" : "none"} strokeWidth={2.4} data-rt-reach={next === i ? "" : undefined} />
            {at >= 0 && k > 0.6 ? <TownBadge x={q.x} y={q.y} k={k} text={at === 0 ? "S" : String(at)} /> : null}
          </g>
        );
      })}
    </>
  );
});

/** The map with a loop on it, in w × h px (the stage, the reveal, the intro and the tile scene draw it). */
export function RoundTripMap({
  puzzle,
  view,
  w,
  h,
  uid,
  label,
  svgRef,
  handlers,
  legend,
}: {
  puzzle: RoundTripPuzzleData;
  view: MapView;
  w: number;
  h: number;
  uid: string;
  label: string;
  svgRef?: React.Ref<SVGSVGElement>;
  handlers?: React.SVGProps<SVGSVGElement>;
  legend?: boolean;
}) {
  const mapH = h - (legend ? 26 : 0);
  const X = useMemo(() => roundTripLayout(w, mapH, puzzle.towns), [w, mapH, puzzle.towns]);
  const { k } = X;
  const { towns } = puzzle;
  const n = towns.length;
  const order = view.order;
  const legs = view.closed ? n : order.length - 1;
  const openPt = X.P(towns[order[order.length - 1]!]!);
  const minPx = useMemo(() => minTownPx(puzzle, X).toFixed(1), [puzzle, X]);
  const pen = view.pen ?? null;
  // In play, swapping SVG subtrees on every press also wakes the controls'
  // child-list observer. Keep both pen positions mounted while the loop is open.
  const tip = pen ?? openPt;
  const rest = view.penRests && !view.closed ? { x: openPt.x + PEN_REST.x * k, y: openPt.y + PEN_REST.y * k } : null;
  return (
    <div className="rt-frame" data-rt-frame={uid}>
      <div className="rt-map" style={{ width: w, height: mapH }}>
        <Land puzzle={puzzle} w={w} h={mapH} />
        <svg
          ref={svgRef}
          viewBox={`0 0 ${w} ${mapH}`}
          width={w}
          height={mapH}
          role="img"
          aria-label={label}
          className="rt-svg"
          data-rt-map=""
          data-legs={legs}
          data-closed={view.closed ? "" : undefined}
          data-minpx={minPx}
          {...handlers}
        >
          <Route
            X={X}
            puzzle={puzzle}
            order={order}
            closed={view.closed}
            wayHome={view.wayHome ?? false}
            best={view.best ?? null}
            signs={view.signs ?? null}
            cross={view.cross ?? false}
          />
          {rest ? (
            <g data-rt-needle="" display={pen ? "none" : undefined}>
              <line x1={openPt.x} y1={openPt.y} x2={rest.x} y2={rest.y} stroke="#8a2f16" strokeWidth={2 * k} />
              <PenStar x={rest.x} y={rest.y} />
            </g>
          ) : null}
          <TownMarks X={X} puzzle={puzzle} order={order} next={view.next ?? null} />
          {view.tag ? (
            <g data-rt-tag="">
              <rect x={X.P(view.tag.at).x - 28} y={X.P(view.tag.at).y - 11} width={56} height={22} rx={3} fill="#2456c8" stroke="#fff6de" strokeWidth={1.4} />
              <text x={X.P(view.tag.at).x} y={X.P(view.tag.at).y + 4.5} textAnchor="middle" fontSize={13} fontWeight={800} fill="#ffffff">
                {view.tag.text}
              </text>
            </g>
          ) : null}
          {pen || rest ? (
            <g data-rt-pen="" pointerEvents="none" display={pen ? undefined : "none"}>
              <line x1={openPt.x} y1={openPt.y} x2={tip.x} y2={tip.y} stroke="#8a2f16" strokeWidth={2.6} strokeLinecap="round" data-rt-band="" />
              <PenStar x={tip.x} y={tip.y} />
              <g transform={`translate(${Math.max(34, Math.min(w - 34, tip.x))} ${Math.max(14, tip.y - 24)})`}>
                <rect x={-31} y={-10.5} width={62} height={21} rx={3} fill="#fdf6df" stroke="#9a5a36" strokeWidth={1} />
                <text x={0} y={4.4} textAnchor="middle" fontSize={13} fontWeight={800} fill="#14213a" data-rt-leg="">
                  {`+${Math.round(view.penKm ?? 0)} km`}
                </text>
              </g>
            </g>
          ) : null}
        </svg>
      </div>
      {legend ? <Legend w={w} /> : null}
    </div>
  );
}

function Legend({ w }: { w: number }) {
  const items: [string, string, string][] = [
    ["Best loop", "#ffd84f", "6 4"],
    ["Your loop", "#d65c2c", ""],
    ["Your detour", "#5b86ee", ""],
  ];
  const step = Math.min(118, (w - 16) / 3);
  const x0 = (w - step * 3) / 2 + 6;
  return (
    <svg data-rt-legend="" width={w} height={26} viewBox={`0 0 ${w} 26`} aria-hidden="true">
      {items.map(([t, col, dash], i) => {
        const x = x0 + i * step;
        return (
          <g key={t}>
            <line x1={x} y1={15} x2={x + 18} y2={15} stroke={col} strokeWidth={4} strokeDasharray={dash || undefined} />
            <text x={x + 24} y={19} fontSize={MAP_LABEL_PX} fontWeight={700} fill="#d9e4f5">
              {t}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The closest two towns on the board (px), for the drawing checks. */
function minTownPx(p: RoundTripPuzzleData, X: MapLayout): number {
  let mn = Infinity;
  const at = p.towns.map(X.P);
  for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) mn = Math.min(mn, Math.hypot(at[i]!.x - at[j]!.x, at[i]!.y - at[j]!.y));
  return mn;
}

/* -------------------------------------------------------------------------- */
/*  The stage                                                                  */
/* -------------------------------------------------------------------------- */

/** The wooden frame round the map (the signed look: one flat brown). */
function paintWood(ctx: CanvasRenderingContext2D, { w, h, head }: SceneSize): void {
  ctx.fillStyle = "#45231b"; /* design-lint-ignore: game art */
  ctx.fillRect(0, head, w, h - head);
}

/** Decodes a stored log for display (the stored score is the server's). */
function replayFor(puzzle: RoundTripPuzzleData, answer: string | null) {
  return roundTripReplayOf(puzzle, roundTripEventsOf(puzzle, answer ?? ""));
}

/**
 * Immediately after a fast stroke, the browser can send both touch events to
 * Undo or Clear but drop the click. For a stationary tap, replace only that
 * compatibility click. Leave swipes, mouse clicks and key presses to the browser.
 */
function useTripButtons() {
  const root = useRef<HTMLDivElement | null>(null);
  useIsoLayoutEffect(() => {
    const stage = root.current;
    const dock = stage?.querySelector<HTMLElement>("[data-lb-controls]");
    if (!stage || !dock) return;
    let pressed: HTMLButtonElement | null = null;
    const start = (e: TouchEvent) => {
      const button = e.target instanceof Element ? e.target.closest("button") : null;
      pressed = e.touches.length === 1 && button && dock.contains(button) && !button.disabled ? button : null;
    };
    const cancel = () => { pressed = null; };
    const end = (e: TouchEvent) => {
      const button = pressed;
      cancel();
      const at = e.changedTouches[0];
      if (!button || button.disabled || !at || e.touches.length || e.defaultPrevented || !e.cancelable) return;
      if (!button.contains(document.elementFromPoint(at.clientX, at.clientY))) return;
      e.preventDefault();
      button.click();
    };
    // A second finger on the map also cancels a press on the controls.
    stage.addEventListener("touchstart", start, { passive: true, capture: true });
    dock.addEventListener("touchmove", cancel, { passive: true });
    dock.addEventListener("touchcancel", cancel);
    dock.addEventListener("touchend", end, { passive: false });
    return () => {
      stage.removeEventListener("touchstart", start, true);
      dock.removeEventListener("touchmove", cancel);
      dock.removeEventListener("touchcancel", cancel);
      dock.removeEventListener("touchend", end);
    };
  }, []);
  return root;
}

type PenPosition = { x: number; y: number } | null;
type PenRef = React.RefObject<((p: PenPosition) => void) | null>;

/** A pointer sample only needs to redraw the map. Joining a town still updates the whole stage. */
function LiveMap({
  penRef, viewAt, ...props
}: Omit<React.ComponentProps<typeof RoundTripMap>, "view"> & {
  penRef: PenRef;
  viewAt: (at: PenPosition) => MapView;
}) {
  const [pen, setPen] = useState<PenPosition>(null);
  useImperativeHandle(penRef, () => setPen, []);
  return <RoundTripMap {...props} view={viewAt(pen)} />;
}

function Stage({ puzzle, stateKey, phaseStartedAt, roundNow, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: RoundTripPuzzleData | null = puzzle.type === "roundtrip" ? puzzle : null;
  const [events, setEvents] = useStageState<RoundTripEvent[]>(stateKey ?? "roundtrip", "roundTripLog", () => []);
  const sent = useRef(false);
  // The log as last written (pointer moves can arrive before React re-renders with it).
  const logRef = useRef(events);
  logRef.current = events;
  const clock = () => Math.max(0, Math.round((roundNow ? roundNow() : serverNow()) - phaseStartedAt));
  const replay = useMemo(() => (data ? roundTripReplayOf(data, events) : null), [data, events]);
  const costs = useMemo(() => (data ? roundTripCosts(data) : null), [data]);

  // The layout effect runs before paint. Give the frame its full space immediately,
  // but wait for the actual dimensions before drawing the fields and towns.
  const rootRef = useTripButtons();
  const boardRef = useRef<HTMLDivElement | null>(null);
  const [space, setSpace] = useState({ w: 0, h: 0 });
  useIsoLayoutEffect(() => {
    const box = boardRef.current;
    if (!box) return;
    const measure = () => {
      const { clientWidth: w, clientHeight: h } = box;
      if (w > 0 && h > 0) setSpace((s) => (s.w === w && s.h === h ? s : { w, h }));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    return () => ro.disconnect();
  }, []);

  const send = (log: RoundTripEvent[]) => {
    if (sent.current) return;
    sent.current = true;
    onSubmit(encodeRoundTrip(log));
  };
  useEffect(() => {
    if (locked) send(logRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locked]);

  // The signed finish (Dec 2026, logicB/roundTripEnd.tsx), drawn over this map.
  const end = useRoundEnd("roundtrip")?.outcome.result;
  const shown = useRef<TripEnd | null>(null);
  const finish = useMemo(() => roundTripFinish(() => shown.current), []);
  useEffect(() => {
    if (end) soundCue(end === "win" ? "roundtrip.win" : "roundtrip.loss");
  }, [end]);

  // The drag: the pen in board px (null while no finger is down).
  const svgRef = useRef<SVGSVGElement | null>(null);
  const drag = useRef<{ x0: number; y0: number; moved: number } | null>(null);
  const penRef: PenRef = useRef(null);
  const setPen = (at: PenPosition) => penRef.current?.(at);

  const n = data?.towns.length ?? 0;
  const order = replay?.order ?? [0];
  const closed = replay?.closed ?? false;
  const agreed = usesRoundTripAgreed(data);
  // roundTripRev 2: Undo or Clear on a closed loop warns first and acts on the second press.
  const [armed, setArmed] = useState<"undo" | "clear" | null>(null);
  const lenKm = costs ? (closed ? loopLengthKm(costs, order) : pathLengthKm(costs, order)) : 0;
  /** The leg home, tolls in: nothing left once the loop is closed. */
  const homeKm = costs && !closed ? costs[order[order.length - 1]!]![0]! : 0;

  // Z / Backspace undo a leg, R clears, F finishes a closed loop (desktop); the handlers are set below once the map is known.
  const keysRef = useRef<{ undo: () => void; clear: () => void; finish: () => void } | null>(null);
  useGameKeys((kind, key, event) => {
    const used = key === "z" || key === "Backspace" || key === "r" || (key === "f" && agreed);
    if (!used || kind !== "down" || event.repeat) return used;
    if (key === "f") keysRef.current?.finish();
    else if (key === "r") keysRef.current?.clear();
    else keysRef.current?.undo();
    return true;
  });
  const { w, h } = space;
  const map = useMemo(() => {
    if (!data || !replay || !costs) return null;
    const X = roundTripLayout(w, h, data.towns);
    const { order, closed } = replay;
    const towns = data.towns.map(X.P);
    const prices = order.slice(0, closed ? n : -1).map((a, i) => km(costs[a]![order[(i + 1) % n]!]!));
    const signs = signSpots(towns, order, prices, w, h, riverPositions(X, data));
    const trip: TripEnd = {
      towns,
      w,
      h,
      order,
      closed,
      signs: signs.prices,
      river: Boolean(data.river),
    };
    return { X, trip, signs };
  }, [data, replay, costs, n, w, h]);
  if (!data || !replay || !costs || !map) return null;
  const { X, trip } = map;
  shown.current = trip;
  /** Input is open; the pen also needs an open loop. */
  const playing = !locked && !sent.current && !end;
  const active = playing && !closed;

  const toBoard = (clientX: number, clientY: number): { x: number; y: number } | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const r = svg.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    return { x: ((clientX - r.left) / r.width) * w, y: ((clientY - r.top) / r.height) * h };
  };
  const townPx = (i: number) => X.P(data.towns[i]!);
  /** The town the pen is in reach of that the loop can take next: an unjoined town, or Start when all are joined. */
  const reachable = (p: { x: number; y: number }, within: number, current: readonly number[]): number | null => {
    let best: number | null = null;
    let bestD = within;
    const all = current.length === n;
    for (let i = 0; i < n; i++) {
      if (i === 0 ? !all : current.includes(i)) continue;
      const q = townPx(i);
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d <= bestD) {
        bestD = d;
        best = i;
      }
    }
    return best;
  };

  const append = (e: RoundTripEvent) => {
    const next = [...logRef.current, e];
    logRef.current = next;
    setEvents(next);
    onDraftAnswer?.(encodeRoundTrip(next));
    return next;
  };

  const track = (finger: { x: number; y: number }, current: RoundTripEvent[]): RoundTripEvent[] => {
    const d = drag.current;
    if (!d) return current;
    d.moved = Math.max(d.moved, Math.hypot(finger.x - d.x0, finger.y - d.y0));
    const lift = PEN_LIFT * Math.min(1, d.moved / LIFT_EASE);
    const p = { x: finger.x, y: finger.y - lift };
    setPen(p);
    let log = current;
    // Join every town the pen is in reach of (passing over a town joins it, as the design says).
    for (let guard = 0; guard < n + 1; guard++) {
      const r = roundTripReplayOf(data, log);
      if (r.closed) break;
      const town = reachable(p, REACH, r.order);
      if (town === null) break;
      const t = Math.max(clock(), log[log.length - 1]?.t ?? 0);
      log = [...log, { k: "join", town, t }];
      if (town === 0) {
        logRef.current = log;
        setEvents(log);
        soundCue("roundtrip.close");
        drag.current = null;
        setPen(null);
        // roundTripRev 2: the round waits for Finish (or the clock), so the draft holds the closed loop meanwhile.
        if (agreed) onDraftAnswer?.(encodeRoundTrip(log));
        else send(log);
        return log;
      }
      soundCue("roundtrip.join");
    }
    if (log !== current) {
      logRef.current = log;
      setEvents(log);
      onDraftAnswer?.(encodeRoundTrip(log));
    }
    return log;
  };

  const handlers: React.SVGProps<SVGSVGElement> = active
    ? {
        style: { touchAction: "none", overscrollBehavior: "none" },
        onPointerDown: (event) => {
          const at = toBoard(event.clientX, event.clientY);
          if (!at) return;
          event.preventDefault();
          try {
            event.currentTarget.setPointerCapture(event.pointerId);
          } catch {
            // Capture is a nicety; moves still arrive without it.
          }
          drag.current = { x0: at.x, y0: at.y, moved: 0 };
          setPen(at);
        },
        onPointerMove: (event) => {
          if (!drag.current) return;
          const at = toBoard(event.clientX, event.clientY);
          if (at) track(at, logRef.current);
        },
        onPointerUp: () => {
          drag.current = null;
          setPen(null);
        },
        onPointerCancel: () => {
          drag.current = null;
          setPen(null);
        },
      }
    : {};

  const canUndo = (agreed ? playing : active) && order.length > 1;
  const canClear = canUndo;
  /** On a closed loop the first press only warns: a new close takes a new speed time. */
  const warned = (what: "undo" | "clear") => {
    if (!closed || armed === what) {
      setArmed(null);
      return true;
    }
    setArmed(what);
    return false;
  };
  const undo = () => {
    if (!canUndo || !warned("undo")) return;
    soundCue("roundtrip.undo");
    append({ k: "undo", t: Math.max(clock(), logRef.current[logRef.current.length - 1]?.t ?? 0) });
  };
  const clear = () => {
    if (!canClear || !warned("clear")) return;
    soundCue("roundtrip.clear");
    append({ k: "clear", t: Math.max(clock(), logRef.current[logRef.current.length - 1]?.t ?? 0) });
  };
  const canFinish = agreed && playing && closed;
  const finishRound = () => {
    if (!canFinish) return;
    const last = logRef.current[logRef.current.length - 1]?.t ?? 0;
    const log: RoundTripEvent[] = [...logRef.current, { k: "finish", t: Math.max(clock(), last) }];
    logRef.current = log;
    setEvents(log);
    send(log);
  };
  keysRef.current = { undo, clear, finish: finishRound };

  const viewAt = (pen: PenPosition): MapView => {
    const next = pen ? reachable(pen, REACH * 2.2, order) : null;
    /** The live leg's price: the real leg once the pen is near a town, else as the pen draws it; tolls in both. */
    const penKmOf = (at: { x: number; y: number }): number => {
      const from = order[order.length - 1]!;
      if (next !== null) return costs[from]![next]!;
      return penLegCostKm(data, from, X.units(at));
    };
    return {
      order,
      closed,
      pen: pen && !end ? pen : null,
      ...(pen ? { penKm: penKmOf(pen) } : {}),
      wayHome: !closed && order.length > 1,
      next,
      // Crossed legs are never in the best loop on a flat map; with the Expert tolls they can be, so no ring there.
      // roundTripRev 2 rings them at every level, as something to look at again and never as a promise of a saving.
      cross: agreed || !data.river,
      signs: map.signs,
      penRests: true,
    };
  };
  const again = armed && closed && playing ? armed : null;
  return (
    <LbStage
      data-game-controls="actions"
      game="roundtrip"
      count={
        again ? (
          `Press ${again === "undo" ? "Undo" : "Clear"} again: your speed time is lost`
        ) : (
          <>
            <span>{`${km(lenKm)}\u2009km`}</span>
            <span>{`Return +${km(homeKm)}\u2009km`}</span>
          </>
        )
      }
      scene={paintWood}
      finish={finish}
      rootRef={rootRef}
      boardRef={boardRef}
      cols={3}
      rows={4}
      top={37}
      fill
      attrs={{ "data-round-trip-stage": "", "data-rt-end": end }}
      controls={
        <>
          <LbButton disabled={!canUndo} on={again === "undo"} onPress={undo}>Undo</LbButton>
          <LbButton disabled={!canClear} on={again === "clear"} onPress={clear}>Clear</LbButton>
          {agreed ? <LbButton disabled={!canFinish} on={canFinish && !again} onPress={finishRound}>Finish</LbButton> : null}
        </>
      }
    >
      <div ref={boardRef} className="rt-live">
        {w > 0 && h > 0 ? (
          <LiveMap
            puzzle={data}
            penRef={penRef}
            viewAt={viewAt}
            w={w}
            h={h}
            uid="live"
            label={`Map of ${n} towns`}
            svgRef={svgRef}
            handlers={handlers}
          />
        ) : null}
      </div>
    </LbStage>
  );
}

/* -------------------------------------------------------------------------- */
/*  Reveal, intro, finish                                                      */
/* -------------------------------------------------------------------------- */

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "roundtrip") return null;
  const r = replayFor(puzzle, myAnswer);
  const C = roundTripCosts(puzzle);
  const n = puzzle.towns.length;
  const best = puzzle.solution && puzzle.solution.length === n ? puzzle.solution : null;
  const len = r.closed ? loopLengthKm(C, r.order) : pathLengthKm(C, r.order);
  // The detour tag: the first leg of yours not in the best loop, "+N km" (your loop less the best).
  let tag: MapView["tag"] = null;
  if (best && r.closed && len > puzzle.bestKm + 1e-6) {
    const edges = new Set(best.map((a, i) => edgeKey(a, best[(i + 1) % n]!)));
    for (let i = 0; i < n; i++) {
      const a = r.order[i]!;
      const b = r.order[(i + 1) % n]!;
      if (!edges.has(edgeKey(a, b))) {
        const ta = puzzle.towns[a]!;
        const tb = puzzle.towns[b]!;
        tag = { at: { x: (ta.x + tb.x) / 2, y: (ta.y + tb.y) / 2 }, text: `+${km(len - puzzle.bestKm)} km` };
        break;
      }
    }
  }
  return (
    <div data-round-trip-reveal="" className="rt-reveal">
      <p className="rt-reveal-line">
        <span>{r.closed ? `Yours ${km(len)} km` : `${r.order.length} of ${n} towns, loop open`}</span>
        <span className="rt-reveal-best">{`Best ${km(puzzle.bestKm)} km`}</span>
      </p>
      <RoundTripMap
        puzzle={puzzle}
        view={{ order: r.order, closed: r.closed, best, tag }}
        w={320}
        h={420}
        uid="reveal"
        label={r.closed ? "Your loop over the best loop" : "Your open loop and the best loop"}
        legend
      />
    </div>
  );
}

const INTRO = dealRoundTrip(ROUND_TRIP_INTRO_SEED, "normal");

/** The intro's still: the example map with its best loop drawn as a line of light. */
export function RoundTripIntroExample() {
  return (
    <div className="rt-intro" data-round-trip-intro="">
      <RoundTripMap puzzle={INTRO} view={{ order: INTRO.solution ?? [0], closed: true }} w={170} h={220} uid="intro" label="Example: one loop through every town" />
    </div>
  );
}

/** Stage 12's puzzle finish: towns joined, from the stage's draft or the stored log (display only). */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "roundtrip") return null;
  const r = replayFor(puzzle, answer);
  const n = puzzle.towns.length;
  return count(r.closed ? n : r.order.length, n, "towns joined", { one: "town joined" });
}

export const roundTripPuzzle: PuzzleDefinition = {
  key: "roundtrip",
  name: gameDisplayName("roundtrip"),
  category: "logic",
  timeLimitMs: 75_000,
  revealMs: 8000,
  // The room's deal is the server's (generate.server.ts); this one is the intro's fixed example.
  generate: () => ({ ...INTRO, type: "roundtrip" }) satisfies RoundTripPuzzleData,
  check: (answer, puzzle) => puzzle.type === "roundtrip" && answer.startsWith(ROUND_TRIP_LOG_PREFIX) && replayFor(puzzle, answer).closed,
  revealHeading: "The best loop",
  introLine: (puzzle) => (puzzle.type === "roundtrip" ? `${puzzle.towns.length} towns${roundTripLevelOf(puzzle) === "expert" ? ", a river and a free ferry" : ""}` : null),
  IntroExample: RoundTripIntroExample,
  Stage,
  Reveal,
  achieved,
  roundEnd: puzzleRoundEnd({
    finishMs: ROUND_TRIP_FINISH_MS,
    Box: SignpostBox,
    // The signed line: a closed loop has a leg for every stored town. Legs left over on a loss are not stored, so the reveal's line stands.
    line: ({ extra: { closed, towns } }) => (closed === true && typeof towns === "number" ? `${capital(countWord(towns))} legs back to start.` : null),
  }),
};
