/** Which four-runner races need a finishing-order adjustment?
 * Use live simulation and grade each decoded seat as the app does. */
import { equal, ok, deepStrictEqual } from "node:assert/strict";
import { generateSprintLive } from "../../../src/lib/duel/sprint.server";
import type { PuzzleData } from "../../../src/lib/duel/types";
import { decodeCrowdRecord } from "../../../src/lib/live/crowd/game";
import { crowdAppGameFor } from "../../../src/lib/live/crowd/games.server";
import { dealtCrowd } from "../../../src/lib/live/crowd/round";
import { scoresInOrder } from "../../../src/lib/live/crowd/scores";
import {
  sprintDeal,
  sprintLiveGame,
  type RaceState,
} from "../../../src/lib/live/games/sprint/race";
import { playCrowd } from "../../live-crowd-sim";
import { SprintBot } from "../../live-sprint-bot";

const app = crowdAppGameFor(sprintLiveGame.id, sprintLiveGame.rev)!;
const p = generateSprintLive(4101);
const puzzle = dealtCrowd(p as PuzzleData, app.game);
let promoted = 0;
for (const gap of [186, 185, 184, 183, 182, 181, 180, 179, 178, 177, 176, 175]) {
  const runner = (seed: number, gap: number, trip = false) =>
    new SprintBot(seed, { gap, wobble: 4, aim: 60, trip });
  const { row } = await playCrowd<RaceState>({
    game: sprintLiveGame,
    setup: { level: "normal", deal: sprintDeal(p) },
    seed: 0,
    bots: [runner(1, gap), runner(2, 145, true), runner(3, 191), runner(4, 196)],
    links: [1, 2, 3, 4].map((i) => ({ ms: 15 * i, jitter: 5 })),
    arrive: [0, 40, 80, 120],
  });
  const record = decodeCrowdRecord(row.done!.record!);
  const result = row.done!.result!;
  const places = result.places.slice(0, 4);
  const grades = places.map((_, i) => app.grade(puzzle, { record, result }, i));
  const own = grades.map((g) => g.score);
  const times = grades.map((g) => (g.extra as { raceMs: number }).raceMs);
  const settled = scoresInOrder(own, places);
  for (let i = 0; i < 4; i++) {
    equal((row.state as RaceState).lanes[i]!.time, times[i]);
    equal(places[i], times.filter((t) => t < times[i]!).length + 1);
    for (let j = 0; j < 4; j++) if (places[i]! <= places[j]!) ok(settled[i]! >= settled[j]!);
  }
  if (new Set(places).size === 4) deepStrictEqual([...settled].sort(), [...own].sort());
  if (places[1] === 1 && own[1]! < Math.max(...own)) promoted++;
  console.log(JSON.stringify({ gap, times, places, own, settled }));
}
ok(promoted > 0);
console.log(
  "Winner moved up in",
  promoted,
  "races. Every log reached the same time on the simulated client and server.",
);
process.exit(0);
