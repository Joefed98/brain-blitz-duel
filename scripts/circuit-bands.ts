/**
 * Circuit Duel's bands (a report, never a check or a target): every skill level's bot at every game level on dealt
 * seeds, each run encoded as the phone sends it and scored by the server replay. Prints min / p25 / median / p75 / max
 * of the score and the median of each part.
 *
 *   bun scripts/circuit-bands.ts [--seeds=24] [--levels=easy,normal] [--skills=weak,good] [--rev=1] [--json]
 *
 * circuitRev 2 unless --rev=1 (the dealt circuitRev 3 has players of its own: scripts/circuit3-bots.ts); its perfect level is the paced player (circuit2-lib.ts).
 */
import { CIRCUIT_REV_WIRE } from "../src/lib/arcade/circuit";
import { CIRCUIT_DEALS } from "../src/lib/duel/circuitDeal.server";
import type { Level } from "../src/lib/levels/levels";
import { ALL_LEVELS, LEVEL_LABEL, type SkillLevel } from "./arcade-skill-bands/human";
import { circuitBotEvents } from "./circuit-bots";
import { circuitRunThroughServer } from "./circuit-oracle";
import { circuitRun2, pacedEvents } from "./circuit2-lib";

const GAME_LEVELS: Level[] = ["easy", "normal", "hard", "expert"];

export interface BandRow {
  level: Level;
  skill: SkillLevel;
  scores: number[];
  parts: Record<string, number>;
  fresh: number;
  burns: number;
  flagged: number;
}

const q = (v: readonly number[], p: number) => {
  const s = [...v].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1) + 0.5))]!;
};

export function circuitBands(seeds: number, levels = GAME_LEVELS, skills: readonly SkillLevel[] = ALL_LEVELS, rev: number = CIRCUIT_REV_WIRE): BandRow[] {
  const rows: BandRow[] = [];
  for (const level of levels) {
    const deal = CIRCUIT_DEALS[level];
    for (const skill of skills) {
      const scores: number[] = [];
      const parts: Record<string, number[]> = {};
      const fresh: number[] = [];
      const burns: number[] = [];
      let flagged = 0;
      for (let i = 0; i < seeds; i++) {
        const seed = deal[i % deal.length]!;
        const r =
          rev < 2
            ? circuitRunThroughServer(seed, circuitBotEvents(seed, level, skill), level).result
            : circuitRun2(seed, skill === "perfect" ? pacedEvents(seed, level) : circuitBotEvents(seed, level, skill, rev), level).result;
        if (r.flagged) flagged++;
        scores.push(r.score);
        fresh.push(r.fresh);
        burns.push(r.burns);
        for (const p of r.parts) (parts[p.key] ??= []).push(p.points);
      }
      rows.push({ level, skill, scores, parts: Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, q(v, 0.5)])), fresh: q(fresh, 0.5), burns: q(burns, 0.5), flagged });
    }
  }
  return rows;
}

export function bandLine(r: BandRow): string {
  const s = r.scores;
  const parts = Object.entries(r.parts).map(([k, v]) => `${k} ${v}`).join(", ");
  return `${r.level.padEnd(6)} ${LEVEL_LABEL[r.skill].padEnd(12)} ${q(s, 0)} / ${q(s, 0.25)} / ${q(s, 0.5)} / ${q(s, 0.75)} / ${q(s, 1)}  · fresh ${r.fresh}, burns ${r.burns}; parts ${parts}${r.flagged ? `; FLAGGED ${r.flagged}` : ""}`;
}

if (import.meta.main) {
  const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
  const seeds = Number(arg("seeds") ?? 24);
  const levels = (arg("levels")?.split(",") ?? GAME_LEVELS) as Level[];
  const skills = (arg("skills")?.split(",") ?? ALL_LEVELS) as SkillLevel[];
  console.log(`Circuit Duel bands, ${seeds} dealt seeds a cell: min / p25 / median / p75 / max`);
  const rows = circuitBands(seeds, levels, skills, Number(arg("rev") ?? CIRCUIT_REV_WIRE));
  for (const r of rows) console.log(bandLine(r));
  if (process.argv.includes("--json")) console.log(JSON.stringify(rows));
}
