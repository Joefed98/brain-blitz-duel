/**
 * Puck Rush's run summary on the answer reveal (Dec 2026; display only; the signed mockup's reveal, #752): the whole
 * table through the reveal camera, every shot's path on it (goals gold, saves cyan, misses faint) with the best
 * read-beating goal tagged, and over it the run in plain words ("15 shots, 10 goals", "Best: the curl past the
 * keeper"). Built by watching the server's own replay of this player's stored log (prSummaryCollector); nothing is sent or stored.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { RunSummaryProps } from "@/components/duel/runSummary";
import { canvasRatio } from "@/lib/battery";
import { drawPuckRushSummary, prSummaryHeight } from "@/lib/arcade/puckrush.renderer";
import { PUCKRUSH_REVEAL_ART } from "@/lib/arcade/puckrushLook.renderer";
import { prBestWords, prSummaryCollector } from "@/lib/arcade/puckrushSummary";
import { whenSportsSprites } from "@/lib/arcade/sportsSprites";
import { replayPuckRushRun } from "@/lib/duel/puckrush";

export default function PuckRushSummary({ puzzle, myAnswer }: RunSummaryProps) {
  const data = puzzle.type === "puckrush" ? puzzle : null;
  const sum = useMemo(() => {
    if (!data || !myAnswer) return null;
    try {
      // The server's own replay of the stored log, watched (display only): the summary is the run that was scored.
      const c = prSummaryCollector();
      const r = replayPuckRushRun(data.seed, myAnswer, data.puckRev, data.level, c.observe);
      return c.finish(r.state);
    } catch {
      return null;
    }
  }, [data, myAnswer]);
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
  const h = w > 0 ? prSummaryHeight(w) : 0;
  useEffect(() => {
    const c = canvas.current;
    if (!c || !sum || w <= 0) return;
    const ratio = canvasRatio();
    c.width = Math.round(w * ratio);
    c.height = Math.round(h * ratio);
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    drawPuckRushSummary(ctx, w, h, sum);
    // The table's picture may still be on its way: draw again once it is here.
    let live = true;
    void whenSportsSprites("puckrush", PUCKRUSH_REVEAL_ART).then(() => {
      if (live) drawPuckRushSummary(ctx, w, h, sum);
    });
    return () => {
      live = false;
    };
  }, [sum, w, h]);
  if (!sum) return null;
  const shots = sum.shots.length;
  const best = prBestWords(sum);
  const label = `The table at the end: ${shots} ${shots === 1 ? "shot" : "shots"}, ${sum.goals} ${sum.goals === 1 ? "goal" : "goals"}, ${sum.saves} saved`;
  return (
    <div data-puckrush-summary="" className="flex w-full flex-col gap-2">
      <div className="flex w-full flex-wrap items-baseline justify-between gap-x-3 gap-y-1 rounded-lg bg-black/30 px-3 py-2">
        <span data-run-stat="shots" className="text-sm font-bold text-foreground">
          {`${shots} ${shots === 1 ? "shot" : "shots"}, ${sum.goals} ${sum.goals === 1 ? "goal" : "goals"}`}
        </span>
        {best ? (
          <span data-run-stat="best" className="text-sm font-bold" style={{ color: "var(--jz-gold-ink)" }}>
            {`Best: ${best}`}
          </span>
        ) : null}
      </div>
      <div ref={box} className="w-full overflow-hidden rounded-xl">
        <canvas ref={canvas} role="img" aria-label={label} data-puckrush-summary-table="" style={{ width: w, height: h, display: "block" }} />
      </div>
    </div>
  );
}
