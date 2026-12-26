/**
 * Rainbow Bridge's live entry in arcade-standard-check: inkRev 19 (flexible ink, Stage 1, 22 Dec 2026;
 * docs/arcade-standard/inkbridge.md "inkRev 19"). release-standard.ts hands it to the check in place of inkRev 18's, whose
 * proofs still run there. Perfect runs are the stored runs of the course file, replayed through the server.
 */
import { inkFlexGame, inkFlexParts, INK_V19_STD } from "../src/lib/arcade/inkFlex";
import { INK_INPUT_STROKE, INK_REV_FLEX, INK_REV_RIBBON, type InkState } from "../src/lib/arcade/inkBridge";
import { decodeInputEvents, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { replayInkBridgeRun } from "../src/lib/duel/inkBridge";
import { roomSeed } from "./arcade-skill-bands/games";
import { flexRunString, play, readFlexWitnesses, seedOf, witnessLevels } from "./ink-flex-courses";
import type { StdEntry } from "./arcade-standard/entry";

const replayed = (seed: number, events: ArcadeInputEvent[]) => replayInkBridgeRun(seed, flexRunString("normal", seed, events), INK_REV_FLEX).score;
const record = (s: InkState) => Object.fromEntries(inkFlexParts(s).map((p) => [p.key, p.points]));

export const inkFlexEntry: StdEntry = {
  type: "inkbridge",
  field: "inkRev",
  rev: INK_REV_FLEX,
  before: INK_REV_RIBBON,
  parts: INK_V19_STD.parts,
  spec: INK_V19_STD,
  liveSpec: true,
  perfect: () => {
    const w = readFlexWitnesses().normal;
    return [0, 1, 37, 88].map((deal) => {
      const own = w[deal >> 1]!;
      const seed = seedOf(deal);
      const { log } = play("normal", witnessLevels(own, deal & 1), own.go[deal & 1])!;
      const r = replayInkBridgeRun(seed, flexRunString("normal", seed, decodeInputEvents(log)), INK_REV_FLEX);
      return { label: `deal ${deal} (server replay)`, score: r.flagged ? -1 : r.score, parts: record(r.state), partMaxes: Object.fromEntries(inkFlexParts(r.state).map((p) => [p.key, p.max])) };
    });
  },
  played: () => [0, 1].map((n) => ({ label: `seed ${roomSeed(n)}: one stroke point, never released`, score: replayed(roomSeed(n), [{ t: 30, k: INK_INPUT_STROKE, a: 100, b: 100, c: 1, d: 0 }]), want: 1 })),
  idle: () => [0, 1].map((n) => ({ label: `seed ${roomSeed(n)}: no input`, score: replayed(roomSeed(n), []) })),
  help: { terms: ["40 s", "12", "ink target"] },
  extra: (ok) => {
    const game = inkFlexGame();
    const s = game.init(roomSeed(0)) as InkState;
    const at = (patch: Partial<InkState>) => record({ ...s, acted: 1, ...patch });
    for (let n = 0; n <= 10; n++) ok(at({ levels: n })["core"] === 12 * n, `${n} coins pay ${12 * n}`);
    ok(at({ levels: 1, inkPar: 1000 })["ink"] === 5 && at({ levels: 1, inkPar: 0 })["ink"] === 0 && at({ levels: 10, inkPar: 10_000 })["ink"] === 50, "ink efficiency pays 5 a coin within par");
    ok(at({ levels: 9, tick: 600, ended: 1, endedTick: 600 })["speed"] === 0, "no speed without all ten coins");
    ok(at({ levels: 10, ended: 1, endedTick: 7200 - 40 * 60 })["speed"] === 30 && at({ levels: 10, ended: 1, endedTick: 7200 - 20 * 60 })["speed"] === 15 && at({ levels: 10, ended: 1, endedTick: 7200 })["speed"] === 0, "speed is full with 40 s left, half with 20 s, 0 at the buzzer");
    ok(game.score({ ...s, acted: 1, levels: 10, inkPar: 10_000, tricks: 4, shamrocks: 2, ended: 1, endedTick: 1800 }) === 200, "trick shots and clovers add nothing: a perfect run is 200, no more");
  },
};
