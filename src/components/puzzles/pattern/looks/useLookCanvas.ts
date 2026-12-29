/**
 * One canvas for a Pattern part B look: sized to its box at the shared pixel ratio, painted before the browser shows a
 * change, and looped only while the painter says something still moves. The painter observes; it writes nothing back.
 */
import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";

import { arenaFrame, cancelArenaFrame, canvasRatio } from "@/lib/battery";

export interface LookPainter<P> {
  props: P;
  /** The canvas box in CSS px and the ratio to draw at; true when the size changed. */
  size: (width: number, height: number, ratio: number) => boolean;
  paint: (now: number) => void;
  /** The picture still changes by itself after `now`. */
  busy: (now: number) => boolean;
  /** What a new set of props starts moving. */
  changed?: (before: P, now: number) => void;
}

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;
export const reducedMotion = (): boolean => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
export const clamp = (v: number, lo = 0, hi = 1): number => Math.min(hi, Math.max(lo, v));
export const easeOut = (t: number): number => 1 - (1 - clamp(t)) ** 3;
export const easeInOut = (t: number): number => ((t = clamp(t)), t * t * (3 - 2 * t));
/** Rises from 0 at `a` to 1 at `b`, falls back to `rest` by `c`. */
export const swell = (t: number, a: number, b: number, c: number, rest = 0): number =>
  t <= a ? 0 : t < b ? (t - a) / (b - a) : t < c ? 1 - ((1 - rest) * (t - b)) / (c - b) : rest;
/** How far `t` is from `a` to `b`, 0 to 1. */
export const between = (t: number, a: number, b: number): number => clamp((t - a) / (b - a));

/** `watch` lists what the picture is drawn from; `key` rebuilds the painter (a new deal). */
export function useLookCanvas<P>(make: (canvas: HTMLCanvasElement) => LookPainter<P>, props: P, watch: readonly unknown[], key = ""): RefObject<HTMLCanvasElement | null> {
  const ref = useRef<HTMLCanvasElement>(null);
  const painter = useRef<LookPainter<P> | null>(null);
  const latest = useRef(props);
  const wake = useRef<() => void>(() => {});
  const build = useRef(make);
  build.current = make;
  latest.current = props;

  useIso(() => {
    const canvas = ref.current;
    if (!canvas || !canvas.getContext("2d")) return;
    const p = build.current(canvas);
    p.props = latest.current;
    painter.current = p;
    let frame = 0, on = false;
    const loop = (now: number) => {
      frame = 0;
      p.paint(now);
      if (p.busy(now)) frame = arenaFrame(loop);
      else on = false;
    };
    wake.current = () => {
      if (on) return;
      on = true;
      frame = arenaFrame(loop);
    };
    const fit = () => {
      if (canvas.clientWidth > 0 && canvas.clientHeight > 0 && p.size(canvas.clientWidth, canvas.clientHeight, canvasRatio())) p.paint(performance.now());
    };
    fit();
    const watcher = new ResizeObserver(fit);
    watcher.observe(canvas);
    return () => {
      watcher.disconnect();
      cancelArenaFrame(loop, frame);
      wake.current = () => {};
      painter.current = null;
    };
  }, [key]);

  useIso(() => {
    const p = painter.current, now = performance.now();
    if (!p) return;
    const before = p.props;
    p.props = latest.current;
    if (before !== p.props) p.changed?.(before, now);
    p.paint(now);
    if (p.busy(now)) wake.current();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the caller names what the picture is drawn from
  }, watch);
  return ref;
}
