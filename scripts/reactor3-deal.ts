/**
 * Builds The Reactor's reactorRev 3 deal (a tool): 120 seeds a level, each proved to reach 200 through the server's replay
 * by the two-thumb player (scripts/reactor2-lib.ts). Work is shared out in parts, then merged:
 *
 *   bun scripts/reactor3-deal.ts --level=expert --part=1/3 --out=<dir>
 *   bun scripts/reactor3-deal.ts --merge=<dir>   writes src/lib/duel/reactor3Deal.server.ts and scripts/fixtures/reactor3-proofs.json
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { RC_REV_BET } from "../src/lib/arcade/reactor";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { provedRun } from "./reactor2-lib";

const COUNT = 120;
const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
/** The i-th candidate seed at a level. */
const seedAt = (level: Level, i: number) => (Math.imul(i + 1 + (LEVELS.indexOf(level) + 4) * 100_000, 0x9e3779b1) >>> 1) || 1;

interface Part {
  level: Level;
  tried: number;
  /** [candidate index, seed, the proving temperament's whole percents] */
  rows: [number, number, number[]][];
}

const merge = arg("merge");
if (merge) {
  const parts = readdirSync(merge).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(join(merge, f), "utf8")) as Part);
  const proofs: Record<string, [number, number[]][]> = {};
  let out = `/**
 * The Reactor's deal (reactorRev 3, 26 Dec 2026): ${COUNT} seeds a level, each proved to score exactly 200 through the server's
 * replay by a player with two thumbs (scripts/reactor2-lib.ts). Built by \`bun scripts/reactor3-deal.ts\`; reactor3-check
 * proves them again (a sample, every one with CHECKS_FULL=1).
 */
import type { Level } from "@/lib/levels/levels";

export const REACTOR_DEALS_V3: Readonly<Record<Level, readonly number[]>> = {
`;
  for (const level of LEVELS) {
    const mine = parts.filter((p) => p.level === level);
    const rows = mine.flatMap((p) => p.rows).sort((a, b) => a[0] - b[0]).slice(0, COUNT);
    if (rows.length !== COUNT) throw new Error(`${level}: ${rows.length} seeds`);
    proofs[level] = rows.map(([, seed, pc]) => [seed, pc]);
    console.log(`${level}: ${rows.length} seeds kept of ${mine.reduce((a, p) => a + p.tried, 0)} tried`);
    out += `  ${level}: [\n`;
    for (let i = 0; i < rows.length; i += 10) out += `    ${rows.slice(i, i + 10).map((r) => r[1]).join(", ")},\n`;
    out += "  ],\n";
  }
  writeFileSync("src/lib/duel/reactor3Deal.server.ts", `${out}};\n`);
  writeFileSync("scripts/fixtures/reactor3-proofs.json", `{\n${LEVELS.map((l) => `"${l}": [\n${proofs[l]!.map((r) => JSON.stringify(r)).join(",\n")}\n]`).join(",\n")}\n}\n`);
} else {
  const level = arg("level") as Level;
  const [k, n] = arg("part")!.split("/").map(Number) as [number, number];
  const part: Part = { level, tried: 0, rows: [] };
  for (let i = k - 1; part.rows.length < Math.ceil(COUNT / n); i += n) {
    const seed = seedAt(level, i);
    const p = provedRun(seed, level, 250, RC_REV_BET);
    part.tried++;
    if (p.result.score === 200 && !p.result.flagged) part.rows.push([i, seed, p.pc]);
  }
  writeFileSync(join(arg("out")!, `${level}-${k}.json`), JSON.stringify(part));
  console.log(`${level} ${k}/${n}: ${part.rows.length} of ${part.tried}`);
}
