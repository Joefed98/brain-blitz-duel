/** Writes runs2.json: the Puck Rush and Curl Champ matches of round 2, on the live rules. bun make-runs2.ts */
import { curl, puck } from "./find2";
const runs = { "p-win": { me: 0, ...(await puck(24)) }, "p-extra": { me: 0, ...(await puck(25, true)) }, "k-win": { me: 0, ...curl(12, "club") }, "k-extra": { me: 0, ...curl(16, "club", true) } };
for (const [k, r] of Object.entries(runs)) console.log(k, r.seed, r.points.join("-"), (r.end / 60).toFixed(1), "w", r.winner, r.note);
await Bun.write(`${import.meta.dir}/runs2.json`, JSON.stringify(runs)); process.exit(0);
