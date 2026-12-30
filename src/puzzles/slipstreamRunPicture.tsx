/**
 * Slipstream's picture of the race on the answer reveal (display only; the gallery's reveal, #725 round 3): the oval
 * from straight above with your line over it, cyan where you drafted and gold where you swooped or sprinted, a white
 * dot at each pass, in 3D when the 3D engine draws the game (lib/three/games/slipstream3d.ts paintSlipstreamReveal),
 * else the same oval drawn flat. Under it the legend: drafting, swoops and sprints, your place and passes. The stored
 * breakdown follows in the reveal's own rows.
 */
import { useEffect, useMemo, useRef, useState } from "react";

import { popcount, slipstreamGameFor, SLIPSTREAM_REV_2, SS_M, SS_RIVALS, type SlipstreamState } from "@/lib/arcade/slipstream";
import { ordinal, paintSlipstreamRevealFlat, type SlipstreamRaceLine } from "@/lib/arcade/slipstream.renderer";
import { slipstreamRideE } from "@/lib/arcade/slipstreamView";
import { decodeSlipstreamRun, slipstreamDealOf } from "@/lib/duel/slipstream";
import { threeConditionsHold, threeViewWanted } from "@/lib/three/gate";
import type { RunPictureProps } from "./types";

/** The picture's shape (the gallery's reveal: the oval upright). */
const ASPECT = 357 / 480;

interface Trace {
  state: SlipstreamState;
  race: SlipstreamRaceLine;
}

/** What you were doing on a tick: 2 swooping or sprinting, 1 in a slipstream, 0 riding. */
const kindOf = (s: SlipstreamState): 0 | 1 | 2 => ((s.sprint === 1 && s.energy > 0) || s.boost > 0 || s.height > 0 ? 2 : s.draft >= 0 || s.cover >= 0 ? 1 : 0);

export function traceSlipstreamRace(seed: number, raw: string, level: SlipstreamState["level"] | null, rev?: number): Trace | null {
  let events;
  try {
    events = decodeSlipstreamRun(raw).events;
  } catch {
    return null;
  }
  const game = slipstreamGameFor(level ?? null, rev);
  const at = new Map(events.map((e) => [e.t, e]));
  let s = game.init(seed);
  const line: { s: number; e: number; kind: 0 | 1 | 2 }[] = [{ s: s.pos / SS_M, e: slipstreamRideE(s.lat, s.height), kind: 0 }];
  const passes: { s: number; e: number }[] = [];
  while (!game.isOver(s)) {
    const was = s.passes;
    s = game.step(s, at.get(s.tick + 1) ?? null);
    const here = { s: s.pos / SS_M, e: slipstreamRideE(s.lat, s.height) };
    if (s.passes > was) passes.push(here);
    if (s.tick % 6 === 0 || game.isOver(s)) line.push({ ...here, kind: kindOf(s) });
  }
  return { state: s, race: { line, passes, day: s.rev >= SLIPSTREAM_REV_2 } };
}

export function SlipstreamRunPicture({ puzzle, myAnswer }: RunPictureProps) {
  const deal = slipstreamDealOf(puzzle);
  const trace = useMemo(() => (deal ? traceSlipstreamRace(deal.seed, myAnswer, deal.level ?? null, deal.slipstreamRev) : null), [deal?.seed, deal?.level, deal?.slipstreamRev, myAnswer]);
  const box = useRef<HTMLDivElement>(null);
  const flat = useRef<HTMLCanvasElement>(null);
  const gl = useRef<HTMLCanvasElement>(null);
  const [three, setThree] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!trace || !el) return;
    let dispose: (() => void) | null = null;
    let gone = false;
    let w = 0, h = 0, ratio = 0;
    const c = flat.current;
    const draw = () => {
      if (!c || !el.clientWidth) return;
      const width = el.clientWidth;
      const height = el.clientHeight || Math.round(width / ASPECT);
      const scale = Math.min(2, window.devicePixelRatio || 1);
      if (width === w && height === h && scale === ratio) return;
      w = width;
      h = height;
      ratio = scale;
      c.width = Math.round(w * ratio);
      c.height = Math.round(h * ratio);
      const ctx = c.getContext("2d");
      if (ctx) {
        ctx.scale(ratio, ratio);
        paintSlipstreamRevealFlat(ctx, trace.race, w, h);
      }
    };
    draw();
    setThree(false);
    // A height cap can change the aspect ratio as the column widens. Refit the oval to the new box.
    const watch = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(draw);
    watch?.observe(el);
    window.addEventListener("resize", draw);
    // The signed look (slipstreamRev 2) is drawn flat in its own daylight; the 3D oval is the first stamp's night hall.
    if (w && h && !trace.race.day && threeViewWanted("slipstream") && threeConditionsHold() && gl.current) {
      const canvas = gl.current;
      void import("@/lib/three/games/slipstream3d")
        .then((m) => gone ? null : m.paintSlipstreamReveal(canvas, trace.state, trace.race, { width: w, height: h }, ratio))
        .then((d) => {
          if (gone) d?.();
          else if (d) {
            dispose = d;
            setThree(true);
          }
        })
        .catch(() => undefined);
    }
    return () => {
      gone = true;
      watch?.disconnect();
      window.removeEventListener("resize", draw);
      dispose?.();
    };
  }, [trace]);

  if (!trace) return null;
  const s = trace.state;
  const place = s.ended === 1 ? `${ordinal(1 + SS_RIVALS - popcount(s.beaten))} of ${SS_RIVALS + 1}` : "Out of time";
  const dot = (colour: string) => <span aria-hidden="true" style={{ display: "inline-block", width: 10, height: 10, borderRadius: 5, background: colour, marginRight: 6 }} />;
  return (
    <div data-slipstream-run-picture="" style={{ display: "flex", width: "100%", flexDirection: "column", gap: 10, fontFamily: "var(--jz-font)" }}>
      <div ref={box} role="img" aria-label="Your ride round the track" style={{ position: "relative", width: "100%", aspectRatio: `${ASPECT}`, maxHeight: "40svh", borderRadius: 12, overflow: "hidden", border: "1px solid var(--jz-line)" }}>
        <canvas ref={flat} aria-hidden="true" data-slipstream-reveal-flat="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", visibility: three ? "hidden" : "visible" }} />
        <canvas ref={gl} aria-hidden="true" data-slipstream-reveal-3d="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", visibility: three ? "visible" : "hidden" }} />
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", rowGap: 4, fontSize: 14, fontWeight: 600, color: "var(--jz-text-2)", fontVariantNumeric: "tabular-nums" }}>
        <span>
          {dot("var(--jz-cyan)")}
          Drafting
        </span>
        <span>
          {dot("var(--jz-gold)")}
          Swoops and sprints
        </span>
        <span>{`${place} · ${s.passes} pass${s.passes === 1 ? "" : "es"}`}</span>
      </div>
    </div>
  );
}
