/**
 * True Colours, the signed December 2026 look (docs/build-dec-2026): a walnut tray, the round's twenty marks, a stack of
 * gilt cards and the row of answer discs; the two finishes on the same tray; and the desk lamp that shows the score
 * through coloured glass. Everything is placed on the 390 x 792 picture and scaled to the space there is. Display only.
 */
import { memo, useEffect, useId, useState, type CSSProperties, type Ref } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { arenaFrame, cancelArenaFrame } from "@/lib/battery";
import { TC_CARDS, TC_OBJECTS, type TrueColoursItem } from "@/lib/duel/trueColours";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { roundEndProgress, type RoundEndMoment } from "@/lib/roundEnd/moment";

import { TC_GLOW, TC_WORD_INK, TcObject, TcPaints, TcPlaced, tcMiddle, tcPaint } from "./trueColoursObjects";
import { boxRows, type PartWords } from "./speedBoxParts";
import "@/polish-speed/truecolours-look.css";

const useSvgId = () => `tcl${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ramp = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const ease = (t: number) => t * t * (3 - 2 * t);
const out = (t: number) => 1 - (1 - t) ** 3;

/* ------------------------------------------------------------------ places */

/** The tray in a space of w x h: the picture is 390 x 792, stretched to a phone and kept to its shape on a wide screen. */
export function tcView(w: number, h: number) {
  // Fill the desktop column at its usual 554 × 760. Keep the signed clues'
  // aspect and size even when the tray can spread further sideways.
  const fw = Math.min(w, Math.max(h * 0.73, 430));
  const cardSx = Math.min(w, Math.max(h * 0.6, 430)) / 390;
  const sx = fw / 390;
  const sy = h / 792;
  const left = (w - fw) / 2;
  return { w, h, sx, sy, cardSx, s: Math.min(sx, sy), X: (x: number) => left + x * sx, Y: (y: number) => y * sy };
}
export type TcView = ReturnType<typeof tcView>;
export const TC_VIEW = tcView(390, 792);

const CARD = { x: 196, y: 339, w: 340, h: 542 };
const DISC_Y = 711;
/** The answer discs: five or six across, or seven smaller. */
export function tcDiscs(v: TcView, n: number): { r: number; at: [number, number][]; pitch: number } {
  const pitch = n <= 5 ? 74.4 : n === 6 ? 62 : 53.1;
  const r = Math.min((n <= 5 ? 35 : n === 6 ? 29.5 : 25) * v.sx, 42 * v.sy);
  return { r, pitch: pitch * v.sx, at: Array.from({ length: n }, (_, i) => [v.X(195 + (i - (n - 1) / 2) * pitch), v.Y(DISC_Y)]) };
}

/** Where a card's things sit on it (the picture's: a stagger from the top left to the bottom right). */
function places(items: readonly TrueColoursItem[]): { x: number; y: number; size: number; turn: number }[] {
  const TURN = [-10, 8, -6];
  if (items.length === 2) return [{ x: 156, y: 217, size: 225, turn: TURN[0]! }, { x: 236, y: 450, size: 218, turn: TURN[1]! }];
  const word = items.findIndex((it) => it.word);
  if (word < 0) return [{ x: 132, y: 170, size: 158, turn: -10 }, { x: 258, y: 334, size: 158, turn: 8 }, { x: 134, y: 505, size: 158, turn: -6 }];
  const rows = [[118, 268, 480], [208, 338, 466], [198, 410, 560]][word]!;
  let k = 0;
  return items.map((it, i) => (it.word ? { x: 195, y: rows[i]!, size: 0, turn: 0 } : { x: k === 0 ? 157 : 245, y: rows[i]!, size: 190, turn: TURN[k++]! }));
}

/* ------------------------------------------------------------------ pieces */

/** Fixed specks of dust on the tray (no rng at draw time). */
const DUST = Array.from({ length: 96 }, (_, i) => [(i * 97.3) % 372, (i * 211.7 + (i % 7) * 31) % 770, 0.42 + ((i * 13) % 7) / 16] as const);

function Defs({ id }: { id: string }) {
  return (
    <defs>
      <TcPaints id={id} />
      <radialGradient id={`${id}tray`} cx="0.5" cy="0.84" r="0.42">
        <stop offset="0" stopColor="#24132a" />
        <stop offset="1" stopColor="#120d1e" />
      </radialGradient>
      <linearGradient id={`${id}slate`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#4a465e" />
        <stop offset="0.2" stopColor="#383450" />
        <stop offset="0.48" stopColor="#241c3c" />
        <stop offset="1" stopColor="#110f25" />
      </linearGradient>
      <linearGradient id={`${id}pages`} x1="0" y1="0" x2="1" y2="0.62">
        <stop offset="0" stopColor="#fff7c2" />
        <stop offset="0.24" stopColor="#ffe79a" />
        <stop offset="0.38" stopColor="#a8662a" />
        <stop offset="0.46" stopColor="#7e4216" />
        <stop offset="0.58" stopColor="#92501c" />
        <stop offset="0.73" stopColor="#c8852e" />
        <stop offset="0.88" stopColor="#ffd163" />
        <stop offset="1" stopColor="#ffc957" />
      </linearGradient>
      <linearGradient id={`${id}lit`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffec9e" />
        <stop offset="0.5" stopColor="#ffc552" />
        <stop offset="1" stopColor="#ef9a2a" />
      </linearGradient>
      <linearGradient id={`${id}rim`} x1="0" y1="0" x2="1" y2="0.3">
        <stop offset="0" stopColor="#e0a146" />
        <stop offset="0.3" stopColor="#94541c" />
        <stop offset="0.75" stopColor="#d19a43" />
        <stop offset="1" stopColor="#efc268" />
      </linearGradient>
      <radialGradient id={`${id}spark`}>
        <stop offset="0" stopColor="#ffe7a0" stopOpacity="0.95" />
        <stop offset="0.3" stopColor="#ffc851" stopOpacity="0.6" />
        <stop offset="1" stopColor="#ffb52e" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${id}streak`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#fff" stopOpacity="0" />
        <stop offset="0.5" stopColor="#fff" stopOpacity="0.85" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
      {TC_GLOW.map((colour, i) => (
        <radialGradient key={i} id={`${id}g${i}`}>
          <stop offset="0" stopColor={colour} stopOpacity="0.68" />
          <stop offset="0.45" stopColor={colour} stopOpacity="0.3" />
          <stop offset="1" stopColor={colour} stopOpacity="0" />
        </radialGradient>
      ))}
      <radialGradient id={`${id}haze`} cx="0.5" cy="0.5" r="0.72">
        <stop offset="0" stopColor="#925f80" />
        <stop offset="0.5" stopColor="#76507a" />
        <stop offset="1" stopColor="#33264f" />
      </radialGradient>
      <radialGradient id={`${id}bloom`}>
        <stop offset="0" stopColor="#e8c4dc" stopOpacity="0.5" />
        <stop offset="0.5" stopColor="#b48cb4" stopOpacity="0.22" />
        <stop offset="1" stopColor="#8a6a9a" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}pool`}>
        <stop offset="0" stopColor="#6f8cc0" stopOpacity="0.5" />
        <stop offset="1" stopColor="#4a6296" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${id}cone`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffe6c8" stopOpacity="0.42" />
        <stop offset="1" stopColor="#ffe6c8" stopOpacity="0.2" />
      </linearGradient>
      <linearGradient id={`${id}beam`} x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor="#a5aac6" stopOpacity="0.7" />
        <stop offset="0.45" stopColor="#6f89c4" stopOpacity="0.4" />
        <stop offset="1" stopColor="#4f68a8" stopOpacity="0" />
      </linearGradient>
    </defs>
  );
}

const Tray = memo(function Tray({ id, v }: { id: string; v: TcView }) {
  return (
    <>
      <rect x={v.X(7)} y={v.Y(5.5)} width={376 * v.sx} height={779 * v.sy} rx={27 * v.s} fill={tcPaint(id, "tray")} stroke={tcPaint(id, "gold")} strokeWidth="2" />
      {DUST.map(([x, y, r], i) => (
        <ellipse key={i} cx={v.X(9 + x)} cy={v.Y(10 + y)} rx={r * 1.5} ry={r} fill="#8c86a6" opacity={0.16 + (i % 4) * 0.05} />
      ))}
    </>
  );
});

export type TcMark = "right" | "";
const markX = (i: number) => 18.3 + Math.floor(i / 5) * 92 + (i % 5) * 16;
/** The round's twenty cards, in fours of five: gold for each one found. `wave` is the finish's light along them. */
function Marks({ id, v, marks, misses, wave = null, held = 0 }: { id: string; v: TcView; marks: readonly TcMark[]; misses?: readonly boolean[] | undefined; wave?: number | null; held?: number }) {
  const [y, h, w] = [v.Y(20.3), 25.3 * v.sy, 13.3 * v.sx];
  const at = wave === null ? null : mix(-1.5, 21, wave);
  return (
    <g>
      {marks.map((m, i) => {
        const near = at === null || !m ? 0 : clamp(1 - Math.abs(i - at) / 2.2);
        const tall = h * (1 + 0.42 * ease(near));
        const x = v.X(markX(i));
        return (
          <g key={i}>
            {m && held > 0 ? <rect x={x - 3} y={y - 3} width={w + 6} height={h + 6} rx={7} fill="#ffc552" opacity={0.2 * held} /> : null}
            <rect x={x} y={y + h - tall} width={w} height={tall} rx={3.6 * v.s} fill={m ? tcPaint(id, "lit") : "#524152"} stroke={m ? "#ffe9a6" : "#756179"} strokeWidth="1" />
            {misses?.[i] ? <path d={`M${x + 3 * v.sx} ${v.Y(39)}l${7 * v.sx} ${-12 * v.sy}`} stroke="#ffe9a6" strokeWidth={2 * v.s} strokeLinecap="round" /> : null}
          </g>
        );
      })}
      {at !== null && at > -1 && at < 20.5 ? <Flare id={id} x={v.X(mix(markX(Math.floor(clamp(at, 0, 19))), markX(Math.min(19, Math.floor(clamp(at, 0, 19)) + 1)), clamp(at, 0, 19) % 1) + 6.6)} y={y + 2} r={32 * v.s} wide={58 * v.sx} /> : null}
      {held > 0 ? [4, 9, 14, 19].map((i) => (marks[i] ? <Flare key={i} id={id} x={v.X(markX(i) + 4)} y={y} r={13 * v.s} wide={15 * v.sx} o={held} /> : null)) : null}
    </g>
  );
}

function Flare({ id, x, y, r, wide, o = 1, light = "spark" }: { id: string; x: number; y: number; r: number; wide: number; o?: number; light?: "spark" | "bloom" }) {
  return (
    <g opacity={o}>
      <circle cx={x} cy={y} r={r} fill={tcPaint(id, light)} />
      <rect x={x - wide} y={y - 0.7} width={wide * 2} height="1.4" fill={tcPaint(id, "streak")} />
    </g>
  );
}

/** The gilt stack and its top card's face (or its back), drawn round the card's own middle in picture units. */
function Card({ id, items, back = false, line = null, contentX = 1 }: { id: string; contentX?: number; items: readonly TrueColoursItem[] | null; back?: boolean | undefined; line?: "right" | "wrong" | null | undefined }) {
  const [w, h] = [CARD.w, CARD.h];
  const at = items?.length && !back ? places(items) : [];
  return (
    <g>
      {[-3.3, -2.6, -2, -1.3, -0.7].map((a) => (
        <rect key={a} x={-w / 2} y={-h / 2} width={w} height={h} rx="25" transform={`rotate(${a})`} fill={tcPaint(id, "pages")} stroke="#8f6664" strokeOpacity="0.62" strokeWidth="1" />
      ))}
      <rect x={-w / 2 + 1.5} y={-h / 2 + 1.5} width={w - 3} height={h - 3} rx="24" fill={tcPaint(id, "slate")} stroke={tcPaint(id, "gold")} strokeWidth="3" />
      <rect x={-w / 2 + 11.5} y={-h / 2 + 11.5} width={w - 23} height={h - 24} rx="15" fill="none" stroke={line === "right" ? "#5ff0b9" : line === "wrong" ? "#ff5a6c" : "#a5895f"} strokeWidth={line ? 3 : 1.5} />
      {back ? (
        <g strokeLinejoin="round">
          <path d="M0 -86 62 0 0 86 -62 0Z" fill="none" stroke={tcPaint(id, "gold")} strokeWidth="4" />
          <path d="M0 -58 42 0 0 58 -42 0Z" fill="#2f2549" stroke={tcPaint(id, "gold")} strokeWidth="2.5" />
          {TC_GLOW.map((_, i) => {
            const a = (i / 7) * Math.PI * 2 - Math.PI / 2;
            return <circle key={i} cx={Math.cos(a) * 118} cy={Math.sin(a) * 158} r="11" fill={tcPaint(id, `c${i}`)} stroke="#e8a63e" strokeWidth="2" />;
          })}
        </g>
      ) : null}
      <g transform={`scale(${contentX} 1)`}>
        {at.map((p, i) => {
          const it = items![i]!;
          const [x, y] = [p.x - CARD.x, p.y - CARD.y];
          if (it.word) {
            const name = TC_OBJECTS[it.o]!.name;
            return (
              <text key={i} className="tcl-word" x={x} y={y + 13} fill={TC_WORD_INK[it.c]}>
                {name[0]!.toUpperCase() + name.slice(1)}
              </text>
            );
          }
          return <TcPlaced key={i} o={it.o} c={it.c} x={x} y={y} size={p.size} turn={p.turn + (it.flip ? 180 : 0)} id={id} />;
        })}
      </g>
    </g>
  );
}

export const tcBarWidth = (v: TcView, share: number) => Math.max(v.sy * 10, 338 * v.sx * clamp(share));

function Bar({ v, share, tone = "gold", barRef }: { v: TcView; share: number; tone?: "gold" | "mint"; barRef?: Ref<SVGRectElement> | undefined }) {
  const [x, y, w, h] = [v.X(26), v.Y(628), 338 * v.sx, 10 * v.sy];
  return (
    <>
      <rect x={x} y={y} width={w} height={h} rx={h / 2} fill="#423e50" />
      {share > 0 ? <rect ref={barRef} x={x} y={y} width={tcBarWidth(v, share)} height={h} rx={h / 2} fill={tone === "mint" ? "#64f0b6" : "#ffd04f"} /> : null}
    </>
  );
}

const Disc = memo(function Disc({ id, i, x, y, r, tone, dim }: { id: string; i: number; x: number; y: number; r: number; tone: "right" | "wrong" | null; dim: boolean }) {
  const k = (r / 35) * 0.625;
  const [mx, my] = i === 5 ? [55, 47] : i === 6 ? [50, 45] : [51, 48];
  return (
    <g data-tcl-disc={i}>
      <circle cx={x} cy={y + r * 0.13} r={r} fill={tcPaint(id, "rim")} />
      <circle cx={x} cy={y - r * 0.01} r={r - 0.8} fill={tcPaint(id, "face")} stroke={tcPaint(id, "gold")} strokeWidth={Math.max(1.2, r * 0.05)} />
      <g transform={`translate(${x} ${y - r * 0.06}) scale(${k * (i === 5 || i === 6 ? 0.93 : 1)}) translate(${-mx} ${-my})`} opacity={dim ? 0.45 : 1}>
        <TcObject o={i} c={i} id={id} />
      </g>
      {tone ? <circle className="tcl-tone" cx={x} cy={y} r={r + 1.5} fill="none" stroke={tone === "right" ? "#5ff0b9" : "#ff4d60"} strokeWidth="4" /> : null}
    </g>
  );
});

function Discs({ id, v, n, tones, dim }: { id: string; v: TcView; n: number; tones?: Readonly<Record<number, "right" | "wrong">>; dim?: boolean }) {
  const d = tcDiscs(v, n);
  return <>{d.at.map(([x, y], i) => <Disc key={i} id={id} i={i} x={x} y={y} r={d.r} tone={tones?.[i] ?? null} dim={Boolean(dim) && !tones?.[i]} />)}</>;
}

const onCard = (v: TcView, turn = 0, kx = 1, ky = kx) => `translate(${v.X(CARD.x)} ${v.Y(CARD.y)}) rotate(${turn}) scale(${v.sx * kx} ${v.sy * ky})`;
/** The card, stretched with the tray as the pictures are; in a space much squatter than a phone the things on it keep their shape. */
function CardAt({ id, v, items, back, line, turn = 0, kx = 1, ky = 1 }: { id: string; v: TcView; items: readonly TrueColoursItem[] | null; back?: boolean | undefined; line?: "right" | "wrong" | null | undefined; turn?: number; kx?: number; ky?: number }) {
  const squat = v.sy / v.cardSx;
  const at = items?.length && !back ? places(items) : [];
  if (squat > 0.78) return <g transform={onCard(v, turn, kx, ky)}><Card id={id} items={items} contentX={v.cardSx / v.sx} back={back} line={line} /></g>;
  const s = v.cardSx * Math.min(1, squat * 1.05);
  return (
    <>
      <g transform={onCard(v, turn, kx, ky)}><Card id={id} items={back ? null : []} back={back} line={line} /></g>
      <g transform={`translate(${v.X(CARD.x)} ${v.Y(CARD.y)}) rotate(${turn}) scale(${kx} ${ky})`}>
        {at.map((p, i) => {
          const it = items![i]!;
          const [x, y] = [(p.x - CARD.x) * v.sx, (p.y - CARD.y) * v.sy];
          if (!it.word) return <TcPlaced key={i} o={it.o} c={it.c} x={x} y={y} size={p.size * s} turn={p.turn + (it.flip ? 180 : 0)} id={id} />;
          const name = TC_OBJECTS[it.o]!.name;
          return (
            <text key={i} className="tcl-word" transform={`translate(${x} ${y + 11}) scale(${v.cardSx} ${s})`} fill={TC_WORD_INK[it.c]}>
              {name[0]!.toUpperCase() + name.slice(1)}
            </text>
          );
        })}
      </g>
    </>
  );
}

/* ------------------------------------------------------------------ the round */

export interface TcPlay {
  n: number;
  marks: readonly TcMark[];
  misses?: readonly boolean[];
  reason?: string | undefined;
  card: readonly TrueColoursItem[] | null;
  /** 0 the back, 1 the face. */
  face: number;
  bar: number;
  /** The card has just been answered: found, or lost with its answer shown. */
  line: "right" | "wrong" | null;
  tones: Readonly<Record<number, "right" | "wrong">>;
}

export function TcTable({ v, play, label, barRef }: { v: TcView; play: TcPlay; label: string; barRef?: Ref<SVGRectElement> }) {
  const id = useSvgId();
  const turn = Math.abs(Math.cos(Math.PI * clamp(play.face)));
  return (
    <svg className="tcl-art" width={v.w} height={v.h} viewBox={`0 0 ${v.w} ${v.h}`} role="img" aria-label={label}>
      <Defs id={id} />
      <Tray id={id} v={v} />
      {play.reason ? (
        <text x={v.X(195)} y={v.Y(41)} textAnchor="middle" fontSize={22 * v.s} fontWeight={850} fill="#ffe9a6">{play.reason}</text>
      ) : (
        <Marks id={id} v={v} marks={play.marks} misses={play.misses} />
      )}
      <CardAt id={id} v={v} items={play.card} back={play.face < 0.5 || !play.card} line={play.line} kx={Math.max(0.03, turn)} />
      <Bar v={v} barRef={barRef} share={play.bar} tone={play.line === "right" ? "mint" : "gold"} />
      <Discs id={id} v={v} n={play.n} tones={play.tones} dim={play.line !== null} />
    </svg>
  );
}

/* ------------------------------------------------------------------ the finish */

export interface TcEnd {
  win: boolean;
  misses?: readonly boolean[];
  n: number;
  marks: readonly TcMark[];
  /** Each card's answer, in the order they were played. */
  answers: readonly number[];
  card: readonly TrueColoursItem[];
  /** The answer the last card was waiting for (a loss lights it). */
  answer: number;
}

/** Where the twenty lock, clockwise from the top left. */
const LOCK: readonly [number, number, number][] = [
  [62.6, 117, 4], [128, 99, -4], [195, 93, -3], [263, 96, 2], [330, 118, 3], [336, 191, 4], [348, 263, -4], [348.4, 340, 3], [346, 414, 5], [337, 484, 3],
  [330.5, 561, -5], [264, 579, 6], [196, 583, 3], [127, 580, -3], [62, 560, 3], [53.7, 484, 5], [43.7, 414, -4], [41, 339, 4], [44, 265, -3], [52.6, 190, 5],
];

/** Half way through, the ten large ones fly round the card here: x, y and turn, each to the lock of twice its number. */
const PEAK: readonly [number, number, number][] = [
  [186, 118, 8], [296, 156, 27], [330, 264, 42], [326, 396, -20], [306, 514, 24], [202, 562, 24], [94, 532, -28], [64, 422, -10], [60, 296, -12], [79, 170, 22],
];

/** The faint rays behind the card while they fly (radians). */
const RAYS = [-0.32, 0.5, 1.35, 2.5, 3.3, 4.6];

/** One of the twenty at `p`: ten fly out large round the card, then draw in to their locks as the other ten follow. */
function flight(i: number, p: number) {
  const [lx, ly, lt] = LOCK[i]!;
  const late = i % 2 === 1;
  const from = late ? 0.51 + (i >> 1) * 0.008 : [0, 0.17, 0.01, 0.18, 0.02, 0.19, 0.03, 0.2, 0.04, 0.21][i >> 1]!;
  const fly = out(ramp(p, from, from + 0.2));
  const lock = ease(ramp(p, late ? 0.64 : 0.5, late ? 0.88 : 0.72));
  const [px, py, pt] = late ? [lx, ly, lt + 14] : PEAK[i >> 1]!;
  const [dx, dy] = [mix(px, lx, lock) - 195, mix(py, ly, lock) - 337];
  const swing = (1 - fly) * -1.3 + (late ? (1 - lock) * 0.06 : 0);
  // The ring is taller than wide: turn on a circle, then stretch it.
  const [cx, cy] = [dx / 150, dy / 235];
  const [c, s] = [Math.cos(swing), Math.sin(swing)];
  return {
    x: 195 + (cx * c - cy * s) * 150 * fly,
    y: 337 + (cx * s + cy * c) * 235 * fly,
    size: mix(late ? 50 : 90, 53.5, lock) * mix(0.55, 1, fly),
    turn: mix(pt, lt, lock) + (1 - fly) * -140,
    show: ramp(p, from, from + 0.03),
    trail: ease(ramp(fly, 0.35, 0.8)) * (1 - ease(ramp(p, late ? 0.8 : 0.72, late ? 0.95 : 0.86))),
  };
}

function Win({ id, v, end, p }: { id: string; v: TcView; end: TcEnd; p: number }) {
  const haze = ease(ramp(p, 0, 0.1));
  const spin = ramp(p, 0, 0.62);
  const settle = ease(ramp(p, 0.5, 0.72));
  const lift = 1 - (1 - ramp(p, 0, 0.38)) ** 2;
  const ky = mix(mix(1, 0.53, lift), 0.61, settle);
  const kx = mix(mix(1, 0.46, lift), 0.61, settle);
  const turn = 9 * Math.sin((spin * 1.55 - 0.02) * Math.PI * 2 * 0.72 + Math.PI) * (1 - settle);
  const flights = end.answers.map((_, i) => flight(i, p));
  const at = places(end.card);
  const last = at.filter((_, i) => !end.card[i]!.word).at(-1) ?? at[0]!;
  const spot = at.find((_, i) => !end.card[i]!.word) ?? at[0]!;
  const near = (x: number, y: number): [number, number] => [v.X(CARD.x + (x - CARD.x) * kx), v.Y(CARD.y + (y - CARD.y) * ky)];
  const [ax, ay] = near(last.x, last.y - 6);
  const foot = v.Y(CARD.y + (CARD.h / 2 - 12) * ky);
  const [bx, by] = near(spot.x - 30, spot.y - 66);
  const lens = ease(ramp(p, 0.5, 0.7));
  const discs = tcDiscs(v, end.n);
  const flash = ease(ramp(p, 0.72, 0.86));
  return (
    <>
      <clipPath id={`${id}in`}>
        <rect x={v.X(8)} y={v.Y(54)} width={374 * v.sx} height={571 * v.sy} />
      </clipPath>
      <g clipPath={tcPaint(id, "in")} opacity={haze}>
        <rect x={v.X(8)} y={v.Y(54)} width={374 * v.sx} height={571 * v.sy} fill={tcPaint(id, "haze")} />
        {RAYS.map((a, i) => (
          <path key={a} d={`M${v.X(195)} ${v.Y(337)}L${v.X(195 + 520 * Math.cos(a))} ${v.Y(337 + 520 * Math.sin(a))}L${v.X(195 + 520 * Math.cos(a + 0.4))} ${v.Y(337 + 520 * Math.sin(a + 0.4))}Z`} fill={TC_GLOW[i]} opacity={0.1 * (1 - settle)} />
        ))}
        {flights.map((f, i) => (end.marks[i] ? <circle key={i} cx={v.X(f.x)} cy={v.Y(f.y)} r={f.size * mix(1.5, 1.24, settle) * v.s} fill={tcPaint(id, `g${end.answers[i]}`)} opacity={f.show} /> : null))}
        {flights.map((f, i) => {
          if (f.trail <= 0.01 || !end.marks[i]) return null;
          const [x0, y0] = [195 + (f.x - 195) * 0.42, 337 + (f.y - 337) * 0.42];
          const [mx, my] = [(x0 + f.x) / 2 - (f.y - y0) * 0.4, (y0 + f.y) / 2 + (f.x - x0) * 0.4];
          const d = `M${v.X(x0)} ${v.Y(y0)}Q${v.X(mx)} ${v.Y(my)} ${v.X(f.x)} ${v.Y(f.y)}`;
          const colour = TC_GLOW[end.answers[i]!];
          return (
            <g key={i} fill="none" stroke={colour} opacity={f.trail}>
              <path d={d} strokeWidth={15 * v.s} strokeOpacity="0.5" />
              <path d={d} stroke="#fff" strokeWidth={9 * v.s} strokeOpacity="0.16" />
            </g>
          );
        })}
      </g>
      <CardAt id={id} v={v} items={end.card} turn={turn} kx={kx} ky={ky} />
      <circle cx={ax} cy={ay} r={92 * v.s} fill={tcPaint(id, "bloom")} opacity={0.55 * haze} />
      <path d={`M${ax - 4} ${ay}L${ax + 4} ${ay}L${ax + mix(16, 36, settle) * v.s} ${foot}L${ax - mix(54, 56, settle) * v.s} ${foot}Z`} fill={tcPaint(id, "cone")} opacity={haze} />
      <Flare id={id} x={ax} y={ay} r={24 * v.s} wide={26 * v.s} o={lens} light="bloom" />
      <Flare id={id} x={bx} y={by} r={20 * v.s} wide={24 * v.s} o={lens * 0.9} light="bloom" />
      <filter id={`${id}soft`} x="-5%" y="-5%" width="110%" height="110%">
        <feGaussianBlur stdDeviation={0.85 * v.s} />
      </filter>
      {/* The large ones are a touch soft while they fly. */}
      <g filter={p < 0.62 && !arcadeReducedEffects() ? tcPaint(id, "soft") : undefined}>
        {flights.map((f, i) => (
          <g key={i} opacity={f.show * (end.marks[i] ? 1 : 0.28)}>
            <TcPlaced o={end.answers[i]!} c={end.answers[i]!} x={v.X(f.x)} y={v.Y(f.y)} size={f.size * v.s} turn={f.turn} id={id} gilt />
          </g>
        ))}
      </g>
      <Marks id={id} v={v} marks={end.marks} misses={end.misses} wave={p < 0.88 ? ramp(p, 0.165, 0.88) : null} held={ease(ramp(p, 0.84, 0.95))} />
      <Bar v={v} share={1} tone="mint" />
      {discs.at.map(([x, y], i) => <circle key={i} cx={x} cy={y - discs.r * 1.1} r={discs.r * 1.35} fill={tcPaint(id, `g${i}`)} opacity={0.4 * haze} />)}
      <Discs id={id} v={v} n={end.n} />
      {flash > 0 ? discs.at.map(([x, y], i) => <Flare key={i} id={id} x={x} y={y - discs.r * 1.36} r={13 * v.s} wide={18 * v.sx} o={flash} />) : null}
    </>
  );
}

function Loss({ id, v, end, p }: { id: string; v: TcView; end: TcEnd; p: number }) {
  const dark = ease(ramp(p, 0, 0.3));
  const settle = ease(ramp(p, 0.55, 0.9));
  const discs = tcDiscs(v, end.n);
  const [x, y] = discs.at[end.answer] ?? discs.at[0]!;
  const top = v.Y(338);
  const [l, r] = [Math.max(v.X(20), x - 178 * v.sx), Math.min(v.X(372), x + 57 * v.sx)];
  const beam = dark * mix(1, 0.52, settle);
  return (
    <>
      <CardAt id={id} v={v} items={end.card} />
      <rect x={v.X(0) - v.w} y={v.Y(59)} width={v.w * 3} height={557 * v.sy} fill="#070914" opacity={dark * mix(0.52, 0.38, settle)} />
      <Marks id={id} v={v} marks={end.marks} misses={end.misses} held={0} />
      {end.marks.map((m, i) => (m ? <rect key={i} x={v.X(markX(i)) - 3} y={v.Y(20.3) - 3} width={13.3 * v.sx + 6} height={25.3 * v.sy + 6} rx="7" fill="#ffc552" opacity={0.24 * dark * (1 - settle)} /> : null))}
      <circle cx={(l + r) / 2} cy={v.Y(434)} r={122 * v.s} fill={tcPaint(id, "pool")} opacity={beam * 0.62} />
      <Bar v={v} share={0} />
      <circle cx={x} cy={y} r={80 * v.s} fill={tcPaint(id, "spark")} opacity={beam * 0.6} />
      <Discs id={id} v={v} n={end.n} />
      <path d={`M${x - 11 * v.s} ${y - discs.r * 0.9}L${l} ${top}H${r}L${x + 6 * v.s} ${y - discs.r * 0.9}Z`} fill={tcPaint(id, "beam")} opacity={beam} />
      <circle cx={x} cy={y} r={discs.r} fill="#ffe9b0" opacity={beam * 0.34} />
    </>
  );
}

/** The finish at a given moment of itself, 0 to 1. */
export function TcFinish({ v, end, p }: { v: TcView; end: TcEnd; p: number }) {
  const id = useSvgId();
  return (
    <svg className="tcl-art" width={v.w} height={v.h} viewBox={`0 0 ${v.w} ${v.h}`} role="img" aria-label={`${end.marks.filter(Boolean).length} of ${TC_CARDS} found`}>
      <Defs id={id} />
      <Tray id={id} v={v} />
      {end.win ? <Win id={id} v={v} end={end} p={p} /> : <Loss id={id} v={v} end={end} p={p} />}
    </svg>
  );
}

/** The finish as the round's own moment runs it (src/lib/roundEnd/moment.ts); its last picture stays behind the box. */
export function TcRoundEnd({ moment, v, end }: { moment: RoundEndMoment; v: TcView; end: TcEnd }) {
  const at = () => (moment.phase !== "finish" || moment.still ? 1 : roundEndProgress(moment, performance.now()));
  const [p, setP] = useState(at);
  useEffect(() => {
    let frame = 0;
    const loop = () => {
      const now = at();
      setP(now);
      if (now < 1) frame = arenaFrame(loop, moment.ms);
    };
    loop();
    return () => cancelArenaFrame(loop, frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moment]);
  return <TcFinish v={v} end={end} p={p} />;
}

/* ------------------------------------------------------------------ the performance box */

/** The picture's names for the stored parts: a finish's three, or the credit for the cards right. */
const TC_PARTS: PartWords = [["Finish", "Finish"], ["Speed", "Speed"], ["Clean", "Accuracy"], ["Progress", "Progress"]];

/** The desk lamp: it tips forward, and the round's parts come through its bands of coloured glass. */
export function TcBox() {
  const id = useSvgId();
  const box = usePerformanceBox();
  const rows = boxRows(box, TC_PARTS, ["wrong", "Wrong taps"]);
  const n = Math.max(1, rows.length);
  const tall = (112.5 - 3 * (n - 1)) / n;
  // The glass's left edge at a height, in the box's own pixels; the right one mirrors it.
  const edge = (y: number) => 75.5 - (y - 90.5) * 0.401;
  return (
    <section className="tcl-box" data-still={box.still || undefined} data-ready={box.stage === "ready" || undefined} data-result={box.outcome.result} aria-label="Your round">
      <svg className="tcl-lamp" viewBox="0 0 342 308" aria-hidden="true">
        <defs>
          <linearGradient id={`${id}shade`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff277" />
            <stop offset="0.55" stopColor="#ffc40a" />
            <stop offset="1" stopColor="#ea9106" />
          </linearGradient>
          {[["#8d0c33", "#e9174b"], ["#142c86", "#275cec"], ["#003f3c", "#028763"], ["#5b2486", "#a243d8"]].map(([a, b], i) => (
            <linearGradient key={i} id={`${id}b${i}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor={a} />
              <stop offset="0.5" stopColor={b} />
              <stop offset="1" stopColor={a} />
            </linearGradient>
          ))}
          <radialGradient id={`${id}bulb`}>
            <stop offset="0" stopColor="#ffdd98" stopOpacity="0.66" />
            <stop offset="0.4" stopColor="#ffbe57" stopOpacity="0.5" />
            <stop offset="1" stopColor="#ffae3a" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g className="tcl-arm" fill="none" strokeLinejoin="miter">
          <path d="M178 162 213 343 116 355M116 361H222" stroke="#10143a" strokeWidth="19" strokeLinecap="round" transform="translate(0 -73)" />
          <path d="M178 162 213 343 116 355M116 361H222" stroke="#ffcd62" strokeWidth="10.5" strokeLinecap="round" transform="translate(0 -73)" />
        </g>
        <g className="tcl-glass">
          <path d={`M75.5 88H266.5L341 278H1Z`} fill="#181d50" stroke="#ffd873" strokeWidth="2.4" />
          {rows.map((row, i) => {
            const y = 98 + i * (tall + 3);
            return <path key={row.key} d={`M${edge(y) + 1.5} ${y}H${342 - edge(y) - 1.5}L${342 - edge(y + tall) - 1.5} ${y + tall}H${edge(y + tall) + 1.5}Z`} fill={tcPaint(id, `b${i % 4}`)} />;
          })}
          <path d="M84 92H124L83 270H17Z" fill="#fff" fillOpacity="0.12" />
          <circle cx="150" cy="94" r="42" fill={tcPaint(id, "bulb")} />
        </g>
        <g className="tcl-shade">
          <path d="M106 0H235.5L273 85H68.5Z" fill="#ffdc82" />
          <path d="M107.5 2H234L271 85H70.5Z" fill="#171a38" />
          <path d="M108.5 4H233L268 85H73.5Z" fill={tcPaint(id, "shade")} />
          <ellipse cx="150" cy="82" rx="42" ry="28" fill={tcPaint(id, "bulb")} opacity="0.55" />
          <path d="M111 12 85.5 75" stroke="#fff89a" strokeWidth="4.2" strokeLinecap="round" />
          <rect x="67" y="82" width="207" height="10" rx="5" fill="#ffeda0" />
          <rect x="115" y="87.5" width="64" height="3" rx="1.5" fill="#fff" opacity="0.5" />
        </g>
      </svg>
      <strong data-words={/^\d*$/.test(box.score.text) ? undefined : ""}>{box.score.text}</strong>
      <ul data-count={n}>
        {rows.map((row, i) => {
          const y = 98 + i * (tall + 3);
          const mid = y + tall / 2;
          const pad = edge(mid) + 19 + (mid - 116) * 0.1 + (n === 2 ? 4 + 5 * i : 0);
          return (
            <li key={row.key} style={{ top: y, height: tall, paddingInline: pad, "--i": i } as CSSProperties}>
              <small>{row.name}</small>
              <b>{row.text}</b>
            </li>
          );
        })}
      </ul>
      <p>{box.line}</p>
      <button type="button" onClick={box.button.onPress}>{box.button.label}</button>
    </section>
  );
}

/** A card up and its disc lit, for the intro still. */
export function TcStill({ items, n, answer, label = "Match both shape and colour" }: { items: readonly TrueColoursItem[]; n: number; answer: number; label?: string }) {
  return (
    <span className="tcl-still" data-true-colours-intro="">
      <TcTable v={TC_VIEW} play={{ n, marks: Array.from({ length: TC_CARDS }, (_, i) => (i < 4 ? "right" : "")), card: items, face: 1, bar: 0.7, line: "right", tones: { [answer]: "right" } }} label={label} />
    </span>
  );
}
