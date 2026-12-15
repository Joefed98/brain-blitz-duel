/**
 * Gridlock (unblock) art, pattern polish 13 Oct 2026, rendered sprites since the Pattern overhaul (15 Nov 2026).
 * Presentation only: the
 * car park, the cars and the exit drive-out. Nothing here reads or changes
 * moves, positions or submission; every car is drawn inside its own vehicle
 * box (the drag target), and the 7 × 7 grid box is exactly what the drag maths
 * measures.
 */
import { createContext, memo, useContext, useId, useLayoutEffect, useMemo, useRef } from "react";

import { gameFxVariant } from "@/lib/fx/kit";

import { UNBLOCK_COLS, UNBLOCK_EXIT_ROW } from "@/lib/duel/types";

import { LitCar, LitLotArt, RIM_UNITS, litLotSize } from "./unblockLit";

/** Kerb thickness around the bays (7 × 7, or Easy's 6 × 6), as a % of the whole lot. */
export const UNBLOCK_WALL = 4.5;

const V = 1000; // lot art viewBox
const W0 = (UNBLOCK_WALL / 100) * V; // kerb in art units

/**
 * The lot's size, columns and rows (the difficulty levels, 15 Nov 2026: Easy's lot is 6 × 6; every other lot 7 × 7).
 * UnblockLot provides it; every car, ghost and effect inside the lot reads it, so a bay is 100 / n % of the grid box.
 */
export const UnblockColsContext = createContext<number>(UNBLOCK_COLS);
export function useUnblockCols(): number {
  return useContext(UnblockColsContext);
}

/**
 * How the lot is drawn: "sprite" today's rendered sprites (every stamp before the Pattern redesign), "lit" the
 * redesign's lit look (unblockRev 5; unblockLit.tsx). Presentation only.
 */
export type UnblockLook = "sprite" | "lit";

/** The lot's rows and exit row beside its columns (the Pattern redesign's tall lots), and how it is drawn. */
export interface UnblockLotShape {
  cols: number;
  rows: number;
  exit: number;
  look: UnblockLook;
}
const SQUARE: UnblockLotShape = { cols: UNBLOCK_COLS, rows: UNBLOCK_COLS, exit: UNBLOCK_EXIT_ROW, look: "sprite" };
export const UnblockShapeContext = createContext<UnblockLotShape>(SQUARE);
export function useUnblockShape(): UnblockLotShape {
  return useContext(UnblockShapeContext);
}

/**
 * The kerb round the bays as a % of the lot's width (x) and height (y): today's 4.5 % each way on a square sprite lot;
 * the lit lot's thinner frame (RIM_UNITS of a bay) on its own width and height.
 */
export function unblockWalls(shape: Pick<UnblockLotShape, "cols" | "rows" | "look">): { x: number; y: number } {
  if (shape.look !== "lit") return { x: UNBLOCK_WALL, y: UNBLOCK_WALL };
  const { w, h } = litLotSize(shape.cols, shape.rows);
  return { x: (RIM_UNITS / w) * 100, y: (RIM_UNITS / h) * 100 };
}

function cleanId(raw: string) {
  return `ub${raw.replace(/[^a-zA-Z0-9_-]/g, "")}`;
}

/**
 * Sprite art (the Pattern overhaul, 15 Nov 2026, look A; docs/design/game-art/pattern/source/unblock.py): glossy
 * painted toy cars and the dark lot, rendered in Blender. Each car image is exactly its vehicle box (2 or 3 bays long,
 * one wide), so nothing is drawn outside the box the drag maths uses; vertical cars have their own renders (the light
 * stays at the top left).
 */
export const UNBLOCK_ART_BASE = "/pattern-art/unblock";
/** Muted body colours (none near gold), by vehicle id; the gold car (id 0) is the only gold thing on the lot. */
export const UNBLOCK_BODIES = ["blue", "teal", "red", "violet", "green", "silver"] as const;

/** The sprite a vehicle draws. */
export function unblockCarSprite(id: number, axis: "h" | "v", len: number): string {
  if (id === 0) return `${UNBLOCK_ART_BASE}/gold-2h.webp`;
  const body = UNBLOCK_BODIES[(Math.abs(id) - 1 + UNBLOCK_BODIES.length) % UNBLOCK_BODIES.length]!;
  return `${UNBLOCK_ART_BASE}/${body}-${len >= 3 ? 3 : 2}${axis}.webp`;
}

export const UNBLOCK_LOT_SPRITE = `${UNBLOCK_ART_BASE}/lot.webp`;
/** Easy's 6 × 6 lot (the same kerb, six bays a side; docs/design/game-art/pattern/source/unblock.py `lot-6`). */
export const UNBLOCK_LOT6_SPRITE = `${UNBLOCK_ART_BASE}/lot-6.webp`;

/** The rendered lot for a lot of `n` bays a side. */
export function unblockLotSprite(n: number): string {
  return n === 6 ? UNBLOCK_LOT6_SPRITE : UNBLOCK_LOT_SPRITE;
}

/** The static car park: the rendered lot, with the exit's gold markings drawn over it. Rendered once per board. */
const LotArt = memo(function LotArt({ base, n }: { base: string; n: number }) {
  const CELL = (V - 2 * W0) / n;
  const EXIT_Y = W0 + UNBLOCK_EXIT_ROW * CELL;
  const gapMid = EXIT_Y + CELL / 2;
  return (
    <>
      <img className="unblock-lot-sprite" src={unblockLotSprite(n)} alt="" aria-hidden="true" draggable={false} decoding="async" />
      <svg className="unblock-lot-art" viewBox={`0 0 ${V} ${V}`} preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id={`${base}-exitglow`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="var(--primary)" stopOpacity="0" />
            <stop offset="1" stopColor="var(--primary)" stopOpacity="0.16" />
          </linearGradient>
        </defs>
        {/* The exit lane: a gold centre dash leading to the gap, chevrons in the gap. */}
        <rect x={V - W0 - CELL * 2} y={EXIT_Y} width={CELL * 2 + W0} height={CELL} fill={`url(#${base}-exitglow)`} />
        <line x1={W0 + 20} y1={gapMid} x2={V - W0 - 10} y2={gapMid} stroke="var(--primary)" strokeOpacity="0.3" strokeWidth="5" strokeDasharray="26 22" />
        <g stroke="var(--primary)" strokeWidth="3" strokeOpacity="0.8">
          <line x1={V - W0 - 8} y1={EXIT_Y + 2} x2={V} y2={EXIT_Y + 2} />
          <line x1={V - W0 - 8} y1={EXIT_Y + CELL - 2} x2={V} y2={EXIT_Y + CELL - 2} />
        </g>
        <g fill="none" stroke="var(--primary)" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">
          <polyline points={`${V - W0 + 6},${gapMid - 22} ${V - W0 + 20},${gapMid} ${V - W0 + 6},${gapMid + 22}`} />
          <polyline points={`${V - W0 + 22},${gapMid - 22} ${V - W0 + 36},${gapMid} ${V - W0 + 22},${gapMid + 22}`} strokeOpacity="0.55" />
        </g>
      </svg>
    </>
  );
});

/** The board frame: kerb and tarmac around the measured grid (7 × 7, or `cols` × `cols`). */
export function UnblockLot({
  size,
  cols = UNBLOCK_COLS,
  rows,
  exit = UNBLOCK_EXIT_ROW,
  look = "sprite",
  finish,
  gridRef,
  celebrate,
  glint,
  children,
}: {
  size?: number | undefined;
  /** The lot's size (`unblockCols(puzzle)`); 7 by default. */
  cols?: number | undefined;
  /** The lot's rows when they aren't its columns (unblockRev 5's tall lots; `unblockLot(puzzle)`). */
  rows?: number | undefined;
  /** The exit's row (`unblockLot(puzzle).exit`); 2 by default. */
  exit?: number | undefined;
  /** How the lot is drawn (the lit look on unblockRev 5). */
  look?: UnblockLook | undefined;
  /** The round's in-world finish on the lot (the lit look's gate, lane, dimming and hazards). */
  finish?: "win" | "loss" | null | undefined;
  gridRef?: React.Ref<HTMLDivElement> | undefined;
  celebrate?: boolean | undefined;
  /** The lane-cleared glint (stage 2): a new key plays it once, from the gold car's nose to the exit. */
  glint?: { key: number; fromCol: number } | null | undefined;
  children?: React.ReactNode;
}) {
  const base = cleanId(useId());
  const R = rows ?? cols;
  const shape = useShape(cols, R, exit, look);
  const lit = look === "lit";
  const walls = unblockWalls(shape);
  const art = lit ? litLotSize(cols, R) : null;
  return (
    <UnblockColsContext.Provider value={cols}>
      <UnblockShapeContext.Provider value={shape}>
        <div
          className="unblock-lot"
          data-celebrate={celebrate ? "on" : undefined}
          data-unblock-cols={cols}
          data-unblock-rows={lit ? R : undefined}
          data-look={lit ? "lit" : undefined}
          data-finish={lit && finish ? finish : undefined}
          style={
            lit
              ? { aspectRatio: `${art!.w} / ${art!.h}`, ...(size ? { width: size, height: (size * art!.h) / art!.w } : null) }
              : size
                ? { width: size, height: size }
                : undefined
          }
        >
          {lit ? <LitLotArt cols={cols} rows={R} exit={exit} /> : <LotArt base={base} n={cols} />}
          {glint ? <UnblockLaneGlint key={glint.key} fromCol={glint.fromCol} /> : null}
          <div ref={gridRef} className="unblock-grid" style={lit ? litGridStyle(walls, cols, R, exit) : undefined}>
            {children}
          </div>
        </div>
      </UnblockShapeContext.Provider>
    </UnblockColsContext.Provider>
  );
}

/**
 * The lit lot's grid box (inside the frame) and, for the win's clip (unblock.css), the gate in the grid's own terms: the
 * gap's top and bottom (the gallery's 3 px of a 50 px bay inside the exit row) and how far past the grid's right edge the
 * frame reaches, so the gold car drives out through the gate and is hidden by the frame everywhere else.
 */
function litGridStyle(walls: { x: number; y: number }, cols: number, rows: number, exit: number): React.CSSProperties {
  const inset = 0.06; // of a bay
  return {
    inset: `${walls.y}% ${walls.x}%`,
    ["--ub-gate-a" as string]: `${((exit + inset) * 100) / rows}%`,
    ["--ub-gate-b" as string]: `${((exit + 1 - inset) * 100) / rows}%`,
    ["--ub-gate-x" as string]: `${100 + ((RIM_UNITS / 100 + 0.1) * 100) / cols}%`,
  };
}

function useShape(cols: number, rows: number, exit: number, look: UnblockLook): UnblockLotShape {
  return useMemo(() => ({ cols, rows, exit, look }), [cols, rows, exit, look]);
}

/** One car (len 2) or van (len 3): its rendered sprite (the lit look: its drawn car), filling its vehicle box exactly. */
export const UnblockCarArt = memo(function UnblockCarArt({
  id,
  axis,
  len,
}: {
  id: number;
  axis: "h" | "v";
  len: number;
}) {
  const { look } = useUnblockShape();
  if (look === "lit") return <LitCar id={id} axis={axis} len={len} />;
  return (
    <img
      className="unblock-car-art unblock-car-sprite"
      src={unblockCarSprite(id, axis, len)}
      alt=""
      aria-hidden="true"
      draggable={false}
      decoding="async"
    />
  );
});

/** Speed streaks and an exit burst along the exit lane while the gold car drives out. */
export function UnblockExitFx({ fromCol }: { fromCol: number }) {
  const N = useUnblockCols();
  const shape = useUnblockShape();
  const walls = unblockWalls(shape);
  // The kerb, measured in grid widths, so the lane runs out through the gap.
  const wall = (walls.x / (100 - 2 * walls.x)) * 100;
  return (
    <div
      className="unblock-exit-fx"
      aria-hidden="true"
      style={{
        top: `${(shape.exit * 100) / shape.rows}%`,
        height: `${100 / shape.rows}%`,
        left: 0,
        right: `-${wall}%`,
        ["--lane-from" as string]: `${(fromCol * 100) / (N + (wall * N) / 100)}%`,
      }}
    >
      <span className="unblock-streak" style={{ top: "22%", animationDelay: "150ms" }} />
      <span className="unblock-streak" style={{ top: "42%", animationDelay: "90ms" }} />
      <span className="unblock-streak" style={{ top: "60%", animationDelay: "190ms" }} />
      <span className="unblock-streak" style={{ top: "78%", animationDelay: "120ms" }} />
      <span className="unblock-exit-burst" />
    </div>
  );
}

/** The glint's length in each effects-kit variant (≤ 900 ms; reduced motion a crossfade with no movement). */
export const UNBLOCK_GLINT_MS = { full: 560, lite: 340, reduced: 240 } as const;

/**
 * The gold car's lane just cleared (stage 2, display only): a light band runs along the exit lane, from the gold car's
 * nose out through the gap, on the lot's art layer under the cars (pointer-events none; nothing in the lane to cover,
 * it is clear). Transform and opacity only (Web Animations), the variant from the effects kit: lite shorter, reduced
 * motion a still glow along the lane fading in and out. Plays once a key (UnblockLot keys it on the clearing move).
 */
function UnblockLaneGlint({ fromCol }: { fromCol: number }) {
  const N = useUnblockCols();
  const shape = useUnblockShape();
  const walls = unblockWalls(shape);
  const band = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = band.current;
    if (!el || typeof el.animate !== "function") return;
    const variant = gameFxVariant("slide");
    try {
      if (variant === "reduced") {
        el.style.width = "100%"; // a still glow along the whole lane (set once, never animated)
        el.animate([{ opacity: 0 }, { opacity: 0.7, offset: 0.5 }, { opacity: 0 }], { duration: UNBLOCK_GLINT_MS.reduced, easing: "ease-out" });
      } else {
        el.animate(
          [
            { transform: "translateX(-100%)", opacity: 0 },
            { transform: "translateX(40%)", opacity: 1, offset: 0.3 },
            { transform: "translateX(260%)", opacity: 0 },
          ],
          { duration: variant === "full" ? UNBLOCK_GLINT_MS.full : UNBLOCK_GLINT_MS.lite, easing: "cubic-bezier(0.3, 0, 0.4, 1)" },
        );
      }
    } catch {
      /* presentation only */
    }
  }, []);
  // The lane in lot units: the bays sit inside the kerb (UNBLOCK_WALL each side), the band runs to the lot's edge.
  const bay = (100 - 2 * walls.x) / N;
  const bayY = (100 - 2 * walls.y) / shape.rows;
  return (
    <span
      className="unblock-lane-glint"
      aria-hidden="true"
      data-unblock-glint={fromCol}
      style={{ top: `${walls.y + shape.exit * bayY}%`, height: `${bayY}%`, left: `${walls.x + Math.min(N, fromCol) * bay}%` }}
    >
      <span ref={band} className="unblock-lane-glint-band" />
    </span>
  );
}
