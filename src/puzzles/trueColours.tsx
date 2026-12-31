/**
 * True Colours (Speed, new, 18 Dec 2026): the stage, reveal and intro, drawn to the signed round-3 mockup in #752
 * (docs/mockups/new-games-dec-2026/games/truecolours.md, src/pages/truecolours.js). A walnut-and-felt table: the card up
 * top, the objects in two rows in the thumb's reach, each on a gold-rimmed lacquer token; the streak meter above the
 * card; the round's twenty cards as pips in the dock with the three wrong-grab marks.
 *
 * Rules, deal, log and score are shared (src/lib/duel/trueColours.ts); the stage replays its own taps on the round's
 * clock to show the card that is up, exactly as the server will replay them. It never scores: the stored score is the
 * server's.
 */
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { lightBoardFinish } from "@/components/puzzles/attention/attentionFx";
import { NoInstructions } from "@/components/frame/Placement";
import { useBoardFinish, useFrameFigure } from "@/components/frame/PuzzleFrame";
import { useInFrame } from "@/components/puzzles/batchP/LiveSummary";
import { serverNow } from "@/lib/duel/clock";
import { gameDisplayName } from "@/lib/duel/gameNames";
import {
  TC_AGREED_GOAL,
  TC_AGREED_MISS_COST,
  TC_CARDS,
  TC_FIRST_MS,
  TC_FLIP_MS,
  TC_INTRO_SEED,
  TC_LOCK_MS,
  TC_LOG_PREFIX,
  TC_MIN_REACTION_MS,
  TC_OBJECTS,
  TC_OBJECTS_FIRST,
  TC_STRIKES,
  TC_TIME_MS,
  TC_WRONG_COST,
  TRUE_COLOURS_LEVEL_RULES,
  TRUE_COLOURS_REV_MIX,
  tcFirstFace,
  dealTrueColours,
  decodeTrueColours,
  encodeTrueColours,
  replayTrueColours,
  tcAgreed,
  tcAnswers,
  tcMultiplier,
  trueColoursLevelOf,
  trueColoursRule,
  type TrueColoursItem,
  type TrueColoursPuzzleData,
  type TrueColoursReplay,
  type TrueColoursTap,
} from "@/lib/duel/trueColours";
import { useStageState } from "@/lib/duel/stageState";
import { useGameKeys } from "@/lib/desktop";
import { soundCue } from "@/lib/fx/soundCues";
import { BOARD_FINISH_REDUCED_MS, BOARD_TRAY_PAD, FIGURE_GAP, FIGURE_SLOT_H } from "@/lib/frame/puzzleFrame";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";
import { useRoundEnd } from "@/lib/roundEnd/moment";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { TcPaints, TcPlaced } from "./trueColoursObjects";
import { TcBox, TcRoundEnd, TcStill, TcTable, tcBarWidth, tcDiscs, tcView, type TcEnd, type TcMark, type TcPlay } from "./trueColoursLook";
import "./trueColours.css";

/* -------------------------------------------------------------------------- */
/*  Colours and the objects' art (the gallery's own, round 3)                  */
/* -------------------------------------------------------------------------- */

const INK = "#1a0f1c";
/** Each object's true colour, by index (the gallery's paint): red kite, blue boot, green key, yellow lamp, white shell,
 *  purple umbrella, pink fish. */
const COL = ["#ec4351", "#3f7ff2", "#2fc36c", "#f6cf38", "#f3efe6", "#a066ee", "#ff74b8"] as const;
const OK = "#3ddc84";
const BAD = "#ff5a6e";
const GOLD_TEXT = "#ffd166";
const AMBER = "#ffb36b";
const WIN_SECONDS = 1.4;
const LOSS_SECONDS = 0.8;
/** How long a grab's float stays up, and the "streak lost" mark after a slip. */
const FLOAT_MS = 1000;
const BROKE_MS = 900;

function mix(a: string, b: string, f: number): string {
  const p = (x: string) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16));
  const A = p(a);
  const B = p(b);
  return "#" + A.map((v, i) => Math.round(v + (B[i]! - v) * f).toString(16).padStart(2, "0")).join("");
}
const tone = (c: string) => ({ lt: mix(c, "#ffffff", 0.5), md: c, dk: mix(c, "#120818", 0.42), dd: mix(c, "#120818", 0.62) });
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const secs = (ms: number) => `${(ms / 1000).toFixed(2)} s`;

/** The shared gradients and filters, once per drawing (ids prefixed by the drawing's uid). */
function Defs({ uid }: { uid: string }) {
  return (
    <defs>
      {TC_OBJECTS_FIRST.map((o, ci) => {
        const T = tone(COL[ci]!);
        return (
          <g key={o.id}>
            <linearGradient id={`${uid}d${ci}`} x1={0.1} y1={0} x2={0.9} y2={1}>
              <stop offset={0} stopColor={T.lt} />
              <stop offset={0.45} stopColor={T.md} />
              <stop offset={1} stopColor={T.dk} />
            </linearGradient>
            <linearGradient id={`${uid}v${ci}`} x1={0} y1={0} x2={0} y2={1}>
              <stop offset={0} stopColor={T.lt} />
              <stop offset={0.5} stopColor={T.md} />
              <stop offset={1} stopColor={T.dk} />
            </linearGradient>
            <linearGradient id={`${uid}h${ci}`} x1={0} y1={0} x2={1} y2={0}>
              <stop offset={0} stopColor={T.lt} />
              <stop offset={0.4} stopColor={T.md} />
              <stop offset={1} stopColor={T.dk} />
            </linearGradient>
            <radialGradient id={`${uid}g${ci}`}>
              <stop offset={0} stopColor={COL[ci]} stopOpacity={0.7} />
              <stop offset={1} stopColor={COL[ci]} stopOpacity={0} />
            </radialGradient>
          </g>
        );
      })}
      <radialGradient id={`${uid}Felt`} cx="50%" cy="30%" r="80%">
        <stop offset={0} stopColor="#5a2418" />
        <stop offset={0.45} stopColor="#3a140e" />
        <stop offset={1} stopColor="#170706" />
      </radialGradient>
      <linearGradient id={`${uid}Wood`} x1={0} y1={0} x2={0} y2={1}>
        <stop offset={0} stopColor="#6b4126" />
        <stop offset={0.5} stopColor="#3d2112" />
        <stop offset={1} stopColor="#24120a" />
      </linearGradient>
      <linearGradient id={`${uid}Gold`} x1={0} y1={0} x2={1} y2={1}>
        <stop offset={0} stopColor="#fff0c2" />
        <stop offset={0.35} stopColor="#e2c07a" />
        <stop offset={0.7} stopColor="#a8843e" />
        <stop offset={1} stopColor="#f3dc9c" />
      </linearGradient>
      <linearGradient id={`${uid}Face`} x1={0} y1={0} x2={0} y2={1}>
        <stop offset={0} stopColor="#22193a" />
        <stop offset={1} stopColor="#110c1f" />
      </linearGradient>
      <linearGradient id={`${uid}Back`} x1={0} y1={0} x2={1} y2={1}>
        <stop offset={0} stopColor="#ff9a52" />
        <stop offset={0.5} stopColor="#e8682a" />
        <stop offset={1} stopColor="#a83a12" />
      </linearGradient>
      <linearGradient id={`${uid}Sheen`} x1={0} y1={0} x2={1} y2={1}>
        <stop offset={0.25} stopColor="#fff" stopOpacity={0} />
        <stop offset={0.42} stopColor="#fff" stopOpacity={0.14} />
        <stop offset={0.55} stopColor="#fff" stopOpacity={0} />
      </linearGradient>
      <radialGradient id={`${uid}Token`} cx="40%" cy="32%" r="70%">
        <stop offset={0} stopColor="#3a2c44" />
        <stop offset={0.7} stopColor="#1d1424" />
        <stop offset={1} stopColor="#120b17" />
      </radialGradient>
      <radialGradient id={`${uid}Spot`} cx="50%" cy="0%" r="90%">
        <stop offset={0} stopColor="#ffd9a8" stopOpacity={0.22} />
        <stop offset={1} stopColor="#ffd9a8" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${uid}Vig`} cx="50%" cy="50%" r="72%">
        <stop offset={0.6} stopColor="#000" stopOpacity={0} />
        <stop offset={1} stopColor="#000" stopOpacity={0.55} />
      </radialGradient>
      <filter id={`${uid}Noise`} x={0} y={0} width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency={0.9} numOctaves={2} seed={3} />
        <feColorMatrix values="0 0 0 0 1  0 0 0 0 0.85  0 0 0 0 0.7  0 0 0 0.5 0" />
      </filter>
      <filter id={`${uid}Blur`} x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation={4} />
      </filter>
      <filter id={`${uid}Soft`} x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation={1.6} />
      </filter>
    </defs>
  );
}

function Hatch({ n, x0, y0, dx, dy, len, col }: { n: number; x0: number; y0: number; dx: number; dy: number; len: number; col: string }) {
  let d = "";
  for (let i = 0; i < n; i++) d += `M${x0 + i * dx} ${y0 + i * dy}l${len} ${-len}`;
  return <path d={d} stroke={col} strokeWidth={1.6} strokeLinecap="round" fill="none" opacity={0.55} />;
}

const LINE = { stroke: INK, strokeWidth: 3.6, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
function Hi({ d, w = 4 }: { d: string; w?: number }) {
  return <path d={d} stroke="#fff" strokeWidth={w} strokeLinecap="round" fill="none" opacity={0.7} />;
}

/** One object (0 kite … 6 fish) in colour `ci`, in a 100 × 100 box: ink outline, lit body, hatched shade, highlight. */
function ObjArt({ i, ci, uid }: { i: number; ci: number; uid: string }) {
  const T = tone(COL[ci]!);
  const D = `url(#${uid}d${ci})`;
  const V = `url(#${uid}v${ci})`;
  const H = `url(#${uid}h${ci})`;
  const soft = `url(#${uid}Soft)`;
  switch (i) {
    case 0:
      return (
        <g>
          <path d="M50 4 16 38 50 38Z" fill={T.lt} />
          <path d="M50 4 84 38 50 38Z" fill={T.md} />
          <path d="M16 38 50 76 50 38Z" fill={T.md} />
          <path d="M84 38 50 76 50 38Z" fill={T.dk} />
          <Hatch n={4} x0={58} y0={62} dx={6} dy={-5} len={7} col={T.dd} />
          <path d="M50 4 84 38 50 76 16 38Z" fill="none" {...LINE} />
          <path d="M50 6V74M18 38H82" stroke="#f0d7a6" strokeWidth={2.6} fill="none" />
          <path d="M50 6V74M18 38H82" stroke={INK} strokeWidth={0.9} fill="none" opacity={0.6} />
          <Hi d="M44 14 28 31" />
          <path d="M50 76C56 82 48 88 58 90S68 96 78 95" fill="none" stroke={INK} strokeWidth={2.2} />
          <path d="M54 84l7-4 0 8Z M54 84l-7-4 0 8Z" fill={T.lt} stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
          <path d="M70 94l6-5 1 8Z M70 94l-6-4 1 7Z" fill={T.lt} stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
        </g>
      );
    case 1:
      return (
        <g>
          <path d="M30 9H62Q65 9 65 13V53Q65 58 70 59L84 63Q95 66 95 78V85H23Q21 60 26 14Q27 9 30 9Z" fill={H} {...LINE} />
          <ellipse cx={47} cy={11.5} rx={15} ry={3.6} fill={T.dd} stroke={INK} strokeWidth={2} />
          <path d="M58 16V54Q58 62 66 64L82 69Q90 72 91 80H70Z" fill={T.dk} opacity={0.55} />
          <Hatch n={4} x0={72} y0={82} dx={5} dy={0} len={6} col={T.dd} />
          <path d="M21 85H96V91Q96 95 92 95H25Q21 95 21 91Z" fill="#2a2030" {...LINE} strokeWidth={3} />
          <path d="M30 90h6M42 90h6M54 90h6M66 90h6M78 90h6" stroke="#4a3d55" strokeWidth={2} />
          <rect x={33} y={22} width={8} height={5} rx={2} fill={T.dd} stroke={INK} strokeWidth={1.5} />
          <Hi d="M33 32Q31 52 33 74" w={4.5} />
          <ellipse cx={84} cy={70} rx={5} ry={2.4} fill="#fff" opacity={0.55} transform="rotate(-15 84 70)" />
        </g>
      );
    case 2:
      return (
        <g>
          <path d="M44 44H92V56H90V72H80V64H74V72H66V56H44Z" fill={V} {...LINE} />
          <rect x={41} y={40} width={8} height={20} rx={3} fill={T.md} {...LINE} strokeWidth={3} />
          <path d="M50 47.5H88" stroke="#fff" strokeWidth={2.4} opacity={0.6} strokeLinecap="round" />
          <circle cx={25} cy={50} r={20} fill={D} {...LINE} />
          <path
            d="M25 42a4 4 0 0 1 4 4 4 4 0 0 1 4 4 4 4 0 0 1-4 4 4 4 0 0 1-4 4 4 4 0 0 1-4-4 4 4 0 0 1-4-4 4 4 0 0 1 4-4 4 4 0 0 1 4-4Z"
            fill="#120a18"
            stroke={INK}
            strokeWidth={1.5}
          />
          <circle cx={25} cy={50} r={14.5} fill="none" stroke={T.dk} strokeWidth={1.6} opacity={0.8} />
          <Hi d="M12 42a15 15 0 0 1 12-9" />
          <circle cx={37} cy={60} r={2} fill="#fff" opacity={0.5} />
        </g>
      );
    case 3:
      return (
        <g>
          <ellipse cx={50} cy={60} rx={30} ry={9} fill="#fff2c4" opacity={0.55} filter={soft} />
          <path d="M46 52H54V80H46Z" fill={H} {...LINE} strokeWidth={3} />
          <circle cx={50} cy={66} r={5} fill={T.md} {...LINE} strokeWidth={2.6} />
          <path d="M24 81H76Q80 81 80 86V91H20V86Q20 81 24 81Z" fill={V} {...LINE} />
          <path d="M32 9H68L85 52H15Z" fill={H} {...LINE} />
          <path d="M40 10 34 51M50 10V51M60 10 66 51" stroke={T.dk} strokeWidth={1.6} opacity={0.7} />
          <path d="M68 10 85 52H72L62 10Z" fill={T.dd} opacity={0.45} />
          <path d="M17 50H83" stroke="#fff3c8" strokeWidth={2.5} opacity={0.8} />
          <Hi d="M33 17 24 43" w={4.5} />
        </g>
      );
    case 4: {
      const ribs: [number, number, number, number][] = [
        [12, 44, 22, 22],
        [22, 22, 36, 12],
        [36, 12, 50, 9],
        [50, 9, 64, 12],
        [64, 12, 78, 22],
        [78, 22, 88, 44],
      ];
      return (
        <g>
          {ribs.map(([x1, y1, x2, y2], j) => (
            <path key={j} d={`M50 88L${x1} ${y1}Q${(x1 + x2) / 2} ${Math.min(y1, y2) - 6} ${x2} ${y2}Z`} fill={j % 2 ? T.dk : j < 3 ? T.lt : T.md} />
          ))}
          <path d="M50 88 12 44Q14 35 22 22Q28 14 36 12Q43 7 50 9Q57 7 64 12Q72 14 78 22Q86 35 88 44Z" fill="none" {...LINE} />
          <path d="M50 88 22 22M50 88 36 12M50 88V9M50 88 64 12M50 88 78 22" stroke={INK} strokeWidth={1.8} fill="none" opacity={0.75} />
          <path d="M36 82H64L60 94H40Z" fill={T.md} {...LINE} strokeWidth={3} />
          <Hi d="M24 34Q30 22 40 17" />
        </g>
      );
    }
    case 5:
      return (
        <g>
          <path d="M50 50V82Q50 93 40 93Q32 93 31 85" fill="none" stroke={INK} strokeWidth={8} strokeLinecap="round" />
          <path d="M50 50V82Q50 93 40 93Q32 93 31 85" fill="none" stroke="#6b4a34" strokeWidth={4.2} strokeLinecap="round" />
          <path d="M6 52Q8 14 50 10Q28 28 28 52Q17 44 6 52Z" fill={T.lt} />
          <path d="M28 52Q28 28 50 10Q50 30 50 52Q39 44 28 52Z" fill={T.md} />
          <path d="M50 52Q50 30 50 10Q72 28 72 52Q61 44 50 52Z" fill={T.dk} />
          <path d="M72 52Q72 28 50 10Q92 14 94 52Q83 44 72 52Z" fill={T.md} />
          <path d="M6 52Q10 12 50 10Q90 12 94 52Q83 44 72 52Q61 44 50 52Q39 44 28 52Q17 44 6 52Z" fill="none" {...LINE} />
          <path d="M50 10Q28 28 28 52M50 10V52M50 10Q72 28 72 52" fill="none" stroke={INK} strokeWidth={1.8} opacity={0.8} />
          <path d="M50 3V10" stroke={INK} strokeWidth={4.5} strokeLinecap="round" />
          <Hi d="M14 40Q18 24 32 17" />
        </g>
      );
    default:
      return (
        <g>
          <path d="M70 50 94 27Q98 50 94 73Z" fill={T.md} {...LINE} />
          <path d="M80 40 92 32M80 60 92 68M82 50H95" stroke={T.dk} strokeWidth={2} opacity={0.8} />
          <path d="M36 28Q46 12 60 24Z" fill={T.dk} {...LINE} strokeWidth={3} />
          <path d="M8 50C20 23 56 21 74 50C56 79 20 77 8 50Z" fill={V} {...LINE} />
          <path d="M14 56C30 70 54 70 68 56C54 74 22 74 14 56Z" fill={T.lt} opacity={0.75} />
          <path d="M46 36a5 5 0 0 1 0 9M54 36a5 5 0 0 1 0 9M50 45a5 5 0 0 1 0 9M58 45a5 5 0 0 1 0 9M62 37a5 5 0 0 1 0 9" stroke={T.dk} strokeWidth={1.8} fill="none" />
          <path d="M36 32Q44 50 36 68" fill="none" stroke={INK} strokeWidth={2.4} />
          <circle cx={23} cy={46} r={6} fill="#fff" stroke={INK} strokeWidth={2} />
          <circle cx={24} cy={46} r={3.2} fill="#0b0710" />
          <circle cx={22.5} cy={44.5} r={1.2} fill="#fff" />
          <path d="M10 52q4 2 8 0" stroke={INK} strokeWidth={1.8} fill="none" />
          <Hi d="M20 34Q34 26 50 28" />
        </g>
      );
  }
}

/** The paint id of the signed set (trueColoursObjects.tsx) where a picture is drawn with it: the reveal of a trueColoursRev 2 round. */
const SignedSet = createContext<string | null>(null);

/** An object centred at (cx, cy), `sz` across, turned `rot` degrees. */
function Obj({ i, ci, cx, cy, sz, rot = 0, op = 1, uid }: { i: number; ci: number; cx: number; cy: number; sz: number; rot?: number; op?: number; uid: string }) {
  const signed = useContext(SignedSet);
  if (signed)
    return (
      <g opacity={op}>
        <TcPlaced o={i} c={ci} x={cx} y={cy} size={sz} turn={rot} id={signed} flat />
      </g>
    );
  return (
    <g transform={`translate(${cx - sz / 2} ${cy - sz / 2}) scale(${sz / 100})${rot ? ` rotate(${rot} 50 50)` : ""}`} opacity={op}>
      <ObjArt i={i} ci={ci} uid={uid} />
    </g>
  );
}

/** A card item: the object in its ink colour, upside down, or written as its name. */
function CardItem({ it, cx, cy, sz, slot, uid, narrow }: { it: TrueColoursItem; cx: number; cy: number; sz: number; slot: number; uid: string; narrow?: boolean }) {
  const names = useContext(SignedSet) ? TC_OBJECTS : TC_OBJECTS_FIRST;
  if (it.word) {
    const t = names[it.o]!.name.toUpperCase();
    return (
      <text x={cx} y={cy + 7} textAnchor="middle" fontSize={Math.min(20, slot / (t.length * 0.74))} fontWeight={900} fill={COL[it.c]} letterSpacing={narrow ? 0 : 0.5} {...(narrow ? { textLength: slot - 3, lengthAdjust: "spacingAndGlyphs" as const } : {})} stroke={INK} strokeWidth={0.6}>
        {t}
      </text>
    );
  }
  return <Obj i={it.o} ci={it.c} cx={cx} cy={cy} sz={sz} rot={it.flip ? 180 : 0} uid={uid} />;
}

/**
 * Each colour's own pattern (trueColoursRev 2): the same small badge on the object in its true colour and on anything
 * painted that colour, so a match never rests on colour alone. By colour index: bars across, bars down, dots, a cross, a
 * ring, slants, a zigzag.
 */
const CUES = ["M-4 -3H4M-4 0H4M-4 3H4", "M-3 -4V4M0 -4V4M3 -4V4", "M-3 -3h.01M3 -3h.01M-3 3h.01M3 3h.01M0 0h.01", "M-4 0H4M0 -4V4", "M0 -3.6A3.6 3.6 0 1 1 -.01 -3.6Z", "M-4 1 1 -4M-3 4 4 -3", "M-4.5 2 -1.5 -2.5 1.5 2.5 4.5 -2"] as const;
function ColourCue({ c, x, y, k = 1 }: { c: number; x: number; y: number; k?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`} pointerEvents="none" data-tc-cue={c}>
      <circle r={8} fill={INK} stroke={COL[c]} strokeWidth={1.4} />
      <path d={CUES[c]} fill="none" stroke="#fff" strokeWidth={c === 2 ? 2.4 : 1.5} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

/** The game's motif on the card back (the gallery's: a card and a diamond). */
function Motif({ x, y, colour }: { x: number; y: number; colour: string }) {
  return (
    <g transform={`translate(${x} ${y})`} color={colour}>
      <rect x={4} y={7} width={20} height={14} rx={3} fill="none" stroke="currentColor" strokeWidth={2} />
      <path d="M10.5 9.5 14 14l-3.5 4.5L7 14Z" fill="currentColor" />
      <circle cx={19} cy={14} r={2.6} fill="currentColor" />
    </g>
  );
}

/* -------------------------------------------------------------------------- */
/*  The table                                                                  */
/* -------------------------------------------------------------------------- */

/** The gallery's layout: two rows of tokens at the bottom (2 over 3, 3 over 3, 3 over 4), the card in the band above. */
export function tcLayout(n: number, w: number, h: number) {
  const rows = n === 5 ? [2, 3] : n === 6 ? [3, 3] : [3, 4];
  const tag = 20;
  const gap = 8;
  const maxRow = Math.max(...rows);
  const S = Math.min(112, (w - 20) / maxRow - 10, (h * 0.56 - 2 * tag - gap) / 2);
  const yB = h - 8 - tag - S / 2;
  const yT = yB - S - tag - gap;
  const pos: [number, number][] = [];
  rows.forEach((cnt, r) => {
    const y = r === 0 ? yT : yB;
    const span = Math.min(w - 20 - S, (S + 14) * (cnt - 1));
    for (let j = 0; j < cnt; j++) pos.push([w / 2 + (cnt === 1 ? 0 : (j / (cnt - 1) - 0.5) * span), y]);
  });
  return { S, pos, yT };
}

export interface TableView {
  n: number;
  k: number;
  /** The card's items (face), or null for the back. */
  card: readonly TrueColoursItem[] | null;
  /** 0 the back, 1 the face (the flip's squash between). */
  face: number;
  /** Share of the card's window left, or null for no bar. */
  bar: number | null;
  cardOk?: boolean;
  lock?: boolean;
  lockDim?: boolean;
  grab?: { i: number; ok: boolean; k: number } | null;
  /** The lost card's right object, marked until the next card (trueColoursRev 2). */
  answer?: number | null;
  /** Draw each colour's pattern badge (trueColoursRev 2). */
  cues?: boolean;
  /** Cards grabbed right, for the win card (trueColoursRev 2; absent: twenty and the streak). */
  right?: number;
  /** Show each object's "what it shares with the card" tag (an odd-one-out card, after the grab). */
  why?: boolean;
  win?: { streak: number; mult: number } | null;
  loss?: { i: number | null } | null;
  float?: { i: number; text: string; col: string; o: number } | null;
  note?: readonly string[] | null;
  streak?: number | null;
  broke?: boolean;
  thumb?: boolean;
  /** The card band's top (default 42, under the streak meter; the intro and the tile use less). */
  cardTop?: number;
  /** Sparkles round the win card, 0 → 1. */
  sparkle?: number;
}

function cardBox(v: TableView, w: number, lay: ReturnType<typeof tcLayout>) {
  const ratio = v.k === 2 ? 0.6 : 0.46;
  const nl = v.note?.length ?? 0;
  const top = v.cardTop ?? (v.win || v.loss ? 74 : 42);
  const bot = lay.yT - lay.S / 2 - 10;
  const notes = nl ? 8 + nl * 17 : 0;
  const cw = Math.max(40, Math.min(v.k === 2 ? w * 0.64 : w * 0.78, v.k === 2 ? 248 : 300, (bot - top - notes) / ratio));
  const ch = cw * ratio;
  const y0 = top + Math.max(0, (bot - top - notes - ch) / 2);
  return { cw, ch, cx: w / 2, cy: y0 + ch / 2, x0: w / 2 - cw / 2, y0 };
}

/** A fixed scatter for the win's sparkles (no rng at draw time: the same every render). */
const SPARKS = Array.from({ length: 14 }, (_, i) => ({ a: (i * 2.399) % (Math.PI * 2), r: (i * 37) % 30, z: 2 + ((i * 53) % 30) / 10 }));

export function TrueColoursTable({ view: v, w, h, uid, onGrab, label }: { view: TableView; w: number; h: number; uid: string; onGrab?: ((i: number) => void) | undefined; label: string }) {
  const lay = tcLayout(v.n, w, h);
  const { S, pos } = lay;
  const box = cardBox(v, w, lay);
  const u = (id: string) => `url(#${uid}${id})`;
  const tokens: ReactNode[] = [];
  pos.forEach(([x, y], i) => {
    const isGrab = v.grab?.i === i;
    const answer = v.answer === i;
    const lit = v.win ? 1 : isGrab && v.grab!.ok ? v.grab!.k : answer ? 1 : 0;
    const bad = (isGrab && !v.grab!.ok) || v.loss?.i === i;
    const R = S * 0.5;
    const ring = bad ? BAD : lit > 0 ? ((isGrab || answer) && !v.win ? OK : COL[i]!) : "rgb(255 255 255 / 0.06)";
    tokens.push(
      <g
        key={i}
        data-tc-token={i}
        opacity={v.loss && !bad ? 0.42 : 1}
        onPointerDown={
          onGrab
            ? (e) => {
                e.preventDefault();
                onGrab(i);
              }
            : undefined
        }
        style={onGrab ? { cursor: "pointer" } : undefined}
      >
        {lit > 0 ? <circle cx={x} cy={y} r={R * 1.55} fill={u(`g${i}`)} opacity={lit} /> : null}
        <ellipse cx={x + 2} cy={y + R * 0.22} rx={R * 1.02} ry={R * 0.98} fill="#000" opacity={0.55} filter={u("Soft")} />
        <circle cx={x} cy={y} r={R} fill={u("Gold")} />
        <circle cx={x} cy={y} r={R - 2.5} fill={u("Token")} />
        <circle cx={x} cy={y} r={R - 2.5} fill="none" stroke={ring} strokeWidth={bad || lit > 0 ? 4 : 1} />
        <path d={`M${x - R * 0.7} ${y - R * 0.35}A${R * 0.8} ${R * 0.8} 0 0 1 ${x + R * 0.35} ${y - R * 0.72}`} fill="none" stroke="#fff" strokeWidth={2} opacity={0.12} strokeLinecap="round" />
        <Obj i={i} ci={i} cx={x} cy={y + 1} sz={S * 0.84} op={v.lockDim && !isGrab && !answer ? 0.5 : 1} uid={uid} />
        {v.cues ? <ColourCue c={i} x={x + R * 0.68} y={y - R * 0.68} k={Math.min(1.1, S / 80)} /> : null}
        {bad && v.loss ? (
          <>
            <path
              d={`M${x - S * 0.3} ${y - S * 0.34}l${S * 0.18} ${S * 0.2}l-${S * 0.06} ${S * 0.14}l${S * 0.2} ${S * 0.12}l${S * 0.04} ${S * 0.22}M${x - S * 0.12} ${y - S * 0.14}l-${S * 0.2} ${S * 0.08}M${x + S * 0.06} ${y + S * 0.12}l${S * 0.22} -${S * 0.12}`}
              fill="none"
              stroke="#ff3b5c"
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx={x} cy={y} r={R - 2.5} fill="rgb(255 59 92 / 0.2)" />
          </>
        ) : null}
        {/* The hit target: the whole token, a touch larger than the drawing. */}
        {onGrab ? <circle cx={x} cy={y} r={R + 4} fill="transparent" /> : null}
      </g>,
    );
    if (v.why && v.card) {
      const eff = v.card.filter((it) => !it.flip);
      const sh = eff.some((it) => it.o === i);
      const co = eff.some((it) => it.c === i);
      const txt = sh && co ? "shape, colour" : sh ? "shape on card" : co ? "colour on card" : "shares nothing";
      const good = !sh && !co;
      const tw = txt.length * 6.4 + 14;
      const ty = y + R + 9;
      const tx = clamp(x, tw / 2 + 12, w - tw / 2 - 12);
      tokens.push(
        <g key={`why${i}`} pointerEvents="none">
          <rect x={tx - tw / 2} y={ty - 9} width={tw} height={18} rx={9} fill={good ? "#16c35b" : "rgb(8 6 12 / 0.88)"} stroke={good ? "none" : "rgb(255 255 255 / 0.22)"} />
          <text x={tx} y={ty + 4} textAnchor="middle" fontSize={11} fontWeight={800} fill={good ? "#04140a" : "#c9cfe4"}>
            {txt}
          </text>
        </g>,
      );
    }
  });

  // The card: a flat squash between back and face (the gallery's), gold foil edges, a sheen.
  const { cw, ch, cx, cy, x0, y0 } = box;
  let card: ReactNode = null;
  if (!v.win) {
    const f = clamp(v.face, 0, 1);
    const sx = Math.max(0.02, Math.abs(Math.cos(Math.PI * f)));
    const showFace = f >= 0.5 && v.card;
    const lockC = v.lock ? BAD : v.cardOk ? OK : null;
    const slot = (cw - 20) / v.k;
    const isz = Math.min(ch * 0.7, slot - 4);
    const pat: ReactNode[] = [];
    if (!showFace)
      for (let x = x0 + 18; x < x0 + cw - 10; x += 14) for (let y = y0 + 18; y < y0 + ch - 10; y += 14) pat.push(<path key={`${x}-${y}`} d={`M${x} ${y - 4}l4 4-4 4-4-4Z`} fill="#fff3e0" />);
    card = (
      <g transform={`translate(${cx} ${cy}) scale(${sx} 1) translate(${-cx} ${-cy})`} pointerEvents="none">
        <rect x={x0 + 3} y={y0 + 7} width={cw} height={ch} rx={14} fill="#000" opacity={0.55} filter={u("Blur")} />
        {showFace ? (
          <>
            <rect x={x0} y={y0} width={cw} height={ch} rx={14} fill={u("Face")} />
            <rect x={x0 + 0.8} y={y0 + 0.8} width={cw - 1.6} height={ch - 1.6} rx={13.2} fill="none" stroke={u("Gold")} strokeWidth={1.8} />
            <rect x={x0 + 6} y={y0 + 6} width={cw - 12} height={ch - 12} rx={10} fill="none" stroke={lockC ?? "#e2c07a"} strokeWidth={lockC ? 2.6 : 0.8} opacity={lockC ? 1 : 0.45} />
            {[
              [x0 + 13, y0 + 13],
              [x0 + cw - 13, y0 + ch - 13],
            ].map(([px, py]) => (
              <path key={`${px}`} d={`M${px} ${py! - 4}l4 4-4 4-4-4Z`} fill="#e2c07a" opacity={0.8} />
            ))}
            {v.card!.map((it, j) => {
              const ix = x0 + 10 + slot * (j + 0.5);
              const iy = cy - 2;
              return (
                <g key={j}>
                  <ellipse cx={ix} cy={iy + isz * 0.42} rx={isz * 0.36} ry={isz * 0.07} fill="#000" opacity={0.45} filter={u("Soft")} />
                  <CardItem it={it} cx={ix} cy={iy} sz={isz} slot={slot - 4} uid={uid} />
                  {v.cues ? <ColourCue c={it.c} x={ix + Math.min(isz, slot) * 0.36} y={iy - isz * 0.38} k={Math.min(1.1, isz / 60)} /> : null}
                </g>
              );
            })}
            {v.lock ? (
              <text x={cx} y={y0 + ch - 9} textAnchor="middle" fontSize={12} fontWeight={800} fill="#ff8a9a">
                {v.answer !== null && v.answer !== undefined ? "Next card" : `Locked ${TC_LOCK_MS / 1000} s`}
              </text>
            ) : v.bar !== null ? (
              <>
                <rect x={cx - (cw - 36) / 2} y={y0 + ch - 12} width={cw - 36} height={4} rx={2} fill="rgb(255 255 255 / 0.1)" />
                <rect x={cx - (cw - 36) / 2} y={y0 + ch - 12} width={(cw - 36) * clamp(v.bar, 0, 1)} height={4} rx={2} fill={lockC ?? u("Gold")} />
              </>
            ) : null}
          </>
        ) : (
          <>
            <rect x={x0} y={y0} width={cw} height={ch} rx={14} fill={u("Back")} />
            <rect x={x0 + 0.8} y={y0 + 0.8} width={cw - 1.6} height={ch - 1.6} rx={13.2} fill="none" stroke={u("Gold")} strokeWidth={1.6} />
            <rect x={x0 + 8} y={y0 + 8} width={cw - 16} height={ch - 16} rx={9} fill="none" stroke={u("Gold")} strokeWidth={1.2} opacity={0.85} />
            <g opacity={0.22}>{pat}</g>
            <circle cx={cx} cy={cy} r={Math.min(26, ch * 0.24)} fill="#a83a12" stroke={u("Gold")} strokeWidth={2.4} />
            <Motif x={cx - 14} y={cy - 14} colour="#fff0c2" />
          </>
        )}
        <rect x={x0} y={y0} width={cw} height={ch} rx={14} fill={u("Sheen")} />
      </g>
    );
  }
  const notes = v.note?.length
    ? v.note.map((ln, i) => (
        <text key={i} x={cx} y={y0 + ch + 20 + i * 17} textAnchor="middle" fontSize={13} fontWeight={700} fill={i === 0 ? "#ffe1c8" : "#d7b8a0"} pointerEvents="none">
          {ln}
        </text>
      ))
    : null;

  // The win: the card turns to gold foil with the run on it, sparkles round it.
  const winCard = v.win ? (
    <g pointerEvents="none">
      <ellipse cx={cx} cy={cy} rx={cw * 0.75} ry={ch * 0.8} fill="#ffcf7a" opacity={0.22} filter={u("Blur")} />
      <rect x={x0 + 3} y={y0 + 7} width={cw} height={ch} rx={14} fill="#000" opacity={0.5} filter={u("Blur")} />
      <rect x={x0} y={y0} width={cw} height={ch} rx={14} fill={u("Gold")} />
      <rect x={x0 + 7} y={y0 + 7} width={cw - 14} height={ch - 14} rx={9} fill="none" stroke="#7a5a22" strokeWidth={1.2} opacity={0.6} />
      <text x={cx} y={cy + 6} textAnchor="middle" fontSize={Math.min(46, ch * 0.42)} fontWeight={900} fill="#3a2408" style={{ fontStretch: "120%" }}>
        {String(v.right ?? TC_CARDS)}
      </text>
      <text x={cx} y={cy + Math.min(28, ch * 0.3)} textAnchor="middle" fontSize={12} fontWeight={800} fill="#5a3c12" letterSpacing={1.2}>
        {v.right !== undefined ? `OF ${TC_CARDS} RIGHT` : `RIGHT  ·  STREAK ×${v.win.mult}`}
      </text>
      <rect x={x0} y={y0} width={cw} height={ch} rx={14} fill={u("Sheen")} />
      {SPARKS.map((p, i) => {
        const r = (cw * 0.55 + p.r) * (0.7 + 0.3 * (v.sparkle ?? 1));
        const x = cx + Math.cos(p.a) * r;
        const y = cy + Math.sin(p.a) * r * 0.6;
        const z = p.z;
        return (
          <path
            key={i}
            d={`M${x} ${y - z * 2}L${x + z * 0.5} ${y - z * 0.5}L${x + z * 2} ${y}L${x + z * 0.5} ${y + z * 0.5}L${x} ${y + z * 2}L${x - z * 0.5} ${y + z * 0.5}L${x - z * 2} ${y}L${x - z * 0.5} ${y - z * 0.5}Z`}
            fill="#fff0c2"
            opacity={0.85 * (v.sparkle ?? 1)}
          />
        );
      })}
    </g>
  ) : null;

  // The streak meter above the card: ×1, ×2 or ×3, pips to the next step; red when it has just broken.
  let meter: ReactNode = null;
  if (v.streak !== null && v.streak !== undefined && !v.win && !v.loss) {
    const m = tcMultiplier(v.streak);
    const nx = v.streak >= 6 ? 0 : v.streak >= 3 ? 6 - v.streak : 3 - v.streak;
    const col = v.broke ? BAD : m === 3 ? GOLD_TEXT : m === 2 ? AMBER : "#d7b8a0";
    const pw = 156;
    const mx = w / 2 - pw / 2;
    const my = 14;
    meter = (
      <g pointerEvents="none" data-tc-streak={v.streak}>
        <rect x={mx} y={my} width={pw} height={22} rx={11} fill="rgb(10 6 8 / 0.78)" stroke={col} strokeWidth={1.4} />
        <text x={mx + 12} y={my + 15.5} fontSize={13} fontWeight={900} fill={col}>
          {v.broke ? "Streak lost" : `Streak ${v.streak}`}
        </text>
        <text x={mx + pw - 12} y={my + 16} textAnchor="end" fontSize={16} fontWeight={900} fill={col} style={{ fontStretch: "120%" }}>
          {`×${m}`}
        </text>
        {!v.broke && nx > 0 ? [0, 1, 2].map((i) => <circle key={i} cx={mx + pw - 58 + i * 9} cy={my + 11} r={3.2} fill={i < 3 - nx ? col : "rgb(255 255 255 / 0.16)"} />) : null}
      </g>
    );
  }

  // The thumb's comfortable reach (before the first card): an arc from the bottom corner, and a ghost thumb on a token.
  let reach: ReactNode = null;
  let ghost: ReactNode = null;
  if (v.thumb) {
    const R = Math.min(w * 0.92, h * 0.62);
    const [tx, ty] = pos[pos.length - 1]!;
    reach = (
      <g pointerEvents="none">
        <path d={`M${w - 10} ${h - 10 - R}A${R} ${R} 0 0 0 ${w - 10 - R} ${h - 10}L${w - 10} ${h - 10}Z`} fill="#ffd9b8" opacity={0.06} />
        <path d={`M${w - 10} ${h - 10 - R}A${R} ${R} 0 0 0 ${w - 10 - R} ${h - 10}`} fill="none" stroke="#ffd9b8" strokeWidth={1.5} strokeDasharray="4 5" opacity={0.55} />
      </g>
    );
    ghost = (
      <g transform={`translate(${tx + 6} ${ty + 6}) rotate(-28)`} opacity={0.9} pointerEvents="none">
        <path d="M-20 4C-21 -16 -11 -23 0 -23C11 -23 21 -16 20 4L22 70L-22 70Z" fill="rgb(255 232 220 / 0.18)" stroke="rgb(255 255 255 / 0.6)" strokeWidth={1.6} />
        <path d="M-9 -10C-9 -17 9 -17 9 -10L9 0C9 3 -9 3 -9 0Z" fill="rgb(255 255 255 / 0.12)" stroke="rgb(255 255 255 / 0.45)" strokeWidth={1.2} />
      </g>
    );
  }

  let float: ReactNode = null;
  if (v.float && v.float.o > 0 && pos[v.float.i]) {
    const [x, y] = pos[v.float.i]!;
    const fy = y - S * 0.5 - 12 - (1 - v.float.o) * 8;
    const ww = v.float.text.length * 8.6 + 20;
    const fx = clamp(x, ww / 2 + 12, w - ww / 2 - 12);
    float = (
      <g opacity={v.float.o} pointerEvents="none" data-tc-float="">
        <rect x={fx - ww / 2} y={fy - 13} width={ww} height={26} rx={13} fill="rgb(6 6 12 / 0.9)" stroke={v.float.col} strokeWidth={1.6} />
        <text x={fx} y={fy + 5.5} textAnchor="middle" fontSize={15} fontWeight={900} fill={v.float.col}>
          {v.float.text}
        </text>
      </g>
    );
  }

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="tc-svg" role="img" aria-label={label}>
      <Defs uid={uid} />
      <rect x={1} y={1} width={w - 2} height={h - 2} rx={26} fill={u("Wood")} />
      <rect x={1.5} y={1.5} width={w - 3} height={h - 3} rx={25.5} fill="none" stroke="#8a5a36" strokeWidth={1} opacity={0.8} />
      <rect x={9} y={9} width={w - 18} height={h - 18} rx={19} fill={u("Felt")} />
      <rect x={9} y={9} width={w - 18} height={h - 18} rx={19} filter={u("Noise")} opacity={0.07} />
      <rect x={9} y={9} width={w - 18} height={h - 18} rx={19} fill={u("Spot")} />
      <rect x={9} y={9} width={w - 18} height={h - 18} rx={19} fill={u("Vig")} />
      <rect x={9.5} y={9.5} width={w - 19} height={h - 19} rx={18.5} fill="none" stroke={v.loss ? BAD : u("Gold")} strokeWidth={v.loss ? 2.5 : 1.6} opacity={v.loss ? 0.9 : 0.75} />
      {v.win ? <rect x={9} y={9} width={w - 18} height={h - 18} rx={19} fill="#ffcf8a" opacity={0.1} /> : null}
      {reach}
      {tokens}
      {card}
      {notes}
      {winCard}
      {meter}
      {ghost}
      {float}
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  The stage                                                                  */
/* -------------------------------------------------------------------------- */

type Finish = { kind: "win" | "loss"; t: number } | null;

function replayFor(puzzle: TrueColoursPuzzleData, answer: string | null): TrueColoursReplay {
  return replayTrueColours(puzzle, decodeTrueColours(answer ?? "", puzzle.timeLimitMs).taps, puzzle.timeLimitMs);
}

/** What one card was (its kind, its trick) and its one right grab, from the rule. */
function cardFacts(p: TrueColoursPuzzleData, i: number) {
  const L = trueColoursRule(p);
  const c = p.cards[i]!;
  const a = tcAnswers(c.items, L.n);
  return { kind: a.kind, ans: p.answers?.[i] ?? a.set[0] ?? 0, flip: c.items.some((x) => x.flip), word: c.items.some((x) => x.word) };
}

const ARENA_TO_DOCK = 12;
const SLACK = 2;

/** The dock: the round's cards as pips (green right, amber a slip, red a card lost), and the three wrong marks. */
function Dock({ replay, cur, dockRef, agreed }: { replay: TrueColoursReplay | null; cur: number; dockRef?: React.Ref<HTMLDivElement>; agreed: boolean }) {
  const pips: ReactNode[] = [];
  for (let i = 0; i < TC_CARDS; i++) {
    const c = replay?.cards[i];
    const st = c ? (c.at !== null ? (c.wrong.length ? "slip" : "ok") : c.timedOut || (agreed && c.wrong.length > 0) || (replay!.out && i === cur) ? "bad" : i === cur ? "cur" : "") : i === cur ? "cur" : "";
    pips.push(<i key={i} data-st={st || undefined} />);
  }
  const strikes = replay?.strikes ?? 0;
  if (agreed) {
    const wrong = replay?.cards.reduce((a, c) => a + c.wrong.length, 0) ?? 0;
    return (
      <div ref={dockRef} data-game-controls="status" className="tc-dock">
        <div className="tc-pips" aria-label={`${replay?.right ?? 0} of ${TC_CARDS} cards right`}>
          {pips}
        </div>
        <div className="tc-strk" data-tc-errors="" aria-label={`${wrong} wrong, ${strikes - wrong} too slow`}>
          <span>{`Wrong ${wrong} · Slow ${strikes - wrong}`}</span>
        </div>
      </div>
    );
  }
  return (
    <div ref={dockRef} data-game-controls="status" className="tc-dock">
      <div className="tc-pips" aria-label={`${replay?.right ?? 0} of ${TC_CARDS} cards right`}>
        {pips}
      </div>
      <div className="tc-strk" aria-label={`${strikes} of ${TC_STRIKES} wrong`}>
        <span>Wrong</span>
        {Array.from({ length: TC_STRIKES }, (_, i) => (
          <i key={i} data-on={i < strikes ? "" : undefined}>
            {i < strikes ? "✕" : ""}
          </i>
        ))}
      </div>
    </div>
  );
}

/** The table of a round dealt before trueColoursRev 2: streaks, strikes and the first seven objects, as it was dealt. */
function FirstStage({ puzzle, stateKey, phaseStartedAt, roundNow, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: TrueColoursPuzzleData | null = puzzle.type === "truecolours" ? puzzle : null;
  const [taps, setTaps] = useStageState<TrueColoursTap[]>(stateKey ?? "truecolours", "trueColoursLog", () => []);
  const sent = useRef(false);
  const logRef = useRef(taps);
  logRef.current = taps;
  const live = useInFrame();
  const clock = () => Math.max(0, Math.round((roundNow ? roundNow() : serverNow()) - phaseStartedAt));
  const [now, setNow] = useState(() => clock());

  // The board's free space, measured as Round Trip's: the column less the dock, the tray pad and the figure slot.
  const columnRef = useRef<HTMLDivElement | null>(null);
  const dockRef = useRef<HTMLDivElement | null>(null);
  const [space, setSpace] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const column = columnRef.current;
    if (!live || !column) return;
    const measure = () => {
      const w = column.clientWidth;
      const dock = dockRef.current?.offsetHeight ?? 40;
      const h = Math.floor(column.clientHeight - dock - ARENA_TO_DOCK - 2 * BOARD_TRAY_PAD - (FIGURE_SLOT_H + 2 * FIGURE_GAP) - SLACK);
      if (w <= 0 || h <= 0) return;
      setSpace((s) => (s && s.w === w && s.h === h ? s : { w, h }));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(column);
    return () => ro.disconnect();
  }, [live]);

  const agreed = data ? tcAgreed(data) : true;
  const replay = useMemo(() => (data ? replayTrueColours(data, taps, Math.min(now, data.timeLimitMs)) : null), [data, taps, now]);
  const over = Boolean(replay?.done);

  const send = (log: TrueColoursTap[]) => {
    if (sent.current) return;
    sent.current = true;
    onSubmit(encodeTrueColours(log));
  };
  useEffect(() => {
    if (locked) send(logRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locked]);
  // The round ends on the board (twenty right, or the third strike, a timed-out card included): sent at once.
  useEffect(() => {
    if (over) send(logRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over]);

  // The clock: one frame loop while the round is live (the card's bar, its window, the flip).
  useEffect(() => {
    if (!data || locked || over || typeof requestAnimationFrame === "undefined") return;
    let frame = 0;
    const loop = () => {
      setNow(clock());
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, locked, over]);

  // Sounds on what the replay finds (a grab, a slip, a card lost).
  const heard = useRef({ right: 0, wrong: 0, timeout: 0 });
  useEffect(() => {
    if (!replay) return;
    const h = heard.current;
    const wrong = replay.cards.reduce((a, c) => a + c.wrong.length, 0);
    const timeout = replay.cards.filter((c) => c.timedOut).length;
    if (replay.right > h.right) soundCue(replay.lastRight && replay.lastRight.mult > 1 ? "truecolours.streak" : "truecolours.right");
    if (wrong > h.wrong) soundCue("truecolours.wrong");
    if (timeout > h.timeout) soundCue("truecolours.timeout");
    heard.current = { right: replay.right, wrong, timeout };
  }, [replay]);

  const [finish, setFinish] = useState<Finish>(null);
  const run = (kind: "win" | "loss", reduced: boolean, seconds: number) => {
    if (reduced || typeof requestAnimationFrame === "undefined") {
      setFinish({ kind, t: 99 });
      return;
    }
    const start = performance.now();
    const step = () => {
      const t = (performance.now() - start) / 1000;
      setFinish({ kind, t: t >= seconds ? 99 : t });
      if (t < seconds) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  useBoardFinish({
    replacesTally: true,
    win: (ctx) => {
      lightBoardFinish(ctx);
      soundCue("truecolours.win");
      run("win", ctx.reduced, WIN_SECONDS);
      return ctx.reduced ? BOARD_FINISH_REDUCED_MS : Math.round(WIN_SECONDS * 1000);
    },
    loss: (ctx) => {
      lightBoardFinish(ctx);
      soundCue("truecolours.loss");
      run("loss", ctx.reduced, LOSS_SECONDS);
      return ctx.reduced ? BOARD_FINISH_REDUCED_MS : Math.round(LOSS_SECONDS * 1000);
    },
  });

  const missCost = agreed ? TC_AGREED_MISS_COST : TC_WRONG_COST;
  const kind = finish?.kind ?? (replay?.finished ? "win" : replay?.done ? "loss" : null);
  const cur = replay?.current ?? 0;
  // Between a right grab and the next face the grabbed card is still the one shown (and counted).
  const tNow = data ? Math.min(now, data.timeLimitMs) : 0;
  const inGap = Boolean(replay && cur > 0 && cur < TC_CARDS && (agreed || (replay.lastRight && replay.cards[cur - 1]?.at === replay.lastRight.t)) && tNow < (replay.cards[cur]?.start ?? 0));
  const shownCard = kind === "win" ? TC_CARDS : inGap ? cur : Math.min(TC_CARDS, cur + 1);
  const lastMs = replay?.lastRight ? secs(replay.lastRight.reaction) : "none yet";
  const figureShown = useFrameFigure(
    data && replay
      ? {
          value: replay.right,
          unit: "right",
          cols: [
            { label: "Card", value: `${shownCard} / ${TC_CARDS}` },
            { label: "Last grab", value: replay.lastWrong && (!replay.lastRight || replay.lastWrong.t > replay.lastRight.t) && kind === "loss" ? `−${missCost}` : lastMs },
          ],
          ...(kind === "win" ? { tone: "gold" as const } : kind === "loss" ? { tone: "warn" as const } : {}),
        }
      : null,
  );

  // 1–7 grab the objects in order (desktop).
  const grabRef = useRef<((i: number) => void) | null>(null);
  useGameKeys((k, key, event) => {
    const d = /^[1-7]$/.test(key) ? Number(key) - 1 : -1;
    if (d < 0) return false;
    if (k !== "down" || event.repeat) return true;
    grabRef.current?.(d);
    return true;
  });
  if (!data || !replay) return null;

  const rule = trueColoursRule(data);
  const w = live && space ? space.w : 340;
  const h = live && space ? space.h : 440;
  const t = Math.min(now, data.timeLimitMs);
  const active = !locked && !sent.current && !over;
  const cardNow = cur < TC_CARDS ? replay.cards[cur] : undefined;
  const start = cardNow?.start ?? TC_FIRST_MS;
  const faceUp = t >= start;
  const lock = t < replay.lockUntil;

  const grab = (i: number) => {
    if (!active || i < 0 || i >= rule.n) return;
    const at = clock();
    // Taps the server would throw out are not sent: before the face lands, in the lock, or impossibly fast.
    const r = replayTrueColours(data, logRef.current, at);
    const c = r.cards[r.current];
    if (r.done || !c || at < c.start + TC_MIN_REACTION_MS || at < r.lockUntil) return;
    const next = [...logRef.current, { o: i, t: Math.max(at, logRef.current[logRef.current.length - 1]?.t ?? 0) }];
    logRef.current = next;
    setTaps(next);
    setNow(at);
    onDraftAnswer?.(encodeTrueColours(next));
  };
  grabRef.current = grab;

  // What the table shows now.
  const lr = replay.lastRight;
  const lw = replay.lastWrong;
  const sinceRight = lr ? t - lr.t : Infinity;
  const sinceWrong = lw ? t - lw.t : Infinity;
  const sinceTimeout = replay.lastTimeout ? t - replay.lastTimeout.t : Infinity;
  // Between a right grab and the next face: the last card stays up, its grab lit (and its reasons on an odd-one-out card).
  const showPrev = lr !== null && !faceUp && cur > 0 && replay.cards[cur - 1]?.at === lr.t;
  // trueColoursRev 2: a lost card stays up, its right object marked, until the next face lands.
  const missed = agreed && !showPrev && cur > 0 && (kind !== null ? cur >= TC_CARDS : !faceUp) && replay.cards[cur - 1]?.at === null ? cur - 1 : -1;
  const missedFacts = missed >= 0 ? cardFacts(data, missed) : null;
  const prevFacts = showPrev ? cardFacts(data, cur - 1) : null;
  const face = faceUp || showPrev || missed >= 0 ? 1 : clamp((t - (start - TC_FLIP_MS)) / TC_FLIP_MS, 0, 1);
  const lossI = kind === "loss" && !agreed ? (lw && replay.strikes >= TC_STRIKES && replay.endedAt === lw.t ? lw.o : null) : null;
  const firstFlip = data.cards.findIndex((c) => c.items.some((x) => x.flip));
  const firstWord = data.cards.findIndex((c) => c.items.some((x) => x.word));
  let note: string[] | null = null;
  if (!kind) {
    if (cur === 0 && !faceUp) note = ["True colour on the card? Grab it.", "None? Grab the one that shares nothing."];
    else if (showPrev && prevFacts?.kind === "none") note = ["Nothing in its true colour"];
    else if (missedFacts) {
      const name = TC_OBJECTS_FIRST[missedFacts.ans]!.name;
      note = [missedFacts.kind === "true" ? `The ${name} was in its true colour` : `None was true: the ${name} was absent`];
    } else if (!agreed && sinceTimeout < BROKE_MS) note = [`Too slow: −${missCost}`];
    else if (faceUp && cur === firstFlip) note = ["Upside down? It does not count."];
    else if (faceUp && cur === firstWord) note = ["A word is the thing it names,", "in the colour of its ink."];
  }
  let float: TableView["float"] = null;
  if (agreed && lw && sinceWrong < TC_LOCK_MS && missed >= 0) {
    float = { i: lw.o, text: `Wrong −${missCost}`, col: BAD, o: 1 };
  } else if (agreed && missedFacts && !kind) {
    float = { i: missedFacts.ans, text: `Too slow −${missCost}`, col: BAD, o: 1 };
  } else if (agreed && lr && sinceRight < FLOAT_MS && !(showPrev && prevFacts?.kind === "none")) {
    float = { i: lr.o, text: secs(lr.reaction), col: OK, o: clamp(1 - (sinceRight - (FLOAT_MS - 300)) / 300, 0, 1) };
  } else if (!agreed && lw && sinceWrong < TC_LOCK_MS + 400 && (!lr || lw.t > lr.t)) {
    const third = replay.strikes >= TC_STRIKES && replay.endedAt === lw.t;
    float = { i: lw.o, text: third ? `−${TC_WRONG_COST}, streak lost` : lw.lost > 1 ? `−${TC_WRONG_COST}, ×${lw.lost} lost` : `−${TC_WRONG_COST}`, col: BAD, o: third ? 1 : clamp(1 - (sinceWrong - TC_LOCK_MS) / 400, 0, 1) };
  } else if (!agreed && lr && sinceRight < FLOAT_MS && !(showPrev && prevFacts?.kind === "none")) {
    // (On an odd-one-out card the reasons' tags say it; the float would sit over them.)
    float = { i: lr.o, text: `+${lr.mult * 5} ×${lr.mult} · ${secs(lr.reaction)}`, col: lr.mult === 3 ? GOLD_TEXT : OK, o: clamp(1 - (sinceRight - (FLOAT_MS - 300)) / 300, 0, 1) };
  }
  const broke = (lw !== null && sinceWrong < BROKE_MS && lw.lost > 1) || false;
  const ft = finish?.t ?? 99;
  const view: TableView = {
    n: rule.n,
    k: rule.k,
    card: kind === "win" ? null : showPrev || missed >= 0 ? data.cards[cur - 1]!.items : cur < TC_CARDS ? data.cards[cur]!.items : null,
    face: kind === "loss" ? 1 : face,
    bar: showPrev ? clamp(1 - (lr!.reaction) / rule.windowMs, 0, 1) : faceUp ? clamp(1 - (t - start) / rule.windowMs, 0, 1) : null,
    cardOk: showPrev,
    lock: (lock && faceUp && !kind) || missed >= 0 || kind === "loss",
    lockDim: (lock && faceUp && !kind) || missed >= 0,
    answer: missedFacts ? missedFacts.ans : null,
    cues: agreed,
    ...(agreed ? { right: replay.right } : {}),
    grab: showPrev && lr ? { i: lr.o, ok: true, k: 1 } : lw && (lock || kind === "loss") && (!agreed || lw.card === missed) ? { i: lw.o, ok: false, k: 1 } : null,
    why: Boolean(showPrev && prevFacts?.kind === "none"),
    win: kind === "win" ? { streak: replay.streak, mult: tcMultiplier(replay.streak) } : null,
    loss: kind === "loss" ? { i: lossI } : null,
    float: kind === "win" ? null : float,
    note,
    // The meter from the first grab on (the gallery's start has none).
    streak: !agreed && (replay.right > 0 || replay.strikes > 0) ? replay.streak : null,
    broke,
    thumb: cur === 0 && !faceUp && replay.strikes === 0 && !kind,
    sparkle: kind === "win" ? clamp(ft / WIN_SECONDS, 0, 1) : 1,
  };
  const twin = live && !figureShown ? <span data-figure-twin="" className="tc-twin">{`${replay.right} right, card ${Math.min(TC_CARDS, cur + 1)} of ${TC_CARDS}`}</span> : null;
  return (
    <div ref={columnRef} data-true-colours-stage="" data-tc-card={cur} data-tc-face={faceUp ? "up" : "down"} data-stage-column="2" data-result={kind ?? undefined} className="tc-stage">
      <div data-game-arena="fixed" data-live={live ? "" : undefined} className="tc-arena" style={live && space ? { height: space.h } : undefined}>
        {twin}
        <TrueColoursTable view={view} w={w} h={h} uid="tcl" onGrab={active ? grab : undefined} label={`Card ${Math.min(TC_CARDS, cur + 1)} of ${TC_CARDS}`} />
      </div>
      <Dock agreed={agreed} replay={replay} cur={kind || inGap ? -1 : cur} dockRef={dockRef} />
    </div>
  );
}

/** What the round is now, as the table, the finish and the box show it. */
function markOf(r: TrueColoursReplay): TcMark[] {
  return Array.from({ length: TC_CARDS }, (_, i) => (r.cards[i]?.at != null ? "right" : ""));
}
/** The finish's facts, from the same replay the server runs: the last card, or on a loss the last one that got away. */
function endOf(p: TrueColoursPuzzleData, r: TrueColoursReplay): TcEnd {
  let k = Math.min(r.current, TC_CARDS - 1);
  if (!r.finished) while (k > 0 && r.cards[k]?.at != null) k--;
  const answers = p.cards.map((_, i) => cardFacts(p, i).ans);
  const misses = r.cards.map((c) => c.timedOut || c.wrong.length > 0);
  return { win: r.finished, n: trueColoursRule(p).n, marks: markOf(r), misses, answers, card: p.cards[k]!.items, answer: answers[k]! };
}

/** The signed December 2026 stage (trueColoursRev 2): the tray, the marks, the card, its time and the answer discs. */
function TrayStage({ puzzle, stateKey, phaseStartedAt, roundNow, locked, onSubmit, onDraftAnswer }: PuzzleStageProps & { puzzle: TrueColoursPuzzleData }) {
  const [taps, setTaps] = useStageState<TrueColoursTap[]>(stateKey ?? "truecolours", "trueColoursLog", () => []);
  const sent = useRef(false);
  const logRef = useRef(taps);
  logRef.current = taps;
  const clock = () => Math.max(0, Math.round((roundNow ? roundNow() : serverNow()) - phaseStartedAt));
  const [now, setNow] = useState(() => clock());

  const play = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ w: 390, h: 792 });
  useLayoutEffect(() => {
    const el = play.current;
    if (!el) return;
    const measure = () => {
      if (el.clientWidth > 0 && el.clientHeight > 0) setSize((s) => (s.w === el.clientWidth && s.h === el.clientHeight ? s : { w: el.clientWidth, h: el.clientHeight }));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const v = useMemo(() => tcView(size.w, size.h), [size]);

  const replay = useMemo(() => replayTrueColours(puzzle, taps, Math.min(now, puzzle.timeLimitMs)), [puzzle, taps, now]);
  const over = replay.done;
  const send = () => {
    if (sent.current) return;
    sent.current = true;
    onSubmit(encodeTrueColours(logRef.current));
  };
  // The round ends on the board (twenty cards dealt with) or on the clock: sent at once.
  useEffect(() => {
    if (locked || over) send();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locked, over]);

  const rule = trueColoursRule(puzzle);
  const t = Math.min(now, puzzle.timeLimitMs);
  const cur = replay.current;
  const start = replay.cards[cur]?.start ?? TC_FIRST_MS;
  const face = cur === 0 ? tcFirstFace(puzzle) : start;
  const faceUp = cur < TC_CARDS && t >= face;
  const barRef = useRef<SVGRectElement>(null);
  // The clock drives just one SVG rectangle while a card is up. Only the first
  // flip and crossings of a deal / expiry need a new replay and React render.
  useLayoutEffect(() => {
    if (locked || over || typeof requestAnimationFrame === "undefined") return;
    let frame = 0;
    const loop = () => {
      const at = Math.min(clock(), puzzle.timeLimitMs);
      if (at < t || (!faceUp && (at >= face || (!cur && at >= face - TC_FLIP_MS))) || at >= start + rule.windowMs) {
        setNow(at);
      } else if (faceUp && barRef.current) {
        barRef.current.setAttribute("width", String(tcBarWidth(v, 1 - (at - start) / rule.windowMs)));
      }
      if (at < puzzle.timeLimitMs) frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locked, over, puzzle, v, t, cur, start, face, faceUp, rule.windowMs, roundNow, phaseStartedAt]);

  // Sounds on what the replay finds (a grab, a slip, a card lost), then the end.
  const heard = useRef({ right: 0, wrong: 0, timeout: 0 });
  useEffect(() => {
    const h = heard.current;
    const wrong = replay.cards.reduce((a, c) => a + c.wrong.length, 0);
    const timeout = replay.cards.filter((c) => c.timedOut).length;
    if (replay.right > h.right) soundCue("truecolours.right");
    if (wrong > h.wrong) soundCue("truecolours.wrong");
    if (timeout > h.timeout) soundCue("truecolours.timeout");
    heard.current = { right: replay.right, wrong, timeout };
  }, [replay]);
  const end = useRoundEnd("truecolours");
  const ending = end?.phase === "finish" ? end.outcome.result : null;
  useEffect(() => {
    if (ending) soundCue(ending === "win" ? "truecolours.win" : "truecolours.loss");
  }, [ending]);

  // 1–7 grab the objects in order (desktop).
  const grabRef = useRef<((i: number) => void) | null>(null);
  useGameKeys((k, key, event) => {
    const d = /^[1-7]$/.test(key) ? Number(key) - 1 : -1;
    if (d < 0) return false;
    if (k !== "down" || event.repeat) return true;
    grabRef.current?.(d);
    return true;
  });

  const active = !locked && !sent.current && !over;
  const grab = (i: number) => {
    if (!active || i < 0 || i >= rule.n) return;
    const at = clock();
    // Taps the server would throw out are not sent: before the face lands, in the lock, or impossibly fast.
    const r = replayTrueColours(puzzle, logRef.current, at);
    const c = r.cards[r.current];
    if (!faceUp || r.current !== cur || r.done || !c || at < face + TC_MIN_REACTION_MS || at < r.lockUntil || at > puzzle.timeLimitMs) return;
    const next = [...logRef.current, { o: i, t: Math.max(at, logRef.current[logRef.current.length - 1]?.t ?? 0) }];
    logRef.current = next;
    setTaps(next);
    setNow(at);
    onDraftAnswer?.(encodeTrueColours(next));
  };
  grabRef.current = grab;

  // What the table shows now: the card up, or until the next face lands the one just answered.
  const shown = !faceUp && cur > 0 ? cur - 1 : Math.min(cur, TC_CARDS - 1);
  const done = !faceUp && cur > 0 ? replay.cards[shown] : undefined;
  const found = done?.at != null;
  const tones: Record<number, "right" | "wrong"> = {};
  if (done) {
    for (const o of done.wrong) tones[o] = "wrong";
    tones[cardFacts(puzzle, shown).ans] = "right";
  }
  const table: TcPlay = {
    n: rule.n,
    marks: markOf(replay),
    misses: replay.cards.map((c) => c.timedOut || c.wrong.length > 0),
    reason: done && !found ? (cardFacts(puzzle, shown).kind === "true" ? "Shape and colour match" : "Shape and colour missing") : undefined,
    card: puzzle.cards[shown]!.items,
    face: faceUp || done ? 1 : clamp((t - (face - TC_FLIP_MS)) / TC_FLIP_MS, 0, 1),
    bar: done ? (found ? clamp(1 - done.reaction! / rule.windowMs, 0, 1) : 0) : faceUp ? clamp(1 - (t - start) / rule.windowMs, 0, 1) : 1,
    line: done ? (found ? "right" : "wrong") : null,
    tones,
  };
  const discs = tcDiscs(v, rule.n);
  const wrong = replay.cards.reduce((a, c) => a + c.wrong.length, 0);
  return (
    <div data-true-colours-stage="" data-tc-card={cur} data-tc-face={faceUp ? "up" : "down"} data-stage-column="2" data-result={over ? (replay.finished ? "win" : "loss") : undefined} className="tcl-stage">
      <NoInstructions />
      <div ref={play} data-game-arena="tall" className="tcl-play">
        {end ? <TcRoundEnd moment={end} v={v} end={endOf(puzzle, replay)} /> : <TcTable v={v} play={table} barRef={barRef} label={`Card ${shown + 1} of ${TC_CARDS}. ${table.reason ?? ""}`} />}
        {TC_OBJECTS.slice(0, rule.n).map((o, i) => {
          const [x, y] = discs.at[i]!;
          const top = v.Y(642);
          // The tray runs to the foot of the screen; the thumbs' areas end above the 16 px every control keeps clear.
          return (
            <button
              key={o.id}
              type="button"
              className="tcl-disc"
              data-tc-token={i}
              aria-label={`${o.name}, ${o.colName}`}
              aria-keyshortcuts={String(i + 1)}
              disabled={!active}
              onPointerDown={(e) => {
                if (e.button !== 0 || (e.pointerType === "touch" && !e.isPrimary)) return;
                e.preventDefault();
                grab(i);
              }}
              onClick={(e) => { if (e.detail === 0) grab(i); }}
              style={{ left: x - discs.pitch / 2, width: discs.pitch, top, height: Math.min((y - top) * 2, v.h - 16 - top) }}
            >
              {v.w > 430 && v.h >= 720 && !end ? <span className="tcl-key" aria-hidden="true">{i + 1}</span> : null}
            </button>
          );
        })}
        <span data-board-finished={over ? "" : undefined} hidden />
        <span className="tcl-words" data-tc-errors="" aria-live="polite">{`${replay.right} right, ${wrong} wrong, ${replay.strikes - wrong} too slow`}</span>
      </div>
    </div>
  );
}

function Stage(props: PuzzleStageProps) {
  const { puzzle } = props;
  if (puzzle.type !== "truecolours") return null;
  return tcAgreed(puzzle) ? <TrayStage {...props} puzzle={puzzle} /> : <FirstStage {...props} />;
}

/* -------------------------------------------------------------------------- */
/*  Reveal, intro, finish                                                      */
/* -------------------------------------------------------------------------- */

/** The reveal (#745 B): every card of the round in a 4 × 5 grid, the right grab, your time and the multiplier earned. */
export function TrueColoursRevealGrid({ puzzle, replay, w, h, uid }: { puzzle: TrueColoursPuzzleData; replay: TrueColoursReplay; w: number; h: number; uid: string }) {
  const cols = 4;
  const rows = Math.ceil(TC_CARDS / cols);
  const keyH = 30;
  const gw = (w - 12) / cols;
  const gh = (h - keyH - 8) / rows;
  const u = (id: string) => `url(#${uid}${id})`;
  // Show actual reading time, including any of card one's orientation period.
  const times = replay.cards.map((c) => c.reaction);
  const agreed = tcAgreed(puzzle);
  const fastest = Math.min(...times.filter((time): time is number => time !== null));
  const ky = h - keyH / 2 - 2;
  return (
    <SignedSet.Provider value={agreed ? `${uid}o` : null}>
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="tc-svg tc-reveal-svg" role="img" aria-label="Every card of the round">
      <Defs uid={uid} />
      {agreed ? <defs><TcPaints id={`${uid}o`} /></defs> : null}
      <rect x={0} y={0} width={w} height={h} rx={16} fill={u("Felt")} />
      <rect width={w} height={h} rx={16} filter={u("Noise")} opacity={0.06} />
      <rect width={w} height={h} rx={16} fill={u("Vig")} />
      {puzzle.cards.map((c, i) => {
        const f = cardFacts(puzzle, i);
        const r = replay.cards[i];
        const x = 6 + (i % cols) * gw;
        const y = 4 + Math.floor(i / cols) * gh;
        const slip = Boolean(r && r.wrong.length);
        const lost = Boolean(r && r.at === null && (r.timedOut || r.wrong.length));
        const m = agreed ? 0 : (r?.mult ?? 0);
        const cw = gw - 8;
        const chh = Math.min(gh - 30, cw * 0.72);
        const k = c.items.length;
        const isz = Math.min(chh - 6, cw / k - 6);
        const ry = y + 3 + chh + (gh - chh - 3) / 2;
        const wrongPick = r?.wrong[0];
        const isz2 = Math.min(agreed && wrongPick !== undefined ? 17 : 22, gh - chh - 8);
        // A word takes the room its letters need at 10 px on the page (the narrowest panel draws the grid at 0.93), drawn narrow so
        // none runs over its neighbour; the objects beside it share the rest (trueColoursRev 2).
        const word = agreed && k > 2 ? c.items.find((it) => it.word) : undefined;
        const wide = word ? TC_OBJECTS[word.o]!.name.length * 8 : 0;
        const slots = c.items.map((it) => (!wide ? cw / k : it.word ? wide : (cw - wide - 2) / (k - 1)));
        const mid = (j: number) => slots.slice(0, j).reduce((sum, s) => sum + s, wide ? 1 : 0) + slots[j]! / 2;
        const time = times[i] ?? null;
        return (
          <g key={i} opacity={r ? 1 : 0.45}>
            <rect x={x + 5} y={y + 6} width={cw} height={chh} rx={7} fill="#000" opacity={0.4} filter={u("Soft")} />
            <rect x={x + 4} y={y + 3} width={cw} height={chh} rx={7} fill={u("Face")} stroke={lost ? BAD : slip ? "#ffb547" : f.kind === "none" ? AMBER : u("Gold")} strokeWidth={1.5} strokeDasharray={f.kind === "none" ? "4 3" : undefined} />
            <text x={x + 10} y={y + 15} fontSize={11} fontWeight={800} fill="#a99cbf">
              {String(i + 1)}
            </text>
            {m > 1 ? (
              <text x={x + cw - 1} y={y + 15} textAnchor="end" fontSize={11} fontWeight={900} fill={m === 3 ? GOLD_TEXT : AMBER}>
                {`×${m}`}
              </text>
            ) : null}
            {c.items.map((it, j) => (
              <CardItem key={j} it={it} cx={x + 4 + mid(j)} cy={y + 5 + chh / 2} sz={wide ? Math.min(isz, slots[j]! + 1) : isz} slot={wide ? wide : cw / k - 4} narrow={wide > 0} uid={uid} />
            ))}
            {wrongPick !== undefined ? (
              <>
                <Obj i={wrongPick} ci={wrongPick} cx={x + 4 + isz2 / 2} cy={ry} sz={isz2} op={0.6} uid={uid} />
                <path d={`M${x + 4} ${ry + isz2 / 2 - 2}L${x + 4 + isz2} ${ry - isz2 / 2 + 2}`} stroke={BAD} strokeWidth={2.5} strokeLinecap="round" />
                <Obj i={f.ans} ci={f.ans} cx={x + 8 + isz2 * 1.5} cy={ry} sz={isz2} uid={uid} />
              </>
            ) : (
              <>
                <Obj i={f.ans} ci={f.ans} cx={x + 4 + isz2 / 2} cy={ry} sz={isz2} uid={uid} />
                {time !== null ? <path d={`M${x + 10 + isz2} ${ry}l3 3 6-7`} fill="none" stroke={OK} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" /> : null}
              </>
            )}
            <text x={x + gw - 4} y={ry + 4} textAnchor="end" fontSize={11} fontWeight={800} fill={time === null ? (r ? BAD : "#a99cbf") : slip ? "#ffb547" : time === fastest ? "#e2c07a" : "#d8dcef"}>
              {time !== null ? (time / 1000).toFixed(2) : r ? (r.timedOut ? (agreed ? "slow" : "time") : agreed ? (r.wrong.length ? "miss" : "–") : "out") : "–"}
            </text>
          </g>
        );
      })}
      <line x1={10} x2={w - 10} y1={h - keyH - 4} y2={h - keyH - 4} stroke="rgb(255 255 255 / 0.12)" />
      <rect x={10} y={ky - 7} width={20} height={13} rx={3} fill="none" stroke="#e2c07a" strokeWidth={1.5} />
      <text x={36} y={ky + 4} fontSize={11} fontWeight={700} fill="#c9cfe4">
        true colour
      </text>
      <rect x={w * 0.36} y={ky - 7} width={20} height={13} rx={3} fill="none" stroke={AMBER} strokeWidth={1.5} strokeDasharray="4 3" />
      <text x={w * 0.36 + 26} y={ky + 4} fontSize={11} fontWeight={700} fill="#c9cfe4">
        both missing
      </text>
      <text x={w - 10} y={ky + 4} textAnchor="end" fontSize={11} fontWeight={700} fill="#c9cfe4">
        {agreed ? "s to grab" : "×n streak, s to grab"}
      </text>
    </svg>
    </SignedSet.Provider>
  );
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "truecolours") return null;
  const r = replayFor(puzzle, myAnswer);
  const x3 = r.cards.filter((c) => c.mult === 3).length;
  const wrong = r.cards.reduce((a, c) => a + c.wrong.length, 0);
  const slow = r.strikes - wrong;
  const errors = [wrong && `${wrong} wrong`, slow && `${slow} too slow`].filter(Boolean).join(", ");
  const slips = r.cards.flatMap((c, i) => (c.wrong.length || c.timedOut ? [i + 1] : []));
  return (
    <div data-true-colours-reveal="" className="tc-reveal">
      <p className="tc-reveal-line">
        <span>{tcAgreed(puzzle) ? `${r.right} of ${TC_CARDS} right` : `Best streak ${r.bestStreak}${x3 ? ` · ×3 on ${x3} card${x3 === 1 ? "" : "s"}` : ""}`}</span>
        <span className="tc-reveal-slip">{tcAgreed(puzzle) ? errors : slips.length ? `${slips.length === 1 ? "Slip on card" : "Slips on cards"} ${slips.join(", ")}` : "No slips"}</span>
      </p>
      <TrueColoursRevealGrid puzzle={puzzle} replay={r} w={340} h={420} uid="tcr" />
    </div>
  );
}

const INTRO = dealTrueColours(TC_INTRO_SEED, "normal", TRUE_COLOURS_REV_MIX);

/** Both decisions, even when the moving demo is unavailable. */
export function TrueColoursIntroExample() {
  return (
    <div className="tc-intro">
      {(["true", "none"] as const).map((kind) => {
        const i = INTRO.cards.findIndex((_, j) => cardFacts(INTRO, j).kind === kind);
        const answer = cardFacts(INTRO, i).ans;
        const label = kind === "true" ? "Both match" : "Both missing";
        return (
          <div key={kind}>
            <TcStill items={INTRO.cards[i]!.items} n={trueColoursRule(INTRO).n} answer={answer} label={`${label}. Tap the ${TC_OBJECTS[answer]!.name}.`} />
            {label}
          </div>
        );
      })}
    </div>
  );
}

/** Stage 12's puzzle finish: cards right, from the stage's draft or the stored log (display only). */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "truecolours") return null;
  return count(replayFor(puzzle, answer).right, TC_CARDS, "cards right", { one: "card right" });
}

export const trueColoursPuzzle: PuzzleDefinition = {
  key: "truecolours",
  name: gameDisplayName("truecolours"),
  category: "speed",
  timeLimitMs: TC_TIME_MS,
  revealMs: 8000,
  // The room's deal is the server's (generate.server.ts); this one is the intro's fixed example.
  generate: () => ({ ...INTRO, type: "truecolours" }) satisfies TrueColoursPuzzleData,
  check: (answer, puzzle) => puzzle.type === "truecolours" && answer.startsWith(TC_LOG_PREFIX) && replayFor(puzzle, answer).finished,
  revealHeading: "Every card",
  introLine: (puzzle) => {
    if (puzzle.type !== "truecolours") return null;
    const L = TRUE_COLOURS_LEVEL_RULES[trueColoursLevelOf(puzzle)];
    return `${L.n} objects, ${(L.windowMs / 1000).toFixed(1)} s a card`;
  },
  IntroExample: TrueColoursIntroExample,
  Stage,
  Reveal,
  achieved,
  roundEnd: puzzleRoundEnd({
    // The finish rule read from the run's own replay (the server grades the same log). A round before trueColoursRev 2
    // waits for the server's verdict and keeps the table it was dealt with.
    outcome: ({ puzzle, answer }) => {
      if (puzzle.type !== "truecolours" || !tcAgreed(puzzle)) return null;
      const r = replayFor(puzzle, answer);
      if (r.finished) return { result: "win" };
      // The last card grabbed wrongly ends it; otherwise a card, or the round, ran out of time.
      return { result: "loss", cause: r.done && r.cards[TC_CARDS - 1]?.wrong.length ? "answer" : "clock" };
    },
    line: ({ correct, extra: { right, total, timeouts } }) =>
      typeof right !== "number" || typeof total !== "number"
        ? null
        : correct
          ? `${right} of ${total} cards right`
          : [`${right} of ${total} right`, timeouts ? `${timeouts} too slow` : ""].filter(Boolean).join(", "),
    finishMs: { win: 3_800, loss: 3_300 },
    Box: TcBox,
  }),
};
