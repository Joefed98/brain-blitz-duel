/**
 * Outpost's run summary on outpostRev 3 (display only): the valley as the run left it, with what was built and how the base
 * stood over it. Built from the server's own replay of this player's stored log; nothing is sent or stored.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { canvasRatio } from "@/lib/battery";
import { onOutpostPaint } from "@/lib/arcade/outpostPaint";
import { VY_BASE } from "@/lib/arcade/outpostValleys";
import { drawVyStill } from "@/lib/arcade/outpostValleys.renderer";
import { replayValleysRun, type ValleysResult } from "@/lib/duel/outpostValleys";

/** "5 towers, 4 upgrades, bridge raised 7 times" and "96 of 100 health". */
export function valleysSummaryWords(r: Pick<ValleysResult, "built" | "upgrades" | "raises" | "health">): { left: string; right: string } {
  const n = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`;
  return {
    left: `${n(r.built, "tower", "towers")}, ${n(r.upgrades, "upgrade", "upgrades")}, bridge raised ${r.raises === 1 ? "once" : `${r.raises} times`}`,
    right: `${r.health} of ${VY_BASE} health`,
  };
}

export function OutpostValleysSummary({ seed, level, answer }: { seed: number; level: unknown; answer: string }) {
  const run = useMemo(() => {
    try {
      return replayValleysRun(seed, answer, level);
    } catch {
      return null;
    }
  }, [seed, level, answer]);
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    setW(Math.floor(el.clientWidth));
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setW(Math.floor(el.clientWidth)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const h = w > 0 ? Math.round((w * 426) / 359) : 0;
  useEffect(() => {
    const c = canvas.current, ctx = c?.getContext("2d");
    if (!c || !ctx || !run || w <= 0) return;
    const ratio = canvasRatio();
    c.width = Math.round(w * ratio);
    c.height = Math.round(h * ratio);
    const paint = () => {
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      drawVyStill(ctx, run.state, { width: w, height: h });
    };
    paint();
    return onOutpostPaint(paint);
  }, [run, w, h]);
  if (!run) return null;
  const words = valleysSummaryWords(run);
  return (
    <div data-outpost-summary="" className="flex w-full flex-col gap-2">
      <div className="flex w-full flex-wrap items-baseline justify-between gap-x-3 gap-y-1 rounded-lg bg-black/30 px-3 py-2">
        <span data-run-stat="built" className="text-sm font-bold text-foreground">
          {words.left}
        </span>
        <span data-run-stat="health" className="text-sm font-bold" style={{ color: "var(--jz-gold-ink)" }}>
          {words.right}
        </span>
      </div>
      <div ref={box} className="w-full overflow-hidden rounded-xl">
        <canvas ref={canvas} role="img" aria-label={`The valley as the run left it: ${words.left}, ${words.right}`} data-outpost-summary-map="" style={{ width: w, height: h, display: "block" }} />
      </div>
    </div>
  );
}
