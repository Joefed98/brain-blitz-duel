/**
 * Hundred Metres' kit figures (Dec 2026, sprintRev 1), a tool: every kit player at every level on fresh seeds, the
 * score spread, how many finish, the mean race time, stumbles, knocked hurdles and the dip at the line (good dips, the
 * mean saving on them, and bad dips: too early or a second), and the share at full speed points (and how many would be
 * without the dip's saving). Figures only; nothing is tuned toward
 * them.
 *
 *   bun scripts/sprint-bands.ts [--seeds=60]
 */
import { generateSprint } from "../src/lib/duel/sprint.server";
import { SPRINT_LEVEL_NAMES } from "../src/lib/duel/sprintLevels";
import { gradeSprintLog } from "../src/lib/duel/standard/sprint.server";
import { SPRINT_KIT_LEVELS, SPRINT_PEOPLE, sprintKitLog } from "./sprint-kits";

const n = Number(process.argv.find((a) => a.startsWith("--seeds="))?.slice(8) ?? 60);
const q = (xs: number[], f: number) => [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(f * xs.length))]!;
for (const name of SPRINT_LEVEL_NAMES) {
  console.log(`\nHundred Metres (Speed), ${name}, ${n} fresh seeds from 10000; kit specs: step gap ms ± wobble / same thumb / jump error sd ms`);
  for (const kit of SPRINT_KIT_LEVELS) {
    const scores: number[] = [];
    let fin = 0;
    let time = 0;
    let stumbles = 0;
    let knocks = 0;
    let dips = 0;
    let saved = 0;
    let badDips = 0;
    let full = 0;
    let fullNoDip = 0;
    for (let i = 0; i < n; i++) {
      const seed = 10_000 + i;
      const p = generateSprint(seed, name === "normal" ? null : name);
      const g = gradeSprintLog(p, sprintKitLog(p, kit, seed));
      scores.push(g.score);
      if (g.replay.raceMs !== null) {
        fin++;
        time += g.replay.raceMs;
        if (g.replay.raceMs <= p.speedFullMs) full++;
        if (g.replay.raceMs + (g.replay.dip?.savedMs ?? 0) <= p.speedFullMs) fullNoDip++;
      }
      stumbles += g.replay.stumbles + g.replay.mistimed;
      knocks += g.replay.knocks;
      if (g.replay.dip && g.replay.dip.savedMs > 0) {
        dips++;
        saved += g.replay.dip.savedMs;
      }
      badDips += g.replay.badDips;
    }
    const spec = kit in SPRINT_PEOPLE ? SPRINT_PEOPLE[kit as keyof typeof SPRINT_PEOPLE] : null;
    console.log(
      `${kit.padEnd(8)} min ${String(q(scores, 0)).padStart(3)}  p25 ${String(q(scores, 0.25)).padStart(3)}  median ${String(q(scores, 0.5)).padStart(3)}  p75 ${String(q(scores, 0.75)).padStart(3)}  max ${String(q(scores, 1)).padStart(3)}  finished ${String(Math.round((100 * fin) / n)).padStart(3)} %  mean time ${fin ? (time / fin / 1000).toFixed(2) + " s" : "-"}, stumbles ${(stumbles / n).toFixed(1)}, knocks ${(knocks / n).toFixed(1)}, dips ${Math.round((100 * dips) / n)} % (${dips ? Math.round(saved / dips) : 0} ms), bad dips ${Math.round((100 * badDips) / n)} %, full speed ${Math.round((100 * full) / n)} % (${Math.round((100 * fullNoDip) / n)} % without the dip)${spec ? ` (spec ${spec.gap}±${spec.wobble} / ${spec.sameThumb} / ${spec.jumpSd})` : ""}`,
    );
  }
}
