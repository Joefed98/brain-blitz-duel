/** Prints a Cue Ball match shot by shot. */
import { cueball } from "./find";
import { CUE_SKILLS } from "../../../../../scripts/live-cueball-bots";
import { cueBallLiveGame, cueBallDown, cueBallSum } from "../../../../../src/lib/live/games/cueball/game";
const [a, b, sk, d] = process.argv.slice(2) as string[];
for (let seed = Number(a); seed <= Number(b); seed++) {
  const S = (CUE_SKILLS as any)[sk!], r = cueball(seed, d === "d", S, S), g = cueBallLiveGame;
  let s = g.init(seed, { level: "normal", decider: d === "d" } as never), call: unknown = null, out = "", i = [0, 0];
  while (!g.isOver(s)) {
    const inp = [0, 1].map((k) => { const e = r.logs[k as 0]![i[k]!]; if (!e || e[0] !== s.tick + 1) return null; i[k]!++; return { t: e[0], k: e[1], a: e[2], b: e[3], c: e[4], d: e[5] }; });
    const op = s.openedAt; s = g.step(s, inp as never);
    if (!op && s.openedAt) out += `open@${s.tick} first ${s.play.turn}; `;
    if (inp[0] || inp[1]) out += `[${s.tick} k${(inp[0] ?? inp[1])!.k} s${inp[0] ? 0 : 1}] `;
    const c = s.openedAt ? s.play.table.call : null;
    if (c !== call) { call = c; const t = s.play.table; if (c) out += `${s.tick}:${c.seat}${c.what} ${cueBallDown(t, 0)}-${cueBallDown(t, 1)} (${cueBallSum(t, 0)}/${cueBallSum(t, 1)}) `; }
  }
  console.log(`seed ${seed} end ${s.tick} ${(s.tick / 60).toFixed(1)}s ${JSON.stringify(g.standing(s))}\n  ${out}`);
}
