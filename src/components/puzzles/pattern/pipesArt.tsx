/**
 * Pipeline art. Presentation only. Since the polish plan (Joe's pick of 20 Nov 2026, earlier E1.4) the board draws the
 * old SVG pipework of the 13 Oct polish again (steel tubes, flanges and rivets, a hub, the blue lit network, the red
 * source pump, a red drip at each open end), at today's bigger pipe size: each arm runs into the board gap, so tubes
 * meet their neighbours'. The Blender sprites of the Pattern overhaul (15 Nov 2026) stay on disk and listed
 * (`pipeArtUrls`); the board no longer draws them. Nothing here reads or changes what the stage grades; water
 * directions come from the presentation-only BFS.
 */
import { memo, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";

import { PIPE_E, PIPE_N, PIPE_S, PIPE_W } from "@/lib/duel/logic";
import { PIPE_DRAIN_STEP_MS, PIPE_DRAIN_TILE_MS, PIPE_FLOW_TOTAL_MS, pipeTurnFx } from "./pipesFx";

/** How long a drained pipe keeps its wet layers, so the drain (pipesFx.ts) has water to run out: every drain ends by then. */
const PIPE_DRAIN_HOLD_MS = PIPE_FLOW_TOTAL_MS + PIPE_DRAIN_TILE_MS + PIPE_DRAIN_STEP_MS;

/** Each open side, as a rotation of the canonical north arm. */
export const PIPE_ARMS: { bit: number; turn: number; dx: number; dy: number }[] = [
  { bit: PIPE_N, turn: 0, dx: 0, dy: -1 },
  { bit: PIPE_E, turn: 90, dx: 1, dy: 0 },
  { bit: PIPE_S, turn: 180, dx: 0, dy: 1 },
  { bit: PIPE_W, turn: 270, dx: -1, dy: 0 },
];

/** The sprites (public/pattern-art/pipes/). */
export const PIPE_ART_BASE = "/pattern-art/pipes";
export const PIPE_SHAPES = ["end", "straight", "corner", "tee", "cross"] as const;
export type PipeShape = (typeof PIPE_SHAPES)[number];

/** Each shape's side-set as its sprite draws it: the open sides from north, clockwise. */
const CANONICAL: Record<PipeShape, number> = {
  end: PIPE_N,
  straight: PIPE_N | PIPE_S,
  corner: PIPE_N | PIPE_E,
  tee: PIPE_N | PIPE_E | PIPE_S,
  cross: PIPE_N | PIPE_E | PIPE_S | PIPE_W,
};

function turnMask(mask: number, turns: number): number {
  let out = 0;
  for (let bit = 0; bit < 4; bit++) if (mask & (1 << bit)) out |= 1 << ((bit + turns) % 4);
  return out;
}

/** The sprite and its quarter turns clockwise for a side-set (null for a tile with no pipe). */
export function pipeSprite(mask: number): { shape: PipeShape; turns: number } | null {
  for (const shape of PIPE_SHAPES) {
    for (let turns = 0; turns < 4; turns++) if (turnMask(CANONICAL[shape], turns) === (mask & 15)) return { shape, turns };
  }
  return null;
}

/** Each shape's distinct turns, each rendered with the key light top left (the richness pass, 15 Nov 2026). */
export const PIPE_TURNS: Record<PipeShape, number> = { end: 4, straight: 2, corner: 4, tee: 4, cross: 1 };

/** A pipe sprite's URL: the shape in its turn, dry or wet. */
export function pipeSpriteUrl(shape: PipeShape, turns: number, wet: boolean): string {
  return `${PIPE_ART_BASE}/${shape}-${turns % PIPE_TURNS[shape]}-${wet ? "wet" : "dry"}.webp`;
}

/**
 * How far each pipe sprite runs past every tile edge, as a share of the tile (pipes.py BLEED, 12 of 100). The board
 * crops it at half its gap (`--pipe-gap`), so a tube meets its neighbour's in the middle of the gap with no seam.
 * Presentation only: the tile button, its hit area and its box are unchanged.
 */
export const PIPE_BLEED = 0.12;

/** Every sprite the board draws (checks and preloading). */
export function pipeArtUrls(): string[] {
  return [
    `${PIPE_ART_BASE}/tile.webp`,
    `${PIPE_ART_BASE}/valve.webp`,
    `${PIPE_ART_BASE}/spill.webp`,
    ...PIPE_SHAPES.flatMap((shape) =>
      Array.from({ length: PIPE_TURNS[shape] }, (_, t) => [pipeSpriteUrl(shape, t, false), pipeSpriteUrl(shape, t, true)]).flat(),
    ),
  ];
}

/**
 * The board's shared clip for the ripples in the water channel (the old look, Joe's pick of 20 Nov 2026; earlier E1.4).
 * `id` keeps two boards' defs apart (the reveal draws two).
 */
export function PipeDefs({ id }: { id: string }) {
  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false" className="pointer-events-none absolute">
      <defs>
        <clipPath id={`${id}-channel`} clipPathUnits="userSpaceOnUse">
          <rect x={PIPE_SVG.channelX} y={-PIPE_SVG.reach} width={PIPE_SVG.channelW} height={50 + PIPE_SVG.reach} />
        </clipPath>
      </defs>
    </svg>
  );
}

/**
 * The pipework's geometry in its 0–100 tile box (the Pattern redesign, 14 Dec 2026, Joe's signed-off gallery round 4):
 * a turned steel cylinder 28 % of the tile across with a collar where it meets the next tile, a turned coupler with a
 * bore in the middle, and (joined to the water) a narrow lit water channel down the pipe's centre line. Each arm runs past
 * the tile edge into the board gap, cropped at its middle by `.pipe-turn` (the tile plus half the gap each side), so tubes
 * meet their neighbours'. Presentation only: the tile button, its box and hit area are unchanged.
 */
export const PIPE_SVG = {
  tubeX: 36,
  tubeW: 28,
  channelX: 46,
  channelW: 8,
  /** How far an arm runs past the tile edge, in tile units (as the sprites' PIPE_BLEED); cropped at half the gap. */
  reach: 12,
} as const;

/* The tile art as cached SVG images (one element a tile, so a 49-tile board paints at once: first-paint-check). Keyed
   by side-set, source and which layer. Steel lit as a cylinder from the top left: the north and east arms take `t`, the
   south and west arms (turned past 90°) its mirror `u`, so the light never flips side; `w` / `x` the same steel with
   the water's cool cast (joined pipes stay steel, gallery round 2), `c` / `d` the collars. */
const STEEL = [
  [0, "#3b414c"],
  [0.16, "#9aa2af"],
  [0.34, "#f4f6fa"],
  [0.52, "#c9ced7"],
  [0.78, "#7b8391"],
  [1, "#2d323b"],
] as const;
const STEEL_WET = [
  [0, "#2c4256"],
  [0.16, "#7fa3c0"],
  [0.34, "#e6f6ff"],
  [0.52, "#b2cde2"],
  [0.78, "#5f7f9c"],
  [1, "#22313f"],
] as const;
const COLLAR = [
  [0, "#2b3038"],
  [0.2, "#b9c0cb"],
  [0.4, "#ffffff"],
  [0.6, "#a6aebb"],
  [1, "#22262d"],
] as const;
const lin = (id: string, stops: readonly (readonly [number, string])[], mirror: boolean) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0">${(mirror ? [...stops].reverse().map(([o, c]) => [1 - o, c] as const) : stops)
    .map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`)
    .join("")}</linearGradient>`;
const GRADIENTS =
  lin("t", STEEL, false) +
  lin("u", STEEL, true) +
  lin("w", STEEL_WET, false) +
  lin("x", STEEL_WET, true) +
  lin("c", COLLAR, false) +
  lin("d", COLLAR, true) +
  '<radialGradient id="h" cx="0.5" cy="0.5" r="0.5" fx="0.34" fy="0.3"><stop offset="0" stop-color="#ffffff"/><stop offset="0.35" stop-color="#d7dbe2"/><stop offset="0.75" stop-color="#7c8492"/><stop offset="1" stop-color="#30353e"/></radialGradient>' +
  '<radialGradient id="b"><stop offset="0" stop-color="#0d1016"/><stop offset="0.7" stop-color="#1b1f27"/><stop offset="1" stop-color="#59616f"/></radialGradient>' +
  '<radialGradient id="p" cx="0.5" cy="0.5" r="0.5" fx="0.35" fy="0.3"><stop offset="0" stop-color="#ffb3b3"/><stop offset="0.45" stop-color="#ff4a4a"/><stop offset="1" stop-color="#8a0d16"/></radialGradient>' +
  // Round 3 (matched to the signed-off mockup): the pipework's soft drop shadow (the gallery's `drop`: 3.5 tile units
  // down, a 3-unit blur, 70 % black), the water's glow (`water`) and the source ring's red glow (`cap`).
  '<filter id="s" x="-40%" y="-40%" width="180%" height="200%"><feDropShadow dx="0" dy="3.5" stdDeviation="3" flood-color="#000" flood-opacity="0.7"/></filter>' +
  '<filter id="g" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.5" result="b"/><feComponentTransfer in="b" result="b2"><feFuncA type="linear" slope="1.1"/></feComponentTransfer><feMerge><feMergeNode in="b2"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
  '<filter id="r" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="6" result="b"/><feComponentTransfer in="b" result="b2"><feFuncA type="linear" slope="1.6"/></feComponentTransfer><feMerge><feMergeNode in="b2"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
  '<filter id="f" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="12"/></filter>';

function armsOf(mask: number) {
  return PIPE_ARMS.filter((arm) => mask & arm.bit);
}

/** The south and west arms are drawn turned 180° and 270°: their steel takes the mirrored gradient. */
const mirrored = (turn: number) => turn >= 180;

function tubesSvg(mask: number, wet: boolean): string {
  const r = PIPE_SVG.reach;
  const { tubeX, tubeW } = PIPE_SVG;
  return armsOf(mask)
    .map((arm) => {
      const m = mirrored(arm.turn);
      const steel = wet ? (m ? "x" : "w") : m ? "u" : "t";
      const collarW = tubeW * 1.32;
      const tube =
        `<rect x="${tubeX}" y="${-r}" width="${tubeW}" height="${50 + r}" fill="url(#${steel})" stroke="#14171c" stroke-width="1"/>` +
        `<rect x="${50 - collarW / 2}" y="4" width="${collarW}" height="7.5" rx="1.2" fill="url(#${m ? "d" : "c"})" stroke="#14171c" stroke-width="0.9"/>`;
      // The water channel: a narrow lit slot along the pipe's centre line, a dark edge, the lit water and a bright core.
      // Round 3 (as the signed-off mockup draws it): a dark navy slot down the tube's centre (10.5 units), a faint cyan
      // in it and a pale water core; the water's light is the fitting's eye and the bloom round the pipe.
      const water = wet
        ? `<rect x="44.75" y="${-r}" width="10.5" height="${50 + r}" fill="#0b3d63"/>` +
          `<rect x="46.75" y="${-r}" width="6.5" height="${50 + r}" fill="#45cfff" fill-opacity="0.22"/>` +
          `<rect x="49" y="${-r}" width="2" height="${50 + r}" fill="#e8fcff" fill-opacity="0.85"/>`
        : "";
      return `<g transform="rotate(${arm.turn} 50 50)">${tube}${water}</g>`;
    })
    .join("");
}

/** The coupler in the middle (today's round joint, turned steel with a bore); the source's is ringed red. */
function fittingsSvg(source: boolean, eyeWet: boolean): string {
  const ring = source ? `<circle cx="50" cy="50" r="24" fill="none" stroke="#ff3b3b" stroke-width="3.5" stroke-opacity="0.9" filter="url(#r)"/>` : "";
  return (
    `<circle cx="50" cy="50" r="23" fill="url(#h)" stroke="#14171c" stroke-width="1"/>` +
    `<circle cx="50" cy="50" r="12" fill="url(#b)" stroke="${eyeWet ? "#7fe6ff" : "#9aa2af"}" stroke-opacity="${eyeWet ? 0.9 : 0.6}" stroke-width="1"/>` +
    (eyeWet ? `<circle cx="50" cy="50" r="10" fill="#45cfff" filter="url(#g)"/>` : "") +
    ring
  );
}

/**
 * The source's valve: a small red handwheel on a stem in the corner of the source tile its pipes cross least (ties: top
 * right), so the pipe's shape always reads under it (Joe's note on round 2). Fixed to the tile, so it never swings with
 * the pipe's ratchet; it moves corner only when the turned pipe needs it to.
 */
export function pipeValveCorner(mask: number): { sx: number; sy: number } {
  const corners: [number, number][] = [
    [1, -1],
    [-1, -1],
    [1, 1],
    [-1, 1],
  ];
  const score = ([sx, sy]: [number, number]) =>
    armsOf(mask).filter((a) => (a.bit === PIPE_E && sx > 0) || (a.bit === PIPE_W && sx < 0) || (a.bit === PIPE_S && sy > 0) || (a.bit === PIPE_N && sy < 0)).length;
  const [sx, sy] = corners.reduce((best, c) => (score(c) < score(best) ? c : best), corners[0]!);
  return { sx, sy };
}

/** The valve's stem, from the coupler out to the wheel's hub (drawn with the source's pipework, under the coupler). */
function valveStemSvg(mask: number): string {
  const { sx, sy } = pipeValveCorner(mask);
  const line = (stroke: string, w: number) =>
    `<line x1="${50 + sx * 17}" y1="${50 + sy * 17}" x2="${50 + sx * 30}" y2="${50 + sy * 30}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round"/>`;
  return line("#2b3038", 7) + line("#b9c0cb", 3);
}

function valveSvg(mask: number): string {
  const { sx, sy } = pipeValveCorner(mask);
  const vx = 50 + sx * 30;
  const vy = 50 + sy * 30;
  const R = 15.5;
  const spokes = [0, 1, 2, 3]
    .map((k) => {
      const a = (k * Math.PI) / 2 + Math.PI / 4;
      return `<line x1="${vx}" y1="${vy}" x2="${(vx + Math.cos(a) * R).toFixed(2)}" y2="${(vy + Math.sin(a) * R).toFixed(2)}" stroke="#b5121e" stroke-width="4" stroke-linecap="round"/>`;
    })
    .join("");
  return (
    `<circle cx="${vx}" cy="${vy}" r="${R + 3}" fill="#ff3b3b" fill-opacity="0.35" filter="url(#f)"/>` +
    `<g class="v" filter="url(#s)">${spokes}<circle cx="${vx}" cy="${vy}" r="${R}" fill="none" stroke="url(#p)" stroke-width="5"/>` +
    `<circle cx="${vx}" cy="${vy}" r="${R}" fill="none" stroke="#ffd1d1" stroke-width="1.2" stroke-dasharray="${(R * 1.6).toFixed(1)} ${R * 10}" stroke-opacity="0.8" transform="rotate(200 ${vx} ${vy})"/>` +
    `<circle cx="${vx}" cy="${vy}" r="5" fill="url(#p)" stroke="#5a0810" stroke-width="0.8"/></g>`
  );
}

/** The valve wheel turns about its own hub (the win opens it): its hub as a transform origin in the drawn box. */
function valveOrigin(mask: number): CSSProperties {
  const { sx, sy } = pipeValveCorner(mask);
  const r = PIPE_SVG.reach;
  const at = (v: number) => `${(((v + r) / (100 + 2 * r)) * 100).toFixed(2)}%`;
  return { transformOrigin: `${at(50 + sx * 30)} ${at(50 + sy * 30)}` };
}

const artCache = new Map<string, string>();
/**
 * One layer of a tile's pipework as an SVG data URL, drawn in a box 12 tile units larger than the tile on every side
 * (the arms run into the board gap; `.pipe-turn` crops them at its middle): "dry" (the steel tubes with the fittings),
 * "wet" (the blue tube and its water) or "top" (the fittings again, over the water).
 */
export function pipeArtUrl(mask: number, source: boolean, layer: "dry" | "wet" | "top" | "valve", eyeWet = false): string {
  const key = `${mask}|${source ? 1 : 0}|${layer}|${eyeWet ? 1 : 0}`;
  const hit = artCache.get(key);
  if (hit) return hit;
  const r = PIPE_SVG.reach;
  const body =
    layer === "valve"
      ? valveSvg(mask)
      : layer === "dry"
        ? `<g filter="url(#s)">${(source ? valveStemSvg(mask) : "") + tubesSvg(mask, false) + fittingsSvg(source, false)}</g>`
        : layer === "wet"
          ? tubesSvg(mask, true)
          : fittingsSvg(source, eyeWet);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-r} ${-r} ${100 + 2 * r} ${100 + 2 * r}"><defs>${GRADIENTS}</defs>${body}</svg>`;
  const url = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  artCache.set(key, url);
  return url;
}

/**
 * One tile's pipework: lit grey steel tubes, collars and a fitting (cached SVG images, `pipeArtUrl`), dry under wet
 * (the same steel with water in a lit channel down its middle, drawn only while the water is in it) in its own
 * clipping box, so water can run in and drain out (pipesFx.ts); on the source, a red ring round its fitting and a
 * small valve handwheel in its free corner (`pipeValveCorner`, outside the turning box, so the pipe's shape always
 * reads); a lit red cap at each open end of the network (`leakArms`). Memoised on its primitive
 * props (a board is 49 of these and the round clocks re-render the stage ten times a second).
 */
export const PipeArt = memo(function PipeArt({
  defs,
  mask,
  wet,
  source,
  leakArms = 0,
  turnKey,
  turnDir = 1,
  inflow = 0,
}: {
  /** The board's PipeDefs id. */
  defs: string;
  mask: number;
  wet: boolean;
  source: boolean;
  /** Open sides of a wet pipe that nothing joins: the water drips there. */
  leakArms?: number;
  /** Changes on every turn; plays the quarter-turn. */
  turnKey: number;
  /** The last turn's direction: 1 clockwise, -1 anticlockwise. */
  turnDir?: 1 | -1;
  /** The arms water enters through (towards the source): their ripples run inwards. */
  inflow?: number;
}) {
  const turnRef = useRef<HTMLSpanElement>(null);
  const lastTurn = useRef(turnKey);
  const sprite = pipeSprite(mask);

  useLayoutEffect(() => {
    if (turnKey === lastTurn.current) return;
    lastTurn.current = turnKey;
    // The pipework ratchets in from where the tile was, in two clicks (pipesFx.ts; a crossfade under reduced motion).
    // Only the art turns; the tile button, its box and hit area never move.
    pipeTurnFx(turnRef.current, turnDir);
  }, [turnKey, turnDir]);

  // The wet layers are drawn only while the water is in the pipe, and for a moment after it leaves (the drain runs on
  // them, pipesFx.ts): a dry tile is one SVG, so a 49-tile board stays light enough to paint at once (first-paint-check).
  const [wetShown, setWetShown] = useState(wet);
  useEffect(() => {
    if (wet) {
      setWetShown(true);
      return;
    }
    const t = setTimeout(() => setWetShown(false), PIPE_DRAIN_HOLD_MS);
    return () => clearTimeout(t);
  }, [wet]);
  const showWet = wet || wetShown;

  const arms = PIPE_ARMS.filter((arm) => mask & arm.bit);
  const r = PIPE_SVG.reach;
  return (
    <span className="pipe-art" aria-hidden="true">
      {sprite ? (
        <span ref={turnRef} className="pipe-turn" data-pipe-turns={sprite.turns}>
          <span className="pipe-frame">
            <img className="pipe-svg" data-pipe-layer="dry" src={pipeArtUrl(mask, source, "dry")} alt="" draggable={false} />
          </span>
          {/* The water: the blue tube and its rippling water in their own clipping box, so water can run in from the
              side it enters by (pipesFx); the fittings drawn again over it. */}
          <span className="pipe-wet" data-wet={wet ? "true" : undefined}>
            <span className="pipe-wet-in">
              {showWet ? (
                <span className="pipe-frame">
                  <img className="pipe-svg" data-pipe-layer="wet" src={pipeArtUrl(mask, source, "wet")} alt="" draggable={false} />
                  <svg viewBox={`${-r} ${-r} ${100 + 2 * r} ${100 + 2 * r}`} className="pipe-svg" aria-hidden="true">
                    {arms.map((arm) => (
                      <g key={arm.bit} transform={`rotate(${arm.turn} 50 50)`} clipPath={`url(#${defs}-channel)`}>
                        <g className={inflow & arm.bit ? "pipe-ripple pipe-ripple-in" : "pipe-ripple"}>
                          {[-24, -12, 0, 12, 24, 36, 48, 60].map((y) => (
                            <rect key={y} x="49" y={y} width="2" height="4.5" rx="1" className="pipe-ripple-dot" />
                          ))}
                        </g>
                      </g>
                    ))}
                  </svg>
                </span>
              ) : null}
            </span>
          </span>
          {showWet ? (
            <span className="pipe-frame">
              <img className="pipe-svg" data-pipe-layer="top" src={pipeArtUrl(mask, source, "top", wet)} alt="" draggable={false} />
            </span>
          ) : null}
        </span>
      ) : null}
      {/* The source's valve: a small handwheel in the tile's free corner, fixed to the tile (never turned with the pipe). */}
      {source && sprite ? (
        <span className="pipe-frame pipe-valve-frame">
          <img className="pipe-svg pipe-valve" data-pipe-layer="valve" src={pipeArtUrl(mask, true, "valve")} alt="" draggable={false} style={valveOrigin(mask)} />
        </span>
      ) : null}
      {/* A lit red cap at each open end of the network, at that arm's mouth (north, turned to its side). */}
      {PIPE_ARMS.filter((arm) => leakArms & arm.bit).map((arm) => (
        <span key={arm.bit} className="pipe-spill" data-pipe-leak={arm.bit} style={{ transform: `rotate(${arm.turn}deg)` }}>
          <span className="pipe-leak" />
        </span>
      ))}
    </span>
  );
});

/**
 * The solve-time rush through one tile: a bright water front in through its inflow arms, out of the rest. Each arm is a
 * bar that grows from its start (a scale, transform only), so the rush runs along the path.
 */
export function PipeSurge({
  mask,
  inflow,
  delay,
  step,
}: {
  mask: number;
  inflow: number;
  delay: number;
  step: number;
}) {
  const half = step / 2;
  return (
    <svg viewBox="0 0 100 100" className="pipe-surge pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
      {PIPE_ARMS.filter((arm) => mask & arm.bit).map((arm) => {
        const into = Boolean(inflow & arm.bit);
        const style = {
          "--surge-delay": `${Math.round(into ? delay : delay + half)}ms`,
          "--surge-ms": `${Math.max(30, Math.round(half))}ms`,
          // In through the edge: grows from the edge towards the centre; out: from the centre towards the edge.
          transformOrigin: into ? "50% 0%" : "50% 100%",
        } as CSSProperties;
        return (
          <g key={arm.bit} transform={`rotate(${arm.turn} 50 50)`}>
            <rect x="45.5" y="0" width="9" height="50" rx="4.5" className="pipe-surge-line" style={style} />
          </g>
        );
      })}
      <circle
        cx="50"
        cy="50"
        r="12"
        className="pipe-surge-hub"
        style={{ "--surge-delay": `${Math.round(delay + half * 0.8)}ms` } as CSSProperties}
      />
    </svg>
  );
}
