/** Replay the repo's Hundred Metres hands through gradeAnswer on actual live, seeded deals. */
import { deepStrictEqual } from "node:assert";
import { generatePuzzle } from "../../../src/lib/duel/generate.server";
import { withSeededRandom } from "../../../src/lib/duel/random";
import {
  encodeSprintLog,
  replaySprint,
  sprintTimeLimitMs,
  SPRINT_AIR_MS,
  type SprintPuzzleData,
  type SprintInput,
} from "../../../src/lib/duel/sprint";
import { SPRINT_LEVEL_NAMES, type SprintLevelName } from "../../../src/lib/duel/sprintLevels";
import { sprintKitInputs } from "../../sprint-kits";
import { replayAudit } from "./replay";

export const sprintFromSeed = (seed: number, level: SprintLevelName) =>
  withSeededRandom(seed, () =>
    generatePuzzle("sprint", { bankSeed: seed, level }),
  ) as SprintPuzzleData;

/** A runner who keeps one beat, leaves either thumb free in flight, then dips at the stripe. */
export function paceRace(
  p: SprintPuzzleData,
  beat: number,
  aim = 500,
  arrive = 200,
): SprintInput[] {
  const list: SprintInput[] = [];
  let t = p.goMs + arrive;
  let foot: "L" | "R" = "L";
  let dipped = false;
  while (t < sprintTimeLimitMs(p) - 50) {
    const r = replaySprint(p, list, t);
    if (r.raceMs !== null) break;
    const time = (x: number) =>
      r.end.v ? Math.round(((x - r.distanceMm) * 1000) / r.end.v) : Infinity;
    const next = r.hurdles.indexOf(null);
    if (next >= 0) {
      const wait = time(p.hurdles[next]! - (p.zoneFarMm + p.zoneNearMm) / 2);
      if (wait <= beat) {
        const at = t + Math.max(1, wait);
        list.push({ k: "J", t: at });
        t = at + SPRINT_AIR_MS + 10;
        continue;
      }
    }
    list.push({ k: foot, t });
    foot = foot === "L" ? "R" : "L";
    if (!dipped && aim > 0 && time(100000 - aim) <= beat) {
      list.push({ k: "D", t: t + Math.max(1, time(100000 - aim)) });
      dipped = true;
    }
    t += beat;
  }
  return list;
}
if (import.meta.main) {
  const n = Number(process.argv[2] ?? 60);
  const audit = replayAudit();
  for (const level of SPRINT_LEVEL_NAMES) {
    const table: Record<string, number[]> = {};
    const add = (k: string, v: number) => (table[k] ??= []).push(v);
    const deals = new Set<string>();
    const proven: number[] = [];
    for (let i = 0; i < n; i++) {
      const seed = 41030 + i * 7919;
      const p = sprintFromSeed(seed, level);
      deepStrictEqual(p, sprintFromSeed(seed, level));
      deals.add(p.hurdles.join());
      if (!i)
        console.log(
          level,
          p.sprintRev,
          p.goMs,
          p.speedFullMs,
          p.hurdles.join(),
          p.zoneFarMm - p.zoneNearMm,
          p.rhythmTolPct,
        );
      const sample = (name: string, log: SprintInput[]) => {
        const r = replaySprint(p, log);
        const left =
          r.raceMs === null ? 0 : Math.max(0, sprintTimeLimitMs(p) - p.goMs - r.splits[9]!);
        const g = audit.grade(p, encodeSprintLog(log), left, undefined, left);
        if (g.isCorrect !== (r.raceMs !== null)) throw Error("Finish mismatch");
        add(name, g.score);
        add(name + "Finish", Number(g.isCorrect));
        add(name + "200", Number(g.score === 200));
        add(name + "Falls", r.stumbles);
        add(name + "Bars", r.cleared);
        add(name + "Air", r.outcomes.filter((a) => a === "air").length);
        if (r.raceMs !== null) add(name + "Ms", r.raceMs);
        if (name === "steady") {
          if (g.score !== 200)
            throw Error("No 200 on " + level + " " + seed + " (" + g.score + ", " + r.raceMs + ")");
          proven.push(r.raceMs!);
        }
        return g.score;
      };
      for (const k of ["average", "good", "great", "near", "perfect"] as const)
        sample(k, sprintKitInputs(p, k, seed));
      const steady = paceRace(p, 170);
      sample("steady", steady);
      sample(
        "upright",
        steady.filter((i) => i.k !== "D"),
      );
      sample("wideDip", paceRace(p, 170, 2250));
      sample("careful", paceRace(p, 195));
      add("gap", table.great!.at(-1)! - table.good!.at(-1)!);
    }
    const mean = (row: number[]) =>
      Math.round((row.reduce((a, b) => a + b, 0) * 100) / row.length) / 100;
    console.log(
      level,
      JSON.stringify({
        distinct: deals.size,
        proved: proven.length,
        fastest: Math.min(...proven),
        slowest: Math.max(...proven),
        ...Object.fromEntries(Object.entries(table).map(([k, v]) => [k, mean(v)])),
      }),
    );
  }
  audit.close();
}
