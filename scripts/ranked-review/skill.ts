/**
 * bun scripts/ranked-review/skill.ts <type> [--deals=24] [--levels=easy,normal,hard,expert] [--who=beginner,good,master,rules] [--nosave]
 * Beginner, good, master and the one-rule players on dealt boards, graded by the server: one process a level, side by side. Also how many
 * different boards 300 deals give, how a master's run builds (arcade), and what a run learned by heart scores on other deals.
 * Players: players/<type>.ts (default export Players), else the puzzle kit.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { hashText } from "../puzzle-fairness/kit";
import { kitPlayers } from "./kit-players";
import { clockS, DATA, dealFor, grade, isArcadeRun, LEVELS, makeRng, rote, save, spread, trace, type Level, type Players } from "./lib";

const args = process.argv.slice(2);
const opt = (k: string) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const type = args.find((a) => !a.startsWith("--"))!;
const N = Number(opt("deals") ?? 24);
const levels = (opt("levels")?.split(",") ?? [...LEVELS]) as Level[];
const only = opt("who")?.split(",");
const worker = opt("worker") as Level | undefined;

async function playersFor(): Promise<Players> {
  const own = join(import.meta.dir, "players", `${type}.ts`);
  if (existsSync(own)) return (await import(own)).default as Players;
  const kit = kitPlayers(type);
  if (!kit) throw new Error(`no players for ${type}`);
  return kit;
}
if (worker) {
  const P = await playersFor();
  const list: [string, any][] = [["beginner", P.beginner], ["good", P.good], ["master", P.master], ...Object.entries(P.rules ?? {}).map(([k, v]) => [`rule: ${k}`, v] as [string, any])];
  const out: any = { level: worker, clock: 0, who: {} };
  const masters: string[] = [];
  for (const [name, who] of list) {
    if (only && !only.includes(name) && !(name.startsWith("rule") && only.includes("rules"))) continue;
    const scores: number[] = [], facts: Record<string, number[]> = {};
    for (let n = 0; n < N; n++) {
      const puzzle = dealFor(type, worker, n);
      out.clock = clockS(puzzle);
      const run = await who(puzzle, makeRng(hashText(`${type}:${worker}:${n}:${name}`)), worker);
      const g = grade(puzzle, run);
      scores.push(g.score);
      for (const [k, v] of Object.entries(run.facts ?? {})) (facts[k] ??= []).push(v as number);
      if (name === "master") masters.push(run.answer);
    }
    out.who[name] = { ...spread(scores), scores, facts: Object.fromEntries(Object.entries(facts).map(([k, v]) => [k, Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 100) / 100])) };
  }
  if (isArcadeRun(type) && masters.length > 1) {
    out.builds = trace(dealFor(type, worker, 0), masters[0]!);
    const blind: number[] = [];
    for (let i = 0; i < Math.min(8, masters.length); i++) blind.push(rote(dealFor(type, worker, (i + 1) % masters.length), masters[i]!));
    out.byHeart = spread(blind);
  }
  console.log(JSON.stringify(out));
} else {
  const P = await playersFor();
  const t0 = Date.now();
  const rows = await Promise.all(
    levels.map(async (level) => {
      // Four cores shared by everyone measuring: three workers at a time, whoever asked (slot.sh).
      const p = Bun.spawn([join(import.meta.dir, "slot.sh"), "sim", "3", "bun", import.meta.path, ...args, `--worker=${level}`], { stdout: "pipe", stderr: "pipe" });
      const [out, err] = await Promise.all([new Response(p.stdout).text(), new Response(p.stderr).text()]);
      const line = out.trim().split("\n").findLast((l) => l.startsWith("{"));
      if (!line) throw new Error(`${type} ${level}: ${err.slice(0, 1500)}`);
      return JSON.parse(line);
    }),
  );
  // How many boards there are to learn: 300 deals, or as many as 6 s allow.
  const variety: Record<string, string> = {};
  for (const level of levels) {
    const seen = new Set<string>();
    let n = 0;
    for (const until = Date.now() + 1500; n < 300 && Date.now() < until; n++) {
      const p = dealFor(type, level, 1000 + n) as any;
      seen.add(isArcadeRun(type) && "seed" in p ? String(p.seed) : createHash("md5").update(JSON.stringify(p)).digest("hex"));
    }
    variety[level] = `${seen.size} of ${n}`;
  }
  console.log(`${type}: ${P.about}`);
  for (const r of rows) {
    console.log(`\n${r.level} (clock ${r.clock} s; ${variety[r.level]} deals differ)`);
    for (const [k, v] of Object.entries(r.who) as any) console.log(`  ${k.padEnd(28)} min ${v.min} p25 ${v.p25} MED ${v.med} p75 ${v.p75} max ${v.max}  at 200: ${v.full}/${v.n}  ${JSON.stringify(v.facts)}`);
    if (r.builds) console.log(`  master's score every 5 s: ${r.builds.join(" ")}\n  by heart on another deal: min ${r.byHeart.min} med ${r.byHeart.med} max ${r.byHeart.max}`);
  }
  if (!args.includes("--nosave") && !only) save(type, "skill", { deals: N, about: P.about, levels: rows, variety });
  // --who=rules --merge: the rules alone, put into the numbers already saved.
  if (args.includes("--merge")) {
    const file = join(DATA, `${type}.json`), old = JSON.parse(readFileSync(file, "utf8")).skill;
    for (const r of rows) { const o = old.levels.find((x: any) => x.level === r.level); for (const k of Object.keys(o.who)) if (k.startsWith("rule: ")) delete o.who[k]; Object.assign(o.who, r.who); }
    save(type, "skill", old);
  }
  console.log(`(${((Date.now() - t0) / 1000).toFixed(0)} s)`);
}
