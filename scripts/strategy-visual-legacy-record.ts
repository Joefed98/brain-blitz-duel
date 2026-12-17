// Recorded on 973d1bf5e before bubbleRev 15 and inkRev 18.
import { createHash } from "node:crypto";
import { writeFileSync, readFileSync } from "node:fs";
import { gzipSync, gunzipSync } from "node:zlib";
import { bubbleGameFor, bubCheckpoint } from "../src/lib/arcade/bubble";
import { inkBridgeGameFor, inkCheckpoint } from "../src/lib/arcade/inkBridge";
import { encodeInkBridgeRun, replayInkBridgeRun } from "../src/lib/duel/inkBridge";
import { encodeBubbleRun, replayBubbleRun } from "../src/lib/duel/bubble";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { strategySeed } from "../src/lib/duel/strategyDeals.server";

export const legacyPath = "scripts/fixtures/strategy-visual-legacy.json.gz";
export const digest = (value: unknown) =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex");
if (import.meta.main) {
  const runs = [];
  for (const type of ["bubble", "inkbridge"] as const) {
    const bubble = type === "bubble";
    for (let rev = bubble ? 14 : 17; rev <= (bubble ? 14 : 17); rev++) {
      for (const level of rev >= (bubble ? 12 : 15) ? [null, "easy", "hard", "expert"] : [null]) {
        const seed = strategySeed(type, level, 0);
        const game = bubble ? bubbleGameFor(rev, level) : inkBridgeGameFor(rev, level);
        const proofs = JSON.parse(
          gunzipSync(readFileSync("scripts/fixtures/strategy-redesign-proofs.json.gz")).toString(),
        );
        const events: ArcadeInputEvent[] = proofs.find(
          (p: { type: string; seed: number; level: string | null }) =>
            p.type === type && p.seed === seed && p.level === level,
        ).events;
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
