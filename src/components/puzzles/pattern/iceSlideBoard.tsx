/**
 * Skid (iceslide) board art — presentation only (Pattern polish, 13 Oct 2026).
 * The grid keeps one cell per square with 2 px gaps, exactly as before, so the
 * Stage's travelling ball still lands on cell centres. Nothing here reads or
 * writes moves, masks or timing; the Stage passes in what it already decided.
 */
import { memo, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { soundCue } from "@/lib/fx/patternFx";
import { SLIDE_CELLS, SLIDE_COLS, type SlideArrow, type SlideDir } from "@/lib/duel/types";
import type { SlideOutcome } from "@/lib/duel/slide";
import { iceBump, iceCrack, iceFall, iceNearExit, icePortalFlare, iceSettle } from "./iceSlideFx";

const GOLD = "var(--ice-exit)";
const PORTAL_COLOURS = ["var(--ice-portal-one)", "var(--ice-portal-two)"] as const;

/**
 * The Pattern overhaul (15 Nov 2026, look A): every piece is a Blender render (docs/design/game-art/pattern/source/
 * iceslide.py): frosted ice, dark granite blocks, the glossy blue ball, holes, a magenta and a teal portal pair, a navy
 * chevron per direction, thin ice intact and broken, the gold exit. Each image is exactly its cell (100 × 100 points),
 * so it sits on the cell box the slide maths uses and nothing leaves it.
 * The Pattern redesign (14 Dec 2026, Joe's gallery, PR 720): the same sprites redrawn in code to the gallery's lit rink
 * (scripts/iceslide-art.ts; re-run it after changing a piece).
 */
export const ICE_ART_BASE = "/pattern-art/iceslide";
export const ICE_SPRITES = [
  "rink", "block", "ball", "hole", "portal-a", "portal-b", "thin", "broken", "exit",
  "arrow-U", "arrow-D", "arrow-L", "arrow-R",
] as const;
export type IceSprite = (typeof ICE_SPRITES)[number];
export const iceSprite = (name: IceSprite): string => `${ICE_ART_BASE}/${name}.webp`;

/** One rendered piece filling its box (decorative: the cell or wrapper carries the label). */
export function IceArt({ name, className }: { name: IceSprite; className?: string }) {
  return <img src={iceSprite(name)} alt="" aria-hidden="true" draggable={false} className={`ice-art${className ? ` ${className}` : ""}`} />;
}

/** A one-way cell: a navy chevron raised on a frosted plate, pointing the way the ball is sent. */
function Chevron({ dir }: { dir: SlideDir }) {
  const d = dir === "U" || dir === "D" || dir === "L" || dir === "R" ? dir : "R";
  return (
    <span aria-label={`One way ${dir}`} className="ice-piece ice-arrow">
      <IceArt name={`arrow-${d}`} />
    </span>
  );
}

/** The art layer inside a piece's span (the effects animate it, never the cell). */
const artOf = (span: HTMLSpanElement | null) => span?.querySelector(".ice-art") ?? null;

/** Where thin ice gave way: a jagged black hole with shards (it opens out of the sheet when fresh; iceCrack). */
function BrokenHole({ fresh }: { fresh: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (fresh) iceCrack(artOf(ref.current));
  }, [fresh]);
  return (
    <span ref={ref} aria-label="Broken ice" className={`ice-piece ice-broken${fresh ? " is-fresh" : ""}`}>
      <IceArt name="broken" />
    </span>
  );
}

/** A portal end: its ring and, behind it, the pair's coloured light, which blooms as the ball passes (icePortalFlare). */
function Portal({ pair, flaring, sign }: { pair: number; flaring: boolean; sign?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (flaring) icePortalFlare(artOf(ref.current), ref.current?.querySelector(".ice-portal-glow"));
  }, [flaring]);
  return (
    <span
      ref={ref}
      aria-label={sign ? `Portal, ${pair === 0 ? "circle" : "diamond"} pair` : "Portal"}
      className={`ice-piece ice-portal${flaring ? " is-flaring" : ""}`}
      style={{ ["--portal" as string]: PORTAL_COLOURS[pair === 0 ? 0 : 1] }}
    >
      <span className="ice-portal-glow" aria-hidden="true" />
      <IceArt name={pair === 0 ? "portal-a" : "portal-b"} />
      {sign ? (
        <svg viewBox="0 0 20 20" aria-hidden="true" className="ice-portal-sign">
          {pair === 0 ? <circle cx="10" cy="10" r="4.5" /> : <path d="M10 4 16 10 10 16 4 10Z" />}
        </svg>
      ) : null}
    </span>
  );
}

/** What the resting ball just did (the stage's moment): came to rest (`settle`) or bumped a wall it slid into. */
export interface IceBallFx {
  kind: "settle" | "bump";
  dir?: SlideDir | undefined;
  /** A new key replays the effect. */
  key: number;
}

/** The resting ball: its art settles as it stops (the kit's drop) or nudges toward a wall it slid straight into. */
function Ball({ fx }: { fx?: IceBallFx | null | undefined }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (!fx) return;
    const art = artOf(ref.current);
    if (fx.kind === "settle") iceSettle(art);
    else iceBump(art, fx.dir ?? "R");
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one effect per key
  }, [fx?.key]);
  return (
    <span ref={ref} aria-label="Ball" className="ice-piece ice-ball"><IceArt name="ball" /></span>
  );
}

/** The exit plate: one slide away at par, the kit's near miss pulses it once per resting spot (`pulse`). */
function ExitPlate({ pulse }: { pulse: string | null }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (pulse) iceNearExit(artOf(ref.current));
  }, [pulse]);
  return (
    <span ref={ref} className="ice-piece ice-exit"><IceArt name="exit" className="ice-exit-art" /></span>
  );
}

/** The ball falling into a hole: it spins down and is gone (iceFall), drawn over the cell it fell in. */
export function IceFallingBall({ cell, cols, rows = cols }: { cell: number; cols: number; rows?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    iceFall(ref.current);
  }, []);
  return (
    <span
      ref={ref}
      className="ice-fall"
      aria-hidden="true"
      style={{
        left: `calc((100% - ${2 * (cols - 1)}px) * ${((cell % cols) + 0.5) / cols} + ${(cell % cols) * 2}px)`,
        top: `calc((100% - ${2 * (rows - 1)}px) * ${(Math.floor(cell / cols) + 0.5) / rows} + ${Math.floor(cell / cols) * 2}px)`,
        // A level board (difficulty levels, 16 Nov 2026) sizes the falling ball to its own square (12 × 12: the CSS's).
        ...(cols !== 12 || rows !== 12
          ? { width: `calc((100% - ${2 * (cols - 1)}px) / ${cols})`, height: `calc((100% - ${2 * (rows - 1)}px) / ${rows})` }
          : {}),
      }}
    >
      <IceArt name="ball" />
    </span>
  );
}

/** Deterministic glint positions (fractions of the board), for the completion shatter. */
const GLINTS = [
  [0.14, 0.12, 1], [0.62, 0.08, 0.8], [0.86, 0.3, 1.1], [0.32, 0.4, 0.7], [0.08, 0.66, 0.9],
  [0.55, 0.58, 1], [0.78, 0.74, 0.8], [0.24, 0.88, 1], [0.9, 0.92, 0.7], [0.44, 0.22, 0.6],
] as const;

/** Completion glints: the spots plus a rotated copy. */
const SHATTER: (readonly [number, number, number])[] = [...GLINTS, ...GLINTS.map(([x, y, s]) => [1 - y, x, s] as const)];

export interface IceBoardProps {
  walls: number[];
  holes?: number[];
  arrows?: SlideArrow[];
  portals?: [number, number][];
  thin?: number[];
  /** Broken thin-ice mask (bit i = thin[i] is now a hole). */
  broken?: number;
  /** Thin-ice bits that only just broke (play the break). */
  fresh?: number;
  /** Portal pair index flaring as the ball passes through; -1 = all (solve). */
  flare?: number | null;
  /** slideRev 6: each portal pair carries its own shape, circle or diamond, as well as its colour. */
  signs?: boolean | undefined;
  start: number;
  exit: number;
  ball: number;
  cols?: number;
  cells?: number;
  /** Cells of a route to draw as a dotted gold line. */
  route?: number[] | undefined;
  dotted?: boolean;
  /** The completion moment is playing. */
  solving?: boolean;
  /** One slide from the exit with the finish still at par: the exit glows softly (display only). */
  nearExit?: boolean;
  /** Reveal only: cells where the ball fell, ringed red (display only). */
  fallen?: number[] | undefined;
  /** The resting ball's moment (stage 2): it settled, or bumped a wall. */
  ballFx?: IceBallFx | null | undefined;
  /** A new key pulses the exit (one slide away at par; the kit's near miss). */
  nearPulse?: string | null | undefined;
  /** The Pattern redesign (14 Dec 2026): skate marks on the ice for the slides made (each slide's start and squares). */
  marks?: ReadonlyArray<{ from: number; path: readonly number[] }> | undefined;
  children?: ReactNode;
}

/** mulberry32: the frost's own seeded stream, so every board of a size draws the same frost on every device. */
function frostRng(seed: number): () => number {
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
 * The ice's light, drawn per board in squares (round 3 matched to the gallery, 14 Dec 2026; its `skBoard`): each
 * square's own patch of frost and, on about a third of them, a fine scratch; then the cold shade toward the far corner,
 * the broad light pool from the top left and the sheen band, over the bare ice of the rink sheet and under the grid
 * and every piece. Display only; one static layer per board size (soft-edged patches, no filter).
 */
const IceFrost = memo(function IceFrost({ cols, rows }: { cols: number; rows: number }) {
  const raw = useId();
  const id = `if${raw.replace(/[^a-zA-Z0-9]/g, "")}`;
  const { patches, scratches } = useMemo(() => {
    const r = frostRng(cols * 31 + rows);
    const patches: { cx: number; cy: number; rx: number; ry: number; o: number }[] = [];
    const scratches: string[] = [];
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        patches.push({ cx: x + 0.3 + r() * 0.4, cy: y + 0.3 + r() * 0.4, rx: 0.25 + r() * 0.2, ry: 0.15 + r() * 0.15, o: 0.22 + r() * 0.28 });
        if (r() < 0.35) scratches.push(`M${(x + r()).toFixed(3)} ${(y + r()).toFixed(3)}L${(x + r()).toFixed(3)} ${(y + r()).toFixed(3)}`);
      }
    return { patches, scratches };
  }, [cols, rows]);
  return (
    <svg viewBox={`0 0 ${cols} ${rows}`} preserveAspectRatio="none" className="ice-frost pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-patch`}>
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.72" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-shade`} cx="0.4" cy="0.3" r="0.85">
          <stop offset="0.55" stopColor="#2c5a80" stopOpacity="0" />
          <stop offset="1" stopColor="#2c5a80" stopOpacity="0.32" />
        </radialGradient>
        <radialGradient id={`${id}-light`} cx="0.18" cy="0.08" r="0.75">
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="0.6" stopColor="#fff" stopOpacity="0.08" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.5" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g fill={`url(#${id}-patch)`}>
        {patches.map((p, i) => (
          <ellipse key={i} cx={p.cx.toFixed(3)} cy={p.cy.toFixed(3)} rx={p.rx.toFixed(3)} ry={p.ry.toFixed(3)} opacity={p.o.toFixed(3)} />
        ))}
      </g>
      <path d={scratches.join("")} stroke="#fff" strokeWidth="0.025" opacity="0.55" fill="none" />
      <rect width={cols} height={rows} fill={`url(#${id}-shade)`} />
      <rect width={cols} height={rows} fill={`url(#${id}-light)`} />
      <path d={`M${cols * 0.22} 0L${cols * 0.4} 0L${cols * 0.12} ${rows}L${-cols * 0.06} ${rows}Z`} fill={`url(#${id}-sheen)`} opacity="0.45" />
    </svg>
  );
});

/** The skate marks: each slide made a soft white groove with a fine blue line in it, under the pieces (display only). */
function SkateMarks({ marks, cols, rows }: { marks: ReadonlyArray<{ from: number; path: readonly number[] }>; cols: number; rows: number }) {
  let d = "";
  for (const { from, path } of marks) {
    let previous = from;
    d += `M${(from % cols) + 0.5} ${Math.floor(from / cols) + 0.5} `;
    for (const cell of path) {
      const adjacent =
        Math.abs((previous % cols) - (cell % cols)) + Math.abs(Math.floor(previous / cols) - Math.floor(cell / cols)) === 1;
      d += `${adjacent ? "L" : "M"}${(cell % cols) + 0.5} ${Math.floor(cell / cols) + 0.5} `;
      previous = cell;
    }
  }
  if (!d) return null;
  return (
    <svg viewBox={`0 0 ${cols} ${rows}`} preserveAspectRatio="none" className="ice-marks pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
      <path className="ice-marks-groove" d={d} />
      <path className="ice-marks-line" d={d} />
    </svg>
  );
}

export function IceBoard({
  walls,
  holes = [],
  arrows = [],
  portals = [],
  thin = [],
  broken = 0,
  fresh = 0,
  flare = null,
  signs = false,
  start,
  exit,
  ball,
  cols = SLIDE_COLS,
  cells = SLIDE_CELLS,
  route,
  dotted,
  solving = false,
  nearExit = false,
  fallen,
  ballFx = null,
  nearPulse = null,
  marks,
  children,
}: IceBoardProps) {
  const rows = Math.ceil(cells / cols);
  const wall = useMemo(() => new Set(walls), [walls]);
  const pit = useMemo(() => new Set(holes), [holes]);
  const turns = useMemo(() => new Map(arrows.map((arrow) => [arrow.cell, arrow.dir])), [arrows]);
  const portalPair = useMemo(() => {
    const pair = new Map<number, number>();
    portals.forEach(([a, b], index) => {
      pair.set(a, index);
      pair.set(b, index);
    });
    return pair;
  }, [portals]);
  const fellSet = useMemo(() => new Set(fallen ?? []), [fallen]);
  const thinBit = useMemo(() => new Map(thin.map((cell, bit) => [cell, bit])), [thin]);
  const exitCol = exit % cols;
  const exitRow = Math.floor(exit / cols);

  return (
    <div
      className={`ice-board ice-rink relative mx-auto${rows === cols ? " aspect-square" : ""} h-full max-h-full w-full max-w-full${solving ? " is-solving" : ""}`}
      style={rows === cols ? { ["--ice-cols" as string]: cols } : { ["--ice-cols" as string]: cols, aspectRatio: `${cols} / ${rows}` }}
    >
      <IceArt name="rink" className="ice-sheet-art" />
      <IceFrost cols={cols} rows={rows} />
      {marks && marks.length ? <SkateMarks marks={marks} cols={cols} rows={rows} /> : null}
      <div
        className="ice-board-grid puzzle-board grid h-full w-full"
        style={{
          gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
          gap: 2,
        }}
      >
        {/* The ball is a centred child of the cell it occupies — never drawn from
            pointer or pixel maths — so a slide moves it whole cells at a time. */}
        {Array.from({ length: cols * rows }, (_, cell) => {
          if (wall.has(cell)) return <div key={cell} className="ice-rock"><IceArt name="block" /></div>;
          const isBall = cell === ball;
          const turn = turns.get(cell);
          const bit = thinBit.get(cell);
          const brokenHole = bit !== undefined && (broken & (1 << bit)) !== 0;
          const pair = portalPair.get(cell);
          const isExit = cell === exit;
          const piece = isBall ? (
            <Ball fx={ballFx} />
          ) : pit.has(cell) ? (
            <span aria-label="Hole" className="ice-piece ice-hole"><IceArt name="hole" /></span>
          ) : brokenHole ? (
            <BrokenHole fresh={(fresh & (1 << bit!)) !== 0} />
          ) : pair !== undefined ? (
            <Portal pair={pair} flaring={flare === pair || flare === -1} sign={signs} />
          ) : bit !== undefined ? null : turn ? (
            <Chevron dir={turn} />
          ) : isExit ? (
            <ExitPlate pulse={nearPulse} />
          ) : cell === start ? (
            <span className="ice-start" />
          ) : null;

          const kind = isExit
            ? `ice-tile ice-goal${nearExit ? " is-near" : ""}`
            : bit !== undefined && !brokenHole
              ? "ice-tile ice-thin"
              : brokenHole
                ? "ice-tile ice-gone"
                : "ice-tile";
          return (
            <div key={cell} className={kind} aria-label={isExit ? "Exit" : undefined}>
              {bit !== undefined && !brokenHole ? (
                <span aria-label="Thin ice" className="ice-piece ice-thin-art"><IceArt name="thin" /></span>
              ) : null}
              {/* The redesign: the exit stays drawn under the ball that reached it (the win sinks the ball into it). */}
              {isExit && isBall ? <ExitPlate pulse={null} /> : null}
              {piece}
              {fellSet.has(cell) ? <span className="ice-fell-mark" data-reveal-fell={cell} aria-label="You fell here" /> : null}
            </div>
          );
        })}
      </div>

      <svg
        viewBox={`0 0 ${cols} ${rows}`}
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        {route && route.length > 1 && (
          <polyline
            points={route.map((cell) => `${(cell % cols) + 0.5},${Math.floor(cell / cols) + 0.5}`).join(" ")}
            fill="none"
            stroke={GOLD}
            strokeWidth={0.12}
            strokeLinecap="round"
            strokeDasharray={dotted === false ? undefined : "0.25 0.2"}
          />
        )}
      </svg>

      {solving ? (
        <div
          className="ice-solve"
          aria-hidden="true"
          style={{
            ["--ex" as string]: `${((exitCol + 0.5) / cols) * 100}%`,
            ["--ey" as string]: `${((exitRow + 0.5) / rows) * 100}%`,
          }}
        >
          <span className="ice-solve-frost" />
          <span className="ice-solve-ring" />
          {SHATTER.map(([x, y, s], index) => (
            <span
              key={index}
              className="ice-solve-shard"
              style={{
                left: `${x * 100}%`,
                top: `${y * 100}%`,
                ["--s" as string]: s,
                animationDelay: `${180 + ((index * 53) % 260)}ms`,
              }}
            />
          ))}
        </div>
      ) : null}
      {children}
    </div>
  );
}

/** A short frost trail behind the sliding ball (cells it has already crossed). */
export function IceTrail({ cells, cols, rows, fading }: { cells: number[]; cols: number; rows: number; fading: boolean }) {
  let d = "";
  let previous: number | null = null;
  for (const cell of cells) {
    const x = (cell % cols) + 0.5;
    const y = Math.floor(cell / cols) + 0.5;
    const adjacent =
      previous !== null &&
      Math.abs((previous % cols) - (cell % cols)) + Math.abs(Math.floor(previous / cols) - Math.floor(cell / cols)) === 1;
    d += `${adjacent ? "L" : "M"}${x} ${y} `;
    previous = cell;
  }
  return (
    <svg
      viewBox={`0 0 ${cols} ${rows}`}
      className={`ice-trail pointer-events-none absolute inset-0 h-full w-full${fading ? " is-fading" : ""}`}
      aria-hidden="true"
    >
      <path className="ice-trail-haze" d={d} />
      <path className="ice-trail-core" d={d} />
    </svg>
  );
}

const TRAIL_CELLS = 4;
/** Slides longer than this many squares play the long hiss. */
export const ICE_LONG_SLIDE_CELLS = 4;

interface SlideRun {
  from: number;
  fromMask: number;
  path: number[];
  fell: boolean;
  idx: number;
}

/**
 * Display-only effects of a slide, derived from the Stage's own visual ball:
 * which thin ice shows as broken (it breaks as the ball leaves it), the break,
 * portal flares, the fall into a hole and the frost trail. Dispatches the
 * iceslide.slide / slideLong / portal / crack / fall cues.
 */
export function useIceSlideFx({
  portals,
  pairs,
  thin,
  visualBall,
  animating,
  restCell,
  restMask,
}: {
  portals: Map<number, number>;
  pairs: [number, number][];
  thin: Map<number, number>;
  visualBall: { cell: number; jump: boolean } | null;
  animating: boolean;
  restCell: number;
  restMask: number;
}) {
  const run = useRef<SlideRun | null>(null);
  const [idx, setIdx] = useState(-1);
  const [flare, setFlare] = useState<number | null>(null);
  const [fall, setFall] = useState<{ cell: number; key: number } | null>(null);
  const [fresh, setFresh] = useState(0);
  const shown = useRef<number | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const begin = (from: number, fromMask: number, outcome: SlideOutcome) => {
    run.current = { from, fromMask, path: outcome.path, fell: outcome.fell, idx: -1 };
    setIdx(-1);
    // The ice hiss: a short one for a slide of up to four squares, a longer one past that (sound only), so the sound
    // lasts about as long as the slide; the stop's thump is the Stage's (it knows where the ball comes to rest).
    soundCue(outcome.path.length > ICE_LONG_SLIDE_CELLS ? "iceslide.slideLong" : "iceslide.slide");
  };

  useEffect(() => {
    const r = run.current;
    if (!r || !visualBall) return;
    let i = r.idx + 1;
    while (i < r.path.length && r.path[i] !== visualBall.cell) i++;
    if (i >= r.path.length) return;
    r.idx = i;
    setIdx(i);
    const cell = r.path[i]!;
    const before = i > 0 ? r.path[i - 1]! : r.from;
    if (visualBall.jump && portals.get(before) === cell) {
      setFlare(pairs.findIndex(([a, b]) => a === cell || b === cell));
      soundCue("iceslide.portal");
    }
    if (r.fell && i === r.path.length - 1) {
      setFall({ cell, key: Date.now() });
      soundCue("iceslide.fall");
    }
  }, [visualBall, portals, pairs]);

  useEffect(() => {
    if (flare === null) return;
    const timer = setTimeout(() => setFlare(null), 450);
    return () => clearTimeout(timer);
  }, [flare]);
  useEffect(() => {
    if (!fall) return;
    const timer = setTimeout(() => setFall(null), 420);
    return () => clearTimeout(timer);
  }, [fall]);

  const bitOf = (cell: number) => {
    const bit = thin.get(cell);
    return bit === undefined ? 0 : 1 << bit;
  };
  const r = run.current;
  let mask: number;
  if (animating && r) {
    mask = r.fromMask;
    for (let j = 0; j < idx && j < r.path.length; j++) mask |= bitOf(r.path[j]!);
    const here = idx >= 0 ? r.path[idx]! : r.from;
    // A fall ends on the broken cell itself: show it open.
    if (!(r.fell && idx === r.path.length - 1)) mask &= ~bitOf(here);
  } else {
    mask = restMask & ~bitOf(restCell);
  }

  useEffect(() => {
    const previous = shown.current;
    shown.current = mask;
    if (previous === null) return;
    const added = mask & ~previous;
    if (!added) return;
    setFresh((current) => current | added);
    soundCue("iceslide.crack");
    timers.current.push(setTimeout(() => setFresh((current) => current & ~added), 520));
  }, [mask]);

  // The trail: the last few cells already crossed in this slide.
  let trail: number[] = [];
  if (r) {
    const crossed = [r.from, ...r.path.slice(0, Math.max(0, animating ? idx : r.path.length - 1))];
    trail = crossed.slice(-TRAIL_CELLS - 1);
  }

  return { begin, mask, fresh, flare, fall, trail, trailFading: !animating };
}
