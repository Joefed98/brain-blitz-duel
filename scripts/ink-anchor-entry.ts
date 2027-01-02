/**
 * Rainbow Bridge's live entry in arcade-standard-check: inkRev 20 (six anchor puzzles, 26 Dec 2026;
 * docs/arcade-standard/inkbridge.md "inkRev 20"). release-standard.ts hands it to the check in place of inkRev 19's, whose
 * proofs still run there. Perfect runs are the stored runs of the course file, replayed through the server.
 */
import { aimRunString } from "./ink-aim-proof";
import { inkAnchorGame, inkAnchorParts, INK_ANCHOR_LEVELS, INK_ANCHOR_RUN_S, INK_V21_STD } from "../src/lib/arcade/inkAnchors";
import { INK_INPUT_STROKE, INK_REV_AIM, INK_REV_ANCHORS, type InkState } from "../src/lib/arcade/inkBridge";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { replayInkBridgeRun } from "../src/lib/duel/inkBridge";
import { roomSeed } from "./arcade-skill-bands/games";
import { anchorRunString, anchorWitnessEvents, seedOf } from "./ink-anchor-courses";
import type { StdEntry } from "./arcade-standard/entry";

const replayed = (seed: number, events: ArcadeInputEvent[]) => replayInkBridgeRun(seed, aimRunString("normal", seed, events), INK_REV_AIM).score;
const record = (s: InkState) => Object.fromEntries(inkAnchorParts(s).map((p) => [p.key, p.points]));

export const inkAnchorEntry: StdEntry = {
  type: "inkbridge",
  field: "inkRev",
  rev: INK_REV_AIM,
  before: INK_REV_ANCHORS,
  parts: INK_V21_STD.parts,
  spec: INK_V21_STD,
  liveSpec: true,
  perfect: () =>
    [0, 1, 37, 78].map((deal) => {
      const seed = seedOf(deal);
      const r = replayInkBridgeRun(seed, aimRunString("normal", seed, anchorWitnessEvents("normal", deal)), INK_REV_AIM);
      return { label: `deal ${deal} (server replay)`, score: r.flagged ? -1 : r.score, parts: record(r.state), partMaxes: Object.fromEntries(inkAnchorParts(r.state).map((p) => [p.key, p.max])) };
    }),
  played: () => [0, 1].map((n) => ({ label: `seed ${roomSeed(n)}: one stroke point, never released`, score: replayed(roomSeed(n), [{ t: 30, k: INK_INPUT_STROKE, a: 100, b: 100, c: 1, d: 0 }]), want: 1 })),
  idle: () => [0, 1].map((n) => ({ label: `seed ${roomSeed(n)}: no input`, score: replayed(roomSeed(n), []) })),
  help: { terms: [`${INK_ANCHOR_LEVELS.normal.speedFullLeftS} s`, "20", "ink target"] },
  extra: (ok) => {
    const game = inkAnchorGame("normal", INK_REV_AIM);
    const s = game.init(roomSeed(0)) as InkState;
    const at = (patch: Partial<InkState>) => record({ ...s, acted: 1, ...patch });
    const [end, full] = [INK_ANCHOR_RUN_S * 60, INK_ANCHOR_LEVELS.normal.speedFullLeftS * 60];
    for (let n = 0; n <= 6; n++) ok(at({ levels: n })["core"] === 20 * n, `${n} coins pay ${20 * n}`);
    ok(at({ levels: 1, inkPar: 1000 })["ink"] === 8 && at({ levels: 1, inkPar: 0 })["ink"] === 0 && at({ levels: 6, inkPar: 6000 })["ink"] === 48, "ink efficiency pays 8 a coin within its target");
    ok(at({ levels: 5, tick: 600, ended: 1, endedTick: 600 })["speed"] === 0, "no speed without all six coins");
    ok(at({ levels: 6, ended: 1, endedTick: end - full })["speed"] === 32 && at({ levels: 6, ended: 1, endedTick: end - full / 2 })["speed"] === 16 && at({ levels: 6, ended: 1, endedTick: end })["speed"] === 0, "speed is full at the level's seconds left, half at half of them, 0 at the buzzer");
    ok(game.score({ ...s, acted: 1, levels: 6, inkPar: 6000, ended: 1, endedTick: 1200 }) === 200, "a perfect run is 200, no more");
  },
};
