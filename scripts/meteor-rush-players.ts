/**
 * Three computer players of different strength on Meteor's dealt snakeRev 19 boards, scored through the server's own grade.
 * Bots, not people: they show how far apart different play lands. `bun scripts/meteor-rush-players.ts [boards=40]`
 */
import { SNAKE19_DEALS } from "../src/lib/duel/snakeDealV19.server";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { meanOf, PLAYERS, playRush } from "./meteor-rush-bot";
import { proveRush } from "./meteor-rush-oracle";

/** Each player's scores on `n` dealt boards spread over the level's list, the same boards for all three. */
export function playersOn(level: Level, n: number): number[][] {
  const seeds = Array.from({ length: n }, (_, i) => SNAKE19_DEALS[level][Math.trunc((i * SNAKE19_DEALS[level].length) / n)]!);
  return PLAYERS.map((who) => seeds.map((seed, i) => {
    const run = playRush(level, seed, who, i + 1);
    const graded = proveRush(level, seed, run.events);
    if (graded.flagged || graded.score !== run.score) throw new Error(`${level} ${seed} ${who.name}: the server says ${graded.score}, the run ${run.score}`);
    return graded.score;
  }));
}

if (import.meta.main) {
  const n = Number(process.argv[2] ?? 40);
  for (const level of LEVELS) {
    const t = performance.now();
    const all = playersOn(level, n);
    console.log(`${level} (${n} dealt boards, ${((performance.now() - t) / 1000).toFixed(0)} s)`);
    all.forEach((list, i) => {
      const s = [...list].sort((a, b) => a - b);
      const q = (p: number) => s[Math.min(s.length - 1, Math.trunc(p * s.length))]!;
      console.log(`  ${PLAYERS[i]!.name.padEnd(9)} mean ${meanOf(list).toFixed(0).padStart(3)}  lowest ${s[0]}  quarter ${q(0.25)}  middle ${q(0.5)}  three quarters ${q(0.75)}  best ${s.at(-1)}`);
    });
    const beat = (a: number, b: number) => all[a]!.filter((x, i) => x > all[b]![i]!).length;
    console.log(`  same board: steady beats beginner ${beat(1, 0)}/${n}, strong beats steady ${beat(2, 1)}/${n}`);
  }
}
