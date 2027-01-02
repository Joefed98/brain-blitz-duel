/**
 * Downhill's picture of the run on the answer reveal (display only; the gallery's reveal, #724): the whole course from
 * high above the start with the run's line in gold and each gate's mark (green made, red missed; on downhillRev 4 green clean, red lost), in 3D when the 3D
 * engine draws the game (lib/three/games/downhill3d.ts paintDownhillReveal), else, and always for the long mountain, the
 * same course drawn flat from above.
 * Under it the legend: gates, gold flags and the time against par (downhillRev 2: the adjusted time, its two splits and
 * this device's best at the level). The stored breakdown follows in the reveal's own rows.
 */
import { useEffect, useMemo, useRef, useState } from "react";

import { downhillClean, downhillGateCount, downhillGameFor, downhillClock, downhillRace, downhillTime, downhillWorld, DH_GOLD, DOWNHILL_REV_V3, type DownhillState } from "@/lib/arcade/downhill";
import { downhillGap, downhillSplitGaps, readDownhillBest } from "@/lib/arcade/downhillBest";
import { paintDownhillRevealFlat } from "@/lib/arcade/downhill.renderer";
import { downhillDealOf, decodeDownhillRun } from "@/lib/duel/downhill";
import { threeConditionsHold, threeViewWanted } from "@/lib/three/gate";
import type { RunPictureProps } from "./types";

/** The picture's shape (the gallery's: 357 × 525). */
const ASPECT = 357 / 525;

interface Trace {
  state: DownhillState;
  /** His line down the hill, px (every 6 ticks). */
  line: [number, number][];
}

function traceRun(seed: number, raw: string, level: DownhillState["level"] | null, rev: number, parAt?: readonly number[]): Trace | null {
  let events;
  try {
    events = decodeDownhillRun(raw).events;
  } catch {
    return null;
  }
  const game = downhillGameFor(level ?? null, rev, parAt);
  const at = new Map(events.map((e) => [e.t, e]));
  let s = game.init(seed);
  const line: [number, number][] = [[s.px / 256, s.py / 256]];
  while (!game.isOver(s)) {
    s = game.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % 6 === 0 || game.isOver(s)) line.push([s.px / 256, s.py / 256]);
  }
  return { state: s, line };
}

export function DownhillRunPicture({ puzzle, myAnswer }: RunPictureProps) {
  const deal = downhillDealOf(puzzle);
  const trace = useMemo(() => (deal ? traceRun(deal.seed, myAnswer, deal.level ?? null, deal.downhillRev, deal.parAt) : null), [deal?.seed, deal?.level, deal?.downhillRev, myAnswer]);
  const box = useRef<HTMLDivElement>(null);
  const flat = useRef<HTMLCanvasElement>(null);
  const gl = useRef<HTMLCanvasElement>(null);
  const [three, setThree] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!trace || !el) return;
    const w = Math.round(el.clientWidth);
    // The box keeps the course's shape until the screen is short, then caps its height so the legend stays in view.
    const h = Math.round(el.clientHeight || w / ASPECT);
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    let dispose: (() => void) | null = null;
    let gone = false;
    const drawFlat = () => {
      const c = flat.current;
      if (!c) return;
      c.width = Math.round(w * ratio);
      c.height = Math.round(h * ratio);
      const ctx = c.getContext("2d");
      if (!ctx) return;
      ctx.scale(ratio, ratio);
      paintDownhillRevealFlat(ctx, trace.state, trace.line, w, h);
    };
    drawFlat();
    // The long mountain (downhillRev 3 on) is a mile of 30 m piste: seen whole in 3D its gates are specks, so it stays the map.
    if (trace.state.rev < DOWNHILL_REV_V3 && threeViewWanted("downhill") && threeConditionsHold() && gl.current) {
      const canvas = gl.current;
      void import("@/lib/three/games/downhill3d")
        .then((m) => m.paintDownhillReveal(canvas, trace.state, trace.line, { width: w, height: h }, ratio))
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
      dispose?.();
    };
  }, [trace]);

  if (!trace) return null;
  const s = trace.state;
  const time = s.ended === 1 ? `${downhillClock(downhillTime(s))} · par ${downhillClock(s.plan.par)}` : "Out of time";
  const race = downhillRace(s.rev);
  const best = race ? readDownhillBest(s.level, s.rev) : null;
  const splits = race ? downhillSplitGaps(s).map((gap, i) => `Split ${i + 1}: ${downhillClock(s.splits![i]!)} (${downhillGap(gap)})`) : [];
  const dot = (colour: string) => <span aria-hidden="true" style={{ display: "inline-block", width: 10, height: 10, borderRadius: 5, background: colour, marginRight: 6 }} />;
  return (
    <div data-downhill-run-picture="" style={{ display: "flex", width: "100%", flexDirection: "column", gap: 10, fontFamily: "var(--jz-font)" }}>
      <div ref={box} role="img" aria-label="Your line down the course" style={{ position: "relative", width: "100%", aspectRatio: `${ASPECT}`, maxHeight: "max(40svh, calc(100svh - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px) - 308px))", borderRadius: 12, overflow: "hidden", border: "1px solid var(--jz-line)" }}>
        <canvas ref={flat} aria-hidden="true" data-downhill-reveal-flat="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", visibility: three ? "hidden" : "visible" }} />
        <canvas ref={gl} aria-hidden="true" data-downhill-reveal-3d="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", visibility: three ? "visible" : "hidden" }} />
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", rowGap: 4, fontSize: 14, fontWeight: 600, color: "var(--jz-text-2)", fontVariantNumeric: "tabular-nums" }}>
        <span>
          {dot("var(--jz-win)")}
          {s.plan.race ? `${s.passed} of ${downhillGateCount(s)} gates` : downhillWorld(s.rev).cleanMax ? `${downhillClean(s)} of ${s.plan.gates.length} gates clean` : `${s.passed} of ${s.plan.gates.length} gates`}
        </span>
        {race ? (
          <span>{s.missed ? `${s.missed} missed · +${(s.missed * downhillWorld(s.rev).missTicks) / 60} s` : "No missed gates"}</span>
        ) : (
          <span>
            {dot("var(--jz-gold)")}
            {`${s.gold} of ${DH_GOLD} gold flags`}
          </span>
        )}
        <span>{time}</span>
        {splits.map((line) => (
          <span key={line}>{line}</span>
        ))}
        {best && <span>{`Your best against par: ${downhillGap(best.finish)}`}</span>}
      </div>
    </div>
  );
}
