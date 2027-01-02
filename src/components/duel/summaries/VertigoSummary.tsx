/**
 * Vertigo's run summary on the answer reveal (Dec 2026; display only; the signed mockup's option B reveal, #752): the
 * course unrolled into three columns with this player's line on it (hops dashed, boosts amber, gems taken and missed),
 * and over it the run in plain words. Built by watching the server's own replay of this player's stored log
 * (vgSummaryCollector); nothing is sent or stored.
 */
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { vrShare } from "@/lib/arcade/vertigoRoll";
import type { RunSummaryProps } from "@/components/duel/runSummary";
import { canvasRatio } from "@/lib/battery";
import { drawVertigoSummary, vgSummaryHeight } from "@/lib/arcade/vertigoSummary.renderer";
import { onVertigoArt, preloadVertigoArt, vertigoArtVersion } from "@/lib/arcade/vertigoArt.renderer";
import { VERTIGO_REV_ROLL } from "@/lib/arcade/vertigo";
import { drawVertigoRollSummary, vrSummaryCollector, vrSummaryHeight, vrSummaryWords } from "@/lib/arcade/vertigoRollSummary.renderer";
import { vgSummaryCollector, vgSummaryWords } from "@/lib/arcade/vertigoSummary";
import { replayVertigoRollRun, replayVertigoRun } from "@/lib/duel/vertigo";

const noArt = () => 0;

function VertigoSummary({ puzzle, myAnswer }: RunSummaryProps) {
  const data = puzzle.type === "vertigo" ? puzzle : null;
  const sum = useMemo(() => {
    if (!data || !myAnswer) return null;
    try {
      // The server's own replay of the stored log, watched (display only): the summary is the run that was scored.
      if ((data.vertigoRev ?? 1) >= VERTIGO_REV_ROLL) {
        const c = vrSummaryCollector();
        return c.finish(replayVertigoRollRun(data.seed, myAnswer, data.level, c.observe).state);
      }
      const c = vgSummaryCollector();
      const r = replayVertigoRun(data.seed, myAnswer, data.vertigoRev, data.level, c.observe);
      return c.finish(r.state);
    } catch {
      return null;
    }
  }, [data, myAnswer]);
  const rolls = sum && "roll" in sum;
  const race = Boolean(sum?.falls);
  useEffect(() => (race ? preloadVertigoArt() : undefined), [race]);
  const art = useSyncExternalStore(onVertigoArt, vertigoArtVersion, noArt);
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
  const h = w > 0 ? (rolls ? vrSummaryHeight(w) : vgSummaryHeight(w)) : 0;
  useEffect(() => {
    const c = canvas.current;
    if (!c || !sum || w <= 0) return;
    const ratio = canvasRatio();
    c.width = Math.round(w * ratio);
    c.height = Math.round(h * ratio);
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    if ("roll" in sum) drawVertigoRollSummary(ctx, w, h, sum);
    else drawVertigoSummary(ctx, w, h, sum);
  }, [sum, w, h, art]);
  if (!sum) return null;
  const words = "roll" in sum ? vrSummaryWords(sum) : vgSummaryWords(sum);
  const gems = "roll" in sum ? 0 : sum.gems;
  const total = "roll" in sum ? 0 : sum.got.length;
  // vertigoRev 2 is a race: the finish time in the gems' place.
  const time = sum.falls ? (sum.state.ended === 1 ? `${(Math.floor((sum.state.endTick * 100) / 60) / 100).toFixed(2)} s` : "roll" in sum ? `${vrShare(sum.state, 100)}% reached` : "No finish") : null;
  const label = `The course unrolled: ${words.title.toLowerCase()}, ${time ? time.toLowerCase() : `${gems} of ${total} gems`}, ${words.sub.toLowerCase()}`;
  return (
    <div data-vertigo-summary="" className="flex w-full flex-col gap-2">
      <div className="flex w-full flex-wrap items-baseline justify-between gap-x-3 gap-y-1 rounded-lg bg-black/30 px-3 py-2">
        <span data-run-stat="run" className="text-sm font-bold text-foreground">
          {`${words.title}, ${words.sub.charAt(0).toLowerCase()}${words.sub.slice(1)}`}
        </span>
        <span data-run-stat={time ? "time" : "gems"} className="text-sm font-bold" style={{ color: "var(--jz-gold-ink)" }}>
          {time ?? `${gems}/${total} gems`}
        </span>
      </div>
      <div ref={box} className="w-full overflow-hidden rounded-xl">
        <canvas ref={canvas} role="img" aria-label={label} data-vertigo-summary-course="" style={{ width: w, height: h, display: "block" }} />
      </div>
    </div>
  );
}

// The course depends on the stored run. Its width and art subscriptions
// still redraw it when the available pixels change.
export default memo(VertigoSummary, (a, b) => a.puzzle === b.puzzle && a.myAnswer === b.myAnswer);
