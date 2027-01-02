/**
 * Measures Grappler's forest race (swingRev 24) with made-up players (players.ts; none of them is a person).
 *
 *   bun scripts/grappler/tune.ts table [courses=24] [level…]     the three strengths and the best, on the same courses
 *   bun scripts/grappler/tune.ts skills [courses=24] [level…]    the master on the same courses without one skill at a time
 *   bun scripts/grappler/tune.ts routine [courses=24] [level…]   can one learned set of moves win?
 * Runs one process a core. --dealt: the courses rooms deal, with their proved best (else fresh seeds, not in any deal).
 */
import { grCourse } from "../../src/lib/arcade/grapplerCourse";
import { GR_LEVEL_NAMES, type GrLevel } from "../../src/lib/arcade/grapplerLevels";
import { GR_RUN_TICKS, grScore } from "../../src/lib/arcade/grapplerRace";
import { against, noCanopy, pace, play, routine, thinker, ROUTINES, type Who, type Without } from "./players";

interface Job {
  level: GrLevel;
  seed: number;
  who: Who | "routine";
  salt: number;
  no?: Without;
  routine?: number;
  best?: number;
}
const KEEP = ["catches", "high", "lows", "pulls", "kicks", "leaps", "overs", "flings", "falls", "knocks", "birds", "slips"] as const;
export type Row = { t: number; far: number; pace: number; score: number; ms: number } & Record<(typeof KEEP)[number], number>;
export function measure(j: Job): Row {
  const at = performance.now(), seed = j.no?.top ? noCanopy(grCourse(j.seed, j.level)) : j.seed;
  const s = play(seed, j.level, j.who === "routine" ? routine(...ROUTINES[j.routine ?? 0]!) : thinker(j.who, j.seed * 31 + j.salt, j.no), { best: j.best });
  const row = { t: s.done / 60, far: Math.min(1, s.far / grCourse(seed, j.level).finish), pace: pace(s), score: grScore(s), ms: performance.now() - at } as Row;
  for (const k of KEEP) row[k] = s[k];
  return row;
}
/** Every job, one process a core. */
export async function all(jobs: Job[]): Promise<Row[]> {
  const n = Math.min(navigator.hardwareConcurrency || 4, jobs.length), out: Row[] = [];
  await Promise.all(
    Array.from({ length: n }, async (_, k) => {
      const mine = jobs.map((_, i) => i).filter((i) => i % n === k);
      const p = Bun.spawn(["bun", import.meta.path, "--jobs"], { stdin: "pipe", stdout: "pipe", stderr: "inherit" });
      p.stdin.write(JSON.stringify(mine.map((i) => jobs[i])));
      await p.stdin.end();
      const rows = JSON.parse(await new Response(p.stdout).text()) as Row[];
      mine.forEach((i, m) => (out[i] = rows[m]!));
    }),
  );
  return out;
}
const mean = (a: number[]): number => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
const mid = (a: number[], f = 0.5): number => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * f))] ?? 0;
const one = (v: number): number => Math.round(v * 10) / 10;

if (import.meta.main) {
  if (process.argv[2] === "--jobs") {
    console.log(JSON.stringify((JSON.parse(await new Response(Bun.stdin.stream()).text()) as Job[]).map(measure)));
    process.exit(0);
  }
  const args = process.argv.slice(2).filter((a) => !a.startsWith("--")), what = args[0] ?? "table", n = Number(args[1] ?? 24);
  const levels = (args.slice(2).length ? args.slice(2) : GR_LEVEL_NAMES) as GrLevel[], dealt = process.argv.includes("--dealt");
  const list = new Map<GrLevel, { seed: number; best?: number }[]>();
  for (const l of levels) {
    const d = dealt ? (await import("../../src/lib/duel/swingDeal24.server")).SWING24_DEAL[l] : null;
    list.set(l, Array.from({ length: n }, (_, i) => (d ? { seed: d[i]![0], best: d[i]![1] } : { seed: against(l, i, 900000) })));
  }
  if (what === "table") {
    const who: Who[] = process.argv.includes("--quick") ? ["master", "good", "beginner"] : ["best", "master", "good", "beginner"], r = await all(levels.flatMap((level) => who.flatMap((w) => list.get(level)!.map((c) => ({ level, ...c, who: w, salt: 5 })))));
    let i = 0;
    for (const level of levels) {
      console.log(`\n${level}`);
      console.table(
        Object.fromEntries(
          who.map((w) => {
            const a = r.slice(i, (i += n)), home = a.filter((q) => q.t), t = home.map((q) => q.t);
            return [w, { home: `${home.length}/${n}`, fastest: one(Math.min(...t)), middle: one(mid(t)), slowest: one(Math.max(...t)), spare: one(90 - mean(t)), "far%": `${Math.round(100 * Math.min(...a.map((q) => q.far)))}-${Math.round(100 * mid(a.map((q) => q.far)))}-${Math.round(100 * Math.max(...a.map((q) => q.far)))}`, score: dealt ? `${Math.min(...a.map((q) => q.score))}-${mid(a.map((q) => q.score))}-${Math.max(...a.map((q) => q.score))}` : "", ...Object.fromEntries(KEEP.map((k) => [k, one(mean(a.map((q) => q[k])))])), ms: Math.round(mean(a.map((q) => q.ms))) }];
          }),
        ),
      );
    }
  }
  if (what === "skills") {
    const offs: [string, Without][] = [["the pump", { pump: true }], ["when to let go", { timing: true }], ["over the top", { over: true }], ["the canopy", { top: true }], ["kicks and leaps", { feet: true }]], salts = [5, 6];
    const jobs = levels.flatMap((level) => [["all of them", {}] as [string, Without], ...offs].flatMap(([, no]) => salts.flatMap((salt) => list.get(level)!.map((c) => ({ level, ...c, who: "master" as const, salt, no }))))), r = await all(jobs), m = n * salts.length;
    let i = 0;
    for (const level of levels) {
      const full = r.slice(i, (i += m));
      console.log(`\n${level}: the master's ${one(mean(full.map((q) => q.pace)))} s and what it loses without`);
      console.table(
        Object.fromEntries(
          offs.map(([name]) => {
            const d = r.slice(i, (i += m)).map((q, k) => q.pace - full[k]!.pace), sd = Math.sqrt(mean(d.map((v) => (v - mean(d)) ** 2)) / Math.max(1, d.length - 1));
            return [name, { seconds: one(mean(d)), "give or take": one(2 * sd), middle: one(mid(d)), "worse on": `${d.filter((v) => v > 0).length}/${m}` }];
          }),
        ),
      );
    }
  }
  if (what === "routine") {
    const r = await all(levels.flatMap((level) => ROUTINES.flatMap((_, routine) => list.get(level)!.map((c) => ({ level, ...c, who: "routine" as const, salt: 0, routine })))));
    let i = 0;
    for (const level of levels)
      console.table(
        ROUTINES.map(([go, pull]) => {
          const a = r.slice(i, (i += n));
          return { level, go, pull, home: `${a.filter((q) => q.t).length}/${n}`, pace: one(mean(a.map((q) => q.pace))), falls: one(mean(a.map((q) => q.falls))) };
        }),
      );
  }
  void GR_RUN_TICKS;
}
