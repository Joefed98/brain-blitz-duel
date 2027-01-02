/**
 * Outpost's run summary on the answer reveal (Dec 2026; display only; the signed mockup's option B reveal, #752): over
 * the picture, what the run built and fired and the hearts it lost; the picture is the map as the run left it, the two
 * specials that did the most labelled on their towers. Built by watching the server's own replay of this player's stored
 * log (opSummaryCollector); nothing is sent or stored.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { RunSummaryProps } from "@/components/duel/runSummary";
import { canvasRatio } from "@/lib/battery";
import { drawOutpostSummary, opSummaryHeight } from "@/lib/arcade/outpost.renderer";
import { opSummaryCollector, opSummaryWords } from "@/lib/arcade/outpostSummary";
import { OUTPOST_REV_VALLEYS } from "@/lib/arcade/outpostValleys";
import { replayOutpostRun } from "@/lib/duel/outpost";
import { OutpostValleysSummary } from "./OutpostValleysSummary";

export default function OutpostSummary(props: RunSummaryProps) {
  const { puzzle, myAnswer } = props;
  if (puzzle.type === "outpost" && puzzle.outpostRev === OUTPOST_REV_VALLEYS)
    return myAnswer ? <OutpostValleysSummary seed={puzzle.seed} level={puzzle.level} answer={myAnswer} /> : null;
  return <CrossingSummary {...props} />;
}

function CrossingSummary({ puzzle, myAnswer }: RunSummaryProps) {
  const data = puzzle.type === "outpost" ? puzzle : null;
  const sum = useMemo(() => {
    if (!data || !myAnswer) return null;
    try {
      // The server's own replay of the stored log, watched (display only): the summary is the run that was scored.
      const c = opSummaryCollector();
      const r = replayOutpostRun(data.seed, myAnswer, data.outpostRev, (data as { level?: unknown }).level, c.observe);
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
  const h = w > 0 ? opSummaryHeight(w) : 0;
  useEffect(() => {
    const c = canvas.current;
    if (!c || !sum || w <= 0) return;
    const ratio = canvasRatio();
    c.width = Math.round(w * ratio);
    c.height = Math.round(h * ratio);
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    drawOutpostSummary(ctx, w, h, sum);
  }, [sum, w, h]);
  if (!sum) return null;
  const words = opSummaryWords(sum);
  const label = `The outpost as the run left it: ${words.left}, ${words.right}`;
  return (
    <div data-outpost-summary="" className="flex w-full flex-col gap-2">
      <div className="flex w-full flex-wrap items-baseline justify-between gap-x-3 gap-y-1 rounded-lg bg-black/30 px-3 py-2">
        <span data-run-stat="built" className="text-sm font-bold text-foreground">
          {words.left}
        </span>
        <span data-run-stat="hearts" className="text-sm font-bold" style={{ color: "var(--jz-gold-ink)" }}>
          Wave {sum.state.wv} · {words.right}
        </span>
      </div>
      <div ref={box} className="w-full overflow-hidden rounded-xl">
        <canvas ref={canvas} role="img" aria-label={label} data-outpost-summary-map="" style={{ width: w, height: h, display: "block" }} />
      </div>
    </div>
  );
}
