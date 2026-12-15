import { bot as fission } from "./arcade-skill-bands/bots/burst";
import { readWideWitnesses, proveWideWitness } from "./wavefront-wide-deal";
import { readBurstWitnesses } from "./burst-level-deal";
import { burstGameFor, burstCheckpoint, BURST_CHECKPOINT_INTERVAL } from "../src/lib/arcade/burst";
import { encodeBurstRun, replayBurstRun } from "../src/lib/duel/burst";
import type { Level } from "../src/lib/levels/levels";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { Human, HUMAN_LIMITS } from "./arcade-skill-bands/human";
import { bot, wavefrontBotOptions } from "./arcade-skill-bands/bots/wavefront";
import { wavefrontGameFor } from "../src/lib/arcade/wavefront";

function burst(seed: number, level: Level, events: ArcadeInputEvent[]) {
  const game = burstGameFor(16, level),
    at = new Map(events.map((e) => [e.t, e]));
  let s = game.init(seed);
  const checkpoints = [];
  while (!game.isOver(s) && s.tick < game.runTicks) {
    s = game.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % BURST_CHECKPOINT_INTERVAL === 0) checkpoints.push(burstCheckpoint(s));
  }
  const raw = encodeBurstRun({
    seed,
    claimedScore: game.score(s),
    events,
    endTick: s.tick,
    checkpoints,
  });
  return { ...replayBurstRun(seed, raw, 16, level), raw };
}
export function combatBank(wave: boolean) {
  const all = wave ? readWideWitnesses() : readBurstWitnesses();
  return (level: Level) => {
    const wins = [];
    for (const w of all[level]!.witnesses) {
      for (const j of wave ? [0, 6, 12, 22] : [0, 17, 33, 50]) {
        const seed = w.seed;
        wavefrontBotOptions.reactJitter = j;
        const events = wave
          ? bot({
              game: wavefrontGameFor(18, level),
              seed,
              rev: 18,
              human: new Human("wavefront", seed, "perfect", HUMAN_LIMITS),
              fixes: true,
            }).events!
          : fission({
              game: burstGameFor(16, level),
              seed,
              rev: 16,
              human: new Human("burst", seed, "perfect", { reactMs: 250 + j, moveMs: 150 }),
              fixes: true,
            }).events!;
        const r = wave ? proveWideWitness(seed, level, events, 18) : burst(seed, level, events);
        if (r.score === 200 && !r.flagged) {
          wins.push({ seed, raw: r.raw });
          break;
        }
      }
    }
    return wins;
  };
}
