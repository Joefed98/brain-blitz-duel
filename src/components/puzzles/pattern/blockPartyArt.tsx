/**
 * Tessellate (blockparty) art, pattern polish 13 Oct 2026; the Pattern overhaul's look A (15 Nov 2026): Blender
 * sprites (public/pattern-art/blockparty/, docs/design/game-art/pattern/source/blockparty.py), one image per board
 * cell: brass studs for the pegs, satin recesses for the free squares and a glossy lacquered block per piece square.
 * Presentation only: every image is exactly its cell's box, so what you see is what the drop counts. Stage 2 (the
 * effects): the drop's flash on the covered squares and the completion shine across the board; the pieces' own
 * movement (pick-up, drop, a refused move) goes through the effects kit (src/lib/fx/kit.ts) in BlockPartyPuzzle.
 */
import { createContext, memo, useContext, useId, useMemo } from "react";

import { BLOCK_COLS as N, type BlockPlacement } from "@/lib/duel/types";

const U = 100; // one cell in art units
const GAP = 5; // inset from the cell edge
const RADIUS = 11;

interface ArtIds {
  rim: string;
  face: string;
  shine: string;
  /** The lit look's gradient and filter ids start with this (BlockLitContext). */
  lit: string;
}
const IdsContext = createContext<ArtIds | null>(null);

const cleanId = (raw: string) => `bp${raw.replace(/[^a-zA-Z0-9_-]/g, "")}`;

type Pt = [number, number];

/**
 * The outline of a set of [row, col] cells, shrunk inward by `inset` and with
 * rounded corners, as an SVG path in art units.
 */
export function pieceOutline(cells: Pt[], inset: number, radius = RADIUS): string {
  const has = new Set(cells.map(([r, c]) => `${r},${c}`));
  const edges = new Map<string, Pt>();
  const add = (from: Pt, to: Pt) => edges.set(`${from[0]},${from[1]}`, to);
  // Clockwise on screen (interior on the right of each edge), in [x, y] cell units.
  for (const [r, c] of cells) {
    if (!has.has(`${r - 1},${c}`)) add([c, r], [c + 1, r]);
    if (!has.has(`${r},${c + 1}`)) add([c + 1, r], [c + 1, r + 1]);
    if (!has.has(`${r + 1},${c}`)) add([c + 1, r + 1], [c, r + 1]);
    if (!has.has(`${r},${c - 1}`)) add([c, r + 1], [c, r]);
  }
  const first = edges.keys().next().value;
  if (!first) return "";
  const loop: Pt[] = [];
  let key: string = first;
  for (let guard = 0; guard < 64; guard++) {
    const [x, y] = key.split(",").map(Number) as Pt;
    loop.push([x, y]);
    const next = edges.get(key);
    if (!next) break;
    key = `${next[0]},${next[1]}`;
    if (key === first) break;
  }
  // Keep only the corners (where the direction turns).
  const corners = loop.filter((p, i) => {
    const a = loop[(i - 1 + loop.length) % loop.length]!;
    const b = loop[(i + 1) % loop.length]!;
    return (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]) !== 0;
  });
  const unit = (from: Pt, to: Pt): Pt => {
    const len = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
    return [(to[0] - from[0]) / len, (to[1] - from[1]) / len];
  };
  // Offset each corner by the inward normals of its two edges.
  const shrunk = corners.map((p, i) => {
    const a = corners[(i - 1 + corners.length) % corners.length]!;
    const b = corners[(i + 1) % corners.length]!;
    const d1 = unit(a, p);
    const d2 = unit(p, b);
    return [p[0] * U + inset * (-d1[1] - d2[1]), p[1] * U + inset * (d1[0] + d2[0])] as Pt;
  });
  let d = "";
  shrunk.forEach((p, i) => {
    const a = shrunk[(i - 1 + shrunk.length) % shrunk.length]!;
    const b = shrunk[(i + 1) % shrunk.length]!;
    const toA = unit(p, a);
    const toB = unit(p, b);
    const start: Pt = [p[0] + toA[0] * radius, p[1] + toA[1] * radius];
    const end: Pt = [p[0] + toB[0] * radius, p[1] + toB[1] * radius];
    d += `${i === 0 ? "M" : "L"}${start[0].toFixed(1)} ${start[1].toFixed(1)}Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${end[0].toFixed(1)} ${end[1].toFixed(1)}`;
  });
  return `${d}Z`;
}

/** Shared gradients for one board or tray; ids are unique per render. */
export function BlockArtDefs({ children }: { children: React.ReactNode }) {
  const base = cleanId(useId());
  const ids = useMemo(() => ({ rim: `${base}-rim`, face: `${base}-face`, shine: `${base}-shine`, lit: `${base}-lit` }), [base]);
  const lit = useContext(BlockLitContext);
  return (
    <IdsContext.Provider value={ids}>
      <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id={ids.rim} x1="0" y1="0" x2="0.35" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.55" className="bp-rim-top" />
            <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.55" stopColor="#000" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.5" className="bp-rim-bottom" />
          </linearGradient>
          <linearGradient id={ids.face} x1="0" y1="0" x2="0.3" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.2" className="bp-face-top" />
            <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.16" className="bp-face-bottom" />
          </linearGradient>
          <radialGradient id={ids.shine} cx="0.35" cy="0.3" r="0.8">
            <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
            <stop offset="0.5" stopColor="var(--primary)" stopOpacity="0.55" />
            <stop offset="1" stopColor="var(--primary)" stopOpacity="0" />
          </radialGradient>
          {lit ? <LitDefs id={ids.lit} cell={lit.cell} shelf={lit.shelf} /> : null}
          {lit?.jewel ? <JewelDefs id={ids.lit} /> : null}
        </defs>
      </svg>
      {children}
    </IdsContext.Provider>
  );
}

/** The Blender sprites (docs/design/game-art/pattern/source/blockparty.py): one image per board cell. */
export const BLOCK_ART_DIR = "/pattern-art/blockparty";
/**
 * The sprites' version, appended to every sprite URL (Joe, 16 Nov 2026): the URLs never changed when stage 2 re-rendered
 * the studs and the tray blocks, so a phone that had loaded stage 1 could keep drawing the old engraved studs and flat
 * tray blocks from its cache. The first 8 hex of the SHA-256 of every sprite file, in name order;
 * pattern-overhaul-blockparty-levels-check fails until it matches the files (re-run it after re-rendering).
 */
export const BLOCK_ART_HASH = "7d4d78b5";
const sprite = (file: string) => `${BLOCK_ART_DIR}/${file}.webp?v=${BLOCK_ART_HASH}`;
/** Each piece's sprite colour, index for index the piece colours (BlockPartyPuzzle PIECE_COLOURS; cyan and slate are Expert's U and P, stage 3). */
export const BLOCK_SPRITE_COLOURS = ["red", "blue", "green", "purple", "pink", "orange", "brown", "yellow", "white", "cyan", "slate"] as const;
export const blockSprite = (piece: number) =>
  sprite(`block-${BLOCK_SPRITE_COLOURS[piece] ?? BLOCK_SPRITE_COLOURS[BLOCK_SPRITE_COLOURS.length - 1]}`);
/**
 * The tray's own render of the same lacquered block (stage 2, Joe: the tray read flatter than the board): a rounder,
 * deeper bevel so the gloss and its highlight still read at the tray's third-size cells.
 */
export const trayBlockSprite = (piece: number) =>
  sprite(`tray-${BLOCK_SPRITE_COLOURS[piece] ?? BLOCK_SPRITE_COLOURS[BLOCK_SPRITE_COLOURS.length - 1]}`);
export const BLOCK_WELL_SPRITE = sprite("well");
export const BLOCK_PEG_SPRITE = sprite("peg");

/**
 * One piece (the Pattern overhaul, 15 Nov 2026; look A): a glossy lacquered block in each of its squares, drawn
 * exactly inside that square's box (the sprite is the cell; its block and shadow sit within it).
 */
export const PieceArt = memo(function PieceArt({
  cells,
  piece,
  tray,
}: {
  cells: Pt[];
  /** The piece's index (its colour). */
  piece: number;
  /** Drawn in the tray: the tray's render of the same block (stage 2). */
  tray?: boolean | undefined;
}) {
  const lit = useContext(BlockLitContext);
  const ids = useContext(IdsContext);
  if (lit && ids) return <LitPiece cells={cells} piece={piece} id={ids.lit} cell={lit.cell} />;
  const href = tray ? trayBlockSprite(piece) : blockSprite(piece);
  return (
    <>
      {cells.map(([r, c]) => (
        <image key={`${r},${c}`} className="bp-block" href={href} x={c * U} y={r * U} width={U} height={U} preserveAspectRatio="none" />
      ))}
    </>
  );
});

/** The board's width in cells: 6, or 7 on blockRev 1 (depth batch 4); BlockBoard provides it. */
export const BlockColsContext = createContext(N);

/** Cells of a placement as [row, col]. */
const rowCol = (cell: number, n: number = N): Pt => [Math.floor(cell / n), cell % n];

/** The static pegboard (look A): the dark slab, a satin recess in every square and a brass stud on each peg. */
export const BlockBoardArt = memo(function BlockBoardArt({ blockers }: { blockers: number[] }) {
  const n = useContext(BlockColsContext);
  const lit = useContext(BlockLitContext);
  const ids = useContext(IdsContext);
  const pegs = new Set(blockers);
  const S = n * U;
  if (lit && ids) return <LitBoard blockers={blockers} n={n} id={ids.lit} cell={lit.cell} />;
  return (
    <svg className="bp-board-art" viewBox={`0 0 ${S} ${S}`} aria-hidden="true">
      <rect className="bp-slab" x="0" y="0" width={S} height={S} rx="22" />
      {Array.from({ length: n * n }, (_, cell) => {
        const [r, c] = rowCol(cell, n);
        return (
          <image
            key={cell}
            className={pegs.has(cell) ? "bp-peg" : "bp-well"}
            href={pegs.has(cell) ? BLOCK_PEG_SPRITE : BLOCK_WELL_SPRITE}
            x={c * U}
            y={r * U}
            width={U}
            height={U}
            preserveAspectRatio="none"
          />
        );
      })}
    </svg>
  );
});

/** Placed pieces on the board, with the lock-tight pulse on each piece when the board is solved. */
export function BlockPiecesArt({
  placements,
  colourFor,
  wave,
  falls,
}: {
  placements: BlockPlacement[];
  colourFor: (piece: number) => string;
  /** Completion: delay (ms) per piece for the lock-tight pulse, timed to the shine passing over it. */
  wave?: Map<number, number> | null | undefined;
  /** The redesign's win finish: the pieces that come down again, each with its delay (ms). */
  falls?: Map<number, number> | null | undefined;
}) {
  const n = useContext(BlockColsContext);
  return (
    <svg className="bp-pieces-art" viewBox={`0 0 ${n * U} ${n * U}`} aria-hidden="true">
      {placements.map((placement) => (
        <PlacedPiece
          key={`${placement.piece}:${placement.cells.join("-")}`}
          placement={placement}
          colour={colourFor(placement.piece)}
          delay={wave?.get(placement.piece)}
          fall={falls?.get(placement.piece)}
        />
      ))}
    </svg>
  );
}

function PlacedPiece({
  placement,
  delay,
  fall,
}: {
  placement: BlockPlacement;
  /** The piece's colour (the sprite carries it; kept for callers). */
  colour?: string | undefined;
  delay?: number | undefined;
  /** The redesign's win finish: this piece comes down again after this many ms (bp-finish-fall). */
  fall?: number | undefined;
}) {
  const n = useContext(BlockColsContext);
  const cells = useMemo(() => placement.cells.map((cell) => rowCol(cell, n)), [placement.cells, n]);
  // Stage 12 F3 (Joe, 5 Dec 2026; display only): on the solve every piece's rim turns gold in a sweep from the top
  // left, each piece pulsing as its rim lights; done by ~0.95 s, before the signature beat.
  const rim = useMemo(() => (delay !== undefined ? pieceOutline(cells, GAP) : null), [delay, cells]);
  const rimDelay = delay !== undefined ? bpRimDelay(cells, n) : undefined;
  // The outer group is the piece's own element for the effects kit (pick-up, drop, a refused move: stage 2); the
  // inner one carries the completion pulse, so the two never fight over one transform.
  return (
    <g
      className={fall !== undefined ? "bp-piece bp-piece-fall" : "bp-piece"}
      data-bp-piece={placement.piece}
      style={fall !== undefined ? { animationDelay: `${fall}ms` } : undefined}
    >
      <g
        className={delay !== undefined ? "bp-piece-lock" : undefined}
        style={delay !== undefined ? { animationDelay: `${delay}ms` } : undefined}
      >
        <PieceArt cells={cells} piece={placement.piece} />
        {rim ? (
          <g className="bp-piece-rim" data-bp-rim={placement.piece} style={{ animationDelay: `${rimDelay}ms` }}>
            <path className="bp-piece-rim-edge" d={rim} />
            <path className="bp-piece-rim-gold" d={rim} />
          </g>
        ) : null}
      </g>
    </g>
  );
}

/** Stage 12 F3: when a piece's gold rim lights (ms after the solve), by its top-left square, from 0 to 300 ms. */
export const BP_RIM_SWEEP_MS = 300;
export function bpRimDelay(cells: readonly Pt[], n: number = N): number {
  const at = Math.min(...cells.map(([r, c]) => r + c));
  return Math.round((at / Math.max(1, 2 * (n - 1))) * BP_RIM_SWEEP_MS);
}

/**
 * The drop's flash (stage 2): the squares the piece just covered light once, as one shape inside the piece's outline,
 * so it sits on the piece itself and nowhere else. Opacity only; keyed by the drop, so each drop flashes once.
 */
export function BlockDropFlash({ cells, delayMs }: { cells: number[]; /** Starts this many ms late (the win finish's drops). */ delayMs?: number | undefined }) {
  const n = useContext(BlockColsContext);
  const outline = useMemo(() => pieceOutline(cells.map((cell) => rowCol(cell, n)), GAP), [cells, n]);
  return (
    <svg
      className="bp-drop-flash"
      viewBox={`0 0 ${n * U} ${n * U}`}
      aria-hidden="true"
      data-bp-flash={cells.join(",")}
      style={delayMs ? { animationDelay: `${delayMs}ms` } : undefined}
    >
      <path d={outline} />
    </svg>
  );
}

/** How long the completion shine takes to cross the board (ms): quick, since practice can open its reveal within a
 * quarter of a second of the solving drop (the stage locks in 200 ms after it; the shine never delays that). */
export const SWEEP_MS = 480;
/** The shine's start after the solve moment (ms). */
export const SWEEP_DELAY_MS = 0;

/** When the shine passes a piece: its leftmost column's share of the crossing, so the pulse rides the light. */
export function sweepDelay(cells: readonly number[], n: number = N): number {
  const left = Math.min(...cells.map((cell) => cell % n));
  return Math.round(SWEEP_DELAY_MS + (left / n) * SWEEP_MS * 0.8);
}

/**
 * The completion shine (stage 2, Joe's spec: "last gap filled: a shine across the board"): one soft diagonal band
 * of light sweeping left to right across the board, clipped to it. Transform and opacity only; drawn only for the
 * solve moment (useSolveMoment), when the stage has stopped taking moves.
 */
export function BlockSweepFx({ blockers, atMs = 0 }: { blockers: number[]; /** Starts this many ms late (the redesign's win finish, after its drops). */ atMs?: number }) {
  const n = useContext(BlockColsContext);
  const step = 100 / n;
  return (
    <div className="bp-sweep" aria-hidden="true" data-bp-sweep="">
      <span className="bp-sweep-band" style={atMs ? { animationDelay: `${atMs}ms` } : undefined} />
      {/* Each stud glints as the light reaches it (its column's share of the crossing, as the pieces' pulse). */}
      {blockers.map((peg) => (
        <span
          key={peg}
          className="bp-peg-glint"
          data-bp-glint={peg}
          style={{
            left: `${(peg % n) * step + step * 0.2}%`,
            top: `${Math.floor(peg / n) * step + step * 0.2}%`,
            width: `${step * 0.6}%`,
            height: `${step * 0.6}%`,
            animationDelay: `${atMs + sweepDelay([peg], n)}ms`,
          }}
        />
      ))}
    </div>
  );
}

/**
 * The Pattern redesign's win finish (14 Dec 2026, gallery round 3; display only): the last pieces placed come down
 * again one by one and lock in, each with the drop's flash (BlockDropFlash, delayed to its landing). The pieces' own
 * fall is the CSS bp-finish-fall on their own groups (PlacedPiece `fall`).
 */
export function BlockFinishFlashes({ drops }: { drops: { cells: number[]; atMs: number }[] }) {
  return (
    <>
      {drops.map((drop) => (
        <BlockDropFlash key={drop.cells.join(",")} cells={drop.cells} delayMs={drop.atMs} />
      ))}
    </>
  );
}

/**
 * The Pattern redesign's loss finish (14 Dec 2026, gallery round 3; display only): the free squares no piece reached
 * glow red where they lie, pulsing once and staying lit (every animation ends visible).
 */
export function BlockGapsFx({ gaps }: { gaps: number[] }) {
  const n = useContext(BlockColsContext);
  const step = 100 / n;
  return (
    <div className="bp-gaps" aria-hidden="true" data-bp-gaps={gaps.join(",")}>
      {gaps.map((cell) => (
        <span
          key={cell}
          className="bp-gap"
          style={{ left: `${(cell % n) * step}%`, top: `${Math.floor(cell / n) * step}%`, width: `${step}%`, height: `${step}%` }}
        />
      ))}
    </div>
  );
}

/* ---- The Pattern redesign's lit look (14 Dec 2026; gallery round 3, signed off in round 4) ----------------------
   Drawn as the gallery draws it (docs/mockups/pattern-galleries/round-3/games/tessellate.js): cream tiles in a sunk
   sand groove under a warm lamp, polished brass studs, and today's lacquered blocks (a bevel darkening to the bottom
   right, a lit face, a thin specular along the top, a sparkle in the top-left corner) in today's eleven colours.
   Vector, in the board's art units (U a square), so every block is exactly its square's box. Live stage only (the stage
   provides BlockLitContext); reveals, intros and tiles keep the sprites. Display only. */

/** The lit look is on, with a board square's size in CSS px (the gallery gives its hairlines in px). */
export const BlockLitContext = createContext<{ cell: number; shelf?: boolean; /** The December 2026 look: jewel connectors. */ jewel?: boolean } | null>(null);

/** Today's eleven lacquers, by sprite colour: the lit face, the body, the bevel in shade, the deepest edge (gallery GLOSS). */
const LACQUER: Record<(typeof BLOCK_SPRITE_COLOURS)[number], readonly [string, string, string, string]> = {
  red: ["#ff8c87", "#ff635f", "#d84242", "#8e2222"],
  blue: ["#8cc2ff", "#66aaff", "#4276db", "#22468c"],
  green: ["#8dffbc", "#4fe68d", "#2fb46a", "#17663a"],
  purple: ["#f2b0ff", "#db85ff", "#985cdb", "#55308a"],
  orange: ["#ffc78a", "#ffa751", "#da7736", "#86421a"],
  yellow: ["#fff58a", "#f7e223", "#d2b506", "#7c6a02"],
  white: ["#ffffff", "#f6f5f0", "#c5c4bc", "#7d7c74"],
  cyan: ["#9ffdff", "#3fe9f0", "#28b6cd", "#11697a"],
  pink: ["#ffb5f7", "#ff84f2", "#d75bb7", "#86306e"],
  slate: ["#c9d0e0", "#9fa7bb", "#6c768e", "#3b4256"],
  brown: ["#d79c66", "#ac7241", "#754c25", "#43290f"],
};
const lacquerName = (piece: number) => BLOCK_SPRITE_COLOURS[piece] ?? BLOCK_SPRITE_COLOURS[BLOCK_SPRITE_COLOURS.length - 1]!;

/** Art units for `px` CSS px on a board whose square is `cell` px. */
const px = (cell: number, value: number) => (value * U) / Math.max(1, cell);

function LitDefs({ id, cell, shelf }: { id: string; cell: number; shelf?: boolean | undefined }) {
  return (
    <>
      <linearGradient id={`${id}-tile`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fbf6ec" />
        <stop offset="1" stopColor="#e6dccb" />
      </linearGradient>
      <radialGradient id={`${id}-lamp`} cx="0.25" cy="0" r="0.9">
        <stop offset="0" stopColor="#fff" stopOpacity="0.35" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-brass`} cx="0.38" cy="0.32" r="0.7">
        <stop offset="0" stopColor="#fff3c4" />
        <stop offset="0.35" stopColor="#e2b552" />
        <stop offset="0.75" stopColor="#a7741f" />
        <stop offset="1" stopColor="#6b4710" />
      </radialGradient>
      <filter id={`${id}-soft`} x="-60%" y="-60%" width="220%" height="220%">
        <feGaussianBlur stdDeviation={U * 0.04} />
      </filter>
      {/* The groove sunk under the frame: an inner shadow from the top. */}
      <filter id={`${id}-sunk`} x="-10%" y="-10%" width="120%" height="120%">
        <feOffset in="SourceAlpha" dy={px(cell, 2)} result="o" />
        <feGaussianBlur in="o" stdDeviation={px(cell, 2.5)} result="ob" />
        <feComposite in="SourceAlpha" in2="ob" operator="out" result="inv" />
        <feFlood floodColor="#000" floodOpacity="0.35" />
        <feComposite in2="inv" operator="in" result="sh" />
        <feMerge>
          <feMergeNode in="SourceGraphic" />
          <feMergeNode in="sh" />
        </feMerge>
      </filter>
      {/* Each piece's soft contact shadow: warm on the cream board, darker on the navy shelf. */}
      <filter id={`${id}-piece`} x="-40%" y="-40%" width="180%" height="200%">
        {shelf ? (
          <feDropShadow dx="0" dy={px(cell, 3)} stdDeviation={px(cell, 2)} floodColor="#000" floodOpacity="0.6" />
        ) : (
          <feDropShadow dx="0" dy={U * 0.05} stdDeviation={U * 0.04} floodColor="#3a2a10" floodOpacity="0.45" />
        )}
      </filter>
      {Object.entries(LACQUER).map(([name, c]) => (
        <g key={name}>
          <linearGradient id={`${id}-b-${name}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={c[1]} />
            <stop offset="0.55" stopColor={c[2]} />
            <stop offset="1" stopColor={c[3]} />
          </linearGradient>
          <linearGradient id={`${id}-f-${name}`} x1="0" y1="0" x2="0.35" y2="1">
            <stop offset="0" stopColor={c[0]} />
            <stop offset="0.35" stopColor={c[1]} />
            <stop offset="1" stopColor={c[2]} />
          </linearGradient>
        </g>
      ))}
    </>
  );
}

/** The cream-and-brass board: the sand groove, a raised cream tile on every square, the lamp, a brass stud on each peg. */
const LitBoard = memo(function LitBoard({ blockers, n, id, cell }: { blockers: number[]; n: number; id: string; cell: number }) {
  const S = n * U;
  const k = (v: number) => px(cell, v);
  return (
    <svg className="bp-board-art" viewBox={`0 0 ${S} ${S}`} aria-hidden="true" data-bp-lit="">
      <rect x="0" y="0" width={S} height={S} rx={k(6)} fill="#d8ccb6" filter={`url(#${id}-sunk)`} />
      {Array.from({ length: n * n }, (_, cell) => {
        const x = (cell % n) * U;
        const y = Math.floor(cell / n) * U;
        return (
          <g key={cell} className="bp-tile">
            <rect x={x + k(1.2)} y={y + k(1.2)} width={U - k(2.4)} height={U - k(2.4)} rx={U * 0.1} fill={`url(#${id}-tile)`} />
            <path
              d={`M ${x + k(2.5)} ${y + U - k(3)} V ${y + k(2.5)} H ${x + U - k(3)}`}
              stroke="#fff"
              strokeOpacity="0.85"
              strokeWidth={k(1.2)}
              fill="none"
            />
          </g>
        );
      })}
      <rect x="0" y="0" width={S} height={S} rx={k(6)} fill={`url(#${id}-lamp)`} />
      {blockers.map((peg) => {
        const cx = (peg % n) * U + U / 2;
        const cy = Math.floor(peg / n) * U + U / 2;
        return (
          <g key={peg} className="bp-stud" transform={`translate(${cx} ${cy})`}>
            <ellipse cx={U * 0.04} cy={U * 0.1} rx={U * 0.2} ry={U * 0.12} fill="#5a3d10" opacity="0.45" filter={`url(#${id}-soft)`} />
            <circle r={U * 0.19} fill={`url(#${id}-brass)`} />
            <circle r={U * 0.19} fill="none" stroke="#5b3c08" strokeOpacity="0.6" strokeWidth={k(1)} />
            <ellipse cx={-U * 0.06} cy={-U * 0.07} rx={U * 0.07} ry={U * 0.045} fill="#fffbe6" opacity="0.95" />
          </g>
        );
      })}
    </svg>
  );
});

/** One piece in today's lacquer: a rounded block per square, a little apart from its neighbours, lit from the top left. */
const LitPiece = memo(function LitPiece({ cells, piece, id, cell }: { cells: Pt[]; piece: number; id: string; cell: number }) {
  const name = lacquerName(piece);
  const m = U * 0.05;
  const rr = U * 0.2;
  const s = U - 2 * m;
  const b = U * 0.075;
  return (
    <g filter={`url(#${id}-piece)`} data-bp-lit-piece="">
      {cells.map(([r, c]) => {
        const x = c * U + m;
        const y = r * U + m;
        return (
          <g key={`${r},${c}`} className="bp-block">
            <rect x={x} y={y} width={s} height={s} rx={rr} fill={`url(#${id}-b-${name})`} />
            <rect x={x + b * 0.55} y={y + b * 0.45} width={s - b * 1.35} height={s - b * 1.45} rx={rr * 0.8} fill={`url(#${id}-f-${name})`} />
            <path d={`M ${x + rr * 0.75} ${y + b * 0.55} H ${x + s - rr * 0.9}`} stroke="#fff" strokeWidth={U * 0.032} strokeLinecap="round" opacity="0.85" />
            <path d={`M ${x + b * 0.6} ${y + rr * 0.85} V ${y + s * 0.55}`} stroke="#fff" strokeWidth={U * 0.022} strokeLinecap="round" opacity="0.45" />
            <ellipse cx={x + rr * 0.62} cy={y + rr * 0.58} rx={U * 0.045} ry={U * 0.035} fill="#fff" opacity="0.95" />
            <path d={`M ${x + rr} ${y + s - b * 0.3} H ${x + s - rr}`} stroke="#fff" strokeWidth={px(cell, 1)} strokeLinecap="round" opacity="0.22" />
          </g>
        );
      })}
    </g>
  );
});

/**
 * Studs and sockets (blockRev 5, 22 Dec 2026), drawn plainly: a stud is a solid shape standing out over its edge, a
 * socket the same shape cut into its own square, so a joined stud fills its socket. Each kind has its own shape and
 * colour. `clashing`: the ones to ring in red.
 */
const JOIN_COLOURS = ["#FFFFFF", "#22E4FF", "#FF8A3D"] as const;
export function JoinArt({ joins, rows, cols, clashing, joined }: {
  joins: readonly { id: number; r: number; c: number; dr: number; dc: number; kind: number; stud: boolean }[];
  rows: number;
  cols: number;
  clashing?: ReadonlySet<number> | undefined;
  /** The connectors that meet their half: the stud stands on the seam and its socket is filled. */
  joined?: ReadonlySet<number> | undefined;
}) {
  const lit = useContext(BlockLitContext);
  const ids = useContext(IdsContext);
  if (lit?.jewel && ids) return <JewelJoins joins={joins} rows={rows} cols={cols} clashing={clashing} joined={joined} id={ids.lit} />;
  const shape = (kind: number, x: number, y: number, size: number, way: number) =>
    kind === 0 ? <circle cx={x} cy={y} r={size} />
      : kind === 1 ? <path d={`M${x - size} ${y - size}L${x + size * 1.1} ${y}L${x - size} ${y + size}Z`} transform={`rotate(${way} ${x} ${y})`} />
      : <rect x={x - size * 0.9} y={y - size * 0.9} width={size * 1.8} height={size * 1.8} />;
  return (
    <svg className="pointer-events-none absolute inset-0 z-[2] h-full w-full overflow-visible" viewBox={`0 0 ${cols * U} ${rows * U}`} aria-hidden="true">
      {[...joins].sort((a, b) => Number(a.stud) - Number(b.stud)).map((k) => {
        const out = (k.stud ? 0.6 : 0.4) * U;
        const x = (k.c + 0.5) * U + k.dc * out, y = (k.r + 0.5) * U + k.dr * out;
        // A wedge points the way its stud points, on both halves.
        const way = (Math.atan2(k.dr, k.dc) * 180) / Math.PI + (k.stud ? 0 : 180);
        const colour = JOIN_COLOURS[k.kind] ?? JOIN_COLOURS[0];
        return (
          <g key={k.id} data-bp-join={k.stud ? "stud" : "socket"} data-bp-join-kind={k.kind} data-bp-clash={clashing?.has(k.id) ? "" : undefined}>
            <g fill={k.stud ? colour : "#0B1020"} stroke={k.stud ? "#0B1020" : colour} strokeWidth={U * (k.stud ? 0.03 : 0.05)} strokeLinejoin="round">{shape(k.kind, x, y, U * 0.16, way)}</g>
            {clashing?.has(k.id) ? <circle cx={x} cy={y} r={U * 0.28} fill="none" stroke="var(--jz-loss)" strokeWidth={U * 0.07} /> : null}
          </g>
        );
      })}
    </svg>
  );
}

/* ---- The December 2026 look's connectors (docs/build-dec-2026/, signed): a cyan glass ball, a gold cut diamond and a
   steel block, each its own shape and colour. A stud stands out over its edge (on the seam once joined); a socket is
   the same shape cut into its own square, rimmed in the same colour. */
const JEWEL = [
  { face: ["#d2fdff", "#5ff2fb", "#0ae2f3", "#08d3e6"], side: ["#07a3b7", "#045c6b"], neck: ["#19d5e8", "#0893a6"], rim: ["#0b8fa1", "#35dcec", "#f4ffff"], hole: ["#04505d", "#0889a0", "#14cfe0"] },
  { face: ["#ffeb9a", "#ffd021", "#ffc412", "#ef9a0a"], side: ["#a24b00", "#6a2a00"], neck: ["#ffa31a", "#c85e00"], rim: ["#a85a04", "#ffc21c", "#fff8d8"], hole: ["#6b2a00", "#a85200", "#f7b10a"] },
  { face: ["#ffffff", "#e6ebf4", "#ccd5e4", "#a9b4c9"], side: ["#717c94", "#434c61"], neck: ["#b9c3d6", "#76819a"], rim: ["#7d889f", "#cfd7e6", "#ffffff"], hole: ["#232a3a", "#4b5568", "#8a95aa"] },
] as const;

const stops = (colours: readonly string[]) => colours.map((c, i) => <stop key={i} offset={i / (colours.length - 1)} stopColor={c} />);

function JewelDefs({ id }: { id: string }) {
  return (
    <>
      {JEWEL.map((j, k) => (
        <g key={k}>
          <linearGradient id={`${id}-jf${k}`} x1="0.3" y1="0" x2="0.6" y2="1">{stops(j.face)}</linearGradient>
          <linearGradient id={`${id}-js${k}`} x1="0" y1="0" x2="0" y2="1">{stops(j.side)}</linearGradient>
          <linearGradient id={`${id}-jn${k}`} x1="0" y1="0" x2="0" y2="1">{stops(j.neck)}</linearGradient>
          <linearGradient id={`${id}-jr${k}`} x1="0.2" y1="0" x2="0.6" y2="1">{stops(j.rim)}</linearGradient>
          <linearGradient id={`${id}-jh${k}`} x1="0.3" y1="0" x2="0.6" y2="1">{stops(j.hole)}</linearGradient>
        </g>
      ))}
    </>
  );
}

const diamond = (r: number) => `M0 ${-r}L${r} 0L0 ${r}L${-r} 0Z`;
/** How deep a stud stands off its piece (art units): its side shows this far below its face, as the blocks' own do. */
const JEWEL_DEPTH = 11;

/**
 * One stud, centred on the origin (art units): a thick cut shape lit from the top left, its side below it, on the short
 * neck that joins it to its piece (`dr`, `dc`: the way it points, away from the piece).
 */
export function JewelStud({ kind, id, dr = 0, dc = 0 }: { kind: number; id: string; dr?: number; dc?: number }) {
  const k = kind in JEWEL ? kind : 0;
  const face = `url(#${id}-jf${k})`;
  const side = `url(#${id}-js${k})`;
  const neck = (
    <g transform={`translate(${-dc * 15} ${-dr * 15 + 5})`}>
      <rect x="-13" y="-12" width="26" height="28" rx="6" fill="#120a1c" opacity="0.28" />
      <rect x="-13" y="-14" width="26" height="28" rx="6" fill={`url(#${id}-jn${k})`} />
    </g>
  );
  if (k === 1) {
    const r = 23;
    return (
      <g strokeLinejoin="round">
        <path d={diamond(r)} transform={`translate(3 ${JEWEL_DEPTH + 5})`} fill="#1a1020" opacity="0.32" />
        {neck}
        <path d={`M${-r} 0L0 ${-r}L${r} 0V${JEWEL_DEPTH}L0 ${r + JEWEL_DEPTH}L${-r} ${JEWEL_DEPTH}Z`} fill={side} stroke={side} strokeWidth="4" />
        <path d={diamond(r)} fill={face} stroke={face} strokeWidth="4" />
        <path d={`M${-r + 1.5} -1L-1 ${-r + 1.5}`} stroke="#fffdf0" strokeWidth="4.5" strokeLinecap="round" opacity="0.95" />
        <path d={`M1.500 ${-r + 1.5}L${r - 2} -1.500`} stroke="#fff3b8" strokeWidth="2.5" strokeLinecap="round" opacity="0.8" />
      </g>
    );
  }
  if (k === 2) {
    const r = 20;
    return (
      <g>
        <rect x={-r + 3} y={-r + JEWEL_DEPTH + 5} width={2 * r} height={2 * r} rx="7" fill="#101426" opacity="0.32" />
        {neck}
        <rect x={-r} y={-r} width={2 * r} height={2 * r + JEWEL_DEPTH} rx="7" fill={side} />
        <rect x={-r} y={-r} width={2 * r} height={2 * r} rx="7" fill={face} />
        <path d={`M${-r + 3.5} ${r - 10}V${-r + 7}Q${-r + 3.5} ${-r + 3.5} ${-r + 7} ${-r + 3.5}H${r - 8}`} stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.95" />
      </g>
    );
  }
  const r = 23.5;
  return (
    <g>
      <circle cx="3" cy={JEWEL_DEPTH + 4} r={r} fill="#0b1430" opacity="0.3" />
      {neck}
      <path d={`M${-r} 0V${JEWEL_DEPTH - 1}A${r} ${r} 0 0 0 ${r} ${JEWEL_DEPTH - 1}V0Z`} fill={side} />
      <circle r={r} fill={face} />
      <path d={`M${-r * 0.8} ${-r * 0.18}A${r * 0.82} ${r * 0.82} 0 0 1 ${-r * 0.12} ${-r * 0.81}`} stroke="#fff" strokeWidth="4.5" fill="none" strokeLinecap="round" opacity="0.95" />
    </g>
  );
}

/** The same shape cut into its square: dark at the lit edge, the light caught on the far one. */
function JewelSocket({ kind, id }: { kind: number; id: string }) {
  const k = kind in JEWEL ? kind : 0;
  const rim = `url(#${id}-jr${k})`;
  const hole = `url(#${id}-jh${k})`;
  if (k === 1)
    return (
      <g strokeLinejoin="round">
        <path d={diamond(23)} fill={rim} stroke={rim} strokeWidth="3" />
        <path d={diamond(18.5)} fill={hole} stroke={hole} strokeWidth="1.5" />
        <path d="M-18.500 0L0 -18.500L18.500 0L13 2L0 -11L-13 2Z" fill="#4a1b00" opacity="0.55" />
      </g>
    );
  if (k === 2)
    return (
      <g>
        <rect x="-22" y="-22" width="44" height="44" rx="8" fill={rim} />
        <rect x="-17" y="-17" width="34" height="34" rx="5" fill={hole} />
        <path d="M-17 -17H17V-11H-11V17H-17Z" fill="#141a27" opacity="0.45" />
      </g>
    );
  return (
    <g>
      <circle r="24" fill={rim} />
      <circle r="18.500" fill={hole} />
      <path d="M-18.500 0A18.500 18.500 0 0 1 18.500 0A18.500 16 0 0 0 -18.500 0Z" transform="rotate(-18)" fill="#023a45" opacity="0.5" />
    </g>
  );
}

function JewelJoins({ joins, rows, cols, clashing, joined, id }: {
  joins: Parameters<typeof JoinArt>[0]["joins"];
  rows: number;
  cols: number;
  clashing?: ReadonlySet<number> | undefined;
  joined?: ReadonlySet<number> | undefined;
  id: string;
}) {
  return (
    <svg className="pointer-events-none absolute inset-0 z-[2] h-full w-full overflow-visible" viewBox={`0 0 ${cols * U} ${rows * U}`} aria-hidden="true">
      {[...joins].sort((a, b) => Number(a.stud) - Number(b.stud)).map((k) => {
        const out = (k.stud ? (joined?.has(k.id) ? 0.5 : 0.45) : 0.21) * U;
        const x = (k.c + 0.5) * U + k.dc * out;
        const y = (k.r + 0.5) * U + k.dr * out;
        const filled = !k.stud && joined?.has(k.id);
        return (
          <g key={k.id} data-bp-join={k.stud ? "stud" : "socket"} data-bp-join-kind={k.kind} data-bp-clash={clashing?.has(k.id) ? "" : undefined} transform={`translate(${x} ${y})`}>
            {filled ? null : k.stud ? <JewelStud kind={k.kind} id={id} dr={k.dr} dc={k.dc} /> : <JewelSocket kind={k.kind} id={id} />}
            {clashing?.has(k.id) ? <circle r={U * 0.34} fill="none" stroke="var(--jz-loss)" strokeWidth={U * 0.07} /> : null}
          </g>
        );
      })}
    </svg>
  );
}

/** One lit piece on its own (the finish draws the pieces itself, to lift them). Inside a lit BlockArtDefs only. */
export function LitBlocks({ cells, piece, cell }: { cells: Pt[]; piece: number; cell: number }) {
  const ids = useContext(IdsContext);
  return ids ? <LitPiece cells={cells} piece={piece} id={ids.lit} cell={cell} /> : null;
}

/** The board's brass stud on its own, centred on the origin (the finish pops each one). Inside a lit BlockArtDefs only. */
export function LitStud() {
  const ids = useContext(IdsContext);
  return (
    <>
      <ellipse cx={U * 0.04} cy={U * 0.1} rx={U * 0.2} ry={U * 0.12} fill="#5a3d10" opacity="0.4" />
      <circle r={U * 0.19} fill={ids ? `url(#${ids.lit}-brass)` : "#e2b552"} stroke="#5b3c08" strokeOpacity="0.6" strokeWidth="2" />
      <ellipse cx={-U * 0.06} cy={-U * 0.07} rx={U * 0.07} ry={U * 0.045} fill="#fffbe6" opacity="0.95" />
    </>
  );
}
/** A connector's stud on its own, on the same defs (the finish carries it with its piece). */
export function LitJewel({ kind, dr, dc }: { kind: number; dr?: number; dc?: number }) {
  const ids = useContext(IdsContext);
  return ids ? <JewelStud kind={kind} id={ids.lit} dr={dr ?? 0} dc={dc ?? 0} /> : null;
}
