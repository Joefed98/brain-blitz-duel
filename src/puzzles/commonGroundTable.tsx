/**
 * Common Ground's December 2026 look, the signed "one painted picture set": two cream discs with gold rims fill the play
 * area, the pictures straight on them (no sticker edge), a red wash round a wrong pick and the lock's time between the
 * discs. The win: the shared picture turns into the light on both discs while a pair of lamps for every pair of the goal
 * lights round the rims. The loss: the table darkens and ripples leave the two missed pictures in pools of light.
 * Presentation only: places, sizes and turns are the deal's (commonGroundLayout).
 */
import { memo, useEffect, useMemo, useState, type KeyboardEvent, type PointerEvent, type MouseEvent } from "react";

import { looksEndMoving, looksEndSeconds, step } from "@/components/puzzles/attention/looksEnd";
import type { PaintedKind } from "@/components/puzzles/attention/paintedSet";
import { commonGroundPlay } from "@/lib/duel/attentionPlay/commonGround";
import { commonGroundLayout, commonSymbol, type CommonGroundPlace, type CommonGroundPuzzleData } from "@/lib/duel/commonGround";
import { commonGroundGlyph, commonGroundGlyphName, type GlyphColour } from "@/lib/duel/commonGroundSymbols";
import type { RoundEndMoment } from "@/lib/roundEnd/moment";
import { groundPictureUrl } from "./commonGroundPictures";
import "@/components/puzzles/attention/grain.css";
import "./commonGroundTable.css";

/** The finishes' lengths (ms): the signed win and loss. */
export const GROUND_FINISH_MS = { win: 3_600, loss: 3_400 } as const;
/** The smallest tap circle round a picture (px), whatever its drawn size. */
const TAP_MIN_PX = 22;

/* -------------------------------------------------------------------------- */
/*  The pictures                                                               */
/* -------------------------------------------------------------------------- */

/** A picture's colour as CSS: a player colour, a natural one, or the picture's main colour darkened or lit. */
function glyphCss(c: GlyphColour, main: GlyphColour): string {
  if (c === "dark") return `color-mix(in srgb, ${glyphCss(main, main)} 42%, black)`;
  if (c === "light") return `color-mix(in srgb, ${glyphCss(main, main)} 35%, white)`;
  return typeof c === "number" ? `var(--jz-player-${c})` : c;
}

/** One picture centred on 0, 0, `size` px across: the painted one, or the drawn one that stands in for it. */
export const GroundPicture = memo(function GroundPicture({ id, size, kind, clip }: { id: number; size: number; kind: PaintedKind; clip: string }) {
  if (kind === "waiting") return null;
  if (kind === "painted") return <image href={groundPictureUrl(id)} x={-size / 2} y={-size / 2} width={size} height={size} data-ground-art="painted" />;
  const g = commonGroundGlyph(id);
  return (
    <g transform={`scale(${size / 100}) translate(-50 -50)`} strokeLinejoin="round" strokeLinecap="round" data-ground-art="drawn">
      <clipPath id={clip}>
        {g.parts.map((p, i) => (
          <path key={i} d={p.d} />
        ))}
      </clipPath>
      {/* the outline under the fills, so only the picture's outer edge (and where parts meet in another colour) shows */}
      {g.parts.map((p, i) => (
        <path key={i} d={p.d} fill="#3B2030" stroke="#3B2030" strokeWidth={5} />
      ))}
      {g.parts.map((p, i) => (
        <path key={i} d={p.d} style={{ fill: glyphCss(p.c, g.colour) }} />
      ))}
      <g clipPath={`url(#${clip})`} pointerEvents="none">
        <rect x={0} y={0} width={100} height={100} fill="url(#ground-lit)" />
        <ellipse cx={34} cy={26} rx={22} ry={9} transform="rotate(-31 34 26)" fill="rgba(255,255,255,0.35)" />
      </g>
      {g.details.map((d, i) => (
        <path
          key={i}
          d={d.d}
          style={{ fill: d.f !== undefined ? glyphCss(d.f, g.colour) : "none", stroke: d.s !== undefined ? glyphCss(d.s, g.colour) : "none" }}
          strokeWidth={d.w ?? 0}
        />
      ))}
    </g>
  );
});

/** The drawn pictures' light, and the finish's gradients (fixed ids: identical wherever drawn). */
function Defs() {
  return (
    <defs>
      <linearGradient id="ground-lit" x1="0.05" y1="0" x2="0.95" y2="1">
        <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.4" />
        <stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0" />
        <stop offset="1" stopColor="#000000" stopOpacity="0.32" />
      </linearGradient>
      <radialGradient id="ground-lamp">
        <stop offset="0" stopColor="#FFE9A0" stopOpacity="0.85" />
        <stop offset="1" stopColor="#FFE9A0" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="ground-glow">
        <stop offset="0" stopColor="#FFF6D2" stopOpacity="0.95" />
        <stop offset="1" stopColor="#FFF6D2" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

/* -------------------------------------------------------------------------- */
/*  Where things go                                                            */
/* -------------------------------------------------------------------------- */

export interface GroundBox {
  r: number;
  centres: [[number, number], [number, number]];
}

/** The two discs at their largest in a w × h play area, one over the other: 9 px clear of the header, 2 px of the sides. */
export function groundBox(w: number, h: number): GroundBox {
  const r = Math.max(40, Math.min((w - 13) / 2, (h - 21) / 4, 300));
  const slack = Math.max(0, h - 4 * r - 20);
  const top = Math.min(9, 5 + slack / 2);
  const between = Math.min(18, 6 + slack / 2);
  const y = slack > 26 ? (h - 4 * r - between) / 2 : top;
  return { r, centres: [[w / 2, y + r], [w / 2, y + 3 * r + between]] };
}

/** The shared picture's size at the middle of its disc in the win, and the light's ring round it (card radii). */
const HERO = 0.8;
const RING = 0.46;

/** Where the win leaves a disc's other pictures: clear of the ring in the middle, off the rim and off each other. */
function winPlaces(places: readonly CommonGroundPlace[], shared: number): Map<number, { x: number; y: number; k: number }> {
  const hero = places.find((p) => p.s === shared);
  const rest = places.filter((p) => p.s !== shared);
  const k = rest.length > 7 ? 0.76 : 0.88;
  const at = rest.map((p) => ({ s: p.s, x: p.x, y: p.y, r: p.size * k }));
  const mid = [...at].sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))[0];
  // The picture in the middle takes the place the shared one leaves.
  if (hero && mid && Math.hypot(mid.x, mid.y) < 0.3) [mid.x, mid.y] = [hero.x, hero.y];
  for (let go = 0; go < 120; go++) {
    for (const a of at)
      for (const b of at) {
        if (a === b) continue;
        const d = Math.hypot(b.x - a.x, b.y - a.y) || 0.01;
        const over = a.r + b.r + 0.02 - d;
        if (over <= 0) continue;
        const [ux, uy] = [(b.x - a.x) / d, (b.y - a.y) / d];
        a.x -= (ux * over) / 2;
        a.y -= (uy * over) / 2;
        b.x += (ux * over) / 2;
        b.y += (uy * over) / 2;
      }
    for (const a of at) {
      const d = Math.hypot(a.x, a.y) || 0.01;
      const want = Math.max(Math.min(RING + a.r * 0.8, 0.88 - a.r), Math.min(0.88 - a.r, d));
      a.x *= want / d;
      a.y *= want / d;
    }
  }
  return new Map(at.map((a) => [a.s, { x: a.x, y: a.y, k }]));
}

/* -------------------------------------------------------------------------- */
/*  A disc's pictures                                                          */
/* -------------------------------------------------------------------------- */

export interface GroundMarks {
  /** A wrong pick (red ring and wash). */
  wrong?: number | null;
  /** The picture just found, on the disc that stays. */
  hit?: number | null;
  /** The reveal and the intro: ring the shared picture. */
  ring?: "gold" | "cyan";
  dimOthers?: boolean;
}

interface DiscProps {
  puzzle: CommonGroundPuzzleData;
  index: number;
  cx: number;
  cy: number;
  r: number;
  shared: number;
  marks: GroundMarks;
  kind: PaintedKind;
  uid: string;
  onTap?: ((s: number) => void) | undefined;
  /** Seconds into the win, or null. */
  win: number | null;
}

function DiscPictures({ puzzle, index, cx, cy, r, shared, marks, kind, uid, onTap, win }: DiscProps) {
  const places = useMemo(() => commonGroundLayout(puzzle, index), [puzzle, index]);
  const winning = win !== null;
  const ends = useMemo(() => (winning ? winPlaces(places, shared) : null), [winning, places, shared]);
  const go = win === null ? 0 : step(win, 0.3, 1.1);
  // The shared picture is drawn last, over the ones it passes.
  const order = winning ? [...places].sort((a, b) => Number(a.s === shared) - Number(b.s === shared)) : places;
  return (
    <g transform={`translate(${cx} ${cy})`} data-card={index}>
      {order.map((p) => {
        const isShared = p.s === shared;
        const sz = p.size * 2 * r;
        // The 22 px floor is for the live board's fingers; a small card (the intro, the tile) scales it down.
        const floor = Math.min(TAP_MIN_PX, r * 0.3);
        const ringR = Math.max(floor, sz * 0.72);
        // commonGroundRev 2: a tap circle ends halfway to the nearest picture, so a tap on one never counts as its neighbour.
        const reach = commonGroundPlay(puzzle) ? Math.min(...places.map((q) => (q === p ? Infinity : Math.hypot(q.x - p.x, q.y - p.y) * r))) / 2 : Infinity;
        const hit = Math.min(reach, Math.max(floor, sz * 0.6));
        let [x, y, k, turn] = [p.x, p.y, 1, p.turn];
        if (win !== null) {
          if (isShared) {
            const over = 1 + 0.06 * step(win, 0.9, 0.5) * (1 - step(win, 1.5, 0.7));
            [x, y, k, turn] = [p.x * (1 - go), p.y * (1 - go), (1 + (HERO / (2 * p.size) - 1) * go) * over, p.turn - 34 * go];
          } else {
            const e = ends!.get(p.s)!;
            [x, y, k] = [p.x + (e.x - p.x) * go, p.y + (e.y - p.y) * go, 1 + (e.k - 1) * go];
          }
        }
        const tap = onTap
          ? {
              role: "button",
              onPointerDown: (e: PointerEvent) => {
                e.preventDefault();
                onTap(p.s);
              },
              // A keyboard's Space (the desktop cursor) arrives as a click with no pointer.
              onClick: (e: MouseEvent) => {
                if (e.detail === 0) onTap(p.s);
              },
              onKeyDown: (e: KeyboardEvent) => {
                if (e.key === "Enter") onTap(p.s);
              },
            }
          : { role: "img" };
        return (
          <g key={p.s} className="ground-place" transform={`translate(${(x * r).toFixed(2)} ${(y * r).toFixed(2)})`} data-symbol={p.s} aria-label={commonGroundGlyphName(p.s)} {...tap}>
            <circle r={hit} fill="transparent" />
            {isShared && win !== null ? (
              <circle r={ringR + (RING * r - ringR) * go} fill="rgba(222,176,104,0.12)" stroke="#F2BE4E" strokeWidth={1.8} opacity={step(win, 0.15, 0.4)} data-shared-ring="gold" />
            ) : null}
            {marks.wrong === p.s ? <circle r={ringR} fill="rgba(255,70,90,0.24)" stroke="#FF4A62" strokeWidth={3} data-wrong-mark="" /> : null}
            <g transform={`rotate(${turn.toFixed(1)}) scale(${(p.flip ? -k : k).toFixed(4)} ${k.toFixed(4)})`} opacity={marks.dimOthers && !isShared ? 0.3 : 1}>
              <GroundPicture id={p.s} size={sz} kind={kind} clip={`ground-${uid}-${index}-${p.s}`} />
            </g>
            {marks.ring && isShared ? (
              <circle r={ringR} fill="none" stroke={marks.ring === "gold" ? "var(--jz-gold)" : "var(--jz-cyan)"} strokeWidth={3} strokeDasharray={marks.ring === "gold" ? undefined : "7 5"} data-shared-ring={marks.ring} />
            ) : null}
            {marks.hit === p.s ? <circle r={ringR} fill="none" stroke="#F2BE4E" strokeWidth={3} pointerEvents="none" data-hit-mark="" /> : null}
          </g>
        );
      })}
    </g>
  );
}

/** Both cards of a pair where `box` puts them: the live board, the reveal, the intro and the tile. */
export function GroundPair({
  puzzle,
  index,
  w,
  h,
  box,
  marks,
  kind,
  uid,
  label,
  onTap,
  end = null,
  s = 0,
}: {
  puzzle: CommonGroundPuzzleData;
  index: number;
  w: number;
  h: number;
  box: GroundBox;
  marks: [GroundMarks, GroundMarks];
  kind: PaintedKind;
  uid: string;
  label: string;
  onTap?: ((s: number) => void) | undefined;
  end?: RoundEndMoment | null;
  /** Seconds into the finish. */
  s?: number;
}) {
  const a = puzzle.cards[index] ?? [];
  const b = puzzle.cards[index + 1] ?? [];
  const shared = a.length && b.length ? commonSymbol(a, b) : -1;
  const { r, centres } = box;
  const u = r / 188;
  const result = end?.outcome.result ?? null;
  const lit = result === "win" ? step(s, 0.1, 0.54) : result === "loss" ? (index === puzzle.fullAt - 1 ? 1 : 0.75) * step(s, 0.4, 0.8) : 0;
  return (
    <div className="ground-pair" style={{ width: w, height: h }} role="group" aria-label={label} data-pair={index}>
      {centres.map(([cx, cy], i) => (
        <span key={i} className="ground-disc" style={{ left: cx - r, top: cy - r, width: 2 * r, height: 2 * r, ["--u" as string]: u, ["--lit" as string]: lit || undefined }}>
          <i className="ground-rim" />
        </span>
      ))}
      <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h}>
        <Defs />
        {centres.map(([cx, cy], i) => (
          <g key={i} fill="none" stroke="#FFFFFF" strokeLinecap="round" pointerEvents="none">
            <path d={arc(cx, cy, r * 0.965, -158, -76)} strokeWidth={3.2 * u} opacity={0.8} />
            <path d={arc(cx, cy, r * 0.965, 2, 68)} strokeWidth={1.8 * u} opacity={0.7} />
          </g>
        ))}
        {result === "win" ? <Lamps box={box} goal={puzzle.fullAt} s={s} /> : null}
        {([0, 1] as const).map((i) => (
          <DiscPictures key={index + i} puzzle={puzzle} index={index + i} cx={centres[i][0]} cy={centres[i][1]} r={r} shared={shared} marks={marks[i]} kind={kind} uid={uid} onTap={onTap} win={result === "win" ? s : null} />
        ))}
        {result ? <Beams w={w} box={box} s={s} win={result === "win"} puzzle={puzzle} index={index} shared={shared} h={h} /> : null}
      </svg>
    </div>
  );
}

function arc(cx: number, cy: number, r: number, from: number, to: number): string {
  const at = (deg: number) => `${(cx + r * Math.cos((deg * Math.PI) / 180)).toFixed(1)} ${(cy + r * Math.sin((deg * Math.PI) / 180)).toFixed(1)}`;
  return `M${at(from)}A${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${at(to)}`;
}

/* -------------------------------------------------------------------------- */
/*  The finishes                                                               */
/* -------------------------------------------------------------------------- */

/** One lamp on each rim for every pair of the goal, lit clockwise from the top; the last pair completes both. */
function Lamps({ box, goal, s }: { box: GroundBox; goal: number; s: number }) {
  const { r, centres } = box;
  const u = r / 188;
  const up = step(s, 0, 0.3);
  const run = Math.max(0, Math.min(1, (s - 0.25) / 2.1)) * goal;
  return (
    <g opacity={up} pointerEvents="none" data-ground-lamps={goal}>
      {centres.flatMap(([cx, cy], d) =>
        Array.from({ length: goal }, (_, i) => {
          const a = ((i * 360) / goal - 90) * (Math.PI / 180);
          const on = Math.max(0, Math.min(1, run - i));
          const [x, y] = [cx + Math.cos(a) * r * 0.957, cy + Math.sin(a) * r * 0.957];
          return (
            <g key={`${d}-${i}`} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
              {on ? <circle r={15 * u} fill="url(#ground-lamp)" opacity={on} /> : null}
              <circle r={6.8 * u} fill="#0A0A12" />
              {on ? <circle r={5.7 * u} fill="#F8E18E" stroke="#6B5F2C" strokeWidth={1.8 * u} opacity={on} /> : null}
              {on ? <circle r={2.7 * u} fill="#FFFBE6" opacity={on} /> : null}
            </g>
          );
        }),
      )}
    </g>
  );
}

/** The two lamps' beams, from the table's top left corner and the right edge between the discs; on a loss, the dark, the pools of light and the ripples as well. */
function Beams({ w, h, box, s, win, puzzle, index, shared }: { w: number; h: number; box: GroundBox; s: number; win: boolean; puzzle: CommonGroundPuzzleData; index: number; shared: number }) {
  const { r, centres } = box;
  const at = centres.map(([cx, cy], i) => {
    const p = commonGroundLayout(puzzle, index + i).find((q) => q.s === shared);
    return p && !win ? ([cx + p.x * r, cy + p.y * r] as const) : ([cx, cy] as const);
  });
  const mid = (centres[0][1] + centres[1][1]) / 2;
  const from = [[0, 12], [w, mid + 12]] as const;
  const long = (i: number) => Math.max(r * 1.35, Math.hypot(at[i]![0] - from[i]![0], at[i]![1] - from[i]![1]) * 1.12);
  const up = win ? step(s, 0.2, 0.5) : step(s, 0.45, 0.6);
  const down = win ? step(s, 1.7, 0.8) : step(s, 1.7, 0.8);
  const strength = up * (1 - (win ? 0.45 : 0.52) * down);
  const cone = (i: 0 | 1) => {
    const [fx, fy] = from[i];
    const [tx, ty] = at[i]!;
    const [dx, dy] = [tx - fx, ty - fy];
    const d = Math.hypot(dx, dy) || 1;
    const wide = r * (win ? 0.5 : 0.53);
    const [nx, ny] = [(-dy / d) * wide, (dx / d) * wide];
    return `M${fx.toFixed(1)} ${fy.toFixed(1)}L${(tx + nx).toFixed(1)} ${(ty + ny).toFixed(1)}L${(tx - nx).toFixed(1)} ${(ty - ny).toFixed(1)}Z`;
  };
  const dark = win ? 0 : step(s, 0.05, 0.6);
  const settle = win ? 0 : step(s, 1.9, 1);
  const sweep = [0, 1, 2].map((i) => ({ out: step(s, 0.5 + i * 0.16, 0.9), i }));
  return (
    <g pointerEvents="none" data-ground-beams={win ? "win" : "loss"}>
      <defs>
        {at.map(([x, y], i) => (
          <radialGradient key={i} id={`ground-dark-${i}`} gradientUnits="userSpaceOnUse" cx={x} cy={y} r={r * (1.12 + 0.26 * settle)}>
            <stop offset="0" stopColor="#201A4A" stopOpacity="0" />
            <stop offset="0.3" stopColor="#201A4A" stopOpacity="0.03" />
            <stop offset="0.52" stopColor="#1F1946" stopOpacity="0.3" />
            <stop offset="0.76" stopColor="#1E1842" stopOpacity="0.62" />
            <stop offset="1" stopColor="#1C163C" stopOpacity="0.76" />
          </radialGradient>
        ))}
        {from.map(([x, y], i) => (
          <radialGradient key={i} id={`ground-beam-${i}`} gradientUnits="userSpaceOnUse" cx={x} cy={y} r={long(i)}>
            <stop offset="0" stopColor={win ? "#FFD9A0" : "#93DDF0"} stopOpacity={win ? 0.62 : 0.74} />
            <stop offset="0.55" stopColor={win ? "#FFE6BE" : "#8FD6EA"} stopOpacity={win ? 0.3 : 0.44} />
            <stop offset="1" stopColor={win ? "#FFF0D0" : "#A6E8F8"} stopOpacity="0.02" />
          </radialGradient>
        ))}
        {/* The table goes dark too, less so beside each pool of light. */}
        {at.map(([x, y], i) => (
          <radialGradient key={i} id={`ground-felt-${i}`} gradientUnits="userSpaceOnUse" cx={x} cy={y} r={r * 1.7}>
            <stop offset="0.3" stopColor="#190E33" stopOpacity="0.5" />
            <stop offset="0.62" stopColor="#170D33" stopOpacity="0.76" />
            <stop offset="1" stopColor="#130B33" stopOpacity="0.85" />
          </radialGradient>
        ))}
      </defs>
      {win ? centres.map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r={r * 0.34} fill="url(#ground-glow)" opacity={step(s, 0.1, 0.4) * (1 - step(s, 0.7, 0.5))} />) : null}
      {dark ? (
        <g opacity={dark}>
          {centres.map(([cx, cy], i) => (
            <path key={`felt-${i}`} fill={`url(#ground-felt-${i})`} fillRule="evenodd" d={`M0 ${i ? mid : 0}H${w}V${i ? h : mid}H0ZM${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`} />
          ))}
          {centres.map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r={r + 0.6} fill={`url(#ground-dark-${i})`} />
          ))}
        </g>
      ) : null}
      {strength ? (
        <g opacity={strength}>
          <path d={cone(0)} fill="url(#ground-beam-0)" />
          <path d={cone(1)} fill="url(#ground-beam-1)" />
        </g>
      ) : null}
      {!win
        ? at.map(([x, y], d) => (
            <g key={d} transform={`translate(${x} ${y})`} fill="none" stroke="#76DEF6" data-ripples="">
              {sweep.map(({ out, i }) => {
                const rx = r * (0.16 + (0.125 + 0.08 * (2 - i)) * out) * (1 - 0.25 * settle);
                return out ? <ellipse key={i} rx={rx} ry={rx * 0.77} strokeWidth={(2.6 - 0.6 * settle) * (r / 188)} opacity={out * (0.95 - 0.12 * settle)} /> : null;
              })}
            </g>
          ))
        : null}
    </g>
  );
}

/** Seconds into the finish, redrawn every frame while it moves. */
export function useGroundFinish(end: RoundEndMoment | null): number {
  const [, frame] = useState(0);
  useEffect(() => {
    if (!end) return;
    let raf = 0;
    const draw = () => {
      frame((n) => n + 1);
      raf = looksEndMoving(end, performance.now()) ? requestAnimationFrame(draw) : 0;
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [end]);
  return end ? looksEndSeconds(end, GROUND_FINISH_MS, performance.now()) : 0;
}

/** The lock's time left, between the discs: the code's own 0.8 s, in tenths, its ring running down. */
export function GroundLock({ left, of, box }: { left: number; of: number; box: GroundBox }) {
  const d = Math.max(40, Math.min(62, box.r * 0.42));
  const [x, y] = [box.centres[0][0], (box.centres[0][1] + box.centres[1][1]) / 2];
  const c = d / 2 - 1.8;
  const round = 2 * Math.PI * c;
  return (
    <b className="ground-lock" style={{ width: d, height: d, left: x - d / 2, top: y - d / 2 + 2, fontSize: d * 0.38 }} data-ground-lock="">
      <svg viewBox={`0 0 ${d} ${d}`} aria-hidden="true">
        <circle cx={d / 2} cy={d / 2} r={c} fill="none" stroke="#FF4A62" strokeWidth={4} strokeLinecap="round" strokeDasharray={`${(round * Math.max(0, Math.min(1, left / of))).toFixed(1)} ${round.toFixed(1)}`} transform={`rotate(-90 ${d / 2} ${d / 2})`} />
      </svg>
      <span>{(Math.max(1, Math.ceil(left / 100)) / 10).toFixed(1)}</span>
    </b>
  );
}
