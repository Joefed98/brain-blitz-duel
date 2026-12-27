/**
 * Home Run's moment to protect (homerunRev 10): the last pitch before a bell with two outs, swing or leave it? For each
 * skill the points a swing earns on average against leaving the pitch, at strikes and at balls. A measuring
 * tool, not a check: `bun scripts/homerun-v10-last-pitch.ts [--level=normal]`
 */
import { homerunGameFor, HOMERUN_REV_10, type HomerunState } from "../src/lib/arcade/homerun";
import { homerunInningsPlan, HR10_INNINGS, HR10_ON_BASE_EACH, HR10_OUT_EACH, HR10_PITCHES, HR10_RUN_EACH, hr10Bell, hr10Kept, hrLevelOf } from "../src/lib/arcade/homerunInnings";
import { HOMERUN_DEAL_V8 } from "../src/lib/duel/homerunDealV8.server";
import { ALL_LEVELS, Human, HUMAN_LIMITS, LEVEL_LABEL } from "./arcade-skill-bands/human";
import { swipeEvents } from "./homerun-v9-oracle";
import { batter, type Swing } from "./homerun-v10-bands";

const level = hrLevelOf(process.argv.find((a) => a.startsWith("--level="))?.slice(8));
const game = homerunGameFor(HOMERUN_REV_10, level);
/** Points before the caps, so a full part does not hide the choice. */
const worth = (s: HomerunState) => HR10_RUN_EACH * s.inn!.runs + HR10_ON_BASE_EACH * s.inn!.onBase! + HR10_OUT_EACH * hr10Kept(s.inn!);
/** The innings' last pitch from here with `w`, to its bell. */
function rest(s: HomerunState, w: Swing | null, bell: number): number {
  const at = new Map(w ? swipeEvents([w]).map((e) => [e.t, e]) : []);
  while (s.tick < bell) s = game.step(s, at.get(s.tick + 1) ?? null);
  return worth(s);
}
console.log(`${level}, the last pitch of an innings, two outs: points a swing earns over leaving it`);
for (const zone of [true, false]) for (const strikes of [0, 2]) for (const bases of [0, 2, 7]) {
  const row: string[] = [];
  for (const skill of ALL_LEVELS.filter((l) => l !== "perfect")) for (const power of [false, true]) {
    let sum = 0;
    let n = 0;
    for (const [i, seed] of HOMERUN_DEAL_V8[level].entries()) for (let k = 0; k < HR10_INNINGS; k++) {
      const last = (k + 1) * HR10_PITCHES - 1;
      if (homerunInningsPlan(seed, `${level}10`).pitches[last]!.zone !== zone) continue;
      let s = game.init(seed);
      while (s.inn!.i < last || s.tick < s.inn!.release - 1) s = game.step(s, null);
      const inn = s.inn!;
      // A swing earlier in the innings, so its outs are paid.
      const hits = inn.hits.map((h, j) => (j === last - 1 ? { ...h, st: 1 } : h));
      s = { ...s, inn: { ...inn, hits, outs: 2, strikes, balls: 0, bases } };
      const h = new Human("homerun", seed + i + k, skill, HUMAN_LIMITS);
      let w: Swing | null = null;
      while (!w) w = batter(h, seed, s, power);
      sum += rest(s, w, hr10Bell(k)) - rest(s, null, hr10Bell(k));
      n++;
    }
    row.push(`${power ? "full" : `${LEVEL_LABEL[skill]} smooth`} ${(sum / n).toFixed(1)}`);
  }
  console.log(`  a ${zone ? "strike" : "ball"}, ${strikes} strikes, ${bases === 0 ? "nobody on" : bases === 2 ? "a runner on second" : "bases loaded"}: ${row.join(" · ")}`);
}
