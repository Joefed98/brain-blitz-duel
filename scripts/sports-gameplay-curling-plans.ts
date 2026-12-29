/**
 * Curl Champ's perfect plans on curlRev 6, kept in scripts/fixtures/curling-witness-v6.json so the proved deal and the
 * checks replay them instead of searching again (scripts/sports-gameplay/curling-oracle.ts takes 10 to 20 s a sheet).
 *
 *   bun scripts/sports-gameplay-curling-plans.ts [--rev=6|8] [--candidates=60]     every level side by side; a kept plan is not searched again
 *
 * --rev=8 searches curlRev 8's four stones (26 Dec 2026) and keeps them in curling-witness-v8.json.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { perfectPlanV6, perfectPlanV8 } from "./sports-gameplay/curling-oracle";
import { LEVELS, candidateSeeds, type Level } from "./sports-gameplay/proof";

/** A plan's throws: [broom x, weight, turn], each from the centre line at the tee; null where none was found. */
export type Plans = Record<Level, Record<string, [number, number, number][] | null>>;
const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const rev = arg("rev") === "8" ? 8 : 6;
const perfectPlan = rev === 8 ? perfectPlanV8 : perfectPlanV6;
const FILE = new URL(`./fixtures/curling-witness-v${rev}.json`, import.meta.url);
const kept: Plans = existsSync(FILE) ? (JSON.parse(readFileSync(FILE, "utf8")) as Plans) : { easy: {}, normal: {}, hard: {}, expert: {} };
const n = Number(arg("candidates") ?? 60);
const level = arg("level") as Level | undefined;
if (level) {
  for (const seed of candidateSeeds(n)) {
    const known = kept[level][seed];
    const plan = known !== undefined ? known : (perfectPlan(seed, level)?.map((t) => [t.bx, t.weight, t.turn] as [number, number, number]) ?? null);
    console.log(`PLAN ${JSON.stringify([seed, plan])}`);
  }
} else {
  const out: Plans = { easy: {}, normal: {}, hard: {}, expert: {} };
  await Promise.all(
    LEVELS.map(async (l) => {
      const run = Bun.spawn(["bun", import.meta.path, `--level=${l}`, `--rev=${rev}`, `--candidates=${n}`], { stdout: "pipe", stderr: "inherit" });
      for (const line of (await new Response(run.stdout).text()).split("\n")) {
        if (!line.startsWith("PLAN ")) continue;
        const [seed, plan] = JSON.parse(line.slice(5)) as [number, [number, number, number][] | null];
        out[l][seed] = plan;
      }
    }),
  );
  writeFileSync(FILE, `${JSON.stringify(out).replace(/("(?:easy|normal|hard|expert)":)/g, "\n$1")}\n`);
  for (const l of LEVELS) console.log(`${l}: ${Object.values(out[l]).filter(Boolean).length} of ${n} sheets have a perfect plan`);
}
