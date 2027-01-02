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
        if (j % 2 && !end && rnd(k * 17 + i * 3 + j) > 0.5) {
          const out = side < 0 ? -1 : 1, u = small * 0.2, v = small * 0.13;
          twigs += across ? `M${x.toFixed(1)} ${y.toFixed(1)}l${v.toFixed(1)} ${(out * u).toFixed(1)}l${(v * 0.5).toFixed(1)} ${(out * u * 0.7).toFixed(1)}` : `M${x.toFixed(1)} ${y.toFixed(1)}l${(out * u).toFixed(1)} ${v.toFixed(1)}l${(out * u * 0.9).toFixed(1)} ${(-v * 0.3).toFixed(1)}`;
        }
      }
    }
    // The splinters where a slide stopped.
    for (let i = 0; i < 7; i++) {
      const turn = (i * 51 + 34 * rnd(k * 5 + i)) * (Math.PI / 180), long = Math.min(cw, ch) * (0.5 + 0.38 * rnd(k * 3 + i));
      if (i % 2) twigs += `M${(start.x + Math.cos(turn) * long * 0.55).toFixed(1)} ${(start.y + Math.sin(turn) * long * 0.45).toFixed(1)}l${(Math.cos(turn - 0.7) * long * 0.32).toFixed(1)} ${(Math.sin(turn - 0.7) * long * 0.32).toFixed(1)}`;
      twigs += `M${start.x.toFixed(1)} ${start.y.toFixed(1)}l${(Math.cos(turn) * long * 0.55).toFixed(1)} ${(Math.sin(turn) * long * 0.45).toFixed(1)}l${(Math.cos(turn + 0.5) * long * 0.5).toFixed(1)} ${(Math.sin(turn + 0.5) * long * 0.5).toFixed(1)}`;
    }
    const from = done / all;
    done += line.length;
    return { d, twigs, x: start.x, y: start.y, from, to: done / all };
  });
}

const RACE = { from: 330, ms: 2150 };
/** Direction, length in squares, and bend. */
const SPLITS = [[-168, 3.1, 0.42], [-122, 2.9, -0.35], [-84, 2.2, 0.15], [-48, 2.4, 0.2], [-12, 1.9, -0.3], [28, 2.2, 0.3], [150, 2.5, -0.25]] as const;

const WinArt = memo(function WinArt({ id, cracks, ex, ey, s, w, h }: { id: string; cracks: Crack[]; ex: number; ey: number; s: number; w: number; h: number }) {
  return (
    <>
      <rect data-fx="" className="skid-pale" width={w} height={h} rx="5" fill="#f0fbff" />
      <g strokeLinecap="round" strokeLinejoin="round" className="skid-cracks" data-fx="">
        {cracks.map((c, i) => {
          const fx = { "--fx-at": `${Math.round(RACE.from + c.from * RACE.ms)}ms`, animationDuration: `${Math.max(90, Math.round((c.to - c.from) * RACE.ms))}ms` } as CSSProperties;
          return (
            <g key={i}>
              {[["#ffae00", 19, 0.07], ["#ffb000", 15, 0.1], ["#ffb300", 11, 0.16], ["#ffbe14", 7.5, 0.3], ["#e58d08", 4.6, 1], ["#ffce32", 3, 1], ["#fff3ac", 1.2, 0.95]].map(([ink, wide, see]) => (
                <path key={ink} data-fx="" className="skid-crack" pathLength={1} d={c.d} stroke={ink as string} strokeWidth={wide as number} strokeOpacity={see as number} style={fx} />
              ))}
              <g data-fx="" className="skid-twigs" style={fx}>
                <circle cx={c.x} cy={c.y} r={s * 0.58} fill={`url(#${id}-spot)`} />
                <path d={c.twigs} stroke="#ffb300" strokeOpacity="0.18" strokeWidth="6" />
                <path d={c.twigs} stroke="#e8960a" strokeWidth="2.500" />
                <path d={c.twigs} stroke="#ffe257" strokeWidth="1.500" />
                <circle cx={c.x} cy={c.y} r={s * 0.07} fill="#fffbe0" fillOpacity="0.9" />
              </g>
            </g>
          );
        })}
      </g>
      <g transform={`translate(${ex} ${ey})`}>
        {/* The first long splits that run out from the exit. */}
        <g data-fx="" className="skid-splits" strokeLinejoin="round" strokeLinecap="round">
          {[["#ffb300", 9, 0.22], ["#e58d08", 4.6, 1], ["#ffc93a", 2.6, 1]].map(([ink, wide, see]) => (
            <path key={ink} d={SPLITS.map(([turn, long, bend]) => {
              const a = (turn * Math.PI) / 180, b = a + bend, u = s * long;
              return `M0 0L${(Math.cos(a) * u * 0.5).toFixed(1)} ${(Math.sin(a) * u * 0.5).toFixed(1)}L${(Math.cos(a) * u * 0.5 + Math.cos(b) * u * 0.5).toFixed(1)} ${(Math.sin(a) * u * 0.5 + Math.sin(b) * u * 0.5).toFixed(1)}`;
            }).join("")} stroke={ink as string} strokeWidth={wide as number} strokeOpacity={see as number} />
          ))}
        </g>
        <g data-fx="" className="skid-star">
          <circle r={s * 2.1} fill={`url(#${id}-flash)`} />
          {Array.from({ length: 14 }, (_, i) => <path key={i} d={`M${-s * 0.09} 0L0 ${-s * (i % 2 ? 1.35 : 2.25)} ${s * 0.09} 0Z`} transform={`rotate(${i * 25.7 + 6})`} fill={i % 3 ? "#ffdf4d" : "#fff6b8"} stroke="#f0ab14" strokeWidth="0.700" />)}
        </g>
        <g data-fx="" className="skid-arcs" stroke="#fff7c8" strokeWidth="2" fill="none">
          <path d={`M${-s * 1.15} ${-s * 0.2}A${s * 1.17} ${s * 1.17} 0 0 1 ${s * 1.15} ${-s * 0.2}`} />
          <path d={`M${-s * 1.5} ${-s * 0.5}A${s * 1.6} ${s * 1.6} 0 0 1 ${s * 1.5} ${-s * 0.5}`} />
        </g>
        {[-80, -52, -24, 8, 34, 60, 84].map((turn, i) => (
          <g key={turn} transform={`rotate(${turn})`}>
            <path data-fx="" className="skid-shard" d={`M0 ${-s * 0.2}L${s * 0.13} ${s * 0.12}H${-s * 0.13}Z`} fill="#fffdf0" stroke="#f1a02a" strokeWidth="1.300" style={{ "--out": `${-s * (2.2 + (i % 3) * 0.6)}px`, "--fx-at": `${560 + (i % 3) * 70}ms` } as CSSProperties} />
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
      <rect data-fx="" className="skid-dusk" width={w} height={h} rx="5" fill={`url(#${id}-dusk)`} />
      <g data-fx="" className="skid-rays" clipPath={`url(#${id}-rink)`}><g transform={`translate(${ex} ${ey}) rotate(${turn.toFixed(1)})`}>
        {[[-56, 5], [-33, 8], [-9, 6], [13, 9], [40, 7], [63, 4]].flatMap(([a, b]) => [1, 0.8, 0.6, 0.4, 0.2].map((k) => [a!, b! * k])).map(([a, b]) => (
          <path key={`${a}${b}`} d={`M0 0L${(Math.sin(((a! - b!) * Math.PI) / 180) * long).toFixed(0)} ${(-Math.cos(((a! - b!) * Math.PI) / 180) * long).toFixed(0)}L${(Math.sin(((a! + b!) * Math.PI) / 180) * long).toFixed(0)} ${(-Math.cos(((a! + b!) * Math.PI) / 180) * long).toFixed(0)}Z`} fill={`url(#${id}-ray)`} />
        ))}
      </g></g>
      <g transform={`translate(${ex} ${ey})`}>
        <circle data-fx="" className="skid-lamp" r={s * 2.6} fill={`url(#${id}-lamp)`} />
        <SkidExit id={id} r={s * 0.485} />
        <circle data-fx="" className="skid-hot" r={s * 0.5} fill="#fff3cf" />
        <g transform={`rotate(${turn.toFixed(1)})`} stroke="#ffd98c" fill="none" strokeLinecap="round">
          {[1.15, 2.2, 3.3].map((k, i) => (
            <path key={k} data-fx="" className="skid-ring" strokeWidth={3} d={`M${(-s * k * 0.97).toFixed(1)} ${(-s * k * 0.26).toFixed(1)}A${(s * k).toFixed(1)} ${(s * k).toFixed(1)} 0 0 1 ${(s * k * 0.97).toFixed(1)} ${(-s * k * 0.26).toFixed(1)}`} style={{ "--fx-at": `${250 + i * 130}ms` } as CSSProperties} />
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
            <path d={line(route)} stroke="#ffcb3d" strokeWidth={s * 0.14} strokeLinecap="round" strokeLinejoin="round" />
          </>
        ) : null}
        {fallen?.map((c) => <circle key={c} cx={at(c).x} cy={at(c).y} r={s * 0.46} stroke="var(--jz-bad, #ff4d5e)" strokeWidth={Math.max(2, s * 0.1)} data-reveal-fell={c} role="img" aria-label="You fell here" />)}
        {clock ? (
          <>
            <defs>
              <radialGradient id={`${id}-spot`}><stop offset="0" stopColor="#fff2a0" stopOpacity="0.95" /><stop offset="0.35" stopColor="#ffd934" stopOpacity="0.6" /><stop offset="1" stopColor="#ffc81e" stopOpacity="0" /></radialGradient>
              <radialGradient id={`${id}-flash`}><stop offset="0" stopColor="#fffdf0" /><stop offset="0.35" stopColor="#ffe26a" stopOpacity="0.8" /><stop offset="1" stopColor="#ffd21e" stopOpacity="0" /></radialGradient>
              <radialGradient id={`${id}-lamp`}><stop offset="0" stopColor="#fff3cf" stopOpacity="0.95" /><stop offset="0.25" stopColor="#d9f6fb" stopOpacity="0.6" /><stop offset="0.6" stopColor="#b9ecfa" stopOpacity="0.24" /><stop offset="1" stopColor="#c8f3ff" stopOpacity="0" /></radialGradient>
              <clipPath id={`${id}-rink`}><rect width={w} height={h} rx="5" /></clipPath>
              <radialGradient id={`${id}-dusk`} gradientUnits="userSpaceOnUse" cx={e.x} cy={e.y} r={Math.max(w, h) * (Math.hypot(b.x - e.x, b.y - e.y) <= 1.5 * s ? 1.4 : 0.98)}><stop offset="0" stopColor="#e4f0f6" /><stop offset="0.16" stopColor="#bcd3e2" /><stop offset="0.42" stopColor="#8298ae" /><stop offset="0.75" stopColor="#6b7990" /><stop offset="1" stopColor="#5f6a82" /></radialGradient>
              <radialGradient id={`${id}-ray`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r={Math.hypot(w, h) * 0.9}><stop offset="0" stopColor="#a5f2ff" stopOpacity="0" /><stop offset="0.1" stopColor="#a5f2ff" stopOpacity="0.12" /><stop offset="0.5" stopColor="#9beaf2" stopOpacity="0.055" /><stop offset="1" stopColor="#9beaf2" stopOpacity="0" /></radialGradient>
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
          <SkidBall id={id} r={r} lit={won} />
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
