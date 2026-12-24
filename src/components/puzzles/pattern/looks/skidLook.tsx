/**
 * Skid as signed (December 2026, docs/build-dec-2026/): the rink edge to edge with plain steel blocks, and its two
 * finishes. Display only: where the ball is, what broke and what fell are the stage's own replay. slideRev 6 rounds use
 * it; older stamps keep iceSlideBoard.tsx.
 */
import { memo, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";

import type { IceBallFx } from "@/components/puzzles/pattern/iceSlideBoard";
import type { SlidePuzzleData } from "@/lib/duel/types";
import { squareBoard } from "@/lib/gameFrame/placement";

import type { FinishClock } from "./lookKit";
import { SkidBall, SkidExit, SkidIce } from "./skidArt";
import "./skid.css";

export const SKID_FINISH_MS = { win: 3600, loss: 3400 } as const;

/** One slide still standing: where it began and the squares it crossed. */
export interface SkidRun {
  from: number;
  path: readonly number[];
}

/** The rink in a `w` × `h` space: Easy's squares stay square; the bigger rinks fill the height, as signed. */
export function skidSize(cols: number, rows: number, w: number, h: number): { w: number; h: number } {
  if (cols < 11) {
    const board = squareBoard(cols, rows, { width: w, height: h }, Infinity);
    return { w: board.width, h: board.height };
  }
  const cw = Math.min(w / cols, h / rows / 0.9);
  return { w: Math.floor(cw * cols), h: Math.floor(Math.min(h, cw * 1.85 * rows)) };
}

const rnd = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

interface Crack {
  d: string;
  twigs: string;
  x: number;
  y: number;
  /** When it runs, as shares of the whole route. */
  from: number;
  to: number;
}

/** The gold cracks: every slide from the exit back to the start, broken where the ball went through a portal. */
function cracksOf(runs: readonly SkidRun[], cols: number, cw: number, ch: number): Crack[] {
  const at = (c: number) => ({ x: (c % cols) * cw + cw / 2, y: Math.floor(c / cols) * ch + ch / 2 });
  const lines: number[][] = [];
  for (const run of [...runs].reverse()) {
    let line: number[] = [];
    let last = -1;
    for (const c of [run.from, ...run.path].reverse()) {
      const near = last < 0 || Math.abs((c % cols) - (last % cols)) + Math.abs(Math.floor(c / cols) - Math.floor(last / cols)) === 1;
      if (!near) {
        lines.push(line);
        line = [];
      }
      line.push(c);
      last = c;
    }
    lines.push(line);
  }
  const all = Math.max(1, lines.reduce((n, l) => n + l.length, 0));
  let done = 0;
  return lines.map((line, k) => {
    const start = at(line[0]!);
    let d = `M${start.x.toFixed(1)} ${start.y.toFixed(1)}`, twigs = "";
    for (let i = 1; i < line.length; i++) {
      const a = at(line[i - 1]!), b = at(line[i]!), across = a.y === b.y, small = Math.min(cw, ch);
      for (const [j, t] of [0.25, 0.5, 0.75, 1].entries()) {
        const side = (j % 2 ? 1 : -1) * small * (0.05 + 0.1 * rnd(k * 31 + i * 7 + j)), end = t === 1 && i === line.length - 1;
        const x = a.x + (b.x - a.x) * t + (across || end ? 0 : side), y = a.y + (b.y - a.y) * t + (across && !end ? side : 0);
        d += `L${x.toFixed(1)} ${y.toFixed(1)}`;
        if (j === 1 && rnd(k * 17 + i) > 0.45) twigs += `M${x.toFixed(1)} ${y.toFixed(1)}l${(small * 0.2).toFixed(1)} ${((rnd(i + k) > 0.5 ? 1 : -1) * small * 0.16).toFixed(1)}l${(small * 0.16).toFixed(1)} ${(small * 0.05).toFixed(1)}`;
      }
    }
    // The splinters where a slide stopped.
    for (let i = 0; i < 6; i++) {
      const turn = (i * 60 + 40 * rnd(k * 5 + i)) * (Math.PI / 180), long = Math.min(cw, ch) * (0.42 + 0.3 * rnd(k * 3 + i));
      twigs += `M${start.x.toFixed(1)} ${start.y.toFixed(1)}l${(Math.cos(turn) * long * 0.55).toFixed(1)} ${(Math.sin(turn) * long * 0.45).toFixed(1)}l${(Math.cos(turn + 0.5) * long * 0.5).toFixed(1)} ${(Math.sin(turn + 0.5) * long * 0.5).toFixed(1)}`;
    }
    const from = done / all;
    done += line.length;
    return { d, twigs, x: start.x, y: start.y, from, to: done / all };
  });
}

const RACE = { from: 330, ms: 2150 };

const WinArt = memo(function WinArt({ id, cracks, ex, ey, s, w, h }: { id: string; cracks: Crack[]; ex: number; ey: number; s: number; w: number; h: number }) {
  return (
    <>
      <rect data-fx="" className="skid-pale" width={w} height={h} rx="5" fill="#f0fbff" />
      <g strokeLinecap="round" strokeLinejoin="round" className="skid-cracks" data-fx="">
        {cracks.map((c, i) => {
          const fx = { "--fx-at": `${Math.round(RACE.from + c.from * RACE.ms)}ms`, animationDuration: `${Math.max(90, Math.round((c.to - c.from) * RACE.ms))}ms` } as CSSProperties;
          return (
            <g key={i}>
              {[["#ffb300", 12, 0.2], ["#ffbe14", 8, 0.32], ["#e8960a", 4.6, 1], ["#ffd23c", 3, 1], ["#fffbd8", 1.2, 1]].map(([ink, wide, see]) => (
                <path key={ink} data-fx="" className="skid-crack" pathLength={1} d={c.d} stroke={ink as string} strokeWidth={wide as number} strokeOpacity={see as number} style={fx} />
              ))}
              <g data-fx="" className="skid-twigs" style={fx}>
                <circle cx={c.x} cy={c.y} r={s * 0.4} fill={`url(#${id}-spot)`} />
                <path d={c.twigs} stroke="#e8960a" strokeWidth="3" />
                <path d={c.twigs} stroke="#ffe45e" strokeWidth="1.700" />
              </g>
            </g>
          );
        })}
      </g>
      <g transform={`translate(${ex} ${ey})`}>
        <g data-fx="" className="skid-star">
          <circle r={s * 1.9} fill={`url(#${id}-flash)`} />
          {Array.from({ length: 14 }, (_, i) => <path key={i} d={`M${-s * 0.09} 0L0 ${-s * (i % 2 ? 1.15 : 1.85)} ${s * 0.09} 0Z`} transform={`rotate(${i * 25.7 + 6})`} fill={i % 3 ? "#ffdf4d" : "#fff6b8"} stroke="#f0ab14" strokeWidth="0.700" />)}
        </g>
        <g data-fx="" className="skid-arcs" stroke="#fff7c8" strokeWidth="2" fill="none">
          <path d={`M${-s * 1.15} ${-s * 0.2}A${s * 1.17} ${s * 1.17} 0 0 1 ${s * 1.15} ${-s * 0.2}`} />
          <path d={`M${-s * 1.5} ${-s * 0.5}A${s * 1.6} ${s * 1.6} 0 0 1 ${s * 1.5} ${-s * 0.5}`} />
        </g>
        {[-80, -52, -24, 8, 34, 60, 84].map((turn, i) => (
          <g key={turn} transform={`rotate(${turn})`}>
            <path data-fx="" className="skid-shard" d={`M0 ${-s * 0.2}L${s * 0.13} ${s * 0.12}H${-s * 0.13}Z`} fill="#fffdf0" stroke="#f1a02a" strokeWidth="1.300" style={{ "--out": `${-s * (1.9 + (i % 3) * 0.45)}px`, "--fx-at": `${560 + (i % 3) * 70}ms` } as CSSProperties} />
          </g>
        ))}
      </g>
    </>
  );
});

function LossArt({ id, ex, ey, s, w, h }: { id: string; ex: number; ey: number; s: number; w: number; h: number }) {
  // The light and the rings open towards the middle of the rink.
  const turn = (Math.atan2(h / 2 - ey, w / 2 - ex) * 180) / Math.PI + 90;
  const long = Math.hypot(w, h);
  return (
    <>
      <rect data-fx="" className="skid-dusk" x="-3" y="-3" width={w + 6} height={h + 6} rx="5" fill={`url(#${id}-dusk)`} />
      <g data-fx="" className="skid-rays" clipPath={`url(#${id}-rink)`}><g transform={`translate(${ex} ${ey}) rotate(${turn.toFixed(1)})`}>
        {[[-52, 6], [-52, 3], [-29, 9], [-29, 6], [-29, 3], [-7, 7], [-7, 3.5], [15, 10], [15, 6.5], [15, 3], [39, 6], [39, 3]].map(([a, b]) => (
          <path key={`${a}${b}`} d={`M0 0L${(Math.sin(((a! - b!) * Math.PI) / 180) * long).toFixed(0)} ${(-Math.cos(((a! - b!) * Math.PI) / 180) * long).toFixed(0)}L${(Math.sin(((a! + b!) * Math.PI) / 180) * long).toFixed(0)} ${(-Math.cos(((a! + b!) * Math.PI) / 180) * long).toFixed(0)}Z`} fill={`url(#${id}-ray)`} />
        ))}
      </g></g>
      <g transform={`translate(${ex} ${ey})`}>
        <circle data-fx="" className="skid-lamp" r={s * 1.5} fill={`url(#${id}-lamp)`} />
        <SkidExit id={id} r={s * 0.485} />
        <circle data-fx="" className="skid-hot" r={s * 0.5} fill="#fff3cf" />
        <g transform={`rotate(${turn.toFixed(1)})`} stroke="#ffd98c" fill="none" strokeLinecap="round">
          {[1.05, 2, 2.95].map((k, i) => (
            <path key={k} data-fx="" className="skid-ring" strokeWidth={2.6} d={`M${(-s * k * 0.97).toFixed(1)} ${(-s * k * 0.26).toFixed(1)}A${(s * k).toFixed(1)} ${(s * k).toFixed(1)} 0 0 1 ${(s * k * 0.97).toFixed(1)} ${(-s * k * 0.26).toFixed(1)}`} style={{ "--fx-at": `${250 + i * 130}ms` } as CSSProperties} />
          ))}
        </g>
      </g>
    </>
  );
}

export interface SkidBoardProps {
  w: number;
  h: number;
  data: SlidePuzzleData;
  cols: number;
  rows: number;
  /** Which thin ice has broken (bit i = `data.thin[i]`), and which only just did. */
  broken?: number;
  fresh?: number;
  /** The ball's square; `jump`: it is put there, not slid (a portal, a new start). */
  ball: number;
  jump?: boolean | undefined;
  sliding?: boolean | undefined;
  ballFx?: IceBallFx | null | undefined;
  /** The portal pair the ball is passing through, and a ball falling in (its square). */
  flare?: number | null | undefined;
  fall?: { cell: number; key: number } | null | undefined;
  trail?: readonly number[] | undefined;
  /** The reveal: a route drawn on the ice, and where the ball fell. */
  route?: readonly number[] | undefined;
  fallen?: readonly number[] | undefined;
  clock?: FinishClock | null | undefined;
  runs?: readonly SkidRun[] | undefined;
  children?: ReactNode;
}

const BUMP: Record<string, [number, number]> = { U: [0, -3], D: [0, 3], L: [-3, 0], R: [3, 0] };

export function SkidBoard({ w, h, data, cols, rows, broken = 0, fresh = 0, ball, jump, sliding, ballFx, flare, fall, trail, route, fallen, clock, runs, children }: SkidBoardProps) {
  const id = useId().replace(/[^A-Za-z0-9_-]/g, "");
  const cw = w / cols, ch = h / rows, s = Math.min(cw, ch), r = Math.min(cw * 0.6, ch * 0.49);
  const at = (c: number) => ({ x: (c % cols) * cw + cw / 2, y: Math.floor(c / cols) * ch + ch / 2 });
  const line = (cells: readonly number[]) => cells.map((c, i) => `${i && near(cells[i - 1]!, c, cols) ? "L" : "M"}${at(c).x.toFixed(1)} ${at(c).y.toFixed(1)}`).join("");
  const thinList = useMemo(() => data.thin ?? [], [data]), gone = useMemo(() => thinList.filter((_, i) => broken & (1 << i)), [thinList, broken]);
  const whole = useMemo(() => thinList.filter((_, i) => !(broken & (1 << i))), [thinList, broken]);
  const won = clock?.outcome.result === "win", lost = clock?.outcome.result === "loss";
  const cracks = useMemo(() => (won && runs ? cracksOf(runs, cols, cw, ch) : []), [won, runs, cols, cw, ch]);
  const e = at(data.exit), b = at(ball), bump = ballFx?.kind === "bump" && ballFx.dir ? BUMP[ballFx.dir] : null;
  return (
    <div className="skid-board" data-skid-board="" data-skid-grid={`${cols}x${rows}`} data-ending={clock?.outcome.result} style={{ width: w, height: h, "--row": `${data.exit < cols ? -ch : ch}px` /* the win's hop: up the rink, or down it from the top row */, "--in": `${Math.max(0, r * 1.95 - e.x) - Math.max(0, r * 1.95 - (w - e.x))}px` /* and in from the side */, ...clock?.style } as CSSProperties}>
      <svg className="skid-ice" width={w} height={h} viewBox={`0 0 ${w} ${h}`} fill="none">
        <SkidIce id={id} w={w} h={h} cols={cols} rows={rows} walls={data.walls} holes={data.holes ?? NONE} arrows={data.arrows ?? NO_ARROWS} portals={data.portals ?? NO_PORTALS} thin={whole} gone={gone} start={data.start} exit={data.exit} />
        {fresh ? thinList.map((c, i) => (fresh & (1 << i) ? <circle key={c} className="skid-break" cx={at(c).x} cy={at(c).y} r={s * 0.42} stroke="#fff" strokeWidth="2" /> : null)) : null}
        {flare !== null && flare !== undefined && data.portals?.[flare] ? data.portals[flare]!.map((c) => <circle key={c} className="skid-break" cx={at(c).x} cy={at(c).y} r={s * 0.6} stroke="#fff" strokeWidth="3" />) : null}
        {trail && trail.length > 1 ? <path className="skid-trail" data-sliding={sliding ? "" : undefined} d={line(trail)} stroke="#fff" strokeWidth={s * 0.2} strokeLinecap="round" strokeLinejoin="round" /> : null}
        {route && route.length > 1 ? (
          <>
            <path d={line(route)} stroke="#6b3d05" strokeOpacity="0.65" strokeWidth={s * 0.2} strokeLinecap="round" strokeLinejoin="round" />
            <path d={line(route)} stroke="#ffcb3d" strokeWidth={s * 0.11} strokeLinecap="round" strokeLinejoin="round" />
          </>
        ) : null}
        {fallen?.map((c) => <circle key={c} cx={at(c).x} cy={at(c).y} r={s * 0.46} stroke="var(--jz-bad, #ff4d5e)" strokeWidth={Math.max(2, s * 0.1)} data-reveal-fell={c} role="img" aria-label="You fell here" />)}
        {clock ? (
          <>
            <defs>
              <radialGradient id={`${id}-spot`}><stop offset="0" stopColor="#ffe04a" stopOpacity="0.75" /><stop offset="1" stopColor="#ffd21e" stopOpacity="0" /></radialGradient>
              <radialGradient id={`${id}-flash`}><stop offset="0" stopColor="#fffdf0" /><stop offset="0.35" stopColor="#ffe26a" stopOpacity="0.8" /><stop offset="1" stopColor="#ffd21e" stopOpacity="0" /></radialGradient>
              <radialGradient id={`${id}-lamp`}><stop offset="0" stopColor="#ffeebf" stopOpacity="0.85" /><stop offset="0.45" stopColor="#c8f3ff" stopOpacity="0.4" /><stop offset="1" stopColor="#c8f3ff" stopOpacity="0" /></radialGradient>
              <clipPath id={`${id}-rink`}><rect width={w} height={h} rx="5" /></clipPath>
              <radialGradient id={`${id}-dusk`} gradientUnits="userSpaceOnUse" cx={e.x} cy={e.y} r={Math.max(w, h) * 0.98}><stop offset="0" stopColor="#1d4a70" stopOpacity="0.06" /><stop offset="0.16" stopColor="#1d4668" stopOpacity="0.36" /><stop offset="0.45" stopColor="#305270" stopOpacity="0.6" /><stop offset="1" stopColor="#2c4764" stopOpacity="0.68" /></radialGradient>
              <radialGradient id={`${id}-ray`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r={Math.hypot(w, h) * 0.9}><stop offset="0" stopColor="#a5f2ff" stopOpacity="0.26" /><stop offset="0.5" stopColor="#9beaf2" stopOpacity="0.11" /><stop offset="1" stopColor="#9beaf2" stopOpacity="0" /></radialGradient>
            </defs>
            {won ? <WinArt id={id} cracks={cracks} ex={e.x} ey={e.y} s={s} w={w} h={h} /> : null}
            {lost ? <LossArt id={id} ex={e.x} ey={e.y} s={s} w={w} h={h} /> : null}
          </>
        ) : null}
      </svg>
      {fall ? (
        <span key={fall.key} className="skid-at" style={{ transform: `translate(${at(fall.cell).x}px, ${at(fall.cell).y}px)` }}>
          <span className="skid-ball skid-fall"><SkidBall id={`${id}f`} r={r} /></span>
        </span>
      ) : null}
      <span className="skid-at" data-skid-ball={ball} role="img" aria-label="Ball" data-sliding={sliding && !jump ? "" : undefined} style={{ transform: `translate(${b.x}px, ${b.y}px)` }}>
        <span key={ballFx?.key ?? 0} className="skid-ball" data-kind={won ? "win" : ballFx?.kind} data-fx={won ? "" : undefined} style={bump ? ({ "--bx": `${bump[0]}px`, "--by": `${bump[1]}px` } as CSSProperties) : undefined}>
          <SkidBall id={id} r={r} />
        </span>
      </span>
      {children}
    </div>
  );
}

const NONE: number[] = [];
const NO_ARROWS: NonNullable<SlidePuzzleData["arrows"]> = [];
const NO_PORTALS: [number, number][] = [];
function near(a: number, b: number, cols: number): boolean {
  return Math.abs((a % cols) - (b % cols)) + Math.abs(Math.floor(a / cols) - Math.floor(b / cols)) <= 1;
}

/** The rink at the size its place allows. */
export function SkidFit(props: Omit<SkidBoardProps, "w" | "h">) {
  const place = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const el = place.current;
    if (!el) return;
    const read = () => setRoom((was) => (was && was.w === el.clientWidth && was.h === el.clientHeight ? was : { w: el.clientWidth, h: el.clientHeight }));
    read();
    const seen = new ResizeObserver(read);
    seen.observe(el);
    return () => seen.disconnect();
  }, []);
  const size = room && room.w > 0 && room.h > 0 ? skidSize(props.cols, props.rows, Math.min(room.w - 4, 620), room.h - 4) : null;
  return <div ref={place} className="skid-place">{size ? <SkidBoard {...props} w={size.w} h={size.h} /> : null}</div>;
}
