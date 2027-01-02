/**
 * The computer players on caves that are not in the deal: bun scripts/flip-race/players.ts [caves=20] [levels] [players]
 * A player may have one skill taken away: master-late, master-charge, master-slide, master-crystal.
 */
import { FR_MS, FR_RUN_TICKS } from "../../src/lib/arcade/flipRace";
import { FR_KINDS, FR_LEVEL_NAMES, type FrLevel } from "../../src/lib/arcade/flipRaceCourse";
import { play, SKILLS, type Skill } from "./pilot";

const LESS: Record<string, Partial<Skill>> = { late: { brave: 0, edge: 0.34 }, charge: { plan: 0 }, slide: { slides: 0 }, crystal: { fast: 0, plan: 0 } };
export function skillOf(name: string): Skill {
  const [who, less] = name.split("-") as [keyof typeof SKILLS, string | undefined];
  return { ...SKILLS[who], ...(less ? LESS[less] : {}) };
}
if (import.meta.main) {
  const n = Number(process.argv[2] ?? 20), levels = (process.argv[3] ?? FR_LEVEL_NAMES.join(",")).split(",") as FrLevel[], who = (process.argv[4] ?? "master,good,beginner").split(",");
  const avg = (a: number[]): number => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length), f = (x: number, d = 1): string => x.toFixed(d);
  console.log("| Level | Player | Home | Time, mean (quickest to slowest) | To spare | Way run | Hits | Top speed | Leaps | Late | Smashes | Slides |\n| --- | --- | --: | --- | --: | --: | --: | --: | --: | --: | --: | --: |");
  for (const level of levels)
    for (const name of who) {
      const runs = Array.from({ length: n }, (_, i) => play(1_000_003 + i * 7919, level, skillOf(name), 7 + i)), home = runs.filter((r) => r.state.done).map((r) => r.state.done / 60), M = (g: (s: (typeof runs)[0]["state"]) => number): number => avg(runs.map((r) => g(r.state)));
      const way = M((s) => (100 * s.z) / 65536) / 100;
      const len = runs[0]!.state.done ? runs[0]!.state.z / 65536 : 0;
      const kinds: Record<string, number> = {};
      for (const r of runs) for (const h of r.hits) kinds[FR_KINDS[h]!] = (kinds[FR_KINDS[h]!] ?? 0) + 1;
      console.log(`| ${level} | ${name} | ${home.length}/${n} | ${home.length ? `${f(avg(home))} s (${f(Math.min(...home))} to ${f(Math.max(...home))})` : "–"} | ${home.length ? f(FR_RUN_TICKS / 60 - avg(home)) : "–"} | ${f(way, 0)} m | ${f(M((s) => s.hits))} | ${f(M((s) => s.top / FR_MS), 0)} | ${f(M((s) => s.leaps), 0)} | ${f(M((s) => s.lates), 0)} | ${f(M((s) => s.smashes))} | ${f(M((s) => s.slides))} |${process.env.HITS ? " " + JSON.stringify(kinds) : ""}`);
      void len;
    }
}
