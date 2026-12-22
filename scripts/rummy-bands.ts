/**
 * Rummy Rush's kit figures (Dec 2026, rummyRev 1; `--rev=2` for rummyRev 2), a tool: every kit player at every level on fresh seeds, the score
 * spread, how many go out, the mean turns and time to go out. Figures only; nothing is tuned toward them.
 *
 *   bun scripts/rummy-bands.ts [--seeds=60] [--rev=2]
 */
import { RUMMY_LEVEL_NAMES } from "../src/lib/arcade/cards/rummyLevels";
import { replayRummyRun } from "../src/lib/duel/rummy";
import { playRummyKit, RUMMY_KIT_LEVELS, RUMMY_PEOPLE } from "./rummy-kits";

const n = Number(process.argv.find((a) => a.startsWith("--seeds="))?.slice(8) ?? 60);
const rev = Number(process.argv.find((a) => a.startsWith("--rev="))?.slice(6) ?? 1);
const q = (xs: number[], f: number) => [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(f * xs.length))]!;
for (const name of RUMMY_LEVEL_NAMES) {
  console.log(`\nRummy Rush (Cards & Board), ${name}, ${n} fresh seeds from 10000; kit specs: draw s / discard s / careless share / counts outs`);
  for (const kit of RUMMY_KIT_LEVELS) {
    const scores: number[] = [];
    let out = 0;
    let turns = 0;
    let secs = 0;
    let melded = 0;
    for (let i = 0; i < n; i++) {
      const seed = 10_000 + i;
      const run = playRummyKit(kit, seed, name, seed, rev);
      const r = replayRummyRun(seed, run.answer, rev, name);
      if (r.flagged) throw new Error(`${name} ${kit} seed ${seed}: flagged`);
      scores.push(r.score);
      melded += r.melded;
      if (r.out) {
        out++;
        turns += r.turns;
        secs += r.finishSeconds;
      }
    }
    const spec = kit in RUMMY_PEOPLE ? RUMMY_PEOPLE[kit as keyof typeof RUMMY_PEOPLE] : null;
    console.log(
      `${kit.padEnd(8)} min ${String(q(scores, 0)).padStart(3)}  p25 ${String(q(scores, 0.25)).padStart(3)}  median ${String(q(scores, 0.5)).padStart(3)}  p75 ${String(q(scores, 0.75)).padStart(3)}  max ${String(q(scores, 1)).padStart(3)}  out ${String(Math.round((100 * out) / n)).padStart(3)} %  mean melded ${(melded / n).toFixed(1)}${out ? `, out in ${(turns / out).toFixed(1)} turns / ${(secs / out).toFixed(1)} s` : ""}${spec ? ` (spec ${spec.drawS}/${spec.discardS}/${spec.careless}/${spec.counts ? "yes" : "no"})` : ""}`,
    );
  }
}
