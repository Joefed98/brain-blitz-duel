/**
 * Regions' finishes (signed December 2026), drawn on the board where the round ended.
 * Win, 3.9 s: the last tile locks in and whole regions rise in a wave from it, their lit sides showing under them, each
 * flashing its own colour, while the squares above them press in; then everything settles back in place, a little
 * brighter. Loss, 3.2 s: shadow falls into the squares still blank and a small hatch marks each; the filled regions keep
 * their colour. The wave is played by script from the moment's own clock (looksA/play.tsx useLookFinish) and leaves
 * nothing behind; the resting styles are the settled last frame. Look: src/polish-logic/fillomino.css.
 */
import { useLayoutEffect, type CSSProperties, type RefObject } from "react";

import type { LookFinish } from "@/components/puzzles/looksA/play";
import { regionsOnBoard } from "./RegionBoard";

/** The wave: when it starts and how long it takes to cross the board; each region's rise; the whole of it, in ms. */
const WAVE = { at: 180, ms: 1_900, rise: 230, hold: 330, fall: 380, total: 3_300 };
const STEP = 50;

const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - (1 - t) ** 3);
const soft = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/** How far up a region stands `t` ms after its rise began, 0 to 1. */
function lifted(t: number) {
  const drop = (t - WAVE.rise - WAVE.hold) / WAVE.fall;
  if (drop < 0) return ease(t / WAVE.rise);
  // One small rebound inside the existing fall, baked into the same keyframes.
  return drop < 0.7 ? 1 - soft(drop / 0.7) : drop < 1 ? 0.07 * Math.sin(Math.PI * (drop - 0.7) / 0.3) : 0;
}

/** Plays the win's wave on the board in `root` (its tiles, the lit sides under them, the gold lines), or nothing. */
export function useRegionWave(root: RefObject<HTMLElement | null>, end: LookFinish | null, size: number, values: readonly number[], from: number | null) {
  const win = end?.win === true;
  const at = end ? -Number.parseFloat(String((end.style as Record<string, string>)["--at"])) : 0;
  useLayoutEffect(() => {
    const el = root.current;
    if (!el || !win || at >= WAVE.total) return;
    const cellH = el.clientHeight / size;
    const lift = Math.min(34, Math.max(16, cellH * 0.31));
    el.style.setProperty("--rgn-lift", `${lift}px`);
    // The whole board presses down by a rise's height, so the top row has room to rise too.
    const press = 1 - lift / el.clientHeight;
    const regions = regionsOnBoard(size, values);
    const heart = from ?? size * (size - 1);
    const far = regions.map((r) => Math.min(...r.members.map((c) => Math.hypot(Math.floor(c / size) - Math.floor(heart / size), (c % size) - (heart % size)))));
    const whole = Math.max(1, ...far);
    const start = far.map((d) => WAVE.at + (d / whole) * WAVE.ms);
    const of = new Map<number, number>();
    regions.forEach((r, i) => r.members.forEach((c) => of.set(c, i)));
    const times = Array.from({ length: WAVE.total / STEP + 1 }, (_, k) => k * STEP);
    const height = (i: number | undefined, t: number) => (i === undefined ? 0 : lifted(t - start[i]!) * lift);
    const running: Animation[] = [];
    const play = (target: Element | null | undefined, frames: Keyframe[]) => {
      if (!target || typeof target.animate !== "function") return;
      const a = target.animate(frames, { duration: WAVE.total });
      a.currentTime = at;
      running.push(a);
    };
    const room = (t: number) => soft((t - 40) / 260) * (1 - soft((t - WAVE.total + 420) / 400));
    play(el.querySelector(".rgn-board"), times.map((t) => ({ transform: `scaleY(${1 - (1 - press) * room(t)})` })));
    play(el.querySelector(".rgn-haze"), times.map((t) => ({ opacity: room(t) })));
    values.forEach((_, c) => {
      const mine = of.get(c);
      const below = of.get(c + size);
      const cell = el.querySelector(`[data-fm-cell="${c}"]`);
      const up = (t: number) => height(mine, t);
      // What rises under this square: another region pushes its foot up; its own moves with it.
      const under = (t: number) => (below === mine && below !== undefined ? up(t) : height(below, t));
      const pressed = (t: number) => `scaleY(${1 - Math.max(0, under(t) - up(t)) / cellH})`;
      play(cell?.querySelector(".rgn-tile"), times.map((t) => ({ transform: `translateY(${-up(t)}px) ${pressed(t)}` })));
      // The line's own units are squares, not px.
      play(el.querySelector(`[data-rim="${c}"]`), times.map((t) => ({ transform: `translateY(${-up(t) / cellH}px) ${pressed(t)}` })));
      if (below !== mine || below === undefined) play(cell?.querySelector(".rgn-side"), times.map((t) => ({ transform: `translateY(${-up(t)}px) scaleY(${Math.max(0, up(t) - under(t)) / lift})` })));
      play(cell?.querySelector(".rgn-flash"), times.map((t) => ({ opacity: up(t) / lift })));
    });
    return () => {
      for (const a of running) a.cancel();
    };
    // The board is settled when it ends: played once a finish.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [win, at]);
}

const anim = (name: string, start: number, length: number): CSSProperties => ({ "--a": name, "--d": `${start}ms`, "--t": `${length}ms` }) as CSSProperties;

/** What the win wears on a square: the lit side under the tile and the flash over it. */
export const winDress = () => ({
  under: <span aria-hidden="true" className="rgn-side" />,
  over: (
    <>
      <span aria-hidden="true" className="rgn-glow la-fin" style={anim("la-in", 900, 1_600)} />
      <span aria-hidden="true" className="rgn-flash" />
    </>
  ),
});

/** What the loss wears on a square left short: the shadow and the hatch. */
export const shortDress = (blank: boolean, last: boolean) => ({
  over: (
    <>
      <span aria-hidden="true" className="rgn-shade la-fin" data-blank={blank ? "" : undefined} style={anim("la-in", 250, 700)} />
      <span aria-hidden="true" className="rgn-deep la-fin" style={anim("rgn-deep", 250, 2_300)} />
      <svg aria-hidden="true" viewBox="0 0 26 28" className="rgn-hatch la-fin" style={anim("rgn-hatch", 350, last ? 2_700 : 2_200)}>
        <path d="M1 12L25 1M1 16L25 5M1 20L25 9M1 24L25 13M1 28L25 17" />
      </svg>
    </>
  ),
});

/** The colours of the top row, thrown up over the board while it is pressed down. */
export function RegionHaze({ size, values }: { size: number; values: readonly number[] }) {
  return (
    <span aria-hidden="true" className="rgn-haze">
      {values.slice(0, size).map((v, c) => (
        <i key={c} data-size={v || undefined} />
      ))}
    </span>
  );
}
