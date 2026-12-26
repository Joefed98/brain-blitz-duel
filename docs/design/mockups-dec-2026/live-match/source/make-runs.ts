/** Writes runs.json: the scripted matches every picture is drawn from. Real rules, scripted players. bun make-runs.ts */
import { BOT_SHARP } from "../../../../../scripts/live-blockzone-bot";
import { CUE_SKILLS } from "../../../../../scripts/live-cueball-bots";
import { blockzone, cueball, rally } from "./find";
const S = CUE_SKILLS, bz = (s: number, d: boolean) => blockzone(s, d, BOT_SHARP, BOT_SHARP);
const runs = {
  "r-win": { me: 0, ...rally(120, false) }, "r-loss": { me: 0, ...rally(177, false) }, "r-extra": { me: 1, ...rally(32, true, 64) }, "r-draw": { me: 0, ...rally(57, false) },
  "b-win": { me: 0, ...bz(79, false) }, "b-loss": { me: 0, ...bz(54, false) }, "b-extra": { me: 1, ...bz(238, true) }, "b-draw": { me: 0, ...bz(186, false) }, "b-stack": { me: 0, ...bz(6, false) },
  "c-win": { me: 0, ...cueball(16, false, S.expert, S.expert) }, "c-loss": { me: 0, ...cueball(18, false, S.expert, S.expert) }, "c-extra": { me: 0, ...cueball(61, true, S.club, S.club) }, "c-draw": { me: 0, ...cueball(54, true, S.casual, S.casual) },
};
for (const [k, r] of Object.entries(runs)) console.log(k, r.seed, r.points.join("-"), (r.end / 60).toFixed(1), "w", r.winner, r.note.slice(0, 200));
await Bun.write(`${import.meta.dir}/runs.json`, JSON.stringify(runs));
