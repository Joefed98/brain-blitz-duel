import { Fragment, useId, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from "react";

import { useBeforePaint } from "@/components/puzzles/useBeforePaint";
import { NO_SCROLL_STYLE } from "@/components/puzzles/noScroll";
import { between, byLevel } from "@/components/puzzles/wordScene/WordScene";
import { timed, type SceneEnd } from "@/components/puzzles/wordScene/sceneEnd";
import { squareBoard } from "@/lib/gameFrame/placement";
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { gameDisplayName } from "@/lib/duel/gameNames";
import "@/polish-word/slider-look.css";

/**
 * Slider's December 2026 look (signed: word round 8, final-3, performance-box-2): one connected grid in a brass drum on a
 * teal ground. Words are mint, the rest cream; a locked row carries a gold rod across it with a shut padlock at its end.
 * Display only, and only on wordSlideRev 8: older stamps keep `Board` in wordSlide.tsx.
 */

/** Where every part of the drum stands, px, from the drum's own top left. */
export interface DrumGeometry {
  n: number;
  frameW: number;
  frameH: number;
  tileW: number;
  tileH: number;
  gapX: number;
  gapY: number;
  letter: number;
}
export const DRUM_POST = 14;
const DRUM_CAP = 11;

export function drumGeometry(n: number, frameW: number, frameH: number): DrumGeometry {
  const gapX = byLevel(n, 4, 7, 10, 6);
  const gapY = byLevel(n, 4, 7, 10.5, 6.5);
  const tileW = (frameW - 2 * DRUM_POST - gapX * (n - 1)) / n;
  const tileH = (frameH - 2 * DRUM_CAP - gapY * (n - 1)) / n;
  return { n, frameW, frameH, tileW, tileH, gapX, gapY, letter: Math.round(Math.min(tileW * 0.45, tileH * 0.36, 34) + (n > 4 ? 3 : 0)) };
}

/** The widest reel in the signed Easy picture, px: an Easy board is square cells of this size at most (Joe, 24 Dec 2026). */
const EASY_REEL = 72;

/** The drum's place on the play screen: `w` × `h` is the scene (the signed sizes: 390 × 792 and 375 × 615). */
export function drumPlace(w: number, h: number, linked: boolean, easy = 0): { x: number; y: number; frameW: number; frameH: number } {
  const y = Math.max(52, Math.min(100, between(h, 70, 92)));
  const foot = between(h, 74, 96);
  const x = Math.max(2, 2 + (390 - w) / 15);
  if (easy) {
    // Easy: square reels in their own drum, in the middle of the room the picture's drum fills.
    const gap = byLevel(easy, 4, 7, 10, 6);
    const room = { width: w - 46 - 2 * DRUM_POST, height: h - y - Math.max(66, Math.min(112, foot)) };
    const board = squareBoard(easy, easy, room, EASY_REEL, gap);
    const frameH = board.height + 2 * DRUM_CAP;
    return { x: x + Math.round((room.width - board.width) / 2), y: y + Math.round((room.height - frameH) / 2), frameW: board.width + 2 * DRUM_POST, frameH };
  }
  return { x, y: y + (linked ? 9 : 0), frameW: w - 46, frameH: h - y - Math.max(66, Math.min(112, foot)) };
}

/** A reel's letter, corners and lip at this size: the drum carries them, and so does the finish drawn over it. */
const reelVars = (g: DrumGeometry) => ({ "--drum-letter": `${g.letter}px`, "--reel-r": `${Math.min(8, 4.5 + (g.tileW - 38) * 0.11).toFixed(1)}px`, "--reel-lip-h": g.tileH < 90 ? "7.5%" : "7.2%", "--reel-rim": Math.max(0.3, Math.min(1, 1 - (g.tileW - 40) / 38)).toFixed(2) }) as CSSProperties;

const rowTop = (g: DrumGeometry, row: number) => DRUM_CAP + row * (g.tileH + g.gapY);
const colMid = (g: DrumGeometry, col: number) => DRUM_POST + col * (g.tileW + g.gapX) + g.tileW / 2;

/** The padlock: brass body, steel shackle. Open stands clear on the left, its other leg over the body; shut carries its
 *  keyhole; `faint` (a row that cannot be locked) is the same shape in grey glass. */
export function PadlockArt({ shut, faint = false, size = 32 }: { shut?: boolean; faint?: boolean; size?: number }) {
  const id = useId();
  const steel = faint ? ["#aab0ba", "#a4abb8", "#7a86a0", "#8c94a8"] : ["#8d97ad", "#fbfdff", "#aebcd8", "#e3ecfb"];
  const shackle = shut ? "M7.6 20V10.4a8.4 8.4 0 0 1 16.8 0V20" : "M12 13.6V11a8.1 8.1 0 0 1 16.2 0V20";
  const body = (
    <>
      <rect x=".5" y="17" width="31" height="22.4" rx="4" fill={`url(#${id}b)`} />
      <rect x="1.1" y="17.6" width="29.8" height="21.2" rx="3.6" fill="none" stroke={faint ? "#b9d3d4" : "#ffe9ae"} strokeOpacity={faint ? 0.2 : 0.45} />
    </>
  );
  return (
    <svg aria-hidden="true" width={size} height={size * 1.25} viewBox="0 0 32 40" className="slider-padlock-art">
      <defs>
        <linearGradient id={`${id}s`} gradientUnits="userSpaceOnUse" x1="5" x2="29"><stop offset="0" stopColor={steel[0]} /><stop offset=".3" stopColor={steel[1]} /><stop offset=".62" stopColor={steel[2]} /><stop offset="1" stopColor={steel[3]} /></linearGradient>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="1">{faint ? <><stop offset="0" stopColor="#b7c3c8" /><stop offset="1" stopColor="#a3b1b7" /></> : <><stop offset="0" stopColor="#e9ca89" /><stop offset=".3" stopColor="#dfc17d" /><stop offset=".85" stopColor="#ccb170" /><stop offset="1" stopColor="#9c8147" /></>}</linearGradient>
      </defs>
      <path d={shackle} fill="none" stroke="#14233f" strokeOpacity={faint ? 0.5 : 0.7} strokeWidth="6.8" strokeLinecap="round" />
      {shut ? null : body}
      <path d={shackle} fill="none" stroke={`url(#${id}s)`} strokeWidth="5" strokeLinecap="round" />
      {shut ? body : null}
      {shut ? <path d="M16 22a3.3 3.3 0 0 1 1.9 6l1 5.6h-5.8l1-5.6a3.3 3.3 0 0 1 1.9-6Z" fill="#0f1b2b" /> : null}
    </svg>
  );
}

/** The gold rod through a locked row's reels, its cap at the left end. */
export function ClampRod({ g, row, children }: { g: DrumGeometry; row: number; children?: ReactNode }) {
  return <span aria-hidden="true" data-drum-rod={row} className="drum-rod" style={{ top: rowTop(g, row) + g.tileH - 8 }}>{children}</span>;
}

export function DrumBoard({
  grid, g, good, locked, boardRef, onPointerDown, swapRow = null, picked = null, links, overlay, sag,
}: {
  grid: readonly string[];
  g: DrumGeometry;
  /** Rows reading as words: mint. */
  good: ReadonlySet<number>;
  locked?: ReadonlySet<number>;
  boardRef?: RefObject<HTMLDivElement | null>;
  onPointerDown?: (event: ReactPointerEvent) => void;
  /** The last row, whose tiles swap, and the tile picked to swap. */
  swapRow?: number | null;
  picked?: number | null;
  links?: readonly (readonly [number, number])[] | undefined;
  overlay?: ReactNode;
  /** A lost round's finish: the tiles that did not make it in, and how far each has sagged. */
  sag?: ReadonlyMap<number, number> | undefined;
}) {
  const vars = { width: g.frameW, height: g.frameH, ...reelVars(g) } as CSSProperties;
  return (
    <div data-drum="" className="drum" style={vars}>
      {links?.map(([a, b], i) => (
        <span
          key={a}
          data-slide-link={`${a}-${b}`}
          data-link-tone={i % 2 ? "pink" : "cyan"}
          role="img"
          aria-label={`Columns ${a + 1} and ${b + 1} slide together`}
          className="drum-link"
          style={{ left: colMid(g, a) - 1, width: colMid(g, b) - colMid(g, a) + 2 }}
        />
      ))}
      <span aria-hidden="true" className="drum-back" />
      <div
        ref={boardRef}
        onPointerDown={onPointerDown}
        aria-label={`${gameDisplayName("wordslide")} board`}
        data-cryptex=""
        data-slide-swap-row={swapRow ?? undefined}
        className="drum-reels"
        style={{
          left: DRUM_POST,
          top: DRUM_CAP,
          gridTemplateColumns: `repeat(${g.n}, ${g.tileW}px)`,
          gridTemplateRows: `repeat(${g.n}, ${g.tileH}px)`,
          columnGap: g.gapX,
          rowGap: g.gapY,
          ...(onPointerDown ? NO_SCROLL_STYLE : {}),
        }}
      >
        {grid.map((letter, i) => {
          const row = Math.floor(i / g.n);
          const swappable = swapRow === row;
          const isPicked = swappable && picked === i % g.n;
          return (
            <span
              key={i}
              data-cell={i}
              data-valid-row={good.has(row) ? "true" : undefined}
              data-slide-swap={swappable ? (isPicked ? "picked" : "open") : undefined}
              data-reel-tone={isPicked ? "cyan" : good.has(row) ? "mint" : "cream"}
              className="reel-tile"
              data-top-row={row === 0 ? "" : undefined}
              {...(sag?.has(i) ? { "data-sag": "", style: { "--sag": sag.get(i) } as CSSProperties } : {})}
            >
              <span className="reel-letter">{letter}</span>
            </span>
          );
        })}
      </div>
      <span aria-hidden="true" className="drum-rail" data-at="top" />
      <span aria-hidden="true" className="drum-rail" data-at="foot" />
      <span aria-hidden="true" className="drum-post" data-at="left" />
      <span aria-hidden="true" className="drum-post" data-at="right" />
      {[...(locked ?? [])].map((row) => <ClampRod key={row} g={g} row={row} />)}
      {overlay}
    </div>
  );
}

/** The padlocks beside the rows: brass when the row can be locked, a faint one when it cannot, shut on its rod when it is. */
export function DrumLocks({ g, good, locked, canLock, disabled, onLock, won = false }: {
  g: DrumGeometry;
  good: ReadonlySet<number>;
  locked: ReadonlySet<number>;
  canLock: boolean;
  disabled: boolean;
  onLock: (row: number) => void;
  /** A won round's finish: each row's open padlock gives way to a lamp as its reel stops. */
  won?: boolean;
}) {
  return (
    <>
      {Array.from({ length: g.n }, (_, row) => {
        const shut = locked.has(row);
        const can = shut || (canLock && good.has(row));
        const mid = shut ? rowTop(g, row) + g.tileH - 15 : rowTop(g, row) + g.tileH / 2;
        return (
          <button
            key={row}
            type="button"
            data-slide-lock={row}
            data-slide-lock-shut={shut ? "" : undefined}
            aria-label={shut ? `Unlock row ${row + 1}` : `Lock row ${row + 1}`}
            disabled={!can || disabled}
            data-lock-state={shut ? "shut" : can ? "open" : "none"}
            onClick={() => onLock(row)}
            className="drum-lock"
            style={{ left: g.frameW, top: rowTop(g, row), height: g.tileH }}
          >
            <span className="drum-lock-art" {...(won && !shut ? { "data-t": "", style: timed(300, 250, { top: mid - rowTop(g, row) - 21 }) } : { style: { top: mid - rowTop(g, row) - 21 } })}><PadlockArt shut={shut} faint={!can} /></span>
            {won && !shut ? <span data-t="" className="drum-dot" style={timed(300, 350, { top: g.tileH / 2 })} /> : null}
          </button>
        );
      })}
    </>
  );
}

/** The count row's two line icons: slides made, and the par flag. */
export const SlidesIcon = () => (
  <svg width="20" height="18" viewBox="0 0 20 18" fill="none" stroke="#cfe6e9" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M1.5 5h16.5l-4-3.6M18.5 13H2l4 3.6" /></svg>
);
export const ParIcon = () => (
  <svg width="20" height="22" viewBox="0 0 20 22" fill="none" stroke="#cfe6e9" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M2 21V2.4c3-2 5.5-1.6 8 0s5 2 8.5.2v10c-3.5 1.8-6 1.4-8.5-.2s-5-2-8 0" /></svg>
);

/* ------------------------------------------------------------------ The finish */

/** The finishes' lengths, ms (signed: 3.6 s and 3.4 s). */
export const SLIDER_FINISH_MS = { win: 3600, loss: 3400 } as const;
const SPIN_FROM = 300;
const COPIES = 3;
/** When a row's reel stops: in order, top to bottom. */
const stopAt = (g: DrumGeometry, row: number) => 1850 + (row * 1150) / (g.n - 1);

/** The rows left in the dark, and how far the last tiles of the last one have sagged. */
export function sagOf(n: number, lit: ReadonlySet<number>): ReadonlyMap<number, number> {
  let last = n - 1;
  while (last >= 0 && lit.has(last)) last--;
  return last < 0 ? new Map() : new Map([[last * n + n - 2, 0.93], [last * n + n - 1, 0.8]]);
}

/** Won: every reel spins sideways under the light (its glow stands `rise` px over the top rail), then they stop in order. */
function WinFinish({ grid, g, settled, rise }: { grid: readonly string[]; g: DrumGeometry; settled: boolean; rise: number }) {
  const inner = g.frameW - 2 * DRUM_POST;
  const period = g.n * (g.tileW + g.gapX);
  return (
    <>
      {settled ? null : Array.from({ length: g.n }, (_, row) => {
        const span = stopAt(g, row) - SPIN_FROM;
        return (
          <div key={row} aria-hidden="true" className="drum-spin" style={{ ...reelVars(g), left: DRUM_POST, top: rowTop(g, row), width: inner, height: g.tileH }}>
            <div data-t="" className="drum-strip" style={timed(SPIN_FROM, span, { "--spin": `${-(COPIES - 1) * period}px`, gridTemplateColumns: `repeat(${g.n * COPIES}, ${g.tileW}px)`, columnGap: g.gapX } as CSSProperties)}>
              {Array.from({ length: g.n * COPIES }, (__, i) => (
                <span key={i} data-reel-tone="mint" className="reel-tile"><span data-t="" className="reel-letter" style={timed(SPIN_FROM, span)}>{grid[row * g.n + (i % g.n)]}</span></span>
              ))}
            </div>
            <span data-t="" className="drum-blur" style={timed(SPIN_FROM, span, { "--step": `${g.tileW + g.gapX}px` } as CSSProperties)} />
            {[0.04, 0.96].map((y, i) => <span key={y} data-t="" className="drum-streak" style={timed(SPIN_FROM + 60 + ((row * 130 + i * 210) % 400), span * 0.72, { top: `${y * 100}%`, left: `${(row * 23 + i * 31) % 62}%`, width: inner * 0.18 })} />)}
          </div>
        );
      })}
      <div aria-hidden="true" data-behind="" className="drum-light">
        <span data-t="" className="drum-glow" style={timed(150, 3300, { left: -52, right: -52, top: -rise, height: rise * 2 + 8, "--rest": 0.4 } as CSSProperties)} />
      </div>
      <div aria-hidden="true" className="drum-light">
        <span data-t="" className="drum-toplit" style={timed(150, 3300, { "--rest": 0.2 } as CSSProperties)} />
        {Array.from({ length: g.n }, (_, col) => {
          const half = g.tileW * 0.62;
          const w = half * 2;
          return (
            <Fragment key={col}>
              <span data-t="" className="drum-beam" style={timed(150 + col * 40, 3300, { left: colMid(g, col) - half, width: w, top: -39, height: g.frameH + 72, clipPath: `polygon(${50 - 600 / w}% 0, ${50 + 600 / w}% 0, 100% 100%, 0 100%)`, "--rest": 0.36 } as CSSProperties)} />
              <span data-t="" className="scene-star" style={timed(150 + col * 40, 3300, { left: colMid(g, col), top: 3, "--rest": 1 } as CSSProperties)} />
            </Fragment>
          );
        })}
      </div>
    </>
  );
}

/** Lost: the canopy closes over every row that is not a word. Only the completed rows stay in the light. */
function LossFinish({ g, lit, place, scene }: { g: DrumGeometry; lit: ReadonlySet<number>; place: { x: number; y: number }; scene: { w: number; h: number } }) {
  const lastLit = Math.max(-1, ...lit);
  const beamFoot = lastLit < 0 ? 0 : rowTop(g, lastLit) + g.tileH;
  // Everything but the completed rows' own strips is in the shade, right across the scene.
  const shades: { top: number; foot: number }[] = [];
  let from = -place.y;
  for (let row = 0; row < g.n; row++) {
    if (!lit.has(row)) continue;
    shades.push({ top: from, foot: rowTop(g, row) + (row ? 4 : 3) });
    from = rowTop(g, row) + g.tileH - 1;
  }
  shades.push({ top: from, foot: scene.h - place.y });
  return (
    <div aria-hidden="true" className="drum-light">
      {shades.map(({ top, foot }, i) => <span key={top} data-t="" className="drum-shade" style={timed(600 + i * 130, 760, { left: -place.x, width: scene.w, top, height: foot - top })} />)}
      {lastLit < 0 ? null : Array.from({ length: g.n }, (_, col) => {
        const w = Math.max(44, g.tileW * 1.1);
        return (
          <Fragment key={col}>
            <span data-t="" className="drum-beam" style={timed(300 + col * 40, 3000, { left: colMid(g, col) - w * 0.78, width: w, top: -place.y, height: place.y + beamFoot, clipPath: "polygon(68% 0, 88% 0, 100% 100%, 0 100%)", "--rest": 0.42 } as CSSProperties)} />
            <span data-t="" className="drum-spill" style={timed(700 + col * 40, 2500, { left: colMid(g, col) - w * 0.7, width: w * 1.4, top: beamFoot + 2, height: Math.min(96, g.tileH), "--rest": 0.1 } as CSSProperties)} />
            <span data-t="" className="scene-star" style={timed(1300 + col * 40, 2000, { left: colMid(g, col), top: beamFoot, "--rest": 0.85 } as CSSProperties)} />
          </Fragment>
        );
      })}
    </div>
  );
}

export function DrumFinish({ end, grid, g, lit, place, scene }: { end: SceneEnd; grid: readonly string[]; g: DrumGeometry; lit: ReadonlySet<number>; place: { x: number; y: number }; scene: { w: number; h: number } }) {
  return end.result === "win" ? <WinFinish grid={grid} g={g} settled={end.settled} rise={Math.max(40, Math.min(110, place.y))} /> : <LossFinish g={g} lit={lit} place={place} scene={scene} />;
}

/** A finished drum in the answer reveal, as wide as the reveal's stage allows. */
export function RevealDrum({ grid, n, good, links }: { grid: readonly string[]; n: number; good: ReadonlySet<number>; links?: readonly (readonly [number, number])[] | undefined }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [w, setW] = useState(320);
  useBeforePaint(() => {
    const node = ref.current;
    if (!node) return;
    const measure = () => { if (node.clientWidth > 0) setW(node.clientWidth); };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const flat = drumGeometry(n, w, w);
  const tall = Math.min(flat.tileW * 1.3, 330 / n);
  const g = drumGeometry(n, w, 2 * DRUM_CAP + n * tall + (n - 1) * flat.gapY);
  return (
    <div ref={ref} className="reveal-drum" style={{ paddingTop: links?.length ? 20 : 0 }}>
      <DrumBoard grid={grid} g={g} good={good} links={links} />
    </div>
  );
}

/* ------------------------------------------------------------------ The performance box */

const TICKS = Array.from({ length: 116 }, (_, i) => (i * 360) / 116);
const LEAVES = [[0, 0, -2], [-3, 5.2, -6], [-6, 10.4, -12], [-9, 15.4, -19], [-13, 20.4, -30]] as const;

/** The brass token the drum strikes: reeded edge, laurel marks, the figures cut into its face. */
function TokenArt() {
  const id = useId();
  return (
    <svg viewBox="0 0 311 311" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}r`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe08e" /><stop offset=".3" stopColor="#f8d27f" /><stop offset=".55" stopColor="#dba24e" /><stop offset=".82" stopColor="#cf8f40" /><stop offset="1" stopColor="#c98a3c" /></linearGradient>
        <linearGradient id={`${id}f`} x1=".1" y1=".1" x2=".95" y2=".8"><stop offset="0" stopColor="#fbd88f" /><stop offset=".16" stopColor="#fde3a2" /><stop offset=".45" stopColor="#feebae" /><stop offset=".6" stopColor="#f9da90" /><stop offset=".78" stopColor="#f0ba58" /><stop offset="1" stopColor="#f3c369" /></linearGradient>
        <filter id={`${id}n`} x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="7" /><feColorMatrix values="0 0 0 0 .55  0 0 0 0 .34  0 0 0 0 .1  0 0 0 -5 2.3" /><feComposite in2="SourceGraphic" operator="in" /></filter>
      </defs>
      <ellipse cx="155.5" cy="159.5" rx="153.5" ry="154.5" fill="#a06a28" />
      <ellipse cx="155.5" cy="156.5" rx="154.5" ry="156.5" fill={`url(#${id}r)`} />
      {TICKS.map((a, i) => <path key={a} d="M155.5 4v6.8" stroke={i % 2 ? "#fff3c0" : "#8a5218"} strokeWidth="1.8" transform={`rotate(${a} 155.5 156)`} />)}
      <circle cx="155.5" cy="154.8" r="143.7" fill="#7d4b17" />
      <circle cx="155.5" cy="154.5" r="141.8" fill="#fff0a8" />
      <circle cx="155.5" cy="154.5" r="139.6" fill="#f1c873" />
      <circle cx="155.5" cy="154.5" r="138" fill={`url(#${id}f)`} />
      <circle cx="155.5" cy="154.5" r="138" fill="#fff" opacity=".3" filter={`url(#${id}n)`} />
      {[1, -1].map((side) => (
        <g key={side} transform={`translate(${side > 0 ? 77 : 234} 51) scale(${side} 1)`} fill="#985618">
          {LEAVES.map(([x, y, a]) => <ellipse key={y} cx={x - 5} cy={y} rx="6.5" ry="2" transform={`rotate(${a} ${x - 5} ${y})`} />)}
        </g>
      ))}
    </svg>
  );
}

/** Slider's performance box: the same token for a win and a loss. Every figure is the stored one (usePerformanceBox). */
export function SliderTokenBox() {
  const box = usePerformanceBox();
  const rows = box.parts.slice(0, 4);
  return (
    <div data-slider-token="" data-still={box.still ? "" : undefined} className="slider-token" style={{ "--k": "min(1px, calc(100vw / 390))" } as CSSProperties}>
      <div className="slider-token-face">
        <TokenArt />
        <strong className="token-score" data-words={/^\d+$/.test(box.score.text) ? undefined : ""}>{box.score.text}</strong>
        <span className="token-rule" />
        <dl className="token-parts">
          {rows.map((part, i) => (
            <div key={part.name} style={{ "--in": [49, 51, 62, 70][i] } as CSSProperties}><dt>{part.name}</dt><dd>{part.text}</dd></div>
          ))}
        </dl>
        <p className="token-line">{box.line}</p>
      </div>
      <span aria-hidden="true" className="scene-star" />
      <button type="button" className="token-button" onClick={box.button.onPress}>{box.button.label}</button>
    </div>
  );
}
