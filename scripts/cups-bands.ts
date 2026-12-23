/**
 * Three Cups' kit figures (Dec 2026, cupsRev 1), a tool: every kit player at every level on fresh seeds, the score
 * spread, how many finish, and the mean right, wrong and missed picks. Figures only; nothing is tuned toward them.
 *
 *   bun scripts/cups-bands.ts [--seeds=60]
 */
import { generateCups } from "../src/lib/duel/cups.server";
import { CUPS_LEVEL_NAMES } from "../src/lib/duel/cupsLevels";
import { gradeCupsLog } from "../src/lib/duel/standard/cups.server";
import { CUPS_KIT_LEVELS, CUPS_PEOPLE, cupsKitLog } from "./cups-kits";

const n = Number(process.argv.find((a) => a.startsWith("--seeds="))?.slice(8) ?? 60);
const q = (xs: number[], f: number) => [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(f * xs.length))]!;
for (const name of CUPS_LEVEL_NAMES) {
  console.log(`\nThree Cups (Attention), ${name}, ${n} fresh seeds from 10000; kit specs: lose chance + per 100 ms under comfort / fooled by a fake / reaction ms`);
  for (const kit of CUPS_KIT_LEVELS) {
    const scores: number[] = [];
    let fin = 0;
    let right = 0;
    let wrong = 0;
    let missed = 0;
    for (let i = 0; i < n; i++) {
      const seed = 10_000 + i;
      const p = generateCups(seed, name === "normal" ? null : name);
      const g = gradeCupsLog(p, cupsKitLog(p, kit, seed));
      scores.push(g.score);
      if (g.finished) fin++;
      right += g.replay.correct;
      wrong += g.replay.wrong;
      missed += g.replay.missed;
    }
    const spec = kit in CUPS_PEOPLE ? CUPS_PEOPLE[kit as keyof typeof CUPS_PEOPLE] : null;
    console.log(
      `${kit.padEnd(8)} min ${String(q(scores, 0)).padStart(3)}  p25 ${String(q(scores, 0.25)).padStart(3)}  median ${String(q(scores, 0.5)).padStart(3)}  p75 ${String(q(scores, 0.75)).padStart(3)}  max ${String(q(scores, 1)).padStart(3)}  finished ${String(Math.round((100 * fin) / n)).padStart(3)} %  mean right ${(right / n).toFixed(1)}, wrong ${(wrong / n).toFixed(1)}, missed ${(missed / n).toFixed(1)}${spec ? ` (spec ${spec.lose} + ${spec.losePer100} under ${spec.comfortMs} ms, +${spec.losePerCup}/cup / ${spec.fooled} / ${spec.latMs}±${spec.latSd})` : ""}`,
    );
  }
}
