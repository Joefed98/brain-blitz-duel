/**
 * The ten new games' before and after frames (a tool, not a check; 30 Dec 2026): each on one dealt round, played by the
 * game's own proof at the moments that show its signature, on the real stage (stage-frames.ts). Run it in a worktree of the
 * commit before with --tag=before and here with --tag=after, then --sheet=<before dir> lays the two side by side.
 *
 *   bun scripts/shots/new-games-frames.ts <ids…|all> [--levels=normal,expert] [--size=390x844] [--out=<dir>] [--tag=after] [--ticks=500,1100]
 */
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { generatePuzzle } from "../../src/lib/duel/generate.server";
import { withSeededRandom } from "../../src/lib/duel/random";
import type { Level } from "../../src/lib/levels/levels";
import { stageFrames, type FrameShot } from "./stage-frames";

type Log = readonly ArcadeInputEvent[];
type Puzzle = Record<string, unknown> & { seed: number };
type Run = (p: Puzzle, level: Level) => Promise<Log> | Log;

/** The run each game's own proof plays on a dealt round. */
export const RUNS: Record<string, Run> = {
  pastlives: async (p, level) => (await import("../pastlives-oracle")).pastOracleEvents(p.seed, level, 6, (p["pastRev"] as 1 | 2) ?? 1).events,
  sender: async (p, level) => p["senderRev"] === 3 ? (await import("../sender-volley-runs")).volleyWin(p.seed, level).events : (await import("../sender-oracle")).senderOracleEvents(p.seed, level, 60, 1, 260, (p["senderRev"] as 1 | 2) ?? 1).events,
  hitme: async (p, level) => (await import("../hitme-lib")).proveEvents(p.seed, level, 60, 54, p["hitRev"] as number),
  flail: async (p, level) => (await import("../space-runs")).flailProof(p.seed, level, p["flailRev"] as number),
  tightfit: async (p) => (await import("../tightfit-run")).tightFitLog(p as never, 40),
  onematch: async (p) => (await import("../onematch-run")).oneMatchLog(p as never, 90),
  stampede: async (p, level) => (await import("../stampede-players")).stampedeProof(p.seed, level, p.stampedeRev as number),
  fragile: async (p, level) => (await import("../fragile-player")).fragileOracle(p.seed, level, fragileRevOf(p["fragileRev"]))!.events,
  bringdown: async (p, level) => (await import("../bringdown-player")).bringdownOracle(p.seed, level, p["bringdownRev"] === 2 ? 2 : 1)!.events,
};
/** The moments shown, in sim ticks (Who Blows First: frames of its clock). */
export const TICKS: Record<string, number[]> = {
  pastlives: [900, 1700], sender: [700, 1500], hitme: [900, 1500], flail: [700, 1500], tightfit: [150, 700], onematch: [80, 150], stampede: [500, 1500], fragile: [600, 1300], bringdown: [500, 1100], blowfirst: [700, 1500],
};

export const dealt = (id: string, level: Level, bank = 7): Puzzle => withSeededRandom(4242 + bank, () => generatePuzzle(id as never, { bankSeed: bank, ...(level === "normal" ? {} : { level }) })) as unknown as Puzzle;

export async function shotOf(id: string, level: Level, size: string, ticks = TICKS[id]!): Promise<FrameShot> {
  const puzzle = dealt(id, level);
  const shot: FrameShot = { id, name: `${level}-${size}`, size, puzzle, ticks };
  if (id === "blowfirst") {
    const { blowPlayer } = await import("../blowfirst-players");
    shot.touches = blowPlayer(puzzle as never, "good", 3).flatMap((t) => [[Math.round(t.t / 16.67), "down", `[data-blow-socket="${t.socket}"]`, 0], [Math.round(t.t / 16.67) + 4, "up", `[data-blow-socket="${t.socket}"]`, 0]] as FrameShot["touches"] & object);
  } else shot.events = [...(await RUNS[id]!(puzzle, level))].map((e) => ({ ...e, d: e.d ?? 0 }));
  return shot;
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
  const named = args.filter((a) => !a.startsWith("--"));
  const ids = named.includes("all") ? Object.keys(TICKS) : named;
  const shots: FrameShot[] = [];
  for (const id of ids) for (const level of (opt("levels") ?? "normal,expert").split(",") as Level[]) shots.push(await shotOf(id, level, opt("size") ?? "390x844", opt("ticks")?.split(",").map(Number)));
  const made = await stageFrames(shots, { out: opt("out") ?? ".shots", tag: opt("tag") ?? "after", dpr: Number(opt("dpr") ?? 1) });
  console.log(made.join("\n"));
}
