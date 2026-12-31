/** Paired Landing Lights measurements. No pass criteria. Run with bun scripts/audit-dec30/landing.ts. */
import {
  LANDING_LEVELS, landingAdvance, landingInit, landingIsOver, landingLevelSpec,
  LL_FP, LL_H, LL_W, LL_RUN_TICKS,
} from "../../src/lib/arcade/landing";
import { dealLanding } from "../../src/lib/arcade/landingDeal";
import { generatePuzzle } from "../../src/lib/duel/generate.server";
import { gradeAnswer } from "../../src/lib/duel/gradeAnswer.server";
import type { LandingPuzzleData } from "../../src/lib/duel/landing";
import { landingPhoneRun } from "../landing-run";

for (const level of LANDING_LEVELS) {
  for (const landingRev of [2, 3]) {
    const rows = Array.from({ length: 12 }, (_, i) => {
      const bankSeed = i ? 0x4c11 + (i - 1) * 7919 : 41;
      const stored = generatePuzzle("landing", { bankSeed, level }) as LandingPuzzleData;
      const { arrivals, events } = dealLanding(stored.seed, level, landingRev);
      const puzzle = { ...stored, arrivals, landingRev };
      const grade = (log: typeof events) => {
        const run = landingPhoneRun(puzzle, log);
        return gradeAnswer(puzzle, run.answer, 2500).score;
      };
      const goal = landingLevelSpec(level).goal;
      const s = landingInit(level, arrivals, landingRev);
      let first = 0;
      let goalAt = 0;
      let gap = 0;
      let empty = 0;
      let peak = 0;
      let command = 0;
      while (!landingIsOver(s)) {
        landingAdvance(s, events[command]?.t === s.tick + 1 ? events[command++]! : null);
        const visible = s.planes.filter((p) => p.x >= 0 && p.x <= LL_W * LL_FP && p.y >= 0 && p.y <= LL_H * LL_FP).length;
        if (!first && visible) first = s.tick;
        if (!goalAt && s.pts >= goal) goalAt = s.tick;
        empty = visible ? 0 : empty + 1;
        gap = Math.max(gap, empty);
        peak = Math.max(peak, visible);
      }
      const drags: (typeof events)[] = [];
      for (const event of events) {
        if (!drags.length || !drags.at(-1)!.at(-1)!.c) drags.push([]);
        drags.at(-1)!.push(event);
      }
      const all = grade(events);
      const good = grade(drags.slice(0, -1).flat());
      const lastLanding = s.landings.at(-1)?.id;
      const skipLanded = grade(drags.filter((_, j) => j !== lastLanding).flat());
      return {
        goalAt, first, gap, peak, total: s.pts, inAir: s.planes.length,
        lastWait: LL_RUN_TICKS - (s.landings.at(-1)?.tick ?? 0),
        good, all, missedStillFull: Number(good === 200), skipLanded,
        landedStillFull: Number(skipLanded === 200), edge: all - good,
      };
    });
    const keys = Object.keys(rows[0]!) as (keyof (typeof rows)[number])[];
    const avg = (key: keyof (typeof rows)[number]) => Number((rows.reduce((n, row) => n + row[key], 0) / rows.length).toFixed(2));
    console.log(JSON.stringify({ level, landingRev, seed41: rows[0], mean: Object.fromEntries(keys.map((k) => [k, avg(k)])) }));
  }
}
