/**
 * Ball Tracker's board (btRev 11 on; the signed December 2026 look): a red-brown walnut board in a bright brass frame,
 * twin brass rails on sleepers, navy enamel paddles with a cream arrow, numbered marbles waiting on the top rail and
 * glass cups on a shelf, drawn in SVG from the shared layout (src/lib/three/ballTrackBoard.ts). It is the board
 * everywhere: the live round, its finish, the reveal and the intro's still. Display only: nothing here grades.
 */
import { memo, useMemo, type CSSProperties, type ReactNode } from "react";

import { ColourMark } from "@/components/puzzles/ColourMark";
import type { BtlBoard } from "@/lib/duel/ballTrackLogic";
import { cubicPath, type BtBoardLayout, type BtBoardPose, type Pt } from "@/lib/three/ballTrackBoard";
import { useMoreContrast } from "@/lib/motion";
import { BT_ART, BT_CUP_COLOURS, BT_CUP_GLASS, BT_LINK_COLOURS, BT_MARBLE_EDGE } from "./art";

/** The lever's swing either side of straight down (the gallery's 0.62 rad). */
export const BT_LEVER_DEG = 35.5;

const f1 = (v: number) => v.toFixed(1);

function paddlePath(s: number): string {
  const p = (x: number, y: number) => `${f1(x * s)} ${f1(-y * s)}`;
  return `M${p(-0.17, 0.04)}Q${p(-0.17, 0.18)} ${p(0, 0.18)}Q${p(0.17, 0.18)} ${p(0.17, 0.04)}L${p(0.105, -0.47)}Q${p(0, -0.6)} ${p(-0.105, -0.47)}Z`;
}

function arrowPath(s: number): string {
  const pts: [number, number][] = [
    [-0.032, 0.03],
    [0.032, 0.03],
    [0.032, -0.2],
    [0.09, -0.2],
    [0, -0.42],
    [-0.09, -0.2],
    [-0.032, -0.2],
  ];
  return `M${pts.map(([x, y]) => `${f1(x * s)} ${f1(-y * s)}`).join("L")}Z`;
}

/** The lever's angle (SVG degrees, clockwise): side 0 points down-left, 1 down-right; `f` < 1 is a flip in progress. */
export function leverDeg(side: number, f: number): number {
  const to = side ? -BT_LEVER_DEG : BT_LEVER_DEG;
  const from = -to;
  return from + (to - from) * Math.max(0, Math.min(1, f));
}

/** Seeded grain lines for the walnut (the gallery's board texture, as SVG paths). */
function grain(w: number, h: number): { d: string; dark: boolean; o: number; wd: number }[] {
  let seed = 9;
  const r = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const out: { d: string; dark: boolean; o: number; wd: number }[] = [];
  const n = Math.round(w / 4);
  for (let i = 0; i < n; i++) {
    const x = r() * w;
    let d = "";
    for (let y = 0; y <= h + 12; y += 12) {
      const xx = x + Math.sin(y * 0.02 + i) * 2.4 + Math.sin(y * 0.09 + i * 2) * 0.7;
      d += `${y === 0 ? "M" : "L"}${f1(xx)} ${y}`;
    }
    out.push({ d, dark: r() < 0.5, o: 0.08 + r() * 0.18, wd: 0.4 + r() * 1.3 });
  }
  return out;
}

/** The frame's outline, grown by `by`: its top corners all but square and its foot's rounded; `foot` 0 stops it short of the foot. */
function frameShape(b: BtBoardLayout["frame"], by: number, r: number, foot = 1): string {
  const [x0, x1, y0, y1] = [b.x - by, b.x + b.w + by, b.y + 2 - Math.max(0, by - 1), b.y + b.h + by - (foot ? 0 : 2)];
  return `M${f1(x0 + 1.5)} ${f1(y0)}H${f1(x1 - 1.5)}Q${f1(x1)} ${f1(y0)} ${f1(x1)} ${f1(y0 + 1.5)}V${f1(y1 - r)}Q${f1(x1)} ${f1(y1)} ${f1(x1 - r)} ${f1(y1)}H${f1(x0 + r)}Q${f1(x0)} ${f1(y1)} ${f1(x0)} ${f1(y1 - r)}V${f1(y0 + 1.5)}Q${f1(x0)} ${f1(y0)} ${f1(x0 + 1.5)} ${f1(y0)}Z`;
}

/** The brass line round the frame's top and sides; its foot is the darker gold alone. */
function brassBand(b: BtBoardLayout["frame"], band: number): string {
  const [x0, x1, y0, y1] = [b.x + 1 + band / 2, b.x + b.w - 1 - band / 2, b.y + 2 + band / 2, b.y + b.h - 4];
  return `M${f1(x0)} ${f1(y1)}V${f1(y0)}H${f1(x1)}V${f1(y1)}`;
}

/** A linked pair's dashed line and its two nodes, beside the paddles (the signed look). */
function linkArt(l: BtBoardLayout, a: number, b: number): { d: string; nodes: [Pt, Pt] } {
  const s = l.s;
  const [p, q] = l.paddles[a]!.x <= l.paddles[b]!.x ? [l.paddles[a]!, l.paddles[b]!] : [l.paddles[b]!, l.paddles[a]!];
  const f = (v: Pt) => `${f1(v.x)} ${f1(v.y)}`;
  if (Math.abs(p.y - q.y) < 0.2 * s) {
    const n: [Pt, Pt] = [{ x: p.x + 0.26 * s, y: p.y - 0.27 * s }, { x: q.x - 0.26 * s, y: q.y - 0.27 * s }];
    const lift = Math.min(0.9 * s, (n[1].x - n[0].x) * 0.27);
    return { d: `M${f(n[0])}Q${f({ x: (n[0].x + n[1].x) / 2, y: n[0].y - lift })} ${f(n[1])}`, nodes: n };
  }
  const down = p.y < q.y ? 1 : -1;
  const n: [Pt, Pt] = [{ x: p.x + 0.26 * s, y: p.y + down * 0.24 * s }, { x: q.x - 0.26 * s, y: q.y - down * 0.26 * s }];
  const dx = n[1].x - n[0].x;
  const dy = n[1].y - n[0].y;
  // A flat board's line drops straighter and turns later.
  const flat = Math.max(0, Math.min(1, (1.83 - Math.abs(dy / dx)) / 0.63));
  const at = (x: number, y: number) => f({ x: n[0].x + x * dx, y: n[0].y + y * dy });
  return { d: `M${f(n[0])}C${at(-0.08 * flat, 0.53 + 0.22 * flat)} ${at(-0.07 + 0.05 * flat, 0.8 + 0.06 * flat)} ${f(n[1])}`, nodes: n };
}

/** The finish on the board: which cups light (all their marbles home), the rail and cup of the last drop. */
export interface BoardFinish {
  win: boolean;
  lit: readonly boolean[];
  /** A lit cup that holds a stray too: it sparks but its glass does not fill. */
  mixed: readonly boolean[];
  /** The last marble's rail and cup, or null when no Go was pressed. */
  last: { rail: string; cup: number } | null;
}

export interface BallTrackBoardProps {
  board: BtlBoard;
  layout: BtBoardLayout;
  pose: BtBoardPose;
  /** Tapping a paddle (absent: not tappable, e.g. while running, the reveal). */
  onTap?: ((i: number) => void) | undefined;
  /** After a miss: the cup the first wrong marble fell in, and that marble's place in the order. */
  stray?: { cup: number; marble: number } | null;
  /** The round's end (its parts are timed in balltrack.css). */
  finish?: BoardFinish | null;
  /** A unique id prefix for the gradients. */
  ids: string;
  children?: ReactNode;
}

/** Where the last marble falls from: just above its cup's rim. */
const dropFrom = (l: BtBoardLayout, cup: number) => l.cups[cup]!.rimY - 0.55 * l.s;

/** The finish's light over the board: rings over the last drop, a spark at every lit rim, then beams rising. */
function FinishLight({ layout: l, finish, ids }: { layout: BtBoardLayout; finish: BoardFinish; ids: string }) {
  const s = l.s;
  const { x, y, w, h } = l.inner;
  const last = finish.last ? l.cups[finish.last.cup]! : null;
  return (
    <>
      <defs>
        {BT_CUP_COLOURS.map((tint, k) => (
          <linearGradient key={k} id={`${ids}-beam${k}`} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor={tint} stopOpacity="0.95" />
            <stop offset="0.4" stopColor={tint} stopOpacity="0.5" />
            <stop offset="0.75" stopColor={tint} stopOpacity="0.24" />
            <stop offset="1" stopColor={tint} stopOpacity="0" />
          </linearGradient>
        ))}
      </defs>
      {last && finish.last ? (
        <g stroke={finish.last.cup === 1 ? BT_LINK_COLOURS[0] : BT_ART.frameEdge} fill="none" strokeWidth={1.8}>
          {[0, 1, 2].map((k) => (
            <ellipse key={k} className="la-fin bt-fin-ring" style={{ "--k": k } as CSSProperties} cx={last.x} cy={last.rimY - 9 - 18 * k} rx={22 + 7 * k} ry={5 + 2.2 * k} />
          ))}
        </g>
      ) : null}
      <g clipPath={`url(#${ids}-inner)`} className="bt-fin-light">
        {l.cups.map((c, k) => {
          if (!finish.lit[k]) return null;
          const top = y + 0.05 * h;
          const fan = (from: number, to: number, at = top) => `${f1(c.x)},${f1(c.rimY)} ${f1(from)},${f1(at)} ${f1(to)},${f1(at)}`;
          return (
            <g key={k} className="la-fin bt-fin-beams" style={{ transformOrigin: `${f1(c.x)}px ${f1(c.rimY)}px` }}>
              <circle cx={c.x} cy={c.rimY} r={1.3 * s} fill={`url(#${ids}-cg${k})`} opacity={0.4} />
              <polygon points={fan(x - 0.2 * w, x + 1.2 * w)} fill={`url(#${ids}-beam${k})`} opacity={0.45} />
              <polygon points={fan(c.x - 0.2 * w, c.x + 0.2 * w)} fill={`url(#${ids}-beam${k})`} opacity={0.2} />
              <polygon points={fan(c.x - 0.03 * w, c.x + 0.09 * w)} fill={`url(#${ids}-beam${k})`} opacity={0.45} />
            </g>
          );
        })}
      </g>
      {l.cups.map((c, k) =>
        finish.lit[k] ? (
          <g key={k} transform={`translate(${f1(c.x)} ${f1(c.rimY)})`}>
            <g className={`la-fin ${finish.last?.cup === k ? "bt-fin-late" : "bt-fin-now"}`}>
              <circle r={15} fill={`url(#${ids}-spark)`} />
              <path d={STAR} fill={BT_ART.spark} />
            </g>
          </g>
        ) : null,
      )}
      {finish.win ? null : <path d={frameShape(l.frame, 1, 9)} className="la-fin bt-fin-dim" fill={BT_ART.seam} />}
    </>
  );
}

/** A thin four-point spark, taller than wide. */
const STAR = "M0 -19Q0.9 -1.7 9 0Q0.9 1.7 0 19Q-0.9 1.7 -9 0Q-0.9 -1.7 0 -19Z";

interface FixedTrackProps {
  layout: BtBoardLayout;
  ids: string;
  marked: boolean;
  cupsLit: boolean;
  strayCup: number | undefined;
  finish: BoardFinish | null | undefined;
}

// Keep the grain and rail paths in place while the marbles roll.
const FixedTrack = memo(function FixedTrack({ layout: l, ids, marked, cupsLit, strayCup, finish }: FixedTrackProps) {
  const s = l.s;
  const grainLines = useMemo(() => grain(l.inner.w, l.inner.h), [l.inner.w, l.inner.h]);
  const g = (name: string) => `url(#${ids}-${name})`;
  const band = Math.max(2, 0.062 * s);
  const railW = (2 * 0.1 + 0.072) * s;
  const railGap = (2 * 0.1 - 0.072) * s;
  /** The cup's half-width at the foot of its enamel band. */
  const bandR = (c: BtBoardLayout["cups"][number]) => c.rimR + (c.footR - c.rimR) * ((0.122 * s) / (c.footY - c.rimY));
  const pegStep = l.inner.w / 16;
  const railOrder = [...l.rails].sort((a, b) => Number(a.key === l.bridge) - Number(b.key === l.bridge));
  return (
    <>
      <defs>
        <linearGradient id={`${ids}-walnut`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={BT_ART.walnutLit} />
          <stop offset="0.45" stopColor={BT_ART.walnut} />
          <stop offset="1" stopColor={BT_ART.walnutDeep} />
        </linearGradient>
        <radialGradient id={`${ids}-vignette`} cx="0.5" cy="0.42" r="0.76">
          <stop offset="0.36" stopColor={BT_ART.seam} stopOpacity="0" />
          <stop offset="1" stopColor={BT_ART.seam} stopOpacity="0.5" />
        </radialGradient>
        <linearGradient id={`${ids}-brass`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={BT_ART.brassLight} />
          <stop offset="0.5" stopColor={BT_ART.brass} />
          <stop offset="0.65" stopColor={BT_ART.brassWarm} />
          <stop offset="1" stopColor={BT_ART.brassDark} />
        </linearGradient>
        <linearGradient id={`${ids}-navy`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={BT_ART.navyLight} />
          <stop offset="0.55" stopColor={BT_ART.navy} />
          <stop offset="1" stopColor={BT_ART.navyDeep} />
        </linearGradient>
        <radialGradient id={`${ids}-glow`}>
          <stop offset="0" stopColor={BT_ART.arrowGlow} stopOpacity="0.8" />
          <stop offset="1" stopColor={BT_ART.arrowGlow} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${ids}-spark`}>
          <stop offset="0" stopColor={BT_ART.spark} stopOpacity="0.9" />
          <stop offset="1" stopColor={BT_ART.spark} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${ids}-tealglow`}>
          <stop offset="0" stopColor={BT_ART.teal} stopOpacity="0.55" />
          <stop offset="1" stopColor={BT_ART.teal} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${ids}-shine`}>
          <stop offset="0.52" stopColor={BT_ART.white} />
          <stop offset="1" stopColor={BT_ART.white} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${ids}-mouth`}>
          <stop offset="0" stopColor={BT_ART.frameSide} stopOpacity="0.36" />
          <stop offset="1" stopColor={BT_ART.frameSide} stopOpacity="0" />
        </radialGradient>
        {BT_CUP_COLOURS.map((c, k) => (
          <radialGradient key={`mb${k}`} id={`${ids}-marble${k}`} cx="0.42" cy="0.4" r="0.62">
            <stop offset="0.72" stopColor={c} />
            <stop offset="1" stopColor={BT_MARBLE_EDGE[k]} />
          </radialGradient>
        ))}
        {BT_CUP_GLASS.map(({ tint: c }, k) => (
          <radialGradient key={`c${k}`} id={`${ids}-cg${k}`}>
            <stop offset="0" stopColor={c} stopOpacity="0.85" />
            <stop offset="0.45" stopColor={c} stopOpacity="0.5" />
            <stop offset="1" stopColor={c} stopOpacity="0" />
          </radialGradient>
        ))}
        <clipPath id={`${ids}-feet`}>
          <rect x={l.frame.x} y={l.shelf.y} width={l.frame.w} height={l.frame.y + l.frame.h - l.shelf.y} />
        </clipPath>
        <clipPath id={`${ids}-inner`}>
          <rect x={l.inner.x} y={l.inner.y} width={l.inner.w} height={l.inner.h} />
        </clipPath>
      </defs>
      {/* The frame and the walnut board with its grain, seams and pegboard holes. */}
      <path d={frameShape(l.frame, 2.5, 10)} className="bt-frame-shade" fill={BT_ART.seam} />
      <path d={frameShape(l.frame, 1, 9)} fill={BT_ART.frameEdge} />
      <path d={frameShape(l.frame, 1, 9, 0)} fill={BT_ART.frameSide} />
      <path d={frameShape(l.frame, -1, 7)} fill={BT_ART.brassDark} />
      <path d={brassBand(l.frame, band)} fill="none" stroke={g("brass")} strokeWidth={band} />
      <g clipPath={`url(#${ids}-inner)`}>
        <rect x={l.inner.x} y={l.inner.y} width={l.inner.w} height={l.inner.h} fill={g("walnut")} />
        <g transform={`translate(${f1(l.inner.x)} ${f1(l.inner.y)})`}>
          {grainLines.map((ln, i) => (
            <path key={i} d={ln.d} stroke={ln.dark ? BT_ART.grainDark : BT_ART.grainLight} strokeOpacity={ln.o} strokeWidth={ln.wd} fill="none" />
          ))}
          {[1, 2, 3].map((k) => (
            <rect key={`seam${k}`} x={(l.inner.w * k) / 4 - 0.8} y={0} width={1.6} height={l.inner.h} fill={BT_ART.seam} opacity={0.5} />
          ))}
        </g>
        <pattern id={`${ids}-pegs`} x={l.inner.x + pegStep / 2} y={l.inner.y + pegStep / 2} width={pegStep} height={pegStep} patternUnits="userSpaceOnUse">
          <circle cx={0} cy={0} r={Math.max(1.2, pegStep * 0.07)} fill={BT_ART.seam} opacity={0.6} />
          <circle cx={0.4} cy={0.8} r={Math.max(1.2, pegStep * 0.07)} fill={BT_ART.white} opacity={0.06} />
        </pattern>
        <rect x={l.inner.x} y={l.inner.y} width={l.inner.w} height={l.inner.h} fill={`url(#${ids}-pegs)`} />
        <rect x={l.inner.x} y={l.inner.y} width={l.inner.w} height={l.inner.h} fill={g("vignette")} />
        {/* The shelf the cups stand on. */}
        <rect x={l.shelf.x} y={l.shelf.y} width={l.shelf.w} height={l.shelf.h} fill={BT_ART.shelf} />
        <rect x={l.shelf.x} y={l.shelf.y} width={l.shelf.w} height={Math.max(1.5, 0.04 * s)} fill={g("brass")} />
      </g>
      {/* Rails: a dark channel, sleepers, then twin brass rails (a wide brass stroke with the channel down its middle). */}
      {railOrder.map(({ key, curve }) => {
        const d = cubicPath(curve);
        const bridge = key === l.bridge;
        return (
          <g key={key} data-bt-rail={key}>
            {bridge ? <path d={d} stroke={BT_ART.seam} strokeOpacity={0.45} strokeWidth={railW + 0.16 * s} fill="none" transform={`translate(${f1(0.05 * s)} ${f1(0.08 * s)})`} /> : null}
            <path d={d} stroke={BT_ART.bed} strokeWidth={railW + 0.05 * s} fill="none" strokeLinecap="round" />
            <path d={d} stroke={BT_ART.sleeper} strokeWidth={railW + 0.08 * s} strokeDasharray={`${f1(0.045 * s)} ${f1(0.2 * s)}`} fill="none" />
            <path d={d} stroke={g("brass")} strokeWidth={railW} fill="none" strokeLinecap="round" />
            <path d={d} stroke={BT_ART.bed} strokeWidth={railGap} fill="none" strokeLinecap="round" />
          </g>
        );
      })}
      {/* The finish: the last drop's rail lights cream. */}
      {finish?.last ? <path d={cubicPath(l.rails.find((r) => r.key === finish.last!.rail)!.curve)} className="la-fin bt-fin-rail" stroke={BT_ART.spark} style={{ "--gap": f1(railGap) } as CSSProperties} fill="none" strokeLinecap="round" /> : null}
      {/* The finish: every cup's colour glows on the shelf at its feet, won or not. */}
      {finish
        ? l.cups.map((c, k) => (
            <g key={`feet${k}`} clipPath={`url(#${ids}-feet)`}>
              <ellipse className="la-fin bt-fin-now" cx={c.x} cy={c.footY} rx={c.rimR * 1.6} ry={c.rimR * 0.72} fill={g(`cg${k}`)} opacity={0.95} />
            </g>
          ))
        : null}
      {/* Cups: glass with an enamel foot and a brass rim. A lit cup fills with its colour. */}
      {l.cups.map((c, k) => {
        const col = BT_CUP_COLOURS[k]!;
        const lit = finish ? finish.lit[k]! : cupsLit;
        const late = finish?.last?.cup === k ? "bt-fin-late" : "bt-fin-now";
        const body = `M${f1(c.x - c.rimR)} ${f1(c.rimY)}L${f1(c.x + c.rimR)} ${f1(c.rimY)}L${f1(c.x + c.footR)} ${f1(c.footY)}L${f1(c.x - c.footR)} ${f1(c.footY)}Z`;
        return (
          <g key={`cup${k}`} data-bt-cup={k} data-bt-lit={lit || undefined}>
            {lit ? <circle className={`la-fin ${late}`} opacity={finish?.mixed[k] ? 0.45 : 1} cx={c.x} cy={(c.rimY + c.footY) / 2} r={c.rimR * 1.8} fill={g(`cg${k}`)} /> : null}
            <path d={body} fill={BT_CUP_GLASS[k]!.tint} fillOpacity={BT_CUP_GLASS[k]!.alpha} stroke={BT_CUP_GLASS[k]!.edge} strokeWidth={1.4} />
            {lit && !finish?.mixed[k] ? <path className={`la-fin ${late}`} d={body} fill={BT_CUP_GLASS[k]!.lit} fillOpacity={0.8} /> : null}
            {/* The enamel: a band under the rim, following the wall, and the foot. */}
            <path d={`M${f1(c.x - c.rimR)} ${f1(c.rimY)}H${f1(c.x + c.rimR)}L${f1(c.x + bandR(c))} ${f1(c.rimY + 0.122 * s)}H${f1(c.x - bandR(c))}Z`} fill={col} />
            <rect x={c.x - c.footR - 0.5} y={c.footY - 0.105 * s} width={c.footR * 2 + 1} height={0.105 * s} rx={0.02 * s} fill={col} />
            <path d={`M${f1(c.x - 0.27 * s)} ${f1(c.rimY + 0.16 * s)}L${f1(c.x - 0.237 * s)} ${f1(c.footY - 0.16 * s)}`} stroke={BT_ART.white} strokeOpacity={0.42} strokeWidth={Math.max(1.5, 0.042 * s)} strokeLinecap="round" />
            <ellipse cx={c.x} cy={c.rimY} rx={c.rimR} ry={Math.max(2.5, 0.062 * s)} fill="none" stroke={g("brass")} strokeWidth={Math.max(2, 0.047 * s)} />
            <circle cx={c.x} cy={c.rimY} r={0.3 * s} fill={g("mouth")} />
            {marked ? <ColourMark of={k} x={c.x} y={(c.rimY + c.footY) / 2 + 0.06 * s} size={c.footR * 0.95} /> : null}
            {strayCup === k ? <ellipse cx={c.x} cy={c.rimY} rx={c.rimR + 0.07 * s} ry={Math.max(2.5, 0.075 * s) + 0.07 * s} fill="none" stroke={BT_ART.stray} strokeWidth={Math.max(2.5, 0.07 * s)} data-bt-stray="" /> : null}
          </g>
        );
      })}
    </>
  );
});

interface PaddleProps {
  layout: BtBoardLayout;
  ids: string;
  index: number;
  side: number;
  flip: number;
  changed: boolean;
  flipped: boolean;
  arrow: string;
  paddle: string;
}

// A flip animates just the paddles it reaches. The others keep their brasswork and highlights.
const Paddle = memo(function Paddle({ layout: l, ids, index: i, side, flip: f, changed, flipped, arrow, paddle }: PaddleProps) {
  const p = l.paddles[i]!;
  const s = l.s;
  const out = l.outlet(i, side);
  const g = (name: string) => `url(#${ids}-${name})`;
  return (
    <g data-bt-paddle={i} data-bt-side={side}>
      {f >= 1 ? <circle cx={out.x} cy={out.y} r={0.3 * s} fill={g("glow")} /> : null}
      {flipped ? <circle cx={p.x} cy={p.y} r={0.6 * s} fill={g("tealglow")} /> : null}
      <circle cx={p.x} cy={p.y} r={0.35 * s} fill={BT_ART.plate} />
      <circle cx={p.x} cy={p.y} r={0.34 * s} fill="none" stroke={g("brass")} strokeWidth={Math.max(2, 0.07 * s)} />
      <g transform={`translate(${f1(p.x)} ${f1(p.y)}) rotate(${leverDeg(side, f).toFixed(2)})`}>
        <path d={paddle} fill={g("brass")} transform="scale(1.1 1.05)" />
        <path d={paddle} fill={g("navy")} />
        <path d={arrow} fill={BT_ART.arrow} />
      </g>
      <circle cx={p.x} cy={p.y} r={0.1 * s} fill={BT_ART.brass} />
      <circle cx={p.x - 0.03 * s} cy={p.y - 0.035 * s} r={0.045 * s} fill={BT_ART.brassLight} />
      {changed ? <circle cx={p.x} cy={p.y} r={0.43 * s} fill="none" stroke={BT_ART.teal} strokeWidth={Math.max(2.5, 0.08 * s)} /> : null}
    </g>
  );
});

function BallTrackBoardImpl({ board, layout: l, pose, onTap, stray, finish, ids, children }: BallTrackBoardProps) {
  const s = l.s;
  const marked = useMoreContrast();
  const paddle = useMemo(() => paddlePath(s), [s]);
  const arrow = useMemo(() => arrowPath(s), [s]);
  const g = (name: string) => `url(#${ids}-${name})`;
  // The numbers need room for their 8 px discs: a small still (the intro, a card) leaves them out.
  const showOrder = l.queue.length < 2 || Math.abs(l.queue[0]!.x - l.queue[1]!.x) >= 15;
  const style: CSSProperties = { position: "absolute", inset: 0, width: l.width, height: l.height, overflow: "visible" };
  return (
    <div className="bt-board" data-bt-board="" style={{ position: "relative", width: l.width, height: l.height }}>
      <svg width={l.width} height={l.height} viewBox={`0 0 ${f1(l.width)} ${f1(l.height)}`} style={style} aria-hidden="true">
        <FixedTrack layout={l} ids={ids} marked={marked} cupsLit={pose.cupsLit} strayCup={stray?.cup} finish={finish} />
        {l.paddles.map((_, i) => (
          <Paddle
            key={i}
            layout={l}
            ids={ids}
            index={i}
            side={pose.sides[i] ?? 0}
            flip={pose.flip[i] ?? 1}
            changed={!!pose.changed[i]}
            flipped={!!pose.flipped[i]}
            arrow={arrow}
            paddle={paddle}
          />
        ))}
        {/* Linked pairs: a dashed line between two nodes beside the paddles, a colour a pair. */}
        {board.links.map(([a, b], j) => {
          const { d, nodes } = linkArt(l, a, b);
          const col = BT_LINK_COLOURS[j % BT_LINK_COLOURS.length]!;
          return (
            <g key={`link${j}`} data-bt-link={j}>
              <path d={d} stroke={BT_ART.plate} strokeOpacity={0.75} strokeWidth={4.5} fill="none" />
              <path d={d} stroke={col} strokeWidth={2.2} strokeDasharray="8 3" fill="none" />
              {nodes.map((p, k) => (
                <g key={k}>
                  <circle cx={p.x} cy={p.y} r={8} fill={col} stroke={BT_ART.plate} strokeWidth={1.6} />
                  <circle cx={p.x - 2} cy={p.y - 2.6} r={2} fill={BT_ART.white} opacity={0.7} />
                </g>
              ))}
            </g>
          );
        })}
        {/* Marbles: the numbered queue on the top rail, the one rolling, those home in their cups. */}
        {pose.marbles.map((m, k) => (
          <g key={`m${k}`} transform={`translate(${f1(m.at.x)} ${f1(m.at.y)})`}>
            <g className={finish?.last && k === pose.marbles.length - 1 ? "la-fin bt-fin-drop" : undefined} style={finish?.last ? ({ "--drop": `${f1(dropFrom(l, finish.last.cup) - m.at.y)}px` } as CSSProperties) : undefined}>
              <circle r={m.r} fill={g(`marble${m.colour}`)} />
              <circle cx={-m.r * 0.29} cy={-m.r * 0.33} r={m.r * 0.31} fill={g("shine")} />
              {marked ? <ColourMark of={m.colour} size={m.r * 1.15} /> : null}
              {m.order !== undefined && finish && !finish.last ? <circle r={m.r + 0.3} fill={BT_ART.badge} className="la-fin bt-fin-out" style={{ "--k": m.order } as CSSProperties} /> : null}
            </g>
            {m.order !== undefined && showOrder ? (
              <g transform="translate(0 19.5)">
                <circle r={8.2} fill={stray?.marble === m.order ? BT_ART.stray : BT_ART.badge} />
                <text y={4.2} textAnchor="middle" className="bt-order" fill={stray?.marble === m.order ? BT_ART.badge : BT_ART.white}>
                  {m.order}
                </text>
              </g>
            ) : null}
          </g>
        ))}
        {finish ? <FinishLight layout={l} finish={finish} ids={ids} /> : null}
      </svg>
      {/* The paddles' buttons: one 44 px (or larger) round target over each paddle, in both views. */}
      {l.paddles.map((p, i) => (
        <button
          key={`b${i}`}
          type="button"
          className="bt-paddle-target"
          data-bt-target={i}
          aria-label={`Paddle ${i + 1}, sends the next marble ${pose.sides[i] ? "right" : "left"}${pose.changed[i] ? ", changed" : ""}`}
          aria-pressed={pose.changed[i] ? true : undefined}
          disabled={!onTap}
          onClick={onTap ? () => onTap(i) : undefined}
          style={{ position: "absolute", left: p.x - l.touchR, top: p.y - l.touchR, width: l.touchR * 2, height: l.touchR * 2 }}
        />
      ))}
      {children}
    </div>
  );
}

export const BallTrackBoard = memo(BallTrackBoardImpl);
