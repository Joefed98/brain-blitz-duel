/**
 * Hover hoverRev 17's spread: the computer players (hoverSkim-players.ts) over the dealt courses, four processes side by side.
 *
 *   bun scripts/hoverSkim-table.ts [deals=20] [--players=master,good,beginner] [--levels=normal] [--seeds=raw] [--md] [--v]
 */
import { spawn } from "node:child_process";
import { hoverSkimCourseOf } from "../src/lib/arcade/hoverSkim";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { HK_PLAYERS, hkFly, hkServer, pxs } from "./hoverSkim-players";

const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const deals = Number(process.argv.slice(2).find((a) => /^\d+$/.test(a)) ?? 20);
const players = (arg("players") ?? "master,good,beginner").split(",");
const levels = (arg("levels")?.split(",") ?? [...LEVELS]) as Level[];
interface Row { level: Level; who: string; seed: number; t: number; at90: number; score: number; crashes: number; scrapes: number; skips: number; powers: number; rolls: number; chain: number; pace: number; ms: number; why: string }
const dealt = arg("seeds") === "raw" ? null : ((await import("../src/lib/duel/hoverDealV17.server").catch(() => null)) as { HOVER17_DEALS: Record<Level, readonly (readonly [number, number])[]> } | null);
export const seedAt = (level: Level, i: number): [number, number] => {
  const list = dealt?.HOVER17_DEALS[level];
  return list ? [...list[Math.floor((i * list.length) / deals)]!] as [number, number] : [1_000 + i * 7_919, 66];
};
if (arg("job") !== undefined) {
  const [j, n] = arg("job")!.split("/").map(Number) as [number, number];
  let k = 0;
  for (const level of levels) for (let i = 0; i < deals; i++) for (const id of players) {
    if (k++ % n !== j) continue;
    const [seed, best] = seedAt(level, i);
    const from = Date.now();
    const f = hkFly(seed, level, HK_PLAYERS[id]!, 1, best, { beyond: true, keep: process.argv.includes("--v") });
    const s = f.state;
    const parts = hoverSkimCourseOf(seed, level).parts;
    const why = f.states.filter((q, m) => m && q.crashes > f.states[m - 1]!.crashes).map((q) => `${parts.find((p) => q.x / 256 < p.x1)?.name}`).join("; ");
    let score = -1;
    if (process.argv.includes("--score")) {
      const g = hkFly(seed, level, HK_PLAYERS[id]!, 1, best);
      score = hkServer(seed, level, best, g).result.score;
    }
    const row: Row = { level, who: id, seed, t: f.finish, at90: f.at90, score, crashes: s.crashes, scrapes: s.scrapes, skips: s.skips, powers: s.powers, rolls: s.rolls, chain: s.bestChain, pace: pxs(s.top), ms: Date.now() - from, why };
    console.log(JSON.stringify(row));
  }
  process.exit(0);
}
const JOBS = 4;
const rows: Row[] = (await Promise.all(Array.from({ length: JOBS }, (_, j) => new Promise<Row[]>((done, fail) => {
  const p = spawn("bun", [import.meta.path, ...process.argv.slice(2), `--job=${j}/${JOBS}`], { stdio: ["ignore", "pipe", "inherit"] });
  let out = "";
  p.stdout.on("data", (b: Buffer) => (out += b.toString()));
  p.on("close", (c) => (c === 0 ? done(out.trim().split("\n").filter(Boolean).map((l) => JSON.parse(l))) : fail(new Error(`job ${j}: ${c}`))));
})))).flat();
const q = (v: number[], p: number) => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(v.length * p))]!;
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
if (process.argv.includes("--v")) for (const r of rows.sort((a, b) => a.seed - b.seed || a.who.localeCompare(b.who))) console.log(r.level, r.who.padEnd(9), r.seed, r.t.toFixed(1), `crash ${r.crashes}`, `scr ${r.scrapes}`, `skip ${r.skips}`, `roll ${r.rolls}`, `| ${r.why}`);
for (const level of levels) for (const who of players) {
  const r = rows.filter((v) => v.level === level && v.who === who);
  const t = r.map((v) => v.t);
  const home = r.filter((v) => v.t <= 90).length;
  console.log(
    level.padEnd(7), who.padEnd(9), `t ${q(t, 0.5).toFixed(1)} (${q(t, 0.1).toFixed(1)} to ${q(t, 0.9).toFixed(1)})`.padEnd(26), `spare ${(90 - q(t, 0.5)).toFixed(1)}`.padEnd(12), `home ${home}/${r.length}`.padEnd(11),
    `at 90 s ${(100 * q(r.map((v) => v.at90), 0.5)).toFixed(0)}%`, `crash ${mean(r.map((v) => v.crashes)).toFixed(1)}`, `scrape ${mean(r.map((v) => v.scrapes)).toFixed(1)}`, `skip ${mean(r.map((v) => v.skips)).toFixed(1)}`,
    `power ${mean(r.map((v) => v.powers)).toFixed(1)}`, `roll ${mean(r.map((v) => v.rolls)).toFixed(1)}`, `chain ${mean(r.map((v) => v.chain)).toFixed(1)}`, `top +${mean(r.map((v) => v.pace)).toFixed(0)}`, `score ${q(r.map((v) => v.score), 0.5)}`, `${(mean(r.map((v) => v.ms)) / 1000).toFixed(1)} s each`,
  );
}
if (process.argv.includes("--json")) console.log(JSON.stringify(rows));
