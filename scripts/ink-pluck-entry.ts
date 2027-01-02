/**
 * Rainbow Bridge's live entry in arcade-standard-check: inkRev 22 (the pluck, 1 Jan 2027; docs/arcade-standard/inkbridge.md
 * "inkRev 22"). release-standard.ts hands it to the check in place of inkRev 21's, whose proofs still run there. Perfect runs
 * are the dealt seeds' stored runs, replayed through the server.
 */
import { TICKS_PER_SECOND } from "../src/lib/arcade/engine";
import { INK_INPUT_LIFT, INK_REV_AIM, INK_REV_PLUCK, type InkState } from "../src/lib/arcade/inkBridge";
import { INK_INPUT_PEN, inkPluckGame, inkPluckParts, INK_PLUCK_LEVELS, INK_PLUCK_RUN_S, INK_V22_STD } from "../src/lib/arcade/inkPluck";
import { roomSeed } from "./arcade-skill-bands/games";
import type { StdEntry } from "./arcade-standard/entry";
import { readFeelWitness, unpackEvents } from "./feel-deal-lib";
import { INK_PLUCK_WITNESS, inkPluckThroughServer } from "./ink-pluck-deal";

const record = (s: InkState) => Object.fromEntries(inkPluckParts(s).map((p) => [p.key, p.points]));

export const inkPluckEntry: StdEntry = {
  type: "inkbridge",
  field: "inkRev",
  rev: INK_REV_PLUCK,
  before: INK_REV_AIM,
  parts: INK_V22_STD.parts,
  spec: INK_V22_STD,
  liveSpec: true,
  perfect: () =>
    [0, 1, 37, 119].map((n) => {
      const w = readFeelWitness(INK_PLUCK_WITNESS).normal[n]!;
      const { result, state } = inkPluckThroughServer(w.seed, "normal", unpackEvents(w.log));
      return { label: `dealt seed ${w.seed} (server replay)`, score: result.flagged ? -1 : result.score, parts: record(state), partMaxes: Object.fromEntries(inkPluckParts(state).map((p) => [p.key, p.max])) };
    }),
  played: () => [0, 1].map((n) => ({ label: `seed ${roomSeed(n)}: one dot of ink, never dropped`, score: inkPluckThroughServer(roomSeed(n), "normal", [{ t: 30, k: INK_INPUT_PEN, a: 400, b: 400, c: 1, d: 0 }, { t: 34, k: INK_INPUT_LIFT, a: 1, b: 0, c: 0, d: 0 }]).result.score, want: 1 })),
  idle: () => [0, 1].map((n) => ({ label: `seed ${roomSeed(n)}: no input`, score: inkPluckThroughServer(roomSeed(n), "normal", []).result.score })),
  help: { terms: [`${INK_PLUCK_LEVELS.normal.speedFullLeftS} s`, "10", "ink target"] },
  extra: (ok) => {
    const game = inkPluckGame("normal"), s = game.init(roomSeed(0)) as InkState;
    const at = (patch: Partial<InkState>, plucks: number[] = []) => record({ ...s, acted: 1, ...patch, pluck: { ...s.pluck!, plucks } } as InkState);
    const [end, full] = [INK_PLUCK_RUN_S * TICKS_PER_SECOND, INK_PLUCK_LEVELS.normal.speedFullLeftS * TICKS_PER_SECOND];
    for (let n = 0; n <= 6; n++) ok(at({ levels: n })["core"] === 10 * n, `${n} coins pay ${10 * n}`);
    for (let n = 0; n <= 6; n++) ok(at({ levels: n, inkPar: 1000 * n })["ink"] === 9 * n, `${n} coins within the ink target pay ${9 * n}`);
    for (let n = 0; n <= 6; n++) ok(at({ levels: n }, Array.from({ length: n }, () => 1000))["pluck"] === 11 * Math.min(5, n), `${n} perfect plucks pay ${11 * Math.min(5, n)}: the best five count`);
    ok(at({ levels: 5, tick: 600, ended: 1, endedTick: 600 })["speed"] === 0, "no speed without all six coins");
    ok(at({ levels: 6, ended: 1, endedTick: end - full })["speed"] === 31 && at({ levels: 6, ended: 1, endedTick: end - full / 2 })["speed"] === 15 && at({ levels: 6, ended: 1, endedTick: end })["speed"] === 0, "speed is full at the level's seconds left, half at half of them, 0 at the buzzer");
  },
};
