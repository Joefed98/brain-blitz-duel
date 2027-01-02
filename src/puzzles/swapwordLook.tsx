import { memo } from "react";
import type { CSSProperties, PointerEvent as ReactPointerEvent, Ref } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { Burst } from "@/components/puzzles/wordScene/Burst";
import { between, SceneCount } from "@/components/puzzles/wordScene/WordScene";
import { timed, type SceneEnd } from "@/components/puzzles/wordScene/sceneEnd";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { squareBoard } from "@/lib/gameFrame/placement";
import { swGeometry, type SwLattice, type SwMark, type SwSwap } from "@/lib/duel/swapword";
import "@/polish-word/swapword-look.css";

/**
 * Swapword's December 2026 look, the print shop (signed: word round 4; finishes final-2, loss-from-final; performance-box):
 * enamel type in dark sockets on a ribbed green ground. Gold in place (this game keeps its gold), mint needed elsewhere in
 * its word, cream neither. Display only, drawn for swapwordRev 9.
 */
type Look = SwMark | "pending" | "missed";
const CAP: Record<string, string> = { "2": "gold", "1": "mint" };
const capOf = (look: Look | undefined) => CAP[String(look)] ?? "cream";

const SwapsIcon = () => (
  <svg width="22" height="20" viewBox="0 0 22 20" fill="none" stroke="#7af0cf" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M1.5 6H20l-4.5-4.5M20.5 14H2l4.5 4.5" /></svg>
);
const FlagIcon = () => (
  <svg width="20" height="22" viewBox="0 0 20 22" fill="none" stroke="#f2cf83" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M2 21V2.4c3-2 5.5-1.6 8 0s5 2 8.5.2v9c-3.5 1.8-6 1.4-8.5-.2s-5-2-8 0" /></svg>
);

/** Swaps left and par, bold white straight on the ground. */
export function SwapCounts({ left, par, h, end, rowRef }: { left: number; par: number; h: number; end: SceneEnd | null; rowRef?: Ref<HTMLDivElement> }) {
  return (
    <SceneCount
      className="sw-count"
      end={end}
      rowRef={rowRef}
      y={between(h, 33, 43)}
      items={[
        { id: "swaps", label: "Swaps left", icon: <SwapsIcon />, value: left, warn: left <= 3 },
        { id: "par", label: "Par", icon: <FlagIcon />, value: par },
      ]}
    />
  );
}

/** An Easy board's square tile, at most (its picture stretches them; the square-cells rule for Easy boards wins). */
const EASY_TILE = 78;

/** Where the board stands on the play screen (signed: 374 × 675 at 390 × 844, 359 × 534 at 375 × 667). */
export function swapwordPlace(w: number, h: number, easy?: { cols: number; rows: number }): { x: number; y: number; w: number; h: number } {
  const top = Math.max(56, Math.min(104, between(h, 66, 93)));
  const height = Math.min(h - top - between(h, 15, 24), (w - 16) * 1.86);
  if (easy) {
    const room = { width: w - 16, height: h - top - between(h, 15, 24) };
    const board = squareBoard(easy.cols, easy.rows, room, EASY_TILE);
    return { x: (w - board.width) / 2, y: top + (room.height - board.height) / 2, w: board.width, h: board.height };
  }
  return { x: 8, y: top, w: w - 16, h: height };
}

const pct = (n: number) => `${(n * 100).toFixed(3)}%`;
const PLATE = (
  <span aria-hidden="true" data-t="" className="word-plate" style={timed(0, 240)} />
);

type BoardPaint = {
  letters: string;
  looks: readonly Look[];
  lattice: SwLattice;
  /** The tile in hand and the one it would change places with: their words are outlined. */
  picked?: number | null;
  aim?: number | null;
  /** Rings single tiles (the reveal's next swap). */
  lit?: ReadonlySet<number>;
  lifted?: number | null;
  style: CSSProperties;
  boardRef?: Ref<HTMLDivElement>;
  onPointerDown?: (event: ReactPointerEvent) => void;
  end?: SceneEnd | null;
  /** The last swap made: the pair that slams home on a win. */
  last?: SwSwap | undefined;
};

/** The crossing words as type in their sockets. Its own box is the lattice's: every cell the same share of it. */
export function SwapBoard({ style, boardRef, onPointerDown, ...paint }: BoardPaint) {
  const { cols, rows } = paint.lattice;
  return (
    <div
      ref={boardRef}
      data-sw-board=""
      onPointerDown={onPointerDown}
      className="sw-board"
      style={{ ...style, "--sw-cols": cols, "--sw-rows": rows, "--sw-w": pct(1 / cols), "--sw-h": pct(1 / rows) } as CSSProperties}
      aria-label={`${gameDisplayName("swapword")} board`}
    >
      <BoardContents {...paint} />
    </div>
  );
}

// Moving the ghost changes neither the lattice nor the marks. Keep the pointer
// handler on the live wrapper so its closure always sees the current round.
const BoardContents = memo(function BoardContents({
  letters, looks, lattice, lit, picked, aim, lifted, end, last,
}: Omit<BoardPaint, "style" | "boardRef" | "onPointerDown">) {
  const { cols, rows, cells, slots } = lattice;
  const geometry = swGeometry(lattice);
  const cellOf = (t: number) => ({ c: cells[t]! % cols, r: Math.floor(cells[t]! / cols) });
  const words = new Set<number>();
  for (const t of [picked, aim]) if (t !== null && t !== undefined) for (const s of geometry.tileSlots[t] ?? []) words.add(s);
  const pair = end?.result === "win" ? last : undefined;
  const hub = pair ? { c: (cellOf(pair[0]).c + cellOf(pair[1]).c) / 2, r: (cellOf(pair[0]).r + cellOf(pair[1]).r) / 2 } : { c: (cols - 1) / 2, r: (rows - 1) / 2 };
  const from = picked !== null && picked !== undefined ? cellOf(picked) : null;
  const to = aim !== null && aim !== undefined && aim !== picked ? cellOf(aim) : null;
  return (
    <>
      {cells.map((cell, t) => <span key={cell} aria-hidden="true" className="sw-socket" style={{ left: pct((cell % cols) / cols), top: pct(Math.floor(cell / cols) / rows) }} />)}
      {end?.result === "win" ? <Rings hub={hub} cols={cols} rows={rows} far={Math.max(...cells.map((_, t) => Math.hypot(cellOf(t).c - hub.c, cellOf(t).r - hub.r)))} /> : null}
      {cells.map((cell, t) => {
        const { c, r } = cellOf(t);
        const dx = c - hub.c;
        const dy = r - hub.r;
        const mate = pair && (pair[0] === t ? pair[1] : pair[1] === t ? pair[0] : null);
        const far = Math.hypot(dx, dy);
        const flight = mate !== null && mate !== undefined ? { x: cellOf(mate).c - c, y: cellOf(mate).r - r } : null;
        const loose = end?.result === "loss" && looks[t] !== 2;
        const move: CSSProperties | undefined = end?.result === "win"
          ? flight
            ? timed(0, SLAM, { "--fx": `${flight.x * 100}%`, "--fy": `${flight.y * 100}%`, "--ox": `${(-flight.y / (Math.hypot(flight.x, flight.y) || 1)) * 102}%`, "--oy": `${(flight.x / (Math.hypot(flight.x, flight.y) || 1)) * 30}%`, "--fz": pair![0] === t ? "-28deg" : "17deg", zIndex: 4 } as CSSProperties)
            : far < 0.9 ? undefined
            : timed(flipAt(far), 460, { "--ax": Math.abs(dy) >= Math.abs(dx) ? -1 : 0, "--ay": Math.abs(dy) >= Math.abs(dx) ? 0 : -1, "--fz": `${Math.abs(dy) >= Math.abs(dx) || dx > 0 ? 6 : -6}deg` } as CSSProperties)
          : loose ? timed(260 + ((t * 137) % 3) * 90, 900) : undefined;
        return (
          <span
            key={cell}
            className="sw-place"
            data-sw-tile={t}
            data-sw-lit={lit?.has(t) || (from !== null && (t === picked || t === aim)) ? "" : undefined}
            data-lifted={lifted === t ? "" : undefined}
            style={{ left: pct(c / cols), top: pct(r / rows) }}
          >
            <span className="word-cap" data-cap={capOf(looks[t])} data-loose={loose ? "" : undefined} data-slam={flight ? "" : undefined} {...(move ? { "data-t": "", style: move } : {})}>
              {end?.result === "win" ? PLATE : null}
              {end?.result === "win" ? <span aria-hidden="true" data-t="" data-lit="" className="word-plate" style={timed(flipAt(far) + 150, 160)} /> : null}
              {end?.result === "win" && move && !flight ? <><i aria-hidden="true" className="sw-side" data-at={Math.abs(dy) >= Math.abs(dx) ? "top" : "left"} /><i aria-hidden="true" className="sw-side" data-at={Math.abs(dy) >= Math.abs(dx) ? "foot" : "right"} /></> : null}
              <span className="sw-letter">{letters[t]}</span>
            </span>
          </span>
        );
      })}
      {[...words].map((s) => {
        const slot = slots[s]!;
        return <span key={s} aria-hidden="true" className="sw-word" style={{ left: pct(slot.col / cols), top: pct(slot.row / rows), width: pct((slot.across ? slot.len : 1) / cols), height: pct((slot.across ? 1 : slot.len) / rows) }} />;
      })}
      {from && to ? <SwapArrow from={from} to={to} cols={cols} rows={rows} /> : null}
      {end?.result === "win" ? <span aria-hidden="true" data-t="" className="sw-warm" style={timed(SLAM - 120, 2400, { left: pct((hub.c + 0.5) / cols), top: pct((hub.r + 0.5) / rows) })} /> : null}
      {end?.result === "win" ? <Burst style={timed(SLAM - 80, 1500, { left: pct((hub.c + 0.5) / cols), top: pct((hub.r + 0.5) / rows), width: 260, height: 260, zIndex: -1 })} /> : null}
      {pair ? <Trail from={cellOf(pair[0])} to={cellOf(pair[1])} cols={cols} rows={rows} /> : null}
      {end?.result === "win" ? <WinLight hub={hub} lit={cells.map((_, t) => ({ ...cellOf(t), far: Math.hypot(cellOf(t).c - hub.c, cellOf(t).r - hub.r) }))} cols={cols} rows={rows} glints={[0, slots[0]!.len + 3, cells.length - 7, cells.length - 4].map(cellOf)} /> : null}
    </>
  );
});

/** The trade about to be made: out of the tile in hand, over to the tile under the finger. */
function SwapArrow({ from, to, cols, rows }: { from: { c: number; r: number }; to: { c: number; r: number }; cols: number; rows: number }) {
  const right = to.c > from.c;
  const up = to.r < from.r;
  const x = (c: number) => (c + 0.5) * 100;
  const y = (r: number) => (r + 0.5) * 100;
  // A turn in the open: up or down to the other tile's row, then across to its edge; in one line, straight across.
  const line: [number, number][] = to.c === from.c
    ? [[x(from.c), from.r * 100 + (up ? 4 : 96)], [x(to.c), to.r * 100 + (up ? 96 : 4)]]
    : to.r === from.r
      ? [[x(from.c) + (right ? 46 : -46), y(from.r)], [x(to.c) + (right ? -46 : 46), y(to.r)]]
      : [[x(from.c), from.r * 100 + (up ? 0 : 100)], [x(from.c), y(to.r)], [x(to.c) + (right ? -50 : 50), y(to.r)]];
  const [ex, ey] = line[line.length - 1]!;
  const angle = to.c === from.c ? (up ? -90 : 90) : right ? 0 : 180;
  return (
    <>
      <svg aria-hidden="true" className="sw-arrow" viewBox={`0 0 ${cols * 100} ${rows * 100}`} preserveAspectRatio="none"><polyline points={line.map((p) => p.join(",")).join(" ")} vectorEffect="non-scaling-stroke" /></svg>
      <svg aria-hidden="true" className="sw-arrow-head" viewBox="-9 -7 10 14" style={{ left: pct(ex / 100 / cols), top: pct(ey / 100 / rows), rotate: `${angle}deg` }}><path d="M-6.5 -5.5L0 0L-6.5 5.5" /></svg>
    </>
  );
}

/* ------------------------------------------------------------------ The finish */

export const SWAPWORD_FINISH_MS = { win: 3300, loss: 3100 } as const;
/** The last pair's flight, and the ring's pace outwards, ms a cell. */
const SLAM = 620;
const PACE = 215;
const flipAt = (far: number) => SLAM - 60 + far * PACE;

/** The light the last pair leaves behind as they change places. */
function Trail({ from, to, cols, rows }: { from: { c: number; r: number }; to: { c: number; r: number }; cols: number; rows: number }) {
  const [ax, ay, bx, by] = [from.c * 100 + 50, from.r * 100 + 50, to.c * 100 + 50, to.r * 100 + 50];
  const bow = (side: number) => `M${ax} ${ay}Q${(ax + bx) / 2 - side * (by - ay) * 0.45} ${(ay + by) / 2 + side * (bx - ax) * 0.45} ${bx} ${by}`;
  return <svg data-t="" aria-hidden="true" className="sw-trail" viewBox={`0 0 ${cols * 100} ${rows * 100}`} preserveAspectRatio="none" style={timed(40, 560)}><path d={bow(1) + bow(-1)} vectorEffect="non-scaling-stroke" /></svg>;
}

/** The slam's sparks: angle, how far out they lie, length, white or gold (px). */
const SPARKS = Array.from({ length: 26 }, (_, i) => ({ a: Math.round(i * 137.5) % 360, r: 66 + ((i * 47) % 72), l: 7 + ((i * 5) % 14), white: i % 3 === 0 }));

/** The impact running out: a white ring and three of gold, under the tiles they turn. */
function Rings({ hub, cols, rows, far }: { hub: { c: number; r: number }; cols: number; rows: number; far: number }) {
  const reach = far + 0.8;
  const place = { left: pct((hub.c + 0.5) / cols), top: pct((hub.r + 0.5) / rows), width: pct((2 * reach) / cols), height: pct((2 * reach) / rows) };
  return (
    <span aria-hidden="true" className="sw-rings">
      {[0, 38, 72, 104].map((late, i) => <span key={late} data-t="" data-ring={i} className="sw-ring" style={timed(SLAM + 25 + late, reach * PACE + 160, place)} />)}
    </span>
  );
}

/** Won: the last pair slams home and the impact runs outwards in rings of gold, turning each tile to a polished plate. */
function WinLight({ hub, cols, rows, lit, glints }: { hub: { c: number; r: number }; cols: number; rows: number; lit: readonly { c: number; r: number; far: number }[]; glints: readonly { c: number; r: number }[] }) {
  const left = pct((hub.c + 0.5) / cols);
  const top = pct((hub.r + 0.5) / rows);
  return (
    <span aria-hidden="true" className="sw-light">
      <svg data-t="" className="sw-sparks" viewBox="-50 -50 100 100" style={timed(SLAM - 20, 900, { left, top })}>
        {SPARKS.map(({ a: turn, r, l, white }) => <path key={turn} d={`M0 ${-r}V${-r - l}`} transform={`rotate(${turn})`} stroke={white ? "#fffaf0" : "#ffcf72"} strokeWidth={white ? 2.6 : 1.8} />)}
      </svg>
      <svg data-t="" className="sw-flash" viewBox="-125 -65 250 130" style={timed(SLAM - 40, 900, { left, top })}>
        <path d="M-125 0L0 -2.2L125 0L0 2.2ZM0 -42L1.6 0L0 42L-1.6 0Z" fill="#fffdf0" />
        {[24, 66, 112, 158, 203, 247, 292, 338].map((turn, i) => <path key={turn} d={`M-2.2 0L0 ${i % 2 ? -34 : -24}L2.2 0Z`} transform={`rotate(${turn})`} fill="#fff6d2" />)}
        <circle r="4.5" fill="#fffef8" />
      </svg>
      {lit.map(({ c, r, far: out }) => <span key={`${c}-${r}`} data-t="" className="scene-star" style={timed(flipAt(out), 620, { left: pct((c + 0.75) / cols), top: pct((r + 0.05) / rows), "--rest": 0 } as CSSProperties)} />)}
      {glints.map(({ c, r }, i) => <span key={i} data-t="" className="scene-star" style={timed(2000 + i * 160, 900, { left: pct((c + 0.75) / cols), top: pct((r + 0.02) / rows), "--rest": 0.9 } as CSSProperties)} />)}
    </span>
  );
}

/* ------------------------------------------------------------------ The performance box */

/** The last two letters that changed places (display only): the pair that lands on the slab. */
let pairOnSlab: readonly [string, string] = ["", ""];
export const setSwapPair = (a: string, b: string) => { pairOnSlab = [a, b]; };

/** The swap slab: the two letters trade places and lock into a slab of gold tiles, one for each part of the score. */
export function SwapSlabBox() {
  const box = usePerformanceBox();
  const won = box.outcome.result === "win";
  return (
    <div data-swap-slab="" data-still={box.still ? "" : undefined} className="sw-slab">
      <strong className="sw-slab-tile sw-slab-score" data-words={/^\d+$/.test(box.score.text) ? undefined : ""}><span>{box.score.text}</span></strong>
      {pairOnSlab.map((letter, i) => <span key={i} aria-hidden="true" data-at={i} data-teal={won ? undefined : ""} className="sw-slab-tile sw-slab-letter"><span>{letter || (i ? "←" : "→")}</span></span>)}
      <span aria-hidden="true" className="scene-star sw-slab-star" />
      <dl className="sw-slab-parts" style={{ gridTemplateColumns: `repeat(${Math.max(1, box.parts.length)}, minmax(0, 1fr))` }}>
        {box.parts.map((part, i) => <div key={part.name} className="sw-slab-tile" style={{ animationDelay: `${520 + i * 90}ms` }}><dt>{part.name}</dt><dd data-words={/^\d+$/.test(part.text) ? undefined : ""}>{part.text}</dd></div>)}
      </dl>
      <p className="sw-slab-tile sw-slab-line"><span>{box.line}</span></p>
      <button type="button" className="sw-slab-tile sw-slab-button" onClick={box.button.onPress}><span>{box.button.label}</span></button>
    </div>
  );
}
