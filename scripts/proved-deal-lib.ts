/**
 * Builds a game's proved deal (tool code; flail-deal.ts, swallow-deal.ts): for each level, the first DEAL_SIZE seeds of a
 * fixed stream that the game's oracle takes to exactly 200, replayed as the server replays them. The seeds go to a
 * server-only file; the winning input logs go to a gzipped witness fixture, so the game's check replays every one of them
 * without searching. Four processes share the work.
 */
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { rngStep, rngValue, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { LEVELS, type Level } from "../src/lib/levels/levels";

export const DEAL_SIZE = 120;
const JOBS = 4;

/** A log of one input kind as whole-number steps: ticks since the last event, then the change in a and b. */
export function packLog(log: readonly ArcadeInputEvent[]): number[] {
  const out: number[] = [];
  let t = 0;
  let a = 0;
  let b = 0;
  for (const e of log) {
    out.push(e.t - t, e.a - a, e.b - b);
    t = e.t;
    a = e.a;
    b = e.b;
  }
  return out;
}
export function unpackLog(packed: readonly number[], kind: number): ArcadeInputEvent[] {
  const out: ArcadeInputEvent[] = [];
  let t = 0;
  let a = 0;
  let b = 0;
  for (let i = 0; i < packed.length; i += 3) {
    t += packed[i]!;
    a += packed[i + 1]!;
    b += packed[i + 2]!;
    out.push({ t, k: kind, a, b, c: 0, d: 0 });
  }
  return out;
}
export type Witness = Record<Level, { seed: number; log: number[] }[]>;
export function readWitness(file: string): Witness {
  return JSON.parse(gunzipSync(readFileSync(file)).toString("utf8")) as Witness;
}

export interface DealSpec {
  /** The script itself (each worker runs it again with --level and --from). */
  script: string;
  name: string;
  constant: string;
  stamp: string;
  salt: number;
  out: string;
  witness: string;
  oracle: string;
  dealSeedName: string;
  /** The winning log at 200 through the server replay, or null. */
  prove: (seed: number, level: Level) => ArcadeInputEvent[] | null;
  /** How the log is stored (packLog when absent). */
  pack?: (log: readonly ArcadeInputEvent[]) => number[];
  /** When it was built ("Dec 2026" when absent). */
  when?: string;
}

const CHUNK = 8;
export async function buildDeal(spec: DealSpec): Promise<void> {
  const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
  if (arg("from") !== undefined) {
    const level = arg("level") as Level;
    let rng = spec.salt ^ (LEVELS.indexOf(level) * 0x1000193);
    for (let i = 0; i < Number(arg("from")); i++) rng = rngStep(rng);
    const got = Array.from({ length: CHUNK }, () => {
      rng = rngStep(rng);
      const seed = rngValue(rng) & 0x7fffffff;
      const log = spec.prove(seed, level);
      return { seed, log: log ? (spec.pack ?? packLog)(log) : null };
    });
    await new Promise<void>((done) => process.stdout.write(JSON.stringify(got), () => done()));
    return;
  }
  type Got = { seed: number; log: number[] | null }[];
  const child = (level: Level, from: number): Promise<Got> =>
    new Promise((done, fail) => {
      const p = spawn("bun", [spec.script, `--level=${level}`, `--from=${from}`], { stdio: ["ignore", "pipe", "inherit"] });
      let out = "";
      p.stdout.on("data", (b: Buffer) => (out += b.toString()));
      p.on("close", (code) => (code === 0 ? done(JSON.parse(out) as Got) : fail(new Error(`${level} from ${from}: exit ${code}`))));
    });
  const built = {} as Witness;
  const dropped = {} as Record<Level, number>;
  for (const level of LEVELS) {
    const runs: { seed: number; log: number[] }[] = [];
    dropped[level] = 0;
    for (let at = 0; runs.length < DEAL_SIZE; at += JOBS * CHUNK) {
      const wave = await Promise.all(Array.from({ length: JOBS }, (_, j) => child(level, at + j * CHUNK)));
      for (const { seed, log } of wave.flat()) {
        if (runs.length >= DEAL_SIZE) break;
        if (log && !runs.some((r) => r.seed === seed)) runs.push({ seed, log });
        else dropped[level]++;
      }
      console.error(`${spec.name} ${level}: ${runs.length} proved, ${dropped[level]} dropped`);
    }
    built[level] = runs;
  }
  const name = (l: Level) => `${spec.constant}_DEAL_${l.toUpperCase()}`;
  let text = `/**
 * ${spec.name}'s deal (${spec.stamp}, ${spec.when ?? "Dec 2026"}): ${DEAL_SIZE} seeds a level, each proved by the oracle (${spec.oracle}) to score
 * exactly 200 through the server replay at that level. Built by \`bun ${spec.script.replace(/^.*\/scripts\//, "scripts/")}\`, whose winning logs are in
 * ${spec.witness}: the game's check replays every one. Rooms deal the level's list at
 * [room seed % length]. Server-only.
 */
import type { Level } from "@/lib/levels/levels";
`;
  for (const level of LEVELS) text += `\n/** ${level[0]!.toUpperCase()}${level.slice(1)}: ${DEAL_SIZE} seeds (${dropped[level]} dropped). */\nexport const ${name(level)}: readonly number[] = [\n${built[level].map((r) => `  ${r.seed},`).join("\n")}\n];\n`;
  text += `\nexport const ${spec.constant}_DEALS: Readonly<Record<Level, readonly number[]>> = {\n${LEVELS.map((l) => `  ${l}: ${name(l)},`).join("\n")}\n};\n
/** The seed a room deals at a level: one of the level's proved seeds, picked by the room's own seed. */
export function ${spec.dealSeedName}(roomSeed: number, level: Level): number {
  const list = ${spec.constant}_DEALS[level];
  return list[(roomSeed >>> 0) % list.length]!;
}
`;
  if (process.argv.includes("--check")) {
    if (readFileSync(spec.out, "utf8") !== text || JSON.stringify(readWitness(spec.witness)) !== JSON.stringify(built)) {
      console.log(`FAIL: ${spec.out} differs from a rebuild`);
      process.exit(1);
    }
    console.log(`PASS: ${spec.out} is what the oracle builds`);
    return;
  }
  writeFileSync(spec.out, text);
  writeFileSync(spec.witness, gzipSync(JSON.stringify(built), { level: 9 }));
  console.log(`wrote ${spec.out}: ${LEVELS.map((l) => `${l} ${DEAL_SIZE} (${dropped[l]} dropped)`).join(", ")}`);
}
