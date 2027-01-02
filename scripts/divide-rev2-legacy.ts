/**
 * The Divide before divideRev 3 (1 Jan 2027): stamps 1 and 2 as the code stood on claude/batch-dec30 at 58b61cd2a. Two
 * things are frozen in scripts/fixtures/divide-rev2-runs.json.gz:
 *
 *  - `runs`: for stamp 2, at every level, the proving player's and four bots' runs as the phone encoded them, a tampered log
 *    and an empty one, with the score, the flag, every part and a hash of the final state the server's replay gave (stamp 1's
 *    runs are scripts/fixtures/divide-rev1-runs.json, joulz-rev1-lib.ts);
 *  - `pictures`: a hash of every canvas call each stamp's renderer makes at moments through those runs, so the older
 *    rounds also look as they did.
 *
 * divide3-check replays the lot and must get the same. The file is frozen: the recorder never overwrites it.
 *
 *   bun scripts/divide-rev2-legacy.ts --record     # once, on the code before the change
 *   bun scripts/divide-rev2-legacy.ts              # compare
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import type { DivideState } from "../src/lib/arcade/divide";
import { divideArtGame } from "../src/lib/arcade/divide.renderer";
import { decodeDivideRun, divideRunSummary, replayDivideRun } from "../src/lib/duel/divide";
import type { Level } from "../src/lib/levels/levels";

const LEVELS = ["easy", "normal", "hard", "expert"] as const satisfies readonly Level[];
const FILE = join(import.meta.dir, "fixtures", "divide-rev2-runs.json.gz");

interface Run { who: string; level: Level; seed: number; raw: string; score: number; flagged: boolean; parts: [string, string, number, number, string][]; keys: string[]; hash: string; marks: string }
interface Picture { rev: number; level: Level; seed: number; tick: number; calls: number; hash: string }
interface Frozen { runs: Run[]; pictures: Picture[] }

const sha = (v: unknown) => createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0, 32);
const hashOf = (state: unknown, keys: readonly string[]) => sha(keys.map((k) => (state as Record<string, unknown>)[k] ?? null));

function replayed(level: Level, seed: number, raw: string): Omit<Run, "who" | "level" | "seed" | "raw" | "keys" | "hash"> & { state: DivideState } {
  const r = replayDivideRun(seed, raw, level, undefined, 2);
  const m = divideRunSummary(seed, raw, level, 2);
  return { score: r.score, flagged: r.flagged, parts: r.parts.map((p) => [p.key, p.label, p.points, p.max, p.detail]), marks: sha([m.nearMarks, m.cutMarks, m.pct, m.won, m.loops]), state: r.state };
}

/** A canvas that only writes down what it is asked: every call and every property set, in order. */
function logCanvas(log: string[]): CanvasRenderingContext2D {
  const say = (v: unknown): string => (typeof v === "number" ? v.toFixed(3) : typeof v === "string" ? v : Array.isArray(v) ? `[${v.map(say).join()}]` : v === undefined ? "_" : typeof v === "object" && v && "log" in v ? String((v as { log: string }).log) : typeof v);
  const own: Record<string, unknown> = { globalAlpha: 1, font: "10px x", canvas: { width: 375, height: 629, style: {} } };
  let n = 0;
  const paint = () => {
    const tag = `g${n++}`;
    return { log: tag, addColorStop: (...a: unknown[]) => log.push(`${tag}.stop(${a.map(say).join()})`), setTransform: () => {} };
  };
  const stack: number[] = [];
  return new Proxy(own, {
    get(t, k: string) {
      if (k in t) return t[k];
      if (k === "measureText") return (w: string) => ({ width: w.length * 8, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2, actualBoundingBoxLeft: 0, actualBoundingBoxRight: w.length * 8 });
      if (k === "getTransform") return () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
      return (...a: unknown[]) => {
        if (k === "save") stack.push(t["globalAlpha"] as number);
        if (k === "restore") t["globalAlpha"] = stack.pop() ?? 1;
        log.push(`${k}(${a.map(say).join()})`);
        return /^create/.test(k) ? paint() : undefined;
      };
    },
    set(t, k: string, v) {
      t[k] = v;
      log.push(`${k}=${say(v)}`);
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
}

/** What a stamp's renderer draws at moments through a run (the run's last frame is the finish's own clock, so it is left out). */
function pictures(rev: number, level: Level, seed: number, raw: string): Picture[] {
  const game = divideArtGame(level, rev);
  const by = new Map<number, ArcadeInputEvent>(decodeDivideRun(raw).events.map((e) => [e.t, e]));
  const out: Picture[] = [];
  let s = game.init(seed);
  for (;;) {
    if (s.tick % 211 === 0) {
      const log: string[] = [];
      game.draw(logCanvas(log), s, { width: 375, height: 629 });
      out.push({ rev, level, seed, tick: s.tick, calls: log.length, hash: sha(log) });
    }
    s = game.step(s, by.get(s.tick + 1) ?? null);
    if (game.isOver(s)) return out;
  }
}
const rev1Runs = (): { who: string; level: Level; seed: number; raw: string }[] => JSON.parse(readFileSync(join(import.meta.dir, "fixtures", "divide-rev1-runs.json"), "utf8"));
const rev1Pictured = () => rev1Runs().filter((r) => r.who === "good bot");

/** Replays and redraws everything frozen and lists what differs (none: all identical). */
export function divideLegacyFailures(): { runs: number; pictures: number; failures: string[] } {
  const frozen = JSON.parse(gunzipSync(readFileSync(FILE)).toString("utf8")) as Frozen;
  const failures: string[] = [];
  for (const run of frozen.runs) {
    const r = replayed(run.level, run.seed, run.raw);
    const label = `divideRev 2, ${run.level} seed ${run.seed} (${run.who})`;
    if (r.score !== run.score || r.flagged !== run.flagged) failures.push(`${label}: ${r.score}${r.flagged ? " flagged" : ""}, was ${run.score}${run.flagged ? " flagged" : ""}`);
    if (JSON.stringify(r.parts) !== JSON.stringify(run.parts)) failures.push(`${label}: the parts differ`);
    if (hashOf(r.state, run.keys) !== run.hash || Object.keys(r.state).join() !== run.keys.join()) failures.push(`${label}: the final state differs`);
    if (r.marks !== run.marks) failures.push(`${label}: the reveal's marks differ`);
  }
  const now = drawn(frozen.runs);
  if (now.length !== frozen.pictures.length) failures.push(`pictures: ${now.length}, were ${frozen.pictures.length}`);
  now.forEach((p, i) => {
    const was = frozen.pictures[i];
    if (was && JSON.stringify(p) !== JSON.stringify(was)) failures.push(`divideRev ${p.rev} picture, ${p.level} seed ${p.seed} at tick ${p.tick}: differs (${p.calls} calls, were ${was.calls})`);
  });
  return { runs: frozen.runs.length, pictures: now.length, failures };
}
function drawn(runs: readonly { who: string; level: Level; seed: number; raw: string }[]): Picture[] {
  return [
    ...rev1Pictured().flatMap((r) => pictures(1, r.level, r.seed, r.raw)),
    ...runs.filter((r) => r.who === "good bot" || r.who === "proving player").flatMap((r) => pictures(2, r.level, r.seed, r.raw)),
  ];
}

async function record(): Promise<void> {
  if (existsSync(FILE)) throw new Error(`${FILE} exists and is frozen`);
  const { DIVIDE_DEALS } = await import("../src/lib/duel/divideDeal.server");
  const { DIVIDE_BOTS } = await import("./divide-bots");
  const { deepRun, divideRun2 } = await import("./divide2-lib");
  const runs: Run[] = [];
  const push = (who: string, level: Level, seed: number, raw: string) => {
    const { state, ...r } = replayed(level, seed, raw);
    const keys = Object.keys(state);
    runs.push({ who, level, seed, raw, ...r, keys, hash: hashOf(state, keys) });
  };
  for (const level of LEVELS) {
    const deal = DIVIDE_DEALS[level];
    push("proving player", level, deal[0]!, deepRun(deal[0]!, level).raw);
    for (const [i, name] of ["Weak", "Good", "Elite", "Flawless"].entries()) {
      const seed = deal[i + 1]!;
      push(`${name.toLowerCase()} bot`, level, seed, divideRun2(seed, level, { ...DIVIDE_BOTS.find((b) => b.name === name)!.policy, rng: seed }).raw);
    }
    push("tampered score", level, deal[0]!, runs.find((r) => r.level === level)!.raw.replace("|200|", "|150|"));
    push("no input", level, deal[5]!, `${deal[5]}|0||0|`);
  }
  const frozen: Frozen = { runs, pictures: drawn(runs) };
  writeFileSync(FILE, gzipSync(JSON.stringify(frozen), { level: 9 }));
  for (const r of runs) console.log(`${r.level} ${r.seed} ${r.who}: ${r.score}${r.flagged ? " flagged" : ""}`);
  console.log(`${frozen.pictures.length} pictures, ${Math.round(frozen.pictures.reduce((n, p) => n + p.calls, 0) / frozen.pictures.length)} calls each on average`);
}

if (import.meta.main) {
  console.error = () => {};
  console.warn = () => {};
  if (process.argv.includes("--record")) await record();
  else {
    const r = divideLegacyFailures();
    for (const f of r.failures.slice(0, 30)) console.log(`  - ${f}`);
    console.log(`${r.failures.length ? "DIFFERS" : "SAME"}: ${r.runs} runs, ${r.pictures} pictures, ${r.failures.length} differences`);
  }
}
