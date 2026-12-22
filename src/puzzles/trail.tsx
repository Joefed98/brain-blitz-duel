import { useLogicCounter } from "./useLogicCounter";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";

import { devDiagnosticsOn } from "@/lib/arcade/diagnostics";
import { Button } from "@/components/ui/button";
import { useGameColumnLayout } from "@/components/puzzles/gameColumn";
import { PolishStyle } from "@/components/puzzles/numberPolish";
import { soundCue } from "@/lib/fx/soundCues";
import { gameFx } from "@/lib/fx/kit";

/** A major scale (semitones): each step's note climbs it, wrapping every octave (the Logic overhaul, 15 Nov 2026). */
const STEP_SCALE = [0, 2, 4, 5, 7, 9, 11];
export function trailStepRate(step: number): number {
  return 2 ** (STEP_SCALE[(Math.max(1, step) - 1) % STEP_SCALE.length]! / 12);
}
import { trCanStep, trComplete, trCrossingsUsed, trCorrectPrefix, trCorrectTiles, trCountSolutions, trDecode, trDragPath, trEncode, trRules, trSide, trTapPath, trUndoPlayer, trSlots, TR_SIZE, type TrailRules } from "@/lib/duel/trail";
import { useGameKeys } from "@/lib/desktop";
import { useStageState } from "@/lib/duel/stageState";
import { TRAIL_TIME_MS, type TrailPuzzleData } from "@/lib/duel/types";
import { playCorrect } from "@/lib/sound";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";
import { useBeforePaint } from "@/components/puzzles/useBeforePaint";
import "@/polish-logic/trail-redesign.css";
import { useBoardFinish } from "@/components/frame/PuzzleFrame";
import { BOARD_FINISH_REDUCED_MS } from "@/lib/frame/puzzleFrame";
import { useInFrame } from "@/components/puzzles/batchP/LiveSummary";
import { useStageGoal } from "@/components/duel/GameFrame";
import { LogicReveal, extraCount } from "./logic2Reveal";

const NO_TOUCH: CSSProperties = {
  touchAction: "none",
  overscrollBehavior: "none",
  userSelect: "none",
  WebkitUserSelect: "none",
};
const GAP = 3;

/* The play column's spacers (the board centred between the count and the controls). The look is the Logic redesign's,
   src/polish-logic/trail-redesign.css. */
const TR_CSS = `
.game-column [data-polish="trail"] > .tr-spacer { flex: 1 1 0 !important; min-height: 0; margin: 0 !important; }
`;

/** Stage 12 F3: the glow's run reaches the end of the path by about this long after the solve (ms). */
export const TRAIL_RUN_MS = 1100;

/** The board's own finish (the Logic redesign, 14 Dec 2026): how long the win's crown and the loss's break take (ms). */
export const TRAIL_WIN_MS = 900;
export const TRAIL_LOSS_MS = 1000;

/** A capsule from a to b (cell-centre coordinates), drawn as a rect rotated about a. */
function Capsule({ a, b, width, className, delay }: { a: { x: number; y: number }; b: { x: number; y: number }; width: number; className: string; delay?: number | undefined }) {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  return (
    <g transform={`translate(${a.x} ${a.y}) rotate(${angle})`}>
      <rect className={className} x={-width / 2} y={-width / 2} width={len + width} height={width} rx={width / 2} style={delay !== undefined ? ({ ["--trl-delay" as string]: `${Math.round(delay)}ms` } as CSSProperties) : undefined} />
    </g>
  );
}

/** trailRev 1: each region's letter and tint. */
const REGION_NAMES = ["A", "B", "C", "D"];
const REGION_TINTS = ["var(--jz-cyan)", "var(--jz-gold)", "var(--jz-rarity-elite)", "var(--jz-level-hard)"];

/** trailRev 1: the crossings used and needed, a chip a region: green when exact, red when over. A drag about to cross shows the count it would make. */
function CrossingCounts({ rules, path, preview, width }: { rules: TrailRules; path: readonly number[]; preview?: { from: number; to: number } | null; width?: number }) {
  const used = trCrossingsUsed(rules, path);
  return (
    <div data-trail-crossings="" className="flex shrink-0 justify-center gap-2" style={{ width }}>
      {rules.crossings.map((need, r) => {
        const next = preview && (preview.from === r || preview.to === r);
        const now = used[r]! + (next ? 1 : 0);
        const tone = need < 0 ? "var(--jz-text)" : now > need ? "var(--jz-loss)" : now === need ? "var(--jz-win)" : "var(--jz-text)";
        return (
          <span
            key={r}
            data-region={r}
            data-state={need < 0 ? "hidden" : now > need ? "over" : now === need ? "met" : "short"}
            data-preview={next ? "" : undefined}
            aria-label={`Region ${REGION_NAMES[r]}: ${now} of ${need < 0 ? "an unknown number of" : need} crossings${next ? " if you cross here" : ""}`}
            className="flex h-8 items-center gap-1.5 rounded-md px-2 text-sm font-bold tabular-nums"
            style={{ background: "var(--jz-surface)", color: tone, boxShadow: `inset 0 0 0 ${next ? 2 : 1}px ${next ? "var(--jz-white)" : "var(--jz-line)"}` }}
          >
            <i aria-hidden className="block h-3.5 w-3.5 rounded-sm" style={{ background: REGION_TINTS[r] }} />
            {now}/{need < 0 ? "?" : need}
          </span>
        );
      })}
    </div>
  );
}

/** A stone's tone: dim basalt, a fixed number's cream, lit by the path, or (reveal) a step off the solution. */
type Tone = "basalt" | "given" | "lit" | "wrong";

export function Grid({
  size,
  givens,
  path,
  cell,
  marks,
  endCell,
  gap = GAP,
  glow = false,
  animate = true,
  cellH = cell,
  ghosts,
  finish = null,
  route = null,
  rules,
}: {
  size: number;
  givens: readonly (number | null)[];
  path: readonly number[];
  cell: number;
  /** Reveal: solution cell at each numbered step. */
  marks?: readonly number[] | undefined;
  /** Kept for callers from before the redesign (the kit's shake now runs on the square itself). */
  shakeCell?: number | null;
  endCell?: number | undefined;
  gap?: number;
  /** Completion: the glow runs along the path from 1 to the end, turning it gold. */
  glow?: boolean;
  animate?: boolean;
  /** The Logic overhaul (15 Nov 2026): cells may be taller than wide, so the board fills the phone's height. */
  cellH?: number;
  /** Reveal: the solution's path; squares the player's path didn't reach show its number faintly in a dashed ring. */
  ghosts?: readonly number[] | undefined;
  /** The finish on the board: "win" turns the path and its stones gold; "loss" rings the break red. */
  finish?: "win" | "loss" | null;
  /** A loss: the right route (the whole solution), drawn faint from where the player's path went off it. */
  route?: readonly number[] | null;
  /** trailRev 1: the regions, tinted with a dashed line between them, and a white dot at each crossing. */
  rules?: TrailRules | undefined;
}) {
  const ghostOf = new Map<number, number>();
  ghosts?.forEach((c, i) => ghostOf.set(c, i + 1));
  const stepOf = new Map<number, number>();
  path.forEach((c, i) => { if (c >= 0) stepOf.set(c, i + 1); });
  const end = endCell ?? path[path.length - 1];
  const centre = (c: number) => ({
    x: (c % size) * (cell + gap) + cell / 2,
    y: Math.floor(c / size) * (cellH + gap) + cellH / 2,
  });
  const span = size * cell + (size - 1) * gap;
  const spanH = size * cellH + (size - 1) * gap;
  const segments = path.slice(1).flatMap((c, i) => {
    const previous = path[i];
    return previous === undefined || previous < 0 || c < 0 ? [] : [{ from: previous, to: c, i }];
  });
  // The path from 1 (unbroken) glows; a stretch already fixed further on (two fixed numbers side by side, or squares
  // filled past a gap) is drawn faint until the path reaches it.
  let reach = 0;
  while (reach < path.length && path[reach]! >= 0) reach++;
  const joined = segments.filter((s) => s.i + 1 < reach);
  const loose = segments.filter((s) => s.i + 1 >= reach);
  const win = finish === "win";
  const loss = finish === "loss";
  const draw = animate && !win ? "trl-seg trl-draw" : "trl-seg";
  const disc = cell < 34 ? 0.9 : 0.74;
  const discPx = Math.round(Math.min(cell, cellH) * disc);
  // The Logic overhaul (15 Nov 2026): bigger, bolder numbers.
  const font = Math.max(13, Math.round(cell * 0.44));
  const short = Math.min(cell, cellH);
  // The glow's run: each segment's start, so the whole path is gold by TRAIL_RUN_MS.
  const runStep = segments.length > 0 ? Math.min(45, TRAIL_RUN_MS / segments.length) : 0;
  const toneOf = (c: number): Tone => {
    const g = givens[c];
    const step = stepOf.get(c);
    if (g != null) return "given";
    if (step === undefined) return "basalt";
    return marks !== undefined && marks[step - 1] !== c ? "wrong" : "lit";
  };
  const onPath = (c: number) => {
    const g = givens[c];
    return g != null ? path[g - 1] === c : stepOf.has(c);
  };
  // The right route on a loss: from the last square the player had right (the whole solution when none).
  const routeFrom = (() => {
    if (!route || !route.length) return -1;
    let k = 0;
    while (k < route.length && path[k] === route[k]) k++;
    return Math.max(0, k - 1);
  })();
  const routeSteps = route && routeFrom >= 0 ? route.slice(routeFrom) : [];
  const routeOf = new Map<number, number>();
  routeSteps.forEach((c, i) => routeOf.set(c, routeFrom + i + 1));
  const layer: CSSProperties = { display: "grid", gridTemplateColumns: `repeat(${size}, ${cell}px)`, gap };
  const pts = (cells: readonly number[]) => cells.map((c, i) => `${i ? "L" : "M"}${centre(c).x} ${centre(c).y}`).join("");
  const endAt = end !== undefined && end >= 0 && marks === undefined ? centre(end) : null;
  const ringW = (cell - 2 * Math.round(cell * 0.07));
  const ringH = (cellH - 2 * Math.round(cell * 0.07));
  const ring = (at: { x: number; y: number }, grow: number, className: string, width: number) => (
    <rect className={className} x={at.x - ringW / 2 - grow} y={at.y - ringH / 2 - grow} width={ringW + 2 * grow} height={ringH + 2 * grow} rx={short * 0.22 + grow} strokeWidth={width} />
  );
  const rays = (at: { x: number; y: number }, className: string) =>
    Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2 + 0.3;
      const r1 = short * 0.5;
      const r2 = short * (i % 2 ? 0.6 : 0.68);
      return <line key={i} className={className} x1={at.x + Math.cos(a) * r1} y1={at.y + Math.sin(a) * r1} x2={at.x + Math.cos(a) * r2} y2={at.y + Math.sin(a) * r2} strokeWidth={2.4} />;
    });
  const borders = rules
    ? givens.flatMap((_, c) => {
        const x = (c % size) * (cell + gap);
        const y = Math.floor(c / size) * (cellH + gap);
        const right = c % size < size - 1 && rules.regions[c] !== rules.regions[c + 1] ? [{ x1: x + cell + gap / 2, y1: y - gap / 2, x2: x + cell + gap / 2, y2: y + cellH + gap / 2 }] : [];
        const below = c + size < givens.length && rules.regions[c] !== rules.regions[c + size] ? [{ x1: x - gap / 2, y1: y + cellH + gap / 2, x2: x + cell + gap / 2, y2: y + cellH + gap / 2 }] : [];
        return [...right, ...below];
      })
    : [];
  const crossed = rules ? segments.filter((s) => rules.regions[s.from] !== rules.regions[s.to]) : [];
  const last = joined.length ? joined[joined.length - 1]!.to : end;
  return (
    <div
      className={`relative trl-board${glow ? " tr-lit" : ""}`}
      data-logic2="trail"
      data-trail-look=""
      data-trail-finish={finish ?? undefined}
      data-trail-run={glow ? "" : undefined}
      style={{ width: span, height: spanH }}
    >
      <PolishStyle id="trail" css={TR_CSS} />
      <div aria-hidden className="pointer-events-none absolute inset-0" style={layer}>
        {givens.map((_, c) => {
          const tone = toneOf(c);
          const gold = win && onPath(c);
          const step = stepOf.get(c) ?? (givens[c] ?? 0);
          return (
            <div key={c} className="trl-slot" style={{ width: cell, height: cellH }}>
              <span
                className="trl-stone"
                data-trail-stone={c}
                data-tone={tone}
                style={tone === "basalt" ? ({ ["--trl-fleck" as string]: `${(c * 17) % 44}px ${(c * 29) % 44}px` } as CSSProperties) : undefined}
              >
                {gold ? <span className="trl-gold-coat" style={{ ["--trl-delay" as string]: `${Math.round(Math.max(0, step - 1) * runStep)}ms` } as CSSProperties} /> : null}
              </span>
            </div>
          );
        })}
      </div>
      {rules ? (
        <div aria-hidden className="pointer-events-none absolute inset-0" style={layer}>
          {rules.regions.map((region, c) => (
            <span key={c} data-trail-region={region} style={{ width: cell, height: cellH, borderRadius: 4, background: `color-mix(in srgb, ${REGION_TINTS[region]} 24%, transparent)` }} />
          ))}
        </div>
      ) : null}
      {borders.length ? (
        <svg aria-hidden className="pointer-events-none absolute inset-0" width={span} height={spanH} overflow="visible">
          {borders.map((l, i) => <line key={i} {...l} stroke="var(--jz-white)" strokeWidth={3} strokeDasharray="7 5" />)}
        </svg>
      ) : null}
      <svg aria-hidden className="trl-path pointer-events-none absolute inset-0" width={span} height={spanH} overflow="visible">
        {routeSteps.length > 1 ? (
          <path className="trl-route" d={pts(routeSteps)} strokeWidth={Math.max(3, short * 0.11)} strokeDasharray={`${short * 0.12} ${short * 0.14}`} />
        ) : null}
        {loose.length ? (
          <g className="trl-loose">
            {loose.map((s) => <Capsule key={`o${s.from}-${s.to}-${s.i}`} a={centre(s.from)} b={centre(s.to)} width={Math.max(4, short * 0.12)} className={`${draw} trl-line`} />)}
          </g>
        ) : null}
        <g className="trl-sleeve">
          {joined.map((s) => <Capsule key={`s${s.from}-${s.to}-${s.i}`} a={centre(s.from)} b={centre(s.to)} width={short * 0.32} className={`${draw} trl-line`} />)}
        </g>
        <g className={win && glow ? "trl-run" : undefined}>
          {joined.map((s) => <Capsule key={`l${s.from}-${s.to}-${s.i}`} a={centre(s.from)} b={centre(s.to)} width={Math.max(4, short * 0.12)} className={`${draw} trl-line`} delay={win ? s.i * runStep : undefined} />)}
          {joined.map((s) => <Capsule key={`c${s.from}-${s.to}-${s.i}`} a={centre(s.from)} b={centre(s.to)} width={Math.max(1.6, short * 0.04)} className={`${draw} trl-core`} delay={win ? s.i * runStep : undefined} />)}
        </g>
        {crossed.map((s) => {
          const [a, b] = [centre(s.from), centre(s.to)];
          return <circle key={`x${s.i}`} data-trail-crossing="" cx={(a.x + b.x) / 2} cy={(a.y + b.y) / 2} r={Math.max(3.5, short * 0.1)} fill="var(--jz-white)" stroke="var(--jz-well)" strokeWidth={1.5} />;
        })}
        {endAt && !win && !loss ? (
          <g>
            {ring(endAt, 0, "trl-head", 2.5)}
            {ring(endAt, Math.max(3, short * 0.06), "trl-head trl-head-outer", 2)}
          </g>
        ) : null}
        {endAt && loss ? (
          <g className="trl-break" data-trail-break="">
            {ring(endAt, 1, "", 2.5)}
            {rays(endAt, "")}
          </g>
        ) : null}
        {win && last !== undefined && last >= 0 && marks === undefined ? (
          <g className="trl-crown" style={{ ["--trl-delay" as string]: `${glow ? Math.round(segments.length * runStep) : 0}ms` } as CSSProperties}>
            {ring(centre(last), 2, "", 3)}
            {rays(centre(last), "trl-crown-ray")}
          </g>
        ) : null}
      </svg>
      <div className="relative" style={layer}>
        {givens.map((g, c) => {
          const step = stepOf.get(c);
          const tone = toneOf(c);
          const routeStep = loss && step === undefined && g == null ? routeOf.get(c) : undefined;
          return (
            <div
              key={c}
              data-trail-cell={c}
              data-tone={tone}
              className="trl-num"
              style={{ width: cell, height: cellH, fontSize: font }}
            >
              {g != null ? g : step === undefined && ghostOf.has(c) ? (
                <span className="trl-ghost" data-missed="" style={{ width: discPx, height: discPx }}>{ghostOf.get(c)}</span>
              ) : step === undefined && routeStep !== undefined ? (
                <span className="trl-ghost" data-route="">{routeStep}</span>
              ) : step !== undefined ? (
                <span key={`${c}:${step}`} className={animate ? "trl-num-pop" : undefined}>{step}</span>
              ) : ""}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * A 6×6 board with ten fixed numbers and one solution, the path drawn once a step at a time. It is never dealt (Logic
 * review, 15 Nov 2026: it used to be the bank's first board): made by the bank's own method from a seed of its own,
 * and logic-review-fixes-check proves it is no bank board and has exactly one path.
 */
export const EX_GIVENS: (number | null)[] = [null,null,null,null,null,null,null,null,null,null,18,17,null,26,28,23,null,null,null,null,null,null,31,null,null,6,1,null,36,34,null,null,null,null,null,null];
export const EX_PATH = [26,33,32,31,30,25,24,18,12,6,0,1,2,3,4,5,11,10,17,23,16,9,15,8,7,13,19,14,20,21,22,27,34,29,35,28];

function IntroExample() {
  const [n, setN] = useState(1);
  useEffect(() => {
    if (n >= EX_PATH.length) return;
    const t = setTimeout(() => setN((v) => v + 1), n === 1 ? 700 : 150);
    return () => clearTimeout(t);
  }, [n]);
  return (
    <div className="flex flex-col items-center gap-2">
      <Grid size={TR_SIZE} givens={EX_GIVENS} path={EX_PATH.slice(0, n)} cell={28} />
      <p className="max-w-[260px] text-center text-xs text-muted-foreground">
        Ten numbers are fixed; you fill the other 26. Diagonal steps count, and the path must hit each fixed number on its step.
      </p>
    </div>
  );
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer, stateKey }: PuzzleStageProps) {
  const column = useGameColumnLayout();
  const data: TrailPuzzleData | null = puzzle.type === "trail" ? puzzle : null;
  const startCell = data ? data.givens.indexOf(1) : 0;
  const [path, setPath] = useStageState<number[]>(stateKey ?? "trail", "trailPath", () => [startCell]);
  const drawing = useRef(false);
  const press = useRef<{ cell: number; x: number; y: number; moved: boolean } | null>(null);
  const lastRefused = useRef<number | null>(null);
  const submitted = useRef(false);
  const box = useRef<HTMLDivElement | null>(null);
  const grid = useRef<HTMLDivElement | null>(null);
  const [space, setSpace] = useState({ w: 360, h: 420 });
  /** The board's own finish (the Logic redesign, 14 Dec 2026): the loss's break, and the route once worked out. */
  const [lost, setLost] = useState(false);
  const [route, setRoute] = useState<number[] | null>(null);
  const encoded = trEncode(path);

  useEffect(() => {
    onDraftAnswer?.(encoded);
  }, [encoded, onDraftAnswer]);

  useBeforePaint(() => {
    const node = box.current;
    if (!node) return;
    const read = () => setSpace({ w: node.clientWidth, h: node.clientHeight });
    const ro = new ResizeObserver(read);
    ro.observe(node);
    read();
    return () => ro.disconnect();
  }, []);

  // Non-passive: stop the page scrolling while a finger is on the grid.
  useEffect(() => {
    const node = grid.current;
    if (!node) return;
    const stop = (e: TouchEvent) => e.cancelable && e.preventDefault();
    node.addEventListener("touchmove", stop, { passive: false });
    node.addEventListener("touchstart", stop, { passive: false });
    return () => {
      node.removeEventListener("touchmove", stop);
      node.removeEventListener("touchstart", stop);
    };
  }, []);

  const slots = data ? trSlots(data.givens, path) : path;
  const rules = useMemo(() => (data ? trRules(data) : undefined), [data]);
  const complete = data ? trComplete(data.givens, slots, undefined, rules) : false;
  /** trailRev 1: the crossing a drag is about to make (the finger is over the next square, not yet at its centre). */
  const [preview, setPreview] = useState<{ from: number; to: number } | null>(null);
  useEffect(() => {
    if (!complete || submitted.current || locked) return;
    submitted.current = true;
    playCorrect();
    onSubmit(trEncode(slots));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [complete, locked]);
  const stoneAt = (c: number) => grid.current?.querySelector<HTMLElement>(`[data-trail-stone="${c}"]`);
  const numberAt = (c: number) => grid.current?.querySelector<HTMLElement>(`[data-trail-cell="${c}"]`);
  // Each step's sound and small effect (the stone it reached drops in); a step back lifts the end; a fixed number
  // reached on its own step glows gold with a chime and a few sparks. Never on the first render.
  const steps = slots.filter((c) => c >= 0).length;
  const lastSteps = useRef(steps);
  useEffect(() => {
    const endNow = data ? trDragPath(data.givens, path).at(-1) : undefined;
    if (steps > lastSteps.current) {
      soundCue("trail.step", trailStepRate(steps));
      if (endNow !== undefined) gameFx("drop", stoneAt(endNow), { silent: true });
      const reached = data ? slots.filter((c, i) => c >= 0 && data.givens[c] === i + 1 && i + 1 > lastSteps.current && i + 1 <= steps) : [];
      if (reached.length) {
        soundCue("trail.fixed");
        for (const c of reached) {
          gameFx("combo", stoneAt(c), { silent: true, count: 1 });
          const el = numberAt(c);
          el?.setAttribute("data-reached", "");
          window.setTimeout(() => el?.removeAttribute("data-reached"), 700);
        }
      }
    } else if (steps < lastSteps.current && steps > 1) {
      soundCue("trail.undo");
      if (endNow !== undefined) gameFx("tap", stoneAt(endNow), { silent: true });
    }
    lastSteps.current = steps;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [steps]);
  // The win's glow runs along the path from 1 to the end as the board completes (set before the paint, so the path
  // never shows gold first), then stays gold.
  const [run, setRun] = useState(false);
  const ran = useRef(false);
  useBeforePaint(() => {
    if (!complete || ran.current) return;
    ran.current = true;
    soundCue("trail.solve");
    setRun(true);
  }, [complete]);
  useEffect(() => {
    if (!run) return;
    const timer = window.setTimeout(() => setRun(false), TRAIL_RUN_MS + 500);
    return () => window.clearTimeout(timer);
  }, [run]);
  const total = data ? data.givens.length : 36;
  const dragLength = data ? trDragPath(data.givens, path).length : 1;
  // The one big figure (the puzzle frame): the path's length of the whole board, shown once; its twin under the board
  // only where the slot has no room for it.
  const framed = useInFrame();
  // The squares to fill (26 on Normal's ten numbers; a level's own count otherwise, logicLevels.ts).
  useLogicCounter(complete ? "Trail complete" : lost ? "Time · Trail broken" : `Path ${dragLength}/${total}`);
  // The goal line names the level's own last number (1 to 25 on Easy, 49 on Hard and Expert; Normal's 36 as before).
  useStageGoal("trail", data ? `Join 1 to ${total} through every square` : null);

  // The board's own finish (the Logic redesign, 14 Dec 2026): a win crowns the last stone with sparks off the path (the
  // glow has run on the completion); at the buzzer the break, where the path stops, rings red with sparks, and the right
  // route from there is drawn faint (worked out on the phone from the public half, after the break is drawn).
  const finishRef = useRef({ data, slots });
  finishRef.current = { data, slots };
  useBoardFinish({
    win: ({ reduced }) => {
      soundCue("trail.goldCrown");
      const { data: deal, slots: mine } = finishRef.current;
      if (deal && !reduced) {
        const cells = mine.filter((c) => c >= 0);
        const every = Math.max(1, Math.floor(cells.length / 6));
        cells.filter((_, i) => i % every === every - 1 || i === cells.length - 1).slice(-7).forEach((c, k) => gameFx("combo", stoneAt(c), { silent: true, count: 2 + k, delayMs: k * 90 }));
        gameFx("win", stoneAt(cells[cells.length - 1]!), { silent: true, noHaptic: true });
      }
      return reduced ? BOARD_FINISH_REDUCED_MS : TRAIL_WIN_MS;
    },
    loss: ({ reduced }) => {
      setLost(true);
      soundCue("trail.pathBreak");
      const deal = finishRef.current.data;
      if (deal) {
        window.setTimeout(() => {
          let found: number[] | null = null;
          trCountSolutions(deal.givens, 1, trSide(deal.givens.length), (p) => (found = [...p]), undefined, trRules(deal));
          if (found) setRoute(found);
        }, 30);
      }
      return reduced ? BOARD_FINISH_REDUCED_MS : TRAIL_LOSS_MS;
    },
  });

  // Development only (the review frames, scripts/shots/logic-redesign-shots.ts): the deal's path on the board, worked
  // out from the public half by the shared solver, without sending it.
  useEffect(() => {
    if (!import.meta.env?.DEV || !data) return;
    const w = window as unknown as { __duelzSolveForShots?: () => void };
    const solve = () => {
      let found: number[] | null = null;
      trCountSolutions(data.givens, 1, trSide(data.givens.length), (p) => (found = [...p]), undefined, trRules(data));
      if (!found) return;
      submitted.current = true;
      setPath(found);
    };
    w.__duelzSolveForShots = solve;
    return () => {
      if (w.__duelzSolveForShots === solve) delete w.__duelzSolveForShots;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  // Desktop keys: Z or Backspace = Undo, R = Reset.
  useGameKeys((kind, key, event) => {
    if (!data) return false;
    const used = key === "z" || key === "Backspace" || key === "r";
    if (!used || kind !== "down" || event.repeat) return used;
    if (busy || slots.every((c, i) => c < 0 || data.givens.includes(i + 1))) return true;
    if (key === "r") reset();
    else undo();
    return true;
  });

  if (!data) return null;
  const busy = locked || complete;
  // The board's own size (a level's 5 × 5 or 7 × 7; Normal's 6 × 6).
  const side = trSide(data.givens.length);
  // Reserve the action row and gaps before sizing the grid.
  const counts = rules ? 40 : 0;
  const fit = Math.min(space.w - 4, space.h - 72 - counts);
  const cell = Math.max(44, Math.min(90, Math.floor((fit - (side - 1) * GAP) / side)));
  // Stones, route centres and pointer pitch all use the same measured row height.
  const cellH = Math.max(cell, Math.min(Math.round(cell * 1.58), Math.floor((space.h - 84 - counts - (side - 1) * GAP) / side)));

  const refuse = (c: number) => {
    if (lastRefused.current === c) return;
    lastRefused.current = c;
    // The kit's short shake on the refused stone and its number, and a low tick (a dim flicker under reduced motion).
    soundCue("trail.refused");
    gameFx("wrong", stoneAt(c), { silent: true, noHaptic: true });
    gameFx("wrong", numberAt(c), { silent: true, noHaptic: true });
  };

  /** The cell under the finger, only near its centre so diagonals are easy to hit. */
  const cellAt = (x: number, y: number, strict: boolean): number | null => {
    const rect = grid.current?.getBoundingClientRect();
    if (!rect) return null;
    // Screen px → layout px, so a scaled-down intro demo hits the same cells.
    const scale = grid.current && grid.current.offsetWidth > 0 ? rect.width / grid.current.offsetWidth : 1;
    const px = (x - rect.left) / scale;
    const py = (y - rect.top) / scale;
    const pitch = cell + GAP;
    const pitchH = cellH + GAP;
    const col = Math.floor(px / pitch);
    const row = Math.floor(py / pitchH);
    if (col < 0 || row < 0 || col >= side || row >= side) return null;
    if (strict) {
      // Near the centre only (an ellipse on a tall square), so diagonals are easy to hit.
      const dx = (px - (col * pitch + cell / 2)) / (cell * 0.42);
      const dy = (py - (row * pitchH + cellH / 2)) / (cellH * 0.42);
      if (dx * dx + dy * dy > 1) return null;
    }
    return row * side + col;
  };

  const visit = (c: number) => {
    const dragPath = trDragPath(data.givens, path);
    const end = dragPath[dragPath.length - 1];
    if (c === end) return;
    if (dragPath.length > 1 && c === dragPath[dragPath.length - 2]) {
      const next = path.length < data.givens.length ? path.slice(0, -1) : [...slots];
      if (path.length === data.givens.length) {
        if (end !== undefined && data.givens[end] == null) next[dragPath.length - 1] = -1;
        else { drawing.current = false; return; }
      }
      setPath(next);
      lastRefused.current = null;
      return;
    }
    if (trCanStep(data.givens, dragPath, c) && (!slots.includes(c) || slots[dragPath.length] === c)) {
      const next = path.length < data.givens.length ? [...dragPath, c] : [...slots];
      if (path.length === data.givens.length) next[dragPath.length] = c;
      setPath(next);
      lastRefused.current = null;
    } else refuse(c);
  };

  const down = (e: React.PointerEvent) => {
    if (busy) return;
    e.preventDefault();
    const c = cellAt(e.clientX, e.clientY, false);
    if (c === null) return;
    lastRefused.current = null;
    press.current = { cell: c, x: e.clientX, y: e.clientY, moved: false };
    const dragPath = trDragPath(data.givens, path);
    drawing.current = c === dragPath[dragPath.length - 1];
  };

  const move = (e: React.PointerEvent) => {
    const p = press.current;
    if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 6) p.moved = true;
    if (!drawing.current || busy) return;
    const c = cellAt(e.clientX, e.clientY, true);
    if (c !== null) visit(c);
    if (!rules) return;
    const over = c === null ? cellAt(e.clientX, e.clientY, false) : null;
    const walked = trDragPath(data.givens, path);
    const end = walked[walked.length - 1];
    const cross = over !== null && end !== undefined && trCanStep(data.givens, walked, over) && rules.regions[over] !== rules.regions[end];
    const next = cross ? { from: rules.regions[end]!, to: rules.regions[over]! } : null;
    setPreview((was) => (was?.from === next?.from && was?.to === next?.to ? was : next));
  };

  const up = () => {
    const p = press.current;
    press.current = null;
    drawing.current = false;
    setPreview(null);
    if (!p || p.moved || busy) return;
    const next = trTapPath(data.givens, path, p.cell);
    if (!next) return;
    setPath(next);
    lastRefused.current = null;
  };
  const cancel = () => { drawing.current = false; press.current = null; setPreview(null); };

  const undo = () => {
    if (busy) return;
    setPath(trUndoPlayer(data.givens, path));
    lastRefused.current = null;
  };
  const reset = () => {
    if (busy) return;
    soundCue("trail.reset");
    lastSteps.current = 1;
    setPath([startCell]);
    lastRefused.current = null;
  };

  return (
    <div
      data-polish="trail"
      data-logic-result={complete ? "win" : lost ? "loss" : undefined}
      ref={box}
      data-play-area
      data-stage-column="2" className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-2 pt-1 select-none"
      style={NO_TOUCH}
    >
      {column && <div className="tr-spacer" aria-hidden />}
      {framed ? null : (
        <p className="shrink-0 font-mono text-sm text-muted-foreground">
          Path {dragLength} / {total}
        </p>
      )}
      {rules ? <CrossingCounts rules={rules} path={slots} preview={preview} /> : null}
      <div
        ref={grid}
        data-game-arena="fixed" className="relative shrink-0"
        style={NO_TOUCH}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={cancel}
        onPointerLeave={cancel}
      >
        <Grid size={side} givens={data.givens} path={slots} cell={cell} cellH={cellH} endCell={trDragPath(data.givens, path).at(-1)} glow={run} finish={lost && !complete ? "loss" : complete ? "win" : null} route={lost && !complete ? route : null} rules={rules} />
      </div>
      {column && <div className="tr-spacer" aria-hidden />}
      <div data-game-controls="actions" data-logic2-actions="" className="flex shrink-0 gap-3 px-2" style={{ width: side * cell + (side - 1) * GAP }}>
        <Button variant="outline"
          type="button"
          disabled={busy || slots.every((c, i) => c < 0 || data.givens.includes(i + 1))}
          onClick={undo}
          className="trl-action h-11 flex-1"
        >
          <UndoIcon />
          Undo
        </Button>
        <Button variant="outline"
          type="button"
          disabled={busy || slots.every((c, i) => c < 0 || data.givens.includes(i + 1))}
          onClick={reset}
          className="trl-action h-11 flex-1"
        >
          <ResetIcon />
          Reset
        </Button>
      </div>
    </div>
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

/** Stage 12's puzzle finish: what an answer achieved, in plain words (display only; src/lib/finish/achieved.ts). */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "trail") return null;
  // The reveal's tally of path squares right; the public half (no solution) counts the squares placed.
  const mine = trDecode(answer, puzzle.givens.length);
  const toPlace = puzzle.givens.filter((g) => g === null).length;
  const solution = puzzle.solution ?? [];
  if (solution.length) return count(trComplete(puzzle.givens, mine, undefined, trRules(puzzle)) ? toPlace : trCorrectTiles(puzzle.givens, mine, solution), toPlace, "squares right", { one: "square right" });
  const placed = mine.filter((c, i) => c >= 0 && i < puzzle.givens.length && puzzle.givens[c] == null).length;
  return count(trComplete(puzzle.givens, mine, undefined, trRules(puzzle)) ? toPlace : placed, toPlace, "squares placed", { one: "square placed" });
}

function Reveal({ puzzle, myAnswer, myCorrect, myExtra }: PuzzleRevealProps) {
  const [dev, setDev] = useState(false);
  useEffect(() => setDev(devDiagnosticsOn()), []);
  // One board, as large as the shared reveal frame's box allows (the Logic overhaul, 15 Nov 2026).
  const root = useRef<HTMLDivElement | null>(null);
  const [space, setSpace] = useState({ w: 343, h: 440, around: 150 });
  useBeforePaint(() => {
    // The polish plan's G5 (A2, 21 Nov 2026): width from the board's own column, height from the reveal template's
    // stage (P2's RevealScreen, `[data-reveal-stage]`), less what this reveal draws round the board (the switch, the
    // tally and the chips), measured instead of a fixed 150 px guess.
    const column = root.current?.parentElement;
    const reveal = root.current?.closest<HTMLElement>(".logic2-reveal") ?? null;
    const host = root.current?.closest<HTMLElement>("[data-reveal-stage]") ?? reveal?.parentElement ?? column;
    if (!host || !column) return;
    const read = () => {
      // Everything in the reveal but the board's own box (which flexes to the space left).
      const box = root.current?.closest<HTMLElement>(".logic2-reveal-board") ?? root.current;
      const around = reveal && box ? Math.max(0, Math.round(reveal.offsetHeight - box.offsetHeight)) + 24 : 150;
      setSpace((s) => (s.w === column.clientWidth && s.h === host.clientHeight && s.around === around ? s : { w: column.clientWidth, h: host.clientHeight, around }));
    };
    const ro = new ResizeObserver(read);
    ro.observe(host);
    ro.observe(column);
    read();
    return () => ro.disconnect();
  }, []);
  if (puzzle.type !== "trail") return null;
  const solution = puzzle.solution ?? [];
  const hasSolution = solution.length > 0;
  const mine = trDecode(myAnswer ?? "", puzzle.givens.length);
  const gap = 3;
  // Leave room for the switch, the tally and the chips (measured above) under the stage's own rows.
  const side = trSide(puzzle.givens.length);
  const cell = Math.max(30, Math.min(56, Math.floor((space.w - 8 - (side - 1) * gap) / side), Math.floor((space.h - space.around - (puzzle.regions ? 40 : 0) - (side - 1) * gap) / side)));
  const toPlace = puzzle.givens.filter((g) => g === null).length;
  const placed = mine.filter((c, i) => c >= 0 && i < puzzle.givens.length && puzzle.givens[c] == null).length;
  const right = hasSolution ? trCorrectTiles(puzzle.givens, mine, solution) : 0;
  const prefix = hasSolution ? trCorrectPrefix(mine, solution) : 0;
  const undos = extraCount(myExtra, "undos");
  const rules = trRules(puzzle);
  const taken = rules ? extraCount(myExtra, "mistakes") : null;
  const board = (path: readonly number[], compare: boolean) => (
    <div ref={root} data-reveal-board="" className="flex flex-col items-center gap-2">
      {rules ? <CrossingCounts rules={compare || !hasSolution ? rules : { ...rules, crossings: trCrossingsUsed(rules, solution) }} path={path} /> : null}
      <Grid
        size={side}
        givens={puzzle.givens}
        path={path}
        cell={cell}
        gap={gap}
        marks={hasSolution ? solution : undefined}
        ghosts={compare && hasSolution ? solution : undefined}
        animate={false}
        rules={rules}
      />
    </div>
  );
  return (
    <>
      <LogicReveal
        game="trail"
        solved={myCorrect}
        hasSolution={hasSolution}
        yours={board(mine, true)}
        solution={board(solution, false)}
        tally={hasSolution ? { right, wrong: placed - right, missed: toPlace - placed, unit: "squares" } : null}
        facts={[
          ...(myCorrect || !hasSolution ? [] : [{ label: "Path right up to", value: String(Math.max(1, prefix)) }]),
          ...(taken !== null ? [{ label: "Squares taken back", value: String(taken) }] : []),
          ...(undos !== null ? [{ label: "Undos", value: String(undos) }] : []),
        ]}
      />
      {dev && <p className="max-w-[340px] break-all font-mono text-[10px] text-muted-foreground">dev · solution [{solution.join(", ")}]</p>}
    </>
  );
}

export const trailPuzzle: PuzzleDefinition = {
  key: "trail",
  name: gameDisplayName("trail"),
  // Logic since Joe's phone notes (27 Oct 2026; Number before). Display and the room's category mix only.
  category: "logic",
  timeLimitMs: TRAIL_TIME_MS,
  revealMs: 8_000,
  generate: () => ({ type: "trail", givens: [1, ...new Array(34).fill(null), 36] }) satisfies TrailPuzzleData,
  check: (answer, puzzle) => puzzle.type === "trail" && trComplete(puzzle.givens, trDecode(answer, puzzle.givens.length), undefined, trRules(puzzle)),
  revealHeading: "The solution",
  IntroExample,
  Stage,
  Reveal,
  achieved,
};
