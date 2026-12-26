/**
 * Shared by the proved deals and checks of the Arcade · Action gameplay changes (22 Dec 2026; docs/history/arcade.md):
 * a log encoded as a phone sends it, its grade by the server, the candidate seeds, and the deal file each game's
 * `scripts/<game>-deal.ts` writes (or checks, with --check).
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import type { ArcadeGame, ArcadeInputEvent } from "../src/lib/arcade/engine";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import type { PuzzleData } from "../src/lib/duel/types";

export const ACTION_LEVELS = ["easy", "normal", "hard", "expert"] as const;
export type ActionLevel = (typeof ACTION_LEVELS)[number];

/** Candidate seeds: a fixed spread over the 31-bit seeds rooms draw. */
export function dealCandidates(n: number, salt: number): number[] {
  const out: number[] = [];
  let x = (0x9e3779b9 ^ salt) >>> 0;
  while (out.length < n) {
    x = (x + 0x6d2b79f5) >>> 0;
    let z = Math.imul(x ^ (x >>> 15), x | 1);
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
    out.push(((z ^ (z >>> 14)) >>> 0) & 0x7fffffff);
  }
  return out;
}

export interface PhoneGame<S, C> {
  game: ArcadeGame<S, ArcadeInputEvent | null>;
  checkpoint: (s: S) => C;
  interval: number;
  encode: (run: { seed: number; claimedScore: number; events: ArcadeInputEvent[]; endTick: number; checkpoints: C[] }) => string;
}

/** The log as the phone encodes it: the run stepped to its end, a checkpoint every `interval` ticks. */
export function asPhone<S extends { tick: number }, C>(g: PhoneGame<S, C>, seed: number, events: readonly ArcadeInputEvent[]): { raw: string; state: S } {
  const at = new Map(events.map((e) => [e.t, e]));
  let s = g.game.init(seed);
  const checkpoints: C[] = [];
  while (!g.game.isOver(s) && s.tick < g.game.runTicks) {
    s = g.game.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % g.interval === 0) checkpoints.push(g.checkpoint(s));
  }
  return { raw: g.encode({ seed, claimedScore: g.game.score(s), events: [...events], endTick: s.tick, checkpoints }), state: s };
}

/** The server's grade of a dealt puzzle's answer. */
export function graded(puzzle: PuzzleData, raw: string): { score: number; flagged: boolean; storedMs: number; extra: Record<string, unknown> } {
  const g = gradeAnswer(puzzle, raw, 0);
  const extra = (g.extra ?? {}) as Record<string, unknown>;
  return { score: g.score, flagged: Boolean(extra["flagged"]), storedMs: g.storedMs, extra };
}

/** The deal file: each level's proved seeds and the room's pick from them. */
export function dealSource(o: { doc: string; name: string; pick: string; kept: Record<string, readonly number[]>; tried: number; max?: number }): string {
  return `/**
 * ${o.doc} ${o.max ? `The first ${o.max} kept` : "Kept"} of the ${o.tried} candidates: ${ACTION_LEVELS.map((l) => `${l} ${o.kept[l]!.length}`).join(", ")}.
 */
export const ${o.name}: Readonly<Record<"easy" | "normal" | "hard" | "expert", readonly number[]>> = {
${ACTION_LEVELS.map((l) => `  ${l}: [${o.kept[l]!.join(",")}],`).join("\n")}
};

/** The seed a room deals at a level: one of the level's proved seeds, picked by the room's own seed. */
export function ${o.pick}(level: "easy" | "normal" | "hard" | "expert", roomSeed: number): number {
  const deal = ${o.name}[level];
  return deal[(roomSeed >>> 0) % deal.length]!;
}
`;
}

/** A deal script's main: `--level=<l> --out=<json>` for one level, `--from=<dir>` to join them, `--check` to compare. */
export function runDealScript(o: { file: string; doc: string; name: string; pick: string; candidates: readonly number[]; keep: (level: ActionLevel, seed: number) => boolean; max?: number }): void {
  const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
  const build = (level: ActionLevel) => {
    const kept: number[] = [];
    for (const seed of o.candidates) if (kept.length < (o.max ?? Number.POSITIVE_INFINITY) && o.keep(level, seed)) kept.push(seed);
    console.log(`${level}: ${kept.length}/${o.candidates.length}`);
    return kept;
  };
  const one = arg("level") as ActionLevel | undefined;
  if (one) {
    writeFileSync(arg("out")!, JSON.stringify(build(one)));
    return;
  }
  const from = arg("from");
  const kept: Record<string, number[]> = {};
  for (const l of ACTION_LEVELS) kept[l] = from ? JSON.parse(readFileSync(`${from}/${l}.json`, "utf8")) : build(l);
  const text = dealSource({ doc: o.doc, name: o.name, pick: o.pick, kept, tried: o.candidates.length, ...(o.max ? { max: o.max } : {}) });
  if (process.argv.includes("--check")) {
    const same = existsSync(o.file) && readFileSync(o.file, "utf8") === text;
    console.log(`${same ? "PASS" : "FAIL"} ${o.file} ${same ? "matches" : "differs from"} a fresh build`);
    if (!same) process.exit(1);
    return;
  }
  writeFileSync(o.file, text);
  console.log(`wrote ${o.file}`);
}
