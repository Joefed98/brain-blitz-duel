/**
 * What Flail and Swallow the Sun share round their stages (Retro, Dec 2026; display only): a still drawn by the game's own
 * renderer that paints again as its pictures arrive, and the reveal's run picture with its big numbers and legend.
 */
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

import { columnOver, scrollerOf } from "@/components/duel/fitPicture";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import type { ArcadeGame } from "@/lib/arcade/engine";
import { onSpaceArt } from "@/lib/arcade/spaceArt.renderer";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";

type Paint = (c: CanvasRenderingContext2D, size: { width: number; height: number }) => void;

/** A canvas of w × h CSS px, painted now, when `paint` changes and as each of the games' images arrives. */
function Picture({ w, h, paint, label, name }: { w: number; h: number; paint: Paint; label?: string; name: string }) {
  const node = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const el = node.current;
    const c = el?.getContext("2d");
    if (!el || !c) return;
    const ratio = arcadeCanvasRatio();
    el.width = Math.round(w * ratio);
    el.height = Math.round(h * ratio);
    const draw = () => {
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      paint(c, { width: w, height: h });
    };
    draw();
    return onSpaceArt(draw);
  }, [w, h, paint]);
  return <canvas ref={node} data-space-picture={name} className="block shrink-0 rounded-xl" style={{ width: w, height: h }} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })} />;
}

/** The intro example: a frame of real play, a few seconds into a fixed seed, flown by a small autopilot. */
export function SpaceStill<S, I>({ game, seed, ticks, input, width, height, caption, name }: { game: ArcadeGame<S, I>; seed: number; ticks: number; input: (state: S) => I; width: number; height: number; caption: string; name: string }) {
  const [paint] = useState<Paint>(() => {
    let state: S | null = null;
    return (c: CanvasRenderingContext2D, size: { width: number; height: number }) => {
      if (!state) {
        state = game.init(seed);
        for (let t = 0; t < ticks && !game.isOver(state); t++) state = game.step(state, input(state));
      }
      game.draw(c, state, size);
    };
  });
  const shownW = 190;
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <Picture w={shownW} h={Math.round((shownW * height) / width)} paint={paint} name={name} />
      <p className="text-center text-xs text-muted-foreground">{caption}</p>
    </div>
  );
}

export interface RunStat {
  value: string;
  label: string;
  mark: string;
}
export interface RunKey {
  label: string;
  mark: ReactNode;
}
/** Below this height the picture would stop reading, so the reveal scrolls instead. */
const PICTURE_MIN_H = 150;

/** The run on its own arena beside the numbers that explain the score, with a legend. It sizes from the space left, so the reveal never scrolls on a phone. */
export function SpaceRunPicture({ name, paint, ratio, label, stats, keys }: { name: string; paint: Paint; /** Height over width. */ ratio: number; label: string; stats: readonly RunStat[]; keys: readonly RunKey[] }) {
  const card = useRef<HTMLDivElement | null>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const [fit, setFit] = useState(0);
  // Start at the largest picture the width allows; then shrink it by whatever the reveal overflows its column.
  useLayoutEffect(() => {
    const node = card.current;
    if (!node) return;
    const w = Math.round(Math.max(200, node.clientWidth - 20) * 0.6);
    setBox({ w, h: Math.round(w * ratio) });
  }, [fit, ratio]);
  useLayoutEffect(() => {
    if (!box || !scrollerOf(card.current)) return;
    const over = columnOver(card.current?.querySelector("canvas") ?? null);
    if (over > 0 && box.h > PICTURE_MIN_H) {
      const h = Math.max(PICTURE_MIN_H, box.h - over - 1);
      setBox({ h, w: Math.round(h / ratio) });
    }
  }, [box, ratio]);
  useEffect(() => {
    const scroller = scrollerOf(card.current);
    if (!scroller || typeof ResizeObserver === "undefined") return;
    let last = `${scroller.clientWidth}x${scroller.clientHeight}`;
    const watch = new ResizeObserver(() => {
      const now = `${scroller.clientWidth}x${scroller.clientHeight}`;
      if (now === last) return;
      last = now;
      setFit((n) => n + 1);
    });
    watch.observe(scroller);
    return () => watch.disconnect();
  }, []);
  const compact = (box?.h ?? 400) < 250;
  return (
    <div ref={card} data-fits-itself="" data-run-picture={name} className="flex w-full shrink-0 flex-col rounded-2xl p-2.5 ring-1 ring-primary/20" style={{ background: "color-mix(in srgb, var(--jz-bg) 72%, transparent)" }}>
      <div className="flex w-full items-stretch gap-2.5">
        <Picture w={box?.w ?? 180} h={box?.h ?? Math.round(180 * ratio)} paint={paint} label={label} name={name} />
        <div className="flex min-w-0 flex-1 flex-col justify-around gap-2">
          {stats.map((s) => (
            <div key={s.label} className="flex min-w-0 flex-col pl-2.5" style={{ borderLeft: `3px solid ${s.mark}` }}>
              <span className="whitespace-nowrap font-black leading-none tabular-nums text-foreground" style={{ fontSize: compact ? 22 : 28 }}>{s.value}</span>
              <span className="mt-1 whitespace-nowrap font-semibold text-muted-foreground" style={{ fontSize: compact ? 12 : 13 }}>{s.label}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-1.5 flex w-full flex-wrap items-center gap-x-3 gap-y-1">
        {keys.map((k) => (
          <span key={k.label} className="flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-muted-foreground">
            <span aria-hidden="true" className="inline-flex h-3 w-3 items-center justify-center">{k.mark}</span>
            {k.label}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Legend marks. */
export const lineMark = (colour: string) => <span className="block w-3" style={{ height: 3, background: colour }} />;
export const dotMark = (colour: string) => <span className="block h-2.5 w-2.5 rounded-full" style={{ background: colour }} />;
export const ringMark = (colour: string) => <span className="block h-2.5 w-2.5 rounded-full border-2" style={{ borderColor: colour }} />;

/** The reveal: the headline, the run's picture, the score's parts, small. */
export function SpaceReveal({ name, line, picture, parts }: { name: string; line: string; picture: ReactNode; parts: readonly StdPart[] }) {
  return (
    <div data-space-reveal={name} className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-3 overflow-y-auto">
      <p className="text-center text-sm font-semibold text-muted-foreground">{line}</p>
      {picture}
      <div className="grid w-full shrink-0 grid-cols-2 gap-x-4 gap-y-1">
        {parts.map((part) => (
          <p key={part.key} className="flex items-baseline justify-between gap-2 text-sm text-muted-foreground">
            <span className="whitespace-nowrap">{part.label}</span>
            <span className="tabular-nums text-foreground">{`${part.points}/${part.max}`}</span>
          </p>
        ))}
      </div>
    </div>
  );
}
