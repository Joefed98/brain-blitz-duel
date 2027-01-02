/**
 * Return to Sender's proved deals on senderRev 3 (1 Jan 2027): looks for seeds of a level whose every ship can be sunk by its own missile,
 * with two full houses and the whole city standing, and keeps the winning run of each (scripts/sender-volley-oracle.ts finds it). Resumable,
 * and one level at a time so four can run side by side:
 *
 *   bun scripts/sender-volley-deal.ts <level> <how many> [seconds=540] [--out=<dir>]     looks on from where <dir>/<level>.json stopped
 *   bun scripts/sender-volley-deal.ts --write [--out=<dir>]                               writes the deal list and the runs' fixture
 *
 * The rules must be frozen first: a changed rule makes every stored run wrong, and sender-blink-check says so.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { packVolleyRun, volleyDealtScore } from "./sender-volley-runs";
import { senderVolleyOracle } from "./sender-volley-oracle";

const args = process.argv.slice(2);
const out = args.find((a) => a.startsWith("--out="))?.slice(6) ?? ".sender-deal";
type Found = { next: number; tried: number; runs: Record<string, string> };
const at = (level: Level) => `${out}/${level}.json`;
const read = (level: Level): Found => (existsSync(at(level)) ? (JSON.parse(readFileSync(at(level), "utf8")) as Found) : { next: 1 + LEVELS.indexOf(level) * 10_000, tried: 0, runs: {} });

if (args.includes("--write")) {
  const all = Object.fromEntries(LEVELS.map((l) => [l, read(l).runs]));
  const rows = LEVELS.map((l) => `  ${l}: [${Object.keys(all[l]!).join(", ")}],`).join("\n");
  writeFileSync(
    "src/lib/duel/senderVolleyDeal.server.ts",
    `/**
 * Return to Sender's dealt seeds on senderRev 3 (1 Jan 2027), made by scripts/sender-volley-deal.ts: on each one the whole 200 is reachable, and
 * scripts/fixtures/sender-volley-runs.json holds the run that shows it (sender-blink-check replays every one through the server grade).
 * Server only. Never rewritten once dealt.
 */
import type { Level } from "@/lib/levels/levels";

export const SENDER_VOLLEY_DEALS: Record<Level, readonly number[]> = {
${rows}
};

/** The seed a room deals. */
export function senderVolleyDealSeed(roomSeed: number, level: Level = "normal"): number {
  const list = SENDER_VOLLEY_DEALS[level];
  return list[(roomSeed >>> 0) % list.length]!;
}
`,
  );
  writeFileSync("scripts/fixtures/sender-volley-runs.json", `{\n${LEVELS.map((l) => `"${l}": {\n${Object.entries(all[l]!).map(([s, r]) => `"${s}": "${r}"`).join(",\n")}\n}`).join(",\n")}\n}\n`);
  console.log(LEVELS.map((l) => `${l} ${Object.keys(all[l]!).length}`).join(", "));
} else {
  const level = args[0] as Level;
  const want = Number(args[1] ?? 100);
  const until = Date.now() + Number(args[2] && !args[2].startsWith("--") ? args[2] : 540) * 1000;
  mkdirSync(out, { recursive: true });
  const found = read(level);
  while (Object.keys(found.runs).length < want && Date.now() < until) {
    // Spread over the whole range, and never the same on two levels.
    const seed = (Math.imul(found.next++, 0x9e3779b1) >>> 1) || 1;
    found.tried++;
    const run = senderVolleyOracle(seed, level, 14);
    if (run) {
      const packed = packVolleyRun(run.events);
      // Counted only if the server replay says 200 to what will be stored.
      if (volleyDealtScore(seed, level, packed) === 200) found.runs[seed] = packed;
    }
    writeFileSync(at(level), JSON.stringify(found));
  }
  console.log(`${level}: ${Object.keys(found.runs).length} of ${found.tried} tried`);
}
