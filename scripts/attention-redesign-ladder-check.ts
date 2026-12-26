/**
 * The Attention redesign's ladders (14 Dec 2026): on the new stamps (Labyrinth mazeRev 7, Double Take spotRev 5,
 * Matchmaker pairRev 5) every level is clearly harder than the one before, for d3-ladder-lib's average player and its
 * elite held to the human limits: the average's mean at least 5 lower, the elite at 200 less often and no higher on
 * average. Expert's share of elite 200s is printed (D3's own rule, at least a fifth, stays proved on D3's deals by
 * d3-attention-ladder-check). `--part=k/3`: one game a part.
 */
import { measure } from "./d3-ladder-lib";
import { pinPreAttentionPlay } from "../src/lib/duel/attentionPlay/pin";

// The redesign's own stamps; the Attention gameplay build (22 Dec 2026) deals the next ones (attention-play-check).
pinPreAttentionPlay(true);

const GAMES = ["maze", "spotdiff", "pairmatch"] as const;
const LEVELS = ["easy", "normal", "hard", "expert"] as const;
/** Deals a level: the maze is slow to play (4 min for 60), the other two take seconds. */
const DEALS: Record<(typeof GAMES)[number], number> = { maze: 60, spotdiff: 300, pairmatch: 200 };
const partArg = process.argv.find((a) => a.startsWith("--part="))?.slice(7);
const [k, n] = partArg ? (partArg.split("/").map(Number) as [number, number]) : [1, 1];
const mine = GAMES.filter((_, i) => i % n === k - 1);

const failures: string[] = [];
for (const game of mine) {
  const rows = LEVELS.map((level) => ({ level, average: measure(game, level, "average", DEALS[game]), elite: measure(game, level, "elite", DEALS[game]) }));
  for (let i = 1; i < rows.length; i++) {
    const [a, b] = [rows[i - 1]!, rows[i]!];
    if (!(b.average.average <= a.average.average - 5)) failures.push(`${game}: the average player's ${b.level} (${b.average.average}) isn't clearly below ${a.level} (${a.average.average})`);
    if (!(b.elite.at200 < a.elite.at200)) failures.push(`${game}: the elite reaches 200 on ${b.level} (${b.elite.at200}) no less often than on ${a.level} (${a.elite.at200})`);
    if (!(b.elite.average <= a.elite.average)) failures.push(`${game}: the elite's ${b.level} average (${b.elite.average}) is above ${a.level}'s (${a.elite.average})`);
  }
  console.log(`${game.padEnd(10)} (${DEALS[game]} deals; Easy / Normal / Hard / Expert) average ${rows.map((r) => r.average.average).join(" / ")}; elite at 200 ${rows.map((r) => `${Math.round(r.elite.at200 * 100)}%`).join(" / ")}; elite average ${rows.map((r) => r.elite.average).join(" / ")}`);
}
if (failures.length) {
  for (const f of failures) console.log(`FAIL ${f}`);
  console.log(`FAIL attention-redesign-ladder-check: ${failures.length} failed`);
  process.exit(1);
}
console.log(`PASS attention-redesign-ladder-check: ${mine.join(", ")} step up level by level`);
