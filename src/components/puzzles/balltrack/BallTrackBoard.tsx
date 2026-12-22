/**
 * Ball Tracker's board in 2D (btRev 11, comebacks build 2, 18 Dec 2026): the signed-off gallery's walnut board in a brass
 * frame, twin brass rails on sleepers, navy enamel paddles with a lit cream arrow, glass marbles and deep glass cups on a
 * walnut shelf, drawn in SVG from the shared layout (src/lib/three/ballTrackBoard.ts). It is the board everywhere the 3D
 * view is not (reduced motion, Battery saver, the low-end step-down, no WebGL, the reveal, an intro), and its paddle
 * buttons take every tap in both views. Display only: nothing here grades.
 */
import { memo, useMemo, type CSSProperties, type ReactNode } from "react";

import type { BtlBoard } from "@/lib/duel/ballTrackLogic";
import { cubicPath, type BtBoardLayout, type BtBoardPose, type Pt } from "@/lib/three/ballTrackBoard";
import { BT_ART, BT_CUP_COLOURS } from "./art";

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

export interface BoardTag {
  at: Pt;
  text: ReactNode;
  tone?: "teal" | "red" | "plain";
}

export interface BallTrackBoardProps {
  board: BtlBoard;
  layout: BtBoardLayout;
  pose: BtBoardPose;
  /** The 3D view is drawing: the art steps aside (the buttons and tags stay). */
  artHidden?: boolean;
  /** Tapping a paddle (absent: not tappable, e.g. while running, the reveal). */
  onTap?: ((i: number) => void) | undefined;
  tags?: BoardTag[];
  /** A unique id prefix for the gradients. */
  ids: string;
  children?: ReactNode;
}

function BallTrackBoardImpl({ board, layout: l, pose, artHidden, onTap, tags, ids, children }: BallTrackBoardProps) {
  const s = l.s;
  const grainLines = useMemo(() => grain(l.inner.w, l.inner.h), [l.inner.w, l.inner.h]);
  const paddle = useMemo(() => paddlePath(s), [s]);
  const arrow = useMemo(() => arrowPath(s), [s]);
  const g = (name: string) => `url(#${ids}-${name})`;
  const railW = (2 * 0.1 + 0.072) * s;
  const railGap = (2 * 0.1 - 0.072) * s;
  const pegStep = l.inner.w / 16;
  const style: CSSProperties = { position: "absolute", inset: 0, width: l.width, height: l.height, overflow: "visible" };
  const railOrder = [...l.rails].sort((a, b) => Number(a.key === l.bridge) - Number(b.key === l.bridge));
  return (
    <div className="bt-board" data-bt-board="" style={{ position: "relative", width: l.width, height: l.height }}>
      <svg width={l.width} height={l.height} viewBox={`0 0 ${f1(l.width)} ${f1(l.height)}`} style={{ ...style, visibility: artHidden ? "hidden" : undefined }} aria-hidden="true">
        <defs>
          <linearGradient id={`${ids}-walnut`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={BT_ART.grainLight} />
            <stop offset="0.45" stopColor={BT_ART.walnut} />
            <stop offset="1" stopColor={BT_ART.walnutDeep} />
          </linearGradient>
          <radialGradient id={`${ids}-vignette`} cx="0.5" cy="0.45" r="0.75">
            <stop offset="0.4" stopColor={BT_ART.seam} stopOpacity="0" />
            <stop offset="1" stopColor={BT_ART.seam} stopOpacity="0.5" />
          </radialGradient>
          <linearGradient id={`${ids}-brass`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={BT_ART.brassLight} />
            <stop offset="0.5" stopColor={BT_ART.brass} />
            <stop offset="1" stopColor={BT_ART.brassDark} />
          </linearGradient>
          <linearGradient id={`${ids}-navy`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={BT_ART.navyLight} />
            <stop offset="0.55" stopColor={BT_ART.navy} />
            <stop offset="1" stopColor={BT_ART.plate} />
          </linearGradient>
          <radialGradient id={`${ids}-glow`}>
            <stop offset="0" stopColor={BT_ART.arrowGlow} stopOpacity="0.8" />
            <stop offset="1" stopColor={BT_ART.arrowGlow} stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${ids}-tealglow`}>
            <stop offset="0" stopColor={BT_ART.teal} stopOpacity="0.55" />
            <stop offset="1" stopColor={BT_ART.teal} stopOpacity="0" />
          </radialGradient>
          {BT_CUP_COLOURS.map((c, k) => (
            <radialGradient key={`m${k}`} id={`${ids}-m${k}`} cx="0.36" cy="0.32" r="0.75">
              <stop offset="0" stopColor={BT_ART.white} />
              <stop offset="0.22" stopColor={c} stopOpacity="0.95" />
              <stop offset="0.8" stopColor={c} />
              <stop offset="1" stopColor={BT_ART.seam} stopOpacity="0.85" />
            </radialGradient>
          ))}
          {BT_CUP_COLOURS.map((c, k) => (
            <radialGradient key={`c${k}`} id={`${ids}-cg${k}`}>
              <stop offset="0" stopColor={c} stopOpacity="0.75" />
              <stop offset="1" stopColor={c} stopOpacity="0" />
            </radialGradient>
          ))}
          <clipPath id={`${ids}-inner`}>
            <rect x={l.inner.x} y={l.inner.y} width={l.inner.w} height={l.inner.h} />
          </clipPath>
        </defs>
        {/* The frame and the walnut board with its grain, seams and pegboard holes. */}
        <rect x={l.frame.x} y={l.frame.y} width={l.frame.w} height={l.frame.h} rx={3} fill={BT_ART.brassDark} />
        <rect x={l.frame.x + 1.5} y={l.frame.y + 1.5} width={l.frame.w - 3} height={l.frame.h - 3} rx={2} fill="none" stroke={g("brass")} strokeWidth={Math.max(2, 0.1 * s)} />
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
              <path d={d} stroke={BT_ART.brassDark} strokeWidth={railW + 0.08 * s} strokeDasharray={`${f1(0.045 * s)} ${f1(0.2 * s)}`} fill="none" />
              <path d={d} stroke={g("brass")} strokeWidth={railW} fill="none" strokeLinecap="round" />
              <path d={d} stroke={BT_ART.bed} strokeWidth={railGap} fill="none" strokeLinecap="round" />
            </g>
          );
        })}
        {/* Linked pairs: an arched brass rod between the hubs. */}
        {l.rods.map((rod, j) => (
          <path key={`rod${j}`} d={cubicPath(rod)} stroke={g("brass")} strokeWidth={Math.max(2.5, 0.09 * s)} fill="none" strokeLinecap="round" />
        ))}
        {/* Cups: deep glass with an enamel band, a brass rim and a foot. */}
        {l.cups.map((c, k) => {
          const col = BT_CUP_COLOURS[k]!;
          const bandH = 0.12 * s;
          return (
            <g key={`cup${k}`} data-bt-cup={k}>
              {pose.cupsLit ? <circle cx={c.x} cy={(c.rimY + c.footY) / 2} r={c.rimR * 2} fill={g(`cg${k}`)} /> : null}
              <path d={`M${f1(c.x - c.rimR)} ${f1(c.rimY)}L${f1(c.x + c.rimR)} ${f1(c.rimY)}L${f1(c.x + c.footR)} ${f1(c.footY)}L${f1(c.x - c.footR)} ${f1(c.footY)}Z`} fill={col} fillOpacity={pose.cupsLit ? 0.42 : 0.26} stroke={col} strokeOpacity={0.7} strokeWidth={1} />
              <rect x={c.x - c.rimR} y={c.rimY} width={c.rimR * 2} height={bandH} fill={col} opacity={0.9} />
              <rect x={c.x - c.footR} y={c.footY - 0.1 * s} width={c.footR * 2} height={0.1 * s} rx={2} fill={col} />
              <ellipse cx={c.x} cy={c.rimY} rx={c.rimR} ry={Math.max(2, 0.06 * s)} fill="none" stroke={g("brass")} strokeWidth={Math.max(1.6, 0.05 * s)} />
              <path d={`M${f1(c.x - c.rimR * 0.62)} ${f1(c.rimY + bandH + 2)}L${f1(c.x - c.footR * 0.66)} ${f1(c.footY - 0.14 * s)}`} stroke={BT_ART.white} strokeOpacity={0.35} strokeWidth={Math.max(1.5, 0.04 * s)} strokeLinecap="round" />
            </g>
          );
        })}
        {/* Paddles: plate, brass bezel, the lever (brass back, navy body, cream arrow), hub; teal when changed or flipped. */}
        {l.paddles.map((p, i) => {
          const side = pose.sides[i] ?? 0;
          const f = pose.flip[i] ?? 1;
          const out = l.outlet(i, side);
          return (
            <g key={`p${i}`} data-bt-paddle={i} data-bt-side={side}>
              {f >= 1 ? <circle cx={out.x} cy={out.y} r={0.3 * s} fill={g("glow")} /> : null}
              {pose.flipped[i] ? <circle cx={p.x} cy={p.y} r={0.6 * s} fill={g("tealglow")} /> : null}
              <circle cx={p.x} cy={p.y} r={0.35 * s} fill={BT_ART.plate} />
              <circle cx={p.x} cy={p.y} r={0.34 * s} fill="none" stroke={g("brass")} strokeWidth={Math.max(2, 0.07 * s)} />
              <g transform={`translate(${f1(p.x)} ${f1(p.y)}) rotate(${leverDeg(side, f).toFixed(2)})`}>
                <path d={paddle} fill={g("brass")} transform="scale(1.12 1.08)" />
                <path d={paddle} fill={g("navy")} />
                <path d={arrow} fill={BT_ART.arrow} />
              </g>
              <circle cx={p.x} cy={p.y} r={0.1 * s} fill={g("brass")} />
              <circle cx={p.x - 0.025 * s} cy={p.y - 0.03 * s} r={0.04 * s} fill={BT_ART.brassLight} />
              {pose.changed[i] ? <circle cx={p.x} cy={p.y} r={0.43 * s} fill="none" stroke={BT_ART.teal} strokeWidth={Math.max(2.5, 0.08 * s)} /> : null}
            </g>
          );
        })}
        {/* Glass marbles: the queue on the top rail, the one rolling, those home in their cups. */}
        {pose.marbles.map((m, k) => (
          <g key={`m${k}`} transform={`translate(${f1(m.at.x)} ${f1(m.at.y)})`}>
            <circle r={m.r} fill={g(`m${m.colour}`)} />
            <ellipse rx={m.r * 0.62} ry={m.r * 0.18} transform={`rotate(${((m.spin * 180) / Math.PI).toFixed(1)})`} fill={BT_CUP_COLOURS[m.colour]} opacity={0.9} />
            <circle cx={-m.r * 0.32} cy={-m.r * 0.36} r={m.r * 0.22} fill={BT_ART.white} opacity={0.75} />
          </g>
        ))}
        {pose.dim > 0 ? <rect x={l.frame.x} y={l.frame.y} width={l.frame.w} height={l.frame.h} fill={BT_ART.seam} opacity={0.42 * pose.dim} /> : null}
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
      {tags?.map((t, k) => (
        <span key={`t${k}`} className="bt-tag" data-tone={t.tone ?? "plain"} style={{ left: t.at.x, top: t.at.y }}>
          {t.text}
        </span>
      ))}
      {children}
    </div>
  );
}

export const BallTrackBoard = memo(BallTrackBoardImpl);
