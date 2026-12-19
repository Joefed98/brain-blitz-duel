/**
 * Night Shift's kit figures (shiftRev 1, the first half): every kit at every level on the level's proved deal, through
 * the server replay. Figures only, never targets.
 *
 *   bun scripts/nightshift-bands.ts [--seeds=60]
 */
import { LEVELS } from "../src/lib/levels/levels";
import { NIGHTSHIFT_DEALS } from "../src/lib/duel/nightshiftDeal.server";
import { NS_KITS, nightshiftBotRun } from "./nightshift-bots";

const seeds = Number(process.argv.find((a) => a.startsWith("--seeds="))?.slice(8) ?? 60);

export function nightshiftBands(level: (typeof LEVELS)[number], n: number) {
  const rows: Record<string, { scores: number[]; cleared: number; unseen: number; seen: number; flagged: number }> = {};
  for (const kit of NS_KITS) rows[kit] = { scores: [], cleared: 0, unseen: 0, seen: 0, flagged: 0 };
  const deal = NIGHTSHIFT_DEALS[level];
  for (let i = 0; i < n; i++) {
    const seed = deal[i % deal.length]!;
    for (const kit of NS_KITS) {
      const r = nightshiftBotRun(seed, level, kit, i + 1).result;
      const row = rows[kit]!;
      row.scores.push(r.score);
      if (r.floors === 3) row.cleared += 1;
      row.unseen += r.unseenFloors;
      row.seen += r.seen;
      if (r.flagged) row.flagged += 1;
    }
  }
  return rows;
}

if (import.meta.main) {
  for (const level of LEVELS) {
    console.log(`\nNight Shift (Action), ${level}, ${seeds} deal seeds`);
    const rows = nightshiftBands(level, seeds);
    for (const [kit, r] of Object.entries(rows)) {
      const s = [...r.scores].sort((a, b) => a - b);
      const q = (f: number) => s[Math.min(s.length - 1, Math.floor(f * s.length))]!;
      console.log(
        `${kit.padEnd(8)} min ${String(s[0]).padStart(3)}  p25 ${String(q(0.25)).padStart(3)}  median ${String(q(0.5)).padStart(3)}  p75 ${String(q(0.75)).padStart(3)}  max ${String(s[s.length - 1]).padStart(3)}  cleared ${String(Math.round((100 * r.cleared) / seeds)).padStart(3)} %  unseen floors ${(r.unseen / seeds).toFixed(1)}  seen ${(r.seen / seeds).toFixed(1)}  flagged ${r.flagged}`,
      );
    }
  }
}
