/**
 * Rainbow Bridge's inkRev 21 on inkRev 20's proved deals (tool code; action-feel-check reads it): every stored run of
 * ink-anchor-courses.ts, played under inkRev 21 and through the server replay. bun scripts/ink-aim-proof.ts prints how
 * many are 200 and how many of twelve fingers' redraws of the proved line still pot, old stamp and new.
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { INK_ANCHOR_DEALS, INK_ANCHOR_LEVELS_N, inkAnchorGame, inkAnchorLevel } from "../src/lib/arcade/inkAnchors";
import { INK_CHECKPOINT_INTERVAL, INK_REV_AIM, INK_REV_ANCHORS, inkCheckpoint, type InkState } from "../src/lib/arcade/inkBridge";
import type { InkFlexLevel } from "../src/lib/arcade/inkFlex";
import { encodeInkBridgeRun, replayInkBridgeRun } from "../src/lib/duel/inkBridge";
import { anchorWitnessEvents, readAnchorWitnesses, redraws, seedOf, witnessLevels } from "./ink-anchor-courses";

export function aimRunString(name: InkFlexLevel, seed: number, events: readonly ArcadeInputEvent[], rev: number = INK_REV_AIM): string {
  const game = inkAnchorGame(name, rev);
  const at = new Map(events.map((e) => [e.t, e]));
  const checkpoints = [];
  let s = game.init(seed) as InkState;
  while (!game.isOver(s)) {
    s = game.step(s, at.get(s.tick + 1) ?? null) as InkState;
    if (s.tick % INK_CHECKPOINT_INTERVAL === 0) checkpoints.push(inkCheckpoint(s));
  }
  return encodeInkBridgeRun({ seed, claimedScore: game.score(s), events: [...events], endTick: s.tick, checkpoints });
}
/** Why a deal's stored run is not 200 on inkRev 21, or null. */
export function aimProblem(name: InkFlexLevel, deal: number): string | null {
  const seed = seedOf(deal);
  const r = replayInkBridgeRun(seed, aimRunString(name, seed, anchorWitnessEvents(name, deal)), INK_REV_AIM, name);
  return r.score === 200 && !r.flagged ? null : `replays to ${r.score}${r.flagged ? " (flagged)" : ""}, ${r.levels} coins`;
}
if (import.meta.main)
  for (const name of ["easy", "normal", "hard", "expert"] as const) {
    const bad: string[] = [];
    for (let d = 0; d < INK_ANCHOR_DEALS; d++) {
      const p = aimProblem(name, d);
      if (p) bad.push(`${d}: ${p}`);
    }
    const mean = (rev: number) =>
      Array.from({ length: INK_ANCHOR_LEVELS_N }, (_, i) => {
        const rows = readAnchorWitnesses()[name];
        const got = rows.map((w) => { const b = witnessLevels(w, 0)[i]!; return redraws(inkAnchorLevel(b.spec, name, i, rev), b.strokes, w.go[0][i]!); });
        return (got.reduce((a, b) => a + b, 0) / got.length).toFixed(1);
      }).join(" ");
    console.log(`${name}: ${INK_ANCHOR_DEALS - bad.length} of ${INK_ANCHOR_DEALS} at 200${bad.length ? ` (${bad.slice(0, 5).join("; ")})` : ""}; redraws of 12 that pot, by level: ${mean(INK_REV_ANCHORS)} before, ${mean(INK_REV_AIM)} now`);
  }
