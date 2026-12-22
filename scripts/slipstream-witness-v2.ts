/**
 * Slipstream's proof runs on slipstreamRev 2 (22 Dec 2026, the agreed gameplay decisions; docs/arcade-standard/slipstream.md
 * "slipstreamRev 2"): for every seed of every level's deal (slipstreamDeal.server.ts, unchanged), a ride plan
 * (scripts/slipstream-oracle.ts) that crosses the line before the fastest rival, so it scores exactly 200 through the server
 * replay. slipstream-v2-check rides every stored plan again.
 *
 * On slipstreamRev 2 only the finish tick matters, so the search ranks plans by it: the plans that won earlier seeds first,
 * then the oracle's grid, then up to four rounds of nudging the best.
 *
 *   bun scripts/slipstream-witness-v2.ts [--jobs=2]   # rebuild scripts/fixtures/slipstream-witness-v2.json (each level split into parts)
 *   bun scripts/slipstream-witness-v2.ts --seeds=12 --level=hard  # a sample, printed, nothing written
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import type { Level } from "../src/lib/levels/levels";
import { SLIPSTREAM_REV_2, slipstreamTargetTick, type SlipstreamState } from "../src/lib/arcade/slipstream";
import { SLIPSTREAM_DEALS } from "../src/lib/duel/slipstreamDeal.server";
import { nearPlans, ORACLE_PLANS, slipstreamOracleEvents, slipstreamEncodeAndReplay, slipstreamRideEvents, type RidePlan } from "./slipstream-oracle";

export const SLIPSTREAM_WITNESS_V2 = new URL("./fixtures/slipstream-witness-v2.json", import.meta.url);
const KEYS = ["jumpE", "bridgeE", "moveFromM", "finalM", "bridgeM", "holdE", "settle", "swoop", "cover"] as const;
/** One proof: the seed, then the plan's numbers in KEYS' order. */
export type WitnessRow = readonly number[];
export type WitnessFile = Record<Level, WitnessRow[]>;

export const planOf = (row: WitnessRow): RidePlan => ({ ...(Object.fromEntries(KEYS.map((k, i) => [k, row[i + 1]!])) as unknown as RidePlan), diveLeadM: 0 });
const rowOf = (seed: number, p: RidePlan): number[] => [seed, ...KEYS.map((k) => p[k] ?? 0)];
export const readWitness = (): WitnessFile => JSON.parse(readFileSync(SLIPSTREAM_WITNESS_V2, "utf8")) as WitnessFile;

/** How late a ride was against its target (0 or less wins); far behind when it never finished. */
const lateBy = (s: SlipstreamState) => (s.ended === 1 ? s.endTick - slipstreamTargetTick(s) : 1e6);

function prove(seed: number, level: Level, hot: RidePlan[], stored: RidePlan | null): RidePlan | null {
  let best: { plan: RidePlan; late: number } | null = null;
  const tried = new Set<string>();
  const run = (plans: readonly RidePlan[]): boolean => {
    for (const plan of plans) {
      const key = rowOf(0, plan).join();
      if (tried.has(key)) continue;
      tried.add(key);
      const late = lateBy(slipstreamRideEvents(seed, plan, level, SLIPSTREAM_REV_2).state);
      if (!best || late < best.late) best = { plan, late };
      if (late <= 0) return true;
    }
    return false;
  };
  let won = (stored ? run([stored]) : false) || run(hot) || run(ORACLE_PLANS);
  for (let round = 0; round < 4 && !won; round++) won = run(nearPlans(best!.plan));
  // Last, slipstreamRev 1's own proof of the seed and the plans near it.
  if (!won) {
    const old = slipstreamOracleEvents(seed, level).plan;
    won = run([old]) || run(nearPlans(old));
  }
  if (!won) return null;
  const plan = best!.plan;
  const { events } = slipstreamRideEvents(seed, plan, level, SLIPSTREAM_REV_2);
  const r = slipstreamEncodeAndReplay(seed, events, level, SLIPSTREAM_REV_2).result;
  return r.score === 200 && !r.flagged ? plan : null;
}

if (import.meta.main) {
  const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
  const level = arg("level") as Level | undefined;
  if (level) {
    const part = Number(arg("part") ?? 0);
    const of = Number(arg("of") ?? 1);
    const seeds = SLIPSTREAM_DEALS[level].slice(0, Number(arg("seeds") ?? 1e9)).filter((_, i) => i % of === part);
    const hot: RidePlan[] = [];
    // A rebuild starts from the proofs there are.
    const had = new Map((existsSync(SLIPSTREAM_WITNESS_V2) ? readWitness()[level] : []).map((r) => [r[0]!, planOf(r)]));
    for (const seed of seeds) {
      const plan = prove(seed, level, hot, had.get(seed) ?? null);
      if (plan) {
        const at = hot.findIndex((p) => rowOf(0, p).join() === rowOf(0, plan).join());
        if (at >= 0) hot.splice(at, 1);
        hot.unshift(plan);
      }
      console.log(JSON.stringify(plan ? rowOf(seed, plan) : [seed]));
    }
  } else {
    const jobs = Number(arg("jobs") ?? 2);
    const PARTS = { easy: 1, normal: 1, hard: 2, expert: 4 } as const;
    const work = (["expert", "hard", "normal", "easy"] as const).flatMap((l) => Array.from({ length: PARTS[l] }, (_, p) => ({ l, p, of: PARTS[l] })));
    const found: Record<Level, Map<number, number[]>> = { easy: new Map(), normal: new Map(), hard: new Map(), expert: new Map() };
    let bad = 0;
    await Promise.all(
      Array.from({ length: jobs }, async () => {
        for (let w = work.shift(); w; w = work.shift()) {
          const p = Bun.spawn(["bun", new URL(import.meta.url).pathname, `--level=${w.l}`, `--part=${w.p}`, `--of=${w.of}`], { stdout: "pipe", stderr: "inherit" });
          const text = await new Response(p.stdout).text();
          await p.exited;
          for (const line of text.trim().split("\n")) {
            const row = JSON.parse(line) as number[];
            if (row.length === 1) {
              bad++;
              console.log(`FAIL ${w.l} seed ${row[0]}: no plan crosses before the fastest rival`);
            } else found[w.l].set(row[0]!, row);
          }
          console.log(`${w.l} part ${w.p + 1} of ${w.of} done`);
        }
      }),
    );
    const out = Object.fromEntries((["easy", "normal", "hard", "expert"] as const).map((l) => [l, SLIPSTREAM_DEALS[l].flatMap((s) => (found[l].has(s) ? [found[l].get(s)!] : []))]));
    writeFileSync(SLIPSTREAM_WITNESS_V2, `{\n${Object.entries(out).map(([l, rows]) => ` "${l}": [\n${rows.map((r) => `  ${JSON.stringify(r)}`).join(",\n")}\n ]`).join(",\n")}\n}\n`);
    for (const [l, rows] of Object.entries(out)) console.log(`${l}: ${rows.length} proofs`);
    if (bad) process.exit(1);
  }
}
