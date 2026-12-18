// Recorded on f2d73cc27 before bubbleRev 14 and inkRev 17. Never overwrite this fixture.
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { bubbleGameFor, bubCheckpoint } from "../src/lib/arcade/bubble";
import { inkBridgeGameFor, inkCheckpoint } from "../src/lib/arcade/inkBridge";
import { encodeInkBridgeRun, replayInkBridgeRun } from "../src/lib/duel/inkBridge";
import { encodeBubbleRun, replayBubbleRun } from "../src/lib/duel/bubble";
import { bot as bubbles } from "./arcade-skill-bands/bots/bubble";
import { bot as ink } from "./arcade-skill-bands/bots/inkbridge";
import { Human } from "./arcade-skill-bands/human";
import { roomSeed } from "./arcade-skill-bands/games";

export const legacyPath = "scripts/fixtures/strategy-redesign-legacy.json.gz";
export const digest = (value: unknown) =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex");
if (import.meta.main) {
  const runs = [];
  for (const type of ["bubble", "inkbridge"] as const) {
    const bubble = type === "bubble";
    for (let rev = 1; rev <= (bubble ? 13 : 16); rev++) {
      for (const level of rev >= (bubble ? 12 : 15) ? [null, "easy", "hard", "expert"] : [null]) {
        const seed = roomSeed(rev);
        const game = bubble ? bubbleGameFor(rev, level) : inkBridgeGameFor(rev, level);
        const events =
          (bubble ? bubbles : ink)({
            game,
            seed,
            rev,
            human: new Human(type, seed, "good"),
            fixes: true,
          }).events ?? [];
        const byTick = new Map(events.map((e) => [e.t, e]));
        let s = game.init(seed);
        const checkpoints = [];
        while (!game.isOver(s as never) && s.tick < game.runTicks) {
          s = game.step(s as never, byTick.get(s.tick + 1) ?? null);
          if (s.tick % 300 === 0)
            checkpoints.push((bubble ? bubCheckpoint : inkCheckpoint)(s as never));
        }
        const raw = (bubble ? encodeBubbleRun : encodeInkBridgeRun)({
          seed,
          events,
          endTick: s.tick,
          claimedScore: game.score(s as never),
          checkpoints,
        } as never);
        const result = (bubble ? replayBubbleRun : replayInkBridgeRun)(seed, raw, rev, level);
        if (result.flagged) throw Error(type + rev);
        runs.push({ type, rev, level, seed, raw, score: result.score, sha: digest(result.state) });
        console.log(type, rev, level, result.score);
      }
    }
  }
  writeFileSync(legacyPath, gzipSync(JSON.stringify(runs)), { flag: "wx" });
}
