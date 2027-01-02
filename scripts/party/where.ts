/** How long a go lasts and how the players left it, match by match: `bun scripts/party/where.ts lastfloor [seats]`. A tool, not a check. */
import { GAMES } from "./games";
import { playSim } from "./play";

const [id = "lastfloor", seats = "8"] = process.argv.slice(2);
const { game, play } = GAMES[id]!;
for (let i = 0; i < 4; i++) {
  const { states } = playSim(game, play, { seats: Number(seats), seed: 500 + i * 13, skills: Array.from({ length: Number(seats) }, () => 0.6), keep: true });
  const seen = new Map<number, number>();
  const last: string[] = [];
  for (const s of states) for (const [kind, tick, seat] of s.events) {
    if (tick !== s.tick) continue;
    seen.set(kind, (seen.get(kind) ?? 0) + 1);
    if (seat >= 0 && last.length < 400) last.push(`${kind}@${(tick / 60).toFixed(0)}`);
  }
  console.log(`${(states.length / 60).toFixed(0)} s; events ${[...seen].map(([k, n]) => `${k}:${n}`).join(" ")}; ${last.filter((l) => l.startsWith("3@")).join(" ")}`);
}
