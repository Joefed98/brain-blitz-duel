/**
 * The recorder that made scripts/fixtures/<game>-rev1-runs.json (scripts/joulz-rev1-lib.ts), run once per game on the
 * code before its revision 2 (22 Dec 2026). A tool, not a check; it never overwrites a file.
 *
 *   bun scripts/joulz-rev1-record.ts storm|chargebank|circuit|divide|reactor
 */
import { existsSync, writeFileSync } from "node:fs";
import type { Level } from "../src/lib/levels/levels";
import { rev1Hash, rev1Path, type AnyReplay, type JoulzType, type Rev1Run } from "./joulz-rev1-lib";

const LEVELS = ["easy", "normal", "hard", "expert"] as const satisfies readonly Level[];
type Made = { who: string; level: Level; seed: number; raw: string; result: AnyReplay };

async function runsOf(type: JoulzType): Promise<Made[]> {
  const out: Made[] = [];
  const push = (who: string, level: Level, seed: number, r: { raw: string; result: AnyReplay }) => out.push({ who, level, seed, raw: r.raw, result: r.result });
  if (type === "storm") {
    const { STORM_DEALS } = await import("../src/lib/duel/stormDeal.server");
    const { stormEncodeAndReplay, stormOracleRun } = await import("./storm-oracle");
    const { stormBotEvents } = await import("./storm-bots");
    for (const level of LEVELS) {
      const [a, b, c] = STORM_DEALS[level];
      push("oracle", level, a!, stormOracleRun(a!, level));
      push("average bot", level, b!, stormEncodeAndReplay(b!, stormBotEvents(b!, level, "average").events, level));
      push("elite bot", level, c!, stormEncodeAndReplay(c!, stormBotEvents(c!, level, "elite").events, level));
    }
  } else if (type === "chargebank") {
    const { CHARGEBANK_DEALS } = await import("../src/lib/duel/chargebankDeal.server");
    const { chargebankOracleRun } = await import("./chargebank-oracle");
    const { chargebankBotRun } = await import("./chargebank-bots");
    for (const level of LEVELS) {
      const [a, b, c, d] = CHARGEBANK_DEALS[level];
      push("oracle", level, a!, chargebankOracleRun(a!, level));
      push("weak bot", level, b!, chargebankBotRun(b!, level, "weak"));
      push("good bot", level, c!, chargebankBotRun(c!, level, "good"));
      push("elite bot", level, d!, chargebankBotRun(d!, level, "elite"));
    }
  } else if (type === "circuit") {
    const { CIRCUIT_DEALS } = await import("../src/lib/duel/circuitDeal.server");
    const { circuitOracleRun, circuitRunThroughServer } = await import("./circuit-oracle");
    const { circuitBotEvents } = await import("./circuit-bots");
    for (const level of LEVELS) {
      const [a, b, c, d] = CIRCUIT_DEALS[level];
      push("oracle", level, a!, circuitOracleRun(a!, level));
      push("weak bot", level, b!, circuitRunThroughServer(b!, circuitBotEvents(b!, level, "weak"), level));
      push("good bot", level, c!, circuitRunThroughServer(c!, circuitBotEvents(c!, level, "good"), level));
      push("elite bot", level, d!, circuitRunThroughServer(d!, circuitBotEvents(d!, level, "elite"), level));
    }
  } else if (type === "divide") {
    const { DIVIDE_DEALS } = await import("../src/lib/duel/divideDeal.server");
    const { replayDivideRun } = await import("../src/lib/duel/divide");
    const { divideAnswerFor, dividePlay } = await import("./divide-oracle");
    const { DIVIDE_BOTS } = await import("./divide-bots");
    for (const level of LEVELS)
      for (const [i, name] of ["Weak", "Good", "Elite", "Flawless"].entries()) {
        const seed = DIVIDE_DEALS[level][i]!;
        const raw = divideAnswerFor(seed, level, dividePlay(seed, level, { ...DIVIDE_BOTS.find((b) => b.name === name)!.policy, rng: seed }).events);
        push(`${name.toLowerCase()} bot`, level, seed, { raw, result: replayDivideRun(seed, raw, level) });
      }
  } else {
    const { rcWitnessRun } = await import("../src/lib/arcade/reactor");
    const { replayReactorRun } = await import("../src/lib/duel/reactor");
    const { reactorRaw } = await import("./arcade-standard/reactor");
    const { reactorHumanRun } = await import("./reactor-bots");
    for (const level of LEVELS) {
      const go = (who: string, seed: number, events: Parameters<typeof reactorRaw>[2]) => {
        const raw = reactorRaw(seed, level, events);
        push(who, level, seed, { raw, result: replayReactorRun(seed, raw, 1, level) });
      };
      go("reference run", 7001, rcWitnessRun(7001, level).events);
      go("weak bot", 14920, reactorHumanRun(14920, level, "weak").events);
      go("good bot", 22839, reactorHumanRun(22839, level, "good").events);
      go("elite bot", 30758, reactorHumanRun(30758, level, "elite").events);
    }
  }
  return out;
}

const type = process.argv[2] as JoulzType;
const file = rev1Path(type);
if (existsSync(file)) throw new Error(`${file} exists and is frozen`);
const runs: Rev1Run[] = (await runsOf(type)).map(({ who, level, seed, raw, result }) => {
  if (result.flagged) throw new Error(`${type} ${level} ${seed} (${who}) is flagged`);
  const keys = Object.keys(result.state as object);
  return { who, level, seed, raw, score: result.score, parts: result.parts.map((p) => ({ key: p.key, points: p.points, max: p.max })), keys, hash: rev1Hash(result.state, keys) };
});
writeFileSync(file, `[\n${runs.map((r) => JSON.stringify(r)).join(",\n")}\n]\n`);
for (const r of runs) console.log(`${type} ${r.level} seed ${r.seed} ${r.who}: ${r.score}`);
