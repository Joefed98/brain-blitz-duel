/**
 * Builds the deals for Past Lives (pastRev 1) and Return to Sender (senderRev 1): src/lib/duel/pastlivesDeal.server.ts and
 * senderDeal.server.ts, DEAL_SIZE seeds a level, each proved by the game's oracle to score exactly 200 through the server's own
 * replay (docs/arcade-standard/pastlives.md, sender.md). Seeds come from a fixed hash of 0, 1, 2, … salted per game and level;
 * a level keeps the first ones its oracle takes to 200, less any a lazy play does well on (pastlives-lazy.ts, sender-lazy.ts).
 *
 * It runs in parts, a level at a time, so the parts can run side by side; the merge writes the file.
 *
 * The lists were built on the first stamps. Rev 2 of both games (30 Dec 2026) deals from the same lists, proved again on rev 2; Past
 * Lives leaves out the few a lazy play does well on there (pastlives.server.ts).
 *
 *   bun scripts/past-sender-deal.ts pastlives --work=<dir> --level=normal   # prove one level (carries on where it stopped)
 *   bun scripts/past-sender-deal.ts pastlives --work=<dir> --merge          # write the file from the parts
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { PAST_LAZY_MOST, pastLazyBest } from "./pastlives-lazy";
import { pastOracleRun } from "./pastlives-oracle";
import { SENDER_LAZY_MOST, senderLazyBest } from "./sender-lazy";
import { senderOracleRun } from "./sender-oracle";

export const DEAL_SIZE = 120;
export type DealGame = "pastlives" | "sender";
const SALT: Record<DealGame, number> = { pastlives: 0x7a57, sender: 0x5e4d };

export function dealHashSeed(game: DealGame, n: number, level: Level): number {
  let x = (n + 1 + (SALT[game] + LEVELS.indexOf(level) * 4099) * 7919) * 0x9e3779b1;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  x ^= x >>> 16;
  return ((x >>> 0) % 0x7ffffffe) + 1;
}

/**
 * The oracle's stored score on `seed` through the server replay (−1 when the replay flags it). Return to Sender's gets one short go
 * here (a seed it cannot take to 200 quickly is dropped, not retried), so every proof of a dealt seed is a quick one too.
 */
export function dealProvedScore(game: DealGame, seed: number, level: Level): number {
  const r = game === "pastlives" ? pastOracleRun(seed, level).result : senderOracleRun(seed, level, 1, 90).result;
  return r.flagged ? -1 : r.score;
}

const FILES: Record<DealGame, { url: URL; name: string; fn: string; list: string; doc: string }> = {
  pastlives: { url: new URL("../src/lib/duel/pastlivesDeal.server.ts", import.meta.url), name: "Past Lives' deal on pastRev 1", fn: "pastDealSeed", list: "PAST_DEALS", doc: "pastlives-oracle.ts" },
  sender: { url: new URL("../src/lib/duel/senderDeal.server.ts", import.meta.url), name: "Return to Sender's deal on senderRev 1", fn: "senderDealSeed", list: "SENDER_DEALS", doc: "sender-oracle.ts" },
};

if (import.meta.main) {
  const game = process.argv[2] as DealGame;
  const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
  const work = arg("work");
  if (!work || !(game in FILES)) throw new Error("past-sender-deal: <pastlives|sender> --work=<dir>");
  const part = (level: Level) => join(work, `${game}-${level}.json`);
  if (process.argv.includes("--merge")) {
    const f = FILES[game];
    const lists = LEVELS.map((level) => {
      const known = JSON.parse(readFileSync(part(level), "utf8")) as boolean[];
      const seeds: number[] = [];
      let dropped = 0;
      for (let n = 0; seeds.length < DEAL_SIZE; n++) {
        if (known[n] === undefined) throw new Error(`${level}: hash ${n} is not proved yet (${seeds.length} seeds so far)`);
        if (known[n]) seeds.push(dealHashSeed(game, n, level));
        else dropped++;
      }
      console.log(`${game} ${level}: ${seeds.length} seeds, ${dropped} dropped`);
      const rows: string[] = [];
      for (let i = 0; i < seeds.length; i += 8) rows.push(`    ${seeds.slice(i, i + 8).join(", ")},`);
      return `  // ${dropped} dropped.\n  ${level}: [\n${rows.join("\n")}\n  ],`;
    });
    writeFileSync(
      f.url,
      `/**
 * ${f.name} (27 Dec 2026): ${DEAL_SIZE} seeds a level, each proved by the oracle (scripts/${f.doc}) to score exactly 200
 * through the server replay at that level. Built by \`bun scripts/past-sender-deal.ts ${game}\`; ${game}-check re-proves them
 * (a sample, all with CHECKS_FULL=1).
 */
import type { Level } from "@/lib/levels/levels";

export const ${f.list}: Readonly<Record<Level, readonly number[]>> = {
${lists.join("\n")}
};

/** The proved seed a room deals for its own random seed at a level. */
export function ${f.fn}(roomSeed: number, level: Level = "normal"): number {
  const list = ${f.list}[level];
  return list[(roomSeed >>> 0) % list.length]!;
}
`,
    );
  } else {
    for (const level of (arg("level") ?? LEVELS.join(",")).split(",") as Level[]) {
      const known: boolean[] = existsSync(part(level)) ? (JSON.parse(readFileSync(part(level), "utf8")) as boolean[]) : [];
      let good = known.filter(Boolean).length;
      while (good < DEAL_SIZE) {
        const seed = dealHashSeed(game, known.length, level);
        const ok = (game === "pastlives" ? pastLazyBest(seed, level) < PAST_LAZY_MOST : senderLazyBest(seed, level) < SENDER_LAZY_MOST) && dealProvedScore(game, seed, level) === 200;
        known.push(ok);
        if (ok) good++;
        writeFileSync(part(level), JSON.stringify(known));
      }
      console.log(`${game} ${level}: ${good} proved of ${known.length}`);
    }
  }
}
