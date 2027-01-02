/** Plays a party game many times over with scripted players and says how it goes: `bun scripts/party/tune.ts offbalance [times]`. */
import { GAMES } from "./games";
import { playSim } from "./play";

const [id = "offbalance", times = "20"] = process.argv.slice(2);
const { game, play, tell } = GAMES[id]!;
for (const seats of [3, 8, 16]) {
  const rows: number[][] = [];
  const lines: string[] = [];
  let [len, ms, worst, wins, rank] = [0, 0, 0, 0, 0];
  const even: number[] = [];
  for (let i = 0; i < Number(times); i++) {
    // One strong player, one weak, the rest between.
    const skills = Array.from({ length: seats }, (_, k) => (k === i % seats ? 1 : k === (i + 1) % seats ? 0.1 : 0.55));
    const out = playSim(game, play, { seats, seed: 1_000 + i * 77, skills });
    const points = game.standing(out.state).points.slice(0, seats);
    const places = game.standing(out.state).places;
    rows.push([...points].sort((a, b) => b - a));
    wins += places[i % seats] === 1 ? 1 : 0;
    rank += (places[i % seats]! - 1) / (seats - 1);
    even.push((places[(i + 1) % seats]! - 1) / (seats - 1));
    len += out.ticks / 60;
    ms += out.ms / out.ticks;
    worst = Math.max(worst, out.worst);
    if (tell && i < 6) lines.push(tell(out.state));
  }
  const n = rows.length;
  const mean = (k: number) => Math.round(rows.reduce((a, r) => a + r[k]!, 0) / n);
  console.log(`${seats} players: ${(len / n).toFixed(0)} s; scores first ${mean(0)}, middle ${mean(seats >> 1)}, last ${mean(seats - 1)}; best ${Math.max(...rows.map((r) => r[0]!))}; the strong one wins ${wins}/${n}, mean place ${(rank / n).toFixed(2)} (0 first, 1 last); the weak ${(even.reduce((a, b) => a + b, 0) / n).toFixed(2)}; a tick ${(ms / n).toFixed(3)} ms, worst ${worst.toFixed(1)}`);
  for (const l of lines) console.log(`   ${l}`);
}
