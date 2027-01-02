/**
 * Tessellate's December 2026 look (docs/build-dec-2026/, signed): the tray's layout, and the finish drawn on the play
 * screen. Display only: the board, the pieces and their squares are the stage's own; nothing here decides a move.
 */
import { useMemo } from "react";

import { offsetsSize, type Offsets } from "@/lib/duel/blockParty";
import type { BoardConnector } from "@/lib/duel/blockJoins";
import type { BlockPlacement } from "@/lib/duel/types";
import { LitBlocks, LitJewel, LitStud } from "@/components/puzzles/pattern/blockPartyArt";
import type { FinishClock } from "./lookKit";

import "./tessellate.css";

/** The finish's lengths (ms), as signed. */
export const TESSELLATE_FINISH_MS = { win: 3700, loss: 3800 } as const;

export interface TrayFlow {
  cell: number;
  rows: number[][];
}

/** The gaps between two pieces and two rows of the tray, px. */
export const TRAY_GAP_X = 10;
export const TRAY_GAP_Y = 7;

/** The loose pieces in rows, as large as the space allows up to `max` px a square (pure). */
export function trayFlow(pieces: readonly { piece: number; offsets: Offsets }[], width: number, height: number, max: number): TrayFlow {
  const sized = pieces.map((p) => ({ piece: p.piece, ...offsetsSize(p.offsets) }));
  for (let cell = max; ; cell -= 0.5) {
    const rows: number[][] = [];
    let used = 0;
    let tall = 0;
    let total = 0;
    let fits = true;
    for (const p of sized) {
      const w = p.cols * cell + TRAY_GAP_X;
      if (w > width) fits = false;
      if (!rows.length || used + w > width) {
        total += tall + (rows.length ? TRAY_GAP_Y : 0);
        rows.push([]);
        used = 0;
        tall = 0;
      }
      rows[rows.length - 1]!.push(p.piece);
      used += w;
      tall = Math.max(tall, p.rows * cell);
    }
    total += tall;
    if ((fits && total <= height) || cell <= 8) return { cell, rows };
  }
}

const U = 100;
/** The gold under a lifted piece, from its foot up: thin bright bands (art units down, colour). */
const SLAB = [[25, "#a85e08"], [21, "#e8960f"], [17, "#ffb81f"], [12, "#ffd84f"], [8, "#ffeb9a"], [4, "#fffbe9"]] as const;
/** How far each of a stud's rays reaches (squares), round the clock: uneven, as signed. */
const RAYS = [0.86, 0.58, 0.7, 0.54, 0.8, 0.6, 0.66, 0.9, 0.56, 0.74, 0.6, 0.82, 0.55, 0.68];
const GEM = ["#ff635f", "#66aaff", "#4fe68d", "#c88bff", "#ff84f2", "#ffa751", "#b98050", "#f7e223", "#f6f5f0", "#3fe9f0", "#a9b2c8"];
export const gemColour = (piece: number) => GEM[piece] ?? GEM[GEM.length - 1]!;

/** The pieces' order in the wave, bottom row first, then left to right. */
export function waveOrder(placements: readonly BlockPlacement[], n: number): BlockPlacement[] {
  const foot = (p: BlockPlacement) => Math.max(...p.cells.map((c) => Math.floor(c / n)));
  const left = (p: BlockPlacement) => Math.min(...p.cells.map((c) => c % n));
  return [...placements].sort((a, b) => foot(b) - foot(a) || left(a) - left(b));
}

/**
 * The win: the last piece springs home, a wave lifts the pieces from bottom to top on gold, gold runs through every seam
 * and the studs pop in turn. Drawn over the board, whose own pieces are hidden while this shows.
 */
export function TessellateWin({ clock, placements, blockers, studs, n, cell }: { clock: FinishClock; placements: BlockPlacement[]; blockers: number[]; studs: readonly BoardConnector[]; n: number; cell: number }) {
  const S = n * U;
  const order = useMemo(() => waveOrder(placements, n), [placements, n]);
  const last = placements[placements.length - 1]?.piece;
  const step = Math.min(105, 860 / Math.max(1, order.length));
  const pop = Math.min(260, 1200 / Math.max(1, blockers.length));
  /** A piece's part in the wave: when it lifts, how far it leans and how small it goes, and its box (its stud turns on the same one). */
  const wave = (piece: number) => {
    const i = order.findIndex((p) => p.piece === piece);
    const lead = piece === last;
    const lean = (i % 2 ? 1 : -1) * (4 + ((piece * 7) % 4));
    const cells = order[i]?.cells ?? [];
    const rows = cells.map((c) => Math.floor(c / n));
    const cols = cells.map((c) => c % n);
    const box = { x: Math.min(...cols) * U, y: Math.min(...rows) * U, width: (Math.max(...cols) - Math.min(...cols) + 1) * U, height: (Math.max(...rows) - Math.min(...rows) + 1) * U + 26 };
    return {
      className: lead ? "tess-lift tess-lift--home" : "tess-lift",
      style: { "--fx-at": `${lead ? 0 : 160 + i * step}ms`, "--lean": `${lean}deg`, "--small": 0.78 + ((piece * 5) % 4) * 0.025 } as React.CSSProperties,
      box,
    };
  };
  return (
    <div className="look-finish tess-win" style={clock.style} data-tess-finish="win">
      <svg viewBox={`0 0 ${S} ${S}`} className="tess-layer" aria-hidden="true">
        <g data-fx="" className="tess-seams">
          {Array.from({ length: n - 1 }, (_, k) => k + 1).map((i) => (
            <g key={i}>
              <path d={`M${i * U} 0V${S}M0 ${i * U}H${S}`} className="tess-seam" />
              <path d={`M${i * U} 0V${S}M0 ${i * U}H${S}`} className="tess-seam-core" />
            </g>
          ))}
        </g>
        {order.map((p) => {
          const cells = p.cells.map((c) => [Math.floor(c / n), c % n] as [number, number]);
          const w = wave(p.piece);
          return (
            <g key={p.piece} data-fx="" className={w.className} style={w.style}>
              <rect {...w.box} fill="none" />
              <g data-fx="" className="tess-gold" style={{ "--fx-at": w.style["--fx-at" as never] } as React.CSSProperties}>
                {cells.map(([r, c]) => (
                  <g key={`${r},${c}`}>
                    <rect x={c * U + 4} y={r * U + 40} width="100" height="96" rx="26" className="tess-shadow" />
                    <rect x={c * U + 8} y={r * U + 48} width="100" height="96" rx="30" className="tess-shadow" />
                    {SLAB.map(([dy, fill]) => (
                      <rect key={dy} x={c * U + 1} y={r * U + dy} width="98" height="98" rx="22" fill={fill} />
                    ))}
                  </g>
                ))}
              </g>
              <LitBlocks cells={cells} piece={p.piece} cell={cell} />
            </g>
          );
        })}
        {/* Each stud rides with its piece, over its neighbour's edge. */}
        {studs.map((k) => {
          const w = wave(k.piece);
          return (
            <g key={k.id} data-fx="" className={w.className} style={w.style}>
              <rect {...w.box} fill="none" />
              <g transform={`translate(${((k.cell % n) + 0.5 + k.dc * 0.5) * U} ${(Math.floor(k.cell / n) + 0.5 + k.dr * 0.5) * U})`}>
                <LitJewel kind={k.kind} dr={k.dr} dc={k.dc} />
              </g>
            </g>
          );
        })}
        {blockers.map((peg, i) => (
          <g key={peg} transform={`translate(${(peg % n) * U + U / 2} ${Math.floor(peg / n) * U + U / 2})`}>
            <g data-fx="" className="tess-ray" style={{ "--fx-at": `${1000 + i * pop}ms` } as React.CSSProperties}>
              <circle r={U * 0.45} fill="none" stroke="#ffd75e" strokeWidth="4" opacity="0.7" />
              {RAYS.map((reach, k) => (
                <path key={k} d={`M${-U * 0.032} ${-U * 0.42}H${U * 0.032}L0 ${-U * reach}Z`} transform={`rotate(${(k * 360) / RAYS.length})`} />
              ))}
            </g>
            <g data-fx="" className="tess-pop" style={{ "--fx-at": `${1000 + i * pop}ms` } as React.CSSProperties}>
              <LitStud />
            </g>
          </g>
        ))}
      </svg>
    </div>
  );
}

/** Under the finished board: one small gem for each piece, lit and rolling in the wave's light. */
export function TessellateGems({ clock, pieces }: { clock: FinishClock; pieces: number[] }) {
  const gem = (piece: number, i: number) => ({ "--fx-at": `${300 + i * 95}ms`, "--gem": gemColour(piece) }) as React.CSSProperties;
  return (
    <div className="look-finish tess-gems" style={clock.style}>
      <div className="tess-gem-row" style={{ "--gems": pieces.length } as React.CSSProperties}>
        {pieces.map((piece, i) => (
          <span key={piece} data-fx="" className="tess-gem-glow" style={gem(piece, i)} />
        ))}
      </div>
      <div className="tess-gem-row" style={{ "--gems": pieces.length } as React.CSSProperties}>
        {pieces.map((piece, i) => (
          <span key={piece} data-fx="" className="tess-gem" style={gem(piece, i)}>
            <i data-fx="" />
            <svg viewBox="0 0 27 29" aria-hidden="true">
              <path d="M5.500 3H21.500L26 7.500V23.500L21.500 28.500H5.500L1 23.500V7.500Z" fill="#b8690f" />
              <path d="M5.500 1H21.500L26 5.500V20.500L21.500 25.500H5.500L1 20.500V5.500Z" fill={gemColour(piece)} stroke="#fff0b4" strokeWidth="1.700" strokeLinejoin="round" />
              <path d="M7 4.600H20" stroke="#fff" strokeWidth="1.900" strokeLinecap="round" />
            </svg>
          </span>
        ))}
      </div>
      <div data-fx="" className="tess-dashes">
        {pieces.map((piece) => (
          <span key={piece} style={{ background: gemColour(piece) }} />
        ))}
      </div>
    </div>
  );
}

/** The loss: the lamp drops over the empty cutout; the board goes dark round it and the brass studs catch the light. */
export function TessellateLoss({ clock, gaps, blockers, n }: { clock: FinishClock; gaps: number[]; blockers: number[]; n: number }) {
  const at = gaps.length ? gaps : [Math.floor((n * n) / 2)];
  const x = (at.reduce((s, c) => s + (c % n), 0) / at.length + 0.5) / n;
  const y = (at.reduce((s, c) => s + Math.floor(c / n), 0) / at.length + 0.5) / n;
  return (
    <div className="look-finish tess-loss" style={{ ...clock.style, "--lx": `${x * 100}%`, "--ly": `${y * 100}%` } as React.CSSProperties} data-tess-finish="loss" data-close={gaps.length > 0 && gaps.length <= 4 || undefined}>
      <span data-fx="" className="tess-dark" />
      <span data-fx="" className="tess-lamp" />
      <svg viewBox={`0 0 ${n * U} ${n * U}`} className="tess-layer" aria-hidden="true">
        <defs>
          <radialGradient id="tess-glint"><stop offset="0" stopColor="#fff6d8" stopOpacity="0.95" /><stop offset="0.42" stopColor="#fff0c4" stopOpacity="0.42" /><stop offset="1" stopColor="#ffeebb" stopOpacity="0" /></radialGradient>
        </defs>
        {blockers.map((peg, i) => (
          <g key={peg} transform={`translate(${(peg % n) * U + U / 2} ${Math.floor(peg / n) * U + U / 2})`}>
            <g data-fx="" className="tess-glint" style={{ "--fx-at": `${500 + (i % 6) * 120}ms` } as React.CSSProperties}>
              <circle r={U * 0.52} fill="url(#tess-glint)" />
              <path d={`M${-U * 0.36} 0L0 ${-U * 0.045}L${U * 0.36} 0L0 ${U * 0.045}Z`} fill="#fffdf0" />
              <circle r={U * 0.07} fill="#fff" />
            </g>
          </g>
        ))}
      </svg>
    </div>
  );
}
