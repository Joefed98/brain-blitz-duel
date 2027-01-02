/**
 * Kakuro's signed look (December 2026; docs/build-dec-2026/puzzle-finals.md "kakuro"): cream tiles and green clue blocks on
 * a dark board that fills the screen, square on the 5x5. Drawing only: kakuro.tsx keeps every rule, entry and answer. Every
 * stamp plays on this board; the intro example keeps its own.
 */
import { memo, useCallback, useMemo, useRef, type CSSProperties, type ReactNode } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { lineLength, scoreLength } from "@/components/puzzles/number/boxText";
import { kakuroRunBroken, kakuroRuns, kakuroRunState } from "@/lib/duel/kakuro";
import type { KakuroPuzzleData } from "@/lib/duel/types";
import { useBeforePaint } from "@/components/puzzles/useBeforePaint";
import { squareBoard } from "@/lib/gameFrame/placement";
import { span, useFinishPaint, useFinishClock, type FinishClock } from "./looks";
import "@/polish-number/looks-kakuro.css";

export type KakuroTone = "entry" | "wrong" | "missing" | "missed" | "given";
type Board = Pick<KakuroPuzzleData, "size" | "white" | "clues" | "rows" | "supply">;

const KEY = 56;
/** The board's own edge and the line between its cells (looks-kakuro.css .nkk-board). */
const EDGE = 4;
const GAP = 2;
/** The screen's own measures: the board's frame from 8 px under the header to 10 px over the keys, 3 px from each side. */
export function kakuroLayout(width: number, height: number, cols: number, rows: number) {
  const keys = Math.min(width - 12, 520);
  const padTop = height - 13 - KEY * 2 - 10;
  const roomH = padTop - (width < 390 ? 11 : 10) - 8;
  const roomW = width - 6;
  // The 5x5 is square (Joe); a bigger board fills the screen's height, its tiles no taller than the picture's.
  const square = cols <= 5;
  const cells = squareBoard(cols, rows, { width: roomW - EDGE * 2, height: roomH - EDGE * 2 }, 160, GAP);
  const w = square ? cells.width + EDGE * 2 : Math.min(roomW, 640, roomH * 1.05);
  const h = square ? cells.height + EDGE * 2 : Math.min(roomH, (((w - 10) / cols) * 1.7) * rows + 10);
  return { padTop, keys, board: { left: (width - w) / 2, top: 8 + (roomH - h) / 2, width: w, height: h }, square, open: h < roomH - 24 };
}

interface Moves {
  /** Each square's finish, if one is running. */
  clock: FinishClock | null;
  /** The last square filled: it springs up at its crossing. */
  last: number | null;
}

/** One pop of a tile as `t` runs from 0 to 1: how far it stands off the board. */
const pop = (t: number) => (t <= 0 || t >= 1 ? 0 : Math.sin(Math.PI * Math.min(1, t * 1.02)) ** 0.8);

/** A tile in the winning finish: popped across, then down, the last one springing up at the crossing. */
function winTile(p: number, row: number, col: number, rows: number, size: number, last: boolean): { up: number; turn: number; gold: number; scale: number } {
  const wobble = ((row * 7 + col * 5) % 5) / 5;
  const a = 0.05 + (0.24 * (col - 1)) / Math.max(1, size - 2) + wobble * 0.05;
  const d = 0.37 + (0.22 * (row - 1)) / Math.max(1, rows - 2) + wobble * 0.03;
  const one = pop((p - a) / 0.15);
  const two = pop((p - d) / 0.15);
  const three = last ? pop((p - 0.7) / 0.17) : 0;
  const up = Math.max(one, two, three);
  return { up, turn: three ? 0 : [-4, 3, -3, 4, 0][(row * 3 + col * 2) % 5]! * up * up, gold: span(p, a, a + 0.07), scale: 1 + (three ? 0.05 : 0.02) * up };
}

export function KakuroLookBoard({
  board,
  values,
  pencil,
  selected = null,
  onSelect,
  tones,
  corrections,
  placed = null,
  onClue,
  tappedRun = null,
  held,
  moves,
  style,
}: {
  board: Board;
  values: readonly number[];
  pencil?: readonly number[][];
  selected?: number | null;
  onSelect?: ((cell: number) => void) | undefined;
  corrections?: readonly number[] | undefined;
  tones?: readonly KakuroTone[];
  placed?: number | null;
  onClue?: ((run: number) => void) | undefined;
  tappedRun?: number | null;
  held?: ((cell: number) => boolean) | undefined;
  moves?: Moves;
  style?: CSSProperties;
}) {
  const { size } = board;
  const rows = board.rows ?? size;
  const runs = useMemo(() => kakuroRuns(board), [board]);
  const white = useMemo(() => new Set(board.white), [board.white]);
  const clueAt = useMemo(() => new Map(board.clues.map((c) => [c.cell, c])), [board.clues]);
  const states = runs.map((run) => (kakuroRunBroken(run, values) ? "bad" : kakuroRunState(run, values)));
  const through = (cell: number) => runs.flatMap((run, i) => (run.cells.includes(cell) ? [i] : []));
  const lit = new Set(selected === null || moves?.clock ? [] : through(selected));
  const runAt = (cell: number, across: boolean) => runs.findIndex((r) => r.clue === cell && r.across === across);
  const clock = moves?.clock ?? null;
  const won = clock?.outcome.result === "win";
  const lost = clock !== null && !won;
  const p = clock?.p ?? 0;
  const lastGap = lost && board.white.filter((cell) => !values[cell]).length === 1 && !states.includes("bad");
  const grid = useRef<HTMLDivElement>(null);
  const last = moves?.last;
  useBeforePaint(() => {
    const root = grid.current;
    if (!won || !root) return;
    return () => {
      for (const tile of root.querySelectorAll<HTMLElement>(".nkk-tile")) {
        tile.removeAttribute("data-up");
        tile.parentElement?.removeAttribute("data-lifted");
        for (const name of ["--up", "--g", "transform", "transform-origin"]) tile.style.removeProperty(name);
      }
    };
  }, [won]);
  // Keep the clue blocks, notes and all resting tiles mounted. Only write a
  // tile while its own wave is passing. No geometry reads during motion.
  useFinishPaint("kakuro", "win", useCallback(() => {
    const root = grid.current;
    if (!won || !root) return;
    const tiles = Array.from(root.querySelectorAll<HTMLElement>(".nkk-tile"), (node) => {
      const cell = Number(node.parentElement?.dataset["kakuroCell"]);
      return { node, row: Math.floor(cell / size), col: cell % size, final: cell === last, up: -1, gold: -1, impact: -1 };
    });
    return (progress) => {
      root.style.setProperty("--gold", String(span(progress, 0.3, 0.45)));
      root.style.setProperty("--lift", String(span(progress, 0, 0.12)));
      for (const entry of tiles) {
        const { node, row, col, final } = entry;
        const tile = winTile(progress, row, col, rows, size, final);
        const impact = final ? Math.sin(Math.PI * span(progress, 0.87, 0.94)) : 0;
        if (entry.gold !== tile.gold) {
          entry.gold = tile.gold;
          node.style.setProperty("--g", String(tile.gold));
        }
        if (entry.up === tile.up && entry.impact === impact) continue;
        if (entry.up < 0 || (entry.up > 0.04) !== (tile.up > 0.04)) {
          node.toggleAttribute("data-up", tile.up > 0.04);
          node.parentElement?.toggleAttribute("data-lifted", tile.up > 0.04);
        }
        entry.up = tile.up;
        entry.impact = impact;
        node.style.setProperty("--up", String(tile.up));
        node.style.transformOrigin = impact > 0.001 ? "bottom" : "";
        node.style.transform = impact > 0.001
          ? `scale(${1 + impact * 0.06}, ${1 - impact * 0.11})`
          : tile.up > 0.01 ? `translateY(${-17 * tile.up}%) rotate(${tile.turn}deg) scale(${tile.scale})` : "";
      }
    };
  }, [won, size, rows, last, board]));
  useFinishPaint("kakuro", "loss", useCallback(() => {
    const root = grid.current;
    if (!lost || !root) return;
    const gaps = root.querySelectorAll<HTMLElement>(".nkk-open");
    const missing = lastGap ? root.querySelector<HTMLElement>('[data-state="gap"] .nkk-tile') : null;
    return (progress) => {
      root.style.setProperty("--grey", String(span(progress, 0.05, 0.95)));
      const opacity = String(span(progress, 0.25, 0.55));
      for (const gap of gaps) gap.style.opacity = opacity;
      if (missing) missing.style.transform = `scale(${1 - 0.1 * Math.sin(Math.PI * span(progress, 0.26, 0.7))})`;
    };
  }, [lost, lastGap, board, values]));
  const sum = (i: number, value: number, down: boolean) => (
    <b className={`nkk-sum${down ? " nkk-down" : ""}`} data-state={states[i] === "bad" ? "bad" : states[i] === "done" || lit.has(i) ? "lit" : undefined} data-tapped={tappedRun === i ? "" : undefined} data-kakuro-run={i}>{value}</b>
  );
  return (
    <div
      ref={grid}
      className="kakuro-board nkk-board"
      data-kakuro-signed=""
      data-finish={clock?.outcome.result}
      style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`, "--n": size, "--gold": won ? span(p, 0.3, 0.45) : 0, "--lift": won ? span(p, 0, 0.12) : 0, "--grey": lost ? span(p, 0.05, 0.95) : 0, ...style } as CSSProperties}
    >
      {Array.from({ length: rows * size }, (_, cell) => {
        const row = Math.floor(cell / size);
        const col = cell % size;
        const place = { gridRow: row + 1, gridColumn: col + 1 };
        if (!white.has(cell)) {
          const clue = clueAt.get(cell);
          if (!clue) return <div key={cell} className="nkk-block" style={place} aria-hidden="true" />;
          const across = clue.right > 0 ? runAt(cell, true) : -1;
          const down = clue.down > 0 ? runAt(cell, false) : -1;
          return (
            <div
              key={cell}
              className="nkk-block nkk-clue"
              style={place}
              aria-hidden={onClue ? undefined : "true"}
              role={onClue ? "button" : undefined}
              aria-label={onClue ? `Clue ${[clue.right > 0 ? `${clue.right} across` : "", clue.down > 0 ? `${clue.down} down` : ""].filter(Boolean).join(", ")}: show its digit sets` : undefined}
              onClick={
                onClue
                  ? (event) => {
                      // The half tapped picks the run: above the line the across sum, below it the down sum.
                      const r = event.currentTarget.getBoundingClientRect();
                      const top = (event.clientX - r.left) / r.width > (event.clientY - r.top) / r.height;
                      const pick = (top && across >= 0) || down < 0 ? across : down;
                      if (pick >= 0) onClue(pick);
                    }
                  : undefined
              }
            >
              {across >= 0 ? sum(across, clue.right, false) : null}
              {down >= 0 ? sum(down, clue.down, true) : null}
            </div>
          );
        }
        const mine = through(cell);
        const value = values[cell] ?? 0;
        const marks = pencil?.[cell] ?? [];
        const tone = tones?.[cell] ?? "entry";
        const bad = !tones && mine.some((i) => states[i] === "bad");
        const done = !tones && mine.some((i) => states[i] === "done");
        const state = lost ? (value ? (done ? "done" : "held") : "gap") : cell === selected && !clock ? "selected" : bad ? "bad" : !clock && mine.some((i) => lit.has(i)) ? "lit" : undefined;
        const open = lost && value ? mine.filter((i) => states[i] !== "done") : [];
        return (
          <button
            key={cell}
            type="button"
            disabled={!onSelect}
            onClick={onSelect ? () => onSelect(cell) : undefined}
            className={`nkk-cell kakuro-tone-${tone}`}
            data-state={state}
            data-tone={tone === "entry" ? undefined : tone}
            style={place}
            aria-label={`Row ${row}, column ${col}, ${value ? value : marks.length ? `notes ${marks.join(" ")}` : "empty"}${mine
              .map((i) => `, ${runs[i]!.across ? "across" : "down"} ${runs[i]!.sum}${states[i] === "done" ? " done" : states[i] === "bad" ? " broken" : ""}`)
              .join("")}`}
            data-kakuro-cell={cell}
          >
            <span
              className="nkk-tile"
              style={lastGap && !value ? {
                outline: "2px solid var(--jz-gold)", outlineOffset: -3,
                transform: `scale(${1 - 0.1 * Math.sin(Math.PI * span(p, 0.26, 0.7))})`,
              } : undefined}
            >
              {tone === "wrong" && corrections?.[cell] ? (
                <span className="flex items-center gap-1" style={{ fontSize: "max(12px, calc(var(--cw) * 0.44))" }}>
                  <s>{value}</s><b style={{ color: "var(--jz-navy)" }}>{corrections[cell]}</b>
                </span>
              ) : value ? (
                <span key={value} className="kakuro-digit nkk-digit" data-kakuro-placed={placed === cell ? "" : undefined}>{value}</span>
              ) : marks.length ? (
                <span className="kakuro-marks nkk-marks" aria-hidden="true">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => <span key={d}>{marks.includes(d) ? d : ""}</span>)}
                </span>
              ) : null}
              {held?.(cell) ? <i className="nkk-ring" data-kakuro-held="" aria-hidden="true" /> : null}
            </span>
            {open.map((i) => <i key={i} className="nkk-open" data-down={runs[i]!.across ? undefined : ""} style={{ opacity: span(p, 0.25, 0.55) }} aria-hidden="true" />)}
          </button>
        );
      })}
    </div>
  );
}

/** The losing finish: the light slides off the board from its far corner, the gaps go grey and the keys go dark. */
export function KakuroDusk({ padTop }: { padTop: number }) {
  const p = useFinishClock("kakuro", "loss")?.p ?? 1;
  const dark = span(p, 0.05, 0.45);
  const slide = p < 0.5 ? 1 - 2 * p : -0.62 * span(p, 0.5, 1);
  return (
    <>
      <div className="nkk-dusk" style={{ opacity: dark, bottom: `calc(100% - ${padTop - 5}px)` }} aria-hidden="true" />
      <div className="nkk-pad-off" style={{ opacity: dark, top: padTop - 5 }} aria-hidden="true" />
      <div className="nkk-beam" style={{ transform: `translateX(${(46 * slide).toFixed(1)}%) skewX(-24deg)`, opacity: span(p, 0.02, 0.2) * (1 - 0.45 * span(p, 0.6, 1)) }} aria-hidden="true" />
    </>
  );
}

// Only the group's opacity varies during a pop. Keep the path coordinates and stars fixed.
const TileFlash = memo(function TileFlash({ cell, x, y, cw, ch, spring }: {
  cell: number; x: number; y: number; cw: number; ch: number; spring: boolean;
}) {
  const n = spring ? 22 : 11;
  const ray = (k: number) => {
    const a = (k * 2 * Math.PI) / n + (cell % 3) * 0.2 + (k % 3) * 0.07;
    const far = cw * (spring ? 1.5 : 0.98) * (0.72 + 0.28 * (((k * 5) % 4) / 3));
    return `M${(x + Math.cos(a) * cw * 0.56).toFixed(1)} ${(y + Math.sin(a) * ch * 0.4).toFixed(1)}L${(x + Math.cos(a) * far).toFixed(1)} ${(y + Math.sin(a) * far).toFixed(1)}`;
  };
  const all = Array.from({ length: n }, (_, k) => k);
  const [sx, sy] = [x + cw * 0.34, y - ch * 0.3];
  return (
    <>
      <circle cx={x} cy={y + ch * 0.1} r={cw * (spring ? 1.7 : 1.15)} fill="url(#nkk-glow)" />
      <path d={all.map(ray).join("")} stroke="#fff2a0" strokeWidth="0.8" strokeOpacity="0.75" />
      {spring ? <path d={all.filter((k) => k % 3 === 0).map(ray).join("")} stroke="#fffef0" strokeWidth="1.3" /> : null}
      <circle cx={sx} cy={sy} r="8" fill="url(#nkk-star)" />
      <path d={`M${sx - 12} ${sy}L${sx} ${sy - 0.8}L${sx + 12} ${sy}L${sx} ${sy + 0.8}ZM${sx} ${sy - 9.5}L${sx + 0.8} ${sy}L${sx} ${sy + 9.5}L${sx - 0.8} ${sy}Z`} fill="#fffef4" />
    </>
  );
});

/** The light round the tiles that are up, drawn over the board in its own box: long fine rays from each and a star at its corner. */
export function KakuroSparks({ board, clock, last, style }: { board: Board; clock: FinishClock | null; last: number | null; style: { left: number; top: number; width: number; height: number } }) {
  const svg = useRef<SVGSVGElement>(null);
  const rows = board.rows ?? board.size;
  useFinishPaint("kakuro", "win", useCallback(() => {
    if (!svg.current) return;
    const lights = Array.from(svg.current.querySelectorAll<SVGGElement>("[data-flash]"), (node) => {
      const cell = Number(node.dataset["flash"]);
      return { node, row: Math.floor(cell / board.size), col: cell % board.size, final: cell === last };
    });
    return (p) => {
      for (const { node, row, col, final } of lights) {
        const { up } = winTile(p, row, col, rows, board.size, final);
        node.style.opacity = up < 0.3 ? "0" : String(up);
        if (final) {
          node.children[0]?.setAttribute("visibility", p > 0.68 ? "hidden" : "visible");
          node.children[1]?.setAttribute("visibility", p > 0.68 ? "visible" : "hidden");
        }
      }
    };
  }, [board, last, rows]));
  if (clock?.outcome.result !== "win") return null;
  const cw = (style.width - 10) / board.size;
  const ch = (style.height - 10) / rows;
  return (
    <svg ref={svg} className="nkk-sparks" viewBox={`0 0 ${style.width} ${style.height}`} style={style} aria-hidden="true">
      <defs>
        <radialGradient id="nkk-glow"><stop offset="0" stopColor="#ffe96a" stopOpacity="0" /><stop offset="0.42" stopColor="#ffe96a" stopOpacity="0.06" /><stop offset="0.62" stopColor="#ffe05a" stopOpacity="0.24" /><stop offset="1" stopColor="#ffd84a" stopOpacity="0" /></radialGradient>
        <radialGradient id="nkk-star"><stop offset="0" stopColor="#fffef0" stopOpacity="0.95" /><stop offset="0.35" stopColor="#ffeb80" stopOpacity="0.4" /><stop offset="1" stopColor="#ffe060" stopOpacity="0" /></radialGradient>
      </defs>
      {board.white.map((cell) => {
        const row = Math.floor(cell / board.size);
        const col = cell % board.size;
        const x = 5 + (col + 0.5) * cw;
        const y = 5 + (row + 0.42) * ch;
        return (
          <g key={cell} data-flash={cell} opacity={0}>
            <g><TileFlash cell={cell} x={x} y={y} cw={cw} ch={ch} spring={false} /></g>
            {cell === last ? <g><TileFlash cell={cell} x={x} y={y} cw={cw} ch={ch} spring /></g> : null}
          </g>
        );
      })}
    </svg>
  );
}

/** A number key: plain, or one of the grid's counted digits with what is left of it. */
export function KakuroKey({ digit, copies, left, pressed, disabled, onTap }: { digit: number; copies: number | null; left: number; pressed: boolean; disabled: boolean; onTap: () => void }) {
  if (copies === null) return <button type="button" className="kakuro-key nkk-key" disabled={disabled} onClick={onTap}>{digit}</button>;
  const state = copies === 0 ? "none" : left <= 0 ? "used" : "left";
  return (
    <button
      type="button"
      className="kakuro-key nkk-key"
      disabled={disabled}
      onClick={onTap}
      data-kakuro-supply={copies === 0 ? "none" : left <= 0 ? "used" : `×${left}`}
      data-supply={state}
      aria-label={copies === 0 ? `${digit}, not in this grid` : left <= 0 ? `${digit}, all used: show where` : `${digit}, ${left} left`}
      aria-disabled={left <= 0 ? true : undefined}
      aria-pressed={left <= 0 ? pressed : undefined}
    >
      <i className="nkk-loop" aria-hidden="true" />
      {digit}
      <em aria-hidden="true">{Math.max(0, left)}</em>
    </button>
  );
}

export function KakuroTool({ kind, label, pressed, disabled, onTap }: { kind: "pencil" | "clear"; label: string; pressed?: boolean; disabled: boolean; onTap: () => void }): ReactNode {
  return (
    <button type="button" className={`nkk-key ${kind === "pencil" ? "kakuro-pencil" : "nkk-wide"}`} aria-label={label} aria-pressed={pressed} disabled={disabled} onClick={onTap}>
      {kind === "pencil" ? (
        <svg viewBox="0 0 30 34" width="32" height="36" aria-hidden="true"><path d="M20.4 2.6L27.6 8.1L24.4 12.3L17.2 6.8ZM15.6 8.9L22.8 14.4L11.2 29.4L4 23.9ZM3 25.7L9.2 30.4L2.2 33Z" fill="currentColor" /></svg>
      ) : (
        <svg viewBox="0 0 38 24" width="37" height="23" aria-hidden="true"><path d="M11.5 0.8H34.5Q37 0.8 37 3.3V20.7Q37 23.2 34.5 23.2H11.5L1 12Z" fill="currentColor" /><path d="M18.5 7.4L27.7 16.6M27.7 7.4L18.5 16.6" stroke="#0c2f2c" strokeWidth="3.6" strokeLinecap="round" /></svg>
      )}
    </button>
  );
}

/** The performance box: a clue block lifted out of the grid, a gold tile for each part snapped under it. */
export function KakuroBox() {
  const box = usePerformanceBox();
  return (
    <div className="nkb" data-still={box.still ? "" : undefined}>
      <div className="nkb-total">
        <span>Total</span>
        <b data-long={scoreLength(box.score)}>{box.score.text}</b>
      </div>
      <ul data-count={box.parts.length}>
        {box.parts.map((part, i) => (
          <li key={part.name} style={{ "--i": i } as CSSProperties}><b data-words={part.text.length > 3 ? "" : undefined}>{part.text}</b><em>{part.name}</em></li>
        ))}
      </ul>
      <p data-long={lineLength(box.line)}>{box.line}</p>
      <button type="button" onClick={box.button.onPress}>{box.button.label}</button>
    </div>
  );
}

