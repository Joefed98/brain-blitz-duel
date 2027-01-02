/**
 * Builds Stampede's proved deals (src/lib/duel/stampedeDeal.server.ts): the first 120 seeds a level whose perfect player
 * scores exactly 200 through the server replay, on a road worth running: it grows into the hundreds without ever
 * reaching the count's cap, at most a third of its gates can only cost men, and Hard and Expert hold their gates of three.
 *   bun scripts/stampede-deal.ts            all four levels (in parallel)
 *   bun scripts/stampede-deal.ts <level>    prints one level's seeds
 */
import { writeFileSync } from "node:fs";
import { ST_GATE, ST_MAX, ST_WALL, stCheckpoint, stRoad, ST_CHECKPOINT_INTERVAL, stampedeGameFor } from "../src/lib/arcade/stampede";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { encodeStampedeRun, replayStampedeRun } from "../src/lib/duel/stampede";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { stampedePlay } from "./stampede-players";

export const STAMPEDE_DEALS = 120;
const TRIPLES: Record<Level, number> = { easy: 0, normal: 0, hard: 1, expert: 2 };

/** The run as the phone would send it, replayed by the server. */
export function stampedeSend(seed: number, level: Level, events: ArcadeInputEvent[]) {
  const game = stampedeGameFor(level);
  const at = new Map(events.map((e) => [e.t, e]));
  const checkpoints = [];
  let s = game.init(seed);
  while (!game.isOver(s) && s.tick < game.runTicks) {
    s = game.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % ST_CHECKPOINT_INTERVAL === 0) checkpoints.push(stCheckpoint(s));
  }
  const answer = encodeStampedeRun({ seed, claimedScore: game.score(s), events, endTick: s.tick, checkpoints });
  return { answer, result: replayStampedeRun(seed, answer, level) };
}

export function stampedeRoadProblems(seed: number, level: Level): string[] {
  const r = stRoad(seed, level);
  const out: string[] = [];
  const gates = r.rows.filter((q) => q.t === ST_GATE).map((q) => q.gates!);
  const walls = r.rows.filter((q) => q.t === ST_WALL).map((q) => q.v);
  if (r.best[0]! < 45 || r.best[1]! < 130 || r.best[2]! < 380) out.push("it stays small");
  if (r.best.some((v) => v > ST_MAX * 0.93)) out.push("it reaches the cap");
  if (!(walls[0]! < walls[1]! && walls[1]! < walls[2]!)) out.push("the walls do not climb");
  if (gates.filter((g) => g.every((x) => x.k === "-" || x.k === "/")).length * 3 > gates.length) out.push("too many gates that only cost");
  if (gates.filter((g) => g.length === 3).length < TRIPLES[level]) out.push("too few gates of three");
  if (r.traps < (level === "easy" ? 3 : 8)) out.push("too few traps");
  return out;
}

function build(level: Level): number[] {
  const out: number[] = [];
  for (let seed = 1; out.length < STAMPEDE_DEALS; seed++) {
    if (stampedeRoadProblems(seed, level).length) continue;
    const { result } = stampedeSend(seed, level, stampedePlay(seed, level, "oracle").events);
    if (result.score === 200 && !result.flagged) out.push(seed);
  }
  return out;
}

if (import.meta.main) {
  const only = process.argv[2] as Level | undefined;
  if (only) console.log(JSON.stringify(build(only)));
  else {
    const jobs = LEVELS.map((l) => Bun.spawn(["bun", import.meta.path, l], { stdout: "pipe" }));
    const lists = await Promise.all(jobs.map((j) => new Response(j.stdout).text()));
    writeFileSync(
      new URL("../src/lib/duel/stampedeDeal.server.ts", import.meta.url),
      `/**
 * Stampede's deal (stampedeRev 1, 27 Dec 2026): ${STAMPEDE_DEALS} seeds a level, each proved by the perfect player
 * (scripts/stampede-players.ts) to score exactly 200 through the server replay. Built by \`bun scripts/stampede-deal.ts\`;
 * stampede-check proves them again, and stampede-polish-check at stampedeRev 2 (30 Dec 2026), which rooms deal. Server only.
 */
import type { Level } from "@/lib/levels/levels";
import { STAMPEDE_REV } from "@/lib/arcade/stampede";

export const STAMPEDE_DEAL: Readonly<Record<Level, readonly number[]>> = {
${LEVELS.map((l, i) => `  ${l}: ${(JSON.parse(lists[i]!) as number[]).join(", ").replace(/^/, "[").replace(/$/, "]")},`).join("\n")}
};

/** The puzzle a round deals for its own seed; \`level\` is stored only off Normal. */
export function generateStampede(roomSeed: number, level?: Level | null, rev: number = STAMPEDE_REV): { type: "stampede"; seed: number; stampedeRev: number; level?: Level } {
  const lv: Level = level ?? "normal";
  const list = STAMPEDE_DEAL[lv];
  return { type: "stampede", seed: list[(roomSeed >>> 0) % list.length]!, stampedeRev: rev, ...(lv === "normal" ? {} : { level: lv }) };
}
`,
    );
  }
}
