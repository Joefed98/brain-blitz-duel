/**
 * Matchmaker's December 2026 look, the signed "Sweet pairs": cream cards with one painted picture each fill the play area,
 * plum backs with a bolt, a teal edge on the card just turned and a soft gold glow round a pair. The win is "The ripple
 * shuffle" (the cards turn in diagonal waves under a fan of warm light), the loss "Last light" (the pairs never found go
 * dark and a cold light settles on the ones that were). Presentation only.
 */
import { memo, useEffect, useLayoutEffect, useMemo, useRef, type CSSProperties, type ReactNode } from "react";

import { looksEndMoving, looksEndSeconds, step } from "@/components/puzzles/attention/looksEnd";
import type { PaintedKind } from "@/components/puzzles/attention/paintedSet";
import { PAIR_FLIP_MS, type PairCard } from "@/lib/duel/types";
import type { RoundEndMoment } from "@/lib/roundEnd/moment";
import { pairPictureUrl, type PairPicture } from "./pairPictures";
import "@/components/puzzles/attention/grain.css";
import "./pairTable.css";

/** The finishes' lengths (ms): the signed win and loss. */
export const PAIR_FINISH_MS = { win: 3_800, loss: 3_200 } as const;

export interface PairGrid {
  cols: number;
  rows: number;
  cw: number;
  ch: number;
  gapX: number;
  gapY: number;
}

/** The cards at their largest in a `w` × `h` play area: 8 px in from the sides, 5.5 from the header, 12 clear of the foot (bottom-clearance-check). */
export function pairGrid(w: number, h: number, count: number, cols: number): PairGrid {
  const rows = Math.ceil(count / cols);
  const gapX = cols >= 6 ? 3 : 5;
  const gapY = 5;
  let cw = (w - 16 - gapX * (cols - 1)) / cols;
  let ch = (h - 17.9 - gapY * (rows - 1)) / rows;
  // A card is a card: never wider than 0.8 of its height nor taller than 2.2 widths.
  cw = Math.min(cw, ch * 0.8);
  ch = Math.min(ch, cw * 2.2);
  return { cols, rows, cw: Math.floor(cw * 2) / 2, ch: Math.floor(ch * 2) / 2, gapX, gapY };
}

const BOLT = "M14 1 2 19h8l-3 14L22 13h-8l4-12z";

/** The plum back's bolt in its ring. */
const BACK_BADGE = (
  <svg className="pairs-badge" viewBox="0 0 40 40" aria-hidden="true">
    <linearGradient id="pairs-bolt" x1="0.6" y1="0" x2="0.4" y2="1">
      <stop offset="0" stopColor="#FFF0C4" />
      <stop offset="0.5" stopColor="#EBCB85" />
      <stop offset="1" stopColor="#B0863C" />
    </linearGradient>
    <circle cx="20" cy="20" r="18.4" fill="#170722" stroke="#FF6BD6" strokeWidth="2.6" />
    <circle cx="20" cy="20" r="14.8" fill="none" stroke="#FF6BD6" strokeOpacity="0.34" strokeWidth="0.9" />
    <path transform="translate(12.4 8.2) scale(.64 .68)" d={BOLT} fill="url(#pairs-bolt)" stroke="#8C6428" strokeOpacity="0.55" strokeWidth="0.6" />
  </svg>
);

/** A card's picture: the painted one, or the drawn symbol that stands in for it. */
export interface PairFace {
  picture: PairPicture;
  kind: PaintedKind;
  drawn: ReactNode;
}

function FaceArt({ face }: { face: PairFace }) {
  if (face.kind === "waiting") return null;
  return (
    <span className="pairs-art" data-pair-art={face.kind}>
      {face.kind === "painted" ? <img src={pairPictureUrl(face.picture)} alt="" draggable={false} /> : face.drawn}
    </span>
  );
}

export type PairCardState = "down" | "up" | "found";

/** One card: its back and its face, turned over by `state`. `cold`: never found, the clock ran out. */
export const PairTableCard = memo(function PairTableCard({ state, face, cold }: { state: PairCardState; face: PairFace; cold?: boolean | undefined }) {
  return (
    <span className="pairs-card" data-state={state} data-cold={cold ? "" : undefined} style={{ transitionDuration: `${PAIR_FLIP_MS}ms` }}>
      <span className="pairs-back">{BACK_BADGE}</span>
      <span className="pairs-face" aria-hidden="true"><FaceArt face={face} /></span>
    </span>
  );
});

/** The fan's beams as signed: degrees off straight up, each side of the middle. */
const BEAMS = [
  [2.7, 4.8],
  [10.4, 13],
  [17, 20.6],
  [28, 35],
] as const;

/** The fan's light: the lamp at its foot, the glow round it and the beams, warm or cold; `wide` is how much reaches the far cards. */
const LIGHT = {
  win: { lamp: "#FFEDAC", glow: "#FFC271", beam: "#F6E2AC", wide: 0.06, beams: 1 },
  loss: { lamp: "#B4F6FF", glow: "#8EEBFF", beam: "#CDEBF8", wide: 0.045, beams: 0.6 },
} as const;

/** The fan of light from the foot of the table: a lamp's glow, wide over the cards, with eight soft beams in it; warm for a win and cold for a loss. */
function Fan({ w, h, cold }: { w: number; h: number; cold: boolean }) {
  const { beams, wedge } = useMemo(() => {
    const cx = w / 2;
    const reach = Math.hypot(w, h) * 1.3;
    const at = (d: number) => `${(cx + Math.sin((d * Math.PI) / 180) * reach).toFixed(1)} ${(h - Math.cos((d * Math.PI) / 180) * reach).toFixed(1)}`;
    // Each beam is laid twice, the second a little narrower, so its edges are soft.
    const slice = (a: number, b: number) => [0, 0.5].map((e) => `M${cx} ${h}L${at(a + e)}L${at(b - e)}Z`);
    return { beams: BEAMS.flatMap(([a, b]) => [...slice(a, b), ...slice(-b, -a)]), wedge: [24, 27, 30, 33].map((d) => slice(-d, d)[0]!) };
  }, [w, h]);
  const is = cold ? LIGHT.loss : LIGHT.win;
  const r = Math.min(h, w * 2.1);
  return (
    <svg className="pairs-fan" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <defs>
        <radialGradient id="pairs-beam" gradientUnits="userSpaceOnUse" cx={w / 2} cy={h} r={r}>
          <stop offset="0" stopColor={is.beam} stopOpacity={0.22 * is.beams} />
          <stop offset="0.35" stopColor={is.beam} stopOpacity={0.18 * is.beams} />
          <stop offset="0.75" stopColor={is.beam} stopOpacity={0.12 * is.beams} />
          <stop offset="1" stopColor={is.beam} stopOpacity={0.06 * is.beams} />
        </radialGradient>
        <radialGradient id="pairs-glow" gradientUnits="userSpaceOnUse" cx={w / 2} cy={h} r={r}>
          <stop offset="0" stopColor={is.glow} stopOpacity="0.42" />
          <stop offset="0.12" stopColor={is.glow} stopOpacity="0.29" />
          <stop offset="0.2" stopColor={is.glow} stopOpacity="0.21" />
          <stop offset="0.34" stopColor={is.glow} stopOpacity={is.wide + 0.02} />
          <stop offset="1" stopColor={is.glow} stopOpacity={is.wide} />
        </radialGradient>
        <radialGradient id="pairs-lamp" gradientUnits="userSpaceOnUse" cx={w / 2} cy={h + 2} r="44">
          <stop offset="0" stopColor={is.lamp} stopOpacity="0.84" />
          <stop offset="0.3" stopColor={is.lamp} stopOpacity="0.68" />
          <stop offset="0.52" stopColor={is.lamp} stopOpacity="0.24" />
          <stop offset="1" stopColor={is.lamp} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={w} height={h} fill="url(#pairs-glow)" />
      <g data-fan-beams="">
        {wedge.map((d) => (
          <path key={d} d={d} fill={is.glow} fillOpacity={is.wide} />
        ))}
        {beams.map((d) => (
          <path key={d} d={d} fill="url(#pairs-beam)" />
        ))}
      </g>
      <circle cx={w / 2} cy={h + 2} r="44" fill="url(#pairs-lamp)" />
    </svg>
  );
}

/** Where the finish is, written straight to the cards as it plays (56 of them on Expert). */
function drawFinish(root: HTMLElement, end: RoundEndMoment, cols: number, found: ReadonlySet<number>, s: number): void {
  const win = end.outcome.result === "win";
  const cards = root.querySelectorAll<HTMLElement>("[data-pair-card]");
  const rows = Math.ceil(cards.length / cols);
  const far = Math.max(1, cols + rows - 2);
  cards.forEach((card, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const body = card.firstElementChild as HTMLElement;
    if (win) {
      // Two waves of a full turn each, from the top left and then from the foot's right corner.
      const one = step(s, 0.5 + 0.9 * ((col + row) / far), 0.62);
      const two = step(s, 1.65 + 0.8 * (1 - (col + row) / far), 0.62);
      const turn = (one + two) * Math.PI;
      const across = Math.max(0.1, Math.abs(Math.cos(turn)));
      body.style.transform = one + two > 0 && one + two < 2 ? `scaleX(${across.toFixed(3)}) scale(${(1 + 0.065 * Math.sin(Math.PI * two)).toFixed(3)})` : "";
      card.toggleAttribute("data-turning", one + two > 0 && one + two < 2 && across < 0.97);
      return;
    }
    if (!found.has(i)) return;
    // The table dims, then the light swings back over the found cards, right to left.
    const dim = step(s, 0.25, 0.45) * (1 - step(s, 0.5 + 1.15 * (1 - col / Math.max(1, cols - 1)), 0.45));
    card.style.setProperty("--pairs-dim", (dim * (cards.length - found.size === 2 ? 0.25 : 0.46)).toFixed(3));
  });
  const fan = root.querySelector<SVGElement>(".pairs-fan");
  if (!fan) return;
  const up = win ? step(s, 0.45, 0.8) : step(s, 0.7, 0.8);
  const down = win ? step(s, 2.5, 1.1) : step(s, 2.1, 0.9);
  fan.style.opacity = (up * (1 - (win ? 0.45 : 0.47) * down)).toFixed(3);
  const beams = fan.querySelector<SVGElement>("[data-fan-beams]")!;
  beams.setAttribute("transform", `rotate(${((win ? 5 : 7) * (0.5 - step(s, 0.4, win ? 3 : 2.2))).toFixed(2)} ${fan.clientWidth / 2 || 195} ${fan.clientHeight || 792})`);
  beams.style.opacity = (1 - 0.35 * down).toFixed(3);
}

/** The whole table: the cards in their places, the look's countdown while the board shows, and the finish. */
export function PairTable({
  w,
  h,
  cols,
  cards,
  faces,
  open,
  found,
  showing,
  look,
  end,
  onCard,
}: {
  w: number;
  h: number;
  cols: number;
  cards: readonly PairCard[];
  faces: readonly PairFace[];
  open: readonly number[];
  found: ReadonlySet<number>;
  /** The board shows face up (the opening look). */
  showing: boolean;
  /** Seconds left of the opening look, on the table's middle. */
  look: number | null;
  end: RoundEndMoment | null;
  onCard?: ((index: number, card: Element) => void) | undefined;
}) {
  const root = useRef<HTMLDivElement>(null);
  const g = pairGrid(w, h, cards.length, cols);
  const loss = end?.outcome.result === "loss";
  const foundRef = useRef(found);
  foundRef.current = found;
  useLayoutEffect(() => {
    const el = root.current;
    if (!el || !end) return;
    let raf = 0;
    const draw = () => {
      const now = performance.now();
      drawFinish(el, end, cols, foundRef.current, looksEndSeconds(end, PAIR_FINISH_MS, now));
      raf = looksEndMoving(end, now) ? requestAnimationFrame(draw) : 0;
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [end, cols, w, h]);
  useEffect(() => {
    if (end) return;
    root.current?.querySelectorAll<HTMLElement>("[data-pair-card]").forEach((c) => {
      (c.firstElementChild as HTMLElement).style.transform = "";
      c.style.removeProperty("--pairs-dim");
      c.removeAttribute("data-turning");
    });
  }, [end]);
  return (
    <div ref={root} className="pairs-table" data-game-arena="pairmatch" data-pair-cols={cols} data-pair-finish={end?.outcome.result} style={{ width: w, height: h }}>
      <div
        className="pairs-grid"
        style={{ gridTemplateColumns: `repeat(${cols}, ${g.cw}px)`, gridAutoRows: `${g.ch}px`, columnGap: g.gapX, rowGap: g.gapY, ["--pairs-w" as string]: `${g.cw}px`, ["--pairs-h" as string]: `${g.ch}px` }}
      >
        {cards.map((card, i) => {
          const is: PairCardState = found.has(i) ? "found" : !loss && (showing || open.includes(i)) ? "up" : "down";
          return (
            <button
              key={i}
              type="button"
              className="pairs-place"
              data-pair-card=""
              data-pair-left={loss && !found.has(i) ? "" : undefined}
              data-picked={is === "up" && !showing ? "" : undefined}
              aria-label={is === "down" ? "Face-down card" : faces[i]!.kind === "painted" ? faces[i]!.picture.replace("-", " ") : `${card.colour} ${card.shape}`}
              onPointerDown={onCard ? (e) => onCard(i, e.currentTarget) : undefined}
              onClick={onCard ? (e) => (e.detail === 0 ? onCard(i, e.currentTarget) : undefined) : undefined}
            >
              <PairTableCard state={is} face={faces[i]!} cold={loss && !found.has(i)} />
            </button>
          );
        })}
      </div>
      {end ? <Fan w={w} h={h} cold={loss} /> : null}
      {look !== null ? (
        <b className="pairs-look" data-pair-look="" aria-hidden="true">
          {look}
        </b>
      ) : null}
    </div>
  );
}

/**
 * A small still board (the round intro, the answer reveal), `cols` cards a row. `tall`: a card's height over its width; the
 * reveal's cards are square on a short phone, so the whole board stays as wide as it can. `radius`: the cards' corners.
 */
export function PairStill({ cols, faces, found, width, dimRest, tall = 1.24, radius }: { cols: number; faces: readonly PairFace[]; found: ReadonlySet<number>; width: number; dimRest?: boolean; tall?: number; radius?: number }) {
  const gap = cols >= 6 ? 3 : 5;
  const cw = (width - gap * (cols - 1)) / cols;
  const corner = radius === undefined ? null : { ["--puzzle-cell-radius" as string]: `${radius}px` };
  return (
    <div className="pairs-grid pairs-still" style={{ gridTemplateColumns: `repeat(${cols}, ${cw}px)`, gridAutoRows: `${cw * tall}px`, gap, ["--pairs-w" as string]: `${cw}px`, ["--pairs-h" as string]: `${cw * tall}px`, ...corner } as CSSProperties}>
      {faces.map((face, i) => (
        <span key={i} className="pairs-place" data-pair-card="" data-pair-unmatched={dimRest && !found.has(i) ? "" : undefined}>
          <PairTableCard state={found.has(i) ? "found" : "up"} face={face} />
        </span>
      ))}
    </div>
  );
}
