/**
 * Builds The Storm's deal for stormRev 3, src/lib/duel/stormThreeDeal.server.ts (three storms of 30 s;
 * docs/arcade-standard/storm.md "stormRev 3"): STORM_THREE_DEAL_SIZE seeds a level, each proved by the oracle
 * (scripts/storm-oracle.ts, storm by storm) to score exactly 200 through the server's own replay. Seeds come from a fixed
 * hash of 0, 1, 2, … (salted per level), and a level keeps the first ones the oracle takes to 200.
 *
 * It is built in parts, so it can stop and go on: each part proves its own share of the hash and keeps what it knows in a
 * work folder, and the merge writes the file once the parts reach far enough.
 *
 *   bun scripts/storm-three-deal.ts --work=<dir> --level=easy,normal --part=1/2   # prove one part (carries on where it stopped)
 *   bun scripts/storm-three-deal.ts --work=<dir> --merge                          # write the file from the parts
 *   bun scripts/storm-three-deal.ts --work=<dir> --merge --check                  # the file is what the parts make
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { stormThreeRun } from "./storm-oracle";
import type { Level } from "../src/lib/levels/levels";

export const STORM_THREE_DEAL_SIZE = 120;
export const STORM_THREE_LEVELS = ["easy", "normal", "hard", "expert"] as const satisfies readonly Level[];
const FILE = new URL("../src/lib/duel/stormThreeDeal.server.ts", import.meta.url);
const SALT: Record<Level, number> = { easy: 0x3e45, normal: 0x3000, hard: 0x3a7d, expert: 0x39e7 };

export function stormThreeHashSeed(n: number, level: Level): number {
  let x = (n + 1 + SALT[level] * 7919) * 0x9e3779b1;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  x ^= x >>> 16;
  return ((x >>> 0) % 0x7ffffffe) + 1;
}

/** The oracle's stored score on `seed` at `level` through the server replay (−1 when the replay flags it). */
export function stormThreeProvedScore(seed: number, level: Level): number {
  const r = stormThreeRun(seed, level).result;
  return r.flagged ? -1 : r.score;
}

const NAME: Record<Level, string> = { easy: "STORM_THREE_DEAL_EASY", normal: "STORM_THREE_DEAL", hard: "STORM_THREE_DEAL_HARD", expert: "STORM_THREE_DEAL_EXPERT" };

function fileText(built: Record<Level, { seeds: number[]; dropped: number }>): string {
  const lists = STORM_THREE_LEVELS.map((level) => {
    const b = built[level];
    return `/** ${level[0]!.toUpperCase()}${level.slice(1)}: ${b.seeds.length} seeds (${b.dropped} dropped). */
export const ${NAME[level]}: readonly number[] = [
${b.seeds.map((s) => `  ${s},`).join("\n")}
];`;
  }).join("\n\n");
  return `/**
 * The Storm's deal on stormRev 3 (26 Dec 2026): ${STORM_THREE_DEAL_SIZE} seeds a level, each proved by the oracle
 * (scripts/storm-oracle.ts) to score exactly 200 through the server replay at that level. Built by
 * \`bun scripts/storm-three-deal.ts\`; storm-three-check re-proves them (a sample, all with CHECKS_FULL=1).
 */
import type { Level } from "@/lib/levels/levels";

${lists}

/** Each level's proved list. */
export const STORM_THREE_DEALS: Readonly<Record<Level, readonly number[]>> = {
  easy: STORM_THREE_DEAL_EASY,
  normal: STORM_THREE_DEAL,
  hard: STORM_THREE_DEAL_HARD,
  expert: STORM_THREE_DEAL_EXPERT,
};

/** The proved seed a room deals for its own random seed at a level. */
export function stormThreeDealSeed(roomSeed: number, level: Level = "normal"): number {
  const list = STORM_THREE_DEALS[level];
  return list[(roomSeed >>> 0) % list.length]!;
}
`;
}

/** What a level's parts know so far: hash index → proved at 200. */
function known(work: string, level: Level): Map<number, boolean> {
  const out = new Map<number, boolean>();
  for (const f of readdirSync(work)) {
    if (!f.startsWith(`${level}-`) || !f.endsWith(".json")) continue;
    for (const [n, ok] of Object.entries(JSON.parse(readFileSync(join(work, f), "utf8")) as Record<string, boolean>)) out.set(Number(n), ok);
  }
  return out;
}

if (import.meta.main) {
  const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
  const work = arg("work");
  if (!work) throw new Error("storm-three-deal: --work=<dir> is needed");
  if (process.argv.includes("--merge")) {
    const built = {} as Record<Level, { seeds: number[]; dropped: number }>;
    for (const level of STORM_THREE_LEVELS) {
      const got = known(work, level);
      const b = { seeds: [] as number[], dropped: 0 };
      for (let n = 0; b.seeds.length < STORM_THREE_DEAL_SIZE; n++) {
        const ok = got.get(n);
        if (ok === undefined) throw new Error(`${level}: hash ${n} is not proved yet (${b.seeds.length} seeds so far)`);
        if (ok) b.seeds.push(stormThreeHashSeed(n, level));
        else b.dropped++;
      }
      built[level] = b;
      console.log(`${level}: ${b.seeds.length} seeds, ${b.dropped} dropped`);
    }
    const text = fileText(built);
    if (process.argv.includes("--check")) {
      const same = existsSync(FILE) && readFileSync(FILE, "utf8") === text;
      console.log(same ? "PASS storm-three-deal: the file is what the parts make" : "FAIL storm-three-deal: the file differs from the parts");
      process.exit(same ? 0 : 1);
    }
    writeFileSync(FILE, text);
  } else {
    const [k, of] = (arg("part") ?? "1/1").split("/").map(Number) as [number, number];
    for (const level of (arg("level") ?? STORM_THREE_LEVELS.join(",")).split(",") as Level[]) {
      const file = join(work, `${level}-${k}of${of}.json`);
      const mine: Record<string, boolean> = existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as Record<string, boolean>) : {};
      let good = Object.values(mine).filter(Boolean).length;
      // A little over its share, so the merge has no gap however the misses fall.
      for (let n = k - 1; good < Math.ceil(STORM_THREE_DEAL_SIZE / of) + 6; n += of) {
        if (mine[n] !== undefined) continue;
        const ok = stormThreeProvedScore(stormThreeHashSeed(n, level), level) === 200;
        mine[n] = ok;
        if (ok) good++;
        writeFileSync(file, JSON.stringify(mine));
        console.log(`${level} ${n} ${ok ? "200" : "short"} (${good})`);
      }
    }
  }
}
