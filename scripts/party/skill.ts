/** How each part of a score goes with skill: `bun scripts/party/skill.ts ringout 8 [times]`. */
import { GAMES } from "./games";
import { playSim } from "./play";

const [id = "ringout", n = "8", times = "30"] = process.argv.slice(2);
const { game, play } = GAMES[id]!;
const levels = [0.05, 0.35, 0.65, 1];
const sums = levels.map(() => ({ n: 0, points: 0, place: 0, parts: {} as Record<string, number> }));
for (let i = 0; i < Number(times); i++) {
  const seats = Number(n);
  const skills = Array.from({ length: seats }, (_, k) => levels[(k + i) % 4]!);
  const { state } = playSim(game, play, { seats, seed: 9_000 + i * 17, skills });
  const { places } = game.standing(state);
  skills.forEach((s, k) => {
    const to = sums[levels.indexOf(s)]!;
    to.n++;
    to.place += (places[k]! - 1) / (seats - 1);
    for (const p of game.parts(state, k)) {
      to.parts[p.name] = (to.parts[p.name] ?? 0) + p.points;
      to.points += p.points;
    }
  });
}
for (const [i, s] of sums.entries()) console.log(`skill ${levels[i]}: ${(s.points / s.n).toFixed(0)} points, place ${(s.place / s.n).toFixed(2)}; ${Object.entries(s.parts).map(([k, v]) => `${k} ${(v / s.n).toFixed(1)}`).join(", ")}`);
