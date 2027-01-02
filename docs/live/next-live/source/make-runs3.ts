/** Writes runs3.json: the matches these sheets are drawn from, on the live rules (Curl Champ on curlRev 9's ice). */
import { curl, puck } from "./find2"; import { cueball } from "./find";
import { CUE_SKILLS as S } from "../../../../../scripts/live-cueball-bots";
import { CURL_SKILLS, playCurlChamp } from "../../../../../scripts/live-curlchamp-bots";
import { curlChampLiveGame as g } from "../../../../../src/lib/live/games/curlchamp/game";
const row = (e: any) => [e.t, e.k, e.a, e.b ?? 0, e.c ?? 0, e.d ?? 0];
const curlWith = (seed: number, sk: any, decider = false) => { const m = playCurlChamp(seed, [sk, sk], "normal", decider), st = g.standing(m.state); return { game: "curlchamp", seed, decider, logs: m.logs.map((l) => l.map(row)), end: m.state.tick, points: [...st.points], winner: st.winner, note: "" }; };
const W = { aim: 110, weight: 420, think: 270 };
const runs: Record<string, any> = {
  "p-win": { me: 0, ...(await puck(24)) }, "p-loss": { me: 0, ...(await puck(1)) }, "p-draw": { me: 0, ...(await puck(2)) }, "p-extra": { me: 0, ...(await puck(25, true)) },
  "c-win": { me: 0, ...cueball(16, false, S.expert, S.expert) }, "c-loss": { me: 0, ...cueball(18, false, S.expert, S.expert) }, "c-extra": { me: 0, ...cueball(61, true, S.club, S.club) }, "c-draw": { me: 0, ...cueball(54, true, S.casual, S.casual) },
  "c-slow": { me: 0, ...cueball(16, false, { ...S.expert, think: 560 }, { ...S.expert, think: 560 }) },
  "k-win": { me: 0, ...curl(10, "club") }, "k-loss": { me: 0, ...curl(21, "club") }, "k-extra": { me: 0, ...curl(9, "club") },
  "k-slow": { me: 0, ...curlWith(10, { ...CURL_SKILLS.club, think: 520 }) }, "k-draw": { me: 0, ...curlWith(Number(process.argv[2] ?? 1), W) },
};
for (const [k, r] of Object.entries(runs)) console.log(k, r.seed, r.points.join("-"), (r.end / 60).toFixed(1), "w", r.winner, String(r.note).slice(0, 500));
await Bun.write(`${import.meta.dir}/runs3.json`, JSON.stringify(runs)); process.exit(0);
