/**
 * Score profiles on the same deal slots and a test of the floor signal.
 * This uses the proof player's standard hands. One try per hand is scored.
 * The separate --prove run takes the solver's best of twelve and checks
 * each winning log at the same gradeAnswer entry used by a room.
 */
import { FRAGILE_TIME_MS } from "../../../src/lib/duel/types";
import { LEVELS } from "../../../src/lib/levels/levels";
import { fragileOracle, fragilePlay, fragileServerRun } from "../../fragile-player";
import { generateFragile } from "../../../src/lib/duel/fragileDeal.server";
import {
  FR_FP,
  FR_FLOOR_Y,
  FR_POP,
  fragileInit,
  fragileStep,
} from "../../../src/lib/arcade/fragile";
import { replayAudit } from "./replay";

const audit = replayAudit();
const prove = process.argv.includes("--prove");
// The original build painted e.x directly. Its code predates this renderer.
const forecast = process.argv.includes("--forecast")
  ? (await import("../../../src/lib/arcade/fragileGuides.renderer")).fragileLanding
  : null;
const sample = process.argv.includes("--through-sampler");
const sampler = sample
  ? (await import("../../../src/puzzles/fragileControls")).fragileControls
  : null;
const fit = sample ? (await import("../../../src/lib/arcade/fragile.renderer")).fragileFit : null;
const count = prove ? 200 : 24;
const median = (ns: number[]) => {
  const a = [...ns].sort((a, b) => a - b);
  return (a[Math.floor(a.length / 2)]! + a[Math.floor((a.length - 1) / 2)]!) / 2;
};
const mean = (ns: number[]) => +(ns.reduce((a, b) => a + b, 0) / ns.length).toFixed(2);

for (const level of LEVELS) {
  let perfect = 0,
    positions = 0,
    overlap = 0,
    strokes = 0,
    unbanked = 0;
  const offsets: number[] = [];
  const scores = { beginner: [] as number[], good: [] as number[], great: [] as number[] };
  for (let deal = 0; deal < count; ++deal) {
    const p = generateFragile(deal, level);
    if (prove) {
      const run = fragileOracle(p.seed, level);
      if (!run) throw Error("Oracle failed " + p.seed);
      // A server log would be little use if its moves could not be made
      // on the canvas. Recover the stroke at each CSS fit and insist that
      // the control emits the exact event on each tick before grading.
      if (sampler && fit) {
        for (const [width, height] of [
          [375, 599],
          [390, 776],
          [426, 768],
        ] as const) {
          const { ox, oy, k } = fit(width, height);
          const c = sampler({ area: { width, height }, down: false });
          let down = false;
          for (const e of run.events) {
            c.pointer(
              !e.c ? "up" : down ? "move" : "down",
              ((ox + k * e.a) * 390) / width,
              ((oy + k * e.b) * 700) / height,
            );
            const p = c.tickInput();
            if (!p || p.k !== e.k || p.a !== e.a || p.b !== e.b || p.c !== e.c || c.tickInput()) {
              throw Error(
                "Sampler mismatch " + JSON.stringify({ level, deal, width, height, e, p }),
              );
            }
            down = !!e.c;
            positions++;
          }
        }
      }
      const left = Math.max(0, FRAGILE_TIME_MS - Math.ceil((run.result.state.tick * 1000) / 60));
      const grade = audit.grade(p, run.raw, left, undefined, left);
      if (grade.score !== 200 || !grade.isCorrect || grade.extra?.flagged)
        throw Error("Grade failed " + p.seed);
      perfect++;
      continue;
    }
    for (const hand of ["beginner", "good", "great"] as const) {
      const run = fragilePlay(p.seed, level, hand);
      const server = fragileServerRun(p.seed, level, run);
      const left = Math.max(0, FRAGILE_TIME_MS - Math.ceil((run.state.tick * 1000) / 60));
      const grade = audit.grade(p, server.raw, left, undefined, left);
      if (grade.score !== server.result.score || server.result.flagged)
        throw Error("Server disagreed " + p.seed);
      scores[hand].push(grade.score);
      if (hand !== "good") continue;
      let s = fragileInit(p.seed, level);
      const byTick = new Map(run.events.map((e) => [e.t, e]));
      const hit = new Set<number>();
      // Read the bottom marker as a falling globe comes within 100 px of the floor.
      const approach = new Map<number, number>();
      while (!s.ended) {
        const next = fragileStep(s, byTick.get(s.tick + 1) ?? null);
        for (const e of s.up) {
          if (e.vy <= 0) approach.delete(e.id);
          else if (FR_FLOOR_Y - e.y / FR_FP <= 100 && !approach.has(e.id))
            approach.set(e.id, forecast ? forecast(s, e) : e.x / FR_FP);
        }
        for (const pop of next.pops) {
          if (pop.t !== next.tick) continue;
          if (pop.k === FR_POP.flick || pop.k === FR_POP.launch) hit.add(pop.z);
          if (pop.k === FR_POP.smash && pop.y === FR_FLOOR_Y && approach.has(pop.z)) {
            unbanked++;
            offsets.push(Math.abs(approach.get(pop.z)! - pop.x));
          }
        }
        if (s.down && !next.down) {
          if (hit.size) strokes++;
          if (hit.size > 1) overlap++;
          hit.clear();
        }
        s = next;
      }
    }
  }
  if (prove)
    console.log(level, perfect, "of", count, "through gradeAnswer", positions, "positions sampled");
  else
    console.log(
      level,
      JSON.stringify({
        scores: Object.fromEntries(
          Object.entries(scores).map(([h, ns]) => [
            h,
            { median: median(ns), mean: mean(ns), perfect: ns.filter((n) => n === 200).length },
          ]),
        ),
        overlap,
        strokes,
        unbanked,
        medianOffset: median(offsets),
        maxOffset: Math.max(0, ...offsets),
      }),
    );
}
audit.close();
