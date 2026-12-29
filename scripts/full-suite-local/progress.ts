/**
 * What the local full suite remembers between runs (24 Dec 2026; docs/ci/full-suite-local.md "Carrying on after a crash"):
 * one small file per shard that finished with every check passing, under ~/.joulz/full-suite/<sha>/passed/. A later run
 * of the SAME commit skips those shards, so a crash, a restart or a closed window costs the shard it interrupted and no
 * more. Only a whole pass is kept: a shard with a failure, a timeout or a check that did not run is always run again.
 *
 * A record counts only for exactly what it proved: the same commit, the same depth, and the same list of check entries.
 * Anything else, or a file that does not read back whole, is as if it were not there.
 */
import { closeSync, existsSync, fsyncSync, mkdirSync, openSync, readFileSync, renameSync, rmSync, writeSync } from "node:fs";
import { join } from "node:path";

export type PassedCheck = { check: string; ms: number; note: string };
export type Passed = { version: 1; sha: string; shard: string; depth: "quick" | "full"; finished: string; ms: number; checks: PassedCheck[] };

const fileOf = (out: string, shard: string, depth: string) => join(out, "passed", `${shard}.${depth}.json`);

/** Written beside, flushed to the disk, then renamed into place: a power cut leaves the old state or the new one. */
export function rememberPassed(out: string, record: Passed): void {
  mkdirSync(join(out, "passed"), { recursive: true });
  const file = fileOf(out, record.shard, record.depth);
  const fd = openSync(`${file}.new`, "w");
  try {
    writeSync(fd, JSON.stringify(record, null, 1));
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
  renameSync(`${file}.new`, file);
}

/** The shard's earlier pass on this commit, or null when there is none that covers exactly these entries at this depth. */
export function passedBefore(out: string, want: { sha: string; shard: string; depth: "quick" | "full"; entries: readonly string[] }): Passed | null {
  const file = fileOf(out, want.shard, want.depth);
  if (!existsSync(file)) return null;
  try {
    const r = JSON.parse(readFileSync(file, "utf8")) as Passed;
    const same =
      r.version === 1 && r.sha === want.sha && r.shard === want.shard && r.depth === want.depth && Array.isArray(r.checks) && want.entries.length > 0 &&
      JSON.stringify(r.checks.map((c) => c.check).sort()) === JSON.stringify([...want.entries].sort());
    return same ? r : null;
  } catch {
    return null;
  }
}

/** The shard is about to run again, or did not pass: whatever was kept no longer stands. */
export function forgetPassed(out: string, shard: string, depth: "quick" | "full"): void {
  rmSync(fileOf(out, shard, depth), { force: true });
}
