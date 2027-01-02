/**
 * The TV's set, as signed (2 Jan 2027; docs/design/mockups-dec-2026/rooms-practice on PR 958): a panelled wall and a floor in one light, beams,
 * the Captain on his mark, and blocks that stand on the floor. One 1920 × 1080 picture, scaled whole. Colours are tokens (--jz-set-*) and
 * the players' own. The TV's pages and the small TV drawn on the phone are the same picture.
 */
import { useEffect, useId, useState, type CSSProperties, type ReactNode } from "react";

import { AppWordmark } from "@/components/brand/AppWordmark";
import { PlayerDisc, type CardPlayer } from "@/design/identity/card";
import { nameBreakParts } from "@/design/identity/card/FitName";
import { tvQrPath } from "../TvJoinQr";

export const STAGE_W = 1920;
export const STAGE_H = 1080;
const WALL_H = 862;

type Vars = CSSProperties & Record<`--${string}`, string | number>;
const vars = (v: Vars): CSSProperties => v;

/** The stage scaled to fill the window, or to a given width on the phone. */
export function useStageScale(): number {
  const read = () => Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H);
  const [scale, setScale] = useState(read);
  useEffect(() => {
    const on = () => setScale(read());
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return scale;
}

/** The wall and floor. `dark` 0 to 1; `light` how strongly the set's colour shows, from `at` (a percentage across). */
export function StageSet({ tone, light, dark = 0, at }: { tone: "cyan" | "gold" | "rest"; light: number; dark?: number; at: number }) {
  const id = useId();
  return (
    <div aria-hidden="true" className="tp-set" data-tone={tone} style={vars({ "--k": light, "--d": dark, "--at": `${at}%` })}>
      <div className="tp-wall" />
      <svg className="tp-panels" width={STAGE_W} height={STAGE_H}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className="tp-panel-top" />
            <stop offset="1" className="tp-panel-low" />
          </linearGradient>
        </defs>
        {Array.from({ length: 8 }, (_, i) => {
          const x = -120 + i * 268;
          return (
            <g key={i}>
              <path d={`M${x + 90} 0H${x + 330}L${x + 240} ${WALL_H}H${x}Z`} fill={`url(#${id})`} opacity={(i % 2 ? 0.55 : 1) * (1 - dark * 0.8)} />
              <path d={`M${x + 330} 0L${x + 240} ${WALL_H}`} className="tp-seam" strokeOpacity={0.1 * (1 - dark * 0.7)} />
            </g>
          );
        })}
      </svg>
      <div className="tp-wash" />
      <div className="tp-pool" />
      <div className="tp-edge" />
    </div>
  );
}

/** A beam onto the floor at x, `w` wide either way. */
export function Beam({ x, w, tone = "warm", light }: { x: number; w: number; tone?: "warm" | "lamp" | "white" | "moon"; light: number }) {
  return (
    <div aria-hidden="true" className="tp-beam" data-tone={tone} style={vars({ "--x": `${x}px`, "--w": `${w}px`, "--o": light, "--a": `${w / 18}deg` })}>
      <i />
      <i />
    </div>
  );
}

/** His pictures carry a little air over the helmet and beside him, which the signed heights and marks don't count. */
const AIR = 1.018;
const ASIDE = { back: 11, welcome: 4, listen: 0 } as const;

export function Captain({ pose, x, base, h, light = 1 }: { pose: "back" | "welcome" | "listen"; x: number; base: number; h: number; light?: number }) {
  return (
    <div aria-hidden="true" className="tp-captain" data-pose={pose} style={vars({ "--x": `${x + ASIDE[pose]}px`, "--base": `${base}px`, "--h": `${h * AIR}px`, "--l": light })}>
      <i />
      <img src={`/tv/captain-${pose}.webp`} alt="" decoding="async" />
    </div>
  );
}

export interface StackSpec {
  key: string | number;
  x: number;
  w: number;
  /** The standing block's height, and the lit one's on top of it. */
  h: number;
  top: number;
  base: number;
  colour: string;
}

const cutFace = (x: number, y: number, w: number, h: number, c: number) => `M${x + c} ${y}H${x + w}V${y + h}H${x}V${y + c}Z`;

function Box({ x, y, w, h, cut, depth, rise, lit, face }: { x: number; y: number; w: number; h: number; cut: number; depth: number; rise: number; lit?: boolean; face: string }) {
  return (
    <g>
      <path d={`M${x + w} ${y}l${depth} ${-rise}V${y + h - rise}l${-depth} ${rise}Z`} className={lit ? "tp-lit-side" : "tp-side"} />
      <path d={`M${x + cut} ${y}l${depth} ${-rise}H${x + w + depth}l${-depth} ${rise}Z`} className={lit ? "tp-lit-lid" : "tp-lid"} />
      <path d={cutFace(x, y, w, h, cut)} fill={`url(#${face})`} />
      <path d={`M${x + 1.5} ${y + h}V${y + cut}L${x + cut} ${y + 1.5}H${x + w - 1}`} className="tp-rim" />
    </g>
  );
}

/** Blocks on the floor: a standing one and a lit one on it, with its reflection under it. */
export function Stacks({ rows }: { rows: readonly StackSpec[] }) {
  const id = useId();
  return (
    <svg aria-hidden="true" className="tp-stacks" width={STAGE_W} height={STAGE_H}>
      <defs>
        <filter id={`${id}gl`} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="22" />
        </filter>
        <filter id={`${id}bl`} x="-30%" y="-200%" width="160%" height="500%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
      </defs>
      {rows.map((r, i) => {
        const g = `${id}${i}`;
        const depth = Math.min(24, r.w * 0.15);
        const rise = depth * 0.55;
        const cut = Math.min(26, r.w * 0.17);
        const y = r.base - r.h;
        const litY = y - 5 - r.top;
        return (
          <g key={r.key} style={vars({ "--c": r.colour })}>
            <defs>
              <linearGradient id={`${g}g`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" className="tp-g1" />
                <stop offset=".45" className="tp-g2" />
                <stop offset="1" className="tp-g3" />
              </linearGradient>
              <linearGradient id={`${g}l`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" className="tp-l1" />
                <stop offset="1" className="tp-l2" />
              </linearGradient>
              <linearGradient id={`${g}r`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" className="tp-r1" />
                <stop offset="1" className="tp-r2" />
              </linearGradient>
            </defs>
            <ellipse cx={r.x + r.w / 2 + depth / 2} cy={r.base - 2} rx={r.w * 0.78} ry="15" className="tp-shade" filter={`url(#${id}bl)`} />
            <rect x={r.x} y={r.base} width={r.w} height="96" fill={`url(#${g}r)`} />
            <Box x={r.x} y={y} w={r.w} h={r.h} cut={cut} depth={depth} rise={rise} face={`${g}g`} />
            <rect x={r.x - 6} y={litY - 6} width={r.w + 12} height={r.top + 12} className="tp-glow" filter={`url(#${id}gl)`} />
            <Box x={r.x} y={litY} w={r.w} h={r.top} cut={Math.min(cut, r.top * 0.5)} depth={depth} rise={rise} lit face={`${g}l`} />
          </g>
        );
      })}
    </svg>
  );
}

/** The six colours a code's blocks stand in (six of the players'). */
const CODE_COLOURS = [3, 26, 4, 16, 24, 1].map((n) => `var(--jz-player-${n})`);

/** The TV code, a letter a block, all one height: one line to read across a room. */
export function CodeStacks({ code, x, pitch, w, h, top, base, size }: { code: string; x: number; pitch: number; w: number; h: number; top: number; base: number; size: number }) {
  return (
    <div data-tv-pair-code={code} role="img" aria-label={`TV code: ${[...code].join(" ")}`}>
      <Stacks rows={[...code].map((_, i) => ({ key: i, x: x + i * pitch, w, h, top, base, colour: CODE_COLOURS[i % 6]! }))} />
      {[...code].map((ch, i) => (
        <span key={i} aria-hidden="true" className="tp-letter" style={{ left: x + i * pitch, width: w, top: base - h - 5 - top / 2 - size / 2, fontSize: size, lineHeight: `${size}px` }}>
          {ch}
        </span>
      ))}
    </div>
  );
}

export interface StagePerson {
  slot: number;
  name: string;
  /** Their colour in the room. */
  colour: string;
  player: CardPlayer;
}

/** Everyone in the room on a block of their own: six across as signed, closer together past that, and two rows past eight. */
export function PeopleStacks({ people }: { people: readonly StagePerson[] }) {
  const rows = people.length > 8 ? [people.slice(0, Math.ceil(people.length / 2)), people.slice(Math.ceil(people.length / 2))] : [people];
  const pitch = Math.min(200, 1240 / Math.max(...rows.map((r) => r.length)));
  const w = pitch * 0.78;
  const two = rows.length > 1;
  const baseOf = (row: number) => (two && row === 0 ? 505 : 850);
  const h = two ? 90 : 250;
  const top = two ? 40 : 76;
  const disc = Math.round(w * (two ? 0.74 : 0.9));
  return (
    <div data-tv-pair-people={people.length}>
      <Stacks rows={rows.flatMap((row, r) => row.map((p, i) => ({ key: p.slot, x: 56 + i * pitch, w, h, top, base: baseOf(r), colour: p.colour })))} />
      {rows.flatMap((row, r) =>
        row.map((p, i) => {
          const middle = 56 + i * pitch + w / 2;
          return (
            <div key={p.slot} style={vars({ "--c": p.colour })}>
              <span className="tp-disc" style={{ left: middle + 4 - disc / 2, top: baseOf(r) - h - 5 - top - disc - 8 }}>
                <PlayerDisc player={p.player} size={disc} />
              </span>
              <span className="tp-person" data-long={p.name.length > 12 ? "" : undefined} style={{ left: middle - pitch / 2, width: pitch, top: baseOf(r) + 16, fontSize: pitch < 180 ? 28 : 34 }}>
                {nameBreakParts(p.name).map((part, n) => (
                  <span key={n}>
                    {n > 0 ? <wbr /> : null}
                    {part}
                  </span>
                ))}
              </span>
            </div>
          );
        }),
      )}
    </div>
  );
}

/** Top left of every page: the app's name, and what this is. */
export function StageTitle({ line }: { line: string }) {
  return (
    <div className="tp-bug">
      <span className="tp-bug-mark">
        <AppWordmark still />
      </span>
      <span className="tp-bug-line">{line}</span>
    </div>
  );
}

/** A square for a phone's camera, dark on light. */
export function StageQr({ link, size }: { link: string; size: number }) {
  const qr = tvQrPath(link);
  return (
    <svg className="tp-qr" width={size} height={size} viewBox={`0 0 ${qr.size} ${qr.size}`} shapeRendering="crispEdges" role="img" aria-label="Square to scan with a phone" data-tv-pair-qr={link}>
      <rect width={qr.size} height={qr.size} className="tp-qr-light" />
      <path d={qr.d} className="tp-qr-dark" />
    </svg>
  );
}

/** One page of the stage. `scale` null: as large as the window allows. */
export function Stage({ page, scale, children }: { page: string; scale: number; children: ReactNode }) {
  return (
    <div className="tp-stage" data-tv-pair={page} style={{ transform: `translate(-50%, -50%) scale(${scale})` }}>
      {children}
    </div>
  );
}
