/**
 * Meteor snakeRev 18: the tuning tables of docs/arcade-standard/snake.md "snakeRev 18" (a tool, not a check). Three people
 * (meteor-loops-bot.ts PEOPLE) play the same seeds with each way of playing, or with each length of the bright section.
 *
 *   bun scripts/meteor-loops-tune.ts plays <level> [runs] [weak|average|strong]     loops against direct, tiny loops, empty crossings, wrapping
 *   bun scripts/meteor-loops-tune.ts bright <level> [runs] [who]    bright sections of 24, 30 and 36
 */
import type { Level } from "@/lib/levels/levels";
import { PEOPLE, playLoops, type BotRun, type Strategy } from "./meteor-loops-bot";

const [mode = "plays", level = "normal", n = "12", only = ""] = process.argv.slice(2);
const runs = Number(n);
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / Math.max(1, v.length);
const row = (name: string, list: BotRun[]) => {
  const s = list.map((r) => r.score).sort((a, b) => a - b);
  const done = list.filter((r) => r.score === 200).map((r) => r.state.endedTick / 60).sort((a, b) => a - b);
  const f = (x: number, d = 1) => x.toFixed(d).padStart(5);
  console.log(
    `${level.padEnd(6)} ${name.padEnd(16)} mean ${f(mean(s), 0)} median ${f(s[runs >> 1]!, 0)}  captures ${f(mean(list.map((r) => r.state.lp.captures)))}` +
      `  enclosed ${f(mean(list.map((r) => r.state.lp.enclosed)))}  tail crashes ${f(mean(list.map((r) => r.crashes.tail)))}  rock crashes ${f(mean(list.map((r) => r.crashes.rock)))}` +
      `  empty ${f(mean(list.map((r) => r.state.lp.empties)))}  edges ${f(mean(list.map((r) => r.state.lp.wraps)))}  oversized ${f(mean(list.map((r) => r.oversized)))}  longest tail ${f(mean(list.map((r) => r.longest)), 0)}  200 at ${done.length ? `${f(done[done.length >> 1]!, 0)} s (${done.length}/${runs})` : "  never"}  crashed out ${list.filter((r) => r.state.dead).length}/${runs}`,
  );
};
const strategies: Strategy[] = ["loops", "direct", "tiny", "empty", "wrap"];
for (const who of ["weak", "average", "strong"] as const) {
  if (only && who !== only) continue;
  const all = (strategy: Strategy, bright: number) => Array.from({ length: runs }, (_, i) => playLoops(level as Level, 7000 + i, strategy, PEOPLE[who], 31 * i + 7, bright));
  if (mode === "bright") for (const b of [24, 30, 36]) row(`${who} bright ${b}`, all("loops", b));
  else for (const st of strategies) row(`${who} ${st}`, all(st, 30));
}
