/**
 * The proved deals of the action-feel stamps (30 Dec 2026; tool code): for each level, the first seeds of a fixed stream that the
 * game's prover takes to exactly 200 through the server replay. The seeds go to a server-only file; the winning logs go to a
 * gzipped witness, so each game's check replays every one of them without searching.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { LEVELS, type Level } from "../src/lib/levels/levels";

export const FEEL_DEAL_SIZE = 120;
const WORKERS = 4;
export interface Witness { seed: number; log: number[] }

export function packEvents(log: readonly ArcadeInputEvent[]): number[] {
  const out: number[] = [];
  let t = 0;
  for (const e of log) {
    out.push(e.t - t, e.k, e.a, e.b, e.c, e.d ?? 0);
    t = e.t;
  }
  return out;
}
export function unpackEvents(p: readonly number[]): ArcadeInputEvent[] {
  const out: ArcadeInputEvent[] = [];
  let t = 0;
  for (let i = 0; i < p.length; i += 6) {
    t += p[i]!;
    out.push({ t, k: p[i + 1]!, a: p[i + 2]!, b: p[i + 3]!, c: p[i + 4]!, d: p[i + 5]! });
  }
  return out;
}
export const readFeelWitness = (file: string): Record<Level, Witness[]> => JSON.parse(gunzipSync(readFileSync(file)).toString("utf8"));

export function feelSeed(salt: number, n: number, level: Level): number {
  let x = Math.imul(n + 1 + (salt + LEVELS.indexOf(level) * 7919) * 7919, 0x9e3779b1);
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  x ^= x >>> 16;
  return ((x >>> 0) % 0x7ffffffe) + 1;
}

export interface FeelDeal {
  script: string;
  name: string;
  constant: string;
  fn: string;
  stamp: string;
  salt: number;
  out: string;
  witness: string;
  prover: string;
  /** The day it was dealt and the check that replays its witness, when not the action-feel batch's. */
  date?: string;
  check?: string;
  /** The day it was made and the check that replays its logs, where they are not the action-feel batch's. */
  made?: string;
  check?: string;
  /** The log that takes the seed to 200 through the server replay, or null. */
  prove: (seed: number, level: Level) => readonly ArcadeInputEvent[] | null;
}
export async function buildFeelDeal(d: FeelDeal): Promise<void> {
  const one = process.argv.find((a) => a.startsWith("--part="))?.slice(7).split(":");
  if (one) {
    // One worker: every WORKERS-th seed of every level's stream, until the level's share is proved.
    const w = Number(one[0]);
    const rows: Record<string, { n: number; seed: number; log: number[] | null }[]> = {};
    for (const level of LEVELS) {
      const list: { n: number; seed: number; log: number[] | null }[] = [];
      let got = 0;
      for (let n = w; got < FEEL_DEAL_SIZE / WORKERS; n += WORKERS) {
        const seed = feelSeed(d.salt, n, level);
        const log = d.prove(seed, level);
        if (log) got++;
        list.push({ n, seed, log: log && packEvents(log) });
      }
      rows[level] = list;
      console.error(`${d.name} ${level} part ${w}: ${got} proved, ${list.length - got} dropped`);
    }
    console.log(JSON.stringify(rows));
    return;
  }
  // FEEL_JOBS: how many of the workers run at once (the same seeds and the same file whatever it is).
  const jobs = Math.max(1, Math.min(WORKERS, Number(process.env["FEEL_JOBS"]) || WORKERS));
  const parts: Record<Level, { n: number; seed: number; log: number[] | null }[]>[] = [];
  await Promise.all(Array.from({ length: jobs }, async (_, j) => {
    for (let w = j; w < WORKERS; w += jobs) {
      const p = Bun.spawn(["bun", d.script, `--part=${w}`], { stdout: "pipe", stderr: "inherit" });
      parts[w] = JSON.parse((await new Response(p.stdout).text()).trim().split("\n").pop()!) as Record<Level, { n: number; seed: number; log: number[] | null }[]>;
    }
  }));
  const witness = {} as Record<Level, Witness[]>;
  const dropped = {} as Record<Level, number>;
  for (const level of LEVELS) {
    const all = parts.flatMap((p) => p[level]).sort((a, b) => a.n - b.n);
    witness[level] = all.filter((r) => r.log).map((r) => ({ seed: r.seed, log: r.log! }));
    dropped[level] = all.length - witness[level].length;
  }
  writeFileSync(d.witness, gzipSync(JSON.stringify(witness), { level: 9 }));
  writeFileSync(d.out, `/**
 * ${d.name}'s deal (${d.stamp}, ${d.date ?? d.made ?? "30 Dec 2026"}): ${FEEL_DEAL_SIZE} seeds a level, each proved by ${d.prover} to score exactly 200
 * through the server replay at that level. Built by \`bun ${d.script.slice(d.script.indexOf("scripts/"))}\`, whose winning logs are in
 * ${d.witness}: ${d.check ?? "action-feel-check"} replays every one. Server-only.
 */
import type { Level } from "@/lib/levels/levels";

/** Each level's proved list. */
export const ${d.constant}: Readonly<Record<Level, readonly number[]>> = {
${LEVELS.map((l) => `  // ${dropped[l]} dropped.\n  ${l}: [\n${witness[l].map((r) => `    ${r.seed},`).join("\n")}\n  ],`).join("\n")}
};

/** The proved seed a room deals for its own random seed at a level. */
export function ${d.fn}(roomSeed: number, level: Level = "normal"): number {
  const list = ${d.constant}[level];
  return list[(roomSeed >>> 0) % list.length]!;
}
`);
  console.log(d.name, LEVELS.map((l) => `${l}: ${witness[l].length} proved, ${dropped[l]} dropped`).join("; "));
}
