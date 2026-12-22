/**
 * The Joulz arcade games' revision 1 runs, recorded from the code as it stood before their revision 2 (22 Dec 2026; main
 * at 73e2e2bc): the oracle's run and two skill bots' runs at every level, as the phone encoded them, with the score, the
 * parts and a hash of the final state the server's replay gave. Each game's own check replays its file and must get the
 * same numbers, so an older round replays and scores exactly as it did. The files are frozen: the recorder
 * (scripts/joulz-rev1-record.ts) never overwrites one.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Level } from "../src/lib/levels/levels";

export type JoulzType = "storm" | "chargebank" | "circuit" | "divide" | "reactor";

export interface Rev1Run {
  who: string;
  level: Level;
  seed: number;
  raw: string;
  score: number;
  parts: { key: string; points: number; max: number }[];
  /** The final state's own keys as recorded, and the hash of those keys' values in that order. */
  keys: string[];
  hash: string;
}

/** What a replay gives back, whichever game it is. */
export interface AnyReplay {
  score: number;
  flagged: boolean;
  parts: { key: string; points: number; max: number }[];
  state: unknown;
}

export const rev1Path = (type: JoulzType) => join(import.meta.dir, "fixtures", `${type}-rev1-runs.json`);

export function rev1Hash(state: unknown, keys: readonly string[]): string {
  const s = state as Record<string, unknown>;
  return createHash("sha256").update(JSON.stringify(keys.map((k) => s[k] ?? null))).digest("hex").slice(0, 32);
}

/** Replays every recorded revision 1 run and lists what differs (empty: all identical). */
export function rev1Failures(type: JoulzType, replay: (run: Rev1Run) => AnyReplay): { runs: number; failures: string[] } {
  const file = rev1Path(type);
  if (!existsSync(file)) return { runs: 0, failures: [`${file} is missing`] };
  const runs = JSON.parse(readFileSync(file, "utf8")) as Rev1Run[];
  const failures: string[] = [];
  for (const run of runs) {
    const label = `${type} revision 1, ${run.level} seed ${run.seed} (${run.who})`;
    const r = replay(run);
    if (r.flagged) failures.push(`${label}: flagged`);
    if (r.score !== run.score) failures.push(`${label}: scores ${r.score}, was ${run.score}`);
    const parts = JSON.stringify(r.parts.map((p) => [p.key, p.points, p.max]));
    const was = JSON.stringify(run.parts.map((p) => [p.key, p.points, p.max]));
    if (parts !== was) failures.push(`${label}: parts ${parts}, were ${was}`);
    if (rev1Hash(r.state, run.keys) !== run.hash) failures.push(`${label}: the final state differs`);
  }
  return { runs: runs.length, failures };
}
